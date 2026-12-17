import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {memoryIndexedDb} from './helpers/memory-indexeddb.mjs';
import {encodePartMask,maskArea} from '../lib/part-mask.ts';
import {partMaskIntersectionArea} from '../lib/part-region-conflicts.ts';
import * as store from '../lib/confirmed-shoe-regions-store.ts';

const databases=new Map();
globalThis.indexedDB={open(name){if(!databases.has(name))databases.set(name,memoryIndexedDb());return databases.get(name).open();}};
const original=new File(['confirmed original pixels'],'original.png',{type:'image/png'});
const sourceHash=createHash('sha256').update(Buffer.from(await original.arrayBuffer())).digest('hex');
const width=16,height=12;
const mask=(x0=0,x1=8)=>encodePartMask(Uint8Array.from({length:width*height},(_,i)=>Number(i%width>=x0&&i%width<x1)),width,height);
const part=(patch={})=>({id:'panel',name:'本人核对的原鞋裁片',kind:'surface',surface:'midfoot',material:'leather',selected:true,confirmed:true,candidate:false,points:[],mask:mask(),...patch});
const map=(parts=[part()])=>({version:2,flow:'drawn-regions-v4127',sourceHash,width,height,viewId:'left_outer',parts});
const input=(patch={})=>({original,map:map(),confirmedPartId:'panel',provenance:'user-confirmed',...patch});
let sequence=0;const account=()=>`confirmed-regions-${++sequence}`;
const deferred=()=>{let resolve;const promise=new Promise(r=>{resolve=r;});return {promise,resolve};};
async function rawRecord(account,value){const db=await new Promise(resolve=>{const request=indexedDB.open(store.CONFIRMED_SHOE_REGIONS_DB,1);request.onsuccess=()=>resolve(request.result);});try{return await new Promise((resolve,reject)=>{const tx=db.transaction('accounts',value===undefined?'readonly':'readwrite'),s=tx.objectStore('accounts'),r=value===undefined?s.get(account):s.put(value,account);let result;r.onsuccess=()=>{result=r.result;};tx.oncomplete=()=>resolve(result);tx.onabort=tx.onerror=()=>reject(tx.error);});}finally{db.close();}}

test('an explicit boundary and material confirmation persists exact pixels without texture features and is isolated by account',async()=>{
 const owner=account(),record=await store.recordConfirmedShoeRegions(owner,input());
 assert.equal(record.provenance,'user-confirmed');assert.equal(record.map.parts[0].material,'leather');assert.deepEqual(record.map.parts[0].mask,mask());
 assert.ok(!('features' in record));assert.ok(!('original' in record));assert.deepEqual(await store.readConfirmedShoeRegions(owner),[record]);assert.deepEqual(await store.readConfirmedShoeRegions(account()),[]);
 assert.deepEqual(store.findConfirmedShoeRegions([record],sourceHash,width,height),record);
 assert.equal(store.findConfirmedShoeRegions([record],'f'.repeat(64),width,height),undefined);
 assert.equal(store.findConfirmedShoeRegions([record],sourceHash,width+1,height),undefined);
 assert.equal(store.findConfirmedShoeRegions([record],sourceHash,width,height,'left_inner'),undefined);
});

test('predictions, unconfirmed materials, stale originals and unresolved geometry cannot become boundary examples',async()=>{
 const owner=account();
 await assert.rejects(store.recordConfirmedShoeRegions(owner,input({provenance:'model-prediction'})),/自动预测/);
 await assert.rejects(store.recordConfirmedShoeRegions(owner,input({original:new File(['different'],'other.png')})),/不匹配/);
 await assert.rejects(store.recordConfirmedShoeRegions(owner,input({original:'generated-image-url'})),/原鞋/);
 for(const patch of [{confirmed:false},{candidate:true,selected:false},{material:'unknown',selected:false},{material:'composite'},{boundaryWarning:'边界待修'}])await assert.rejects(store.recordConfirmedShoeRegions(owner,input({map:map([part(patch)])})));
 await assert.rejects(store.recordConfirmedShoeRegions(owner,input({confirmedPartId:'not-confirmed'})),/本次明确确认/);
 assert.deepEqual(await store.readConfirmedShoeRegions(owner),[]);
});

test('a new confirmation replaces this photo snapshot instead of unioning removed or corrected old boundaries',async()=>{
 const owner=account(),oldMap=map([part(),part({id:'right',material:'mesh',mask:mask(8,16)})]);
 const old=await store.recordConfirmedShoeRegions(owner,input({map:oldMap}));
 const latest=await store.recordConfirmedShoeRegions(owner,input({map:map([part({id:'right',material:'mesh',mask:mask(9,16)})]),confirmedPartId:'right'}));
 const [saved]=await store.readConfirmedShoeRegions(owner);assert.equal(saved.id,old.id);assert.equal(saved.createdAt,old.createdAt);assert.equal(saved.contentHash,latest.contentHash);assert.equal(saved.map.parts.length,1);assert.equal(saved.map.parts[0].id,'right');assert.deepEqual(saved.map.parts[0].mask,mask(9,16));
});

test('two confirmations in the same clock tick have ordered revisions so backup merge cannot resurrect the older boundary',async()=>{
 const RealDate=Date,fixed=RealDate.parse('2026-11-20T12:00:00.000Z');let first,latest;globalThis.Date=class extends RealDate{constructor(...args){super(...(args.length?args:[fixed]));}static now(){return fixed;}};
 try{const owner=account();first=await store.recordConfirmedShoeRegions(owner,input());latest=await store.recordConfirmedShoeRegions(owner,input({map:map([part({material:'mesh'})])}));}finally{globalThis.Date=RealDate;}
 assert.ok(RealDate.parse(latest.updatedAt)>RealDate.parse(first.updatedAt));assert.equal((await store.previewConfirmedShoeRegions([first],[latest]))[0].map.parts[0].material,'mesh');
});

test('an earlier slow hash cannot replace a later explicit correction for the same photo',async()=>{
 const owner=account(),wait=deferred(),bytes=await original.arrayBuffer(),slow=new File([bytes],'slow-original.png');slow.arrayBuffer=()=>wait.promise;
 const earlier=store.recordConfirmedShoeRegions(owner,input({original:slow}));
 await store.recordConfirmedShoeRegions(owner,input({map:map([part({material:'mesh'})])}));
 wait.resolve(bytes);await assert.rejects(earlier,/更新的确认/);
 assert.equal((await store.readConfirmedShoeRegions(owner))[0].map.parts[0].material,'mesh');
});

test('source and account lifecycle guards reject a delayed confirmation before it writes any record',async()=>{
 const owner=account(),wait=deferred(),bytes=await original.arrayBuffer(),slow=new File([bytes],'delayed-original.png');slow.arrayBuffer=()=>wait.promise;let current=true;
 const pending=store.recordConfirmedShoeRegions(owner,input({original:slow,stillCurrent:()=>current}));current=false;wait.resolve(bytes);
 await assert.rejects(pending,/原图或账号已变化/);assert.deepEqual(await store.readConfirmedShoeRegions(owner),[]);
});

test('known protection and different confirmed materials cannot be stored as one active design boundary',async()=>{
 for(const other of [part({id:'logo',kind:'logo',selected:false}),part({id:'other-material',material:'mesh'})]){
  const owner=account();await assert.rejects(store.recordConfirmedShoeRegions(owner,input({map:map([part(),other])})),/保护范围或另一种材质/);assert.deepEqual(await store.readConfirmedShoeRegions(owner),[]);
 }
});

test('a different region confirmation stores a merely-preserved auto-prefill as an unknown-material lock, never a human material label',async()=>{
 const owner=account(),preserved=part({id:'preserve-only',selected:false,material:'mesh',mask:mask(8,16)});
 const saved=await store.recordConfirmedShoeRegions(owner,input({map:map([part(),preserved])}));
 const lock=saved.map.parts.find(p=>p.id===preserved.id);assert.equal(lock.material,'unknown');assert.equal(lock.selected,false);assert.deepEqual(lock.mask,preserved.mask);
});

test('a prior explicit material-and-preserve confirmation survives a later complete snapshot only at its exact unchanged mask',async()=>{
 const owner=account(),preserved=part({id:'confirmed-preserve',selected:false,material:'mesh',mask:mask(8,16)});
 await store.recordConfirmedShoeRegions(owner,input({map:map([preserved]),confirmedPartId:preserved.id}));
 const saved=await store.recordConfirmedShoeRegions(owner,input({map:map([part(),preserved])}));assert.equal(saved.map.parts.find(p=>p.id===preserved.id).material,'mesh');
 const changed={...preserved,mask:mask(9,16)},latest=await store.recordConfirmedShoeRegions(owner,input({map:map([part(),changed])}));assert.equal(latest.map.parts.find(p=>p.id===preserved.id).material,'unknown');
});

test('reuse keeps current locks, clips their pixels, carries material and grants no old design action or permission',async()=>{
 const record=await store.recordConfirmedShoeRegions(account(),input({map:map([part({designNote:'红色做旧',designMode:'independent'})])}));
 assert.ok(!('designNote' in record.map.parts[0]));assert.ok(!('designMode' in record.map.parts[0]));
 const lock=part({id:'current-logo',name:'原标',kind:'logo',selected:false,mask:mask(0,2)}),current=map([lock,part({id:'unconfirmed-old',candidate:true,confirmed:false,selected:false,mask:mask(8,16)})]);const before=structuredClone([record,current]);
 const reused=store.reuseConfirmedShoeRegions(record,current);assert.deepEqual([record,current],before);assert.deepEqual(reused.parts.find(p=>p.id===lock.id),lock);assert.ok(!reused.parts.some(p=>p.id==='unconfirmed-old'));
 const candidate=reused.parts.find(p=>p.candidate);assert.equal(candidate.material,'leather');assert.equal(candidate.confirmed,false);assert.equal(candidate.selected,false);assert.equal(maskArea(candidate.mask),6*height);assert.equal(partMaskIntersectionArea(candidate.mask,lock.mask),0);
 assert.throws(()=>store.reuseConfirmedShoeRegions(record,{...current,sourceHash:'f'.repeat(64)}),/不匹配/);
});

test('portable preview validates the full snapshot and uses one newer snapshot without writing the account store',async()=>{
 const owner=account(),older=await store.recordConfirmedShoeRegions(owner,input()),newer=await store.recordConfirmedShoeRegions(account(),input({map:map([part({material:'mesh',mask:mask(8,16)})])}));newer.updatedAt='2099-01-01T00:00:00.000Z';
 const before=await rawRecord(owner),records=await store.previewConfirmedShoeRegions([older],[newer]);assert.equal(records.length,1);assert.equal(records[0].map.parts[0].material,'mesh');assert.deepEqual(records[0].map.parts[0].mask,mask(8,16));assert.deepEqual(await rawRecord(owner),before);
 records[0].map.parts[0].name='changed-copy';assert.notEqual(newer.map.parts[0].name,'changed-copy');
 assert.equal((await store.mergeConfirmedShoeRegions(owner,[newer]))[0].map.parts[0].material,'mesh');
});

test('malformed/future records or mismatched content digests fail without clearing the existing snapshot',async()=>{
 const owner=account(),record=await store.recordConfirmedShoeRegions(owner,input()),before=await rawRecord(owner);
 for(const invalid of [null,{},[{...record,version:999}],[{...record,id:'f'.repeat(64)}],[{...record,map:{...record.map,parts:[part({material:'mesh'})]}}],[{...record,original:'private-file'}]])await assert.rejects(store.mergeConfirmedShoeRegions(owner,invalid));
 assert.deepEqual(await rawRecord(owner),before);
 const futureAccount=account(),future={version:999,records:[record],future:'preserve'};await rawRecord(futureAccount,future);await assert.rejects(store.readConfirmedShoeRegions(futureAccount),/版本或内容/);await assert.rejects(store.recordConfirmedShoeRegions(futureAccount,input()),/版本或内容/);assert.deepEqual(await rawRecord(futureAccount),future);
});
