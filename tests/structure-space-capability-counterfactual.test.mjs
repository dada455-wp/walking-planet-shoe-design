import {assertExecutedLayer} from './helpers/assert-executed-layers.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { compileFunction } from 'node:vm';
import ts from 'typescript';
import { workflow, modules, catalogs, makeOriginals, createRouteFixture } from './helpers/design-workflow-fixture.mjs';

// N104, N038 and N006 were independently inspected as actual before/after pixels.
// Matrix observations are source facts, never automatic classification of the synthetic target.
const profile=(...familyIds)=>({familyIds,evidence:'user-confirmed'});
const fixed={count:4,seed:81,lace:'automatic',designPriority:'relationship-led',materials:['leather','film','mesh','rubber','foam'],
  surfaces:['toe','forefoot','midfoot','quarter','heel','sidewall']};
const adds=new Set(['external-loops','external-hangers','new-eyelets']);
function sent(state,n=fixed.count){
  assert.equal(state.calls.length,n,state.messages.join(';'));
  assert.equal(state.drafts.length,n);
  for(const [i,d]of state.drafts.entries()){
    const c=state.calls[i],s=d.designHypothesis.structureSpace;
    assert.ok(s,'An explanatory UI label is not a compiled structure-space plan');
    assert.equal(s.selectedAction,d.laceTreatment);
    assert.deepEqual(s.comparisons.map(x=>x.kind).sort(),['add-layer','adjust-existing','keep']);
    assert.ok(s.nonAddAlternative);
    assert.equal(c.fields.laceTreatment,d.laceTreatment);
    assert.equal(c.prepareStatus,200);assert.equal(c.relayStatus,200);
    assert.equal(c.prompt,c.outboundPrompt);
    assert.equal(d.designHypothesis.consistency.valid,true);
  }
}
const bodyPrimary=d=>d.designHypothesis.layers.some(l=>l.medium==='surface'&&l.role==='primary'&&l.formKey&&l.craftKey&&l.resourceIds.length);
const route=c=>JSON.stringify({anchors:c?.anchors?.map(({side,station,position,pairId})=>({side,station,position,pairId})),path:c?.path});
const surfaceExecution=d=>JSON.stringify(d.designHypothesis.layers.filter(l=>l.medium==='surface').map(l=>({role:l.role,form:l.formKey,craft:l.craftKey,resources:l.resourceIds,depends:l.dependsOn})));

test('the same confirmed fine-cord cage can preserve air without a new lace or add volume through an independent layer',async()=>{
  const base={...fixed,structureProfile:profile('fine_cord_cage'),closureSystem:'quicklace'};
  const keep=await workflow({...base,spatialGoal:'preserve-air'});
  const add=await workflow({...base,spatialGoal:'add-forefoot-volume'});
  sent(keep);sent(add);
  assert.ok(keep.drafts.every(d=>d.laceTreatment==='original'&&!d.laceAttachment));
  assert.ok(keep.drafts.every(bodyPrimary),'N104-like no-add is a complete body design, not an abandoned candidate');
  assert.ok(add.drafts.some(d=>adds.has(d.laceTreatment)),'N016-like layering must remain genuinely reachable');
  for(const d of add.drafts.filter(d=>adds.has(d.laceTreatment))){
    assert.equal(d.laceAttachment.originalClosure,'preserved');
    assert.equal(d.laceAttachment.path.independentEntity,'overlay-B');
    assert.equal(modules.validateLaceAttachmentContract(d.laceAttachment).valid,true);
  }
});

test('the same volume goal uses actual original eyelet alternatives instead of universally adding holes',async()=>{
  const ordinary=await workflow({...fixed,structureProfile:profile('ordinary_eyelet_panel'),closureSystem:'ordinary',spatialGoal:'add-forefoot-volume'});
  sent(ordinary);
  assert.ok(ordinary.drafts.some(d=>['replace-gauge','front-back','double-existing','forefoot-wrap'].includes(d.laceTreatment)));
  assert.ok(ordinary.drafts.every(d=>!adds.has(d.laceTreatment)));
  for(const d of ordinary.drafts)if(d.laceAttachment)assert.ok(Object.values(modules.countLaceNewHoles(d.laceAttachment)||{}).every(x=>x.maximumNewHoles===0));
});

test('inferred or unknown family labels remain conditional and never become confirmed target anatomy',async()=>{
  for(const evidence of ['unknown','inferred']){
    const state=await workflow({...fixed,designPriority:'body-led',closureSystem:'unknown',spatialGoal:'add-forefoot-volume',structureProfile:{familyIds:['fine_cord_cage'],evidence,observations:['名称像Salomon；参考N016，不是目标已确认结构']}});
    sent(state);
    for(const d of state.drafts){
      assert.equal(d.designHypothesis.structureSpace.evidence,evidence);
      assert.equal(d.designHypothesis.structureSpace.profile.evidence,evidence);
      if(d.laceAttachment)assert.ok(d.laceAttachment.anchors.every(a=>a.evidence==='target-check-required'));
      assert.ok(d.designHypothesis.structureSpace.routeConstraints.every(x=>!x.startsWith('已选结构边界')));
    }
    assert.ok(state.drafts.every(bodyPrimary));
    for(const d of state.drafts)assert.ok(d.designHypothesis.structureSpace.targetChecks.length);
  }
});

test('N006-like empty original eyelets retain their no-lace state without inventing a slip-on or an added closure',async()=>{
  const state=await workflow({...fixed,closureSystem:'unknown',structureProfile:profile('eyelets_empty_no_lace_visible'),spatialGoal:'open'});
  sent(state);
  assert.ok(state.drafts.every(d=>d.laceTreatment==='original'&&!d.laceAttachment&&bodyPrimary(d)));
  for(const call of state.calls)assert.doesNotMatch(call.prompt,/LACE_ATTACHMENT_V1 mode=/);
});

test('an original N038-like forefoot strap relocates an explicitly chosen overlay above it rather than counting it as newly added',async()=>{
  const base={...fixed,count:1,closureSystem:'ordinary',lace:'external-loops',spatialGoal:'add-forefoot-volume',designPriority:'body-led'};
  const plain=await workflow({...base,structureProfile:profile('ordinary_with_outer_panel_stations')});
  const strapped=await workflow({...base,structureProfile:profile('existing_forefoot_strap_plus_lacing')});
  sent(plain,1);sent(strapped,1);
  assert.notEqual(route(plain.drafts[0].laceAttachment),route(strapped.drafts[0].laceAttachment));
  assert.ok(strapped.drafts[0].laceAttachment.anchors.every(a=>!['front','mid-front'].includes(a.station)));
  assert.ok(strapped.drafts[0].laceAttachment.holeBudget.holes.every(h=>h.origin!=='original'),'The pre-existing strap is not a newly inventoried hole or generated anchor');
  const uncertain=await workflow({...base,structureProfile:{familyIds:['existing_forefoot_strap_plus_lacing'],evidence:'inferred'}});
  const unknown=await workflow({...base,structureProfile:{familyIds:[],evidence:'unknown'}});
  sent(uncertain,1);sent(unknown,1);
  assert.equal(route(uncertain.drafts[0].laceAttachment),route(unknown.drafts[0].laceAttachment),'An unverified original-strap hint must not have the same hard relocation power as confirmed anatomy');
});

test('holding the explicit overlay action fixed, the spatial goal changes the actual path rather than only a rationale',async()=>{
  const results=[];
  for(const spatialGoal of ['preserve-air','add-forefoot-volume','connect-motion']){
    const state=await workflow({...fixed,count:1,closureSystem:'quicklace',lace:'external-loops',designPriority:'body-led',spatialGoal,structureProfile:profile('fine_cord_cage')});
    sent(state,1);
    const d=state.drafts[0];assert.equal(d.laceTreatment,'external-loops');
    assert.ok(state.calls[0].prompt.includes(d.laceAttachment.path.visualShape));
    results.push(route(d.laceAttachment));
  }
  assert.equal(new Set(results).size,3);
});

test('unsupported original-sole-cavity and whole-shoe-wrap mechanisms expose a gap rather than silently become new-eyelet templates',async()=>{
  for(const family of ['existing_midsole_voids','wrap_geometry']){
    const state=await workflow({...fixed,closureSystem:'ordinary',structureProfile:profile(family),spatialGoal:'connect-motion'});
    sent(state);
    for(const d of state.drafts){
      assert.ok(d.designHypothesis.structureSpace.capabilityGaps.length);
      assert.ok(!adds.has(d.laceTreatment));
      assert.ok(bodyPrimary(d));
    }
  }
});

test('preserving air does not silently shrink explicit full-region recoloring or eliminate rich body expression',async()=>{
  const state=await workflow({...fixed,count:8,seed:17,closureSystem:'quicklace',structureProfile:profile('fine_cord_cage'),spatialGoal:'preserve-air',intent:'全部获准区域改色，丰富表达，只用蓝色'});
  sent(state,8);
  const executions=new Set();
  for(const d of state.drafts){
    const h=d.designHypothesis;
    assert.equal(h.intentContract.coverage,'all-eligible');assert.equal(h.intentContract.richness,'rich');
    assert.deepEqual(h.intentContract.globalColors.requiredColors,['blue']);
    const covered=new Set(h.layers.filter(l=>l.medium==='surface').flatMap(l=>l.resourceIds));
    for(const s of fixed.surfaces)assert.ok(covered.has('region:'+s));
    assert.ok(bodyPrimary(d));executions.add(surfaceExecution(d));
  }
  assert.ok(executions.size>=3);
});

test('removing the actual N016 supported relation changes automatic execution, while a source-label placebo does not',async()=>{
  const {STRUCTURE_SPACE_MATRIX}=await import('../lib/structure-space-plan.ts');
  const options={...fixed,count:4,seed:37,referencePrograms:[],sourceVariants:[],includeEstablishedMethods:true,
    structureProfile:profile('fine_cord_cage'),closureSystem:'quicklace',spatialGoal:'add-forefoot-volume'};
  const baseline=await workflow({...options,structureMatrix:STRUCTURE_SPACE_MATRIX});sent(baseline);
  assert.ok(baseline.drafts.some(d=>adds.has(d.laceTreatment)));
  for(const [i,d]of baseline.drafts.entries())if(adds.has(d.laceTreatment)){assert.deepEqual(d.designHypothesis.structureSpace.selectedSourceIds,['N016']);assert.deepEqual(d.laceAttachment.sourceIds,['N016']);assert.deepEqual(JSON.parse(baseline.calls[i].fields.laceAttachment).sourceIds,['N016']);}
  const removed=structuredClone(STRUCTURE_SPACE_MATRIX);removed.sources=removed.sources.filter(s=>s.sourceId!=='N016');
  const without=await workflow({...options,structureMatrix:removed});sent(without);
  assert.ok(without.drafts.every(d=>d.laceTreatment==='original'));
  const semantic=structuredClone(STRUCTURE_SPACE_MATRIX),n016=semantic.sources.find(s=>s.sourceId==='N016');
  n016.supportedActions=['original'];n016.goalPreferences['add-forefoot-volume']=['original'];
  const changed=await workflow({...options,structureMatrix:semantic});sent(changed);
  assert.ok(changed.drafts.every(d=>d.laceTreatment==='original'),'Keeping the source ID is not enough when its executable relation is replaced');
  const placebo=structuredClone(STRUCTURE_SPACE_MATRIX);placebo.sources.find(s=>s.sourceId==='N016').sourceId='N016-label-only';
  const relabeled=await workflow({...options,structureMatrix:placebo});sent(relabeled);
  assert.deepEqual(relabeled.drafts.map(d=>[d.laceTreatment,route(d.laceAttachment),surfaceExecution(d)]),baseline.drafts.map(d=>[d.laceTreatment,route(d.laceAttachment),surfaceExecution(d)]));
});

const page=readFileSync(new URL('../app/page.tsx',import.meta.url),'utf8');
const ast=ts.createSourceFile('page.tsx',page,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
function findNode(predicate){const result=[];const visit=n=>{if(predicate(n))result.push(n);ts.forEachChild(n,visit);};visit(ast);assert.equal(result.length,1);return result[0];}
function actualFunction(name,context){const source=findNode(n=>ts.isFunctionDeclaration(n)&&n.name?.text===name).getText(ast);const js=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;return compileFunction(js+'\nreturn '+name+';',Object.keys(context))(...Object.values(context));}
function actualVariable(name,context={}){const source=findNode(n=>ts.isVariableDeclaration(n)&&n.name.getText(ast)===name).getText(ast);const js=ts.transpileModule('const '+source+';',{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;return compileFunction(js+'\nreturn '+name+';',Object.keys(context))(...Object.values(context));}
function setterContext(source,state){const ctx={};for(const name of new Set(source.match(/\bset[A-Z]\w+/g)||[])){if(/^setUpload(?:At|Batch)$/.test(name))continue;ctx[name]=value=>{const key=name.slice(3,4).toLowerCase()+name.slice(4);state[key]=typeof value==='function'?value(state[key]):value;};}return ctx;}

test('real recovery saves the new controls without rewriting old Draft decisions, and reload restores their evidence level',async()=>{
  const initial=await workflow({...fixed,count:1,structureProfile:profile('fine_cord_cage'),closureSystem:'quicklace',spatialGoal:'preserve-air'});sent(initial,1);
  const draft=initial.drafts[0],oldDecision=structuredClone(draft.designHypothesis.structureSpace);
  const controls={structureProfile:profile('ordinary_eyelet_panel'),spatialGoal:'add-forefoot-volume'};
  const context={...modules,draftsRef:{current:[draft]},latestRecovery:{current:null},uploads:makeOriginals(),selectedMaterials:['leather'],selectedDesignSurfaces:['midfoot'],logoTreatment:'original',laceTreatment:'automatic',innerTreatment:'end_wrap_only',designIntent:'new current controls',designPriority:'relationship-led',closureSystem:'ordinary',batch:1,amount:4,activeId:draft.id,...controls};
  const saved=structuredClone(actualFunction('recoverySnapshot',context)());
  assert.deepEqual(saved.structureProfile,controls.structureProfile);assert.equal(saved.spatialGoal,controls.spatialGoal);
  assert.deepEqual(saved.drafts[0].designHypothesis.structureSpace,oldDecision,'Current controls cannot rewrite already-saved plans');
  const effect=findNode(n=>ts.isCallExpression(n)&&n.expression.getText(ast)==='useEffect'&&n.arguments[0]?.getText(ast).includes('readRecoveryWorkspace(account.id)'));
  for(const workspace of [saved,{...saved,structureProfile:{familyIds:['invented-by-brand'],evidence:'user-confirmed'},spatialGoal:'invented-goal'}]){
    const restored={};const code=effect.arguments[0].getText(ast);
    const ctx={...modules,...setterContext(code,restored),expandDesignSurfaceGroups:actualFunction('expandDesignSurfaceGroups',{...modules,designSurfaceGroups:actualVariable('designSurfaceGroups')}),account:{id:'fixture'},navigator:{storage:{persist:async()=>true}},readRecoveryWorkspace:async()=>workspace,readOtherRecoveryWorkspaces:async()=>[],recoveryLoaded:{current:false},recoveryWriteAccount:{current:null},recoveryWritePending:{current:null},recoverySaveTimer:{current:null},draftsRef:{current:[]},URL:{createObjectURL:file=>'fixture:'+file.name}};
    const js=ts.transpileModule('const recover='+code+';',{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
    compileFunction(js+'\nreturn recover();',Object.keys(ctx))(...Object.values(ctx));
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(ctx.recoveryLoaded.current,true);
    assert.deepEqual(restored.structureProfile,workspace===saved?controls.structureProfile:{familyIds:[],evidence:'unknown'});
    assert.equal(restored.spatialGoal,workspace===saved?controls.spatialGoal:'open');
    assert.deepEqual(restored.drafts[0].designHypothesis.structureSpace,oldDecision);
  }
});

test('failed original uploads preserve structure evidence and goal; committed replacements clear both before the next actual request',async()=>{
  for(const name of ['setUploadAt','setUploadBatch']){
    const state={uploads:makeOriginals().map(x=>({...x,url:'old'})),structureProfile:profile('fine_cord_cage'),spatialGoal:'add-forefoot-volume',...modules.fineClosureOverlayPreset()};
    let fail=true;
    const source=findNode(n=>ts.isFunctionDeclaration(n)&&n.name?.text===name).getText(ast);
    const context={...modules,...catalogs,...setterContext(source,state),uploadBusyRef:{current:false},uploadAngles:modules.originalViews.map(x=>x.label),URL:{createObjectURL:file=>'fixture:'+file.name,revokeObjectURL:()=>{}},compressImage:async file=>{if(fail)throw Error('decode failure');return file;}};
    const call=actualFunction(name,context),files=makeOriginals().map(x=>x.file),invoke=()=>name==='setUploadAt'?call(0,files[0]):call(files);
    await invoke();assert.deepEqual(state.structureProfile,profile('fine_cord_cage'));assert.equal(state.spatialGoal,'add-forefoot-volume');
    fail=false;await invoke();assert.deepEqual(state.structureProfile,{familyIds:[],evidence:'unknown'});assert.equal(state.spatialGoal,'open');
    const next=await workflow({...fixed,count:1,structureProfile:state.structureProfile,spatialGoal:state.spatialGoal,lace:state.laceTreatment,closureSystem:state.closureSystem,designPriority:state.designPriority});sent(next,1);
    assert.equal(next.drafts[0].designHypothesis.structureSpace.evidence,'unknown');
    assert.equal(next.drafts[0].designHypothesis.structureSpace.goal,'open');
  }
  for(const marker of ['queueRecoveryWrite(latestRecovery.current || workspace)',"window.addEventListener('pagehide', flushRecovery)"]){
    const effect=findNode(n=>ts.isCallExpression(n)&&n.expression.getText(ast)==='useEffect'&&n.arguments[0]?.getText(ast).includes(marker));
    const deps=effect.arguments[1].elements.map(n=>n.getText(ast));assert.ok(deps.includes('structureProfile'));assert.ok(deps.includes('spatialGoal'));
  }
});

test('all eleven confirmed families and six goals survive actual request construction without requiring a simpler ordinary menu choice',async()=>{
  for(const family of modules.STRUCTURE_SPACE_MATRIX.families)for(const spatialGoal of modules.SPATIAL_GOAL_OPTIONS.map(x=>x.value)){
    const state=await workflow({...fixed,count:1,seed:71,structureProfile:profile(family.id),spatialGoal,
      closureSystem:family.id==='fine_cord_cage'?'quicklace':family.id==='eyelets_empty_no_lace_visible'?'unknown':'ordinary'});
    sent(state,1);
    const d=state.drafts[0];
    assert.ok(d.designHypothesis.structureSpace.eligibleActions.includes(d.laceTreatment),`${family.id}/${spatialGoal}`);
    if(d.laceAttachment){assert.equal(modules.validateLaceAttachmentContract(d.laceAttachment).valid,true);const counts=modules.countLaceNewHoles(d.laceAttachment);if(counts)assert.ok(Object.values(counts).every(x=>x.maximumNewHoles<=5));}
  }
});

test('negating Quicklace is not positive evidence that blocks an ordinary original-hole adjustment',async()=>{
  for(const intent of ['原鞋不是Quicklace系统，只是普通鞋带','本鞋没有快速系带，原有普通鞋带']){
    const state=await workflow({...fixed,count:1,lace:'replace-gauge',closureSystem:'unknown',structureProfile:profile('ordinary_eyelet_panel'),spatialGoal:'add-forefoot-volume',intent});
    sent(state,1);assert.equal(state.drafts[0].laceTreatment,'replace-gauge');
    assert.equal(state.drafts[0].designHypothesis.structureSpace.closureSystem,'ordinary');
    assert.equal(state.drafts[0].laceAttachment.mode,'existing-hole-replacement');
  }
  const protectedState=await workflow({...fixed,count:1,lace:'replace-gauge',closureSystem:'unknown',structureProfile:profile('fine_cord_cage'),spatialGoal:'add-forefoot-volume',intent:'原鞋是Quicklace系统'});
  sent(protectedState,1);assert.equal(protectedState.drafts[0].laceTreatment,'original');assert.equal(protectedState.drafts[0].laceAttachment,undefined);assert.equal(protectedState.drafts[0].designHypothesis.structureSpace.declinedRequest.action,'replace-gauge');assert.ok(bodyPrimary(protectedState.drafts[0]));
});

test('an unconfirmed forefoot-strap hint cannot hard-filter the ordinary original-route alternatives',async()=>{
  const options={...fixed,count:4,seed:27,closureSystem:'ordinary',spatialGoal:'add-forefoot-volume',referencePrograms:[],sourceVariants:[],includeEstablishedMethods:true};
  const unknown=await workflow({...options,structureProfile:{familyIds:[],evidence:'unknown'}});sent(unknown);
  for(const evidence of ['unknown','inferred']){
    const hinted=await workflow({...options,structureProfile:{familyIds:['existing_forefoot_strap_plus_lacing'],evidence}});sent(hinted);
    assert.deepEqual(hinted.drafts.map(d=>[d.laceTreatment,route(d.laceAttachment)]),unknown.drafts.map(d=>[d.laceTreatment,route(d.laceAttachment)]));
  }
});

test('spatial goals also change executable surface layers while the lace action is held original',async()=>{
  const options={...fixed,count:4,seed:23,lace:'original',closureSystem:'ordinary',structureProfile:profile('ordinary_eyelet_panel')};
  const base=await workflow({...options,spatialGoal:'open'});sent(base);
  for(const spatialGoal of ['preserve-air','add-forefoot-volume','connect-motion','shift-weight','rhythm-contrast']){
    const state=await workflow({...options,spatialGoal});sent(state);
    assert.ok(state.drafts.every(d=>d.laceTreatment==='original'&&!d.laceAttachment&&bodyPrimary(d)));
    assert.notDeepEqual(state.drafts.map(surfaceExecution),base.drafts.map(surfaceExecution),`${spatialGoal} only changed a label instead of executable forms/crafts/carriers`);
    for(const [i,d]of state.drafts.entries())for(const l of d.designHypothesis.layers.filter(x=>x.medium==='surface'))assertExecutedLayer(state.calls[i].prompt,l,`${spatialGoal}:${l.id}`);
  }
});

test('actual saved-master retry keeps the saved spatial decision and path when current shoe controls have changed',async()=>{
  const initial=await workflow({...fixed,count:1,seed:37,lace:'external-loops',closureSystem:'quicklace',designPriority:'body-led',structureProfile:profile('fine_cord_cage'),spatialGoal:'preserve-air'});sent(initial,1);
  let draft=structuredClone(initial.drafts[0]);
  const expected={space:structuredClone(draft.designHypothesis.structureSpace),body:structuredClone(draft.designHypothesis.bodyPlan),attachment:structuredClone(draft.laceAttachment)};
  const calls=[],messages=[];const update=(id,fn)=>{assert.equal(id,draft.id);draft=fn(draft);};
  const context={...modules,...initial.actual,serviceReady:true,structureProfile:profile('eyelets_empty_no_lace_visible'),spatialGoal:'add-forefoot-volume',laceTreatment:'original',closureSystem:'none',designPriority:'relationship-led',
    updateDraft:update,updateDraftDurably:async(id,fn)=>update(id,fn),setMessage:text=>messages.push(text),deletedDraftIds:{current:new Set()},creativeNonce:()=> 'fixture',libraryEntries:[],initialDesignSurfaceIds:[],classifyGenerationFailure:()=> 'fixture',
    callDesignApiWithGeometry:async(fields,files)=>{
      const prompts=[];for(const transport of ['prepare-direct','relay']){
        const route=createRouteFixture(),body=new FormData();
        for(const [key,value]of Object.entries({...fields,transport,imageCount:String(files.length),relayBaseUrl:'https://fixture.invalid/v1',relayApiKey:'fixture'}))body.append(key,String(value));
        files.forEach(file=>body.append('images',file));
        const response=await route.POST(new Request('https://site.invalid/api/design',{method:'POST',body}));assert.equal(response.status,200);
        prompts.push(transport==='prepare-direct'?(await response.json()).prompt:route.outbound[0].prompt);
      }
      assert.equal(prompts[0],prompts[1]);calls.push({fields,prompt:prompts[0]});return 'fixture-retry';
    }};
  context.upgradeFiveViewDraft=actualFunction('upgradeFiveViewDraft',context);
  await actualFunction('retryDraftMaster',context)(draft);
  assert.equal(calls.length,1,messages.join(';'));assert.equal(draft.status,'ready');
  assert.deepEqual(draft.designHypothesis.structureSpace,expected.space);
  assert.deepEqual(draft.designHypothesis.bodyPlan,expected.body);
  assert.deepEqual(JSON.parse(calls[0].fields.laceAttachment),expected.attachment);
  assert.ok(calls[0].prompt.includes(expected.attachment.path.visualShape));
  assert.equal(calls[0].fields.styleDirective,initial.calls[0].fields.styleDirective);
  assert.ok(calls[0].prompt.replace(/\r\n/g,'\n').includes(modules.structureSpacePrompt(expected.space)));
});
