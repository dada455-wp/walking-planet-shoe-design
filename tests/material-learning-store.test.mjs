import test from 'node:test';
import assert from 'node:assert/strict';
import {memoryIndexedDb} from './helpers/memory-indexeddb.mjs';
import {encodePartMask} from '../lib/part-mask.ts';
import {MATERIAL_LEARNING_DB,MATERIAL_LEARNING_EVENT,materialOriginalHash,materialMaskHash,readSamples,recordSample,mineHistoricalSamples,mergeMaterialLearningSamples,previewMaterialLearningSamples} from '../lib/material-learning-store.ts';

globalThis.indexedDB=memoryIndexedDb();
const original=new File(['original shoe fixture bytes'],'original.png',{type:'image/png'});
const otherOriginal=new File(['different shoe fixture bytes'],'other.png',{type:'image/png'});
const sourceHash=await materialOriginalHash(original);
const mask=encodePartMask(new Uint8Array(16).fill(1),4,4);
const basePart={id:'part_1',name:'实际鞋面',kind:'surface',surface:'midfoot',material:'leather',selected:true,confirmed:true,candidate:false,points:[],mask};
const map=(part={})=>({version:2,flow:'drawn-regions-v4127',sourceHash,width:4,height:4,viewId:'left_outer',parts:[Object.fromEntries(Object.entries({...basePart,...part}).filter(([,v])=>v!==undefined))]});
const input=(extra={})=>({original,map:map(),partId:'part_1',features:[.1,.25,.9],featureVersion:'surface-texture-v1',provenance:'user-confirmed',...extra});
let next=0;
const account=()=>`material-store-test-${++next}`;
function rawRecord(key,value){return new Promise((resolve,reject)=>{const r=indexedDB.open(MATERIAL_LEARNING_DB,1);r.onsuccess=()=>{const db=r.result,tx=db.transaction('accounts',value===undefined?'readonly':'readwrite'),request=value===undefined?tx.objectStore('accounts').get(key):tx.objectStore('accounts').put(value,key);let result;request.onsuccess=()=>{result=request.result;};tx.oncomplete=()=>{db.close();resolve(result);};tx.onabort=tx.onerror=()=>reject(tx.error);};r.onerror=()=>reject(r.error);});}

test('explicit material confirmation is isolated by account and stores hashes/features, never another image or full mask',async()=>{
 const user=account(),saved=await recordSample(user,input());
 assert.equal(saved.status,'active');assert.equal(saved.provenance,'user-confirmed');
 assert.equal(saved.sourceHash,sourceHash);assert.equal(saved.maskHash,await materialMaskHash(mask));
 assert.equal(saved.area,16);assert.deepEqual(saved.bounds,{x:0,y:0,width:1,height:1});
 assert.deepEqual((await readSamples(user))[0],saved);assert.deepEqual(await readSamples(account()),[]);
 const raw=await rawRecord(user);const text=JSON.stringify(raw);
 assert.ok(!text.includes('original shoe fixture bytes'));assert.ok(!text.includes('data:image/'));assert.ok(!text.includes('"runs"'));assert.ok(!text.includes('"mask":'));assert.ok(!text.includes('"original":'));
});

test('same source/mask/label deduplicates across draft names; a historical duplicate cannot downgrade explicit evidence',async()=>{
 const user=account(),saved=await recordSample(user,input({sourceDraftId:'D1'}));
 const same=await recordSample(user,input({sourceDraftId:'D2'}));assert.equal(same.id,saved.id);assert.equal((await readSamples(user)).length,1);
 await recordSample(user,input({provenance:'historical-confirmation',features:[99],sourceDraftId:'old-D3'}));
 const [after]=await readSamples(user);assert.equal(after.status,'active');assert.equal(after.provenance,'user-confirmed');assert.deepEqual(after.features,saved.features);assert.equal(after.createdAt,saved.createdAt);
});

test('historical confirmations stay needs-review until the same original region is explicitly confirmed again',async()=>{
 const user=account(),historical=await recordSample(user,input({provenance:'historical-confirmation'}));
 assert.equal(historical.status,'needs-review');
 const reviewed=await recordSample(user,input({features:[.2,.3,.8]}));
 assert.equal(reviewed.id,historical.id);assert.equal(reviewed.status,'active');assert.equal(reviewed.provenance,'user-confirmed');assert.equal((await readSamples(user)).length,1);
});

test('contradictory materials on the exact original region quarantine both labels without deleting either',async()=>{
 const user=account();await recordSample(user,input());
 const conflict=await recordSample(user,input({map:map({material:'synthetic'})}));
 assert.equal(conflict.status,'conflict');
 let samples=await readSamples(user);assert.equal(samples.length,2);assert.deepEqual(new Set(samples.map(s=>s.material)),new Set(['leather','synthetic']));assert.ok(samples.every(s=>s.status==='conflict'));
 await recordSample(user,input());samples=await readSamples(user);assert.equal(samples.length,2);assert.ok(samples.every(s=>s.status==='conflict'));
});

test('sample admission rejects stale originals, generated image strings, predictions, unknown/mixed and unresolved or unconfirmed geometry',async()=>{
 const user=account();
 await assert.rejects(recordSample(user,input({original:otherOriginal})),/不匹配/);
 await assert.rejects(recordSample(user,input({original:'data:image/png;base64,generated'})),/原鞋文件/);
 await assert.rejects(recordSample(user,input({provenance:'model-prediction'})),/识别建议/);
 for(const part of [{confirmed:false},{confirmed:undefined},{candidate:true,selected:false},{material:'unknown',selected:false},{material:'composite'},{surface:'unconfirmed',selected:false},{boundaryWarning:'混入底齿须核边'},{mask:{width:4,height:4,runs:[0,8,7]}}]){
  await assert.rejects(recordSample(user,input({map:map(part)})));
 }
 await assert.rejects(recordSample(user,input({featureVersion:'bad version'})),/特征无效/);
 await assert.rejects(recordSample(user,input({features:[NaN]})),/特征无效/);
 await assert.rejects(recordSample(user,input({features:Array(513).fill(1)})),/特征无效/);
 assert.deepEqual(await readSamples(user),[]);
});

test('protected regions and differently labeled visible materials cannot be included in a material crop',async()=>{
 const user=account();
 for(const other of [{...basePart,id:'protected',kind:'logo',selected:false},{...basePart,id:'other',material:'mesh'}]){
  const m=map();m.parts.push(other);await assert.rejects(recordSample(user,input({map:m})),/保护部件或另一种/);
 }
 const m=map({selected:false});const saved=await recordSample(user,input({map:m}));assert.equal(saved.material,'leather');assert.equal(saved.status,'active');
});

test('history mining decodes only bound original blobs once per unique region; ten generated designs yield one review sample',async()=>{
 const user=account();let extracts=0;const drafts=Array.from({length:10},(_,i)=>({id:`D${i}`,originalPartMap:map(),originals:[{viewId:'left_outer',file:original}],imageUrl:'data:image/png;base64,GENERATED',views:['data:image/png;base64,VIEW'],revisionHistory:[{imageUrl:'data:image/png;base64,REVISION'}]}));
 const report=await mineHistoricalSamples(user,{drafts},{featureVersion:'surface-texture-v1',extractFeatures:async(file,selection)=>{extracts++;assert.equal(file,original);assert.deepEqual(selection,mask);return[.1,.25,.9];}});
 assert.deepEqual(report,{recorded:1,duplicates:9,skipped:0,reasons:{}});assert.equal(extracts,1);
 const [sample]=await readSamples(user);assert.equal(sample.provenance,'historical-confirmation');assert.equal(sample.status,'needs-review');assert.equal(sample.sourceDraftId,'D0');
 const again=await mineHistoricalSamples(user,{drafts},{featureVersion:'surface-texture-v1',extractFeatures:async()=>assert.fail('existing history must not be decoded again')});assert.equal(again.duplicates,10);assert.equal(again.recorded,0);
});

test('current uploads never supply a missing or mismatched original for a historical draft; position-only and old unconfirmed labels stay excluded',async()=>{
 const user=account();let extracts=0;
 const report=await mineHistoricalSamples(user,{drafts:[{id:'missing',originalPartMap:map(),imageUrl:'generated'},{id:'wrong',originalPartMap:map(),originals:[{viewId:'left_outer',file:otherOriginal}]},{id:'position',originalPartMap:{flow:'scope-choice-v4138',mode:'positions',positions:{rows:[{position:'upper',material:'leather'}]}}},{id:'old',originalPartMap:map({confirmed:undefined}),originals:[{viewId:'left_outer',file:original}]}],uploads:[{viewId:'left_outer',file:original}],originalPartMap:map()},{featureVersion:'surface-texture-v1',extractFeatures:async()=>{extracts++;return[1,2];}});
 assert.equal(report.recorded,1);assert.equal(extracts,1);assert.equal(report.reasons['missing-own-original'],1);assert.equal(report.reasons['source-mismatch'],1);assert.equal(report.reasons['missing-pixel-map'],1);assert.equal(report.reasons['unconfirmed-or-mixed-region'],1);
 assert.equal((await readSamples(user))[0].status,'needs-review');
});

test('feature failures are reported without changing history or inventing a sample',async()=>{
 const user=account();const draft={id:'D-fail',originalPartMap:map(),originals:[{viewId:'left_outer',file:original}],imageUrl:'kept-generated',name:'原稿保留'},before=structuredClone(draft);
 const report=await mineHistoricalSamples(user,{drafts:[draft]},{featureVersion:'surface-texture-v1',extractFeatures:async()=>{throw Error('decode failed');}});
 assert.deepEqual(report,{recorded:0,duplicates:0,skipped:1,reasons:{'feature-unavailable':1}});assert.deepEqual(draft,before);assert.deepEqual(await readSamples(user),[]);
});

test('unknown versions and malformed stored metadata fail closed and remain untouched',async()=>{
 const user=account(),future={version:999,samples:[],future:'preserve'};await rawRecord(user,future);
 await assert.rejects(readSamples(user),/版本或内容/);await assert.rejects(recordSample(user,input()),/版本或内容/);assert.deepEqual(await rawRecord(user),future);
 const other=account(),sample=await recordSample(other,input()),bad={version:1,samples:[{...sample,status:'active',provenance:'historical-confirmation'}]};await rawRecord(other,bad);
 await assert.rejects(readSamples(other),/版本或内容/);assert.deepEqual(await rawRecord(other),bad);
});

test('explicit correction supersedes the wrong label; an ordinary confirmation does not silently replace a contradiction',async()=>{
 const user=account();await recordSample(user,input());await recordSample(user,input({map:map({material:'mesh'})}));
 assert.ok((await readSamples(user)).every(s=>s.status==='conflict'));
 const corrected=await recordSample(user,input({map:map({material:'mesh'}),replaceConflict:true}));
 assert.equal(corrected.status,'active');assert.equal(corrected.material,'mesh');
 let samples=await readSamples(user);const old=samples.find(s=>s.material==='leather');assert.equal(old.status,'superseded');assert.equal(old.supersededBy,corrected.id);
 await recordSample(user,input({provenance:'historical-confirmation'}));samples=await readSamples(user);assert.equal(samples.find(s=>s.material==='leather').status,'superseded');assert.equal(samples.find(s=>s.material==='mesh').status,'active');
 await assert.rejects(recordSample(user,input({provenance:'historical-confirmation',replaceConflict:true})),/明确确认材质/);
});

test('backup merge unions/deduplicates samples and never downgrades active evidence to historical needs-review',async()=>{
 const originAccount=account(),active=await recordSample(originAccount,input());
 const historical={...active,status:'needs-review',provenance:'historical-confirmation',updatedAt:'2099-01-01T00:00:00.000Z',features:[.8]};
 const target=account();await recordSample(target,input());
 const merged=await mergeMaterialLearningSamples(target,[active,historical,active]);
 assert.equal(merged.length,1);assert.equal(merged[0].status,'active');assert.equal(merged[0].provenance,'user-confirmed');assert.deepEqual(merged[0].features,active.features);
 const other=await recordSample(originAccount,input({original:otherOriginal,map:{...map(),sourceHash:await materialOriginalHash(otherOriginal)}}));
 assert.equal((await mergeMaterialLearningSamples(target,[other])).length,2);assert.equal((await readSamples(target)).length,2);
});

test('backup merge preserves explicit corrections against stale snapshots and isolates newly conflicting labels',async()=>{
 const originAccount=account(),old=await recordSample(originAccount,input());
 const corrected=await recordSample(originAccount,input({map:map({material:'mesh'}),replaceConflict:true}));
 const correctedSnapshot=await readSamples(originAccount),target=account();
 await mergeMaterialLearningSamples(target,correctedSnapshot);await mergeMaterialLearningSamples(target,[old]);
 let samples=await readSamples(target);assert.equal(samples.find(s=>s.material==='leather').status,'superseded');assert.equal(samples.find(s=>s.id===corrected.id).status,'active');
 const unrelatedAccount=account(),newConflict=await recordSample(unrelatedAccount,input({map:map({material:'woven'})}));
 await mergeMaterialLearningSamples(target,[newConflict]);samples=await readSamples(target);assert.equal(samples.find(s=>s.material==='leather').status,'superseded');assert.ok(samples.filter(s=>s.material!=='leather').every(s=>s.status==='conflict'));
});

test('an imported malformed schema or mismatched identity is rejected before any union write',async()=>{
 const user=account(),sample=await recordSample(user,input()),before=await rawRecord(user);
 await assert.rejects(mergeMaterialLearningSamples(user,[sample,{...sample,features:[Infinity]}]),/结构不完整/);
 await assert.rejects(mergeMaterialLearningSamples(user,[{...sample,id:'f'.repeat(64)}]),/摘要不匹配/);
 await assert.rejects(mergeMaterialLearningSamples(user,[{...sample,imageUrl:'data:image/png;base64,NOT_ALLOWED'}]),/结构不完整/);
 assert.deepEqual(await rawRecord(user),before);
});

test('record and backup merge announce the owning account only after success; reads and failures are silent',async()=>{
 const previousWindow=globalThis.window,previousEvent=globalThis.CustomEvent;
 const events=[];globalThis.window={dispatchEvent:event=>{events.push(event);return true;}};
 globalThis.CustomEvent=class extends Event{constructor(type,options){super(type);this.detail=options.detail;}};
 try{
  const user=account(),sample=await recordSample(user,input());assert.equal(events.length,1);assert.equal(events[0].type,MATERIAL_LEARNING_EVENT);assert.deepEqual(events[0].detail,{account:user});
  await readSamples(user);assert.equal(events.length,1);
  await mergeMaterialLearningSamples(user,[sample]);assert.equal(events.length,2);assert.deepEqual(events[1].detail,{account:user});
  await assert.rejects(recordSample(user,input({original:otherOriginal})));await assert.rejects(mergeMaterialLearningSamples(user,[{}]));assert.equal(events.length,2);
 }finally{if(previousWindow===undefined)delete globalThis.window;else globalThis.window=previousWindow;if(previousEvent===undefined)delete globalThis.CustomEvent;else globalThis.CustomEvent=previousEvent;}
});

test('pure migration preview validates and reconciles conflicts without writing any database, changing inputs or dispatching an event',async()=>{
 const target=account(),active=await recordSample(target,input()),other=account(),incoming=await recordSample(other,input({map:map({material:'mesh'})}));
 const before=await rawRecord(target),current=[active],values=[incoming],copy=structuredClone([current,values]);
 const oldWindow=globalThis.window;globalThis.window={dispatchEvent:()=>assert.fail('preview cannot dispatch')};
 try{
  const preview=await previewMaterialLearningSamples(current,values);assert.equal(preview.length,2);assert.ok(preview.every(s=>s.status==='conflict'));
  assert.deepEqual([current,values],copy);assert.deepEqual(await rawRecord(target),before);assert.equal((await readSamples(target))[0].status,'active');
  preview[0].features[0]=99;assert.deepEqual([current,values],copy,'preview must not expose input arrays by reference');
  await assert.rejects(previewMaterialLearningSamples([{...active,id:'f'.repeat(64)}],values),/摘要不匹配/);
  await assert.rejects(previewMaterialLearningSamples(current,[{...incoming,version:999}]),/结构不完整/);
  assert.deepEqual(await rawRecord(target),before);
 }finally{if(oldWindow===undefined)delete globalThis.window;else globalThis.window=oldWindow;}
});
