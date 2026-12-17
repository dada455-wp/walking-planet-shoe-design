import test from 'node:test';
import assert from 'node:assert/strict';
import {workflow,programs} from './helpers/design-workflow-fixture.mjs';
import {illustratedFigureProgram} from '../lib/design-reference-program.ts';
import {compileIllustratedSubjects} from '../lib/pixel-subject-plan.ts';
import {compileSurfaceGraphicComposition} from '../lib/surface-graphic-composition.ts';

test('reviewed pixel source contributes a figure relation without pixel execution or source relabeling',()=>{
 const source=programs.find(p=>p.grammar.some(l=>l.key==='pixel')),before=structuredClone(source),out=illustratedFigureProgram(source);
 assert.deepEqual(source,before);assert.deepEqual(out.sourceIds,source.sourceIds);assert.equal(out.id,source.id);
 assert.ok(!out.grammar.some(l=>l.key==='pixel'));
 assert.ok(out.grammar.some(l=>l.key==='original-figure' && l.instruction.includes('ILLUSTRATED_FIGURE_V1')));
});
test('named nonpixel animal remains the requested subject, no pixel construction is transferred',()=>{
 const h={intent:'手绘小猫图形，不要像素',layers:[{id:'main',medium:'surface',role:'primary',formKey:'logo-symbol-focal',instruction:'原创主体',resourceIds:['region:quarter'],dependsOn:[]}]};
 const [out]=compileIllustratedSubjects([h],{seed:'cat'});
 assert.match(out.layers[0].illustratedSubject.motif,/猫/);assert.equal(out.layers[0].illustratedSubject.origin,'explicit');
 assert.equal(out.layers[0].pixelSubject,undefined);assert.match(out.layers[0].instruction,/自然曲线/);
 assert.equal(compileIllustratedSubjects([out],{seed:'different'})[0],out);
});
test('shoe direction and real carrier control placement without automatically adding decoration',()=>{
 const h={intent:'小动物',bodyPlan:{direction:'后部起势向前承接',grouping:'后片与中段留白'},layers:[{id:'main',medium:'surface',role:'primary',formKey:'logo-symbol-focal',instruction:'原创动物',resourceIds:['region:quarter'],dependsOn:[]}]};
 const [out]=compileSurfaceGraphicComposition([h],{shoeIntegrated:true});
 assert.deepEqual(out.graphicPlacement.candidateResourceIds,['region:quarter']);assert.equal(out.layers.length,1);
 assert.equal(out.graphicPlacement.shoeIntegration.direction,'后部起势向前承接');assert.match(out.layers[0].instruction,/依本稿鞋身分组与走向/);assert.match(out.layers[0].instruction,/不硬塞另一个贴纸/);
 assert.match(out.layers[0].instruction,/不改原鞋结构或把Logo变成角色器官/);
 assert.equal(compileSurfaceGraphicComposition([out],{shoeIntegrated:true})[0],out);
});
test('actual automatic and named figure requests use nonpixel forms and shoe-first contract in both transports',async()=>{
 for(const options of [
  {count:12,seed:11,intent:''},
  {count:3,seed:13,intent:'手绘小猫图形，不要像素，不增加周边绘制'},
  {count:3,seed:15,intent:'卡通动物图画，根据鞋的结构融合，不要像素'},
 ]){
  const r=await workflow({...options,uiDefaults:true,materials:['leather','synthetic','foam'],surfaces:['toe','forefoot','midfoot','quarter','heel','sidewall']});
  assert.equal(r.calls.length,options.count,r.messages.join(';'));
  for(const draft of r.drafts){assert.ok(!draft.designHypothesis.layers.some(l=>l.formKey==='pixel-figure-grammar'));if(draft.designHypothesis.graphicPlacement)assert.ok(draft.designHypothesis.graphicPlacement.shoeIntegration);}
  if(options.intent)assert.ok(r.drafts.every(d=>d.designHypothesis.layers.some(l=>l.illustratedSubject)));
  for(const call of r.calls){assert.equal(call.prepareStatus,200);assert.equal(call.relayStatus,200);assert.equal(call.prompt,call.outboundPrompt);assert.ok(call.fields.styleDirective.length<=5900);}
 }
});
test('a small discovery animal also fits the shoe without becoming primary or depending on itself',()=>{
 const h={intent:'小动物作为近看细节',layers:[
  {id:'field',medium:'surface',role:'primary',formKey:'filled-color-field',instruction:'完整色面',resourceIds:['region:midfoot'],dependsOn:[]},
  {id:'animal',medium:'surface',role:'discovery',formKey:'logo-symbol-focal',instruction:'小动物',illustratedSubject:{motif:'兔子'},resourceIds:['region:quarter'],dependsOn:['field']},
 ]};
 const [out]=compileSurfaceGraphicComposition([h],{shoeIntegrated:true});
 assert.equal(out.layers[0].role,'primary');assert.equal(out.layers[1].role,'discovery');
 assert.match(out.layers[1].instruction,/STRUCTURE_GRAPHIC_V1/);assert.deepEqual(out.layers[1].dependsOn,['field']);
 assert.equal(out.layers.length,2);
});
