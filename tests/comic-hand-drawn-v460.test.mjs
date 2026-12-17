import test from 'node:test';
import assert from 'node:assert/strict';
import { workflow, plan } from './helpers/design-workflow-fixture.mjs';
import { comicHandDrawnEligible, isExecutedComicHandDrawn } from '../lib/comic-line-expression.ts';
import { requestedGrammarKeys } from '../lib/design-reference-program.ts';
import { explicitLineMainRequest } from '../lib/design-visual-strategy.ts';

const signal = {colors:[{hex:'#EEEEEE',percent:80}],brightness:.7,saturation:.1,contrast:.3,silhouette:{candidate:'low_profile',edgeDensity:.15,aspectRatio:2,upperCoverage:.5},regions:[{region:'midfoot',coverage:30,edgeDensity:.15}]};
const brief = {selectedMaterials:['leather'],authorizedSurfaces:['midfoot','quarter'],resourceHints:{broadPanel:true,layered:false},structureProfile:{familyIds:[],evidence:'unknown'}};

test('comic treatment requires a selected leather upper and broad-panel evidence for automatic use',()=>{
  assert.equal(comicHandDrawnEligible(brief),true);
  for(const selectedMaterials of [['mesh'],['knit'],['film'],['woven'],['foam'],['composite'],['mesh','film','composite']]) assert.equal(comicHandDrawnEligible({...brief,selectedMaterials},true),false);
  assert.equal(comicHandDrawnEligible({...brief,selectedMaterials:['synthetic','mesh']}),true);
  assert.equal(comicHandDrawnEligible({...brief,authorizedSurfaces:['logo','sidewall']}),false);
  assert.equal(comicHandDrawnEligible({...brief,resourceHints:{broadPanel:false,layered:false}}),false);
  assert.equal(comicHandDrawnEligible({...brief,resourceHints:{broadPanel:true,layered:true}},true),false);
  assert.equal(comicHandDrawnEligible({...brief,structureProfile:{familyIds:['mesh_with_discrete_overlays_or_guides'],evidence:'user-confirmed'}},true),false);
});

test('whole-shoe comic hand drawing remains line-led and does not request a cel-shadow stack',()=>{
  assert.deepEqual(requestedGrammarKeys('漫画手绘，整鞋设计'),['contour']);
  assert.deepEqual(requestedGrammarKeys('整鞋漫画手绘'),['contour']);
  assert.equal(explicitLineMainRequest('漫画手绘'),true);
  assert.equal(explicitLineMainRequest('不要漫画手绘'),false);
  assert.ok(requestedGrammarKeys('二次元整鞋上色').includes('value-mass'));
});

test('explicit ten designs compile actual coherent comic strokes, varied treatments and palettes',async()=>{
  const state=await workflow({intent:'漫画手绘',count:10,uiDefaults:true});
  assert.equal(state.calls.length,10,state.messages.join(';'));
  const treatments=new Set(), colors=new Set();
  for(const draft of state.drafts){
    assert.equal(draft.primaryStyle,'漫画手绘');
    assert.equal(isExecutedComicHandDrawn(draft.designHypothesis.layers),true);
    assert.equal(draft.designHypothesis.referenceProgram?.id,'comic-volume-render');
    const main=draft.designHypothesis.layers.find(layer=>layer.expressionKey?.startsWith('comic-hand-drawn:'));
    treatments.add(main.expressionKey);colors.add(draft.designHypothesis.selected.color);
    assert.match(main.instruction,/大面积连续皮革／合成革/);
    assert.match(main.instruction,/狭窄骨架、网面和针织不套用/);
    assert.match(main.instruction,/不固定黑白黄/);
    assert.ok(!main.resourceIds.includes('region:logo'));
    assert.ok(!draft.designHypothesis.layers.some(layer=>layer.formKey==='pixel-figure-grammar'));
  }
  assert.ok(treatments.size>=2);
  assert.ok(colors.size>=5);
  for(const call of state.calls){
    assert.equal(call.prepareStatus,200);assert.equal(call.relayStatus,200);
    assert.equal(call.prompt,call.outboundPrompt);
    assert.ok(call.fields.styleDirective.length<=5900);
    assert.match(call.prompt,/SURFACE CONTACT:/);
    assert.doesNotMatch(call.fields.styleDirective,/GRAPHIC_COMPOSITION_V1/);
  }
});

test('requested colors, original-base preservation and narrow region scope survive comic compilation',async()=>{
  const state=await workflow({intent:'漫画手绘，保留原底色，以蓝色为主',count:3,materials:['leather','mesh'],surfaces:['midfoot','quarter'],uiDefaults:true});
  assert.equal(state.calls.length,3,state.messages.join(';'));
  for(const draft of state.drafts){
    const main=draft.designHypothesis.layers.find(layer=>layer.expressionKey?.startsWith('comic-hand-drawn:'));
    assert.deepEqual(new Set(main.resourceIds),new Set(['region:midfoot','region:quarter']));
    assert.match(main.instruction,/保留原底色承担线画底场/);
    assert.match(draft.designHypothesis.selected.color,/explicit-intent/);
  }
  for(const call of state.calls) assert.match(call.fields.styleDirective,/蓝/);
});

test('incompatible explicit requests stop before an image-service request, ordinary mesh designs remain available',async()=>{
  const denied=await workflow({intent:'漫画手绘',count:3,materials:['mesh','film','composite'],surfaces:['forefoot','midfoot','quarter'],uiDefaults:true});
  assert.equal(denied.calls.length,0);assert.match(denied.messages.join(';'),/连续皮革或合成革/);
  const ordinary=await workflow({count:3,materials:['mesh'],surfaces:['forefoot','midfoot','quarter'],uiDefaults:true});
  assert.equal(ordinary.calls.length,3,ordinary.messages.join(';'));
  assert.ok(ordinary.drafts.every(d=>d.primaryStyle!=='漫画手绘'));
});

test('automatic batches no longer switch complete designs to hand-drawn linework; explicit requests remain supported',async()=>{
  let totalComic=0;
  for(const seed of [11,32,52]){
    const state=await workflow({seed,count:10,signal,uiDefaults:true,generationKind:'batch'});
    assert.equal(state.calls.length,10,state.messages.join(';'));
    const comics=state.drafts.filter(d=>isExecutedComicHandDrawn(d.designHypothesis?.layers));
    totalComic+=comics.length;
    assert.ok(comics.length<5);
    assert.ok(new Set(state.drafts.map(d=>d.primaryStyle)).size>=5);
  }
  assert.equal(totalComic,0);
  for(const changes of [{materials:['mesh','film']},{signal:{...signal,silhouette:{...signal.silhouette,candidate:'technical_layered'}}},{intent:'不要漫画手绘'}]){
    const candidates=plan({count:24,signal,surfaces:['toe','forefoot','midfoot','quarter','heel'],includeEstablishedMethods:true,...changes});
    assert.ok(candidates.every(c=>c.style.name!=='漫画手绘'));
  }
});

test('a style name or unrelated layer alone cannot bypass the generic line-dominant filter',()=>{
  assert.equal(isExecutedComicHandDrawn([{medium:'surface',role:'primary',formKey:'filled-color-field',craftKey:'precision-mask',expressionKey:'comic-hand-drawn:airy',resourceIds:['region:midfoot']}]),false);
  assert.equal(isExecutedComicHandDrawn([{medium:'surface',role:'primary',formKey:'structural-contour-reading',craftKey:'line-illustration',expressionKey:'comic-hand-drawn:airy',resourceIds:['region:logo']}]),false);
});
