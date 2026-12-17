import test from 'node:test';
import assert from 'node:assert/strict';
import {compileSurfaceGraphicComposition} from '../lib/surface-graphic-composition.ts';
import {requestedGrammarKeys} from '../lib/design-reference-program.ts';
import {workflow} from './helpers/design-workflow-fixture.mjs';
import {executeViewRequest} from './helpers/view-request-fixture.mjs';

const surfaces=['toe','forefoot','midfoot','quarter','heel','logo'];
const profile={evidence:'user-confirmed',familyIds:['mesh_with_discrete_overlays_or_guides','fine_cord_cage']};
const signal={colors:[{hex:'#333333',percent:80}],brightness:.3,saturation:.1,contrast:.3,silhouette:{candidate:'technical_layered',edgeDensity:.5,aspectRatio:2,upperCoverage:.5},regions:[{region:'midfoot',coverage:30,edgeDensity:.4}]};
const base={intent:'',layers:[{id:'main',role:'primary',medium:'surface',resourceIds:['region:midfoot','region:quarter'],dependsOn:['original'],formKey:'logo-symbol-focal',craftKey:'opaque-brush-field',instruction:'原创主图',conditional:true}]};

test('coarse regions become alternative carrier search scopes, never detected joined panels',()=>{
 const before=structuredClone(base);
 const [layered]=compileSurfaceGraphicComposition([base],{structureProfile:profile});
 assert.deepEqual(base,before);
 assert.deepEqual(layered.graphicPlacement.candidateResourceIds,['region:midfoot','region:quarter']);
 assert.equal(layered.graphicPlacement.carrierMode,'alternative-real-surfaces');
 assert.equal(layered.graphicPlacement.relation,'structure-reveal');
 assert.equal(layered.graphicPlacement.evidence,'structure-hint');
 assert.equal(layered.graphicPlacement.rendering,'selected-nonpixel');
 const [unknown]=compileSurfaceGraphicComposition([base]);
 assert.equal(unknown.graphicPlacement.evidence,'image-confirmation-required');
 assert.equal(unknown.graphicPlacement.relation,'panel-adaptive');
 assert.equal(compileSurfaceGraphicComposition([layered])[0],layered,'A saved plan remains frozen');
});

test('nonpixel graphic requests are real graphic choices, not pixel or whole-shoe contour defaults',()=>{
 for(const intent of ['平涂恐龙图形','手绘小猫图形','几何鸟图形','漫画动物图形']) assert.deepEqual(requestedGrammarKeys(intent),['original-figure'],intent);
 assert.deepEqual(requestedGrammarKeys('像素恐龙'),['pixel']);
 assert.deepEqual(requestedGrammarKeys('漫画手绘'),['contour']);
});

for(const intent of ['像素恐龙，配合同题周边绘制','平涂恐龙图形，配合同题周边绘制','手绘小猫图形，配合同题周边绘制','几何鸟图形，配合同题周边绘制'])
test(`layered shoes still admit structure-integrated graphics: ${intent}`,async()=>{
 const r=await workflow({intent,count:3,materials:['mesh','film','composite'],surfaces,signal,structureProfile:profile,uiDefaults:true});
 assert.equal(r.calls.length,3,r.messages.join(';'));
 for(const d of r.drafts){
  const p=d.designHypothesis.graphicPlacement;
  assert.equal(p.relation,'structure-reveal');
  assert.ok(p.candidateResourceIds.every(id=>surfaces.includes(id.slice(7))&&id!=='region:logo'));
  assert.equal(p.rendering,intent.startsWith('像素')?'pixel':'selected-nonpixel');
  if(!intent.startsWith('像素')) assert.ok(!d.designHypothesis.layers.some(l=>l.formKey==='pixel-figure-grammar'));
  assert.doesNotMatch(d.styleDirective,/先画简单完整剪影|完整像素剪影建立主角|以简单完整剪影形成/);
 }
 for(const c of r.calls){
  assert.equal(c.prepareStatus,200);assert.equal(c.relayStatus,200);assert.equal(c.prompt,c.outboundPrompt);
  assert.equal(c.prompt.split('STRUCTURE_GRAPHIC_V1').length-1,1);
  assert.match(c.prompt,/候选=.*是择面范围而非拼接画布/);
  assert.match(c.prompt,/核心识别部位落在同一相容可绘面/);
  assert.match(c.prompt,/没有结构或题材关系处留白/);
  assert.match(c.prompt,/mesh, raised cage and gaps are NOT one canvas/);
  assert.match(c.fields.materialDirective,/禁止整体换色、大面积渐变和密集填孔/);
  assert.ok(c.fields.styleDirective.length<=5900);
 }
});

test('narrow upper selection and no surrounding request do not spill to other body parts',async()=>{
 const r=await workflow({intent:'平涂恐龙图形，周围保持原样',count:1,materials:['leather'],surfaces:['midfoot'],uiDefaults:true});
 assert.equal(r.calls.length,1,r.messages.join(';'));
 const h=r.drafts[0].designHypothesis;
 assert.deepEqual(h.graphicPlacement.candidateResourceIds,['region:midfoot']);
 assert.ok(!h.layers.some(l=>l.id==='graphic-painted-response'));
 assert.ok(!h.layers.flatMap(l=>l.resourceIds).some(id=>['region:heel','region:sidewall','region:logo'].includes(id)));
});

test('derived views preserve interruptions and never reconstruct hidden anatomy',async()=>{
 for(const target of ['left_inner','pair_45','pair_top','pair_heels']){
  const r=await executeViewRequest({mode:'view',target,innerDesignMode:'mirror_outer'});
  assert.match(r.prompt,/Preserve each original mesh window, raised overlay, gap and motif interruption/);
  assert.match(r.prompt,/never connect a figure across different layers or reveal its hidden parts/);
  assert.ok(!r.prompt.includes('STRUCTURE_GRAPHIC_V1'));
 }
});
