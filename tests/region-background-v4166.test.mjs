import test from 'node:test';
import assert from 'node:assert/strict';
import {changeDesignScope} from '../lib/position-design.ts';
import {workflow} from './helpers/design-workflow-fixture.mjs';

const frame={id:'frame',position:'upper',component:'overlay-frame',material:'film'};
function run(note,revision=166,material='film'){
 return workflow({numberedRevision:revision,count:1,seed:184,materials:[],surfaces:[],
  uiDefaults:true,uiLaceTreatment:'original',automaticDesignMix:false,intent:'【构图参考:free】',
  originalPartMap:changeDesignScope(undefined,'positions',{version:2,flow:'position-materials-v4138',
   rows:[{...frame,material,note}]})});
}

test('new and old saved protocols keep their own background color interpretation on both paths',async()=>{
 for(const revision of [160,166]){
  const result=await run('橙色背景，黑色方块',revision);
  assert.equal(result.calls.length,1,result.messages.join('\n'));
  const call=result.calls[0];
  assert.equal(call.prepareStatus,200,JSON.stringify(call.prepared));
  assert.equal(call.relayStatus,200);
  assert.equal(call.prompt,call.outboundPrompt);
  const region=JSON.parse(call.fields.positionExecutionPlan).regions[0];
  assert.equal(region.base,revision===166?'planned-color':'original');
  if(revision===166){
   assert.equal(region.baseColor,'橙色');
   assert.deepEqual(region.colors,['橙色','黑色']);
   assert.match(region.shape,/黑色方块/);
  }
 }
});

test('restricted material and explicit original base do not gain a full recolor',async()=>{
 const limited=await run('橙色背景，黑色小花',166,'suede');
 assert.equal(limited.calls.length,0);
 assert.match(limited.messages.join('\n'),/低覆盖|冲突/);
 const preserved=await run('不改底色，画黑色方块');
 assert.equal(preserved.calls.length,1,preserved.messages.join('\n'));
 assert.equal(JSON.parse(preserved.calls[0].fields.positionExecutionPlan).regions[0].base,'original');
});
