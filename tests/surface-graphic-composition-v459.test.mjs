import test from 'node:test';
import assert from 'node:assert/strict';
import {compileSurfaceGraphicComposition, graphicMainRelationship, graphicResponseRelationship} from '../lib/surface-graphic-composition.ts';
import {workflow} from './helpers/design-workflow-fixture.mjs';
import {executeViewRequest} from './helpers/view-request-fixture.mjs';
const layer=(extra={})=>({id:'main',medium:'surface',role:'primary',formKey:'pixel-figure-grammar',craftKey:'line-illustration',resourceIds:['region:midfoot'],dependsOn:['original'],instruction:'原定主体题材',conditional:true,...extra});
const draft=(layers=[layer()],raw='')=>({intent:raw,intentContract:{raw},layers,sources:[{id:'unchanged'}],palette:'unchanged',surfaceParticipation:{groups:[{id:'upper',resourceIds:['region:midfoot'],layerIds:['main'],status:'planned'}],valid:true,errors:[]}});

test('graphic composition binds a dependent painted response inside existing carriers without changing its subject or palette',()=>{
 const input=draft();const before=structuredClone(input);const [out]=compileSurfaceGraphicComposition([input]);
 assert.deepEqual(input,before);assert.equal(out.sources,input.sources);assert.equal(out.palette,input.palette);
 assert.ok(out.layers[0].instruction.startsWith(input.layers[0].instruction));
 assert.match(out.layers[0].instruction,/可大可小/);assert.match(out.layers[0].instruction,/Logo仍是独立原标/);
 const support=out.layers[1];assert.equal(support.role,'support');assert.equal(support.medium,'surface');assert.deepEqual(support.dependsOn,['main']);assert.deepEqual(support.resourceIds,['region:midfoot']);
 assert.match(support.instruction,/周边绘制/);assert.match(support.instruction,/不向保护区补画/);
 assert.ok(out.surfaceParticipation.groups[0].layerIds.includes(support.id));
 assert.equal(compileSurfaceGraphicComposition([out])[0],out,'Saved compiled state must not accumulate new marks');
});
test('an existing graphic echo is reused, while its role, subject and carrier remain frozen',()=>{
 const echo=layer({id:'existing-echo',role:'discovery',resourceIds:['region:heel'],instruction:'原有乌龟局部轮廓',dependsOn:[]});
 const input=draft([layer(),echo]);const [out]=compileSurfaceGraphicComposition([input]);
 assert.equal(out.layers.length,2);assert.equal(out.layers[1].role,'discovery');assert.deepEqual(out.layers[1].resourceIds,['region:heel']);assert.ok(out.layers[1].instruction.startsWith(echo.instruction));assert.deepEqual(out.layers[1].dependsOn,['main']);
});
test('color-led, discovery-only and Logo-only designs do not acquire a mandatory graphic subject or extra painted layer',()=>{
 for(const item of [layer({formKey:'filled-color-field'}),layer({role:'discovery'}),layer({resourceIds:['region:logo']})]){
  const input=draft([item]);assert.equal(compileSurfaceGraphicComposition([input])[0],input);
 }
});
test('explicit no-surrounding requests remain narrower than the default composition',()=>{
 for(const raw of ['只画主体','不要周边绘制','周围保持原样','不加小符号','不需要额外手绘']){
  const [out]=compileSurfaceGraphicComposition([draft(undefined,raw)]);assert.equal(out.layers.length,1,raw);assert.ok(!out.layers[0].instruction.includes(graphicResponseRelationship));
 }
});
for(const [intent,materials] of [
 ['像素乌龟，主体加同题周边绘制',['mesh','film','composite']],
 ['原创动物平面剪影，与原Logo周围构图配合，加相关小图形',['leather','synthetic']],
])test(`actual new drafts transmit flat main and related response: ${intent}`,async()=>{
 const r=await workflow({intent,count:3,materials,surfaces:['toe','forefoot','midfoot','quarter','heel','logo'],uiDefaults:true});
 assert.equal(r.calls.length,3,r.messages.join(';'));
 for(const call of r.calls){
  assert.equal(call.prepareStatus,200);assert.equal(call.relayStatus,200);assert.equal(call.prompt,call.outboundPrompt);
  assert.match(call.prompt,/SURFACE CONTACT:/);assert.match(call.prompt,/No applied sticker, patch, thick backing|不能画成贴片、厚底、悬浮剪贴/);
  assert.ok(call.fields.styleDirective.length<=5900);assert.equal(call.prompt.split('SURFACE CONTACT:').length-1,1);
 }
 const graphicDrafts=r.drafts.filter(d=>d.designHypothesis.layers.some(l=>l.instruction.includes('GRAPHIC_COMPOSITION_V1')));
 assert.equal(graphicDrafts.length,3,'Every explicitly requested graphic draft must execute a graphic-led design');
 for(const d of graphicDrafts){assert.ok(d.styleDirective.includes('GRAPHIC_COMPOSITION_V1'));assert.equal(d.designHypothesis.graphicPlacement.shoeIntegration.placement,'existing-carrier-first');assert.ok(d.styleDirective.includes(graphicResponseRelationship));assert.ok(!d.styleDirective.includes('主体薄型图形贴附'));}
});
test('derived views transfer current painted motifs without creating new surrounding decoration',async()=>{
 for(const target of ['left_inner','pair_45','pair_top','pair_heels']){
  const r=await executeViewRequest({mode:'view',target,innerDesignMode:'mirror_outer'});
  assert.match(r.prompt,/Never extrude a painted motif into a patch/);assert.match(r.prompt,/do not invent surrounding artwork during view generation/);
  assert.ok(!r.prompt.includes(graphicResponseRelationship),'New-draft planning must not leak into views');
 }
});
