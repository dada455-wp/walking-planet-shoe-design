import test from 'node:test';
import assert from 'node:assert/strict';
import {compileDesignExecutionPlan,isDesignExecutionPlan} from '../lib/design-execution-plan.ts';
import {designHypothesisPrompt} from '../lib/design-hypothesis.ts';
import {workflow} from './helpers/design-workflow-fixture.mjs';

const base=()=>({layers:[
  {id:'original',role:'retained-anchor',medium:'original',resourceIds:['base'],dependsOn:[],instruction:'原色作为背景'},
  {id:'main',role:'primary',medium:'surface',resourceIds:['region:midfoot'],dependsOn:['original'],formKey:'filled-color-field',craftKey:'precision-mask',instruction:'在原覆件完整宽度内形成粉白渐变，黑色网窗保留。'},
],scope:{surfaces:['midfoot'],keepLogo:true},selected:{composition:'material-finish-contrast'},decisions:[{element:'配色',choice:'粉白与黑色对比'}],originalBaseRole:'黑色背景',intent:'完整覆件渐变',sources:[],assumptions:[],formalStrategy:'明暗对比',supportRole:'原色衬托'});

test('execution plan uses actual final carrier and preserves complete design instruction',()=>{
 const input=base(),before=structuredClone(input),out=compileDesignExecutionPlan(input);
 assert.deepEqual(input,before);assert.deepEqual(out.layers,input.layers);
 assert.equal(out.executionPlan.action,'完整色面');assert.deepEqual(out.executionPlan.primaryResources,['region:midfoot']);
 assert.equal(out.executionPlan.imageReview,'pending');assert.equal(out.executionPlan.steps.length,6);
 assert.equal(out.executionPlan.actions[0].task,input.layers[1].instruction);
 assert.ok(out.executionPlan.steps[2].task.includes('粉白与黑色对比'));
 const prompt=designHypothesisPrompt(out);
 assert.equal(prompt.split('DESIGN_EXECUTION_V1').length,2);
 assert.ok(prompt.includes(input.layers[1].instruction));
 assert.equal(compileDesignExecutionPlan(out),out);
});
test('limited mesh stays local, explicit contour and single-color fields remain valid',()=>{
 for(const [form,craft,action] of [['material-limited-pattern','sparse-surface-trace','局部透明或稀疏表达'],['structural-contour-reading','line-illustration','有主次的轮廓与负形']]){
  const input=base();Object.assign(input.layers[1],{formKey:form,craftKey:craft});
  const plan=compileDesignExecutionPlan(input).executionPlan;
  assert.equal(plan.action,action);assert.equal(plan.supportLayerIds.length,0);
  assert.match(plan.steps[3].task,/不为凑层数/);
 }
});
test('missing primary, scope expansion, missing dependency and cycles stop before generation',()=>{
 const cases=[h=>h.layers.splice(1,1),h=>h.layers[1].resourceIds.push('region:sidewall'),h=>h.layers[1].dependsOn.push('missing'),h=>h.layers[0].dependsOn.push('main')];
 for(const mutate of cases){const h=base();mutate(h);assert.throws(()=>compileDesignExecutionPlan(h),/尚未调用图片服务/);}
});
test('saved legacy prompt remains frozen without inferred execution steps',()=>{
 const h=base();assert.equal(h.executionPlan,undefined);assert.ok(!designHypothesisPrompt(h).includes('DESIGN_EXECUTION_V1'));
});
test('unknown restored plans are hidden instead of crashing the card or being recompiled',()=>{
 for(const value of [undefined,null,{}, {version:2}, {...compileDesignExecutionPlan(base()).executionPlan,steps:{}}, {...compileDesignExecutionPlan(base()).executionPlan,actions:[null]}])
  assert.equal(isDesignExecutionPlan(value),false);
 assert.throws(()=>compileDesignExecutionPlan({...base(),executionPlan:{version:2}}),/格式未知/);
});
test('actual page sends the new sequence exactly once through both transports without new analysis calls',async()=>{
 for(const options of [
  {count:3,materials:['mesh','film','composite'],surfaces:['forefoot','midfoot','quarter'],uiDefaults:true},
  {count:3,materials:['leather','synthetic'],surfaces:['toe','forefoot','midfoot','quarter','heel','logo'],intent:'漫画手绘',uiDefaults:true},
  {count:1,materials:['mesh'],surfaces:['midfoot'],uiDefaults:true},
  {count:1,materials:['leather'],surfaces:['logo'],intent:'只改Logo，Logo渐变',uiDefaults:true},
 ]){
  const result=await workflow(options);
  assert.equal(result.calls.length,options.count,result.messages.join(';'));
  for(const call of result.calls){
   assert.equal(call.prepareStatus,200);assert.equal(call.relayStatus,200);assert.equal(call.prompt,call.outboundPrompt);
   assert.equal(call.prompt.split('DESIGN_EXECUTION_V1').length,2);
   assert.ok(call.fields.styleDirective.length<=5900);
   assert.ok(!call.prompt.includes('SHOE_PHOTO_FACTS_V1'));
  }
 }
});
