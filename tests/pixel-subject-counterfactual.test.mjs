import test from 'node:test';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compileFunction} from 'node:vm';
import ts from 'typescript';
import {plan,modules,catalogs,programData,refs} from './helpers/design-workflow-fixture.mjs';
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
async function localBatch({seed=71,count=5,intent='',materials=['leather','foam'],regions=surfaces,priority='relationship-led',lace='automatic',closure='unknown',history=[],manual=false,programs=programData.programs,variants=programData.sourceMapping,allowBlocked=false,planOnly=false,initialBatch=0,logo='original'}={}){
 let state=seed;const randomIndex=n=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return Math.floor(state/4294967296*n);};const messages=[];
 const originals=modules.originalViews.map(view=>({viewId:view.id,file:new File(['synthetic stable target '+view.id],view.id+'.png',{type:'image/png'})}));
 const context={...modules,...catalogs,randomIndex,creativeNonce:()=>String(randomIndex(1e8)),targetShoeStructureEvidence:()=> 'Synthetic anatomy, no image evidence',uploads:originals,selectedMaterials:materials,selectedDesignSurfaces:regions,automaticDesignMix:true,logoTreatment:logo,laceTreatment:lace,innerTreatment:'end_wrap_only',designPriority:priority,closureSystem:closure,structureProfile:{familyIds:[],evidence:'unknown'},spatialGoal:'open',serviceReady:true,batch:initialBatch,drafts:history,draftsRef:{current:history},designNameHistoryRef:{current:undefined},nameReservationsRef:{current:new Set()},nameHistoryAccountRef:{current:'fixture-account'},recordDesignNames:()=>{},setBatch:()=>{},loadLibrary:async()=>library,setMessage:value=>messages.push(value),setWorkflowState:()=>{},analyzeTargetShoeStructure:async()=>undefined,analyzeShoeBaseColor:async()=>({tone:'white',evidence:'Controlled white base; not a target material fact'}),materialCatalog:catalogs.materialSystems,referenceRelationshipsV420:{relationships:refs},referenceProgramsData:{...programData,programs,sourceMapping:variants},fetch:()=>{throw Error('All transport is forbidden in this pure test');}};
 const run=compileFunction((planOnly?compiledPlan:compiled)+'\nreturn generateBatch;',Object.keys(context))(...Object.values(context));
 const result=await run(count,originals,materials,regions,intent,'batch',...(manual?[logo,lace,'end_wrap_only',priority,closure]:[]));
 if(!result && allowBlocked)return {seeds:[],messages,blocked:true};
 assert.ok(result, messages.join(';'));if(!planOnly)assert.equal(result.seeds.length,count,messages.join(';'));return {...result,messages};
}

const cases=[
{id:'default-71',seed:71,count:5},
{id:'default-19',seed:19,count:5},
{id:'horse',seed:71,count:3,intent:'像素马作为完整主图，只用蓝色和白色'},
{id:'sheep',seed:71,count:3,intent:'像素羊作为完整主图，只用蓝色和白色'},
{id:'symbol',seed:71,count:3,intent:'原创像素符号作为完整主图，不用动物，只用蓝色和白色'},
{id:'anime',seed:71,count:3,intent:'原创简单动漫像素图样作为完整主图，只用蓝色和白色'},
{id:'jellyfish',seed:71,count:3,intent:'像素水母作为完整主图，只用蓝色和白色'},
{id:'dinosaur',seed:71,count:3,intent:'原创像素恐龙作为完整主图，只用蓝色和白色'},
{id:'discovery-horse',seed:71,count:3,intent:'色场是主角，像素马仅作近看细节'},
{id:'no-dinosaur',seed:71,count:3,intent:'像素风格，不要恐龙'},
{id:'no-pixel',seed:71,count:3,intent:'不要像素，完整色场设计'},
{id:'comic',seed:71,count:3,intent:'漫画线描，保留原底色',materials:['leather'],regions:['toe','forefoot','midfoot','quarter','heel']},
{id:'automatic-pixel',seed:23,count:8,intent:'像素风格，完整主形'},
];
const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
function unchangedDraft(draft){const copy=JSON.parse(JSON.stringify(draft));delete copy.styleDirective;delete copy.clientBuild;delete copy.designHypothesis.surfaceIdentityLock;return copy;}
const previousBrandBoundary='品牌边界：参考只迁移视觉关系，不复制角色、标签、商标花纹；原Logo仅按已授权原轮廓改色或窄描边，不复制、扩展或另造衍生标志。原鞋细节核对独立于审美判断。';
const stripCurrentProtection=card=>card.replace(modules.newMasterSurfaceIdentityPrompt,previousBrandBoundary);

const baseline=JSON.parse(readFileSync(new URL('./fixtures/pixel-subject-v434-baseline.json',import.meta.url)));
const results=new Map();
function pixelLayers(draft){return draft.designHypothesis.layers.filter(layer=>layer.medium==='surface'&&layer.formKey==='pixel-figure-grammar');}
function normalizeSubjectOnly(draft,before){
 const replacements=[];
 for(const layer of pixelLayers(draft)){
  const old=before.pixelLayers.find(item=>item.id===layer.id);assert.ok(old,'Subject selection cannot add or replace a pixel layer');
  assert.ok(layer.instruction.startsWith(old.instruction),'Original pixel relationship and material/role constraints must remain intact');
  replacements.push([layer.instruction,old.instruction]);
 }
 const value=JSON.parse(JSON.stringify(draft,(key,item)=>{
  if(key==='pixelSubject'||key==='surfaceIdentityLock')return undefined;
  if(typeof item==='string')for(const [after,previous]of replacements)item=item.replaceAll(after,previous);
  return item;
 }));
 delete value.styleDirective;delete value.clientBuild;return value;
}
for(const c of cases)test(`pure pixel subject narrows only subject execution and preserves V4.34 decisions: ${c.id}`,async()=>{
 const before=baseline.cases.find(item=>item.id===c.id);assert.ok(before&&!before.error);
 const run=await localBatch(c);results.set(c.id,run);
 assert.equal(digest(run.coherentCandidates),before.candidateHash,'Subject choice mutated the pre-existing candidates');
 assert.equal(digest(run.genomeCandidates),before.genomeHash,'Subject choice changed candidate scoring/keys');
 assert.equal(digest(run.selectedGenomes),before.selectedHash,'Subject choice changed final selection or shared RNG');
 assert.equal(run.seeds.length,before.drafts.length);
 for(const [index,d]of run.seeds.entries()){
  const expected=before.drafts[index],pixel=pixelLayers(d);
  assert.equal(d.designHypothesis.surfaceIdentityLock,true,'Current new-master material/Logo protection must be explicit');
  assert.equal(d.logoTreatment,'original');assert.ok(d.styleDirective.includes(modules.newMasterSurfaceIdentityPrompt));
  assert.equal(pixel.length,expected.pixelLayers.length,'Do not introduce pixel to an unrelated style or promote a secondary layer');
  if(!pixel.length){
   assert.equal(digest(unchangedDraft(d)),expected.contractHash,'Non-pixel saved design changed');
   assert.equal(createHash('sha256').update(stripCurrentProtection(d.styleDirective)).digest('hex'),expected.cardHash,'Non-pixel execution text changed');
  }else{
   assert.equal(digest(normalizeSubjectOnly(d,expected)),expected.contractHash,'A field unrelated to the chosen pixel subject changed');
   for(const layer of pixel){
    assert.ok(layer.pixelSubject,'Actual pixel layer needs a saved chosen subject');
    assert.ok(layer.pixelSubject.silhouette?.trim(),'A subject name alone is not a concrete contour plan');
    assert.ok(layer.instruction.includes(layer.pixelSubject.motif),'Chosen subject must execute in its bound layer');
    assertExecutedLayer(d.styleDirective,layer);
   }
  }
  assert.ok(d.styleDirective.length<=5900,'Pixel subject cannot force truncation or exceed the existing budget');
  if(d.designHypothesis.intentContract)assert.ok(d.styleDirective.includes(d.designHypothesis.intentContract.raw));
 }
});

test('pure specified horse, sheep, original symbols, anime and specific animals change actual pixel silhouettes',()=>{
 const chosen=[];
 for(const [id,word]of [['horse','马'],['sheep','羊'],['symbol','符号'],['anime','动漫'],['jellyfish','水母'],['dinosaur','恐龙']]){
  const run=results.get(id);assert.ok(run);
  for(const d of run.seeds){
   const layer=pixelLayers(d).find(item=>item.role==='primary');assert.ok(layer,'Explicit pixel primary must remain primary');
   if(id==='symbol')assert.equal(layer.pixelSubject.family,'symbol');else if(id==='anime')assert.equal(layer.pixelSubject.family,'original-mascot');else assert.ok(layer.pixelSubject.motif.includes(word),id+' explicit subject was discarded');
   assert.ok(layer.instruction.includes(layer.pixelSubject.silhouette),id+' only changed metadata, not executable contour');
   if(id==='anime')assert.match(layer.pixelSubject.motif,/原创/);
   chosen.push([id,layer.pixelSubject.silhouette]);
  }
 }
 assert.notEqual(chosen.find(item=>item[0]==='horse')[1],chosen.find(item=>item[0]==='sheep')[1]);
 assert.equal(new Set(chosen.map(item=>item[1])).size>=6,true,'Different requested subjects must not share one renamed silhouette');
});

test('pure discovery pixels stay subordinate and do not replace the body main',()=>{
 for(const d of results.get('discovery-horse').seeds){
  const h=d.designHypothesis;
  assert.ok(h.layers.some(layer=>layer.role==='primary'&&layer.medium==='surface'&&layer.formKey!=='pixel-figure-grammar'));
  assert.ok(pixelLayers(d).every(layer=>layer.role!=='primary'));
  assert.ok(pixelLayers(d).some(layer=>layer.pixelSubject.motif.includes('马')));
 }
});

test('pure automatic pixel subjects are meaningfully varied while explicit exclusions and dinosaur requests stay distinct',()=>{
 const automatic=results.get('automatic-pixel').seeds;
 const shapes=automatic.map(d=>pixelLayers(d).find(layer=>layer.role==='primary').pixelSubject.silhouette);
 assert.ok(new Set(shapes).size>=3,'Eight feasible pixel plans must demonstrate actual distinct silhouettes, not renamed dinosaur labels');
 for(const d of results.get('no-dinosaur').seeds)for(const layer of pixelLayers(d))assert.doesNotMatch(layer.pixelSubject.silhouette,/恐龙|dinosaur/iu);
 for(const d of results.get('dinosaur').seeds)assert.ok(pixelLayers(d).some(layer=>layer.pixelSubject.motif.includes('恐龙')));
});

test('pure subject-only negation does not disable pixel grammar or turn requested detail into a primary',async()=>{
 for(const [intent,role]of [['不要像素恐龙，像素马作为完整主图','primary'],['不要像素恐龙，像素马只作近看细节','discovery']]){
  const run=await localBatch({seed:71,count:3,intent});
  for(const d of run.seeds){const pixel=pixelLayers(d);assert.ok(pixel.length);assert.ok(pixel.some(layer=>layer.pixelSubject.motif.includes('马')));if(role==='primary')assert.ok(pixel.some(layer=>layer.role==='primary'));else assert.ok(pixel.every(layer=>layer.role!=='primary'));}
 }
 const noPixel=await localBatch({seed:71,count:3,intent:'不要像素图案，完整色场设计'});
 for(const d of noPixel.seeds)assert.equal(pixelLayers(d).length,0);
});

test('pure original saved pixel drafts without subject fields are read exactly and never upgraded during retry',()=>{
 const code=ts.transpileModule(functions.get('draftStyleDirective'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
 const read=compileFunction(code+'\nreturn draftStyleDirective;',[])();
 const old={styleDirective:'已批准旧像素任务卡：原主形和颜色',designHypothesis:{layers:[{id:'old',formKey:'pixel-figure-grammar',instruction:'Original pixel contour'}]}};
 const saved=structuredClone(old);assert.equal(read(old),saved.styleDirective);assert.deepEqual(old,saved);
 assert.equal(functions.get('retryDraftMaster').includes('compilePixelSubjects'),false);
});


test('pure existing material and brand protection survive subjects and ignore stale Logo action overrides for body patterns',async()=>{
 for(const [intent,manual,logo]of [['像素马作为主图',true,'recolor'],['原创纹样主场',true,'enlarge'],['原创纹样主场',false,'recolor']]){
  const run=await localBatch({seed:71,count:3,intent,manual,logo,regions:[...surfaces,'logo']});
  for(const d of run.seeds){
   assert.equal(d.logoTreatment,'original','Latest user protection outranks old automatic/manual Logo treatment state');
   assert.ok(d.designHypothesis.layers.filter(layer=>layer.medium==='surface').every(layer=>!layer.resourceIds.includes('region:logo')),'No new subject uses the brand as its drawing surface');
   assert.match(d.styleDirective,/材质|材料/);
   if(pixelLayers(d).length)assert.ok(pixelLayers(d).every(layer=>layer.medium==='surface'),'Pixel tiles must not become added 3D material');
  }
 }
});

test('pure compound and uncatalogued names remain their requested subject instead of a short-alias animal',()=>{
 const run=results.get('automatic-pixel');const base=run.coherentCandidates[run.selectedGenomes[0].index].hypothesis;
 for(const name of ['海马','斑马','独角鲸','羊驼','海獭','纸鹤']){
  const intent=`像素${name}作为主图`;const input={...base,intent,intentContract:modules.parseDesignIntentContract(intent)};const before=structuredClone(input);
  const [output]=modules.compilePixelSubjects([input],{seed:'compound-names',themes:['原创自然题材']});
  const layer=output.layers.find(item=>item.formKey==='pixel-figure-grammar'&&item.role==='primary');
  assert.equal(layer.pixelSubject.motif,name,'Do not silently replace a longer subject with its short alias');
  assert.ok(layer.instruction.includes(name));assert.deepEqual(input,before,'Subject binding must not mutate the selected source plan');
 }
 for(const [intent,family]of [['像素抽象符号','symbol'],['原创简单动漫形象，像素风格','original-mascot']]){
  const [output]=modules.compilePixelSubjects([{...base,intent,intentContract:modules.parseDesignIntentContract(intent)}],{seed:'generic-categories',themes:['简洁原创']});
  const layer=output.layers.find(item=>item.formKey==='pixel-figure-grammar'&&item.role==='primary');
  assert.equal(layer.pixelSubject.family,family);assert.notEqual(layer.pixelSubject.motif,'大象');
 }
});

test('pure each subject uses its own theme and remains deterministic without changing another draft',()=>{
 const run=results.get('automatic-pixel');const base=run.coherentCandidates[run.selectedGenomes[0].index].hypothesis;
 const other=results.get('default-19').coherentCandidates[results.get('default-19').selectedGenomes[0].index].hypothesis;
 assert.equal(other.layers.some(item=>item.formKey==='pixel-figure-grammar'),false);
 for(let index=0;index<8;index++){
  const seed='theme-scope-'+index;
  const a=modules.compilePixelSubjects([base,other],{seed,themes:['自由运动','海洋深海流动']});
  const b=modules.compilePixelSubjects([base,other],{seed,themes:['自由运动','森林温柔田园']});
  assert.deepEqual(a[0],b[0],'Another draft theme must not control this pixel subject');
  assert.equal(a[1],other,'A non-pixel hypothesis must keep object identity');
  assert.deepEqual(modules.compilePixelSubjects([base,other],{seed,themes:['自由运动','海洋深海流动']}),a);
 }
});

test('pure a negative subject tail preserves requested discovery and a ban on pixel effects still excludes the entire grammar',async()=>{
 const run=await localBatch({seed:71,count:3,intent:'像素马做近看细节但不要恐龙，色场作为主角'});
 for(const d of run.seeds){const pixels=pixelLayers(d);assert.ok(pixels.length);assert.ok(pixels.every(item=>item.role!=='primary'));assert.ok(pixels.every(item=>item.pixelSubject.motif==='马'));}
 for(const word of ['效果','化','块','艺术'])assert.equal(modules.isSpecificPixelSubjectExclusion('不要像素'+word),false,'Do not reinterpret a style-level exclusion as an unknown animal');
 const none=await localBatch({seed:71,count:3,intent:'不要像素效果，色场作为主角'});
 for(const d of none.seeds)assert.equal(pixelLayers(d).length,0);
});

test('pure explicit Logo edits are surfaced as conflicts even beside an unrelated preservation clause',async()=>{
 for(const intent of ['保留原材质并把Logo改色，像素马主图','鞋型不改，Logo改色','只改Logo颜色']){
  const run=await localBatch({seed:71,count:3,intent,regions:[...surfaces,'logo'],allowBlocked:true});
  assert.equal(run.blocked,true,'A preservation phrase about another object cannot mask an affirmative Logo edit');
  assert.match(run.messages.join(';'),/Logo|原标|标志/iu);
 }
 for(const intent of ['原Logo保持原样，像素马作为主图','不要给Logo改色，像素马作为主图']){const valid=await localBatch({seed:71,count:3,intent});for(const d of valid.seeds)assert.equal(d.logoTreatment,'original');}
});

test('pure the latest surface lock rejects an empty Logo-only task but keeps explicit ordinary lace-only work',async()=>{
 const logoOnly=await localBatch({seed:71,count:3,regions:['logo'],manual:true,logo:'recolor',allowBlocked:true});
 assert.equal(logoOnly.blocked,true);assert.match(logoOnly.messages.join(';'),/Logo|位置|鞋身/iu);
 const laces=await localBatch({seed:71,count:3,regions:[],intent:'只换鞋带颜色，只用蓝色',closure:'ordinary'});
 for(const d of laces.seeds){assert.equal(d.laceTreatment,'recolor');assert.deepEqual(d.designSurfaceIds,['laces']);assert.equal(d.logoTreatment,'original');assert.equal(pixelLayers(d).length,0);}
 for(const d of results.get('default-71').seeds)for(const layer of pixelLayers(d))assert.equal(layer.pixelSubject.origin,'automatic','An automatically sampled style meaning is not an explicit subject request');
});


test('pure every previously supported program with a pixel execution layer still serializes its full subject and original layers',()=>{
 const unsupported=new Set(['handmade-carrier-story','soft-hard-transparency','paired-role-exchange']);let checked=0;
 const context={...modules,...catalogs,randomIndex:()=>0,creativeNonce:()=> 'pure-pixel-tail',fetch:()=>{throw Error('No transport in pixel tail serialization');}};
 const serialize=compileFunction(compiled+'\nreturn draftSeed;',Object.keys(context))(...Object.values(context));
 for(const program of programData.programs.filter(item=>item.selectable!==false&&!unsupported.has(item.id))){
  const candidates=plan({seed:71,count:8,referencePrograms:[program],requestedLaceTreatment:'automatic'});
  const bound=modules.compilePixelSubjects(candidates.map(c=>c.hypothesis),{seed:'program-tail',themes:candidates.map(c=>c.style.name)});
  for(const [index,c]of candidates.entries()){
   const h={...bound[index],surfaceIdentityLock:true};if(!h.layers.some(l=>l.formKey==='pixel-figure-grammar'))continue;
   const d=serialize(index,1,new Set(),new Set(),[],['leather','foam'],surfaces,catalogs.materialSystems,[],undefined,c.style,c.supportingStyles,c.color,'white',c.reference,c.composition,c.opportunity,undefined,c.surfaceCraft,c.visualForm,'synthetic target, not image evidence','', 'anchored','structure-led','original',c.laceTreatment,'end_wrap_only',h);
   assert.ok(d.styleDirective.length<=5900,program.id+' exceeds the unchanged request budget');
   for(const layer of h.layers.filter(l=>l.medium==='surface'))assertExecutedLayer(d.styleDirective,layer);
   checked++;
  }
 }
 assert.ok(checked>0);console.log('Supported-program local Drafts with actual pixel subjects checked: '+checked);
});

// V4.36: this is an executable conditional layout instruction, not a claim that
// the planner recognized a seam, material or Logo in the synthetic target image.
test('pure pixel placement uses optional visible shoe relationships inside the existing layer without rebuilding a mark or seam',()=>{
 const relation=modules.pixelPlacementRelation;assert.equal(typeof relation,'string');
 assert.match(relation,/本层既定载体/);assert.match(relation,/原图可见/);
 assert.match(relation,/裁片边/);assert.match(relation,/车缝|车线/);assert.match(relation,/覆片转折/);
 assert.match(relation,/材质走向|材质方向/);assert.match(relation,/负形/);assert.match(relation,/Logo外围/);
 assert.match(relation,/不须全用|不必全用/);assert.match(relation,/逐边描线/);
 assert.match(relation,/不清楚.*(?:保留未知|不强行关联)/);assert.match(relation,/不造结构/);assert.match(relation,/不跨未选面/);
 assert.match(relation,/不改缝线纹理/);assert.match(relation,/不.*将Logo当形象组成/);
 for(const run of results.values())for(const d of run.seeds){
  const pixels=pixelLayers(d);if(!pixels.length){assert.equal(d.styleDirective.includes(relation),false);continue;}
  const lead=pixels.find(item=>item.role==='primary')||pixels[0];
  assert.equal(lead.instruction.split(relation).length-1,1,'The placement instruction must bind to the actual lead pixel layer once');
  assert.ok(d.styleDirective.includes(relation),'The relation cannot exist only in metadata');
  assertExecutedLayer(d.styleDirective,lead);
  for(const item of pixels.filter(item=>item!==lead))assert.equal(item.instruction.includes(relation),false,'Do not repeat a long layout block on every echo');
  assert.ok(pixels.every(item=>!item.resourceIds.includes('region:logo')),'Original marks remain unavailable as drawing carriers');
 }
});

test('pure explicit seam and material relationship text keeps a heel-only pixel task in its selected group with original Logo protection',async()=>{
 const intent='像素马作为主图，利用后跟原裁片边和材质方向组织姿态，原Logo和原材质保持不变，保留原鞋带';
 const run=await localBatch({seed:71,count:3,intent,regions:['heel'],materials:['leather']});
 for(const d of run.seeds){
  assert.deepEqual(d.designSurfaceIds,['heel']);assert.equal(d.logoTreatment,'original');
  assert.equal(d.designHypothesis.intentContract.raw,intent);assert.ok(d.styleDirective.includes(intent));
  const pixels=pixelLayers(d);assert.ok(pixels.length);assert.ok(pixels.some(item=>item.role==='primary'));
  for(const item of pixels){assert.deepEqual(item.resourceIds,['region:heel']);assert.equal(item.pixelSubject.motif,'马');assertExecutedLayer(d.styleDirective,item);}
  assert.ok(d.styleDirective.includes(modules.pixelPlacementRelation));
  assert.ok(d.styleDirective.includes(modules.newMasterSurfaceIdentityPrompt));
  assert.ok(d.styleDirective.length<=5900);
 }
});
