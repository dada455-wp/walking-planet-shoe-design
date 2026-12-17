import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {protectedPartsPrompt} from '../lib/protected-surface-policy.ts';
import {workflow,createRouteFixture} from './helpers/design-workflow-fixture.mjs';
import {isSelectedSidewallExecution,selectedSidewallExecutionPrompt} from '../lib/selected-surface-participation.ts';
import {compileWholeShoeDesign} from '../lib/whole-shoe-design.ts';
import {SNEAKER_GENERATION_RULEBOOK_VERSION} from '../lib/sneaker-rulebook.ts';
const options={count:5,seed:81,closureSystem:'ordinary',materials:['leather','foam'],surfaces:['forefoot','midfoot','quarter','toe','heel','sidewall'],lace:'original'};
async function send(call,overrides,transport){
 const route=createRouteFixture(),body=new FormData();
 for(const[k,v]of Object.entries({...call.fields,...overrides,transport,imageCount:String(call.files.length),relayBaseUrl:'https://fixture.invalid/v1',relayApiKey:'fixture'}))body.append(k,String(v));
 for(const f of call.files)body.append('images',f);
 const response=await route.POST(new Request('https://fixture.invalid/api/design',{method:'POST',body}));return {response,route};
}
test('screenshot-equivalent selections bind every sidewall task to the actual palette, layer and both transports',async()=>{
 const r=await workflow(options);assert.equal(r.calls.length,5,r.messages.join(';'));
 for(const [i,d] of r.drafts.entries()){
  const p=d.designHypothesis.wholeShoePlan.sidewall,c=r.calls[i];assert.ok(isSelectedSidewallExecution(p));
  assert.deepEqual(d.designHypothesis.originalComponentPlan.sidewall,p);
  assert.ok(d.designHypothesis.layers.some(l=>l.id===p.layerId&&l.resourceIds.includes('region:sidewall')));
  assert.ok(p.colors.every(c=>d.paletteContract.colors.includes(c)||d.paletteContract.structuredColors?.some(x=>c.includes(x.name)&&c.includes(x.hex))));
  assert.equal(c.prompt.split('SIDEWALL_EXECUTION_V1').length,2);assert.equal(c.fields.styleDirective.split(selectedSidewallExecutionPrompt(p)).length,2);
  assert.equal(c.prompt,c.outboundPrompt);assert.equal(c.prepareStatus,200);assert.equal(c.relayStatus,200);
  assert.match(c.prompt,new RegExp(`LOCKED_RULEBOOK ${c.fields.clientBuild==='V4.125'?'R7':SNEAKER_GENERATION_RULEBOOK_VERSION}`));assert.equal(p.review,'pending-image-review');
 }
 assert.ok(new Set(r.drafts.map(d=>JSON.stringify(d.designHypothesis.wholeShoePlan.sidewall))).size>1);
});
test('regional blue and local coverage stay binding instead of becoming full-wall recoloring',async()=>{
 const r=await workflow({...options,count:1,surfaces:['sidewall'],materials:['foam'],intent:'中底侧墙局部蓝色设计'});
 assert.equal(r.calls.length,1,r.messages.join(';'));const p=r.drafts[0].designHypothesis.wholeShoePlan.sidewall;
 assert.equal(p.colorSource,'regional');assert.ok(p.colors.every(c=>c.includes('蓝')));assert.ok(p.length[1]<=.35);assert.ok(p.height[1]<=.5);
 assert.match(r.calls[0].prompt,/不改接地底纹凸齿及属于外底的侧圈/);
});
test('a missing compatible material stops before an image call; preserved or unselected sidewalls receive no new task',async()=>{
 const blocked=await workflow({...options,count:1,materials:['leather']});assert.equal(blocked.calls.length,0);assert.match(blocked.messages.join(';'),/中底|泡棉|橡胶/);
 for(const input of [{surfaces:['forefoot','midfoot','quarter']},{intent:'中底侧墙不改，保留原鞋带'}]){
  const r=await workflow({...options,count:1,...input});assert.equal(r.calls.length,1,r.messages.join(';'));assert.equal(r.drafts[0].designHypothesis.wholeShoePlan.sidewall,undefined);assert.doesNotMatch(r.calls[0].prompt,/SIDEWALL_EXECUTION_V1/);
 }
});
test('missing, forged, detached or unsent sidewall details are rejected before spending either transport',async()=>{
 const r=await workflow({...options,count:1,surfaces:['sidewall'],materials:['foam']});assert.equal(r.calls.length,1,r.messages.join(';'));const c=r.calls[0],p=JSON.parse(c.fields.originalComponentPlan);
 const omitted=structuredClone(p);delete omitted.sidewall;
 const wrongMaterial=structuredClone(p);wrongMaterial.sidewall.materials=['mesh'];
 const invalidSize=structuredClone(p);invalidSize.sidewall.length=[1.5,2];
 const detached=structuredClone(p);detached.sidewall.layerId='not-a-sidewall-layer';
 const text=selectedSidewallExecutionPrompt(p.sidewall);
 const cases=[{originalComponentPlan:JSON.stringify(omitted)},{originalComponentPlan:JSON.stringify(wrongMaterial)},{originalComponentPlan:JSON.stringify(invalidSize)},{originalComponentPlan:JSON.stringify(detached)},{styleDirective:c.fields.styleDirective.replace(text,'')},{laceMaterialSelections:JSON.stringify(['leather'])}];
 for(const transport of ['prepare-direct','relay'])for(const input of cases){const {response,route}=await send(c,input,transport);assert.equal(response.status,400);assert.equal(route.outbound.length,0);}
 // R1 saved requests stay frozen and never acquire a newly compiled task.
 const {response}=await send(c,{clientBuild:'V4.117',masterRequestKind:'saved-retry',originalComponentPlan:JSON.stringify(omitted),styleDirective:c.fields.styleDirective.replace(text,'')},'prepare-direct');assert.equal(response.status,200);const legacy=(await response.json()).prompt;assert.match(legacy,/LOCKED_RULEBOOK R1/);assert.doesNotMatch(legacy,/SIDEWALL_EXECUTION_V1/);
});
test('already saved whole-shoe plans are not recompiled and legacy protection output remains unchanged',async()=>{
 const r=await workflow({...options,count:1}),h=r.drafts[0].designHypothesis;
 const old=structuredClone(h);delete old.wholeShoePlan.sidewall;
 assert.equal(compileWholeShoeDesign(old,['leather','foam'],r.drafts[0].paletteContract),old);assert.equal(old.wholeShoePlan.sidewall,undefined);
 const legacy=JSON.parse(readFileSync(new URL('./fixtures/protected-prompts-r2.json',import.meta.url),'utf8'));
 for(const stage of ['master','view','revision'])assert.equal(protectedPartsPrompt(stage),legacy.parts[stage]);
});
