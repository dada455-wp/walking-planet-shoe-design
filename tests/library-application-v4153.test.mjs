import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildBatchReferencePlan,designCompositionIdentities} from '../lib/design-randomization.ts';
import {compileLegacyReferencePrograms} from '../lib/legacy-reference-program.ts';
import {compileLibraryPlanningSemantics,libraryDesignApplication} from '../lib/library-design-application.ts';
import {scoreSemanticAffinity,semanticLayerExpression} from '../lib/design-asset-semantics.ts';
import {hasCertifiedColorSeed} from '../lib/color-dna.ts';
import {buildCoherentDesignCandidates} from '../lib/design-hypothesis.ts';
import {changeDesignScope} from '../lib/position-design.ts';
import {workflow,plan} from './helpers/design-workflow-fixture.mjs';

const entries=JSON.parse(readFileSync(new URL('../lib/reference-d-seeds.json',import.meta.url),'utf8'));
const byId=suffix=>entries.find(entry=>entry.id.endsWith(suffix));
const unique=items=>[...new Set(items)];
const selection=material=>changeDesignScope(undefined,'positions',{version:1,flow:'position-materials-v4138',rows:[{position:'upper',material}]});
const run=options=>workflow({numberedRevision:153,count:8,generationKind:'batch',seed:17,library:entries,materials:[],surfaces:[],uiDefaults:true,uiLaceTreatment:'original',automaticDesignMix:false,originalPartMap:selection('leather'),...options});
function successful(result){
  assert.ok(result.calls.length,JSON.stringify(result.messages));
  for(const call of result.calls){assert.equal(call.prepareStatus,200,JSON.stringify(call.prepared));assert.equal(call.relayStatus,200,JSON.stringify(call.relayRecords));assert.equal(call.prompt,call.outboundPrompt);}
}
function callForDraft(result,draft){
  const calls=result.calls.filter(call=>call.fields.nonce.startsWith(draft.nonce+'-')&&call.fields.theme===(draft.generationTheme||draft.name));
  assert.equal(calls.length,1,'match this exact frozen draft, not a different draft with similar DNA');
  return calls[0];
}

test('new library entry point includes style DNA alongside culture without reviving archived entries',()=>{
  const archived={...entries[0],id:'archived',status:'archived'};
  const result=buildBatchReferencePlan([...entries,archived],16,()=>0,new Set(),[],{surfaceDna:true});
  assert.deepEqual(new Set(result.map(entry=>entry.id)),new Set(entries.map(entry=>entry.id)));
  assert.equal(unique(buildBatchReferencePlan(entries,16,()=>0).map(entry=>entry.id)).length,1,'old planner mode remains unchanged');
  assert.equal(entries.filter(hasCertifiedColorSeed).length,8);
});

test('surface relations survive separate physical clauses; lace-only records never become painted straps',()=>{
  const result=compileLegacyReferencePrograms(entries,{separatePhysical:true});
  assert.equal(result.programs.length,7);
  assert.ok(!result.programs.some(program=>program.sourceIds.includes(byId('lace-architecture').id)));
  const patina=result.programs.find(program=>program.sourceIds.includes(byId('industrial-wasteland').id));
  assert.equal(patina.grammar.find(layer=>layer.role==='primary').key,'patina');
  assert.ok(result.programs.every(program=>program.grammar.every(layer=>['surface','original'].includes(layer.medium))));
  assert.ok(result.gaps.some(gap=>gap.sourceId===byId('industrial-wasteland').id&&gap.reason.includes('已分离')));
  assert.equal(compileLegacyReferencePrograms([byId('industrial-wasteland')]).programs.length,0,'old compiler option remains frozen');
  const physicalOnly={...byId('patch-cartoon'),composition:'增加贴布并缝制卡通焦点',designDna:{...byId('patch-cartoon').designDna,expression:'用绑带固定贴布'}};
  assert.equal(compileLegacyReferencePrograms([physicalOnly],{separatePhysical:true}).programs.length,0);
});

test('DNA refinements require the existing actual form and craft, and disclose candidate versus applied status',()=>{
  const cues=compileLibraryPlanningSemantics(entries).cues;
  const comic=cues.find(cue=>cue.source.id===byId('comic-linework').id);
  assert.equal(scoreSemanticAffinity(comic,{compositionKey:'directional-gradient',formKey:'filled-color-field',craftKey:'transparent-airbrush'}),0);
  assert.equal(semanticLayerExpression(comic,{medium:'surface',formKey:'filled-color-field',craftKey:'transparent-airbrush'}),'');
  const hidden=cues.find(cue=>cue.source.id===byId('tonal-hidden-pattern').id);
  assert.ok(scoreSemanticAffinity(hidden,{formKey:'tonal-shadow-pattern',craftKey:'tonal-finish'})>0);
  assert.doesNotMatch(hidden.formHints.join('；'),/主色|配色|实体|绑带|主焦点/);
  const status=libraryDesignApplication(byId('industrial-wasteland'));
  assert.ok(status.labels.includes('配色可选')&&status.labels.includes('表面构图可选')&&status.labels.includes('实体动作另行核对'));
  assert.ok(status.details.some(text=>text.includes('可选不等于本稿已采用')));
  assert.equal(compileLibraryPlanningSemantics([{...byId('industrial-wasteland'),designDnaStatus:'invalid'}]).cues.length,0);
});

test('the real planner can select the separated industrial surface program, without an accessory action',()=>{
  const library=[byId('industrial-wasteland')];
  const result=plan({count:4,references:library,referencePrograms:[],sources:[],sourceVariants:[],includeEstablishedMethods:true,materials:['leather'],surfaces:['forefoot','midfoot','quarter'],compositionPool:designCompositionIdentities.filter(item=>item.key==='patina-layering'),planner:input=>buildCoherentDesignCandidates({...input,libraryPlanning:'surface-dna-v4153',semanticLibrary:library})});
  const selected=result.find(candidate=>candidate.hypothesis.referenceProgram?.sourceIds.includes(library[0].id));
  assert.ok(selected,'the recovered relationship must reach an actual selected plan');
  assert.equal(selected.hypothesis.lace.treatment,'original');
  assert.equal(selected.hypothesis.layers.find(layer=>layer.role==='primary').formKey,'surface-texture-field');
});

test('actual auto workflow retains checked image boards and sends compatible D details once through both transports',async()=>{
  const result=await run({});successful(result);
  assert.equal(result.calls.length,8);
  for(const draft of result.drafts){
    assert.ok(draft.referenceImagePlan?.boardSha256);
    assert.notEqual(draft.designHypothesis?.referenceProgram?.sourceKind,'historical-library');
  }
  const applications=result.drafts.flatMap(draft=>(draft.designHypothesis?.librarySurfaceApplications||[]).map(application=>({draft,application})));
  assert.ok(applications.some(({application})=>application.sourceId===byId('tonal-hidden-pattern').id));
  for(const {draft,application} of applications){
    const call=callForDraft(result,draft);
    assert.ok(call.outboundPrompt.includes(application.text),'planned DNA must reach this draft’s actual outbound prompt');
    assert.equal(call.outboundPrompt.split(application.text).length-1,1);
    assert.match(call.outboundPrompt,/本区既定工艺、局部覆盖和保留原底要求优先/);
  }
});

test('actual free workflow selects a D style program and keeps its method in the final region task',async()=>{
  const result=await run({seed:3,intent:'【构图参考:free】 同色系暗花',referencePrograms:[],sourceVariants:[]});successful(result);
  const selected=result.drafts.find(draft=>draft.designHypothesis?.referenceProgram?.sourceIds.includes(byId('tonal-hidden-pattern').id));
  assert.ok(selected,'style DNA must survive final genome selection');
  const method=selected.designHypothesis.originalComponentPlan.partMethods.find(method=>method.layerId==='program:main');
  assert.ok(method);
  const call=callForDraft(result,selected);
  assert.ok(call.outboundPrompt.includes(`REGION_METHOD_V1 ${method.layerId}[${method.form}/${method.craft}]`)&&call.outboundPrompt.includes(method.shape));
  assert.ok(result.calls.every(call=>call.fields.referenceInputPolicy==='relationship-only-v482'));
});

test('current low-coverage materials keep their original base and local scope with the full D library',async()=>{
  for(const material of ['mesh','suede']){
    const result=await run({count:3,intent:'【构图参考:free】',originalPartMap:selection(material)});successful(result);
    for(const call of result.calls)for(const region of JSON.parse(call.fields.positionExecutionPlan).regions){
      assert.equal(region.base,'original');assert.match(region.coverage,/小面积|低覆盖|局部/);
    }
    for(const draft of result.drafts)for(const application of draft.designHypothesis?.librarySurfaceApplications||[]){
      assert.doesNotMatch(application.text,/满版|满涂|高密度|密集|填孔|整片|铺满/);
      assert.ok(callForDraft(result,draft).outboundPrompt.includes(application.text));
    }
  }
});

test('auto does not silently replace a missing compatible real board with a text-only D program',async()=>{
  const result=await run({count:3,originalPartMap:selection('mesh')});
  assert.equal(result.calls.length,0);
  assert.ok(result.messages.some(message=>message.includes('没有可用的完整构图图片')));
});
