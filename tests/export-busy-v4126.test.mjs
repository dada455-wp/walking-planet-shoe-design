import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compileFunction} from 'node:vm';
import ts from 'typescript';
import {pageLeftExportBlockReason} from '../lib/page-left-export.ts';
import {ImageRequestQueue} from '../lib/image-request-queue.ts';
import {laceTreatmentChangesSurface} from '../lib/lace-design.ts';
import {resolveExplicitLaceOnlyAction} from '../lib/automatic-design-mix.ts';
const source=readFileSync(new URL('../app/page.tsx',import.meta.url),'utf8'),ast=ts.createSourceFile('page.tsx',source,99,true,ts.ScriptKind.TSX);
const extract=name=>{let text;const walk=n=>{if(ts.isFunctionDeclaration(n)&&n.name?.text===name)text=n.getText(ast);ts.forEachChild(n,walk);};walk(ast);assert.ok(text,name);return text;};
const actual=(name,ctx)=>compileFunction(ts.transpileModule(extract(name),{compilerOptions:{target:99,module:99}}).outputText+';return '+name+';',Object.keys(ctx))(...Object.values(ctx));
const defaultGate={progress:'',generating:false,viewTasks:0,runState:'idle',importing:false,uploading:false,available:2};
test('button reasons distinguish actual work, pause, empty page and export; completed pages are enabled',()=>{
 assert.equal(pageLeftExportBlockReason(defaultGate),'');
 for(const[patch,message]of [[{progress:'已保存并核对1/2张'},'已保存并核对1/2张'],[{generating:true},'设计任务'],[{runState:'paused'},'暂停'],[{viewTasks:1},'五视图'],[{available:0},'当前页没有'],[{uploading:true},'照片'],[{importing:true},'本机设计']])assert.ok(pageLeftExportBlockReason({...defaultGate,...patch}).includes(message));
 assert.match(source,/disabled=\{Boolean\(pageExportBlock\)\} title=\{pageExportBlock/);
 assert.match(source,/id="page-left-export-state" role="status" aria-live="polite"/);
 assert.match(source,/viewTasks:viewTaskCount/);
});

function startContext(){
 const ctx={generationEpoch:{current:0},originalPartMap:undefined,drawnRegionCount:()=>1,amount:1,uploadBusyRef:{current:false},ready:true,validOriginalSet:()=>true,uploads:[],serviceReady:true,selectedMaterials:['leather'],selectedDesignSurfaces:['midfoot'],hasMarkedLogo:false,automaticDesignMix:false,laceTreatment:'original',designIntent:'小圆点',runStateRef:{current:'idle'},generationStarted:{current:false},setMessage:m=>ctx.message=m,setSettingsDialog:()=>{},setCenterTab:()=>{},setRunState:s=>ctx.uiState=s,independentTargetId:'',drafts:[]};
 Object.assign(ctx,{imageRequestQueue:new ImageRequestQueue(2),validMasterOriginalSet:()=>true,positionScopeMode:false,designInputCount:()=>1,laceTreatmentChangesSurface,resolveExplicitLaceOnlyAction});
 ctx.setWorkflowState=actual('setWorkflowState',ctx);return ctx;
}
test('actual normal and independent starts release the generation flag on preflight return, exception and completion',async()=>{
 for(const entry of ['startDesign','startIndependentDesign'])for(const result of ['preflight','throw','complete','ended']){
  const ctx=startContext();ctx.generateBatch=async()=>{if(result==='throw')throw Error('模拟准备失败');if(result==='preflight')ctx.setWorkflowState('idle');if(result==='ended')ctx.setWorkflowState('ended');};
  await actual(entry,ctx)();
  assert.equal(ctx.generationStarted.current,false,entry+'/'+result);
  assert.equal(ctx.runStateRef.current,result==='ended'?'ended':'idle');
  assert.equal(ctx.uiState,ctx.runStateRef.current);
  assert.equal(pageLeftExportBlockReason({...defaultGate,generating:ctx.generationStarted.current,runState:ctx.uiState}),'');
  if(result==='throw')assert.equal(ctx.message,'模拟准备失败');
 }
});
test('idle/ended transitions cannot retain a stale generation marker, and idle work cannot be accidentally paused',()=>{
 const ctx=startContext();ctx.drafts=[{id:'ready'}];ctx.fiveViewRuns={current:new Set()};ctx.generationStarted.current=true;
 ctx.setWorkflowState('idle');assert.equal(ctx.generationStarted.current,false);
 actual('pauseDesign',ctx)();assert.equal(ctx.runStateRef.current,'idle');
 ctx.setWorkflowState('running');actual('pauseDesign',ctx)();assert.equal(ctx.runStateRef.current,'paused');
});

test('actual retry, view, modify and regenerate wrappers notify busy start and release for success and failure',async()=>{
 for(const name of ['retryDraftMaster','ensureViews','revise','regenerateViews'])for(const fail of [false,true]){
  const draft={id:'d',viewStatus:['ready'],imageUrl:'retained'},counts=[];
  let resolve,reject;const pending=new Promise((ok,no)=>{resolve=ok;reject=no;});
  const ctx={draftsRef:{current:[draft]},fiveViewRuns:{current:new Set()},runStateRef:{current:'idle'},generationStarted:{current:false},d:draft,picks:[0],prompt:'局部修改',RESTORE_TONGUE_COLLAR_PROMPT:'restore',hasRevisedMaster:()=>false,setMessage:()=>{},setWorkflowState:()=>{},setViewTaskCount:n=>counts.push(n),settleViewRun:s=>s,updateDraft:()=>{},retryDraftMasterUnlocked:()=>pending,ensureViewsUnlocked:()=>pending,reviseUnlocked:()=>pending,regenerateViewsUnlocked:()=>pending};
  const run=actual(name,ctx),work=name==='retryDraftMaster'||name==='ensureViews'?run(draft):name==='revise'?run([0],'局部修改',draft,'card'):run([0]);
  assert.deepEqual(counts,[1],name);assert.equal(ctx.fiveViewRuns.current.size,1);
  const settled=work.catch(e=>e);fail?reject(Error('fixture fail')):resolve();await settled;
  assert.deepEqual(counts,[1,0],name);assert.equal(ctx.fiveViewRuns.current.size,0);
  assert.equal(draft.imageUrl,'retained');
 }
});

test('two actual view jobs retain busy indication until the last one releases',async()=>{
 const counts=[],pending=new Map(),ctx={fiveViewRuns:{current:new Set()},setViewTaskCount:n=>counts.push(n),updateDraft:()=>{},settleViewRun:s=>s,ensureViewsUnlocked:d=>new Promise(ok=>pending.set(d.id,ok))};
 const run=actual('ensureViews',ctx),one=run({id:'one'}),two=run({id:'two'});
 assert.deepEqual(counts,[1,2]);pending.get('one')();await one;assert.equal(counts.at(-1),1);
 pending.get('two')();await two;assert.equal(counts.at(-1),0);
});
