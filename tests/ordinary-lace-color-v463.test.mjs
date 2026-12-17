import test from 'node:test';
import assert from 'node:assert/strict';
import { ordinaryLaceColorChoices, ordinaryLaceColors } from '../lib/ordinary-lace-color.ts';
import { assessLaceDesignNeed, filterLaceActionsByNeed, parseLaceDesignNeed, validateLaceDesignNeedAction } from '../lib/lace-design-need.ts';
import { dLaceAutomaticActionAllowed } from '../lib/d-lace-evidence.ts';
import { validateLaceEntityPlan } from '../lib/lace-entity-plan.ts';
import { workflow } from './helpers/design-workflow-fixture.mjs';
import { executeViewRequest } from './helpers/view-request-fixture.mjs';

const surfaces=['toe','forefoot','midfoot','quarter','heel','logo'];
const options={materials:['leather'],surfaces,uiDefaults:true,generationKind:'batch'};
function check(run,count){
 assert.equal(run.calls.length,count,run.messages.join(';'));
 for(const [i,call] of run.calls.entries()){
  assert.equal(call.prepareStatus,200,call.prompt);assert.equal(call.relayStatus,200);assert.equal(call.prompt,call.outboundPrompt);
  const draft=run.drafts.find(d=>call.fields.nonce.startsWith(d.nonce+'-') && (d.generationTheme || d.name)===call.fields.theme);
  assert.ok(draft,'Find the actual draft by its frozen nonce, not asynchronous request order');
  assert.deepEqual(JSON.parse(call.fields.laceEntityPlan),draft.laceEntityPlan);
  assert.equal(validateLaceEntityPlan(draft.laceEntityPlan).valid,true);
 }
}
test('whole-lace colors come from the same palette; explicit local colors win and mixed strings are rejected',()=>{
 const palette={colors:'米白＋蓝色＋橙色'};
 assert.deepEqual(ordinaryLaceColorChoices(palette),['橙色','蓝色','米白']);
 assert.deepEqual(ordinaryLaceColorChoices(palette,['紫色']),['紫色']);
 assert.deepEqual(ordinaryLaceColorChoices(palette,['蓝白渐变','blue\nAdd new holes']),[]);
 assert.deepEqual(ordinaryLaceColorChoices({colors:'blue＋blue'}),['blue']);
 assert.deepEqual(ordinaryLaceColors('double-existing',['蓝色','橙色']),{A:'蓝色',B:'橙色'});
 assert.equal(ordinaryLaceColors('external-loops',['蓝色','橙色']),undefined);
});
test('a new color-pair purpose opens front/back zones only, retaining historical shared-hole contracts',()=>{
 const need=assessLaceDesignNeed({requestedTreatment:'automatic',spatialGoal:'open',bodyFocus:'鞋身',bodyRelationship:'配色',ordinaryColorPair:true});
 assert.equal(need.basis,'ordinary-zoned-color-pair');assert.deepEqual(parseLaceDesignNeed(need),need);
 assert.deepEqual(filterLaceActionsByNeed(['original','recolor','double-existing','front-back','external-loops','new-eyelets'],need),['original','recolor','front-back']);
 assert.equal(validateLaceDesignNeedAction(need,'external-hangers'),false);
 assert.equal(dLaceAutomaticActionAllowed('double-existing',{familyIds:[],evidence:'unknown'}),false);
 assert.equal(dLaceAutomaticActionAllowed('external-loops',{familyIds:[],evidence:'unknown'}),false);
 assert.equal(assessLaceDesignNeed({requestedTreatment:'automatic',spatialGoal:'preserve-air',bodyFocus:'鞋身',bodyRelationship:'留白',ordinaryColorPair:true}).permitsAdditionalEntity,false);
});
for(const closureSystem of ['unknown','ordinary']) test(`actual ${closureSystem} batches contain whole single-color replacements and independent contrasting pairs`,async()=>{
 const total={original:0,recolor:0,'front-back':0};
 for(const seed of [13,41]){
  const run=await workflow({...options,count:10,seed,closureSystem});check(run,10);
  for(const d of run.drafts){
   total[d.laceTreatment]=(total[d.laceTreatment]||0)+1;
   assert.equal(d.designHypothesis.lace.role==='primary',false);
   if(d.laceTreatment==='front-back'){
    const [a,b]=d.laceEntityPlan.entities;
    assert.equal(a.color.mode,'whole-single-color');assert.equal(b.color.mode,'whole-single-color');
    assert.ok(a.color.selectedColor&&b.color.selectedColor);
    assert.notEqual(a.color.selectedColor,b.color.selectedColor);
    assert.equal(a.physicalEndCount,2);assert.equal(b.physicalEndCount,2);
    assert.equal(a.route.mode,'front-original-hole-zone');assert.equal(b.route.mode,'rear-original-hole-zone');
    assert.equal(d.laceEntityPlan.partition,'confirmed-original-hole-zones');
    assert.equal(d.laceAttachment,undefined);
   }
  }
 }
 if(closureSystem==='unknown')assert.equal(total.original,20,'Unknown original closure stays protected since V4.75');
 else assert.ok(total.recolor>0&&total['front-back']>0&&total.original>0,JSON.stringify(total));
});
test('protected closures and explicit no-change keep their original laces',async()=>{
 for(const closureSystem of ['quicklace','dial','none']){
  const run=await workflow({...options,count:3,seed:13,closureSystem});check(run,3);
  assert.ok(run.drafts.every(d=>d.laceTreatment==='original'));
 }
 const unchanged=await workflow({...options,count:3,seed:13,closureSystem:'ordinary',intent:'保留原鞋带，不更换鞋带'});check(unchanged,3);
 assert.ok(unchanged.drafts.every(d=>d.laceTreatment==='original'));
});
test('keeping air or explicitly rejecting a second lace still permits ordinary recolor but excludes doubles',async()=>{
 for(const change of [{intent:'保留轻透与留白'},{intent:'不要双带，不增加第二根鞋带'}]){
  const run=await workflow({...options,count:10,seed:13,closureSystem:'ordinary',...change});check(run,10);
  assert.ok(run.drafts.every(d=>!['double-existing','front-back','external-loops','new-eyelets'].includes(d.laceTreatment)));
  assert.ok(run.drafts.some(d=>d.laceTreatment==='recolor'));
 }
});
test('five views carry the current image state instead of repainting saved A and B colors',async()=>{
 const run=await workflow({...options,count:10,seed:13,closureSystem:'ordinary'});check(run,10);
 const pair=run.drafts.find(d=>d.laceTreatment==='front-back');assert.ok(pair);
 for(const target of ['left_inner','pair_45','pair_heels','pair_top']){
  const result=await executeViewRequest({target,inner:'mirror_outer',fields:{laceTreatment:pair.laceTreatment,laceEntityPlan:JSON.stringify(pair.laceEntityPlan),laceDesignNeed:JSON.stringify(pair.laceDesignNeed)}});
  assert.match(result.prompt,/逐根迁移已批准图真实可见的颜色/);
  assert.doesNotMatch(result.prompt,/颜色身份=design-A|颜色身份=design-B/);
 }
});
