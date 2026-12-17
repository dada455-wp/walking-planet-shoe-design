import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compileFunction} from 'node:vm';
import ts from 'typescript';
import {modules,catalogs,programData,refs,plan} from './helpers/design-workflow-fixture.mjs';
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
 const context={...modules,...catalogs,randomIndex,creativeNonce:()=>String(randomIndex(1e8)),targetShoeStructureEvidence:()=> 'Synthetic anatomy, no image evidence',uploads:originals,selectedMaterials:materials,selectedDesignSurfaces:regions,automaticDesignMix:true,logoTreatment:'original',laceTreatment:lace,innerTreatment:'end_wrap_only',designPriority:priority,closureSystem:closure,structureProfile:{familyIds:[],evidence:'unknown'},spatialGoal:'open',serviceReady:true,batch:0,drafts:history,draftsRef:{current:history},designNameHistoryRef:{current:undefined},nameReservationsRef:{current:new Set()},nameHistoryAccountRef:{current:'fixture-account'},recordDesignNames:()=>{},setBatch:()=>{},loadLibrary:async()=>library,setMessage:value=>messages.push(value),setWorkflowState:()=>{},analyzeTargetShoeStructure:async()=>undefined,analyzeShoeBaseColor:async()=>({tone:'black',evidence:'Controlled black base; not a target material fact'}),materialCatalog:catalogs.materialSystems,referenceRelationshipsV420:{relationships:refs},referenceProgramsData:{...programData,programs,sourceMapping:variants},fetch:()=>{throw Error('All transport is forbidden in this pure test');}};
 const run=compileFunction(compiled+'\nreturn generateBatch;',Object.keys(context))(...Object.values(context));
 const result=await run(count,originals,materials,regions,intent,'batch',...(manual?['original',lace,'end_wrap_only',priority,closure]:[]));
 if(!result && allowBlocked)return {seeds:[],messages,blocked:true};
 assert.ok(result, messages.join(';'));assert.equal(result.seeds.length,count,messages.join(';'));return result;
}
const bodyLayers=h=>h.layers.filter(layer=>layer.medium==='surface'&&layer.resourceIds.some(id=>/^region:(?:toe|forefoot|midfoot|quarter|heel|sidewall)$/.test(id)));
function assertBodyPrimary(h){
 const main=bodyLayers(h).filter(layer=>layer.role==='primary');assert.ok(main.length,'The shoe body needs a real primary execution layer');
 assert.ok(main.every(layer=>layer.formKey&&layer.craftKey&&layer.resourceIds.length));assert.ok(h.bodyPlan.primaryRegions.length);
 assert.notEqual(h.lace.role,'primary');assert.ok(h.layers.filter(layer=>layer.medium==='physical-lace').every(layer=>layer.role!=='primary'));
 assert.ok(h.bodyPlan.primaryRegions.every(id=>main.some(layer=>layer.resourceIds.includes('region:'+id))));
}
function assertDraft(draft){assert.ok(draft.styleDirective.length<=5900);for(const layer of bodyLayers(draft.designHypothesis))assertExecutedLayer(draft.styleDirective,layer);}
const n016=programData.sourceMapping.find(source=>source.sourceId==='N016');

test('pure current default and stale lace-led controls cannot make a whole-shoe task bodyless',async()=>{
 for(const manual of [false,true]){
  const run=await localBatch({manual,priority:'lace-led',lace:'external-loops',closure:'quicklace',materials:['mesh','film','rubber']});
  for(const candidate of run.coherentCandidates)assertBodyPrimary(candidate.hypothesis);
  for(const draft of run.seeds){assertBodyPrimary(draft.designHypothesis);assertDraft(draft);}
 }
});

test('pure N016 physical-primary source is genuinely rebound to body main plus supporting overlay',()=>{
 for(const priority of ['relationship-led','lace-led']){
  const candidates=plan({seed:7,count:5,requestedLaceTreatment:'external-loops',closureSystem:'quicklace',designPriority:priority,materials:['mesh','film','rubber'],referencePrograms:programData.programs.filter(program=>n016.programIds.includes(program.id)),sourceVariants:[n016]});
  for(const candidate of candidates){const h=candidate.hypothesis;assert.equal(h.referenceVariant.sourceId,'N016');assertBodyPrimary(h);assert.equal(h.lace.treatment,'external-loops');assert.equal(h.lace.attachment.role,'support');assert.ok(h.layers.some(layer=>layer.medium==='physical-lace'&&layer.role==='support'));assert.equal(modules.laceHoleBudgetSummary(h.lace.attachment).status,'bounded');}
 }
});

test('pure explicit broad multi-panel body intent changes real resources and never becomes a pinpoint plan',async()=>{
 const run=await localBatch({intent:'鞋面多个获准实体面合并为连续主色场，大面积设计，丰富完整主形，保留原鞋带',manual:true,lace:'original'});
 assert.ok(run.selectedGenomes.every(genome=>genome.coverageKey!=='pinpoint')); 
 for(const draft of run.seeds){const h=draft.designHypothesis;assertBodyPrimary(h);assert.equal(draft.laceTreatment,'original');
  const resources=new Set(bodyLayers(h).flatMap(layer=>layer.resourceIds));assert.ok(resources.size>=2,'Explicit multi-panel body work cannot collapse to one carrier');
  assert.ok(bodyLayers(h).filter(layer=>layer.role==='primary').some(layer=>layer.resourceIds.length>=2)||h.bodyPlan.primaryRegions.length>=2);
  assertDraft(draft);
 }
});

test('pure all-authorized recolor keeps every body carrier and rich execution rather than only a lace change',async()=>{
 const run=await localBatch({intent:'全部获准区域全部改色，丰富完整主形，只用蓝色，鞋带只作辅助',manual:true,lace:'external-loops',closure:'quicklace'});
 for(const draft of run.seeds){const h=draft.designHypothesis;assertBodyPrimary(h);const assigned=new Set(bodyLayers(h).flatMap(layer=>layer.resourceIds));for(const region of surfaces)assert.ok(assigned.has('region:'+region),region);assert.equal(h.intentContract.coverage,'all-eligible');assertDraft(draft);}
});

test('pure explicit lace-only remains a narrow action and never gains ordinary painting or whole-shoe completion',async()=>{
 const run=await localBatch({intent:'只换鞋带颜色，只用蓝色',regions:[],closure:'ordinary'});
 for(const draft of run.seeds){const h=draft.designHypothesis;assert.deepEqual(draft.designSurfaceIds,['laces']);assert.equal(bodyLayers(h).length,0);assert.equal(draft.laceTreatment,'recolor');assert.notEqual(h.completion?.status,'whole-shoe-design-plan');assert.ok(draft.laceEntityPlan);}
});

test('pure body-first still allows complete restrained comic lines with retained or authorized replacement ground',async()=>{
 for(const suffix of ['保留原底色','全部获准皮革区域整体改色，只用蓝色']){
  const run=await localBatch({intent:'漫画线描，少色但完整，'+suffix,materials:['leather'],regions:surfaces.filter(id=>id!=='sidewall')});
  for(const draft of run.seeds){assertBodyPrimary(draft.designHypothesis);assert.ok(bodyLayers(draft.designHypothesis).some(layer=>layer.role==='primary'&&layer.formKey==='structural-contour-reading'));assertDraft(draft);}
 }
});

test('pure current same-shoe history influences body execution rather than only renaming a repeated plan',async()=>{
 const locked={seed:19,manual:true,lace:'original',intent:'只用蓝色，同配色比较不同设计方法'};
 const first=await localBatch(locked);const history=first.seeds.map(draft=>({...draft,status:'ready',imageUrl:'approved-local-history',views:['approved-local-history']}));
 const frozen=structuredClone(history);const second=await localBatch({...locked,history});assert.deepEqual(history,frozen,'Planning cannot rewrite old approved drafts');
 const key=draft=>JSON.stringify([draft.designHypothesis.bodyPlan?.executionKey,modules.surfaceLayerExecutionKey(draft.designHypothesis.layers)]);
 assert.notDeepEqual(second.seeds.map(key).sort(),first.seeds.map(key).sort(),'Same body plans with new nonce/color/title do not satisfy execution history avoidance');
});

test('pure saved lace-led Draft task cards remain frozen instead of being rewritten by the new planning policy',()=>{
 const js=ts.transpileModule(functions.get('draftStyleDirective'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
 const savedDirective=compileFunction(js+'\nreturn draftStyleDirective;')();
 const old={id:'saved-approved',styleDirective:'Approved historical complete A/B lace plan; preserve its exact current picture.',designHypothesis:{designPriority:'lace-led',lace:{role:'primary'},bodyPlan:{primaryRegions:[]}},laceTreatment:'front-back'};
 const before=JSON.stringify(old);assert.equal(savedDirective(old),old.styleDirective);assert.equal(JSON.stringify(old),before);
 const retry=functions.get('retryDraftMaster'),unlocked=functions.get('retryDraftMasterUnlocked');
 assert.ok(unlocked.includes('draftStyleDirective(draft)'));
 assert.ok(retry.includes('retryDraftMasterUnlocked(current, owned)'));
 assert.match(retry,/hasRevisedMaster\(current\)/);assert.match(retry,/fiveViewRuns\.current\.has/);
 assert.doesNotMatch(retry+'\n'+unlocked,/buildCoherentDesignCandidates|createAutomaticMixPicker|compileBodySurface/);
});

test('pure restricted materials or an explicit local scope are labelled locally without borrowing new body surfaces',async()=>{
 const restricted=await localBatch({materials:['mesh'],closure:'none',manual:true,lace:'original',count:3,allowBlocked:true});
 if(restricted.blocked)assert.ok(restricted.messages.some(message=>/相容材料|适配实体|局部|载体/.test(message)));
 for(const draft of restricted.seeds){const h=draft.designHypothesis;assert.equal(h.completion.status,'local-decoration-concept');assert.equal(draft.laceTreatment,'original');assert.equal(h.layers.some(layer=>layer.medium==='physical-lace'),false);assert.ok(bodyLayers(h).every(layer=>layer.conditional));assertDraft(draft);}
 const local=await localBatch({intent:'只在后跟局部设计，保留鞋带',regions:['heel'],manual:true,lace:'original',count:3});
 for(const draft of local.seeds){const h=draft.designHypothesis;assert.equal(h.completion.status,'local-decoration-concept');assert.deepEqual([...new Set(bodyLayers(h).flatMap(layer=>layer.resourceIds))],['region:heel']);assertDraft(draft);}
});

test('pure N034 keeps the thin independent entity while its executable text cannot still claim first reading',()=>{
 const source=programData.sourceMapping.find(item=>item.sourceId==='N034');const unchanged=JSON.stringify(source);
 const candidates=plan({seed:7,count:4,requestedLaceTreatment:'double-existing',closureSystem:'ordinary',referencePrograms:programData.programs.filter(program=>program.id==='same-color-cross-media-link'),sourceVariants:[source]});
 const code=ts.transpileModule(names.map(name=>functions.get(name)).join('\n'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
 const context={...modules,...catalogs,randomIndex:()=>0,creativeNonce:()=> 'pure-local-identity'};
 const draftSeed=compileFunction(code+'\nreturn draftSeed;',Object.keys(context))(...Object.values(context));
 for(const candidate of candidates){const h=candidate.hypothesis;assert.equal(h.referenceVariant.sourceId,'N034');assertBodyPrimary(h);
  const entity=h.layers.find(layer=>layer.medium==='physical-lace');assert.ok(entity);assert.equal(entity.role,'support');assert.doesNotMatch(entity.instruction,/形成主阅读|成为主角|承担第一阅读/);assert.match(entity.instruction,/细|曲率/);
  const draft=draftSeed(0,1,new Set(),new Set(),[],['leather','foam'],surfaces,catalogs.materialSystems,[],undefined,candidate.style,candidate.supportingStyles,candidate.color,'black',candidate.reference,candidate.composition,candidate.opportunity,undefined,candidate.surfaceCraft,candidate.visualForm,'Synthetic geometry','','anchored','structure-led','original',candidate.laceTreatment,'end_wrap_only',h);
  assertDraft(draft);assertExecutedLayer(draft.styleDirective,entity);
 }
 assert.equal(JSON.stringify(source),unchanged,'Original source evidence must remain intact while new execution roles change');
});

test('pure body-first cannot unlock an unsupported reference core by relabelling it a subordinate layer',()=>{
 for(const id of ['handmade-carrier-story','soft-hard-transparency','paired-role-exchange']){
  const source=programData.programs.find(program=>program.id===id);const before=JSON.stringify(source);
  const candidates=plan({seed:71,count:4,referencePrograms:[source],requestedLaceTreatment:'automatic'});
  for(const candidate of candidates){assert.notEqual(candidate.hypothesis.referenceProgram?.id,id,'Unsupported source core cannot become a field-only substitute by changing its role');assert.ok(!candidate.hypothesis.layers.some(layer=>layer.id==='program:soft-volume-transparency'||layer.id==='program:physical-carrier-cluster'));}
  assert.equal(JSON.stringify(source),before);
 }
});

test('pure a saved lace-led sentence is retained as input evidence but cannot contradict the new body-first execution',async()=>{
 const intent='粗绳鞋带作为主角，表面做旧作为背景，只用蓝色，保留原Logo';
 const run=await localBatch({intent,manual:true,priority:'lace-led',lace:'forefoot-wrap',count:3});
 for(const draft of run.seeds){const h=draft.designHypothesis;assertBodyPrimary(h);assert.equal(h.inputIntent,intent);assert.notEqual(h.intent,intent);
  assert.doesNotMatch(draft.styleDirective,/粗绳鞋带作为主角|表面做旧作为背景/);
  assert.match(draft.styleDirective,/蓝色/);assert.equal(draft.logoTreatment,'original');assert.equal(draft.laceTreatment,'forefoot-wrap');assertDraft(draft);
 }
});
