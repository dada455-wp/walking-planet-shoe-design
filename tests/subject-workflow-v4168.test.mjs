import test from 'node:test';
import assert from 'node:assert/strict';
import {encodePartMask} from '../lib/part-mask.ts';
import {describeDesignOutcome} from '../lib/design-outcome-batch.ts';
import {workflow,makeOriginals,modules} from './helpers/design-workflow-fixture.mjs';
const w=40,h=30;
const rect=(x0,y0,x1,y1)=>encodePartMask(Uint8Array.from({length:w*h},(_,i)=>i%w>=x0&&i%w<x1&&Math.floor(i/w)>=y0&&Math.floor(i/w)<y1?1:0),w,h);
const part=(id,surface,material,mask)=>({id,name:id,surface,material,mask,kind:'surface',points:[],confirmed:true,selected:true,candidate:false,designMode:'linked'});

test('explicit color, pattern and original-base requirements retain their authority',async()=>{
 for(const intent of ['只做配色','只做纹样','保留原鞋底色，增加图案']){
  const originals=makeOriginals(),sourceHash=await modules.analysisSha256(await originals[0].file.arrayBuffer());
  const originalPartMap={version:2,flow:'drawn-regions-v4127',sourceHash,width:w,height:h,viewId:'left_outer',parts:[part('upper','midfoot','leather',rect(2,5,37,18))]};
  const r=await workflow({numberedRevision:168,count:2,seed:184,originals,originalPartMap,materials:[],surfaces:[],uiDefaults:true,automaticDesignMix:false,uiLaceTreatment:'original',intent:'【构图参考:free】'+intent});
  assert.equal(r.calls.length,2,r.messages.join('\n'));
  for(const c of r.calls){assert.equal(c.prepareStatus,200,JSON.stringify(c.prepared));assert.equal(c.relayStatus,200);}
  if(intent!=='保留原鞋底色，增加图案')assert.ok(r.drafts.every(d=>describeDesignOutcome(d.designHypothesis).kind!=='figure'),intent);
  else assert.ok(r.drafts.every(d=>d.designHypothesis.concreteSurfacePlan.partExecution.regions.every(p=>p.base==='original')));
 }
});
test('fixed seed comparisons across material combinations',async()=>{
 for(const material of ['leather','mesh','suede','mixed']) for(const revision of [167,168]){
  const originals=makeOriginals(),sourceHash=await modules.analysisSha256(await originals[0].file.arrayBuffer());
  const upper=material==='mixed'?[part('frame','midfoot','film',rect(2,5,19,18)),part('mesh','midfoot','mesh',rect(20,5,37,18))]:[part('upper','midfoot',material,rect(2,5,37,18))];
  const originalPartMap={version:2,flow:'drawn-regions-v4127',sourceHash,width:w,height:h,viewId:'left_outer',parts:[...upper,part('wall','sidewall','foam',rect(2,22,38,28))]};
  const r=await workflow({numberedRevision:revision,count:4,seed:184,originals,originalPartMap,materials:[],surfaces:[],uiDefaults:true,automaticDesignMix:false,uiLaceTreatment:'original',intent:'【构图参考:free】'});
  const outcomes=r.drafts.map(d=>describeDesignOutcome(d.designHypothesis));
  console.log(JSON.stringify({material,revision,calls:r.calls.map(c=>[c.prepareStatus,c.relayStatus]),outcomes:outcomes.map(o=>[o.kind,o.subject]),batch:r.drafts[0]?.designOutcomeBatch,messages:r.messages}));
  assert.equal(r.calls.length,4,r.messages.join('\n'));
  for(const c of r.calls){assert.equal(c.prepareStatus,200,JSON.stringify(c.prepared));assert.equal(c.relayStatus,200);}
  if(material==='leather'&&revision===168){
   const index=outcomes.findIndex(o=>o.kind==='figure'&&o.subject);assert.ok(index>=0,'compatible leather needs a concrete figure in the selected batch');
   const call=r.calls[index];for(const prompt of [call.prompt,call.outboundPrompt]){
    assert.doesNotMatch(prompt,/SUBJECT168:|%E[0-9A-F]%/iu);
    assert.ok(prompt.includes(outcomes[index].subject),'actual subject reaches image prompt');
   }
  }
 }
});
test('explicit texture-only and color-only intent is not replaced with figures',async()=>{
 for(const intent of ['只做纹样，不要图形','只做配色，不要图形']){
  const originals=makeOriginals(),sourceHash=await modules.analysisSha256(await originals[0].file.arrayBuffer());
  const originalPartMap={version:2,flow:'drawn-regions-v4127',sourceHash,width:w,height:h,viewId:'left_outer',parts:[part('upper','midfoot','leather',rect(2,5,37,18)),part('wall','sidewall','foam',rect(2,22,38,28))]};
  const r=await workflow({numberedRevision:168,count:2,seed:184,originals,originalPartMap,materials:[],surfaces:[],uiDefaults:true,automaticDesignMix:false,uiLaceTreatment:'original',intent:'【构图参考:free】'+intent});
  assert.equal(r.calls.length,2,r.messages.join('\n'));assert.ok(r.drafts.every(d=>describeDesignOutcome(d.designHypothesis).kind!=='figure'));
 }
});
test('limited-only materials do not get a full figure',async()=>{
 for(const material of ['mesh','suede']){
  const originals=makeOriginals(),sourceHash=await modules.analysisSha256(await originals[0].file.arrayBuffer());
  const originalPartMap={version:2,flow:'drawn-regions-v4127',sourceHash,width:w,height:h,viewId:'left_outer',parts:[part('upper','midfoot',material,rect(2,5,37,18))]};
  const r=await workflow({numberedRevision:168,count:2,seed:184,originals,originalPartMap,materials:[],surfaces:[],uiDefaults:true,automaticDesignMix:false,uiLaceTreatment:'original',intent:'【构图参考:free】'});
  assert.equal(r.calls.length,2,r.messages.join('\n'));
  assert.ok(r.drafts.every(d=>describeDesignOutcome(d.designHypothesis).kind!=='figure'));
  for(const c of r.calls){assert.equal(c.prepareStatus,200,JSON.stringify(c.prepared));assert.equal(c.relayStatus,200);}
 }
});
