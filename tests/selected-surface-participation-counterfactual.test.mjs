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
 const context={...modules,...catalogs,laceZones:undefined,originalLogoPlan:undefined,randomIndex,creativeNonce:()=>String(randomIndex(1e8)),targetShoeStructureEvidence:()=> 'Synthetic anatomy, no image evidence',uploads:originals,selectedMaterials:materials,selectedDesignSurfaces:regions,automaticDesignMix:true,logoTreatment:'original',laceTreatment:lace,innerTreatment:'end_wrap_only',designPriority:priority,closureSystem:closure,structureProfile:{familyIds:[],evidence:'unknown'},spatialGoal:'open',serviceReady:true,batch:0,drafts:history,draftsRef:{current:history},designNameHistoryRef:{current:undefined},nameReservationsRef:{current:new Set()},nameHistoryAccountRef:{current:'fixture-account'},recordDesignNames:()=>{},setBatch:()=>{},loadLibrary:async()=>library,setMessage:value=>messages.push(value),setWorkflowState:()=>{},analyzeTargetShoeStructure:async()=>undefined,analyzeShoeBaseColor:async()=>({tone:'white',evidence:'Controlled white base; not a target material fact'}),materialCatalog:catalogs.materialSystems,referenceRelationshipsV420:{relationships:refs},referenceProgramsData:{...programData,programs,sourceMapping:variants},fetch:()=>{throw Error('All transport is forbidden in this pure test');}};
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

// The UI exposes upper as ONE group. Participation does not require every
// forefoot/midfoot/quarter subregion to be painted or every group to be primary.
const uiGroups={upper:['forefoot','midfoot','quarter'],toe:['toe'],heel:['heel'],sidewall:['sidewall']};
const selectedGroups=regions=>Object.entries(uiGroups).filter(([,ids])=>ids.some(id=>regions.includes(id)));
const executed=h=>new Set(bodyLayers(h).flatMap(layer=>layer.resourceIds.map(id=>id.replace(/^region:/,''))));
function assertSelectedGroups(draft,regions){
 const h=draft.designHypothesis,used=executed(h);
 for(const [group,ids]of selectedGroups(regions))assert.ok(ids.some(id=>used.has(id)),`${group} was explicitly selected but has no actual executed surface layer`);
 const participation=h.surfaceParticipation;assert.ok(participation,'Final participation receipt must be saved with the actual plan');assert.equal(participation.valid,true);assert.deepEqual(participation.errors,[]);
 for(const [group,ids]of selectedGroups(regions)){
  const record=participation.groups.find(item=>item.id===group);assert.ok(record,`Missing receipt for ${group}`);assert.equal(record.status,'planned');assert.ok(record.layerIds.length);
  for(const layerId of record.layerIds){const layer=bodyLayers(h).find(item=>item.id===layerId);assert.ok(layer,`Receipt names nonexistent layer ${layerId}`);assert.ok(layer.resourceIds.some(id=>ids.includes(id.replace(/^region:/,''))),`Receipt ${group} cites a layer on another location`);}
  const actual=new Set(record.layerIds.flatMap(id=>bodyLayers(h).find(layer=>layer.id===id).resourceIds).filter(id=>ids.includes(id.replace(/^region:/,''))));assert.deepEqual(new Set(record.resourceIds),actual,'Receipt resources must derive from real layer bindings');
 }
 for(const id of used)assert.ok(regions.includes(id),`Unselected ${id} cannot repair a missing selected group`);
 assertBodyPrimary(h);assertDraft(draft);
 assert.equal(/其他授权面仍为候选/.test(draft.styleDirective),false,'The final card must not downgrade selected groups after compilation');
}
function assertFinalResourceAgreement(h){
 const b=h.bodySurfaceExecution;if(!b)return;
 const final=bodyLayers(h);const primary=new Set(final.filter(l=>l.role==='primary').flatMap(l=>l.resourceIds));
 const support=new Set(final.filter(l=>l.role!=='primary').flatMap(l=>l.resourceIds).filter(id=>!primary.has(id)));
 const used=new Set([...primary,...support]);
 for(const id of b.primaryResourceIds)assert.ok(primary.has(id),`Recorded main ${id} is not an executed main`);
 for(const id of b.supportResourceIds)assert.ok(used.has(id),`Recorded support ${id} has no surface execution`);
 for(const id of b.untouchedResourceIds)assert.ok(!used.has(id),`Recorded untouched ${id} is actually executed`);
 for(const id of primary)assert.ok(b.primaryResourceIds.includes(id),`Actual main ${id} is absent from recorded body main`);
 for(const id of support)assert.ok(b.supportResourceIds.includes(id),`Actual subordinate ${id} is absent from recorded body support`);
}
for(const [name,regions]of [
 ['upper+heel',['forefoot','midfoot','quarter','heel']],
 ['upper+toe',['forefoot','midfoot','quarter','toe']],
 ['upper+sidewall',['forefoot','midfoot','quarter','sidewall']],
 ['all four location groups',surfaces],
])test(`pure actual default ${String(name)} executes every selected UI group, not only one eligible carrier`,async()=>{
 const run=await localBatch({regions});
 for(const d of run.seeds){assertSelectedGroups(d,regions);assertFinalResourceAgreement(d.designHypothesis);}
});
test('pure single location controls remain usable without inventing a second region or uniform coverage',async()=>{
 for(const regions of [uiGroups.upper,uiGroups.toe,uiGroups.heel,uiGroups.sidewall]){
  const run=await localBatch({regions,materials:regions.includes('sidewall')?['foam']:['leather'],count:3});
  for(const d of run.seeds)assertSelectedGroups(d,regions);
 }
});
test('pure an incompatible selected sidewall cannot be silently omitted while another group is designed',async()=>{
 const run=await localBatch({regions:['forefoot','midfoot','quarter','sidewall'],materials:['leather'],count:3,allowBlocked:true});
 assert.equal(run.blocked,true,'A body-only result must not silently drop the selected sidewall');
 const message=run.messages.join(';');assert.match(message,/中底|侧墙|sidewall/);assert.match(message,/泡棉|橡胶|材料|材质/);
});
test('pure composite plans keep image-conditional material evidence without a global local-only downgrade',async()=>{
 const run=await localBatch({regions:uiGroups.upper,materials:['composite']});
 for(const d of run.seeds){assertSelectedGroups(d,uiGroups.upper);assert.equal(d.designHypothesis.bodySurfaceExecution.limitedMaterial,false);assert.ok(bodyLayers(d.designHypothesis).every(l=>l.conditional));assertDraft(d);}
});
test('pure leather plus mesh stays conditional per real surface while both material instructions reach the actual card',async()=>{
 const run=await localBatch({regions:uiGroups.upper,materials:['leather','mesh'],count:3});
 for(const d of run.seeds){assertSelectedGroups(d,uiGroups.upper);assert.match(d.styleDirective,/天然皮革/);assert.match(d.materialDirective,/开放网面／针织允许按设计局部、低覆盖/);
  for(const resource of d.designHypothesis.resources.filter(r=>r.kind==='region'))assert.notEqual(resource.evidence,'user-confirmed');
  assert.ok(bodyLayers(d.designHypothesis).every(l=>l.conditional),'No target-material identification was supplied to this fixture');
 }
});
test('pure a text-narrowed heel-only task stays local despite broader checkbox permissions',async()=>{
 const run=await localBatch({regions:surfaces,intent:'只在后跟局部设计，保留原鞋带',manual:true,lace:'original',count:3});
 for(const d of run.seeds){assert.deepEqual([...executed(d.designHypothesis)],['heel']);assert.equal(d.designHypothesis.completion.status,'local-decoration-concept');assert.equal(d.laceTreatment,'original');assertDraft(d);}
});
test('pure a hidden legacy laces location cannot bypass the current default location gate',async()=>{
 const run=await localBatch({regions:['laces'],intent:'',count:3,allowBlocked:true});
 assert.equal(run.blocked,true,'No visible location and no explicit lace-only intent must not become a fresh lace-only batch');
 assert.match(run.messages.join(';'),/区域|位置|设计面/);
 const explicit=await localBatch({regions:[],intent:'只换鞋带颜色，只用蓝色',closure:'ordinary',count:3});
 for(const d of explicit.seeds){assert.deepEqual(d.designSurfaceIds,['laces']);assert.equal(bodyLayers(d.designHypothesis).length,0);assert.equal(d.laceTreatment,'recolor');}
});
test('pure explicit preservation removes a checked group from participation rather than repainting it',async()=>{
 const run=await localBatch({regions:surfaces,intent:'全部获准区域设计，鞋头不改，保留原鞋带',manual:true,lace:'original',count:3});
 for(const d of run.seeds){assert.ok(!executed(d.designHypothesis).has('toe'),'Explicit preserved toe cannot return through automatic participation support');assertSelectedGroups(d,surfaces.filter(id=>id!=='toe'));assertFinalResourceAgreement(d.designHypothesis);}
});
test('pure a text-preserved sidewall does not demand an unnecessary foam permission',async()=>{
 const regions=['forefoot','midfoot','quarter','sidewall'];
 const run=await localBatch({regions,materials:['leather'],intent:'中底侧墙不改，保留原鞋带',manual:true,lace:'original',count:3});
 for(const d of run.seeds){assert.ok(!executed(d.designHypothesis).has('sidewall'));assertSelectedGroups(d,uiGroups.upper);}
});
