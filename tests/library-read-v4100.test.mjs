import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {compileFunction} from 'node:vm';
import ts from 'typescript';
import {parseDesignDna} from '../lib/library-dna.ts';
import * as policy from '../lib/design-rule-policy.ts';
import {workflow,modules} from './helpers/design-workflow-fixture.mjs';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
function actualModule(path,context,names){
 const source=read(path),ast=ts.createSourceFile(path,source,ts.ScriptTarget.Latest,true);
 const body=ast.statements.filter(n=>!ts.isImportDeclaration(n)).map(n=>n.getText(ast)).join('\n').replace(/^export /gm,'');
 const code=ts.transpileModule(body,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
 return compileFunction(code+'\nreturn {'+names.join(',')+'};',Object.keys(context))(...Object.values(context));
}
function actualPage(name,context){
 const source=read('app/page.tsx'),ast=ts.createSourceFile('page.tsx',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);let found;
 const visit=n=>{if(ts.isFunctionDeclaration(n)&&n.name?.text===name)found=n;ts.forEachChild(n,visit);};visit(ast);assert.ok(found,name);
 const code=ts.transpileModule(found.getText(ast),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
 return compileFunction(code+'\nreturn '+name+';',Object.keys(context))(...Object.values(context));
}
function fixture(){
 const sqlite=new DatabaseSync(':memory:');
 for(const name of readdirSync(new URL('../drizzle/',import.meta.url)).filter(n=>n.endsWith('.sql')).sort())sqlite.exec(read('drizzle/'+name).replaceAll('--> statement-breakpoint',''));
 const state={role:'designer',denied:false,failSeed:false,failRead:'',batches:[],reads:[],writes:[],logs:[],beforeBatch:null};
 const db={prepare(sql){const op=(params=[])=>({sql,params,bind(...args){return op(args);},async first(){state.reads.push(sql);if(state.failRead&&sql.includes(state.failRead))throw Error('D1_ERROR: daily row read limit (private fixture value)');return sqlite.prepare(sql).get(...params)||null;},async all(){state.reads.push(sql);if(state.failRead&&sql.includes(state.failRead))throw Error('D1_ERROR: daily row read limit (private fixture value)');return {results:sqlite.prepare(sql).all(...params)};},async run(){state.writes.push(sql);if(state.failSeed&&sql.startsWith('INSERT INTO design_library_entries'))throw Error('D1_ERROR: daily row write limit private fixture value');return {meta:sqlite.prepare(sql).run(...params)};}});return op();},async batch(ops){state.batches.push(ops.map(o=>({sql:o.sql,id:o.params[0]})));if(state.beforeBatch){const fn=state.beforeBatch;state.beforeBatch=null;fn();}sqlite.exec('BEGIN');try{const results=[];for(const op of ops)results.push(await op.run());sqlite.exec('COMMIT');return results;}catch(e){sqlite.exec('ROLLBACK');throw e;}}};
 const lib=actualModule('lib/library-db.ts',{env:{DB:db,LIBRARY_ASSETS:{delete(){throw Error('must retain assets');}}},parseDesignDna},['libraryDb','libraryAssets','parseList','rowToEntry']);
 const auth=async()=>state.denied?{response:Response.json({error:'请先登录网站内部账号。'},{status:401})}:{user:{id:'fixture-user',role:state.role}};
 const route=actualModule('app/api/library/route.ts',{...lib,...policy,parseDesignDna,styleCases:JSON.parse(read('lib/style-cases-v4168.json')),inspirationV10Seeds:JSON.parse(read('lib/inspiration-v10-seeds.json')),referenceCSeeds:JSON.parse(read('lib/reference-c-seeds.json')),referenceDSeeds:JSON.parse(read('lib/reference-d-seeds.json')),requireInternalUser:auth,requireInternalAdmin:auth,console:{warn:(...args)=>state.logs.push(args),error:(...args)=>state.logs.push(args)}},['GET','seedIfEmpty']);
 return {sqlite,state,route,get:query=>route.GET(new Request('https://fixture.invalid/api/library'+(query||''))),close:()=>sqlite.close()};
}
async function using(fn){const f=fixture();try{await fn(f);}finally{f.close();}}

test('repeated live reads issue no seed writes once required records exist',async()=>using(async f=>{
 await f.get();f.state.batches=[];f.state.writes=[];
 const before=f.sqlite.prepare('SELECT * FROM design_library_entries ORDER BY id').all();
 for(let i=0;i<3;i++){const r=await f.get();assert.equal(r.status,200);assert.equal((await r.json()).entries.length,before.length);}
 assert.deepEqual(f.state.batches,[]);assert.deepEqual(f.state.writes,[]);
 assert.deepEqual(f.sqlite.prepare('SELECT * FROM design_library_entries ORDER BY id').all(),before);
}));
test('unchanged authorized catalog returns 304; an actual edit changes its tag and the full generation read stays fresh',async()=>using(async f=>{
 const first=await f.get(),tag=first.headers.get('etag');assert.ok(tag);await first.json();
 const unchanged=await f.route.GET(new Request('https://fixture.invalid/api/library',{headers:{'if-none-match':tag}}));assert.equal(unchanged.status,304);assert.equal(await unchanged.text(),'');
 f.sqlite.exec("UPDATE design_library_entries SET summary='fresh edit' WHERE id='culture-symbol-urban-sound'");
 const changed=await f.route.GET(new Request('https://fixture.invalid/api/library',{headers:{'if-none-match':tag}}));assert.equal(changed.status,200);assert.notEqual(changed.headers.get('etag'),tag);assert.equal((await changed.json()).entries.find(e=>e.id==='culture-symbol-urban-sound').summary,'fresh edit');
 f.state.denied=true;assert.equal((await f.route.GET(new Request('https://fixture.invalid/api/library',{headers:{'if-none-match':tag}}))).status,401);
}));
test('only missing C/D/system IDs are inserted; archived edits and assets survive',async()=>using(async f=>{
 await f.get();const c=f.sqlite.prepare("SELECT id FROM design_library_entries WHERE source_type='user_curated_c_43' LIMIT 1").get().id;
 f.sqlite.prepare('DELETE FROM design_library_entries WHERE id=?').run(c);
 f.sqlite.prepare("UPDATE design_library_entries SET name='edited',status='archived',image_key='keep-asset',created_at='original-date' WHERE id='culture-symbol-natural-living'").run();
 const before=f.sqlite.prepare("SELECT * FROM design_library_entries WHERE id='culture-symbol-natural-living'").get();f.state.batches=[];
 const result=await (await f.get()).json();
 assert.deepEqual(f.state.batches.flat().map(x=>x.id),[c]);assert.ok(result.entries.some(e=>e.id===c));
 assert.deepEqual(f.sqlite.prepare("SELECT * FROM design_library_entries WHERE id='culture-symbol-natural-living'").get(),before);
}));
test('seed write failure preserves fresh readable library and does not block actual master preparation',async()=>using(async f=>{
 await f.get();f.sqlite.prepare("DELETE FROM design_library_entries WHERE id='culture-symbol-natural-living'").run();
 f.sqlite.prepare("UPDATE design_library_entries SET summary='new live instruction',status='active' WHERE id='culture-symbol-urban-sound'").run();
 const before=f.sqlite.prepare('SELECT * FROM design_library_entries ORDER BY id').all();f.state.failSeed=true;
 const r=await f.get(),data=await r.json();assert.equal(r.status,200);assert.match(data.warning,/实时读取/);
 assert.equal(data.entries.find(e=>e.id==='culture-symbol-urban-sound').summary,'new live instruction');
 assert.deepEqual(f.sqlite.prepare('SELECT * FROM design_library_entries ORDER BY id').all(),before);
 assert.ok(f.state.logs.some(x=>x[1].reason==='write-limit'));assert.doesNotMatch(JSON.stringify(f.state.logs),/private fixture value/);
 const draft=await workflow({count:1,library:data.entries,initialBatch:7});
 assert.equal(draft.calls.length,1,draft.messages.join(';'));assert.equal(draft.batch,8);
 assert.equal(draft.calls[0].prepareStatus,200);assert.equal(draft.calls[0].relayStatus,200);
}));
test('empty library plus failed initialization is a failure, never a successful empty fallback',async()=>using(async f=>{
 f.sqlite.exec('DELETE FROM design_library_entries');f.state.failSeed=true;
 const r=await f.get(),data=await r.json();assert.equal(r.status,503);assert.equal(data.entries,undefined);assert.equal(data.code,'LIBRARY_READ_FAILED');assert.match(data.error,/尚未开始生图/);
}));
test('an empty status filter is legitimate when existing live rows remain readable',async()=>using(async f=>{
 await f.get();f.sqlite.exec("DELETE FROM design_library_entries WHERE id='culture-symbol-natural-living'; UPDATE design_library_entries SET status='active'");f.state.failSeed=true;
 const r=await f.get('?status=archived');assert.equal(r.status,200);assert.deepEqual((await r.json()).entries,[]);
}));
test('live entries or intake read failure cannot silently downgrade to cache or empty entries',async()=>{
 for(const sql of ['SELECT * FROM design_library_entries','SELECT entry_id, status'])await using(async f=>{
  await f.get();f.state.failRead=sql;const r=await f.get(),data=await r.json();assert.equal(r.status,503);assert.equal(data.entries,undefined);assert.ok(data.requestId);assert.doesNotMatch(JSON.stringify(data),/private fixture value|SELECT/);
 });
});
test('unauthenticated reads cannot initialize or access the database',async()=>using(async f=>{
 f.state.denied=true;const r=await f.get();assert.equal(r.status,401);assert.deepEqual(f.state.reads,[]);assert.deepEqual(f.state.batches,[]);
}));
test('concurrent seed insert is never overwritten, including a table that was initially empty',async()=>using(async f=>{
 f.sqlite.exec('DELETE FROM design_library_entries');
 f.state.beforeBatch=()=>f.sqlite.prepare("INSERT INTO design_library_entries(id,name,category,status,created_at,updated_at) VALUES ('culture-symbol-natural-living','concurrent edit','culture','archived','original','original')").run();
 assert.equal((await f.get()).status,200);const row=f.sqlite.prepare("SELECT * FROM design_library_entries WHERE id='culture-symbol-natural-living'").get();assert.equal(row.name,'concurrent edit');assert.equal(row.status,'archived');assert.equal(row.created_at,'original');
}));
test('raw export remains a faithful read and does not seed or archive',async()=>using(async f=>{
 f.state.role='admin';const before=f.sqlite.prepare('SELECT * FROM design_library_entries ORDER BY id').all();f.state.failSeed=true;
 const data=await(await f.get('?export=raw-library')).json();assert.equal(data.schema,'design-library-raw-v1');assert.deepEqual(data.entries,JSON.parse(JSON.stringify(before)));assert.deepEqual(f.state.batches,[]);
}));
test('actual page library reader preserves existing rows on failure and shows server reason',async()=>{
 const {readJsonResponse}=actualModule('lib/library-client.ts',{},['readJsonResponse']);
 const previous=[{id:'retained'}];let saved=previous,warning='',response=Response.json({error:'设计库读取额度暂不可用，尚未开始生图。请稍后重试。'},{status:503});
 const refresh=actualModule('lib/library-refresh.ts',{readJsonResponse},['readLibrary','newLibraryReadState']);
 const load=actualPage('loadLibrary',{account:{id:'fixture'},libraryReadState:{current:{accountId:'fixture',state:refresh.newLibraryReadState()}},newLibraryReadState:refresh.newLibraryReadState,readLibrary:(state,fresh)=>refresh.readLibrary(state,fresh,async()=>response),setLibraryEntries:x=>saved=x,setLibraryReadWarning:x=>warning=x});
 await assert.rejects(load(true),/读取额度暂不可用/);assert.equal(saved,previous);
 assert.deepEqual(await load(false),[]);assert.equal(saved,previous);
 response=Response.json({entries:[{id:'fresh'}],warning:'补齐暂未完成'});assert.deepEqual(await load(true),[{id:'fresh'}]);assert.equal(warning,'补齐暂未完成');
 response=Response.json({entries:[{id:'newer'}]});await load(true);assert.equal(warning,'');
});
test('actual batch stops before any model, name reservation or batch increment on library failure',async()=>{
 const saved=[{id:'existing',imageUrl:'keep'}],messages=[],states=[],batches=[];
 const context={...modules,closureSystem:'ordinary',structureProfile:{},automaticDesignMix:false,laceZones:undefined,validOriginalSet:()=>true,resolveExplicitLaceOnlyAction:()=>undefined,snapshotOriginals:x=>x,serviceReady:true,originalLogoPlan:undefined,nameHistoryAccountRef:{current:'account'},batch:9,drafts:saved,loadLibrary:async()=>{throw Error('设计库具体错误，尚未开始生图');},setBatch:x=>batches.push(x),setMessage:x=>messages.push(x),setWorkflowState:x=>states.push(x)};
 const generate=actualPage('generateBatch',context);
 await generate(1,[],['leather'],['midfoot'],'','batch','original','original','end_wrap_only','body-led','ordinary',{},'open',false);
 assert.deepEqual(batches,[]);assert.deepEqual(states,['idle']);assert.match(messages[0],/具体错误/);assert.deepEqual(saved,[{id:'existing',imageUrl:'keep'}]);
});

test('V10 sync inserts 101 palette candidates and 6 original symbol concepts without replaying user edits',async()=>using(async f=>{
 await f.get();
 const rows=f.sqlite.prepare("SELECT * FROM design_library_entries WHERE id LIKE 'v4150-%'").all();
 assert.equal(rows.length,107);
 assert.equal(rows.filter(r=>r.id.startsWith('v4150-palette-')).length,101);
 assert.equal(rows.filter(r=>r.id.startsWith('v4150-motif-')).length,6);
 const first=rows[0];f.sqlite.prepare("UPDATE design_library_entries SET status='archived',summary='用户备注保留' WHERE id=?").run(first.id);
 await f.get();const stored=f.sqlite.prepare('SELECT * FROM design_library_entries WHERE id=?').get(first.id);
 assert.equal(stored.status,'archived');assert.equal(stored.summary,'用户备注保留');
}));

test('V4.168 styles populate existing libraries without replacing edits', async()=>using(async f=>{
 const cases=JSON.parse(read('lib/style-cases-v4168.json'));
 assert.equal(new Set(cases.map(c=>c.id)).size,23);
 await f.get();
 f.sqlite.exec("DELETE FROM design_library_entries WHERE source_type='original_style' AND id!='style-mint-eye-v4168'; UPDATE design_library_entries SET name='edited' WHERE id='style-mint-eye-v4168'");
 await f.get();
 for(const c of cases){
 const row=f.sqlite.prepare('SELECT * FROM design_library_entries WHERE id=?').get(c.id);
 assert.equal(row.name,c===cases[0]?'edited':c.name);
 for(const [key,k] of [['culture_elements','cultureElements'],['palette','palette'],['techniques','techniques']])assert.deepEqual(JSON.parse(row[key]),c[k]);
 assert.equal(row.composition,c.composition);
 }
}));
