import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import boards from '../lib/reference-boards-v477.json' with {type:'json'};
import programs from '../lib/reference-programs-v421.json' with {type:'json'};
import {prepareReferenceImagePlan,preparedReferenceFile,validateReferenceImagePlan} from '../lib/reference-image-plan.ts';
import {workflow} from './helpers/design-workflow-fixture.mjs';

const bytesFor=url=>readFileSync(new URL('../public'+url,import.meta.url));
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
function jpegSize(b){
 for(let p=2;p<b.length;){assert.equal(b[p++],255);const marker=b[p++];if(marker===0xd9||marker===0xda)break;const n=b.readUInt16BE(p);if([0xc0,0xc1,0xc2].includes(marker))return [b.readUInt16BE(p+5),b.readUInt16BE(p+3)];p+=n;}
 throw Error('No JPEG dimensions');
}
test('all 152 prepared boards have verified bytes, dimensions and exact source mapping',()=>{
 assert.equal(boards.length,152);
 for(const board of boards){
  const bytes=bytesFor(board.url);
  assert.equal(hash(bytes),board.boardSha256);assert.deepEqual(jpegSize(bytes),[2400,2000]);
  assert.ok(bytes.length<2_000_000);
  assert.ok(board.crop[3]-board.crop[1]<board.sourceSize[1]);
 }
 for(const variant of programs.sourceMapping){
  const plan=prepareReferenceImagePlan({referenceProgram:{},referenceVariant:variant});
  assert.ok(plan,variant.sourceId);assert.equal(plan.sourceSha256,variant.sha256);
 }
});
test('missing, mismatched or open references never borrow another completed shoe',()=>{
 const b=boards[0],variant={sourceId:b.sourceIds[0],sha256:b.sha256};
 assert.equal(prepareReferenceImagePlan({referenceVariant:variant}),undefined);
 assert.equal(prepareReferenceImagePlan({referenceProgram:{},referenceVariant:{...variant,sha256:'wrong'}}),undefined);
 const plan=prepareReferenceImagePlan({referenceProgram:{},referenceVariant:variant});
 assert.equal(validateReferenceImagePlan({...plan,url:boards[1].url}),false);
});
test('prepared image returns exact JPEG, rejects unreadable/corrupted bytes before generation',async()=>{
 const b=boards[0],plan=prepareReferenceImagePlan({referenceProgram:{},referenceVariant:{sourceId:b.sourceIds[0],sha256:b.sha256}});
 const file=await preparedReferenceFile(plan,'ref.jpg',async url=>new Response(bytesFor(url)));
 assert.equal(hash(Buffer.from(await file.arrayBuffer())),b.boardSha256);
 await assert.rejects(preparedReferenceFile(plan,'ref.jpg',async()=>new Response('missing',{status:404})),/读取失败/);
 await assert.rejects(preparedReferenceFile(plan,'ref.jpg',async()=>new Response('corrupt')),/校验失败/);
});
test('new page preserves source analysis without sending its shoe; legacy retry retains exact board bytes',async()=>{
 const state=await workflow({count:1,programOnly:true,includeEstablishedMethods:false});
 assert.equal(state.calls.length,1,JSON.stringify(state.messages));
 const draft=state.drafts[0],call=state.calls[0];assert.ok(draft.referenceImagePlan);
 const roles=JSON.parse(call.fields.imageRoles);assert.equal(roles.includes('DESIGN_REFERENCE'),false);
 assert.equal(draft.referenceInputPolicy,'relationship-only-v482');
 const expected=draft.referenceImagePlan.boardSha256;
 assert.equal(call.prepareStatus,200);assert.equal(call.relayStatus,200);
 assert.match(call.prompt,/TARGET-ONLY EDIT INPUT/);assert.equal(call.prompt,call.outboundPrompt);
 const saved=JSON.parse(JSON.stringify(draft));
 const retry=await state.actual.masterReferenceFile(saved);
 assert.equal(retry,undefined);
 delete saved.referenceInputPolicy;
 const legacy=await state.actual.masterReferenceFile(saved);
 assert.equal(hash(Buffer.from(await legacy.arrayBuffer())),expected);
 const old=await state.actual.masterReferenceFile({id:'old',name:'old',referenceImageKey:'legacy-key'});
 assert.match(await old.text(),/legacy-key/);
});
test('new relationship-only page does not fetch boards; legacy corrupt reference still stops before paid call',async()=>{
 const state=await workflow({count:1,programOnly:true,referenceBoardRead:async()=>new Response('missing',{status:404})});
 assert.equal(state.calls.length,1);
 const legacy={...state.drafts[0]};delete legacy.referenceInputPolicy;
 await assert.rejects(state.actual.masterReferenceFile(legacy),/读取失败/);
});
