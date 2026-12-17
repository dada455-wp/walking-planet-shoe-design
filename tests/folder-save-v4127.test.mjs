import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,stat,writeFile,readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {capturePageLeftImages,savePageLeftImages} from '../lib/page-left-export.ts';
import {fixtureOriginalPng} from './helpers/part-mask-fixture.mjs';
const bytes=fixtureOriginalPng('download'),url='data:image/png;base64,'+bytes.toString('base64');
const snapshot=capturePageLeftImages([{id:'a',name:'落日余温',imageUrl:url,views:[url],status:'ready',viewStatus:['ready']}]);
function realDirectory(path){return{name:path.split(/[\\/]/).at(-1),queryPermission:async()=> 'granted',async getDirectoryHandle(name,{create}){const dest=join(path,name);try{if(!(await stat(dest)).isDirectory())throw new DOMException('file','TypeMismatchError');}catch(e){if(e.code!=='ENOENT')throw e;if(!create)throw new DOMException('missing','NotFoundError');await mkdir(dest);}return realDirectory(dest);},async getFileHandle(name){const dest=join(path,name);return{async createWritable(){return{async write(blob){await writeFile(dest,new Uint8Array(await blob.arrayBuffer()));},async close(){}};},async getFile(){return new Blob([await readFile(dest)],{type:'image/png'});}};}};}
test('actual export routine creates a time folder and verified named original file on disk using the V4.120 save protocol',async()=>{
 const path=await mkdtemp(join(tmpdir(),'v4127-disk-')),stages=[],saved=await savePageLeftImages(realDirectory(path),snapshot,'2026-11-09_23-00-00',()=>{},fetch,{onStage:s=>stages.push(s)});
 assert.deepEqual(await readFile(join(path,saved.folderName,'落日余温.png')),bytes);assert.equal(saved.receipts[0].files[0].bytes,bytes.length);
 for(const stage of ['核对','创建保存时间文件夹','读取原图','创建图片','写入图片','完成文件保存','读回核对'])assert.ok(stages.some(s=>s.includes(stage)),stage);
});
test('denied folder permission, no folder handle and pending folder creation produce explicit errors and no cleanup receipt',async()=>{
 let createCalls=0;
 await assert.rejects(()=>savePageLeftImages({name:'denied',queryPermission:async()=> 'denied',getDirectoryHandle:async()=>{createCalls++;}},snapshot,'time'),/未允许写入/);assert.equal(createCalls,0);
 await assert.rejects(()=>savePageLeftImages(undefined,snapshot,'time'),/有效的保存文件夹/);
 const stages=[];await assert.rejects(()=>savePageLeftImages({name:'pending',getDirectoryHandle:()=>new Promise(()=>{})},snapshot,'time',()=>{},fetch,{timeoutMs:5,onStage:s=>stages.push(s)}),/创建保存时间文件夹超时.*未清理/);assert.deepEqual(stages,['正在创建保存时间文件夹']);
});
test('selected folder requiring write consent is granted only by its own permission API before file operations',async()=>{
 const order=[],root=realDirectory(await mkdtemp(join(tmpdir(),'v4127-consent-')));root.queryPermission=async()=> 'prompt';root.requestPermission=async()=>{order.push('consent');return'granted';};const original=root.getDirectoryHandle;root.getDirectoryHandle=async(...args)=>{order.push('directory');return original(...args);};
 const saved=await savePageLeftImages(root,snapshot,'time');assert.equal(order[0],'consent');assert.equal(saved.total,1);
});
