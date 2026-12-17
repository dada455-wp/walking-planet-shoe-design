import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compileFunction} from 'node:vm';
import ts from 'typescript';
import {createExportDirectory} from '../lib/design-export.ts';
import {leftExportFolderName} from '../lib/page-left-export.ts';
const source=readFileSync(new URL('../components/save-access-check.tsx',import.meta.url),'utf8'),ast=ts.createSourceFile('check.tsx',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX),names=['pickerContext','failure','chooseFolder','allowWrites','saveTestFile'],declarations=[];
const visit=node=>{if(ts.isFunctionDeclaration(node)&&names.includes(node.name?.text))declarations.push(node.getText(ast));ts.forEachChild(node,visit);};visit(ast);
const code=ts.transpileModule(declarations.join('\n'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
function controller(picker){
 const events=[],state={},ctx={directory:{current:null},busy:{current:false},permission:'granted',window:{location:{origin:'https://same-site.invalid'},isSecureContext:true,showDirectoryPicker:picker},document:{hasFocus:()=>true,visibilityState:'visible'},navigator:{userActivation:{isActive:true}},createExportDirectory,leftExportFolderName};ctx.window.top=ctx.window;
 for(const name of ['Folder','Permission','Result','Report'])ctx['set'+name]=value=>{events.push(name);state[name]=typeof value==='function'?value(state[name]||{}):value;};
 return{ctx,state,events,...compileFunction(code+';return {chooseFolder,allowWrites,saveTestFile};',Object.keys(ctx))(...Object.values(ctx))};
}
test('plain directory picker starts in the click before any UI update; a pending picker does not disable its anchor',async()=>{
 let resolve,args,started=false;const c=controller((...values)=>{started=true;args=values;return new Promise(ok=>resolve=ok);});
 const pending=c.chooseFolder();assert.equal(started,true);assert.deepEqual(args,[]);assert.deepEqual(c.events,[]);assert.equal(c.ctx.busy.current,true);
 const root={name:'保存测试'};resolve(root);await pending;assert.equal(c.ctx.directory.current,root);assert.match(c.state.Result,/第1步通过/);assert.equal(c.state.Report.topLevel,true);assert.equal(c.ctx.busy.current,false);
});
test('native AbortError retains the actual stage and cannot grant permission or write files',async()=>{
 const c=controller(async()=>{throw new DOMException('The user aborted a request.','AbortError');});await c.chooseFolder();assert.match(c.state.Result,/第1步.*AbortError.*尚未开始写入/);assert.equal(c.ctx.directory.current,null);assert.equal(c.state.Permission,'unknown');assert.equal(c.ctx.busy.current,false);
});
test('permission starts in a separate click; the check creates and verifies only its own dated text file',async()=>{
 const dirs=new Map(),files=new Map(),order=[];let saved;
 const destination={async getFileHandle(name){assert.equal(name,'保存测试.txt');return{async createWritable(){return{async write(blob){order.push('write');saved=blob;},async close(){order.push('close');files.set(name,saved);}};},async getFile(){order.push('readback');return files.get(name);}};}};
 const root={name:'保存测试',requestPermission(){order.push('permission');return Promise.resolve('granted');},async getDirectoryHandle(name,{create}){assert.match(name,/^保存检查_\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}$/);if(!create)throw new DOMException('','NotFoundError');dirs.set(name,destination);return destination;}};
 const c=controller(async()=>root);await c.chooseFolder();const permitting=c.allowWrites();assert.deepEqual(order,['permission']);await permitting;await c.saveTestFile();assert.deepEqual(order,['permission','write','close','readback']);assert.equal(dirs.size,1);assert.equal(files.size,1);assert.match(await saved.text(),/不含设计稿/);assert.equal(c.state.Report.stage,'saved-and-verified');assert.match(c.state.Result,/读回核对成功/);
});
