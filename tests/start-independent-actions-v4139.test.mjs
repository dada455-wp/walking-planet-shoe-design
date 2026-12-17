import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compileFunction} from 'node:vm';
import ts from 'typescript';
import * as views from '../lib/design-views.ts';
import {designInputCount} from '../lib/position-design.ts';
import {laceTreatmentChangesSurface} from '../lib/lace-design.ts';
import {resolveExplicitLaceOnlyAction} from '../lib/automatic-design-mix.ts';
const page=readFileSync(new URL('../app/page.tsx',import.meta.url),'utf8');
function pageFunction(name,context){const ast=ts.createSourceFile('page.tsx',page,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);let found;const walk=n=>{if(ts.isFunctionDeclaration(n)&&n.name?.text===name)found=n;else ts.forEachChild(n,walk);};walk(ast);assert.ok(found);const js=ts.transpileModule(found.getText(ast),{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText;return compileFunction(js+';return '+name,Object.keys(context))(...Object.values(context));}
function contextFor(patch={}){
 const calls=[],messages=[],tabs=[];
 const context={...views,designInputCount,laceTreatmentChangesSurface,resolveExplicitLaceOnlyAction,amount:3,uploadBusyRef:{current:false},ready:true,uploads:[{viewId:'left_outer',file:new File(['outer'],'left_outer.png')}],serviceReady:true,selectedMaterials:[],selectedDesignSurfaces:[],originalPartMap:undefined,positionScopeMode:false,hasMarkedLogo:false,designIntent:'',laceTreatment:'original',automaticDesignMix:true,runStateRef:{current:'idle'},generationEpoch:{current:0},generationStarted:{current:false},independentTargetId:'',drafts:[],setSettingsDialog(){},setActiveId(){},setIndependentTargetId(){},setMessage:s=>messages.push(s),setCenterTab:tab=>tabs.push(tab),generateBatch:async(...args)=>calls.push(args),...patch};
 context.setWorkflowState=state=>context.runStateRef.current=state;
 return{context,calls,messages,tabs};
}
test('actual batch handler starts a material-free independent Logo action without a body selection',async()=>{
 for(const patch of [{selectedDesignSurfaces:['logo']},{hasMarkedLogo:true}]){
  const t=contextFor(patch);await pageFunction('startDesign',t.context)(3);
  assert.equal(t.calls.length,1,t.messages.join(';'));assert.deepEqual(t.calls[0][2],[]);assert.equal(t.calls[0][5],'batch');assert.equal(t.context.generationStarted.current,false);assert.equal(t.context.runStateRef.current,'idle');
 }
});
test('actual batch handler honors a chosen ordinary whole-lace recolor even while automatic body mixing is enabled',async()=>{
 const t=contextFor({laceTreatment:'recolor',closureSystem:'ordinary',automaticDesignMix:true});await pageFunction('startDesign',t.context)(1);
 assert.equal(t.calls.length,1,t.messages.join(';'));assert.deepEqual(t.calls[0][2],[]);assert.deepEqual(t.calls[0][3],[]);assert.equal(t.calls[0][0],1);
});
test('actual independent handler accepts Logo-only and lace-only with no global body materials',async()=>{
 for(const patch of [{selectedDesignSurfaces:['logo'],designIntent:'Logo渐变'},{laceTreatment:'recolor',closureSystem:'ordinary',designIntent:'普通鞋带整根换蓝色'}]){
  const t=contextFor(patch);await pageFunction('startIndependentDesign',t.context)();
  assert.equal(t.calls.length,1,t.messages.join(';'));assert.deepEqual(t.calls[0][2],[]);assert.equal(t.calls[0][5],'independent');assert.equal(t.context.runStateRef.current,'idle');
 }
});
test('choosing a reference alone never opens a body area and missing scope is explained before generation',async()=>{
 for(const handler of ['startDesign','startIndependentDesign']){
  const t=contextFor({designIntent:'【构图参考:N001】'});await pageFunction(handler,t.context)();
  assert.equal(t.calls.length,0);assert.ok(t.messages.some(s=>s.includes('区域')||s.includes('位置')));assert.equal(t.tabs.at(-1),'materials');
 }
});
test('a current one-photo draft is accepted by the actual upgrade step for master retry, without fabricating inner originals',async()=>{
 const draft={id:'current',viewVersion:views.VIEW_CONTRACT_VERSION,originals:[{viewId:'left_outer',file:new File(['outer'],'outer.png')}],views:[],viewStatus:['error','waiting','waiting','waiting','waiting']},before=structuredClone(draft);
 const result=await pageFunction('upgradeFiveViewDraft',{...views,draftsRef:{current:[draft]},updateDraftDurably:()=>{throw Error('Current master must not be migrated');},setMessage(){}})(draft);
 assert.equal(result,draft);assert.equal(result.originals.length,1);assert.equal(views.validMasterOriginalSet(result.originals),true);assert.equal(views.validOriginalSet(result.originals),false);assert.deepEqual(draft,before);
});
