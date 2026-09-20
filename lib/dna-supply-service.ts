import { fingerprint, mapCandidate, matchCandidate, stable, SupplyError, validateCandidate, type SupplyCandidate } from './dna-supply';
import { rowToEntry, type LibraryEntry } from './library-db';
import { buildBatchReferencePlan, usableVisualReference } from './design-randomization';

const lockKey='dna-supply:lock';
type Metadata={ evidence: { hash:string; source:string; sourceDate:string; lineage:SupplyCandidate['sourceLineage']; text:string }[]; variants: {hash:string; candidate:SupplyCandidate}[] };
export type SupplyResult={
  batchId:string; replayed:boolean; dryRun:boolean; testRun?:boolean; inputCount:number; scanned:number; existing:number; skipped:number;
  trendWeightUpdated:number; variantAdded:number; newDnaAdded:number; rejectedInvalid:number;
  successfulWriteIds:string[]; matchedIds:string[];
  items:{inputId:string; classification:string; entryId?:string; reason:string}[];
  creatorVerification:{id:string; readable:boolean; eligible:boolean; selectable:boolean; reason?:string}[];
};
const zero=(batchId:string,inputCount:number,dryRun=false):SupplyResult=>({batchId,replayed:false,dryRun,inputCount,scanned:0,existing:0,skipped:0,trendWeightUpdated:0,variantAdded:0,newDnaAdded:0,rejectedInvalid:0,successfulWriteIds:[],matchedIds:[],items:[],creatorVerification:[]});
async function meta(db:D1Database,key:string) {
  return db.prepare('SELECT value FROM library_meta WHERE key=?').bind(key).first<{value:string}>();
}
function putMeta(db:D1Database,key:string,value:unknown,now:string) {
  return db.prepare('INSERT INTO library_meta (key,value,updated_at) VALUES (?,?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_at=excluded.updated_at').bind(key,JSON.stringify(value),now);
}
export async function verifyCreator(db:D1Database,ids:string[]) {
  if (!ids.length) return [];
  const {results}=await db.prepare(`SELECT * FROM design_library_entries WHERE id IN (${ids.map(()=>'?').join(',')})`).bind(...ids).all<Record<string,unknown>>();
  const entries=results.map(rowToEntry);
  return ids.map(id=>{
    const e=entries.find(x=>x.id===id), eligible=Boolean(e && usableVisualReference(e));
    // Executes the unchanged Creator selector with the persisted record; no image generation.
    const selectable=Boolean(e && buildBatchReferencePlan([e],1,()=>0)[0]?.id===id && eligible);
    return {id,readable:Boolean(e),eligible,selectable,...(!eligible ? {reason:e ? `Preserved status/category: ${e.status}/${e.category}` : 'Entry missing'} : {})};
  });
}
export async function readSupplyResult(db:D1Database,source:string,batchId:string) {
  const key=`dna-supply:batch:${await fingerprint([source,batchId])}`, found=await meta(db,key);
  if (!found) throw new SupplyError('batch not found',404);
  const saved=JSON.parse(found.value);
  return {...saved.result,creatorVerification:await verifyCreator(db,saved.result.matchedIds)};
}
export async function ingestSupply(db:D1Database,raw:unknown):Promise<SupplyResult> {
  if (!raw || typeof raw!=='object' || Array.isArray(raw)) throw new SupplyError('batch object required');
  const b=raw as Record<string,unknown>;
  for(const key of Object.keys(b)) if(!['source','batchId','candidates','dryRun','testRun'].includes(key)) throw new SupplyError(`unsupported batch field: ${key}`);
  if(typeof b.source!=='string' || !/^[a-zA-Z0-9_-]{1,80}$/.test(b.source) || typeof b.batchId!=='string' || !/^[a-zA-Z0-9_.-]{1,120}$/.test(b.batchId)) throw new SupplyError('source and batchId require stable identifiers');
  if(!Array.isArray(b.candidates) || !b.candidates.length || b.candidates.length>20) throw new SupplyError('candidates: 1..20 per batch');
  if(b.dryRun!==undefined && typeof b.dryRun!=='boolean') throw new SupplyError('dryRun must be boolean');
  if(b.testRun!==undefined && typeof b.testRun!=='boolean') throw new SupplyError('testRun must be boolean');
  const source=b.source, batchId=b.batchId, dryRun=b.dryRun===true, result=zero(batchId,b.candidates.length,dryRun);
  result.testRun=b.testRun===true;
  const payloadHash=await fingerprint([b.candidates,result.testRun]), batchKey=`dna-supply:batch:${await fingerprint([source,batchId])}`;
  const replay=async()=>{
    const previous=await meta(db,batchKey);
    if(!previous) return null;
    const saved=JSON.parse(previous.value);
    if(saved.payloadHash!==payloadHash) throw new SupplyError('batchId already used with a different payload',409);
    return {...zero(batchId,result.inputCount,dryRun),replayed:true,existing:saved.result.inputCount-saved.result.rejectedInvalid,skipped:saved.result.inputCount-saved.result.rejectedInvalid,rejectedInvalid:saved.result.rejectedInvalid,matchedIds:saved.result.matchedIds,items:saved.result.items,creatorVerification:await verifyCreator(db,saved.result.matchedIds)};
  };
  const previous=await replay(); if(previous) return previous;
  const now=new Date().toISOString(),owner=crypto.randomUUID();
  const claimed=await db.prepare('INSERT INTO library_meta (key,value,updated_at) VALUES (?,?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_at=excluded.updated_at WHERE library_meta.updated_at < ?').bind(lockKey,owner,now,new Date(Date.now()-300_000).toISOString()).run();
  if(!claimed.meta.changes) throw new SupplyError('sync busy; retry the same batchId',409);
  try {
    const repeated=await replay(); if(repeated) return repeated;
    const rows=await db.prepare('SELECT * FROM design_library_entries').all<Record<string,unknown>>();
    const entries=rows.results.map(rowToEntry), byId=new Map(entries.map(e=>[e.id,e]));
    result.scanned=entries.length;
    const mutations=new Map<string,LibraryEntry>(), metadata=new Map<string,Metadata>(), ledger=new Map<string,string>();
    for(const [index,input] of b.candidates.entries()) {
      let c:SupplyCandidate;
      try { c=validateCandidate(input); } catch(error) { result.rejectedInvalid++;result.items.push({inputId:String(index),classification:'INVALID',reason:error instanceof Error ? error.message : 'Invalid candidate'});continue; }
      // Producer-local ID is an audit label, not the identity used for deduplication.
      const {id:_id,name:_name,trendWeight:_weight,...content}=c;
      const evidenceHash=await fingerprint([source,content]), evidenceKey=`dna-supply:evidence:${evidenceHash}`;
      const seen=ledger.get(evidenceKey) || (await meta(db,evidenceKey))?.value;
      if(seen) {
        result.existing++;result.skipped++;
        result.matchedIds.push(seen);
        result.items.push({inputId:c.id,classification:'EXISTING',entryId:seen,reason:'Evidence already processed; name/ID changes do not add a record or increment weight'});
        continue;
      }
      const match=matchCandidate(c,entries);
      if(match.kind==='REVIEW') {result.rejectedInvalid++;result.items.push({inputId:c.id,classification:'REVIEW',entryId:match.entry?.id,reason:match.reason});continue;}
      let entry=match.entry;
      if(!entry) {
        const designHash=await fingerprint({...content,sourceLineage:[],sourceDate:'',evidence:'',season:'',pool:'',colorRelation:content.colorRelation});
        entry=mapCandidate(c,`${result.testRun ? 'dna-test' : 'dna-feed'}-${designHash.slice(0,32)}`,now);
        if(result.testRun) {entry.sourceType='dna-ingest-test';entry.name=`[TEST] ${entry.name}`.slice(0,100);}
        if(byId.has(entry.id)) throw new SupplyError('content identity collision; review candidate',409);
        entries.push(entry);byId.set(entry.id,entry);mutations.set(entry.id,entry);result.newDnaAdded++;
      } else {
        if(entry.status!=='active' || result.testRun) {
          result.existing++;result.skipped++;result.matchedIds.push(entry.id);
          result.items.push({inputId:c.id,classification:'EXISTING',entryId:entry.id,reason:'Administrator status preserved; test batches never mutate pre-existing entries'});
          continue;
        }
        if(match.kind==='EXISTING') result.existing++;
        const nextWeight=Math.max(entry.trendScore,c.trendWeight*10);
        if(nextWeight>entry.trendScore) {entry.trendScore=nextWeight;result.trendWeightUpdated++;}
        entry.updatedAt=now;mutations.set(entry.id,entry);
      }
      let m=metadata.get(entry.id);
      if(!m) {const stored=await meta(db,`dna-supply:entry:${entry.id}`);m=stored ? JSON.parse(stored.value) : {evidence:[],variants:[]};metadata.set(entry.id,m!);}
      if(m!.evidence.length>=256) throw new SupplyError('entry evidence audit capacity reached; review before continuing',409);
      m!.evidence.push({hash:evidenceHash,source,sourceDate:c.sourceDate,lineage:c.sourceLineage,text:c.evidence});
      if(match.kind==='VARIANT') {
        const variantHash=await fingerprint({colors:c.colors,placement:c.placement,composition:c.composition,expression:c.expression,finish:c.finish,logoStrategy:c.logoStrategy,culture:c.culture,emotion:c.emotion,attributes:c.attributes});
        if(!m!.variants.some(v=>v.hash===variantHash)) {
        if(m!.variants.length>=64)throw new SupplyError('entry variant audit capacity reached; review before continuing',409);
        m!.variants.push({hash:variantHash,candidate:c});result.variantAdded++;
        // Existing optional field already enters Creator's DNA prompt. Keep variants compact.
        if(entry.designDna) entry.designDna={...entry.designDna,innovationDirections:[...(entry.designDna.innovationDirections || []),`供给变体：${c.colors.map(x=>`${x.hex} ${x.percent}%`).join('/')}；${c.expression}；${c.finish}`.slice(0,300)].slice(-12)};
        }
      }
      ledger.set(evidenceKey,entry.id);result.matchedIds.push(entry.id);
      result.items.push({inputId:c.id,classification:match.kind,entryId:entry.id,reason:match.reason});
    }
    result.matchedIds=[...new Set(result.matchedIds)];
    if(dryRun) { result.creatorVerification=[]; return result; }
    const statements:D1PreparedStatement[]=[];
    // A failed fence inserts the already-present lock key: UNIQUE aborts the entire atomic batch.
    statements.push(db.prepare('INSERT INTO library_meta (key,value,updated_at) SELECT ?,?,? WHERE NOT EXISTS (SELECT 1 FROM library_meta WHERE key=? AND value=?)').bind(lockKey,'fence',now,lockKey,owner));
    for(const [id,e] of mutations) {
      const before=rows.results.find(row=>row.id===id);
      if(before) {
        statements.push(db.prepare('UPDATE design_library_entries SET trend_score=?,design_dna=?,updated_at=? WHERE id=? AND updated_at=? AND design_dna IS ? AND status=?').bind(e.trendScore,JSON.stringify(e.designDna),now,id,before.updated_at,before.design_dna,before.status));
        statements.push(db.prepare('INSERT INTO library_meta (key,value,updated_at) SELECT ?,?,? WHERE changes()!=1').bind(lockKey,'concurrent-edit',now));
      } else {
        statements.push(db.prepare('INSERT INTO design_library_entries (id,name,category,source_type,status,summary,emotion,palette,composition,techniques,culture_elements,material_fit,creative_risk,trend_score,source_url,observed_at,created_at,updated_at,design_dna) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)').bind(id,e.name,e.category,e.sourceType,e.status,e.summary,JSON.stringify(e.emotion),JSON.stringify(e.palette),e.composition,JSON.stringify(e.techniques),JSON.stringify(e.cultureElements),JSON.stringify(e.materialFit),e.creativeRisk,e.trendScore,e.sourceUrl!,e.observedAt!,e.createdAt,now,JSON.stringify(e.designDna)));
      }
    }
    for(const [id,m] of metadata) statements.push(putMeta(db,`dna-supply:entry:${id}`,m,now));
    for(const [key,id] of ledger) statements.push(db.prepare('INSERT INTO library_meta (key,value,updated_at) VALUES (?,?,?)').bind(key,id,now));
    result.successfulWriteIds=[...mutations.keys()];
    statements.push(putMeta(db,batchKey,{payloadHash,result,createdAt:now,evidenceKeys:[...ledger.keys()]},now));
    await db.batch(statements);
    result.creatorVerification=await verifyCreator(db,result.matchedIds);
    return result;
  } finally { await db.prepare('DELETE FROM library_meta WHERE key=? AND value=?').bind(lockKey,owner).run(); }
}

// Cleanup can remove only records created by this explicitly marked test batch.
// A subsequent administrator edit changes updated_at and protects the record.
export async function cleanupSupplyTest(db:D1Database,source:string,batchId:string) {
  const key=`dna-supply:batch:${await fingerprint([source,batchId])}`,record=await meta(db,key);
  if(!record)throw new SupplyError('test batch not found',404);
  const saved=JSON.parse(record.value);
  if(!saved.result.testRun)throw new SupplyError('only explicitly marked test batches can be cleaned',403);
  const deleted:string[]=[];
  for(const id of saved.result.successfulWriteIds) {
    const entry=await db.prepare("SELECT id FROM design_library_entries WHERE id=? AND source_type='dna-ingest-test' AND updated_at=?").bind(id,saved.createdAt).first();
    if(!entry)continue;
    const statements=[db.prepare("DELETE FROM design_library_entries WHERE id=? AND source_type='dna-ingest-test' AND updated_at=?").bind(id,saved.createdAt),db.prepare('DELETE FROM library_meta WHERE key=? AND NOT EXISTS (SELECT 1 FROM design_library_entries WHERE id=?)').bind(`dna-supply:entry:${id}`,id)];
    for(const evidenceKey of saved.evidenceKeys)statements.push(db.prepare('DELETE FROM library_meta WHERE key=? AND value=? AND NOT EXISTS (SELECT 1 FROM design_library_entries WHERE id=?)').bind(evidenceKey,id,id));
    const results=await db.batch(statements);if(results[0].meta.changes)deleted.push(id);
  }
  return {batchId,deletedIds:deleted,creatorVerification:await verifyCreator(db,saved.result.successfulWriteIds)};
}
