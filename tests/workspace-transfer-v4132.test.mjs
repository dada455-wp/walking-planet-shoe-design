import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compileFunction} from 'node:vm';
import ts from 'typescript';
import {createWorkspaceTransfer,readWorkspaceTransfer,mergeTransferredWorkspace} from '../lib/workspace-transfer.ts';
import {normalizeNameHistory,mergeNameHistory} from '../lib/design-name-history.ts';
import {previewMaterialLearningSamples} from '../lib/material-learning-store.ts';
import {previewConfirmedShoeRegions} from '../lib/confirmed-shoe-regions-store.ts';

const image='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aelcAAAAASUVORK5CYII=';
const other='data:image/png;base64,'+Buffer.from('other complete test bytes').toString('base64');
const photo=()=>new File([Buffer.from(image.split(',')[1],'base64')],'左外侧.png',{type:'image/png',lastModified:123456789});
function workspace(n=2){const file=photo();return {version:3,savedAt:'before',batch:54,amount:10,activeId:'B54-0',uploads:[{file,name:file.name,viewId:'left_outer'},undefined],selectedMaterials:['leather','foam'],originalPartMap:{keep:'exact',pixels:'aabb'},originalLogoPlan:{keep:'exact-logo'},drafts:Array.from({length:n},(_,i)=>({id:'B54-'+i,name:i?'薄荷假日':'落日余温',status:'ready',batch:54,nonce:'frozen-'+i,clientBuild:'V4.127',imageUrl:image,views:[image,other,undefined],viewStatus:['ready','ready','waiting'],originals:[{file,viewId:'left_outer'}],revisionHistory:[{imageUrl:image,instruction:'保留原LOGO',createdAt:'past'}],designHypothesis:{layers:[{role:'primary',instruction:'frozen instruction'}]},originalPartMap:{mask:image}}))};}

test('portable file contains full originals/views/history and restores File metadata without altering source',async()=>{
 const source=workspace(),before=source.drafts[0],result=await createWorkspaceTransfer(source),restored=await readWorkspaceTransfer(result.blob);
 assert.equal(result.drafts,2);assert.equal(result.assets,3,'two image strings and one shared original file');
 assert.deepEqual(restored.workspace.drafts,source.drafts);assert.equal(restored.workspace.uploads[1],undefined);
 const file=restored.workspace.uploads[0].file;assert.ok(file instanceof File);assert.equal(file.name,'左外侧.png');assert.equal(file.lastModified,123456789);assert.equal(file.type,'image/png');assert.deepEqual(Buffer.from(await file.arrayBuffer()),Buffer.from(await source.uploads[0].file.arrayBuffer()));
 assert.equal(file,restored.workspace.drafts[0].originals[0].file,'shared original reuses a restored object');
 assert.equal(source.drafts[0],before);assert.equal(source.drafts[0].imageUrl,image);
});

test('migration does not carry relay settings, API credentials or account passwords',async()=>{
 const source={...workspace(),relayApiKey:'fixture-key',password:'fixture-password',relaySettings:{apiKey:'nested-key'},relayProfiles:{apiKey:'profile-key'}};
 const result=await createWorkspaceTransfer(source),text=await result.blob.text();for(const secret of ['fixture-key','fixture-password','nested-key','profile-key'])assert.ok(!text.includes(secret));
 assert.equal(source.relayApiKey,'fixture-key');
});

test('damaged/truncated/unsupported archives and missing assets fail before any merge',async()=>{
 const {blob}=await createWorkspaceTransfer(workspace());
 await assert.rejects(readWorkspaceTransfer(new Blob([(await blob.text()).slice(0,-15)])),/不是完整/);
 const altered=(await blob.text()).trimEnd().split('\n').map(line=>JSON.parse(line));altered.find(r=>r.type==='draft').value.name='changed';await assert.rejects(readWorkspaceTransfer(new Blob([altered.map(r=>JSON.stringify(r)+'\n').join('')])),/校验失败/);
 await assert.rejects(readWorkspaceTransfer(new Blob(['{"format":"future-v99"}'])),/格式不受支持/);
 const missing=(await blob.text()).trimEnd().split('\n').filter(line=>JSON.parse(line).type!=='asset');await assert.rejects(readWorkspaceTransfer(new Blob([missing.join('\n')+'\n'])),/校验失败|缺少原图/);
});

test('unsupported local links/metadata cannot silently create an incomplete archive',async()=>{
 const source=workspace();source.drafts[0].imageUrl='blob:will-expire';await assert.rejects(createWorkspaceTransfer(source),/可携带/);
 const source2=workspace();source2.drafts[0].hiddenFile=new Map([['image','missing']]);await assert.rejects(createWorkspaceTransfer(source2),/不支持的数据类型/);
});

test('empty target restores workspace settings; occupied target appends without replacing any existing design',async()=>{
 const source=workspace(),empty={version:3,drafts:[],uploads:[]},all=await mergeTransferredWorkspace(empty,source);assert.equal(all.workspace,source);
 const current=workspace(1);current.drafts[0]={...current.drafts[0],name:'夸克已有稿',imageUrl:other};current.selectedMaterials=['suede'];
 const merged=await mergeTransferredWorkspace(current,source);assert.equal(merged.added,2);assert.equal(merged.workspace.drafts[0],current.drafts[0]);assert.equal(merged.workspace.drafts[1].id,'B54-0-转入2');assert.equal(merged.workspace.drafts[1].name,'落日余温');assert.equal(merged.workspace.uploads,current.uploads);assert.deepEqual(merged.workspace.selectedMaterials,['suede']);
 const again=await mergeTransferredWorkspace(merged.workspace,source);assert.equal(again.added,0);assert.equal(again.skipped,2);assert.equal(again.workspace.drafts.length,3);
});

test('74 designs round-trip without resizing original image bytes or copying shared assets per design',async()=>{
 const source=workspace(74),result=await createWorkspaceTransfer(source),restored=await readWorkspaceTransfer(result.blob);assert.equal(restored.drafts,74);assert.equal(result.assets,3);assert.equal(restored.workspace.drafts[73].views[1],other);assert.equal(restored.workspace.drafts[73].nonce,'frozen-73');
});

const page=readFileSync(new URL('../app/page.tsx',import.meta.url),'utf8'),ast=ts.createSourceFile('page.tsx',page,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX),decl=[];
const visit=node=>{if(ts.isFunctionDeclaration(node)&&['assertWorkspaceTransferIdle','captureMigrationWorkspace','importMigrationWorkspace'].includes(node.name?.text))decl.push(node.getText(ast));ts.forEachChild(node,visit);};visit(ast);
const code=ts.transpileModule(decl.join('\n'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
function controller({fail=false,busy=false}={}){
 const source=workspace(1),events=[],ctx={recoveryLoaded:{current:true},recoveryWriteAccount:{current:'owner'},account:{id:'owner'},pageExportBusy:{current:false},generationStarted:{current:busy},fiveViewRuns:{current:new Set()},runStateRef:{current:'idle'},uploadBusyRef:{current:false},recoveryImportBusy:false,recoveryWriteChain:{current:Promise.resolve()},draftsRef:{current:source.drafts},recoverySaveTimer:{current:null},recoveryWritePending:{current:null},latestRecovery:{current:source},recoverySnapshot:()=>source,readSamples:async()=>[],readConfirmedShoeRegions:async()=>[],materialLearningRef:{current:[]},materialLearningReadFailed:{current:false},confirmedShoeRegionsRef:{current:undefined},confirmedShoeRegionsReadFailed:{current:false},previewMaterialLearningSamples,previewConfirmedShoeRegions,mergeTransferredWorkspace,normalizeNameHistory,mergeNameHistory,setRecoveryImportBusy:value=>events.push(['busy',value]),writeRecoveryWorkspace:async(id,value)=>{events.push(['commit',id,value]);if(fail)throw Error('transaction failed');},queueRecoveryWrite:value=>events.push(['resume',value]),window:{location:{reload:()=>events.push(['reload'])}}};
 const actual=compileFunction(code+';return {capture:captureMigrationWorkspace,import:importMigrationWorkspace};',Object.keys(ctx))(...Object.values(ctx));return {...actual,ctx,events,source};
}

test('actual page import commits first, then reloads through existing restore and prevents stale autosave',async()=>{
 const c=controller(),incoming=workspace();incoming.drafts[0]={...incoming.drafts[0],name:'incoming conflict'};
 const result=await c.import(incoming);assert.equal(result.added,2);assert.deepEqual(c.events.map(e=>e[0]),['busy','commit','reload']);assert.equal(c.events[1][1],'owner');assert.equal(c.ctx.pageExportBusy.current,true);assert.equal(c.ctx.latestRecovery.current.drafts.length,3);assert.equal(c.source.drafts.length,1);
});

test('actual page import failure keeps original record/state and resumes normal saves, with no reload',async()=>{
 const c=controller({fail:true});await assert.rejects(c.import(workspace()),/transaction failed/);assert.equal(c.ctx.latestRecovery.current,c.source);assert.equal(c.ctx.draftsRef.current,c.source.drafts);assert.equal(c.ctx.pageExportBusy.current,false);assert.ok(!c.events.some(e=>e[0]==='reload'));assert.equal(c.events.at(-1)[0],'resume');
});

test('active generation refuses transfer before writing, while export captures without deleting',async()=>{
 const busy=controller({busy:true});await assert.rejects(busy.import(workspace()),/结束正在进行/);assert.deepEqual(busy.events,[]);
 const c=controller();assert.equal(await c.capture(),c.source);assert.deepEqual(c.events,[]);assert.equal(c.source.drafts[0].imageUrl,image);
});
