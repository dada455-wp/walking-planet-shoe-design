import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compileFunction} from 'node:vm';
import ts from 'typescript';
import * as joint from '../lib/joint-shoe-analysis.ts';
import * as classifier from '../lib/material-texture-classifier.ts';
import * as survey from '../lib/photo-material-survey.ts';
import * as masks from '../lib/part-mask.ts';
import * as manual from '../lib/manual-shoe-parts.ts';
import * as visible from '../lib/visible-material-regions.ts';
import {materialOriginalHash,materialMaskHash} from '../lib/material-learning-store.ts';

const width=80,height=60;
const rect=(x,y,w,h)=>masks.encodePartMask(Uint8Array.from({length:width*height},(_,i)=>Number(i%width>=x&&i%width<x+w&&Math.floor(i/width)>=y&&Math.floor(i/width)<y+h)),width,height);
const source=()=>new File(['current original '+Math.random()],'shoe.png');
const makeMap=async(original,patch={})=>({version:2,flow:'drawn-regions-v4127',sourceHash:await materialOriginalHash(original),width,height,viewId:'left_outer',parts:[{id:'macro_1',name:'实际像素候选',kind:'surface',surface:'midfoot',material:'unknown',mask:rect(10,10,60,40),points:[],candidate:true,confirmed:false,selected:false,...patch}]});
const js=ts.transpileModule(readFileSync(new URL('../lib/joint-shoe-analysis-client.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
function fixture({suggest=()=>({status:'ambiguous',candidates:[{material:'suede',support:.4}],evidence:[],reason:'跨鞋外观候选，不是物理材质确认'}),read,extract}={}){
 const reads=[],extracts=[];
 const pixels=new Uint8ClampedArray(width*height*4).fill(255);
 for(let y=8;y<52;y++)for(let x=5;x<75;x++){const at=(y*width+x)*4;pixels[at]=pixels[at+1]=pixels[at+2]=(x+y)%5?50:130;}
 const modules={
  './material-learning-client.ts':{loadBundledMaterialSamples:async()=>[],readMaterialOriginalPixels:async(...args)=>{reads.push(args);return read?read(...args):{pixels,width,height};},extractOriginalMaterialFeatures:async(...args)=>{extracts.push(args);return extract?extract(...args):{features:Array(60).fill(.1)};}},
  './material-learning-store.ts':{materialOriginalHash,materialMaskHash},
  './material-texture-classifier.ts':{...classifier,suggestMaterial:suggest},
  './photo-material-survey.ts':survey,'./joint-shoe-analysis.ts':joint,'./manual-shoe-parts.ts':manual,'./visible-material-regions.ts':visible,
 };
 const exports={};compileFunction(js,['require','exports','setTimeout','createImageBitmap'])(name=>{assert.ok(modules[name],name);return modules[name];},exports,setTimeout,async()=>({width,height,close(){}}));
 return{run:exports.analyzeJointShoePhoto,reads,extracts};
}
test('joint photo evidence uses the actual original and masks; a wrong cross-shoe candidate never grants design permission',async()=>{
 const file=source(),map=await makeMap(file),before=structuredClone(map),f=fixture();
 const {input,analysis}=await f.run(file,map,[]);
 assert.equal(f.reads[0][0],file);assert.equal(f.extracts[0][0],file);
 assert.deepEqual(f.extracts[0][1],map.parts[0].mask);
 assert.equal(input.observations.macro_1.maskHash,await joint.jointMaskHash(map.parts[0].mask));
 assert.equal(analysis.layerGraph.layers[0].material.status,'ambiguous');
 assert.equal(analysis.designTasks.length,0);assert.deepEqual(map,before);
 assert.equal(analysis.materials.length,7);assert.ok(analysis.coreChecks.some(row=>row.status==='unlocated-needs-review'));
});
test('same original and exact mask can reuse a reviewed material, while another mask or photo cannot',async()=>{
 const file=source(),map=await makeMap(file),sourceHash=map.sourceHash,maskHash=await materialMaskHash(map.parts[0].mask);
 const sample={id:'reviewed1',status:'active',featureVersion:classifier.MATERIAL_TEXTURE_VERSION,sourceHash,maskHash,material:'mesh',features:Array(60).fill(.1)};
 const f=fixture(),result=await f.run(file,map,[sample]);
 assert.equal(result.input.observations.macro_1.material.candidates[0].material,'mesh');
 assert.equal(result.analysis.layerGraph.layers[0].material.status,'initial-estimate');
 assert.equal(result.analysis.designTasks.length,0,'复用记忆不自动选择本稿参与');
 const other=await f.run(file,map,[{...sample,sourceHash:'b'.repeat(64)}]);
 assert.equal(other.input.observations.macro_1.material.candidates[0].material,'suede');
 const shifted=await f.run(file,{...map,parts:[{...map.parts[0],mask:rect(12,12,58,38)}]},[sample]);
 assert.equal(shifted.input.observations.macro_1.material.candidates[0].material,'suede');
});
test('joint photo-only stage works without fabricated parts and cancellation/mismatched original stops before an output is accepted',async()=>{
 const file=source(),f=fixture();
 const result=await f.run(file,undefined,[]);
 assert.equal(result.analysis.layerGraph.layers.length,0);assert.equal(result.analysis.designTasks.length,0);
 assert.equal(result.analysis.photoOverview.status,'available');
 const wrong=await makeMap(source());
 await assert.rejects(()=>f.run(file,wrong,[]),/不属于当前原鞋/);
 await assert.rejects(()=>f.run(file,undefined,[],{cancelled:()=>true}),/停止旧照片/);
});
test('confirmed selected material wins over prediction and no recognition call mutates a protected/retained record',async()=>{
 const file=source(),map=await makeMap(file,{candidate:false,confirmed:true,selected:true,material:'leather'}),f=fixture();
 const receipt={id:'explicit-material-review',status:'active',featureVersion:classifier.MATERIAL_TEXTURE_VERSION,sourceHash:map.sourceHash,maskHash:await materialMaskHash(map.parts[0].mask),material:'leather',features:Array(60).fill(.1)};
 const selected=await f.run(file,map,[receipt]);assert.equal(selected.analysis.designTasks[0].material,'leather');
 const retained={...map,parts:[{...map.parts[0],selected:false}]},before=structuredClone(retained);
 const result=await f.run(file,retained,[]);assert.deepEqual(retained,before);assert.equal(result.analysis.designTasks.length,0);
 assert.notEqual(result.analysis.layerGraph.layers[0].material.status,'user-confirmed');
 const protectedMap={...map,parts:[{...map.parts[0],kind:'collar',selected:false}]};
 const count=f.extracts.length;const locks=await f.run(file,protectedMap,[]);
 assert.equal(f.extracts.length,count);assert.equal(locks.analysis.layerGraph.layers[0].material.status,'protected');
});
