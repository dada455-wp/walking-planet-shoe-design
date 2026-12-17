import test from 'node:test';
import assert from 'node:assert/strict';
import { buildLaceEntityPlan, parseLaceEntityPlan, laceEntityPlanPrompt, validateLaceEntityPlan } from '../lib/lace-entity-plan.ts';
import { assessLaceDesignNeed, parseLaceDesignNeed, validateLaceDesignNeedAction } from '../lib/lace-design-need.ts';
import { dLaceMasterPrompt, dLaceSourceIds } from '../lib/d-lace-evidence.ts';
import { workflow, createRouteFixture } from './helpers/design-workflow-fixture.mjs';

const options={count:2,seed:13,lace:'front-back',closureSystem:'ordinary',materials:['leather'],surfaces:['forefoot','midfoot','quarter','heel'],intent:'鞋带使用蓝色和青色，两根完整单色鞋带，前后分区，不新增孔'};
const runPromise=workflow(options);
async function send(call,plan,transport) {
 const route=createRouteFixture(),body=new FormData();
 for(const [key,value] of Object.entries({...call.fields,laceEntityPlan:JSON.stringify(plan),transport,relayBaseUrl:'https://fixture.invalid/v1',relayApiKey:'fixture'})) body.append(key,String(value));
 for(const file of call.files) body.append('images',file);
 const response=await route.POST(new Request('https://fixture.invalid/api/design',{method:'POST',body}));
 return {response,route};
}
test('explicit front/back passes the actual page and both transports with one partition authority',async()=>{
 const run=await runPromise;
 assert.equal(run.calls.length,2,run.messages.join(';'));
 for(const call of run.calls){
  assert.ok(Number(/^V4\.(\d+)$/.exec(call.fields.clientBuild)?.[1]) >= 69);
  assert.equal(call.prepareStatus,200,JSON.stringify(call.prepared));
  assert.equal(call.relayStatus,200);
  assert.equal(call.prompt,call.outboundPrompt);
  const plan=JSON.parse(call.fields.laceEntityPlan);
  assert.equal(plan.partition,'confirmed-original-hole-zones');
  assert.deepEqual(plan.zones,{totalPairs:6,frontPairs:3,evidence:'user-confirmed'});
  assert.deepEqual(plan.entities.map(e=>e.route.mode),['front-original-hole-zone','rear-original-hole-zone']);
  assert.ok(plan.entities.every(e=>e.physicalEndCount===2&&e.color.selectedColor));
  assert.notEqual(plan.entities[0].color.selectedColor,plan.entities[1].color.selectedColor);
  assert.equal((call.prompt.match(/CONFIRMED_LACE_ZONES_V1/g)||[]).length,1);
  assert.match(call.prompt,/A仅用第1–3排/);
  assert.match(call.prompt,/B仅用第4–6排/);
  assert.match(call.prompt,/两区连续不共排，各自交叉、各自结头与2个端点/);
  assert.doesNotMatch(call.prompt,/D组分类记录确认“前后/);
 }
});
test('missing, alternating, shared or foreign-zone contracts stop before service calls',async()=>{
 const run=await runPromise,call=run.calls[0];
 assert.equal(call?.prepareStatus,200);
 for(const mutate of [
  p=>{delete p.partition;},
  p=>{p.partition='alternate-every-row';},
  p=>{p.entities[1].route.mode='shared-original-eyelets';},
  p=>{p.entities[1].route.mode='front-original-hole-zone';},
 ]){
  for(const transport of ['prepare-direct','relay']){
   const plan=JSON.parse(call.fields.laceEntityPlan);mutate(plan);
   const {response,route}=await send(call,plan,transport);
   assert.equal(response.status,400);
   assert.equal(route.outbound.length,0);
  }
 }
});
test('new need allows zones, while saved shared-hole needs and entities remain unchanged',()=>{
 const next=assessLaceDesignNeed({requestedTreatment:'automatic',spatialGoal:'open',bodyFocus:'鞋身',bodyRelationship:'配色',ordinaryColorPair:true});
 assert.equal(validateLaceDesignNeedAction(next,'front-back'),true);
 assert.equal(validateLaceDesignNeedAction(next,'double-existing'),false);
 const historical={...next,basis:'ordinary-color-pair',objective:'历史两根完整带复用原孔'};
 const saved=JSON.stringify(historical);
 assert.deepEqual(parseLaceDesignNeed(historical),historical);
 assert.equal(validateLaceDesignNeedAction(historical,'double-existing'),true);
 assert.equal(validateLaceDesignNeedAction(historical,'front-back'),false);
 assert.equal(JSON.stringify(historical),saved);
 const oldPlan=buildLaceEntityPlan('double-existing',{originalSystem:'ordinary',selectedColor:{A:'blue',B:'white'}});
 const oldJSON=JSON.stringify(oldPlan);
 assert.deepEqual(parseLaceEntityPlan(oldPlan),oldPlan);
 assert.equal(JSON.stringify(oldPlan),oldJSON);
 assert.equal(oldPlan.partition,undefined);
});
test('partition metadata never claims observed holes, D evidence or authority over current approved views',()=>{
 const plan=buildLaceEntityPlan('front-back',{originalSystem:'unknown',selectedColor:{A:'blue',B:'pink'}});
 assert.ok(plan.entities.every(e=>e.route.evidence==='source-only-check-required'&&!e.route.visits.length));
 assert.deepEqual(dLaceSourceIds('front-back'),[]);
 assert.equal(dLaceMasterPrompt('front-back'),'');
 for(const context of ['view','revision']){
  const prompt=laceEntityPlanPrompt(plan,context);
  assert.match(prompt,/当前已批准主图／本次明确点名修正是设计状态权威/);
  assert.doesNotMatch(prompt,/A=1–3|design-A\/blue|design-B\/pink/);
 }
 const wrong={...plan,treatment:'recolor'};
 assert.equal(validateLaceEntityPlan(wrong).valid,false);
});
