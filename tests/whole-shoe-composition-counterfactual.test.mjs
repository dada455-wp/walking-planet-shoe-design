import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compileFunction} from 'node:vm';
import ts from 'typescript';
import {plan,modules,catalogs,programs} from './helpers/design-workflow-fixture.mjs';
import {compileDesignCompleteness,designCompletenessPrompt} from '../lib/design-completeness.ts';
import {assertExecutedLayer} from './helpers/assert-executed-layers.mjs';

// Pure planning and local serialization only. No route, fetch, SDK or paid image
// is executed here. Image observations F1–F3/P1–P3 are review evidence, not an
// automatic quality oracle. Original images and their selection state are absent.
const base={id:'original',role:'retained-anchor',medium:'original',dependsOn:[],resourceIds:['base','original-anchor'],instruction:'Preserve original geometry and marks',conditional:true};
const layer=(overrides={})=>({id:'main',role:'primary',medium:'surface',formKey:'pixel-figure-grammar',craftKey:'line-illustration',resourceIds:['region:quarter'],dependsOn:['original'],instruction:'An original complete pixel silhouette has one readable action',conditional:true,...overrides});
const input=(overrides={})=>({layers:[base,layer()],authorizedSurfaces:['toe','forefoot','quarter','heel'],selectedMaterials:['leather'],coverage:'open',mechanism:'hero-graphic-canvas',mainSurface:'quarter',randomIndex:()=>0,...overrides});
const isFront=id=>['region:toe','region:forefoot'].includes(id),isRear=id=>['region:quarter','region:heel'].includes(id);

test('pure completeness does not promote a discovery fragment or a brand canvas into a main design',()=>{
 const fragment=compileDesignCompleteness(input({layers:[base,layer({role:'discovery',instruction:'Tiny sparse pixel accents'})]}));
 assert.equal(fragment.completion.status,'blocked');assert.equal(fragment.completion.primary,null);
 assert.equal(fragment.layers.some(item=>item.role==='primary'),false);
 const mark=compileDesignCompleteness(input({layers:[base,layer({resourceIds:['region:logo']})],authorizedSurfaces:['logo']}));
 assert.equal(mark.completion.status,'blocked');assert.equal(mark.layers.length,2);
});

test('pure rear main gets a dependent front response only on authorized compatible resources',()=>{
 const source=input();const before={...source,layers:structuredClone(source.layers),authorizedSurfaces:[...source.authorizedSurfaces],selectedMaterials:[...source.selectedMaterials]};const result=compileDesignCompleteness(source);
 assert.deepEqual(source,before);assert.equal(result.completion.scope,'plan-only');assert.equal(result.completion.imageReview,'pending');
 assert.equal(result.completion.status,'whole-shoe-design-plan');assert.equal(result.completion.response.mode,'compiled');
 const response=result.layers.find(item=>result.completion.response.layerIds.includes(item.id));
 assert.equal(response.role,'support');assert.ok(response.resourceIds.some(isFront));assert.deepEqual(response.dependsOn,['main']);
 assert.ok(result.completion.primary.resourceIds.some(isRear));assert.equal(result.layers.some(item=>item.medium==='physical-lace'),false);
 const repeated=compileDesignCompleteness({...source,layers:result.layers});assert.equal(repeated.layers.length,result.layers.length,'Recompiling must not keep adding a front fragment');
});

test('pure rear-only permission and restricted carriers remain honest local concepts instead of borrowing the toe',()=>{
 for(const options of [{authorizedSurfaces:['quarter','heel']},{selectedMaterials:['foam']},{selectedMaterials:['mesh']},{coverage:'local'}]){
  const result=compileDesignCompleteness(input(options));assert.equal(result.completion.status,'local-decoration-concept');
  assert.equal(result.layers.some(item=>item.resourceIds.some(isFront)),false);
  assert.equal(result.layers.some(item=>item.medium==='physical-lace'),false);
  assert.match(designCompletenessPrompt(result.completion),/局部/);assert.equal(result.completion.imageReview,'pending');
 }
});

test('pure simple complete main compositions are not forced into multicolor, accessories or extra layers',()=>{
 const simple=input({mechanism:'minimal-precision',layers:[base,layer({formKey:'filled-color-field',instruction:'One coherent neutral field and intentional negative space'})]});
 const result=compileDesignCompleteness(simple);assert.equal(result.completion.status,'whole-shoe-design-plan');
 assert.equal(result.layers.length,simple.layers.length);assert.equal(result.completion.response.mode,'not-required');
 assert.equal(result.completion.primary.grammar,'color-field');assert.equal(result.completion.imageReview,'pending');
});

test('pure front response changes its actual grammar with the main relationship, not only a name',()=>{
 const results=['pixel-figure-grammar','filled-color-field','broad-brush-field','repeated-pattern-field'].map(formKey=>compileDesignCompleteness(input({layers:[base,layer({formKey})]})));
 const responses=results.map(result=>result.layers.find(item=>result.completion.response.layerIds.includes(item.id)));
 assert.equal(new Set(responses.map(item=>item.formKey)).size,4);
 assert.equal(new Set(responses.map(item=>item.instruction)).size,4);
 for(const item of responses){assert.ok(item.resourceIds.some(isFront));assert.equal(item.role,'support');}
});

const page=readFileSync(new URL('../app/page.tsx',import.meta.url),'utf8');
const ast=ts.createSourceFile('page.tsx',page,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
function localDraftCompiler(){
 const names=['draftSeed','conciseTaskCard','visualReferenceKey','currentLiveRules','compactLiveRuleText','runtimeDesignDna'];
 const nodes=[];const visit=node=>{if(ts.isFunctionDeclaration(node)&&names.includes(node.name?.text))nodes.push(node.getText(ast));ts.forEachChild(node,visit);};visit(ast);
 assert.equal(nodes.length,names.length);
 const code=ts.transpileModule(nodes.join('\n'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
 const context={...modules,...catalogs,randomIndex:()=>0,creativeNonce:()=> 'pure-test-nonce',fetch:()=>{throw Error('Pure Draft test forbids all fetch');}};
 return compileFunction(code+'\nreturn draftSeed;',Object.keys(context))(...Object.values(context));
}
function serialize(candidate,intent,surfaces=['toe','forefoot','midfoot','quarter','heel','sidewall']){
 return localDraftCompiler()(0,1,new Set(),new Set(),[],['leather','foam'],surfaces,catalogs.materialSystems,[],undefined,candidate.style,candidate.supportingStyles,candidate.color,'white',candidate.reference,candidate.composition,candidate.opportunity,undefined,candidate.surfaceCraft,candidate.visualForm,'synthetic target, not image evidence',intent,'anchored','structure-led','original',candidate.laceTreatment,'end_wrap_only',candidate.hypothesis);
}

test('pure actual fore-rear planner binds both ends and respects an explicitly rear-leading main',()=>{
 const candidates=plan({seed:71,count:6,referencePrograms:[],sourceVariants:[],sources:[],includeEstablishedMethods:true,compositionPool:modules.designCompositionIdentities.filter(item=>item.key==='fore-rear-dialogue'),surfaces:['toe','forefoot','quarter','heel'],intent:'后跟作为主焦点，鞋头与前掌提供辅助呼应'});
 for(const candidate of candidates){
  const layers=candidate.hypothesis.layers.filter(item=>item.medium==='surface');
  const main=layers.find(item=>item.role==='primary');assert.ok(main.resourceIds.some(isRear));
  assert.ok(layers.some(item=>item.role==='support'&&item.resourceIds.some(isFront)));
  assert.ok(candidate.hypothesis.bodyPlan.supportRegions.some(id=>['toe','forefoot'].includes(id)));
  const draft=serialize(candidate,'后跟作为主焦点，鞋头与前掌提供辅助呼应',['toe','forefoot','quarter','heel']);
  for(const item of layers)assertExecutedLayer(draft.styleDirective,item);
 }
});

test('pure local Draft serialization retains rich full scope, fixed palette and independent loops within the existing budget',()=>{
 const intent='全部获准区域全部改色，丰富但有主次，只用蓝色，保留原Quicklace，小环外层带辅助';
 const candidates=plan({seed:71,count:6,intent,includeEstablishedMethods:true,requestedLaceTreatment:'external-loops',closureSystem:'quicklace',designPriority:'body-led'});
 for(const candidate of candidates){
  const draft=serialize(candidate,intent);assert.ok(draft.styleDirective.length<=5900,`${draft.styleDirective.length} exceeds unchanged budget`);
  assert.equal(draft.laceTreatment,'external-loops');assert.deepEqual(draft.laceAttachment,candidate.hypothesis.lace.attachment);
  assert.equal(draft.designHypothesis.intentContract.coverage,'all-eligible');
  for(const item of candidate.hypothesis.layers.filter(item=>item.medium==='surface'))assertExecutedLayer(draft.styleDirective,item);
  assert.match(draft.styleDirective,/DESIGN_COMPLETENESS_V1/);assert.match(draft.styleDirective,/蓝色/);
 }
});


test('pure comic line drawing allows both retained and replaced leather ground without forcing volumetric shading',()=>{
 for(const [intent,role] of [['漫画线描，保留原底色','preserve'],['漫画线描，全部获准皮革区域整体改色，只用蓝色','replace-selected']]){
  const candidates=plan({seed:71,count:6,intent,materials:['leather'],surfaces:['toe','forefoot','midfoot','quarter','heel'],includeEstablishedMethods:true});
  for(const candidate of candidates){
   const h=candidate.hypothesis;assert.equal(h.intentContract.originalColorRole,role);
   assert.ok(h.layers.some(item=>item.formKey==='structural-contour-reading'),'Explicit comic line drawing must actually compile contour execution');
   assert.equal(h.resources.some(resource=>resource.evidence==='user-confirmed'),false,'A material selection is not automatic visual evidence');
   assert.ok(h.layers.filter(item=>item.medium==='surface').flatMap(item=>item.resourceIds).every(id=>!id.includes('logo')&&!id.includes('sidewall')));
   if(role==='replace-selected')assert.ok(h.layers.some(item=>item.id==='replacement-field'));
   const draft=serialize(candidate,intent,['toe','forefoot','midfoot','quarter','heel']);assert.ok(draft.styleDirective.length<=5900);
   for(const item of h.layers.filter(item=>item.medium==='surface'))assertExecutedLayer(draft.styleDirective,item);
  }
 }
 const quiet=plan({seed:19,count:12,intent:'漫画线描，克制少量线条，保留原底色',materials:['leather'],surfaces:['toe','forefoot','midfoot','quarter','heel'],includeEstablishedMethods:true});
 assert.ok(quiet.some(candidate=>!candidate.hypothesis.layers.some(item=>/value-mass|highlight/.test(item.id))),'Ordinary line drawing must not always require the full volume/shadow/highlight group');
});


test('pure all previously supported reference programs still serialize whole plans without truncating layers',()=>{
 const unavailable=new Set(['handmade-carrier-story','soft-hard-transparency','paired-role-exchange']);
 const supported=programs.filter(program=>program.selectable!==false&&!unavailable.has(program.id));
 assert.equal(supported.length,38);const issues=[];
 for(const program of supported){
  let candidates;try{candidates=plan({seed:71,count:8,referencePrograms:[program],requestedLaceTreatment:'automatic'});}catch(error){issues.push(program.id+': '+error.message);continue;}
  for(const [index,candidate] of candidates.entries()){
   try{
    assert.equal(candidate.hypothesis.referenceProgram?.id,program.id,program.id);
    const draft=serialize(candidate,'');assert.ok(draft.styleDirective.length<=5900,program.id+':'+draft.styleDirective.length);
    for(const item of candidate.hypothesis.layers.filter(item=>item.medium==='surface'))assertExecutedLayer(draft.styleDirective,item);
    assert.equal(candidate.hypothesis.completion.imageReview,'pending');
   }catch(error){issues.push(program.id+' / '+candidate.hypothesis.referenceVariant?.sourceId+' ['+index+']: '+error.message);}
  }
 }
 assert.deepEqual(issues,[]);
});
