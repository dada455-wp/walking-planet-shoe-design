import test from 'node:test';
import assert from 'node:assert/strict';
import {workflow,createRouteFixture} from './helpers/design-workflow-fixture.mjs';
import reviewedSources from '../lib/reference-review-v475.json' with { type: 'json' };
import {referenceVisualRelationship} from '../lib/reference-visual-relationship.ts';
import {pickAutomaticLaceAction} from '../lib/automatic-design-mix.ts';
import {compositionResourceFit,buildShoeDesignBrief} from '../lib/design-hypothesis.ts';
import {buildBodyDesignPlan} from '../lib/design-body-plan.ts';
import {parseDesignIntentContract} from '../lib/design-intent-contract.ts';
import {buildLaceEntityPlan,laceEntityPlanPrompt} from '../lib/lace-entity-plan.ts';

test('unknown, speedlace, dial and no-lace never draw ordinary replacement automatically',()=>{
 for(const closureSystem of ['unknown','quicklace','dial','none']) for(let index=0;index<30;index++){
  const result=pickAutomaticLaceAction({eligibleActions:['recolor','replace-gauge','front-back','double-existing','forefoot-wrap'],closureSystem,randomIndex:n=>index%n});
  assert.equal(result,'original');
 }
 assert.equal(pickAutomaticLaceAction({eligibleActions:['recolor'],closureSystem:'ordinary',randomIndex:()=>0}),'recolor');
});
test('material permission, broad pixel hint and brand are not cage evidence',()=>{
 const brief=buildShoeDesignBrief({baseTone:'white',baseEvidence:'浅色',selectedMaterials:['leather','synthetic','film'],authorizedSurfaces:['forefoot','midfoot','quarter'],intent:''});
 const method={key:'structural-cage-lead'};
 for(const intent of ['', '萨洛蒙风格','原鞋没有骨架','如果原鞋有骨架','参考鞋有骨架'])
  assert.equal(compositionResourceFit(method,{...brief,intent,resourceHints:{...brief.resourceHints,layered:true}}).valid,false,intent);
 assert.equal(compositionResourceFit(method,{...brief,intent:'原鞋有连续覆件骨架'}).valid,true);
 assert.equal(compositionResourceFit({key:'cross-panel-color-field'},brief).valid,true);
});
test('simple canvas gets form-specific actions and local requests retain scale',()=>{
 const make=form=>buildBodyDesignPlan({mechanism:'hero-graphic-canvas',form,opportunity:{mainSurfaceId:'midfoot'},surfaces:['midfoot'],intent:parseDesignIntentContract('')});
 assert.match(make('filled-color-field').scale,/完整宽度/);
 assert.match(make('broad-brush-field').scale,/宽面/);
 assert.match(make('surface-texture-field').scale,/成片聚散/);
 assert.match(make('structural-contour-reading').scale,/粗细有主次/);
 const local=buildBodyDesignPlan({mechanism:'hero-graphic-canvas',form:'pixel-figure-grammar',opportunity:{mainSurfaceId:'midfoot'},surfaces:['midfoot'],intent:parseDesignIntentContract('只做局部图案')});
 assert.match(local.scale,/局部/);
});
test('A/B are per-foot identities and multi-view transfer does not reverse partition',()=>{
 const plan=buildLaceEntityPlan('front-back',{originalSystem:'ordinary',selectedColor:['红色','蓝色']});
 for(const context of ['master','view','revision']){
  const text=laceEntityPlanPrompt(plan,context);
  assert.match(text,/左右鞋各自的A/);assert.match(text,/不交换前后或A\/B/);assert.match(text,/速开细绳/);
 }
});
test('152 verified notes bind by source AND image hash, never by folder or shoe brand',()=>{
 assert.equal(reviewedSources.length,152);assert.equal(new Set(reviewedSources.map(s=>s.sha256)).size,152);
 const s=reviewedSources[0],ref={sourceId:s.sourceIds[0],sha256:s.sha256};
 assert.match(referenceVisualRelationship(ref,t=>t),/逐图复核主动作/);
 assert.equal(referenceVisualRelationship({...ref,sha256:'different'},t=>t),'');
});
test('new master transport rejects unknown ordinary replacement; old saved entity remains readable',async()=>{
 const r=await workflow({count:1,materials:['leather'],surfaces:['forefoot','midfoot','quarter'],closureSystem:'ordinary',lace:'front-back',intent:'鞋带前后分区蓝色和青色'});
 assert.equal(r.calls.length,1,r.messages.join(';'));const call=r.calls[0];
 const plan=buildLaceEntityPlan('front-back',{originalSystem:'unknown',selectedColor:{A:'蓝色',B:'青色'}});
 for(const transport of ['prepare-direct','relay']){
  const route=createRouteFixture(),body=new FormData();
  for(const [key,value] of Object.entries({...call.fields,imageCount:String(call.files.length),laceEntityPlan:JSON.stringify(plan),transport,relayBaseUrl:'https://fixture.invalid/v1',relayApiKey:'fixture',relayModel:'fixture-model'}))
   if(key!=='laceAttachment') body.append(key,String(value));
  for(const file of call.files)body.append('images',file);
  const response=await route.POST(new Request('https://fixture.invalid/api/design',{method:'POST',body}));
  assert.equal(response.status,400);assert.match((await response.json()).error,/未确认普通可拆/);assert.equal(route.outbound.length,0);
 }
});
test('actual page transports unknown/quicklace/ordinary and simple leather plans',async()=>{
 for(const closureSystem of ['unknown','quicklace','ordinary']){
  const r=await workflow({count:3,materials:['leather','synthetic','foam'],surfaces:['toe','forefoot','midfoot','quarter','heel','sidewall'],uiDefaults:true,closureSystem});
  assert.equal(r.calls.length,3,r.messages.join(';'));
  for(const call of r.calls){assert.equal(call.prepareStatus,200);assert.equal(call.relayStatus,200);assert.equal(call.prompt,call.outboundPrompt);assert.ok(Number(/^V4\.(\d+)$/.exec(call.fields.clientBuild)?.[1])>=75);}
 }
 const bad=await workflow({count:1,materials:['leather'],surfaces:['laces'],closureSystem:'unknown',requestedLaceTreatment:'recolor',lace:'recolor',intent:'鞋带换红色'});
 assert.equal(bad.calls.length,0);assert.match(bad.messages.join(';'),/尚未确认|鞋带/);
});
