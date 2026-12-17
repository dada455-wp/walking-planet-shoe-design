import test from 'node:test';
import assert from 'node:assert/strict';
import {workflow,makeOriginals,modules,createRouteFixture} from './helpers/design-workflow-fixture.mjs';
import {encodePartMask} from '../lib/part-mask.ts';
import {designHypothesisPrompt} from '../lib/design-hypothesis.ts';
const duty='逐区材质、覆盖和局部要求独立；整鞋可辨；原结构或原色体量不得代替设计。';
async function example({count=1,seed=3,six=false,numberedRevision=135}={}){
 const originals=makeOriginals(),rect=(a,b)=>encodePartMask(Uint8Array.from({length:1200},(_,i)=>i%40>=2&&i%40<38&&Math.floor(i/40)>=a&&Math.floor(i/40)<b?1:0),40,30);
 const parts=six?['toe','forefoot','midfoot','quarter','heel','sidewall'].map((s,i)=>[s,s,i===5?'foam':'synthetic',rect(2+i*4,5+i*4)]):[['a','midfoot','synthetic',rect(8,18)],['b','sidewall','foam',rect(22,28)]];
 const map={version:2,flow:'drawn-regions-v4127',sourceHash:await modules.analysisSha256(await originals[0].file.arrayBuffer()),width:40,height:30,viewId:'left_outer',parts:parts.map(([id,surface,material,mask])=>({id,name:id,kind:'surface',surface,material,mask,points:[],selected:true,confirmed:true}))};
 const r=await workflow({count,seed,numberedRevision,originals,originalPartMap:map,surfaces:['logo'],uiDefaults:true,automaticDesignMix:false});assert.equal(r.calls.length,count,r.messages.join(';'));return {...r,draft:r.drafts[0],call:r.calls[0]};
}
test('the former 5911-character boundary fits 5900 without losing a unique task, action, material or protected requirement',async()=>{
 const {draft,call}=await example(),original=designHypothesisPrompt(draft.designHypothesis);assert.ok(call.fields.styleDirective.includes(original));
 const current=structuredClone(draft.designHypothesis),legacy=structuredClone(current);
 for(const l of legacy.layers)l.instruction=l.instruction.replace(/^ACTIVE_REGION_LAYER_V1 ([^：]+)：编号([^；]+)实际绘制([^；]+)；逐区材质、覆盖和局部要求独立；整鞋可辨；原结构或原色体量不得代替设计。；/u,(_,id,parts,form)=>`ACTIVE_REGION_LAYER_V1 ${id}：在编号${parts}的相容面实际绘制${form}；各编号分别按自己的材质、覆盖与局部要求执行，不互相传递限制；正常整鞋图须可辨，原结构或原色体量不能代替这一步。；`);
 const shellLength=call.fields.styleDirective.length-original.length;
 const padding=5911-shellLength-designHypothesisPrompt(legacy).length-'；UNIQUE_BOUNDARY_TASK:'.length;assert.ok(padding>0);
 const unique='；UNIQUE_BOUNDARY_TASK:'+'甲'.repeat(padding);current.layers.find(l=>l.role==='primary').instruction+=unique;legacy.layers.find(l=>l.role==='primary').instruction+=unique;
 assert.equal(shellLength+designHypothesisPrompt(legacy).length,5911);
 const compact=designHypothesisPrompt(current),style=call.fields.styleDirective.replace(original,compact);assert.ok(style.length<=5900,style.length);assert.ok(style.includes(unique));assert.equal(compact.split(duty).length-1,1);
 assert.deepEqual(current.originalComponentPlan,legacy.originalComponentPlan);assert.deepEqual(current.concreteSurfacePlan.partExecution,legacy.concreteSurfacePlan.partExecution);
 for(const r of current.concreteSurfacePlan.partExecution.regions)assert.equal(style.split('ACTIVE_REGION_LAYER_V1 '+r.actionLayerId+'：').length,2);
 for(const transport of ['prepare-direct','relay']){
  const route=createRouteFixture(),body=new FormData();for(const[k,v]of Object.entries({...call.fields,styleDirective:style,transport,imageCount:String(call.files.length),relayBaseUrl:'https://fixture.invalid/v1',relayApiKey:'fixture'}))body.append(k,String(v));for(const f of call.files)body.append('images',f);
  const response=await route.POST(new Request('https://fixture.invalid/api/design',{method:'POST',body}));assert.equal(response.status,200);if(transport==='prepare-direct'){const prompt=(await response.json()).prompt;assert.ok(prompt.includes(unique));assert.ok(prompt.includes('完整鞋舌'));assert.ok(prompt.includes('接地外底'));}
 }
});
test('formatting emits the shared duty once without mutating the saved plan',async()=>{
 const {draft}=await example();const h=draft.designHypothesis,saved=structuredClone(h);assert.equal(designHypothesisPrompt(h).split(duty).length-1,1);assert.deepEqual(h,saved);
});
test('two and six selected regions fit the unchanged card budget across 60 seeded draft requests',async()=>{
 for(const six of [false,true])for(const seed of [3,10,21]){
  const r=await example({count:10,seed,six,numberedRevision:137});
  for(const call of r.calls){assert.ok(call.fields.styleDirective.length<=5900);assert.ok(call.fields.styleDirective.includes('REGION_METHOD_V1'));}
  for(const draft of r.drafts)assert.equal(draft.designHypothesis.concreteSurfacePlan.partExecution.regions.length,six?6:2);
 }
});
