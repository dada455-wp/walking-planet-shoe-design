import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compileFunction} from 'node:vm';
import ts from 'typescript';
import {capturePageLeftImages,savePageLeftImages,clearSavedPageLeftImages,leftExportFolderName} from '../lib/page-left-export.ts';
import {designPage} from '../lib/draft-pagination.ts';

const image=n=>'data:image/png;base64,'+Buffer.from('original full resolution '+n).toString('base64');
const draft=(n=0)=>({id:'B1-'+n,name:n<2?'月照寒汀':'诗意 '+n,status:'ready',masterRevision:3,imageUrl:image(n),views:[image(n),image('inner '+n)],viewStatus:['ready','ready'],originals:[{file:new Blob(['original shoe'])}],revisionHistory:[{imageUrl:image('previous '+n)}],designHypothesis:{keep:'exact'}});
function directory(events=[],behavior={}){
 const dirs=new Map(),files=new Map();
 const root={name:'我的设计',dirs,files,async getDirectoryHandle(name,{create}){if(dirs.has(name))return dirs.get(name);if(!create)throw new DOMException('','NotFoundError');const next=directory(events,behavior);next.name=name;dirs.set(name,next);return next;},async getFileHandle(name){
  let data;let closed=false;
  return {async createWritable(){return {async write(blob){events.push('write:'+name);if(behavior.writeFail)throw Error('磁盘写入失败');data=blob;},async close(){events.push('close:'+name);if(behavior.closeFail)throw Error('关闭文件失败');closed=true;files.set(name,data);},async abort(){events.push('abort:'+name);}};},async getFile(){assert.equal(closed,true,'must close before verification');events.push('verify:'+name);return behavior.corrupt?new Blob(['corrupt'],{type:'image/png'}):data;}};
 }};return root;
}

test('only a pinned current page is exported; duplicate aliases are one original image',()=>{
 const all=Array.from({length:30},(_,i)=>draft(i)),page=designPage(all,'all',1),snapshot=capturePageLeftImages(page.items);
 assert.deepEqual(snapshot.map(s=>s.id),all.slice(12,24).map(d=>d.id));assert.ok(snapshot.every(s=>s.images.length===1));
 all[12].imageUrl=image('later');assert.equal(snapshot[0].imageUrl,image(12));
 assert.equal(capturePageLeftImages([{...draft(),status:'generating'}, {...draft(),status:'waiting'}, {...draft(),viewStatus:['ready','generating']}]).length,0);
});

test('folders use Beijing time and filenames use design names with safe duplicate suffixes',async()=>{
 assert.equal(leftExportFolderName(new Date('2026-11-05T03:04:05Z')),'2026-11-05_11-04-05');
 const root=directory(),snapshots=capturePageLeftImages([draft(0),draft(1),{...draft(2),name:'CON'},{...draft(3),name:'a/b'}]);
 const saved=await savePageLeftImages(root,snapshots,'2026-11-05_11-04-05');
 assert.deepEqual(saved.receipts.flatMap(r=>r.files.map(f=>f.name)),['月照寒汀.png','月照寒汀 (2).png','_CON.png','a-b.png']);
 const folder=root.dirs.get(saved.folderName);for(const r of saved.receipts)for(const f of r.files)assert.equal(await folder.files.get(f.name).text(),await(await fetch(f.source)).text());
 const next=await savePageLeftImages(root,[snapshots[0]],'2026-11-05_11-04-05');assert.equal(next.folderName,'2026-11-05_11-04-05 (2)');
});

test('read, write, close and verification failures never produce deletion receipts',async()=>{
 const snapshots=capturePageLeftImages([draft()]);
 for(const behavior of [{writeFail:true},{closeFail:true},{corrupt:true}])await assert.rejects(savePageLeftImages(directory([],behavior),snapshots,'time'));
 await assert.rejects(savePageLeftImages(directory(),snapshots,'time',()=>{},async()=>new Response('bad',{status:500})),/读取失败/);
 await assert.rejects(savePageLeftImages(directory(),snapshots,'time',()=>{},async()=>new Response('html',{headers:{'content-type':'text/html'}})),/完整原始图片/);
});

test('cleanup removes only verified current left images and preserves other views, originals and instructions',async()=>{
 const first=draft(),second=draft(2),saved=await savePageLeftImages(directory(),capturePageLeftImages([first]),'time');
 const {drafts:next,removed}=clearSavedPageLeftImages([first,second],saved.receipts,'time','now');
 assert.deepEqual(removed,[first.id]);assert.equal(next[0].imageUrl,undefined);assert.equal(next[0].views[0],undefined);assert.equal(next[0].views[1],first.views[1]);
 assert.equal(next[0].originals,first.originals);assert.equal(next[0].designHypothesis,first.designHypothesis);assert.equal(next[0].revisionHistory[0],first.revisionHistory[0]);assert.equal(next[1],second);
 assert.equal(next[0].leftOuterDownload.files[0].name,'月照寒汀.png');assert.equal(first.imageUrl,image(0));
 const changed={...first,imageUrl:image('new'),masterRevision:4};const later=clearSavedPageLeftImages([changed],saved.receipts,'time','now');assert.equal(later.drafts[0],changed);assert.deepEqual(later.removed,[]);
 const missing=structuredClone(saved.receipts);missing[0].files=[];assert.throws(()=>clearSavedPageLeftImages([first],missing,'time','now'),/不完整/);
});

test('different retained left-view aliases are both saved before either is removed',async()=>{
 const d={...draft(),views:[image('legacy left'),image('inner')]},saved=await savePageLeftImages(directory(),capturePageLeftImages([d]),'time');
 assert.equal(saved.total,2);assert.deepEqual(saved.receipts[0].files.map(f=>f.name),['月照寒汀.png','月照寒汀 (2).png']);
 const clean=clearSavedPageLeftImages([d],saved.receipts,'time','now');assert.equal(clean.drafts[0].views[0],undefined);assert.equal(clean.drafts[0].views[1],image('inner'));
});

const page=readFileSync(new URL('../app/page.tsx',import.meta.url),'utf8'),ast=ts.createSourceFile('page.tsx',page,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
const declarations=[];const visit=n=>{if(ts.isFunctionDeclaration(n)&&n.name?.text==='downloadAndClearCurrentPage')declarations.push(n.getText(ast));ts.forEachChild(n,visit);};visit(ast);
const code=ts.transpileModule(declarations.join('\n'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
function controller({cancel=false,unsupported=false,diskFail=false,commitFail=false}={}){
 const events=[],root=directory(events,{writeFail:diskFail}),records=[draft(),draft(1)],ref={current:records},messages=[],writes=[],notices=[];
 const ctx={pageExportPending:{current:null},setPageExportFolder:()=>{},pageExportBusy:{current:false},generationStarted:{current:false},fiveViewRuns:{current:new Set()},runStateRef:{current:'idle'},uploadBusyRef:{current:false},recoveryImportBusy:false,recoveryLoaded:{current:true},recoveryWriteAccount:{current:'owner'},account:{id:'owner'},history:{items:records,page:0},window:unsupported?{}:{async showDirectoryPicker(){if(cancel)throw new DOMException('cancel','AbortError');return root;}},setMessage:m=>messages.push(m),setPageExportProgress:()=>{},setPageExportNotice:m=>notices.push(m),capturePageLeftImages,savePageLeftImages,leftExportFolderName,clearSavedPageLeftImages,recoverySaveTimer:{current:null},recoveryWriteChain:{current:Promise.resolve()},draftsRef:ref,recoverySnapshot:drafts=>({version:3,drafts,uploads:[]}),async writeWorkspace(_user,workspace,options){events.push('commit');if(commitFail)throw Error('保存失败');writes.push({workspace,options});},latestRecovery:{current:null},setDrafts:()=>{},d:records[0],setPicks:()=>{}};
 const resumed=[];ctx.queueRecoveryWrite=workspace=>{resumed.push(workspace);return Promise.resolve();};
 ctx.pageExportBlock='';
 const actual=compileFunction(code+';return {run:downloadAndClearCurrentPage};',Object.keys(ctx))(...Object.values(ctx));return {...actual,ctx,events,root,records,ref,messages,writes,resumed,notices};
}
test('actual page action verifies every saved file before committing deletion and clears busy state',async()=>{
 const c=controller();await c.run();assert.equal(c.writes.length,1);assert.equal(c.events.at(-1),'commit');assert.equal(c.events.filter(x=>x.startsWith('verify:')).length,2);assert.ok(c.ref.current.every(d=>!d.imageUrl&&!d.views[0]));assert.match(c.messages.at(-1),/已保存 2 张/);assert.equal(c.resumed[0].drafts,c.ref.current);assert.match(c.notices.at(-1),/已保存 2 张/);
});
test('actual page action preserves all source pictures on picker cancellation, unsupported browser, disk failure or vault failure',async()=>{
 for(const options of [{cancel:true},{unsupported:true},{diskFail:true},{commitFail:true}]){
  const c=controller(options);await c.run();assert.equal(c.writes.length,0);assert.equal(c.ref.current,c.records);assert.ok(c.ref.current.every(d=>d.imageUrl));assert.ok(c.messages.length);assert.ok(c.notices.length);assert.equal(c.resumed.length,options.unsupported?0:1);
 }
});

test('actual page action retains the selected folder, requests writes in a fresh click, then saves the pinned page',async()=>{
 const c=controller(),order=[];let consent='prompt';c.root.queryPermission=async()=>consent;c.root.requestPermission=()=>{order.push('permission-click');consent='granted';return Promise.resolve(consent);};
 c.ctx.window.showDirectoryPicker=async options=>{assert.equal(options.mode,'read');order.push('select');return c.root;};
 await c.run();assert.equal(c.root.dirs.size,0);assert.equal(c.writes.length,0);assert.match(c.notices.at(-1),/允许写入并保存本页 2 款/);assert.ok(c.ctx.pageExportPending.current);assert.deepEqual(order,['select']);
 const saving=c.run(c.ctx.pageExportPending.current);assert.deepEqual(order,['select','permission-click'],'permission starts synchronously in the continuation click');await saving;
 assert.equal(c.root.dirs.size,1);assert.match([...c.root.dirs.keys()][0],/^\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}$/);assert.deepEqual([...c.root.dirs.values()][0].files.size,2);assert.equal(c.writes.length,1);assert.equal(c.ctx.pageExportPending.current,null);
});

test('picker refusal and AbortError during creation or cleanup retain their real phase instead of claiming user cancellation',async()=>{
 const cancelled=controller({cancel:true});await cancelled.run();assert.match(cancelled.notices.at(-1),/未取得保存文件夹.*AbortError/);assert.doesNotMatch(cancelled.notices.at(-1),/已取消保存/);
 const creating=controller();creating.root.getDirectoryHandle=async()=>{throw new DOMException('native filesystem stopped','AbortError');};await creating.run();assert.match(creating.notices.at(-1),/创建保存时间文件夹.*AbortError.*native filesystem stopped/);assert.equal(creating.writes.length,0);assert.equal(creating.ref.current,creating.records);
 const changed=controller();changed.root.queryPermission=async()=>'prompt';await changed.run();const pending=changed.ctx.pageExportPending.current;changed.ctx.history.items=[];await changed.run(pending);assert.equal(changed.root.dirs.size,0);assert.match(changed.notices.at(-1),/当前页或账号已变化/);
});
