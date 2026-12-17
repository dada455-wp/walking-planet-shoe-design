import test from 'node:test';
import {createHash} from 'node:crypto';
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
const plannedPrefix=prefix.slice(0,prefix.indexOf('    const seeds ='))+'\n return {seeds:[],coherentCandidates,genomeCandidates,selectedGenomes};\n}';
const compiledPlan=ts.transpileModule(names.map(name=>functions.get(name)).join("\n")+"\n"+plannedPrefix,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
const compiled=ts.transpileModule(names.map(name=>functions.get(name)).join('\n')+'\n'+prefix,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
const fixture=JSON.parse(readFileSync(new URL('./fixtures/live-asset-integration-v428.json',import.meta.url)));
const list=value=>Array.isArray(value)?value:JSON.parse(value||'[]');
const library=fixture.completeRows.map(row=>({...row,status:['rule-v347-no-added-straps','rule-v357-surface-family-continuity'].includes(row.id)?'archived':row.status,sourceType:row.source_type,sourceUrl:row.source_url,updatedAt:row.updated_at,createdAt:row.created_at,emotion:list(row.emotion),palette:list(row.palette),techniques:list(row.techniques),cultureElements:list(row.culture_elements),materialFit:list(row.material_fit),creativeRisk:row.creative_risk,trendScore:row.trend_score,designDna:parseDesignDna(row.design_dna)}));
const surfaces=['toe','forefoot','midfoot','quarter','heel','sidewall'];
async function localBatch({seed=71,count=5,intent='',materials=['leather','foam'],regions=surfaces,priority='relationship-led',lace='automatic',closure='unknown',history=[],manual=false,programs=programData.programs,variants=programData.sourceMapping,allowBlocked=false,planOnly=false}={}){
 let state=seed;const randomIndex=n=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return Math.floor(state/4294967296*n);};const messages=[];
 const originals=modules.originalViews.map(view=>({viewId:view.id,file:new File(['synthetic stable target '+view.id],view.id+'.png',{type:'image/png'})}));
 const context={...modules,...catalogs,randomIndex,creativeNonce:()=>String(randomIndex(1e8)),targetShoeStructureEvidence:()=> 'Synthetic anatomy, no image evidence',uploads:originals,selectedMaterials:materials,selectedDesignSurfaces:regions,automaticDesignMix:true,logoTreatment:'original',laceTreatment:lace,innerTreatment:'end_wrap_only',designPriority:priority,closureSystem:closure,structureProfile:{familyIds:[],evidence:'unknown'},spatialGoal:'open',serviceReady:true,batch:0,drafts:history,draftsRef:{current:history},designNameHistoryRef:{current:undefined},nameReservationsRef:{current:new Set()},nameHistoryAccountRef:{current:'fixture-account'},recordDesignNames:()=>{},setBatch:()=>{},loadLibrary:async()=>library,setMessage:value=>messages.push(value),setWorkflowState:()=>{},analyzeTargetShoeStructure:async()=>undefined,analyzeShoeBaseColor:async()=>({tone:'white',evidence:'Controlled white base; not a target material fact'}),materialCatalog:catalogs.materialSystems,referenceRelationshipsV420:{relationships:refs},referenceProgramsData:{...programData,programs,sourceMapping:variants},fetch:()=>{throw Error('All transport is forbidden in this pure test');}};
 const run=compileFunction((planOnly?compiledPlan:compiled)+'\nreturn generateBatch;',Object.keys(context))(...Object.values(context));
 const result=await run(count,originals,materials,regions,intent,'batch',...(manual?['original',lace,'end_wrap_only',priority,closure]:[]));
 if(!result && allowBlocked)return {seeds:[],messages,blocked:true};
 assert.ok(result, messages.join(';'));if(!planOnly)assert.equal(result.seeds.length,count,messages.join(';'));return {...result,messages};
}

const cases=[
 {id:'default-71',seed:71,count:5},
 {id:'default-19',seed:19,count:5},
 {id:'upper-heel',seed:19,regions:['forefoot','midfoot','quarter','heel'],count:3},
 {id:'sidewall-only',seed:83,regions:['sidewall'],materials:['foam'],count:3},
 {id:'mixed-material',seed:7,regions:['forefoot','midfoot','quarter'],materials:['leather','mesh'],count:3},
 {id:'rich-blue-loops',seed:71,intent:'全部获准区域全部改色，丰富但有主次，只用蓝色，保留原Quicklace，小环外层带辅助',manual:true,lace:'external-loops',closure:'quicklace',count:3},
 {id:'comic-original',seed:71,intent:'漫画线描，保留原底色',materials:['leather'],regions:['toe','forefoot','midfoot','quarter','heel'],count:3},
 {id:'comic-new-ground',seed:71,intent:'漫画线描，全部获准皮革区域整体改色，只用蓝色',materials:['leather'],regions:['toe','forefoot','midfoot','quarter','heel'],count:3},
 {id:'pixel-main',seed:71,intent:'像素风格，完整像素主形，只用蓝色和白色',count:3},
 {id:'pixel-detail',seed:71,intent:'色场是主角，像素作为近看细节',count:3},
 {id:'heel-only',seed:7,intent:'只在后跟局部设计，保留原鞋带',manual:true,lace:'original',count:3},
 {id:'lace-only',seed:71,regions:[],intent:'只换鞋带颜色，只用蓝色',closure:'ordinary',count:3},
];
const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
function unchangedDraft(draft){const copy={...draft};delete copy.styleDirective;delete copy.clientBuild;return copy;}
function summarize(run){return {candidateHash:digest(run.coherentCandidates),genomeHash:digest(run.genomeCandidates),selectedHash:digest(run.selectedGenomes),draftHashes:run.seeds.map(d=>digest(unchangedDraft(d))),cards:run.seeds.map(d=>d.styleDirective),lengths:run.seeds.map(d=>d.styleDirective.length)};}

const baseline=JSON.parse(readFileSync(new URL('./fixtures/prompt-concision-v433-baseline.json',import.meta.url)));
const completed=[];
for(const c of cases)test(`pure prompt cleanup preserves selected design and all execution semantics: ${c.id}`,async()=>{
 const before=baseline.cases.find(item=>item.id===c.id);assert.ok(before);
 const run=await localBatch(c);const after=summarize(run);
 assert.equal(after.candidateHash,before.candidateHash,'Full typed candidate graph changed during prompt cleanup');
 assert.equal(after.genomeHash,before.genomeHash,'Candidate ranking/input state changed');
 assert.equal(after.selectedHash,before.selectedHash,'Final selection changed');
 if(!before.error)assert.deepEqual(after.draftHashes,before.draftHashes,'A saved Draft field other than new prompt/version changed');
 for(const d of run.seeds){
  const h=d.designHypothesis;
  assert.ok(d.styleDirective.length<=5900,'Do not solve length by raising the existing request budget');
  for(const layer of h.layers||[]){
   // V4.33's open serializer never emitted original/closure resource IDs.
   // Preserve their exact role/dependency/instructions; real surface bindings
   // remain subject to the full existing oracle and every typed ID stays hashed.
   assertExecutedLayer(d.styleDirective,!h.referenceProgram&&layer.medium!=='surface'?{...layer,resourceIds:[]}:layer);
  }
  if(h.intentContract)assert.ok(d.styleDirective.includes(h.intentContract.raw),'Preserve the entire effective user request, including unparsed clauses');
  for(const group of h.surfaceParticipation?.groups||[])assert.ok(d.styleDirective.includes(group.label),'Each selected group remains explicit');
  if(!h.referenceProgram)for(const id of new Set((h.layers||[]).filter(l=>l.medium==='surface').flatMap(l=>l.resourceIds)))assert.ok(d.styleDirective.includes(id),'Open route has no per-layer resources; retain its actual carrier list');
  assert.match(d.styleDirective,/无法落实.{0,6}未完成|不适配.{0,6}未完成/);
  assert.match(d.styleDirective,/原Logo.{0,20}原轮廓改色或窄描边/);
  assert.deepEqual(d.laceEntityPlan,h.lace.entityPlan);assert.deepEqual(d.laceAttachment,h.lace.attachment);assert.deepEqual(d.laceDesignNeed,h.lace.need);
  if(h.lace.entityPlan){
   const entity=modules.laceEntityPlanPrompt(h.lace.entityPlan,'master');
   assert.match(entity,/所有可见段/);assert.match(entity,/不是绳体分叉/);assert.match(entity,/每只鞋每一侧新增穿透≤5/);
   for(const item of h.lace.entityPlan.entities)assert.ok(entity.includes(item.laceId));
  }
  if(h.lace.attachment){
   const action=modules.laceTreatmentPrompt(d.laceTreatment,'master',d.laceAttachment);
   for(const anchor of d.laceAttachment.anchors)assert.ok(action.includes(anchor.id));
   assert.match(action,/≤5|最多5|不超过5/);
  }
 }
 completed.push({id:c.id,before:before.lengths,after:after.lengths,baselineBlocked:Boolean(before.error)});
});

test('pure independent safety, randomness and storage modules are byte-identical to V4.33',()=>{
 for(const [file,sha]of Object.entries(baseline.protectedFiles))assert.equal(createHash('sha256').update(readFileSync(new URL('../'+file,import.meta.url))).digest('hex'),sha,file+' changed beyond prompt cleanup scope');
});

test('static planners, random call order, saved retry and view orchestration are unchanged functions',()=>{
 for(const [file,expected]of Object.entries(baseline.unchangedFunctions)){
  const source=readFileSync(new URL('../'+file,import.meta.url),'utf8');
  const tree=ts.createSourceFile(file,source,ts.ScriptTarget.Latest,true,file.endsWith('tsx')?ts.ScriptKind.TSX:ts.ScriptKind.TS);
  const actual={};const walk=node=>{if(ts.isFunctionDeclaration(node)&&expected[node.name?.text])actual[node.name.text]=createHash('sha256').update(node.getText(tree)).digest('hex');ts.forEachChild(node,walk);};walk(tree);
  assert.deepEqual(actual,expected,file+' changed logic beyond serialization');
 }
});

test('static complete lace fields still reach all five sending sites and the unchanged API full-contract branches',()=>{
 assert.equal((page.match(/laceEntityPlan: JSON\.stringify\((?:draft|seed|d)\.laceEntityPlan \|\| null\)/gu)||[]).length,5);
 const api=readFileSync(new URL('../app/api/design/route.ts',import.meta.url),'utf8');
 assert.ok(api.includes("laceTreatmentPrompt(laceTreatment, 'master', laceAttachment)"));
 assert.ok(api.includes("laceEntityPlanPrompt(laceEntityPlan,mode==='master'?'master':mode==='view'?'view':'revision')"));
 assert.ok(api.includes("if(mode==='master' && laceDesignNeed)"));
 assert.ok(api.includes("if (mode === 'view') prompt +="));
 assert.ok(api.includes("if (mode === 'modify' || mode === 'repair' || mode === 'redesign')"));
});

test('pure existing saved task cards remain exact under retry access without re-rendering the plan',()=>{
 const code=ts.transpileModule(functions.get('draftStyleDirective'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
 const read=compileFunction(code+'\nreturn draftStyleDirective;',[])();
 const saved={styleDirective:'V4.33 saved exact text\n鞋身主设计；原孔与蓝色整根A；保留其他范围。',designHypothesis:{layers:[{instruction:'Must never be regenerated'}]}};
 const before=structuredClone(saved);assert.equal(read(saved),before.styleDirective);assert.deepEqual(saved,before);
});

test.after(()=>{console.log('V4.33 prompt-length comparison (local data only): '+JSON.stringify(completed));});
