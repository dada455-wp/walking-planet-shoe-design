import test from 'node:test';
import assert from 'node:assert/strict';
import {workflow,programs} from './helpers/design-workflow-fixture.mjs';
import data from '../lib/reference-programs-v421.json' with {type:'json'};
import {compileReferenceTransfer,sourceLayerCraft} from '../lib/reference-transfer-plan.ts';
import {refineSurfaceCraft} from '../lib/surface-craft-language.ts';

async function sourceCase(sid,options={}){
 const v=data.sourceMapping.find(v=>v.sourceId===sid);
 return workflow({count:1,seed:3,programOnly:true,referencePrograms:programs.filter(p=>v.programIds.includes(p.id)),sourceVariants:[v],intent:sid==='N126'?'线条为主':'',...options});
}
test('three screenshot sources retain their distinctive relation through actual page and both transports',async()=>{
 for(const [sid,action,anchor] of [
  ['N064',/碎片、细点/,/覆盖与粒径同时衰减/],
  ['N165',/微小亮点/,/保留点间底色/],
  ['N126',/少量外围长边/,/内层M形支架保留原样/],
 ]){
  const r=await sourceCase(sid);assert.equal(r.calls.length,1,r.messages.join(';'));
  const draft=r.drafts[0],h=draft.designHypothesis,call=r.calls[0];
  assert.equal(h.referenceTransfer.sourceId,sid);assert.equal(draft.referenceImagePlan.sourceId,sid);
  assert.match(h.executionPlan.action,action);assert.match(h.bodyPlan.instruction,anchor);
  assert.equal((call.prompt.match(/REFERENCE_TRANSFER_V1 /g)||[]).length,1);
  assert.match(call.prompt,anchor);assert.equal(call.prompt,call.outboundPrompt);
  assert.equal(call.prepareStatus,200);assert.equal(call.relayStatus,200);
  assert.doesNotMatch(call.prompt,/成图第一眼必须看见/);
  assert.equal(h.executionPlan.imageReview,'pending');
  if(sid==='N165'){
   assert.equal(h.layers.find(l=>l.id==='program:grain').craftKey,'controlled-splatter');
   assert.equal(h.layers.find(l=>l.id==='program:material-response').craftKey,'controlled-splatter');
   assert.doesNotMatch(call.prompt,/主形尺度[^\n]*成片纹样/);
  }
  if(sid==='N126')assert.doesNotMatch(h.bodyPlan.scale,/完整漫画线画/);
 }
});
test('source-specific form does not expand scope, modify palette or mutate a saved hypothesis',async()=>{
 const r=await sourceCase('N064',{intent:'只用蓝色，只改外侧中腰',surfaces:['midfoot'],materials:['leather']});
 assert.equal(r.calls.length,1,r.messages.join(';'));
 const h=r.drafts[0].designHypothesis;
 assert.deepEqual(h.scope.surfaces,['midfoot']);assert.ok(h.layers.filter(l=>l.medium==='surface').every(l=>l.resourceIds.every(id=>id==='region:midfoot')));
 assert.equal(compileReferenceTransfer(h),h);
 const saved={...h,referenceTransfer:undefined};assert.equal(compileReferenceTransfer(saved),saved);
});
test('source hash and program gate preferred craft, unavailable materials never gain it',()=>{
 const v=data.sourceMapping.find(v=>v.sourceId==='N165');
 assert.equal(sourceLayerCraft(v,'grain-field-primary','grain',['controlled-splatter']),'controlled-splatter');
 assert.equal(sourceLayerCraft({...v,sha256:'wrong'},'grain-field-primary','grain',['controlled-splatter']),undefined);
 assert.equal(sourceLayerCraft(v,'other-program','grain',['controlled-splatter']),undefined);
 assert.equal(sourceLayerCraft(v,'grain-field-primary','grain',['line-illustration']),undefined);
});
test('unobserved source craft detail cannot be invented by random refinement; legacy callers retain behavior',()=>{
 const craft={key:'drybrush-patina',name:'定向干刷旧化',instruction:'按已有旧化关系执行',boundary:'原边界'};
 assert.equal(refineSurfaceCraft(craft,'没有具体细分证据',()=>0,true),craft);
 assert.equal(refineSurfaceCraft(craft,'明确海绵拍染',()=>0,true).detailKey,'sponge-mottle');
 assert.ok(refineSurfaceCraft(craft,'没有具体细分证据',()=>0).detailKey);
});
