import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compileFunction} from 'node:vm';
import ts from 'typescript';
import {memoryIndexedDb} from './helpers/memory-indexeddb.mjs';
import {encodePartMask} from '../lib/part-mask.ts';
import {readSamples,recordSample,materialOriginalHash,mergeMaterialLearningSamples,previewMaterialLearningSamples,MATERIAL_LEARNING_EVENT} from '../lib/material-learning-store.ts';
import {readWorkspace,writeWorkspace,forgetWorkspaceWriter} from '../lib/workspace-storage.ts';
import {createWorkspaceTransfer,readWorkspaceTransfer,mergeTransferredWorkspace} from '../lib/workspace-transfer.ts';
import {normalizeNameHistory,mergeNameHistory} from '../lib/design-name-history.ts';
import {partMaterialAction} from '../lib/manual-shoe-parts.ts';
import {readConfirmedShoeRegions,recordConfirmedShoeRegions,mergeConfirmedShoeRegions,previewConfirmedShoeRegions} from '../lib/confirmed-shoe-regions-store.ts';
import {listPartConfirmationConflicts} from '../lib/part-region-conflicts.ts';

// Exercise both real storage modules without touching a user's browser databases.
const databases=new Map();globalThis.indexedDB={open(name){if(!databases.has(name))databases.set(name,memoryIndexedDb());return databases.get(name).open();}};
const page=readFileSync(new URL('../app/page.tsx',import.meta.url),'utf8');
const ast=ts.createSourceFile('page.tsx',page,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
function functionsFrom(tree,names){const result=[];const visit=node=>{if(ts.isFunctionDeclaration(node)&&names.includes(node.name?.text))result.push(node.getText(tree));ts.forEachChild(node,visit);};visit(tree);assert.equal(result.length,names.length);return result.join('\n');}
function compile(source,ctx,returns){const code=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;return compileFunction(code+'\nreturn '+returns+';',Object.keys(ctx))(...Object.values(ctx));}
const controllerSource=functionsFrom(ast,['assertWorkspaceTransferIdle','captureMigrationWorkspace','importMigrationWorkspace','recoverySnapshot']);
const image='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aelcAAAAASUVORK5CYII=';
const original=new File([Buffer.from(image.split(',')[1],'base64')],'左外侧原鞋.png',{type:'image/png',lastModified:17});
const sourceHash=await materialOriginalHash(original),mask=encodePartMask(new Uint8Array(16).fill(1),4,4);
const part={id:'surface_1',name:'原鞋鞋面',kind:'surface',surface:'midfoot',material:'leather',selected:true,confirmed:true,candidate:false,points:[],mask};
const map=(patch={})=>({version:2,flow:'drawn-regions-v4127',sourceHash,width:4,height:4,viewId:'left_outer',parts:[{...part,...patch}]});
const sampleInput=(patch={})=>({original,map:map(),partId:part.id,features:Array(60).fill(.2),featureVersion:'material-texture-v1',provenance:'user-confirmed',...patch});
let sequence=0;const user=()=>`learning-workspace-${++sequence}`;
function workspace(id='local'){return {version:3,savedAt:'before',drafts:[{id,name:'落日余温',status:'ready',batch:1,views:[image],viewStatus:['ready'],imageUrl:image,originals:[{viewId:'left_outer',file:original}],originalPartMap:map()}],uploads:[{viewId:'left_outer',file:original,name:original.name}],selectedMaterials:['leather'],batch:1,amount:5,activeId:id};}
async function controller(options={}){
 const account=options.account||user(),source=options.source||workspace(),events=[];
 const ctx={
  account:{id:account},recoveryLoaded:{current:true},recoveryWriteAccount:{current:account},pageExportBusy:{current:false},generationStarted:{current:false},fiveViewRuns:{current:new Set()},runStateRef:{current:'idle'},uploadBusyRef:{current:false},recoveryImportBusy:false,recoveryWriteChain:{current:Promise.resolve()},draftsRef:{current:source.drafts},recoverySaveTimer:{current:null},recoveryWritePending:{current:null},latestRecovery:{current:source},materialLearningRef:{current:options.refSamples||[]},materialLearningReadFailed:{current:false},confirmedShoeRegionsRef:{current:undefined},confirmedShoeRegionsReadFailed:{current:false},
  designNameHistoryRef:{current:undefined},shoeAnalysisRef:{current:undefined},uploads:source.uploads,selectedMaterials:source.selectedMaterials,selectedDesignSurfaces:['upper'],logoTreatment:'original',originalLogoPlan:undefined,originalPartMap:source.originalPartMap,laceTreatment:'keep',innerTreatment:'end_wrap_only',designIntent:'',designPriority:'relationship-led',closureSystem:'ordinary',laceZones:undefined,structureProfile:undefined,spatialGoal:'open',batch:source.batch,amount:source.amount,activeId:source.activeId,
  readConfirmedShoeRegions,mergeConfirmedShoeRegions,previewConfirmedShoeRegions,readSamples:options.readSamples||readSamples,mergeMaterialLearningSamples,previewMaterialLearningSamples,mergeTransferredWorkspace,normalizeNameHistory,mergeNameHistory,
  setRecoveryImportBusy:value=>events.push(['busy',value]),writeRecoveryWorkspace:async(id,value)=>{events.push(['commit',id,value]);if(options.failCommit)throw Error('workspace transaction failed');await writeWorkspace(id,value);},queueRecoveryWrite:value=>{events.push(['resume',value]);return Promise.resolve();},window:{location:{reload:()=>events.push(['reload'])}},
 };
 await writeWorkspace(account,source);
 const actual=compile(controllerSource,ctx,'{capture:captureMigrationWorkspace,import:importMigrationWorkspace,snapshot:recoverySnapshot}');
 return {...actual,ctx,events,source,account};
}
async function restore(c,saved){
 let callback;const visit=node=>{if(ts.isCallExpression(node)&&ts.isPropertyAccessExpression(node.expression)&&node.expression.name.text==='then'&&node.expression.expression.getText(ast)==='readRecoveryWorkspace(account.id)')callback=node.arguments[0].getText(ast);ts.forEachChild(node,visit);};visit(ast);assert.ok(callback);
 const ctx={...c.ctx,active:true,hasOtherRecoveries:false,nameReservationsRef:{current:new Set()},parseShoePhotoAnalysis:value=>value,URL:{createObjectURL:()=> 'blob:fixture-original'},validMasterOriginalSet:()=>true,expandDesignSurfaceGroups:value=>value,migrateLaceTreatment:value=>value,validLaceZones:()=>false,parseStructureProfile:()=>undefined,EMPTY_STRUCTURE_PROFILE:{},parseSpatialGoal:()=>undefined};
 for(const name of callback.match(/\bset[A-Z]\w*(?=\()/g)||[])ctx[name]=()=>{};
 const actual=compile(`const restore=${callback};`,ctx,'restore');await actual(saved);return ctx;
}
function actualLearningHelper(extractOriginalMaterialFeatures){
 const text=readFileSync(new URL('../components/material-learning-panel.tsx',import.meta.url),'utf8'),tree=ts.createSourceFile('panel.tsx',text,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
 const declarations=tree.statements.filter(node=>ts.isVariableStatement(node)&&node.declarationList.declarations.some(decl=>['learningIntents','learningWrites'].includes(decl.name.getText(tree))));
 assert.equal(declarations.length,2,'execute both real module-level concurrency owners');
 const source=declarations.map(node=>node.getText(tree)).join('\n')+'\n'+functionsFrom(tree,['learnConfirmedMaterial']).replace('export async function','async function');
 return compile(source,{extractOriginalMaterialFeatures,partPixelMask:(_map,p)=>p.mask,recordSample,MATERIAL_TEXTURE_VERSION:'material-texture-v1'},'learnConfirmedMaterial');
}

test('actual capture reads fresh account samples and carries them through the existing segmented backup with original bytes',async()=>{
 const account=user(),sample=await recordSample(account,sampleInput()),c=await controller({account});
 assert.deepEqual(c.ctx.materialLearningRef.current,[]);
 const captured=await c.capture();assert.deepEqual(captured.materialLearningSamples,[sample]);
 const packed=await createWorkspaceTransfer(captured),restored=await readWorkspaceTransfer(packed.blob);
 assert.deepEqual(restored.workspace.materialLearningSamples,[sample]);assert.equal(restored.workspace.drafts[0].imageUrl,image);
 assert.deepEqual(Buffer.from(await restored.workspace.drafts[0].originals[0].file.arrayBuffer()),Buffer.from(await original.arrayBuffer()));
 assert.ok(!c.events.some(event=>event[0]==='commit'||event[0]==='reload'));
});

test('actual capture rejects an account switch during its fresh sample read before exporting or changing the sample ref',async()=>{
 let finish;const wait=new Promise(resolve=>{finish=resolve;}),c=await controller({readSamples:()=>wait});
 const pending=c.capture();await new Promise(resolve=>setImmediate(resolve));
 c.ctx.recoveryWriteAccount.current='other-account';c.ctx.draftsRef.current=[{id:'other-account-draft'}];
 finish([]);await assert.rejects(pending,/账号|保险箱|读取/);assert.deepEqual(c.ctx.materialLearningRef.current,[]);
});

test('actual occupied-browser import merges both sample collections while retaining existing drafts, originals and settings',async()=>{
 const from=user(),incomingSample=await recordSample(from,sampleInput()),incoming=workspace('incoming');incoming.drafts[0].name='薄荷假日';incoming.materialLearningSamples=[incomingSample];
 const packed=await createWorkspaceTransfer(incoming),decoded=await readWorkspaceTransfer(packed.blob);
 const account=user(),otherOriginal=new File(['another-original'],'other.png',{type:'image/png'}),otherHash=await materialOriginalHash(otherOriginal);
 const existing=await recordSample(account,sampleInput({original:otherOriginal,map:{...map(),sourceHash:otherHash}}));
 const c=await controller({account,refSamples:[existing]});
 const result=await c.import(decoded.workspace);assert.equal(result.added,1);assert.deepEqual(c.events.map(event=>event[0]),['busy','commit','reload']);
 const saved=await readWorkspace(account);assert.equal(saved.drafts.length,2);assert.equal(saved.drafts[0].id,'local');assert.equal(saved.uploads[0].file.name,original.name);assert.deepEqual(saved.selectedMaterials,['leather']);assert.equal(saved.materialLearningSamples.length,2);assert.equal((await readSamples(account)).length,1,'learning DB stays unchanged before successful workspace bootstrap');assert.equal(c.ctx.pageExportBusy.current,true);
 await restore(c,saved);assert.equal((await readSamples(account)).length,2);assert.equal(c.ctx.materialLearningRef.current.length,2);
});

test('a failed actual workspace import leaves the existing material labels and original workspace unchanged',async()=>{
 const account=user(),existing=await recordSample(account,sampleInput()),c=await controller({account,refSamples:[existing],failCommit:true});
 const from=user(),incomingSample=await recordSample(from,sampleInput({map:map({material:'mesh'})})),incoming=workspace('incoming-failure');incoming.materialLearningSamples=[incomingSample];
 await assert.rejects(c.import(incoming),/workspace transaction failed/);
 assert.deepEqual(await readSamples(account),[existing]);assert.equal((await readWorkspace(account)).drafts.length,1);assert.equal(c.ctx.pageExportBusy.current,false);assert.ok(!c.events.some(event=>event[0]==='reload'));
});

test('old backups without learning metadata retain the target samples and malformed incoming samples commit neither designs nor labels',async()=>{
 const account=user(),existing=await recordSample(account,sampleInput()),c=await controller({account,refSamples:[existing]});
 await c.import(workspace('old-backup'));const saved=await readWorkspace(account);assert.deepEqual(saved.materialLearningSamples,[existing]);
 const other=await controller({account:user()}),bad=workspace('bad');bad.materialLearningSamples=[{version:999,material:'leather'}];
 await assert.rejects(other.import(bad),/结构不完整/);assert.equal((await readWorkspace(other.account)).drafts.length,1);assert.deepEqual(await readSamples(other.account),[]);assert.ok(!other.events.some(event=>event[0]==='commit'||event[0]==='reload'));
});

test('present but non-array learning metadata is rejected instead of silently treated as an old backup with no samples',async()=>{
 for(const invalid of [false,null,'',{}]){
  const c=await controller(),incoming=workspace('invalid-meta');incoming.materialLearningSamples=invalid;
  await assert.rejects(c.import(incoming),/结构不完整/);assert.ok(!c.events.some(event=>event[0]==='commit'||event[0]==='reload'));assert.deepEqual(await readSamples(c.account),[]);
 }
});

test('actual learning effect clears account state, filters change events and ignores a late read after cleanup',async()=>{
 let effect;const visit=node=>{if(ts.isCallExpression(node)&&node.expression.getText(ast)==='useEffect'&&node.arguments[0]?.getText(ast).includes('materialLearningRef.current=[]'))effect=node.arguments[0].getText(ast);ts.forEachChild(node,visit);};visit(ast);assert.ok(effect);
 const listeners=new Map(),ref={current:[{id:'prior-account'}]},pending=[];
 const ctx={account:{id:'current'},materialLearningRef:ref,materialLearningReadFailed:{current:false},confirmedShoeRegionsRef:{current:undefined},confirmedShoeRegionsReadFailed:{current:false},readSamples:id=>new Promise(resolve=>pending.push({id,resolve})),MATERIAL_LEARNING_EVENT,window:{addEventListener:(type,fn)=>listeners.set(type,fn),removeEventListener:(type)=>listeners.delete(type)}};
 const callback=compile(`const effect=${effect};`,ctx,'effect'),cleanup=callback();assert.deepEqual(ref.current,[]);assert.equal(pending.length,1);
 pending.shift().resolve([{id:'first'}]);await new Promise(resolve=>setImmediate(resolve));assert.deepEqual(ref.current,[{id:'first'}]);
 const changed=listeners.get(MATERIAL_LEARNING_EVENT);changed({detail:{account:'other'}});assert.equal(pending.length,0);changed({detail:{account:'current'}});assert.equal(pending.length,1);
 cleanup();pending.shift().resolve([{id:'late-old-account'}]);await new Promise(resolve=>setImmediate(resolve));assert.deepEqual(ref.current,[{id:'first'}]);assert.equal(listeners.size,0);
});

test('actual restore preserves unreadable future learning metadata in subsequent workspace snapshots and export',async()=>{
 const c=await controller(),bad=[{version:999,material:'future-material',preserve:'raw-learning-data'}],saved={...workspace(),materialLearningSamples:bad};
 await restore(c,saved);assert.equal(c.ctx.materialLearningReadFailed.current,true);assert.deepEqual(c.ctx.materialLearningRef.current,bad);assert.deepEqual(c.snapshot().materialLearningSamples,bad);assert.deepEqual((await c.capture()).materialLearningSamples,bad);assert.deepEqual(await readSamples(c.account),[]);
});

test('a late learning-store read cannot overwrite raw backup metadata retained after a restore failure',async()=>{
 let effect;const visit=node=>{if(ts.isCallExpression(node)&&node.expression.getText(ast)==='useEffect'&&node.arguments[0]?.getText(ast).includes('materialLearningRef.current=[]'))effect=node.arguments[0].getText(ast);ts.forEachChild(node,visit);};visit(ast);
 let finish;const raw=[{version:999,preserve:'future-material-samples'}],ref={current:[]},failed={current:false};
 const callback=compile(`const effect=${effect};`,{account:{id:'current'},materialLearningRef:ref,materialLearningReadFailed:failed,readSamples:()=>new Promise(resolve=>{finish=resolve;}),MATERIAL_LEARNING_EVENT,window:{addEventListener:()=>{},removeEventListener:()=>{}}},'effect');
 const cleanup=callback();failed.current=true;ref.current=raw;finish([]);await new Promise(resolve=>setImmediate(resolve));assert.deepEqual(ref.current,raw);cleanup();
});

test('actual smart-picker confirmation records the newly committed map, not the old candidate state',async()=>{
 const smartText=readFileSync(new URL('../components/smart-shoe-part-picker.tsx',import.meta.url),'utf8'),smartAst=ts.createSourceFile('smart.tsx',smartText,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX),variables=[];
 const visit=node=>{if(ts.isVariableDeclaration(node)&&['update','confirmPart'].includes(node.name.getText(smartAst)))variables.push(`const ${node.getText(smartAst)};`);ts.forEachChild(node,visit);};visit(smartAst);assert.equal(variables.length,2);
 const learn=actualLearningHelper(async()=>({features:Array(60).fill(.2)}));
 const account=user(),m=map({confirmed:false,candidate:true,selected:false}),mapRef={current:m},seen=[];let learning;
 const ctx={mapRef,parts:m.parts,accountId:account,source:{file:original},sourceEpoch:{current:1},confirmedSaveRequest:{current:0},ownerRef:{current:{accountId:account,source:original}},setSavedRegionsMessage:()=>{},setSavedRegions:()=>{},recordConfirmedShoeRegions,validMap:()=>mapRef.current,commit:next=>{mapRef.current=next;return true;},isLockedShoePart:()=>false,needsBoundaryCheck:()=>false,partMaterialAction,listPartConfirmationConflicts,learnConfirmedMaterial:(...args)=>{seen.push(args[2]);learning=learn(...args);return learning;},setMessage:()=>{},setActive:()=>{},setMaterialSplit:()=>{},setTool:()=>{},displayLabel:p=>p.id};
 const confirm=compile(variables.join('\n'),ctx,'confirmPart');confirm(m.parts[0]);
 await learning;assert.equal(seen.length,1);assert.equal(seen[0].parts[0].confirmed,true);assert.equal(seen[0].parts[0].candidate,false);assert.equal(seen[0].parts[0].selected,true);assert.equal((await readSamples(account))[0].status,'active');
});

test('the real learning helper ignores an earlier material confirmation whose feature extraction completes after a correction',async()=>{
 let finishOld,calls=0;const learn=actualLearningHelper(()=>++calls===1?new Promise(resolve=>{finishOld=resolve;}):Promise.resolve({features:Array(60).fill(.7)})),account=user();
 const old=learn(account,original,map({material:'leather'}),part.id);
 const corrected=learn(account,original,map({material:'mesh'}),part.id);await corrected;
 finishOld({features:Array(60).fill(.2)});await old;
 const samples=await readSamples(account);assert.equal(samples.length,1);assert.equal(samples[0].material,'mesh');assert.equal(samples[0].status,'active');assert.deepEqual(samples[0].features,Array(60).fill(.7));
});
