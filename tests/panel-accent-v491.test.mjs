import test from 'node:test';
import assert from 'node:assert/strict';
import {workflow} from './helpers/design-workflow-fixture.mjs';
import {compilePanelAccentsBatch,isPanelAccentPlan} from '../lib/panel-color-accent.ts';
import {setResearchDnaSelection} from '../lib/research-dna.ts';
import {compileWholeShoeDesign,validateWholeShoeDesign} from '../lib/whole-shoe-design.ts';
import {executeViewRequest} from './helpers/view-request-fixture.mjs';

test('some whole-panel drafts get one subordinate accent, while complete clean color plans stay in every batch',async()=>{
 const kinds=new Set();
 for(const seed of [2,8,19,35]){
  const r=await workflow({count:10,seed,intent:'按原鞋结构整片改色，保持鞋带原样',uiDefaults:true,generationKind:'batch'});
  assert.equal(r.calls.length,10,r.messages.join(';'));
  const accented=r.drafts.filter(d=>d.designHypothesis.panelAccent);assert.equal(accented.length,6);assert.equal(r.drafts.length-accented.length,4);
  for(let i=0;i<r.drafts.length;i++){
   const h=r.drafts[i].designHypothesis,a=h.panelAccent,c=r.calls[i];
   assert.ok(h.panelColorPlan);assert.deepEqual(validateWholeShoeDesign(h),[]);
   const main=h.layers.find(l=>l.role==='primary');assert.equal(main.formKey,'existing-panel-color-map');
   const detail=h.layers.filter(l=>l.id==='panel:accent');assert.equal(detail.length,a?1:0);
   if(a){
    kinds.add(a.kind);assert.ok(isPanelAccentPlan(a));assert.equal(detail[0].role,'discovery');assert.deepEqual(detail[0].dependsOn,a.overlay.baseLayerIds);
    assert.ok(h.panelColorPlan.groups.some(g=>g.resources.includes(a.resourceId)));assert.deepEqual(detail[0].resourceIds,a.resourceChoices);
    assert.ok(h.originalComponentPlan.bindings.some(b=>b.layerId==='panel:accent'));
    assert.ok(h.executionPlan.actions.some(l=>l.layerId==='panel:accent'));assert.ok(h.executionPlan.review.includes(a.review[0]));
    assert.equal(c.prompt.split('PANEL_ACCENT_V1').length,2);assert.ok(c.prompt.includes(a.kind==='symbol'?'8–15%':a.kind==='graphic'?'12–22%':'3–8%'));assert.ok(c.prompt.includes('不磨坏/切破原材质'));
    assert.ok(!c.fields.styleDirective.includes('不自动叠加条纹、纹样、飞溅、做旧或符号'));assert.ok(!h.wholeShoePlan.visualDetail.craft.includes('未安排额外'));
   }else{assert.ok(!c.prompt.includes('PANEL_ACCENT_V1'));assert.ok(h.wholeShoePlan.visualDetail.craft.includes('未安排额外'));}
   assert.equal(c.prompt,c.outboundPrompt);assert.equal(c.prepareStatus,200);assert.equal(c.relayStatus,200);assert.ok(c.fields.styleDirective.length<=5900);
  }
 }
 assert.ok(kinds.has('graphic')&&kinds.has('symbol'));
 // Random batches need no four-kind coverage quota; explicit choices still execute.
 for(const [kind,label] of [['patina','做旧'],['scuff','刮蹭']]){const r=await workflow({count:1,intent:'按原鞋结构整片改色，增加'+label,uiDefaults:true});assert.equal(r.calls.length,1,r.messages.join(';'));assert.equal(r.drafts[0].designHypothesis.panelAccent.kind,kind);}
});
test('explicit clean and material/scope exclusions override optional surprise details',async()=>{
 for(const intent of ['只做整片配色','不要任何装饰']){
  const r=await workflow({count:5,intent:'按原鞋结构整片改色，'+intent,uiDefaults:true});assert.equal(r.calls.length,5,r.messages.join(';'));
  assert.ok(r.drafts.every(d=>!d.designHypothesis.panelAccent));
 }
 const scoped=await workflow({count:5,intent:'按原鞋结构整片改色，增加一个符号，后跟不要图案',uiDefaults:true});assert.equal(scoped.calls.length,5,scoped.messages.join(';'));
 assert.ok(scoped.drafts.every(d=>d.designHypothesis.panelAccent?.resourceId!=='region:heel'));
 const placed=await workflow({count:3,intent:'按原鞋结构整片改色，后跟加一个符号',uiDefaults:true});assert.equal(placed.calls.length,3,placed.messages.join(';'));assert.ok(placed.drafts.every(d=>d.designHypothesis.panelAccent?.resourceId==='region:heel'));
 const impossible=await workflow({count:1,intent:'按原鞋结构整片改色，加一点做旧',surfaces:['midfoot'],materials:['film'],uiDefaults:true});assert.equal(impossible.calls.length,0);
 const plainMesh=await workflow({count:3,intent:'局部稀疏设计',surfaces:['midfoot'],materials:['mesh'],uiDefaults:true});
 assert.equal(plainMesh.calls.length,3,plainMesh.messages.join(';'));assert.ok(plainMesh.drafts.every(d=>!d.designHypothesis.panelAccent));
 const film=await workflow({count:5,intent:'按原鞋结构整片改色',surfaces:['midfoot'],materials:['film'],uiDefaults:true});assert.equal(film.calls.length,5,film.messages.join(';'));
 assert.ok(film.drafts.every(d=>!d.designHypothesis.panelAccent||['symbol','graphic'].includes(d.designHypothesis.panelAccent.kind)));
});
test('a stated small symbol remains explicit; source methods and frozen retries/views never inherit a fresh accent',async()=>{
 const symbol=await workflow({count:1,intent:'按原鞋结构整片改色，增加一个符号',uiDefaults:true,generatedImages:['same','new'],initialImageSignatures:['same']});
 assert.equal(symbol.calls.length,2,symbol.messages.join(';'));assert.equal(symbol.drafts[0].designHypothesis.panelAccent.kind,'symbol');
 assert.equal(symbol.calls[0].fields.styleDirective,symbol.calls[1].fields.styleDirective);
 const saved=JSON.parse(JSON.stringify(symbol.drafts[0].designHypothesis));
 assert.deepEqual(compilePanelAccentsBatch([saved],{materials:['mesh'],randomIndex:()=>0}),[saved]);assert.deepEqual(compileWholeShoeDesign(saved,['mesh']),saved);
 const source=await workflow({count:2,intent:setResearchDnaSelection('','research-xex-004',0),uiDefaults:true});assert.equal(source.calls.length,2);
 assert.ok(source.drafts.every(d=>!d.designHypothesis.panelAccent));
 for(const target of ['left_inner','pair_heels','pair_45','pair_top']){const r=await executeViewRequest({target});assert.ok(!r.prompt.includes('PANEL_ACCENT_V1'));}
 for(const bad of [undefined,{}, {...saved.panelAccent,review:null}])assert.equal(isPanelAccentPlan(bad),false);
});
