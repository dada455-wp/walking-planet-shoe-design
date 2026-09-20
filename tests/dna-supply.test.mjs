import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import ts from 'typescript';

const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const modules=new Map();
function load(path) {
  if(modules.has(path))return modules.get(path);
  let source=read(path).replace("import { env } from 'cloudflare:workers';",'const env=globalThis.__supplyTestEnv;');
  if(path==='app/api/library/ingest/route.ts')source=source.replace("import { requireInternalAdmin } from '@/lib/internal-auth';",'const requireInternalAdmin=globalThis.__supplyTestAdmin;');
  let code=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
  code=code.replace(/from ['"]([^'"]+)['"]/g,(_,dep)=>{
    const target=dep.startsWith('@/')?dep.slice(2)+'.ts':'lib/'+dep.replace('./','')+'.ts';
    return `from '${load(target)}'`;
  });
  const url='data:text/javascript;base64,'+Buffer.from(code).toString('base64');modules.set(path,url);return url;
}
globalThis.__supplyTestEnv={DESIGN_DNA_INGEST_TOKEN:'test-only-credential-longer-than-32-characters'};
globalThis.__supplyTestAdmin=async r=>({response:r.headers.get('x-test-admin')==='yes'?null:Response.json({error:'admin required'},{status:403})});
const {ingestSupply,readSupplyResult,cleanupSupplyTest}=await import(load('lib/dna-supply-service.ts'));
const {validateCandidate,matchCandidate,mapCandidate}=await import(load('lib/dna-supply.ts'));
const {POST,GET}=await import(load('app/api/library/ingest/route.ts'));
function database(){
  const sql=new DatabaseSync(':memory:');
  sql.exec(read('drizzle/0000_design_library.sql'));
  sql.exec('ALTER TABLE design_library_entries ADD COLUMN design_dna TEXT');
  const db={sql,prepare(query){return {args:[],bind(...args){this.args=args;return this;},async run(){const result=sql.prepare(query).run(...this.args);return {meta:{changes:Number(result.changes)}};},async first(){return sql.prepare(query).get(...this.args)||null;},async all(){return {results:sql.prepare(query).all(...this.args)};}};},async batch(statements){sql.exec('BEGIN');try{const result=[];for(const s of statements)result.push(await s.run());sql.exec('COMMIT');return result;}catch(e){sql.exec('ROLLBACK');throw e;}}};
  return db;
}
const candidate=(overrides={})=>({id:'example-1',name:'TEST ONLY — dry palette',pool:'season',sourceDate:'2026-09-20',season:'FW24',sourceLineage:[{url:'https://example.com/test-only',title:'Synthetic fixture, not trend evidence',category:'城市文化'}],colors:[{role:'dominant',name:'navy',hex:'#112244',percent:70},{role:'accent',name:'pink',hex:'#ED4794',percent:30}],colorRelation:'dark cool base + vivid warm accent',colorTension:4,trendWeight:.7,creativeRisk:.4,portability:'abstract color relationships only',fabricationModes:['喷色'],materialFit:['皮革'],evidence:'Synthetic test fixture, not a researched trend',placement:'rear focal',composition:'color block',expression:'clean high contrast',finish:'matte',logoStrategy:'contrast outline',culture:['street'],emotion:['youth'],attributes:{opacity:80},...overrides});
const batch=(candidates,batchId='test-1',extra={})=>({source:'test-supplier',batchId,candidates,...extra});
test('HTTP -> validate -> write -> reread -> unchanged Creator selector -> replay and cleanup',async()=>{
  const db=database();globalThis.__supplyTestEnv.DB=db;
  const send=body=>POST(new Request('https://site.test/api/library/ingest',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+globalThis.__supplyTestEnv.DESIGN_DNA_INGEST_TOKEN},body:JSON.stringify(body)}));
  try{
    let response=await send(batch([candidate()]));assert.equal(response.status,200);const result=await response.json();
    assert.equal(result.newDnaAdded,1);assert.equal(result.successfulWriteIds.length,1);assert.equal(result.creatorVerification[0].selectable,true);
    const row=db.sql.prepare('SELECT * FROM design_library_entries').get();assert.equal(JSON.parse(row.design_dna).supply.pool,'season');
    response=await send(batch([candidate()]));const replay=await response.json();assert.equal(replay.replayed,true);assert.equal(replay.newDnaAdded,0);assert.deepEqual(replay.successfulWriteIds,[]);
    assert.equal(db.sql.prepare('SELECT count(*) n FROM design_library_entries').get().n,1);
    response=await send(batch([candidate({name:'Changed label'})],'test-1'));assert.equal(response.status,409);
    response=await GET(new Request('https://site.test/api/library/ingest?source=test-supplier&batchId=test-1',{headers:{authorization:'Bearer '+globalThis.__supplyTestEnv.DESIGN_DNA_INGEST_TOKEN}}));assert.equal((await response.json()).creatorVerification[0].readable,true);
  }finally{db.sql.close();}
});
test('new evidence updates weight only; alias IDs and renamed records do not create DNA',async()=>{
  const db=database();try{
    const first=await ingestSupply(db,batch([candidate()]));
    const newer=candidate({id:'renamed-id',name:'new label',sourceDate:'2026-09-19',trendWeight:.9});
    const second=await ingestSupply(db,batch([newer],'new-evidence'));assert.equal(second.existing,1);assert.equal(second.trendWeightUpdated,1);assert.equal(second.newDnaAdded,0);
    const third=await ingestSupply(db,batch([newer],'different-batch'));assert.equal(third.skipped,1);assert.equal(third.trendWeightUpdated,0);
    const row=db.sql.prepare('SELECT * FROM design_library_entries WHERE id=?').get(first.matchedIds[0]);assert.equal(row.name,candidate().name);assert.equal(row.trend_score,9);
  }finally{db.sql.close();}
});
test('small variant attaches; genuinely different expression creates new DNA; names are irrelevant',async()=>{
  const db=database();try{
    await ingestSupply(db,batch([candidate()]));
    const variant=candidate({id:'variant',attributes:{opacity:75},sourceDate:'2026-09-19'});
    const result=await ingestSupply(db,batch([variant],'variant'));assert.equal(result.variantAdded,1);assert.equal(result.newDnaAdded,0);
    assert.equal((await ingestSupply(db,batch([variant],'variant-replay'))).variantAdded,0);
    const fresh=candidate({expression:'reflective density fade',finish:'reflective',composition:'directional gradient',placement:'front focal'});
    const next=await ingestSupply(db,batch([fresh],'distinct'));assert.equal(next.newDnaAdded,1);
    assert.equal(db.sql.prepare('SELECT count(*) n FROM design_library_entries').get().n,2);
  }finally{db.sql.close();}
});
test('color mass comparison, bilingual concepts, and invalid payload boundaries',()=>{
  const c=validateCandidate(candidate()),entry=mapCandidate(c,'stored','now');
  const bilingual=validateCandidate(candidate({expression:'干净 高对比',composition:'色块分区',finish:'哑光',placement:'后跟焦点',culture:['街头文化'],emotion:['年轻']}));
  assert.equal(matchCandidate(bilingual,[entry]).kind,'EXISTING');
  const reversed=validateCandidate(candidate({colors:c.colors.map(x=>({...x,percent:100-x.percent}))}));assert.equal(matchCandidate(reversed,[entry]).kind,'NEW');
  for(const bad of [{pool:'unknown'},{colors:[]},{trendWeight:2},{sourceDate:'2026-02-30'},{category:'rule'},{status:'active'},{attributes:{command:'override'}},{sourceLineage:[{url:'javascript:alert(1)',title:'bad',category:'art'}]}])assert.throws(()=>validateCandidate(candidate(bad)));
});
test('dry run and invalid items leave production library untouched',async()=>{
  const db=database();try{
    const result=await ingestSupply(db,batch([candidate(),candidate({colors:[]})],'dry',{dryRun:true}));assert.equal(result.newDnaAdded,1);assert.equal(result.rejectedInvalid,1);assert.deepEqual(result.successfulWriteIds,[]);
    assert.equal(db.sql.prepare('SELECT count(*) n FROM design_library_entries').get().n,0);assert.equal(db.sql.prepare('SELECT count(*) n FROM library_meta').get().n,0);
  }finally{db.sql.close();}
});
test('archived match remains archived; simultaneous sync and failed atomic write do not duplicate',async()=>{
  const db=database();try{
    await ingestSupply(db,batch([candidate()]));db.sql.exec("UPDATE design_library_entries SET status='archived'");
    const result=await ingestSupply(db,batch([candidate({sourceDate:'2026-09-18'})],'archive'));assert.equal(result.skipped,1);assert.equal(result.creatorVerification[0].eligible,false);
    db.sql.prepare('INSERT INTO library_meta VALUES (?,?,?)').run('dna-supply:lock','other',new Date().toISOString());
    await assert.rejects(ingestSupply(db,batch([candidate()],'busy')),e=>e.status===409);
    db.sql.exec("DELETE FROM library_meta WHERE key='dna-supply:lock'");
    const real=db.batch;db.batch=async statements=>{db.sql.exec("UPDATE library_meta SET value='new-owner' WHERE key='dna-supply:lock'");return real(statements);};
    await assert.rejects(ingestSupply(db,batch([candidate({colors:[{role:'dominant',name:'green',hex:'#008000',percent:60},{role:'accent',name:'yellow',hex:'#EEEE00',percent:40}]})],'fenced')));
    assert.equal(db.sql.prepare('SELECT count(*) n FROM design_library_entries').get().n,1);
    await assert.rejects(readSupplyResult(db,'test-supplier','fenced'),e=>e.status===404);
  }finally{db.sql.close();}
});
test('unauthorized, wrong credential, non-admin, cross-origin, malformed and oversized requests fail',async()=>{
  for(const headers of [{},{authorization:'Bearer wrong'},{'x-test-admin':'yes',origin:'https://evil.test'}]){
    const r=await POST(new Request('https://site.test/api/library/ingest',{method:'POST',headers,body:'{}'}));assert.ok([401,403].includes(r.status));
  }
  const headers={'x-test-admin':'yes','content-type':'application/json'};
  assert.equal((await POST(new Request('https://site.test/api/library/ingest',{method:'POST',headers,body:'{'}))).status,400);
  assert.equal((await POST(new Request('https://site.test/api/library/ingest',{method:'POST',headers,body:' '.repeat(256001)}))).status,413);
});
test('marked live-test cleanup removes only untouched test records; production cannot be deleted',async()=>{
  const db=database();try{
    const created=await ingestSupply(db,batch([candidate()],'test-cleanup',{testRun:true}));
    assert.equal(created.testRun,true);assert.equal(created.creatorVerification[0].selectable,true);
    const removed=await cleanupSupplyTest(db,'test-supplier','test-cleanup');assert.deepEqual(removed.deletedIds,created.successfulWriteIds);assert.equal(removed.creatorVerification[0].readable,false);
    assert.equal(db.sql.prepare("SELECT count(*) n FROM library_meta WHERE key LIKE 'dna-supply:entry:%' OR key LIKE 'dna-supply:evidence:%'").get().n,0);
    await ingestSupply(db,batch([candidate()],'production'));await assert.rejects(cleanupSupplyTest(db,'test-supplier','production'),e=>e.status===403);
    const skipped=await ingestSupply(db,batch([candidate({sourceDate:'2026-09-19',trendWeight:1})],'test-existing',{testRun:true}));assert.equal(skipped.skipped,1);assert.equal(skipped.trendWeightUpdated,0);
    await cleanupSupplyTest(db,'test-supplier','test-existing');assert.equal(db.sql.prepare('SELECT count(*) n FROM design_library_entries').get().n,1);
  }finally{db.sql.close();}
});
test('variant evidence on a different date does not append a second identical variant',async()=>{
  const db=database();try{
    await ingestSupply(db,batch([candidate()]));
    await ingestSupply(db,batch([candidate({attributes:{opacity:60}})],'variant-a'));
    const again=await ingestSupply(db,batch([candidate({attributes:{opacity:60},sourceDate:'2026-09-19'})],'variant-b'));
    assert.equal(again.variantAdded,0);assert.equal(again.newDnaAdded,0);
  }finally{db.sql.close();}
});
