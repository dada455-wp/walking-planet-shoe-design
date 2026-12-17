import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { compileFunction } from 'node:vm';
import ts from 'typescript';
import { workflow, modules, makeOriginals, programs, programData, catalogs, createRouteFixture } from './helpers/design-workflow-fixture.mjs';
import { createAutomaticMixPicker } from '../lib/automatic-design-mix.ts';
import { assertExecutedLayer } from './helpers/assert-executed-layers.mjs';
import { executeViewRequest } from './helpers/view-request-fixture.mjs';

// Actual seven-control screenshot inspected: it contains creative decisions and
// current-shoe factual evidence. These are deliberately not interchangeable.
// Synthetic image bytes + simulated transport test contracts, not visual quality.
const clone=x=>structuredClone(x);
const baseSurfaces=['toe','forefoot','midfoot','quarter','heel','sidewall'];
const random=seed=>n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*n);};
const addition=new Set(['front-back','double-existing','new-eyelets','external-loops','external-hangers','forefoot-wrap']);
const noReference={referencePrograms:[],sourceVariants:[],sources:[],library:[]};
const ui=options=>workflow({uiDefaults:true,lace:'automatic',...options});
function sent(state,n){
  assert.equal(state.calls.length,n,state.messages.join(';'));assert.equal(state.drafts.length,n);
  for(const c of state.calls){assert.equal(c.prepareStatus,200);assert.equal(c.relayStatus,200);assert.equal(c.prompt,c.outboundPrompt);}
}
const innerPolicy=d=>d.innerTreatment==='none'?'none':d.innerDesignMode;
const bodyPrimary=d=>d.designHypothesis.layers.some(l=>l.medium==='surface'&&l.role==='primary'&&l.formKey&&l.craftKey&&l.resourceIds.length);
const execution=d=>({logo:d.logoTreatment,lace:d.laceTreatment,inner:innerPolicy(d),space:d.designHypothesis.structureSpace,role:d.designHypothesis.lace.role,layers:d.designHypothesis.layers,entity:d.laceEntityPlan,palette:d.paletteContract});

test('automatic sampling never creates or upgrades original-shoe anatomy or closure evidence',()=>{
  for(const evidence of ['unknown','inferred','user-confirmed']){
    const profile={familyIds:evidence==='unknown'?[]:['fine_cord_cage'],evidence,observations:['Reference/brand similarity is not target anatomy']};
    const input={authorizedSurfaces:baseSurfaces,closureSystem:'unknown',structureProfile:profile,hasInnerOriginal:true};const before=clone(input);
    const picker=createAutomaticMixPicker({randomIndex:random(71)});
    for(let i=0;i<40;i++){
      const mix=picker.next(input);
      assert.equal('structureProfile' in mix,false);assert.equal('closureSystem' in mix,false);
      assert.equal(mix.origins.spatialGoal,'auto');assert.equal(mix.designPriority==='lace-led',false,'A random priority must not impersonate explicit lace-led authorization');
    }
    assert.deepEqual(input,before);
  }
});

test('soft shares retain repeats and no-add options instead of mandatory per-batch quotas or position templates',()=>{
  const repeated=createAutomaticMixPicker({randomIndex:()=>0,recent:Array.from({length:40},()=>({spatialGoal:'open',logoTreatment:'original',innerTreatment:'none',laceTreatment:'original'}))});
  for(let i=0;i<8;i++){
    assert.equal(repeated.next({authorizedSurfaces:[...baseSurfaces,'logo'],hasInnerOriginal:true}).spatialGoal,'open');
    assert.equal(repeated.pickLace(['original','recolor','external-loops']), 'original');
  }
  const signatures=[];
  for(const seed of [7,31,71,109]){
    const p=createAutomaticMixPicker({randomIndex:random(seed)});
    signatures.push(JSON.stringify(Array.from({length:5},()=>p.next({authorizedSurfaces:[...baseSurfaces,'logo'],hasInnerOriginal:true}))));
  }
  assert.ok(new Set(signatures).size>1,'Separate batches must not rotate through the same fixed five slots');
});

test('sampling respects missing regions, missing inner original and the existing legal lace pool',()=>{
  const picker=createAutomaticMixPicker({randomIndex:random(13)});
  for(let i=0;i<40;i++){
    const mix=picker.next({authorizedSurfaces:['midfoot'],hasInnerOriginal:false});
    assert.equal(mix.logoTreatment,'original');assert.equal(mix.innerTreatment,'none');
    assert.ok(!['connect-motion','add-forefoot-volume'].includes(mix.spatialGoal));
    assert.ok(['original','recolor'].includes(picker.pickLace(['original','recolor'])));
    assert.equal(picker.pickLace(['original','recolor','external-loops'],{closureSystem:'none'}),'original');
  }
});

test('the real no-override UI entry ignores obsolete hidden creative settings for new drafts',async()=>{
  const input={count:5,seed:71,closureSystem:'ordinary',structureProfile:{familyIds:[],evidence:'unknown'},surfaces:[...baseSurfaces,'logo']};
  const a=await ui({...input,logo:'original',lace:'original',inner:'none',designPriority:'body-led',spatialGoal:'preserve-air'});
  const b=await ui({...input,logo:'recolor',lace:'external-loops',inner:'mirror_outer',designPriority:'lace-led',spatialGoal:'add-forefoot-volume'});
  sent(a,5);sent(b,5);
  assert.deepEqual(a.drafts.map(execution),b.drafts.map(execution),'Hidden previous menu/preset choices must not become invisible new-task requirements');
});

test('real default batches of one, three, five and ten execute their saved choices without inventing factual confirmation',async()=>{
  const collected=[];
  for(const count of [1,3,5,10]){
    const s=await ui({count,seed:count*31,closureSystem:'unknown',surfaces:[...baseSurfaces,'logo']});sent(s,count);
    for(const [i,d]of s.drafts.entries()){
      const h=d.designHypothesis,mix=h.automaticMix;assert.ok(mix,'The actual default path must compile per-draft choices');
      assert.equal(h.structureSpace.profile.evidence,'unknown');assert.deepEqual(h.structureSpace.profile.familyIds,[]);
      assert.equal(d.laceEntityPlan.originalSystem,'unknown');
      assert.equal(d.logoTreatment,mix.logoTreatment);assert.equal(d.innerTreatment,mix.innerTreatment);
      assert.equal(h.structureSpace.goal,mix.spatialGoal);
      assert.equal(s.calls[i].fields.logoTreatment,d.logoTreatment);assert.equal(s.calls[i].fields.laceTreatment,d.laceTreatment);
      assert.deepEqual(JSON.parse(s.calls[i].fields.laceEntityPlan),d.laceEntityPlan);
      assert.notEqual(d.laceDesignNeed.evidence,'designer-request','Empty intent must not be labelled an explicit user design request');
      for(const layer of h.layers.filter(l=>l.medium==='surface'))assertExecutedLayer(s.calls[i].prompt,layer);
      collected.push(d);
    }
  }
  assert.ok(new Set(collected.map(d=>d.designHypothesis.automaticMix.spatialGoal)).size>1);
  assert.ok(new Set(collected.map(innerPolicy)).size>1);
  assert.ok(collected.some(d=>d.laceTreatment==='original'&&bodyPrimary(d)),'Not adding still needs a complete body design');
});

test('known laceless and protected closure facts filter actual automatic outcomes without disappearing into sampled preferences',async()=>{
  for(const closureSystem of ['none','quicklace','dial']){
    const s=await ui({count:5,seed:37,closureSystem,...noReference});sent(s,5);
    for(const d of s.drafts){
      assert.equal(d.laceEntityPlan.originalSystem,closureSystem);
      if(closureSystem==='none'){assert.equal(d.laceTreatment,'original');assert.equal(d.laceAttachment,undefined);assert.ok(bodyPrimary(d));}
      else assert.ok(['original','external-loops','external-hangers','new-eyelets'].includes(d.laceTreatment));
    }
  }
});

test('latest factual closure statements beat a hidden stale declaration; factual absence is not a forbidden-action clause',async()=>{
  for(const [old,intent,expected]of [
    ['quicklace','原鞋是普通可拆鞋带。','ordinary'],
    ['ordinary','原鞋使用Quicklace快速系带。','quicklace'],
    ['ordinary','原鞋使用旋钮钢索闭合。','dial'],
    ['ordinary','原鞋没有鞋带。','none'],
    ['ordinary','不要新增鞋带。','ordinary'],
    ['unknown','参考萨罗蒙N016的配色，原鞋结构尚未确认。','unknown'],
  ]){
    const s=await ui({count:1,seed:7,closureSystem:old,intent});sent(s,1);
    assert.equal(s.drafts[0].laceEntityPlan.originalSystem,expected,intent);
  }
});

test('explicit keep and inner-transfer wording overrides soft choices while independent inner redesign stays unsupported',async()=>{
  const keep=await ui({count:4,seed:37,surfaces:[...baseSurfaces,'logo'],intent:'Logo保持原样，鞋带保持原样，左内侧不设计。'});sent(keep,4);
  for(const d of keep.drafts){assert.equal(d.logoTreatment,'original');assert.equal(d.laceTreatment,'original');assert.equal(innerPolicy(d),'none');}
  for(const [intent,expected]of [['左内侧只延续鞋头和后跟。','end_wrap_only'],['左内侧适配左外侧同源设计。','mirror_outer']]){
    const s=await ui({count:2,seed:71,intent});sent(s,2);assert.ok(s.drafts.every(d=>innerPolicy(d)===expected));
  }
  const independent=await ui({count:1,seed:7,intent:'左内侧单独改成黑色。'});
  assert.equal(independent.calls.length,0);assert.ok(independent.messages.some(m=>/不支持|独立内侧/.test(m)));
});

test('logo authorization remains a separate region gate and logo-only automatic tasks never compile an empty plan',async()=>{
  const locked=await ui({count:5,seed:71,surfaces:baseSurfaces});sent(locked,5);
  assert.ok(locked.drafts.every(d=>d.logoTreatment==='original'));
  const only=await ui({count:3,seed:37,surfaces:['logo'],closureSystem:'none'});sent(only,3);
  for(const d of only.drafts){assert.equal(d.logoTreatment,'recolor');assert.equal(d.laceTreatment,'original');assert.deepEqual(d.designSurfaceIds,['logo']);}
});

test('real default batches vary actual controls and body executions across seeds without making every shoe an added-lace design',async()=>{
  const batches=[],all=[];
  for(const seed of [7,31,71,109]){
    const s=await ui({count:5,seed,closureSystem:'ordinary',surfaces:[...baseSurfaces,'logo']});sent(s,5);all.push(...s.drafts);
    batches.push(s.drafts.map(d=>({mix:d.automaticMix,body:d.designHypothesis.bodyPlan.executionKey,lace:d.laceTreatment})));
    assert.ok(new Set(s.drafts.map(d=>d.designHypothesis.bodyPlan.executionKey)).size>1,'Changed control labels alone do not prove varied body composition');
  }
  assert.ok(new Set(batches.map(x=>JSON.stringify(x))).size>1);
  assert.ok(all.some(d=>!addition.has(d.laceTreatment)));
  assert.ok(new Set(all.map(d=>d.logoTreatment)).size>1);
  assert.ok(new Set(all.map(innerPolicy)).size>1);
});

test('automatic no-add alternatives do not cut the primary out of a genuine physical reference program',async()=>{
  for(const id of ['N013','N016']){
    const src=programData.sourceMapping.find(s=>s.sourceId===id);
    const s=await ui({count:4,seed:37,closureSystem:id==='N013'?'ordinary':'quicklace',referencePrograms:programs.filter(p=>src.programIds.includes(p.id)),sourceVariants:[src],programOnly:true});sent(s,4);
    for(const d of s.drafts){
      assert.ok(d.designHypothesis.layers.some(l=>l.role==='primary'));
      if(d.laceTreatment==='original'){assert.ok(bodyPrimary(d));assert.equal(d.designHypothesis.layers.some(l=>l.medium==='physical-lace'),false);}
      if(id==='N013')assert.ok(['original','replace-gauge'].includes(d.laceTreatment));
    }
    assert.ok(s.drafts.some(d=>d.laceTreatment!=='original'),'Legitimate source-based lacing must not vanish behind the no-add preference');
  }
});

test('one exact-image duplicate redraw reuses its assigned automatic plan instead of drawing new controls',async()=>{
  const s=await ui({count:1,seed:71,generatedImages:['duplicate','different'],initialImageSignatures:['duplicate'],surfaces:[...baseSurfaces,'logo']});
  assert.equal(s.calls.length,2,s.messages.join(';'));assert.equal(s.drafts.length,1);
  for(const key of ['logoTreatment','laceTreatment','laceAttachment','laceEntityPlan','laceDesignNeed','styleDirective','designSurfaceSelection'])assert.equal(s.calls[0].fields[key],s.calls[1].fields[key],key);
  assert.deepEqual(s.drafts[0].automaticMix,s.drafts[0].designHypothesis.automaticMix);
});

const page=readFileSync(new URL('../app/page.tsx',import.meta.url),'utf8');
const ast=ts.createSourceFile('page.tsx',page,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
function nodeFor(predicate){const result=[];const visit=n=>{if(predicate(n))result.push(n);ts.forEachChild(n,visit);};visit(ast);assert.equal(result.length,1);return result[0];}
function actualFunction(name,context){const source=nodeFor(n=>ts.isFunctionDeclaration(n)&&n.name?.text===name).getText(ast);const js=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;return compileFunction(js+'\nreturn '+name+';',Object.keys(context))(...Object.values(context));}
function actualVariable(name,context={}){const source=nodeFor(n=>ts.isVariableDeclaration(n)&&n.name.getText(ast)===name).getText(ast);const js=ts.transpileModule('const '+source+';',{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;return compileFunction(js+'\nreturn '+name+';',Object.keys(context))(...Object.values(context));}
function setters(source,state){const ctx={};for(const name of new Set(source.match(/\bset[A-Z]\w+/g)||[])){if(/^setUpload(?:At|Batch)$/.test(name))continue;ctx[name]=value=>{const key=name.slice(3,4).toLowerCase()+name.slice(4);state[key]=typeof value==='function'?value(state[key]):value;};}return ctx;}

test('the seven screenshot controls are optional closed overrides, and default generation does not require completing them',()=>{
  const declaration=nodeFor(n=>ts.isVariableDeclaration(n)&&n.name.getText(ast).includes('automaticDesignMix')&&n.name.getText(ast).includes('setAutomaticDesignMix'));
  assert.match(declaration.initializer.getText(ast),/^useState(?:<[^>]+>)?\(true\)$/);
  const override=nodeFor(n=>ts.isJsxElement(n)&&n.openingElement.tagName.getText(ast)==='details'&&n.getText(ast).includes('sf4-optional-overrides'));
  assert.equal(override.openingElement.attributes.properties.some(p=>ts.isJsxAttribute(p)&&p.name.getText(ast)==='open'),false);
  const oldControls=['logoTreatment','structureProfile','spatialGoal','designPriority','closureSystem','laceTreatment','innerTreatment'];
  for(const control of oldControls)assert.ok(override.getText(ast).includes(control));
  const start=nodeFor(n=>ts.isFunctionDeclaration(n)&&n.name?.text==='startDesign').getText(ast);
  assert.match(start,/!automaticDesignMix[\s\S]*logoTreatment/,'Only manual override mode may require a particular Logo action');
  assert.doesNotMatch(start,/structureProfile\.[\w.]+\s*===?\s*['"]unknown|closureSystem\s*===?\s*['"]unknown/);
});

test('restored old manual presets do not control a new automatic batch or rewrite the historical draft',async()=>{
  const old=await workflow({count:1,seed:7,lace:'external-loops',closureSystem:'quicklace',designPriority:'body-led',spatialGoal:'add-forefoot-volume'});sent(old,1);
  const oldDraft=clone(old.drafts[0]);
  const saved={version:3,uploads:makeOriginals(),drafts:[oldDraft],selectedMaterials:['leather','foam'],selectedDesignSurfaces:[...baseSurfaces,'logo'],logoTreatment:'echo',laceTreatment:'external-loops',innerTreatment:'mirror_outer',designPriority:'body-led',closureSystem:'quicklace',structureProfile:{familyIds:['fine_cord_cage'],evidence:'user-confirmed'},spatialGoal:'add-forefoot-volume',designIntent:'',batch:1,amount:5,activeId:oldDraft.id};
  const effect=nodeFor(n=>ts.isCallExpression(n)&&n.expression.getText(ast)==='useEffect'&&n.arguments[0]?.getText(ast).includes('readRecoveryWorkspace(account.id)'));
  const code=effect.arguments[0].getText(ast),restored={automaticDesignMix:true};
  const context={...modules,...setters(code,restored),expandDesignSurfaceGroups:actualFunction('expandDesignSurfaceGroups',{...modules,designSurfaceGroups:actualVariable('designSurfaceGroups')}),account:{id:'fixture'},navigator:{storage:{persist:async()=>true}},readRecoveryWorkspace:async()=>saved,readOtherRecoveryWorkspaces:async()=>[],recoveryLoaded:{current:false},recoveryWriteAccount:{current:null},recoveryWritePending:{current:null},recoverySaveTimer:{current:null},draftsRef:{current:[]},URL:{createObjectURL:file=>'fixture:'+file.name}};
  const js=ts.transpileModule('const recover='+code+';',{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
  compileFunction(js+'\nreturn recover();',Object.keys(context))(...Object.values(context));await new Promise(r=>setImmediate(r));
  assert.equal(context.recoveryWriteAccount.current,'fixture');assert.deepEqual(restored.drafts[0],oldDraft);
  const s=await ui({count:5,seed:71,logo:restored.logoTreatment,lace:restored.laceTreatment,inner:restored.innerTreatment,designPriority:restored.designPriority,spatialGoal:restored.spatialGoal,closureSystem:restored.closureSystem,structureProfile:restored.structureProfile,surfaces:saved.selectedDesignSurfaces,initialBatch:restored.batch,initialDrafts:restored.drafts});
  assert.equal(s.calls.length,5,s.messages.join(';'));assert.equal(s.drafts.length,6);
  assert.deepEqual(s.drafts.find(d=>d.id===oldDraft.id),oldDraft);
  const fresh=s.drafts.filter(d=>d.id!==oldDraft.id);
  assert.ok(fresh.some(d=>d.laceTreatment!=='external-loops'));assert.ok(fresh.some(d=>innerPolicy(d)!=='mirror_outer'));
  for(const d of fresh)assert.deepEqual(d.designHypothesis.structureSpace.profile,saved.structureProfile);
});

test('each sampled inner policy reaches the real five-view mapping without rerolling anatomy or the approved design',async()=>{
  const state=await ui({count:10,seed:71,surfaces:[...baseSurfaces,'logo']});sent(state,10);
  const chosen=new Map(state.drafts.map(d=>[innerPolicy(d),d]));
  assert.ok(chosen.size>1);
  for(const [policy,d]of chosen)for(const target of ['left_inner','pair_45']){
    const current=await executeViewRequest({mode:'view',target,inner:policy,fields:{laceTreatment:d.laceTreatment,laceAttachment:JSON.stringify(d.laceAttachment||null),laceEntityPlan:JSON.stringify(d.laceEntityPlan),designSurfaceSelection:JSON.stringify(d.designSurfaceIds),logoTreatment:d.logoTreatment}});
    assert.equal(current.roles[0],target==='left_inner'?'ORIGINAL_LEFT_INNER':'ORIGINAL_PAIR_45');
    if(target==='pair_45')assert.ok(current.roles.includes('DESIGN_LEFT_INNER'),'Pair views need actual approved medial authority');
    assert.doesNotMatch(current.prompt,/SHOE_HYPOTHESIS_V1|LACE_DESIGN_NEED_V1|自动抽样比例/);
    assert.match(current.prompt,/结构|structure|geometry/i);
  }
});

test('automatic choices do not unlock a same-color comparison or shrink rich full-scope instructions',async()=>{
  const s=await ui({count:5,seed:71,closureSystem:'ordinary',intent:'只用蓝色，同配色比较不同方法。全部获准区域改色，丰富表达。'});sent(s,5);
  const bodies=new Set();
  for(const d of s.drafts){
    const h=d.designHypothesis;assert.equal(h.explorationMode,'same-color-mechanisms');
    assert.deepEqual(h.intentContract.globalColors.requiredColors,['blue']);assert.equal(h.intentContract.coverage,'all-eligible');assert.equal(h.intentContract.richness,'rich');
    const covered=new Set(h.layers.filter(l=>l.medium==='surface').flatMap(l=>l.resourceIds));
    for(const region of baseSurfaces)assert.ok(covered.has('region:'+region),region);
    bodies.add(h.bodyPlan.executionKey);
  }
  assert.ok(bodies.size>1);
  assert.equal(new Set(s.drafts.map(d=>JSON.stringify(d.paletteContract))).size,1);
});

async function send(fields,files,transport){
  const route=createRouteFixture(),form=new FormData();
  for(const [k,v]of Object.entries({...fields,transport,imageCount:String(files.length),relayBaseUrl:'https://fixture.invalid/v1',relayApiKey:'fixture'}))form.append(k,String(v));
  for(const file of files)form.append('images',file);
  const response=await route.POST(new Request('https://fixture.invalid/api/design',{method:'POST',body:form}));
  assert.equal(response.status,200,await response.clone().text());return {route,response};
}

test('actual saved-master retry retains sampled decisions and never calls the new candidate mixer',async()=>{
  const initial=await ui({count:1,seed:71,surfaces:[...baseSurfaces,'logo']});sent(initial,1);
  let draft=initial.drafts[0];const before=clone(execution(draft)),mix=clone(draft.automaticMix),calls=[];
  const update=(id,fn)=>{assert.equal(id,draft.id);draft=fn(draft);};
  const ctx={...modules,...initial.actual,automaticDesignMix:true,
    createAutomaticMixPicker:()=>{throw Error('Retry rerolled automatic design');},
    uploads:makeOriginals(),latestRecovery:{current:null},draftsRef:{current:[draft]},selectedMaterials:['leather'],selectedDesignSurfaces:['toe'],logoTreatment:'echo',laceTreatment:'external-hangers',innerTreatment:'none',designIntent:'different current task',designPriority:'lace-led',closureSystem:'none',structureProfile:{familyIds:[],evidence:'unknown'},spatialGoal:'preserve-air',batch:7,amount:1,activeId:draft.id,
    serviceReady:true,updateDraft:update,updateDraftDurably:async(id,fn)=>update(id,fn),setMessage:()=>{},deletedDraftIds:{current:new Set()},creativeNonce:()=> 'fixture-retry',libraryEntries:[],initialDesignSurfaceIds:['toe'],classifyGenerationFailure:()=> 'fixture',
    callDesignApiWithGeometry:async(fields,files)=>{calls.push({fields,files});for(const transport of ['prepare-direct','relay'])await send(fields,files,transport);return 'retried';},
  };
  ctx.upgradeFiveViewDraft=actualFunction('upgradeFiveViewDraft',ctx);
  const snapshot=structuredClone(actualFunction('recoverySnapshot',ctx)([draft]));
  assert.deepEqual(snapshot.drafts[0].automaticMix,mix);
  await actualFunction('retryDraftMaster',ctx)(snapshot.drafts[0]);
  assert.equal(calls.length,1);assert.deepEqual(draft.automaticMix,mix);assert.deepEqual(execution(draft),before);
  for(const key of ['logoTreatment','laceTreatment','laceAttachment','laceEntityPlan','laceDesignNeed','designSurfaceSelection','styleDirective'])assert.equal(calls[0].fields[key],initial.calls[0].fields[key],key);
});

test('successful new originals return to automatic mode while decode failures preserve the current task',async()=>{
  for(const name of ['setUploadAt','setUploadBatch']){
    const state={uploads:makeOriginals().map(x=>({...x,url:'old'})),automaticDesignMix:false,...modules.fineClosureOverlayPreset(),structureProfile:{familyIds:['fine_cord_cage'],evidence:'user-confirmed'},spatialGoal:'add-forefoot-volume'};
    const source=nodeFor(n=>ts.isFunctionDeclaration(n)&&n.name?.text===name).getText(ast);let fail=true;
    const ctx={...modules,...catalogs,...setters(source,state),uploadBusyRef:{current:false},uploadAngles:modules.originalViews.map(x=>x.label),URL:{createObjectURL:file=>'fixture:'+file.name,revokeObjectURL:()=>{}},compressImage:async file=>{if(fail)throw Error('decode failed');return file;}};
    const run=actualFunction(name,ctx),files=makeOriginals().map(x=>x.file),invoke=()=>name==='setUploadAt'?run(0,files[0]):run(files);
    await invoke();assert.equal(state.automaticDesignMix,false);assert.equal(state.closureSystem,'quicklace');assert.equal(state.laceTreatment,'external-loops');
    fail=false;await invoke();assert.equal(state.automaticDesignMix,true);assert.equal(state.closureSystem,'unknown');assert.deepEqual(state.structureProfile,{familyIds:[],evidence:'unknown'});
    const next=await ui({count:2,seed:71,...state,closureSystem:state.closureSystem});sent(next,2);assert.ok(next.drafts.every(d=>d.laceEntityPlan.originalSystem==='unknown'));
  }
});

test('a hidden old lace menu cannot grant an empty-scope automatic task any independent action',async()=>{
  const state=await ui({count:3,seed:71,surfaces:[],lace:'external-loops',intent:''});
  assert.equal(state.calls.length,0,'An old creative menu is ignored by automatic mode, including at the authorization gate');
  const calls=[];
  const context={amount:3,uploadBusyRef:{current:false},ready:true,validOriginalSet:()=>true,uploads:makeOriginals(),serviceReady:true,selectedMaterials:['leather'],selectedDesignSurfaces:[],laceTreatment:'external-loops',automaticDesignMix:true,logoTreatment:'original',runStateRef:{current:'idle'},generationStarted:{current:false},designIntent:'',resolveExplicitLaceOnlyAction:modules.resolveExplicitLaceOnlyAction,laceTreatmentChangesSurface:modules.laceTreatmentChangesSurface,setMessage:()=>{},setSettingsDialog:()=>{},setCenterTab:()=>{},setWorkflowState:()=>{},generateBatch:async(...args)=>calls.push(args)};
  await actualFunction('startDesign',context)(3);assert.equal(calls.length,0);
  const explicit=await workflow({count:1,seed:71,surfaces:[],lace:'external-loops',closureSystem:'quicklace',automaticDesignMix:false});
  sent(explicit,1);assert.equal(explicit.drafts[0].laceTreatment,'external-loops');
  assert.deepEqual(explicit.drafts[0].designSurfaceIds,['laces']);
});


test('current explicit lace-only words authorize a bounded replacement without restoring the old preset',async()=>{
  for(const [intent,expected] of [['只换鞋带','recolor'],['仅改鞋带颜色，只用蓝色','recolor'],['只换鞋带，原孔换粗','replace-gauge']]){
    const s=await ui({count:2,seed:71,surfaces:[],lace:'external-loops',closureSystem:'ordinary',intent});sent(s,2);
    for(const [i,d] of s.drafts.entries()){
      assert.equal(d.laceTreatment,expected);assert.deepEqual(d.designSurfaceIds,['laces']);
      assert.equal(d.designHypothesis.layers.some(l=>l.medium==='surface'),false);
      assert.equal(s.calls[i].fields.laceTreatment,expected);
      assert.deepEqual(JSON.parse(s.calls[i].fields.laceEntityPlan),d.laceEntityPlan);
      assert.equal(d.laceAttachment?.mode==='small-loop-overlay',false);
    }
  }
  for(const intent of ['不要只换鞋带','只保留原鞋带','不要更换鞋带']){
    const s=await ui({count:1,surfaces:[],lace:'external-loops',closureSystem:'ordinary',intent});assert.equal(s.calls.length,0,intent);
  }
  const protectedClosure=await ui({count:1,surfaces:[],closureSystem:'quicklace',intent:'只换鞋带'});
  assert.equal(protectedClosure.calls.length,0,'Text action does not turn the protected quick closure into ordinary removable laces');
});
