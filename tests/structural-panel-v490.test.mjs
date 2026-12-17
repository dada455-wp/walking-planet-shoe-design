import test from 'node:test';
import assert from 'node:assert/strict';
import {workflow} from './helpers/design-workflow-fixture.mjs';
import {isPanelColorProgram,panelColorRequested,panelColorLayouts} from '../lib/structural-panel-color.ts';
import {setResearchDnaSelection} from '../lib/research-dna.ts';
import {compileWholeShoeDesign} from '../lib/whole-shoe-design.ts';
import {executeViewRequest} from './helpers/view-request-fixture.mjs';

test('new whole-panel requests create actual complete panel maps, with no decorative surface layers',async()=>{
 for(const surfaces of [['toe','forefoot','midfoot','quarter','heel','sidewall'],['midfoot'],['heel'],['sidewall']]){
  const r=await workflow({count:3,intent:'按原鞋结构整块改色，只做配色，不要任何装饰，保持鞋带原样',uiDefaults:true,surfaces,materials:['leather','foam']});
  assert.equal(r.calls.length,3,r.messages.join(';'));
  for(let i=0;i<3;i++){
   const d=r.drafts[i],h=d.designHypothesis,p=h.panelColorPlan,c=r.calls[i];assert.ok(isPanelColorProgram(h.referenceProgram.id));assert.ok(p);
   const actual=[...new Set(h.layers.filter(l=>l.medium==='surface').flatMap(l=>l.resourceIds))];
   assert.deepEqual([...new Set(p.groups.flatMap(g=>g.resources))].sort(),actual.sort());
   assert.ok(p.groups.every(g=>g.resources.every(id=>surfaces.includes(id.slice(7)))));
   assert.ok(h.layers.filter(l=>l.medium==='surface').every(l=>['existing-panel-color-map','filled-color-field'].includes(l.formKey)));
   assert.ok(!h.layers.some(l=>l.supportingSymbol || l.illustratedSubject || l.expressionKey));
   assert.ok(!c.fields.styleDirective.includes('本层表面语义：'));assert.ok(!c.fields.styleDirective.includes('不能把同色纹样'));assert.ok(!c.fields.styleDirective.includes('速度楔形'));
   assert.equal(c.prompt.split('PANEL_COLOR_MAP_V1').length,2);assert.ok(c.prompt.includes('细密绗缝只保留原结构'));assert.ok(c.prompt.includes('不加装饰来证明完成'));
   assert.equal(c.prompt,c.outboundPrompt);assert.equal(c.prepareStatus,200);assert.equal(c.relayStatus,200);assert.ok(c.fields.styleDirective.length<=5900);
  }
 }
});
test('automatic final selection can retain several structural-color arrangements instead of forcing decoration families',async()=>{
 let panels=0,total=0;const layouts=new Set();
 for(const seed of [2,8,19,35]){
  const r=await workflow({count:10,seed,uiDefaults:true,generationKind:'batch'});assert.equal(r.calls.length,10,r.messages.join(';'));
  const found=r.drafts.filter(d=>isPanelColorProgram(d.designHypothesis.referenceProgram?.id));panels+=found.length;total+=10;
  assert.ok(r.drafts.some(d=>d.designHypothesis.wholeShoePlan));
  for(const d of found)layouts.add(d.designHypothesis.panelColorPlan.layoutId);
 }
 assert.ok(panels>0&&panels<total,panels+'/'+total);
 const explicit=await workflow({count:6,intent:'整体改色，不要任何装饰',uiDefaults:true});assert.equal(explicit.calls.length,6,explicit.messages.join(';'));
 for(const d of explicit.drafts){assert.ok(d.designHypothesis.panelColorPlan);layouts.add(d.designHypothesis.panelColorPlan.layoutId);}
 assert.ok(layouts.size>=3);
});
test('explicit source methods and protected materials remain authoritative; frozen retries do not re-plan',async()=>{
 const selected=await workflow({count:1,intent:setResearchDnaSelection('','research-xex-004',0),uiDefaults:true});assert.equal(selected.calls.length,1);
 assert.equal(selected.drafts[0].designHypothesis.referenceProgram.id,'research-xex-004-layout-0');assert.equal(selected.drafts[0].designHypothesis.panelColorPlan,undefined);
 const mesh=await workflow({count:1,intent:'按原鞋结构整块改色',materials:['mesh'],surfaces:['midfoot'],uiDefaults:true});assert.equal(mesh.calls.length,0);
 const local=await workflow({count:1,intent:'只设计后跟，局部做旧',uiDefaults:true});assert.equal(local.calls.length,1);assert.equal(local.drafts[0].designHypothesis.panelColorPlan,undefined);
 const r=await workflow({count:1,intent:'整片改色',uiDefaults:true,generatedImages:['same','new'],initialImageSignatures:['same']});assert.equal(r.calls.length,2);
 assert.equal(r.calls[0].fields.styleDirective,r.calls[1].fields.styleDirective);
 const frozen=JSON.parse(JSON.stringify(r.drafts[0].designHypothesis));assert.deepEqual(compileWholeShoeDesign(frozen,['mesh']),frozen);
 for(const target of ['left_inner','pair_heels','pair_45','pair_top']){const v=await executeViewRequest({target});assert.ok(!v.prompt.includes('PANEL_COLOR_MAP_V1'));}
 assert.equal(panelColorRequested('不要整片改色'),false);assert.equal(panelColorLayouts.length,6);
});
