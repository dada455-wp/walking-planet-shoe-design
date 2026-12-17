import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compileFunction} from 'node:vm';
import ts from 'typescript';
import {modules,catalogs,programData,refs} from './helpers/design-workflow-fixture.mjs';
import {parseDesignDna} from '../lib/library-dna.ts';
import {assertExecutedLayer} from './helpers/assert-executed-layers.mjs';

// These tests compile only the actual planning prefix, ending before replaceDrafts
// and the generation workers. No Request, route, SDK, fetch or transport runs.
// They verify execution contracts, not returned-image aesthetics or manufacturing.
const page=readFileSync(new URL('../app/page.tsx',import.meta.url),'utf8');
const ast=ts.createSourceFile('page.tsx',page,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
const functions=new Map();const visit=node=>{if(ts.isFunctionDeclaration(node)&&node.name)functions.set(node.name.text,node.getText(ast));ts.forEachChild(node,visit);};visit(ast);
const names=['draftSeed','conciseTaskCard','visualReferenceKey','currentLiveRules','compactLiveRuleText','runtimeDesignDna'];
let prefix=functions.get('generateBatch');const boundary=prefix.indexOf('    replaceDrafts(');assert.ok(boundary>0);
prefix=prefix.slice(0,boundary)+'\n return {seeds,coherentCandidates,genomeCandidates,selectedGenomes};\n}';
assert.doesNotMatch(prefix,/callDesignApi|route\.POST|new Request|fetch\(/);
const compiled=ts.transpileModule(names.map(name=>functions.get(name)).join('\n')+'\n'+prefix,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
const fixture=JSON.parse(readFileSync(new URL('./fixtures/live-asset-integration-v428.json',import.meta.url)));
const list=value=>Array.isArray(value)?value:JSON.parse(value||'[]');
const library=fixture.completeRows.map(row=>({...row,status:['rule-v347-no-added-straps','rule-v357-surface-family-continuity'].includes(row.id)?'archived':row.status,sourceType:row.source_type,sourceUrl:row.source_url,updatedAt:row.updated_at,createdAt:row.created_at,emotion:list(row.emotion),palette:list(row.palette),techniques:list(row.techniques),cultureElements:list(row.culture_elements),materialFit:list(row.material_fit),creativeRisk:row.creative_risk,trendScore:row.trend_score,designDna:parseDesignDna(row.design_dna)}));
const surfaces=['toe','forefoot','midfoot','quarter','heel','sidewall'];
async function localBatch({seed=71,count=5,intent='',materials=['leather','foam'],regions=surfaces,priority='relationship-led',lace='automatic',closure='unknown',history=[],manual=false,programs=programData.programs,variants=programData.sourceMapping,allowBlocked=false}={}){
 let state=seed;const randomIndex=n=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return Math.floor(state/4294967296*n);};const messages=[];
 const originals=modules.originalViews.map(view=>({viewId:view.id,file:new File(['synthetic stable target '+view.id],view.id+'.png',{type:'image/png'})}));
 const context={...modules,...catalogs,randomIndex,creativeNonce:()=>String(randomIndex(1e8)),targetShoeStructureEvidence:()=> 'Synthetic anatomy, no image evidence',uploads:originals,selectedMaterials:materials,selectedDesignSurfaces:regions,automaticDesignMix:true,logoTreatment:'original',laceTreatment:lace,innerTreatment:'end_wrap_only',designPriority:priority,closureSystem:closure,structureProfile:{familyIds:[],evidence:'unknown'},spatialGoal:'open',serviceReady:true,batch:0,drafts:history,draftsRef:{current:history},designNameHistoryRef:{current:undefined},nameReservationsRef:{current:new Set()},nameHistoryAccountRef:{current:'fixture-account'},recordDesignNames:()=>{},setBatch:()=>{},loadLibrary:async()=>library,setMessage:value=>messages.push(value),setWorkflowState:()=>{},analyzeTargetShoeStructure:async()=>undefined,analyzeShoeBaseColor:async()=>({tone:'white',evidence:'Controlled white base; not a target material fact'}),materialCatalog:catalogs.materialSystems,referenceRelationshipsV420:{relationships:refs},referenceProgramsData:{...programData,programs,sourceMapping:variants},fetch:()=>{throw Error('All transport is forbidden in this pure test');}};
 const run=compileFunction(compiled+'\nreturn generateBatch;',Object.keys(context))(...Object.values(context));
 const result=await run(count,originals,materials,regions,intent,'batch',...(manual?['original',lace,'end_wrap_only',priority,closure]:[]));
 if(!result && allowBlocked)return {seeds:[],messages,blocked:true};
 assert.ok(result, messages.join(';'));assert.equal(result.seeds.length,count,messages.join(';'));return {...result,messages};
}
const bodyLayers=h=>h.layers.filter(layer=>layer.medium==='surface'&&layer.resourceIds.some(id=>/^region:(?:toe|forefoot|midfoot|quarter|heel|sidewall)$/.test(id)));
function assertBodyPrimary(h){
 const main=bodyLayers(h).filter(layer=>layer.role==='primary');assert.ok(main.length,'The shoe body needs a real primary execution layer');
 assert.ok(main.every(layer=>layer.formKey&&layer.craftKey&&layer.resourceIds.length));assert.ok(h.bodyPlan.primaryRegions.length);
 assert.notEqual(h.lace.role,'primary');assert.ok(h.layers.filter(layer=>layer.medium==='physical-lace').every(layer=>layer.role!=='primary'));
 assert.ok(h.bodyPlan.primaryRegions.every(id=>main.some(layer=>layer.resourceIds.includes('region:'+id))));
}
function assertDraft(draft){assert.ok(draft.styleDirective.length<=5900);for(const layer of bodyLayers(draft.designHypothesis))assertExecutedLayer(draft.styleDirective,layer);}


test('actual screenshot permissions give central usable panel an executable role without widening logo or sole',async()=>{
 for(const seed of [7,71]){
  const run=await localBatch({seed,count:5,materials:['synthetic'],regions:['forefoot','midfoot','quarter','toe','heel','logo']});
  for(const draft of run.seeds){
   assertBodyPrimary(draft.designHypothesis);
   const center=bodyLayers(draft.designHypothesis).filter(layer=>layer.resourceIds.includes('region:midfoot'));
   assert.ok(center.length);assert.ok(center.some(layer=>layer.instruction.includes('MIDFOOT_DESIGN_DUTY_V1')));
   assert.ok(center.some(layer=>layer.instruction.includes('中足不照搬包头或后跟形')));
   assert.equal(draft.logoTreatment,'original');assert.ok(!bodyLayers(draft.designHypothesis).some(layer=>layer.resourceIds.includes('region:sidewall')));assertDraft(draft);
  }
 }
});
test('anime aliases require a real compiled primary expression and explicit pixel discovery stays subordinate',async()=>{
 for(const intent of ['二次元风格','动漫简单图样']){
  const run=await localBatch({seed:71,count:3,materials:['synthetic'],regions:['forefoot','midfoot','quarter','toe','heel'],intent});
  for(const draft of run.seeds){assert.equal(draft.primaryStyle,'二次元');const main=bodyLayers(draft.designHypothesis).find(layer=>layer.role==='primary');assert.ok(main.expressionKey?.startsWith('anime:'));assert.match(main.instruction,/二次元执行表达/);assertDraft(draft);}
 }
 const run=await localBatch({count:3,intent:'像素马只作近看细节，主体色场，保留原鞋带'});
 for(const draft of run.seeds){assert.ok(bodyLayers(draft.designHypothesis).some(layer=>layer.formKey==='pixel-figure-grammar'&&layer.role==='discovery'));assert.ok(bodyLayers(draft.designHypothesis).filter(layer=>layer.role==='primary').every(layer=>layer.formKey!=='pixel-figure-grammar'));assertDraft(draft);}
});
test('default broad synthetic panels do not get limited-material fallback as their main design',async()=>{
 for(const seed of [1,7,71]){const run=await localBatch({seed,count:5,materials:['synthetic'],regions:['forefoot','midfoot','quarter','toe','heel']});assert.ok(run.coherentCandidates.every(c=>bodyLayers(c.hypothesis).filter(l=>l.role==='primary').every(l=>l.formKey!=='material-limited-pattern')));}
 const restricted=await localBatch({seed:71,count:2,materials:['composite'],regions:['forefoot','midfoot','quarter']});
 assert.ok(restricted.seeds.every(d=>d.designHypothesis.bodySurfaceExecution.limitedMaterial));
});
test('same-shoe executed history reaches family balancing and primary-core selection without rewriting saved drafts',async()=>{
 const first=await localBatch({seed:71,count:5,materials:['synthetic'],regions:['forefoot','midfoot','quarter','toe','heel']});
 const history=first.seeds.map(d=>({...d,status:'ready',imageUrl:'saved-master-'+d.id}));const before=structuredClone(history);
 const next=await localBatch({seed:71,count:5,materials:['synthetic'],regions:['forefoot','midfoot','quarter','toe','heel'],history});
 assert.deepEqual(history,before);
 for(const r of [first,next]) {const keys=r.selectedGenomes.map(x=>x.primaryDesignCoreKey);assert.ok(keys.every(Boolean));assert.equal(new Set(keys).size,keys.length);}
 const old=new Set(first.seeds.map(d=>modules.primaryDesignCoreKey(d.designHypothesis)));
 assert.ok(next.seeds.some(d=>!old.has(modules.primaryDesignCoreKey(d.designHypothesis))));
 assert.notDeepEqual(first.coherentCandidates.map(c=>c.hypothesis.formalStrategy),next.coherentCandidates.map(c=>c.hypothesis.formalStrategy));
});
