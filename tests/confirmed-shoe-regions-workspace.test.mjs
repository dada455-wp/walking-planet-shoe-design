import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compileFunction} from 'node:vm';
import {createHash} from 'node:crypto';
import ts from 'typescript';
import {memoryIndexedDb} from './helpers/memory-indexeddb.mjs';
import {encodePartMask} from '../lib/part-mask.ts';
import {readWorkspace,writeWorkspace} from '../lib/workspace-storage.ts';
import {createWorkspaceTransfer,readWorkspaceTransfer,mergeTransferredWorkspace} from '../lib/workspace-transfer.ts';
import {normalizeNameHistory,mergeNameHistory} from '../lib/design-name-history.ts';
import {readSamples,mergeMaterialLearningSamples,previewMaterialLearningSamples} from '../lib/material-learning-store.ts';
import {readConfirmedShoeRegions,recordConfirmedShoeRegions,mergeConfirmedShoeRegions,previewConfirmedShoeRegions} from '../lib/confirmed-shoe-regions-store.ts';

const databases=new Map();globalThis.indexedDB={open(name){if(!databases.has(name))databases.set(name,memoryIndexedDb());return databases.get(name).open();}};
const page=readFileSync(new URL('../app/page.tsx',import.meta.url),'utf8'),ast=ts.createSourceFile('page.tsx',page,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
function functions(names){const result=[];const visit=node=>{if(ts.isFunctionDeclaration(node)&&names.includes(node.name?.text))result.push(node.getText(ast));ts.forEachChild(node,visit);};visit(ast);assert.equal(result.length,names.length);return result.join('\n');}
function compile(source,context,result){const js=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;return compileFunction(js+'\nreturn '+result+';',Object.keys(context))(...Object.values(context));}
const code=functions(['assertWorkspaceTransferIdle','captureMigrationWorkspace','importMigrationWorkspace','recoverySnapshot']);
const image='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aelcAAAAASUVORK5CYII=';
const original=new File([Buffer.from(image.split(',')[1],'base64')],'original.png',{type:'image/png'}),sourceHash=createHash('sha256').update(Buffer.from(await original.arrayBuffer())).digest('hex');
const mask=encodePartMask(new Uint8Array(64).fill(1),8,8),map=(material='leather')=>({version:2,flow:'drawn-regions-v4127',sourceHash,width:8,height:8,viewId:'left_outer',parts:[{id:'panel',name:'已核原鞋范围',kind:'surface',surface:'midfoot',material,selected:true,confirmed:true,candidate:false,points:[],mask}]});
const workspace=(id='local')=>({version:3,savedAt:'2026-11-20',drafts:[{id,name:'落日余温',status:'ready',batch:1,imageUrl:image,views:[image],viewStatus:['ready'],originals:[{viewId:'left_outer',file:original}],originalPartMap:map()}],uploads:[{viewId:'left_outer',file:original,name:original.name}],selectedMaterials:['leather'],batch:1,amount:1,activeId:id});
let sequence=0;const user=()=>`confirmed-workspace-${++sequence}`;
const record=(owner,material='leather')=>recordConfirmedShoeRegions(owner,{original,map:map(material),confirmedPartId:'panel',provenance:'user-confirmed'});
async function controller(options={}){
 const owner=options.owner||user(),source=workspace(),events=[];await writeWorkspace(owner,source);
 const context={account:{id:owner},recoveryLoaded:{current:true},recoveryWriteAccount:{current:owner},pageExportBusy:{current:false},generationStarted:{current:false},fiveViewRuns:{current:new Set()},runStateRef:{current:'idle'},uploadBusyRef:{current:false},recoveryImportBusy:false,recoveryWriteChain:{current:Promise.resolve()},draftsRef:{current:source.drafts},recoverySaveTimer:{current:null},recoveryWritePending:{current:null},latestRecovery:{current:source},materialLearningRef:{current:[]},materialLearningReadFailed:{current:false},confirmedShoeRegionsRef:{current:options.records},confirmedShoeRegionsReadFailed:{current:false},designNameHistoryRef:{current:undefined},shoeAnalysisRef:{current:undefined},uploads:source.uploads,selectedMaterials:['leather'],selectedDesignSurfaces:['upper'],logoTreatment:'original',originalLogoPlan:undefined,originalPartMap:source.originalPartMap,laceTreatment:'keep',innerTreatment:'end_wrap_only',designIntent:'',designPriority:'relationship-led',closureSystem:'ordinary',laceZones:undefined,structureProfile:undefined,spatialGoal:'open',batch:1,amount:1,activeId:'local',readSamples,mergeMaterialLearningSamples,previewMaterialLearningSamples,readConfirmedShoeRegions:options.read||readConfirmedShoeRegions,mergeConfirmedShoeRegions,previewConfirmedShoeRegions,mergeTransferredWorkspace,normalizeNameHistory,mergeNameHistory,setRecoveryImportBusy:v=>events.push(['busy',v]),writeRecoveryWorkspace:async(id,value)=>{events.push(['commit']);if(options.failCommit)throw Error('workspace failed');await writeWorkspace(id,value);},queueRecoveryWrite:()=>Promise.resolve(),window:{location:{reload:()=>events.push(['reload'])}}};
 return {...compile(code,context,'{capture:captureMigrationWorkspace,import:importMigrationWorkspace,snapshot:recoverySnapshot}'),context,owner,events};
}
async function restore(controller,saved){let callback;const visit=node=>{if(ts.isCallExpression(node)&&ts.isPropertyAccessExpression(node.expression)&&node.expression.name.text==='then'&&node.expression.expression.getText(ast)==='readRecoveryWorkspace(account.id)')callback=node.arguments[0].getText(ast);ts.forEachChild(node,visit);};visit(ast);assert.ok(callback);const context={...controller.context,active:true,hasOtherRecoveries:false,nameReservationsRef:{current:new Set()},parseShoePhotoAnalysis:v=>v,URL:{createObjectURL:()=> 'blob:original'},validMasterOriginalSet:()=>true,expandDesignSurfaceGroups:v=>v,migrateLaceTreatment:v=>v,validLaceZones:()=>false,parseStructureProfile:()=>undefined,EMPTY_STRUCTURE_PROFILE:{},parseSpatialGoal:()=>undefined};for(const name of callback.match(/\bset[A-Z]\w*(?=\()/g)||[])context[name]=()=>{};await compile('const restore='+callback+';',context,'restore')(saved);}

test('actual export freshly reads confirmed boundaries and segmented transfer retains their masks with original photo bytes',async()=>{
 const owner=user(),saved=await record(owner),c=await controller({owner});const captured=await c.capture();assert.deepEqual(captured.confirmedShoeRegions,[saved]);const transfer=await createWorkspaceTransfer(captured),decoded=await readWorkspaceTransfer(transfer.blob);assert.deepEqual(decoded.workspace.confirmedShoeRegions,[saved]);assert.equal(decoded.workspace.drafts[0].imageUrl,image);assert.deepEqual(Buffer.from(await decoded.workspace.uploads[0].file.arrayBuffer()),Buffer.from(await original.arrayBuffer()));assert.ok(!c.events.some(e=>e[0]==='commit'));
});

test('actual export rejects a late read after the owning account changed',async()=>{
 let release;const wait=new Promise(resolve=>{release=resolve;}),c=await controller({read:()=>wait}),pending=c.capture();await new Promise(resolve=>setImmediate(resolve));c.context.recoveryWriteAccount.current='different-account';release([]);await assert.rejects(pending,/账号|保险箱/);assert.equal(c.context.confirmedShoeRegionsRef.current,undefined);
});

test('actual import validates portable boundary records before workspace commit and restores them only through bootstrap',async()=>{
 const incomingRecord=await record(user(),'mesh'),incoming=workspace('incoming');incoming.drafts[0].name='薄荷假日';incoming.confirmedShoeRegions=[incomingRecord];const c=await controller(),result=await c.import(incoming);assert.equal(result.added,1);assert.deepEqual(await readConfirmedShoeRegions(c.owner),[],'preview cannot mutate the independent boundary database');const saved=await readWorkspace(c.owner);assert.equal(saved.drafts.length,2);assert.deepEqual(saved.confirmedShoeRegions,[incomingRecord]);await restore(c,saved);assert.deepEqual(await readConfirmedShoeRegions(c.owner),[incomingRecord]);assert.deepEqual(c.context.confirmedShoeRegionsRef.current,[incomingRecord]);
});

test('a failed workspace import does not install incoming boundaries or clear the existing workspace and confirmations',async()=>{
 const owner=user(),saved=await record(owner),c=await controller({owner,records:[saved],failCommit:true}),incoming=workspace('incoming');incoming.confirmedShoeRegions=[await record(user(),'mesh')];await assert.rejects(c.import(incoming),/workspace failed/);assert.deepEqual(await readConfirmedShoeRegions(owner),[saved]);assert.equal((await readWorkspace(owner)).drafts.length,1);assert.ok(!c.events.some(e=>e[0]==='reload'));
});

test('older backups preserve target confirmations while malformed present metadata never commits as an empty library',async()=>{
 const owner=user(),saved=await record(owner),c=await controller({owner,records:[saved]});await c.import(workspace('older'));assert.deepEqual((await readWorkspace(owner)).confirmedShoeRegions,[saved]);
 for(const invalid of [null,false,{},[{version:999}]]){const target=await controller(),incoming=workspace('bad');incoming.confirmedShoeRegions=invalid;await assert.rejects(target.import(incoming),/迁移结构|摘要/);assert.equal((await readWorkspace(target.owner)).drafts.length,1);assert.deepEqual(await readConfirmedShoeRegions(target.owner),[]);assert.ok(!target.events.some(e=>e[0]==='commit'));}
});

test('an unreadable future boundary snapshot survives actual bootstrap and the next recovery snapshot verbatim',async()=>{
 const c=await controller(),future={version:999,records:['preserve future fields']},saved=workspace();saved.confirmedShoeRegions=future;await restore(c,saved);assert.equal(c.context.confirmedShoeRegionsReadFailed.current,true);assert.deepEqual(c.context.confirmedShoeRegionsRef.current,future);assert.deepEqual(c.snapshot().confirmedShoeRegions,future);await c.capture();assert.deepEqual(c.context.confirmedShoeRegionsRef.current,future);
});
