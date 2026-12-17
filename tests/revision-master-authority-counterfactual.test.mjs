import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {compileFunction} from 'node:vm';
import ts from 'typescript';
import * as views from '../lib/design-views.ts';
import * as lace from '../lib/lace-design.ts';
import * as laceEntities from '../lib/lace-entity-plan.ts';
import * as laceNeed from '../lib/lace-design-need.ts';
import { originalComponentPrompt } from '../lib/original-component-plan.ts';
import {modules,catalogs,plan,workflow} from './helpers/design-workflow-fixture.mjs';

// Pure state and image-role assembly only. No API route, Request, FormData,
// fetch, SDK, endpoint or HTTP transport is loaded or called. The application
// boundary callback produces synthetic image tokens in memory, not images.
const page=readFileSync(new URL('../app/page.tsx',import.meta.url),'utf8');
const ast=ts.createSourceFile('page.tsx',page,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
const nodes=new Map();const visit=n=>{if(ts.isFunctionDeclaration(n)&&n.name)nodes.set(n.name.text,n.getText(ast));ts.forEachChild(n,visit);};visit(ast);
const names=['masterReferenceFile','waitForDraft','hasRecordedDetailReview','detailGateSnapshotCurrent','draftInnerPolicy','invalidateOriginalDetailReviews','draftStyleDirective','replaceDrafts','updateDraft','updateDraftDurably','recoverySnapshot','upgradeFiveViewDraft','ensureViews','ensureViewsUnlocked','regenerateViews','regenerateViewsUnlocked','revise','reviseUnlocked','restorePreviousMasterRevision','startDraft','retryDraftMaster',...(nodes.has('retryDraftMasterUnlocked')?['retryDraftMasterUnlocked']:[])];
const code=ts.transpileModule(names.map(name=>{assert.ok(nodes.has(name),name);return nodes.get(name);}).join('\n'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
assert.doesNotMatch(code,/\bfetch\s*\(|new Request\b|\.POST\s*\(/);
const authority=existsSync(new URL('../lib/revised-master-authority.ts',import.meta.url))?await import('../lib/revised-master-authority.ts'):{};
const protection=existsSync(new URL('../lib/protected-surface-policy.ts',import.meta.url))?await import('../lib/protected-surface-policy.ts'):{};
const originals=()=>views.originalViews.map(view=>({viewId:view.id,file:new File(['ORIGINAL:'+view.id+':immutable'],view.id+'.png')}));
const draft=(id='A',extra={})=>({id,name:id,batch:1,nonce:'frozen-'+id,dna:'INITIAL_DNA_SENTINEL',styleDirective:'INITIAL_TASK_CARD_SENTINEL',imageUrl:id+'0',views:[id+'0',id+'-old-inner',id+'-old-heels',id+'-old45',id+'-old-top'],status:'ready',viewStatus:Array(5).fill('ready'),viewVersion:views.VIEW_CONTRACT_VERSION,originals:originals(),designSurfaceIds:['toe'],logoTreatment:'original',laceTreatment:'recolor',laceAttachment:{oldAttachment:true},laceEntityPlan:{oldEntity:true},innerDesignMode:'mirror_outer',innerTreatment:'mirror_outer',innerDesignSourceKey:views.innerSourceKey(id+'0','mirror_outer'),boundaryChecks:Array(5).fill('passed'),...extra});
function setup(initial=[draft('A'),draft('B')],response,detailGate=async()=>undefined){
 const state={current:initial};const calls=[],messages=[],saves=[];const runLock={current:new Set()},runState={current:'idle'},paused={current:new Set()},deleted={current:new Set()};let active=initial[0].id;
 const context={...views,...lace,...authority,...protection, draftsRef:state,fiveViewRuns:runLock,d:initial[0],picks:[0],prompt:'',serviceReady:true,
  RESTORE_TONGUE_COLLAR_PROMPT:'restore-protected-test-only',
  setDrafts:next=>{state.current=typeof next==='function'?next(state.current):next;},setActiveId:id=>{active=id;},setDraftPaused:()=>{},
  setWorkflowState:value=>{runState.current=value;},setCenterTab:()=>{},runStateRef:runState,pausedDraftIdsRef:paused,setPrompt:()=>{},setDraftRevisionPrompts:()=>{},setPicks:()=>{},
  setMessage:m=>messages.push(m),latestRecovery:{current:undefined},designNameHistoryRef:{current:undefined},nameReservationsRef:{current:new Set()},nameHistoryAccountRef:{current:'fixture-account'},manualNamePendingRef:{current:new Map()},uploads:[],selectedMaterials:['leather'],selectedDesignSurfaces:['toe'],logoTreatment:'original',laceTreatment:'original',innerTreatment:'mirror_outer',designIntent:'',designPriority:'body-led',closureSystem:'ordinary',structureProfile:{familyIds:[],evidence:'unknown'},spatialGoal:'open',batch:1,amount:5,activeId:initial[0].id,queueRecoveryWrite:async next=>{saves.push(structuredClone(next));},
  exactImageSignature:async image=>image,creativeNonce:()=> 'memory-only',
  upstreamOriginalDetailGate:detailGate,dataUrlToFile:async(image,name)=>new File([image],name),fileToDataUrl:async file=>file.text(),localStorage:{getItem:()=> '{}'},
  deletedDraftIds:deleted,libraryEntries:[],runtimeDesignDna:x=>x,classifyGenerationFailure:()=> 'unknown',
  callDesignApiWithGeometry:async(fields,files)=>{const call={fields,bytes:await Promise.all(files.map(file=>file.text()))};calls.push(call);return response?response(call,state):`${fields.mode}:${fields.targetView}:${calls.length}`;},
 };
 const f=compileFunction(code+'\nreturn {ensureViews,regenerateViews,revise,restorePreviousMasterRevision,upgradeFiveViewDraft,startDraft,retryDraftMaster,hasRecordedDetailReview,invalidateOriginalDetailReviews,detailGateSnapshotCurrent};',Object.keys(context))(...Object.values(context));
 return {...f,state,calls,messages,saves,runLock,runState,paused,deleted,latest:id=>state.current.find(d=>d.id===(id||'A')),active:()=>active};
}
function deferred(){let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve};}
async function tickUntil(predicate){for(let n=0;n<40&&!predicate();n++)await new Promise(r=>setTimeout(r,0));assert.ok(predicate(),'State boundary did not become ready');}
function assertNoInitialExecution(call){
 assert.equal(call.fields.styleDirective,'');assert.equal(call.fields.dna,'');
 assert.equal(call.fields.designAuthority,'current-master-image','An edited master must declare its current image authority');
 if(call.fields.designSurfaceSelection){const scope=JSON.parse(call.fields.designSurfaceSelection);assert.ok(!scope.includes('logo'));assert.notDeepEqual(scope,['toe'],'The unchanged initial mask cannot silently erase new visible edits');}
 else assert.equal(call.fields.revisionScopeStatus,'legacy-review-required','Unknown historical scope must remain explicitly unknown');
 assert.ok(!call.fields.laceAttachment||call.fields.laceAttachment==='null');
 assert.ok(!call.fields.laceEntityPlan||call.fields.laceEntityPlan==='null');
 assert.notEqual(call.fields.laceTreatment,'recolor','Old lace metadata must not compete with the edited image');
 assert.doesNotMatch(JSON.stringify(call.fields),/INITIAL_TASK_CARD_SENTINEL|INITIAL_DNA_SENTINEL|oldAttachment|oldEntity/);
}

test('V4.62 actual saved retry preserves component ownership through recovery writes',async()=>{
 const made=await workflow({count:1,intent:'像素蝴蝶',materials:['leather'],surfaces:['midfoot','quarter','logo'],uiDefaults:true});
 assert.equal(made.calls.length,1,made.messages.join(';'));
 const saved=made.drafts[0], frozen=structuredClone(saved.designHypothesis.originalComponentPlan);
 const app=setup([saved]);
 await app.retryDraftMaster(saved);
 assert.equal(app.calls.length,1,app.messages.join(';'));
 assert.deepEqual(JSON.parse(app.calls[0].fields.originalComponentPlan),frozen);
 assert.deepEqual(app.latest(saved.id).designHypothesis.originalComponentPlan,frozen);
 assert.ok(app.saves.length>0);
 assert.deepEqual(app.saves.at(-1).drafts[0].designHypothesis.originalComponentPlan,frozen);
});

test('V4.63 saved double-lace colors and routes survive manual retry and recovery unchanged',async()=>{
 const made=await workflow({count:10,seed:13,generationKind:'batch',closureSystem:'ordinary',materials:['leather'],surfaces:['toe','forefoot','midfoot','quarter','heel','logo'],uiDefaults:true});
 const saved=made.drafts.find(d=>d.laceTreatment==='double-existing');assert.ok(saved,made.messages.join(';'));
 const frozen=structuredClone(saved.laceEntityPlan), app=setup([saved]);
 await app.retryDraftMaster(saved);assert.equal(app.calls.length,1,app.messages.join(';'));
 assert.deepEqual(JSON.parse(app.calls[0].fields.laceEntityPlan),frozen);
 assert.deepEqual(app.saves.at(-1).drafts[0].laceEntityPlan,frozen);
 assert.deepEqual(app.latest(saved.id).laceDesignNeed,saved.laceDesignNeed);
});

test('pure two card edits feed the latest master bytes and never resurrect initial surface or lace instructions in five views',async()=>{
 let edit=0;const app=setup(undefined,async call=>call.fields.mode==='modify'?`A${++edit}`:`from-A2:${call.fields.targetView}`);
 const untouchedB=structuredClone(app.latest('B'));
 await app.revise([0],'后跟增加原创符号，其他不变',app.latest(),'card');
 assert.equal(app.latest().imageUrl,'A1');
 await app.revise([0],'只把新增符号改成蓝色，其他不变',app.latest(),'card');
 const current=app.latest();assert.equal(current.imageUrl,'A2');assert.equal(current.views[0],'A2');
 assert.equal(current.revised,true);assert.equal(current.innerDesignSourceKey,undefined);
 assert.ok(current.views.slice(1).every(v=>v===undefined));assert.deepEqual(current.revisionHistory.map(s=>s.imageUrl),['A0','A1']);
 assert.deepEqual(app.latest('B'),untouchedB);
 assert.equal(app.calls[0].bytes[0],'A0');assert.equal(app.calls[1].bytes[0],'A1');
 await app.ensureViews(current);
 const derived=app.calls.filter(c=>c.fields.mode==='view');assert.equal(derived.length,4);
 for(const c of derived){assert.equal(c.bytes[2],'A2');assertNoInitialExecution(c);assert.ok(JSON.parse(c.fields.designSurfaceSelection||c.fields.knownRevisionSurfaceSelection||'[]').includes('heel'),'Named heel change must survive the transfer scope');if(c.fields.targetView!=='left_inner')assert.equal(c.bytes[4],'from-A2:left_inner');}
 assert.ok(!app.latest().views.includes('A-old-inner'));assert.deepEqual(app.latest('B'),untouchedB);
});

test('pure a stale card callback still edits and confirms the latest same-ID master',async()=>{
 let n=0;const app=setup(undefined,async call=>call.fields.mode==='modify'?`A${++n}`:`fresh:${call.fields.targetView}`);const stale=app.latest();
 await app.revise([0],'第一次只改后跟',stale,'card');await app.revise([0],'第二次只改鞋头',stale,'card');
 assert.equal(app.calls.filter(c=>c.fields.mode==='modify').length,2);assert.equal(app.calls[1].bytes[0],'A1');assert.equal(app.latest().imageUrl,'A2');
 await app.ensureViews(stale);const derived=app.calls.filter(c=>c.fields.mode==='view');assert.equal(derived.length,4);assert.ok(derived.every(c=>c.bytes[2]==='A2'));
});

test('pure upgrading a stale older-format callback cannot replace a newer master with its initial image',async()=>{
 const app=setup([draft('A',{imageUrl:'A2',views:['A2'],revisionHistory:[{imageUrl:'A1',instruction:'edit',createdAt:'now'}]})]);
 const stale={...app.latest(),imageUrl:'A0',views:['A0'],viewVersion:'target-canvas-v20'};
 const result=await app.upgradeFiveViewDraft(stale);
 assert.equal(app.latest().imageUrl,'A2');assert.equal(result.imageUrl,'A2');
});

test('pure undo uses the current history stack and clears the corresponding inner-source identity atomically',async()=>{
 let n=0;const app=setup(undefined,async()=>`A${++n}`);
 await app.revise([0],'第一处修改',app.latest(),'card');const stale=app.latest();
 await app.revise([0],'第二处修改',app.latest(),'card');
 await app.restorePreviousMasterRevision(stale);
 assert.equal(app.latest().imageUrl,'A1');assert.deepEqual(app.latest().revisionHistory.map(x=>x.imageUrl),['A0']);
 assert.equal(app.latest().innerDesignSourceKey,undefined);assert.ok(app.latest().views.slice(1).every(v=>v===undefined));
 await app.restorePreviousMasterRevision(app.latest());assert.equal(app.latest().imageUrl,'A0');
});

test('pure undo cannot change a master while a dependent generation owns the same card',async()=>{
 const gate=deferred();const app=setup([draft('A',{views:['A0'],viewStatus:['ready','waiting','waiting','waiting','waiting'],revisionHistory:[{imageUrl:'A-prior',instruction:'prior',createdAt:'now'}]})],async()=>gate.promise);
 const pending=app.ensureViews(app.latest());await tickUntil(()=>app.calls.length===1);
 await app.restorePreviousMasterRevision(app.latest());assert.equal(app.latest().imageUrl,'A0');
 gate.resolve('new-inner');await pending;
});

test('pure duplicate edit and confirmation clicks share one card lock while another card stays independently editable',async()=>{
 const gate=deferred();const app=setup(undefined,async call=>call.bytes[0]==='A0'?gate.promise:'B1');
 const pending=app.revise([0],'A局部修改',app.latest(),'card');await tickUntil(()=>app.calls.length===1);
 await app.revise([0],'A重复修改',app.latest(),'card');await app.ensureViews(app.latest());
 assert.equal(app.calls.length,1);await app.revise([0],'B局部修改',app.latest('B'),'card');assert.equal(app.latest('B').imageUrl,'B1');
 gate.resolve('A1');await pending;assert.equal(app.latest().imageUrl,'A1');assert.equal(app.latest('B').imageUrl,'B1');
});

test('pure a late edit result cannot overwrite a newer current master',async()=>{
 const gate=deferred();const app=setup(undefined,async()=>gate.promise);
 const pending=app.revise([0],'局部修改',app.latest(),'card');await tickUntil(()=>app.calls.length===1);
 app.state.current=app.state.current.map(d=>d.id==='A'?{...d,imageUrl:'NEWER',views:['NEWER'],viewStatus:Array(5).fill('ready')}:d);
 gate.resolve('STALE_RESULT');await pending;
 assert.equal(app.latest().imageUrl,'NEWER');assert.ok(!app.latest().views.includes('STALE_RESULT'));
});

test('pure a persisted legacy revision history protects the current image even without a new revised flag',async()=>{
 const old=draft('A',{imageUrl:'A2',views:['A2'],viewStatus:['ready','waiting','waiting','waiting','waiting'],revised:undefined,revisionHistory:[{imageUrl:'A0',instruction:'first',createdAt:'then'},{imageUrl:'A1',instruction:'second',createdAt:'now'}]});
 const app=setup([structuredClone(old)]);await app.ensureViews(app.latest());
 assert.equal(app.calls.length,4);for(const call of app.calls){assert.equal(call.bytes[2],'A2');assertNoInitialExecution(call);}
 assert.equal(app.latest().imageUrl,'A2');assert.deepEqual(app.latest().revisionHistory,old.revisionHistory);
});

test('pure a dependent failure and retry keep the edited master while the manual detail gate still controls pair views',async()=>{
 let reviewed=false;const app=setup([draft('A',{imageUrl:'A2',views:['A2'],viewStatus:['ready','waiting','waiting','waiting','waiting'],revised:true})],undefined,async()=>reviewed?undefined:'manual review pending');
 await app.ensureViews(app.latest());assert.deepEqual(app.calls.map(c=>c.fields.targetView),['left_inner']);assert.equal(app.latest().imageUrl,'A2');
 reviewed=true;await app.ensureViews(app.latest());assert.equal(app.calls.length,4);assert.ok(app.calls.every(c=>c.bytes[2]==='A2'));assert.equal(app.latest().imageUrl,'A2');
});

test('pure a master retry cannot race an in-progress local edit and resurrect the original generation contract',async()=>{
 const gate=deferred();const app=setup(undefined,async call=>call.fields.mode==='modify'?gate.promise:'INITIAL_REGENERATED');
 const pending=app.revise([0],'只改后跟符号颜色',app.latest(),'card');await tickUntil(()=>app.calls.length===1);
 try {await app.retryDraftMaster(app.latest());assert.equal(app.calls.length,1,'Master retry must share the same per-card operation lock');}
 finally {gate.resolve('A1');await pending;}
 assert.equal(app.latest().imageUrl,'A1');assert.ok(!app.latest().views.includes('INITIAL_REGENERATED'));
});

// Extract only the pure prompt formatter and its literal constants. The API
// module, POST handler, relay configuration and any transport are never loaded.
function localPromptBuilder(){
 const source=readFileSync(new URL('../app/api/design/route.ts',import.meta.url),'utf8');
 const ast=ts.createSourceFile('route.ts',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);let build;const literals=[];
 const visit=n=>{if(ts.isFunctionDeclaration(n)&&n.name?.text==='buildPrompt')build=n.getText(ast);if(ts.isVariableStatement(n)&&n.declarationList.declarations.some(d=>['hardRules','masterExecution','masterBuildLocks','legacyMasterMaterialBoundary','masterSurfaceMap'].includes(d.name.getText(ast))))literals.push(n.getText(ast));ts.forEachChild(n,visit);};visit(ast);
 assert.ok(build);const code=ts.transpileModule(literals.join('\n')+'\n'+build,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
 assert.doesNotMatch(code,/\bfetch\s*\(|new Request\b|\.POST\s*\(/);
 const context={...views,...authority,...protection};return compileFunction(code+'\nreturn buildPrompt;',Object.keys(context))(...Object.values(context));
}

test('pure an unrelated Logo-preservation clause does not turn a heel or lace edit into a Logo-only restoration',()=>{
 const format=localPromptBuilder();
 for(const raw of ['后跟符号改为蓝色，Logo保持原样，其他设计不变','只把鞋带整条换成蓝色，不改Logo']){
  const instruction=views.buildRevisionInstruction(raw);
  const prompt=format('modify','existing design','','','左外侧',instruction,'stable','','left_outer','CURRENT_TARGET then matching original','','mirror_outer');
  assert.ok(prompt.includes(raw),'Raw edit must reach its actual local prompt');
  assert.doesNotMatch(prompt,/LOGO-ONLY ORIGINAL RESTORE|asked to restore only the Logo/,'A protected Logo mention is not a Logo restoration request');
  assert.match(prompt,/CURRENT_TARGET/);assert.match(prompt,/unmentioned|未点名|Outside the named mask/);
 }
});

test('pure saved recovery data and the actual restore mapping retain the revised image authority and pending views',async()=>{
 let n=0;const app=setup(undefined,async()=>`A${++n}`);
 await app.revise([0],'后跟增加一个蓝色符号',app.latest(),'card');await app.revise([0],'鞋头增加一处白色细节',app.latest(),'card');
 const saved=structuredClone(app.saves.at(-1));assert.equal(saved.version,3);assert.equal(saved.drafts[0].imageUrl,'A2');assert.equal(saved.drafts[0].revised,true);
 let initializer;const visit=n=>{if(ts.isVariableDeclaration(n)&&n.name.getText(ast)==='restoredDrafts')initializer=n.initializer.getText(ast);ts.forEachChild(n,visit);};visit(ast);assert.ok(initializer);
 const restore=ts.transpileModule('let interrupted=0; const restored='+initializer+'; return restored;',{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
 assert.doesNotMatch(restore,/fetch|Request|POST/);const restored=compileFunction(restore,['saved'])(saved);
 assert.equal(restored[0].masterRevision,app.latest().masterRevision);assert.deepEqual(restored[0].revisionDesignSurfaceIds,app.latest().revisionDesignSurfaceIds);
 assert.equal(restored[0].styleDirective,'INITIAL_TASK_CARD_SENTINEL','Initial plan remains audit/history data without becoming execution authority');
 const reopened=setup(restored);await reopened.ensureViews(reopened.latest());assert.equal(reopened.calls.length,4);
 for(const c of reopened.calls){assert.equal(c.bytes[2],'A2');assertNoInitialExecution(c);}
 assert.equal(reopened.latest('B').imageUrl,'B0');
});

test('pure an A-to-B-to-A image-value cycle cannot validate a late result from an earlier master revision',async()=>{
 const gate=deferred();const app=setup(undefined,async()=>gate.promise);
 const pending=app.revise([0],'只改后跟',app.latest(),'card');await tickUntil(()=>app.calls.length===1);
 app.state.current=app.state.current.map(d=>d.id==='A'?{...d,imageUrl:'A0',views:['A0'],masterRevision:2,viewStatus:Array(5).fill('ready')}:d);
 gate.resolve('STALE_SAME_URL');await pending;assert.equal(app.latest().imageUrl,'A0');assert.equal(app.latest().masterRevision,2);
 assert.ok(!app.latest().views.includes('STALE_SAME_URL'));
});

test('pure a revised error card cannot be retried from its archived initial generation instructions',async()=>{
 const app=setup([draft('A',{imageUrl:'A2',views:['A2'],status:'error',revised:true,masterRevision:2,revisionHistory:[{imageUrl:'A1',instruction:'edit',createdAt:'now'}]})]);
 await app.retryDraftMaster(app.latest());assert.equal(app.calls.length,0);assert.equal(app.latest().imageUrl,'A2');assert.ok(app.messages.some(m=>/初始|当前|修改/.test(m)));
});

test('pure legacy derived images remain saved but continuing rebuilds them against the current master authority key',async()=>{
 const legacyKey=`${views.VIEW_CONTRACT_VERSION}:A2:mirror_outer`;
 const seed=draft('A',{imageUrl:'A2',views:['A2','old-key-inner','old-key-heels','old-key-45','old-key-top'],revised:true,masterRevision:2,innerDesignSourceKey:legacyKey});
 const app=setup([seed]);assert.equal(app.latest().views[3],'old-key-45','Opening data must not erase downloadable images');
 await app.ensureViews(app.latest());assert.equal(app.calls.length,4,'Old source keys cannot silently approve old derived images');
 assert.notEqual(app.latest().innerDesignSourceKey,legacyKey);assert.ok(app.calls.every(c=>c.bytes[2]==='A2'));
 assert.ok(!app.latest().views.includes('old-key-inner'));assert.equal(app.latest().imageUrl,'A2');
});

test('pure an existing pair edit rejects stale inner authority instead of reusing an earlier medial design',async()=>{
 const app=setup([draft('A',{imageUrl:'A2',views:['A2','stale-inner','pair-heels','pair-45','pair-top'],revised:true,masterRevision:2,innerDesignSourceKey:views.innerSourceKey('A0','mirror_outer',0)})]);
 await app.revise([3],'仅修正45度图的局部边界，其他不变',app.latest(),'card');
 assert.equal(app.calls.length,0);assert.equal(app.latest().views[3],'pair-45');assert.ok(app.messages.some(m=>/内侧/.test(m)));
});

function localFinalPrompt(fields={}){
 const source=readFileSync(new URL('../app/api/design/route.ts',import.meta.url),'utf8');
 const from=source.indexOf('    let prompt = buildPrompt('),to=source.indexOf("    if (transport === 'prepare-direct')",from);
 assert.ok(from>0&&to>from);const pure=source.slice(from,to);
 assert.doesNotMatch(pure,/\bfetch\s*\(|new Request\b|new FormData\b|Response\.|config\.|POST/);
 const labels={toe:'鞋头朝上盖片／包头',forefoot:'前掌实体面',midfoot:'外侧中腰',quarter:'外侧后腰',heel:'独立外后跟面',sidewall:'非接地中底侧面',logo:'非金属Logo',laces:'鞋带与固定孔'};
 const incoming=new Map(Object.entries(fields));
 const context={...views,...lace,...laceEntities,...laceNeed,...authority,...protection,
  originalComponentPrompt,componentPlan:fields.mode==='master'&&fields.originalComponentPlan?JSON.parse(fields.originalComponentPlan):undefined,
  buildPrompt:localPromptBuilder(),incoming,mode:fields.mode||'view',theme:'current-image-only',styleDirective:fields.styleDirective||'',dna:fields.dna||'',materialDirective:fields.materialDirective||'',
  angle:fields.angle||'测试角度',instruction:fields.instruction||'',nonce:'stable',avoid:'',target:fields.targetView||'pair_45',manifest:fields.imageRoles||'immutable role order',geometryCorrection:'',innerDesignMode:fields.innerDesignMode||'mirror_outer',
  designSurfaces:JSON.parse(fields.designSurfaceSelection||'[]'),activeSurfaceIds:JSON.parse(fields.designSurfaceSelection||'[]'),
  DESIGN_SURFACE_LABELS:labels,validDesignSurfaces:new Set(Object.keys(labels)),ORIGINAL_DETAIL_BOARD_ROLE:'TARGET_ORIGINAL_DETAIL_BOARD',originalDetailEvidenceInstruction:'not used in this controlled test',
  logoTreatment:fields.logoTreatment||'original',logoAuthorization:'LOGO: Preserve all existing marks exactly.',laceTreatment:fields.laceTreatment||'original',laceAttachment:undefined,laceEntityPlan:undefined,laceDesignNeed:undefined,dLaceNewMaster:false,
 };
 const code=ts.transpileModule(pure+'\nreturn prompt;',{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
 return compileFunction(code,Object.keys(context))(...Object.values(context));
}

test('pure final server assembly applies the revised cumulative scope before old area and lace metadata',async()=>{
 let n=0;const app=setup(undefined,async call=>call.fields.mode==='modify'?`A${++n}`:`derived:${call.fields.targetView}`);
 await app.revise([0],'后跟增加蓝色符号',app.latest(),'card');await app.ensureViews(app.latest());
 for(const call of app.calls.filter(c=>c.fields.mode==='view')){
  const prompt=localFinalPrompt(call.fields);
  assert.match(prompt,/current-master|当前母版|当前累计/);assert.match(prompt,/独立外后跟/);
  assert.doesNotMatch(prompt,/independent lower heel panel is unselected/);
  assert.match(prompt,/不是初始选区的重放/);assert.doesNotMatch(prompt,/INITIAL_TASK_CARD_SENTINEL|INITIAL_DNA_SENTINEL|oldEntity|oldAttachment/);
  assert.match(prompt,/不随鞋带颜色或主题色联动/);assert.match(prompt,/不包括拉环/);
 }
 const legacy=authority.viewMasterDesignFields({revised:true,revisionScopeStatus:'legacy-review-required',revisionDesignSurfaceIds:['toe','heel']});
 const prompt=localFinalPrompt({...legacy,mode:'view'});
 assert.equal(legacy.designSurfaceSelection,undefined);assert.match(prompt,/记录不完整.*不是完整遮罩/);
 assert.match(prompt,/已知范围线索=\[[^\]]*独立外后跟/,'Recorded partial clues are not dropped and are never a complete edit mask');
 assert.match(prompt,/不得因某处未记录.*强制还原/);assert.match(prompt,/不得把缺失记录当成新增扩区许可/);
});

test('pure edit and view assembly protect tongue marks and pulltabs while plastic remains a conditional preference',()=>{
 for(const [mode,raw]of [['modify','只把鞋带换成蓝色'],['modify','只改独立后跟颜色'],['view','']]){
  const prompt=localFinalPrompt({mode,targetView:mode==='view'?'pair_heels':'left_outer',instruction:mode==='modify'?views.buildRevisionInstruction(raw):'',designAuthority:mode==='view'?'current-master-image':undefined,revisionScopeStatus:'legacy-review-required'});
  assert.match(prompt,/鞋舌 Logo.*原色/);assert.match(prompt,/不随鞋带颜色或主题色联动/);
  assert.match(prompt,/后跟拉环.*独立保护件/);assert.match(prompt,/选择后跟只开放独立后跟实体片，不包括拉环/);
  if(mode==='view'){assert.match(prompt,/不撤销已批准处理/);assert.doesNotMatch(prompt,/默认尽量保留原色/);}
  else {assert.match(prompt,/原图可确认边界且工艺相容的覆件/);assert.match(prompt,/不重置未点名或已批准/);}
 }
 const explicit=localFinalPrompt({mode:'modify',targetView:'left_outer',instruction:views.buildRevisionInstruction('只把TPU塑料覆件整体改色，其他不变')});
 assert.match(explicit,/只把TPU塑料覆件整体改色，其他不变/);assert.match(explicit,/原图可确认边界且工艺相容/);
 assert.match(explicit,/不改变其他相容材料的已授权设计/);
});

test('pure detail approval cannot survive an ABA revision token or a stale medial cache',()=>{
 const app=setup();const reviewed=draft('A',{masterRevision:2,innerDesignSourceKey:views.innerSourceKey('A0','mirror_outer',2),originalDetailReviews:Array.from({length:5},()=>({protocol:views.VIEW_CONTRACT_VERSION,authorityKey:JSON.stringify({revision:2})}))});
 assert.equal(app.hasRecordedDetailReview(reviewed,0),true);assert.equal(app.hasRecordedDetailReview(reviewed,1),true);
 const samePixelsNewRevision={...reviewed,masterRevision:3};assert.equal(app.hasRecordedDetailReview(samePixelsNewRevision,0),false);assert.equal(app.hasRecordedDetailReview(samePixelsNewRevision,1),false);
 const invalidated=app.invalidateOriginalDetailReviews(reviewed,samePixelsNewRevision);assert.ok(invalidated.originalDetailReviews.every(value=>value===undefined));assert.ok(invalidated.boundaryChecks.every(value=>value==='pending'));
 assert.equal(app.detailGateSnapshotCurrent(reviewed,samePixelsNewRevision),false);
 assert.equal(app.hasRecordedDetailReview({...reviewed,innerDesignSourceKey:views.innerSourceKey('A0','mirror_outer',1)},1),false);
 assert.equal(app.hasRecordedDetailReview({...reviewed,originalDetailReviews:[{protocol:views.VIEW_CONTRACT_VERSION,authorityKey:'{}'}]},0),false);
});

test('pure cancel or delete during revision, regeneration or initial retry discards the in-flight result and releases the card lock',async()=>{
 for(const operation of ['revision','regeneration','retry'])for(const stop of ['end','delete']){
  const result=deferred();const app=setup([draft('A')],()=>result.promise);const original=app.latest().imageUrl;
  const pending=operation==='revision'?app.revise([0],'只改后跟符号，其他不变',app.latest(),'card'):operation==='regeneration'?app.regenerateViews([1],app.latest()):app.retryDraftMaster(app.latest());
  await tickUntil(()=>app.calls.length===1);if(stop==='end')app.runState.current='ended';else app.deleted.current.add('A');
  result.resolve('STALE_CANCELLED_RESULT');await pending;
  assert.equal(app.latest().imageUrl,original,operation+' '+stop);assert.ok(!app.latest().views.includes('STALE_CANCELLED_RESULT'));assert.equal(app.runLock.current.has('A'),false);assert.ok(!app.latest().viewStatus.includes('generating'));assert.notEqual(app.latest().status,'generating','Cancelled work must not leave the card permanently busy');
 }
});

test('pure paused card waits before committing, then resumes the same image without resampling',async()=>{
 const result=deferred();const app=setup([draft('A')],()=>result.promise);const pending=app.revise([0],'只改后跟符号，其他不变',app.latest(),'card');
 await tickUntil(()=>app.calls.length===1);app.paused.current.add('A');result.resolve('APPROVED_AFTER_PAUSE');await new Promise(resolve=>setTimeout(resolve,25));
 assert.equal(app.latest().imageUrl,'A0');assert.equal(app.runLock.current.has('A'),true);app.paused.current.delete('A');await pending;
 assert.equal(app.latest().imageUrl,'APPROVED_AFTER_PAUSE');assert.equal(app.calls.length,1);assert.equal(app.runLock.current.has('A'),false);
});


test('pure actual new-master Draft keeps material permissions separate from creative intent',()=>{
 const names=['draftSeed','conciseTaskCard','visualReferenceKey','currentLiveRules','compactLiveRuleText','runtimeDesignDna'];
 const pure=ts.transpileModule(names.map(name=>nodes.get(name)).join('\n'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
 assert.doesNotMatch(pure,/\bfetch\s*\(|new Request\b|\.POST\s*\(/);
 const context={...modules,...catalogs,randomIndex:()=>0,creativeNonce:()=> 'pure-material-review'};
 const serialize=compileFunction(pure+'\nreturn draftSeed;',Object.keys(context))(...Object.values(context));
 const surfaces=['forefoot','midfoot','quarter','heel'];
 for(const [intent,explicit]of [['全部获准区域改色，只用蓝色',false],['TPU塑料覆件整体改色，只用蓝色',true],['不要将TPU塑料覆件整体改色，只用蓝色',false]]){
  const candidates=plan({seed:71,count:2,intent,materials:['leather','film'],surfaces,includeEstablishedMethods:true,designPriority:'body-led'});
  for(const c of candidates){
   const d=serialize(0,1,new Set(),new Set(),[],['leather','film'],surfaces,catalogs.materialSystems,[],undefined,c.style,c.supportingStyles,c.color,'white',c.reference,c.composition,c.opportunity,undefined,c.surfaceCraft,c.visualForm,'synthetic target, not confirmed materials',intent,'anchored','structure-led','original',c.laceTreatment,'end_wrap_only',{...c.hypothesis,surfaceIdentityLock:true});
   assert.ok(d.styleDirective.length<=5900);assert.match(d.materialDirective,/确认相容的实体面可局部或整片设计/);
   assert.match(d.materialDirective,/塑料／TPU／薄膜：已选且确认相容的实体覆件可局部或整片改色/);
   assert.ok(d.styleDirective.includes(intent),'The original request, including a negative TPU instruction, remains in the creative card');
   const final=localFinalPrompt({mode:'master',targetView:'left_outer',styleDirective:d.styleDirective,materialDirective:d.materialDirective,designSurfaceSelection:JSON.stringify(d.designSurfaceIds)});
   assert.match(final,/不随鞋带颜色或主题色联动/);assert.match(final,/不包括拉环/);assert.match(final,/已选且确认相容的实体覆件可局部或整片改色/);
   assert.equal(final.split('MATERIAL_PERMISSIONS_V1：').length-1,1);
  }
 }
});

test('pure an already paused initial retry waits before submitting its design boundary call',async()=>{
 const app=setup([draft('A')],async()=> 'RETRY_AFTER_RESUME');app.paused.current.add('A');
 const pending=app.retryDraftMaster(app.latest());await new Promise(resolve=>setTimeout(resolve,25));
 try{assert.equal(app.calls.length,0,'A paused retry must not begin a generation call before resume');}
 finally{app.paused.current.delete('A');await pending;}
 assert.equal(app.calls.length,1);assert.equal(app.latest().imageUrl,'RETRY_AFTER_RESUME');assert.equal(app.runLock.current.has('A'),false);
});
