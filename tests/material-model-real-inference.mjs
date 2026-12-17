// Explicit integration check; run manually with a local teacher annotation and output path.
// No source photos or generated evidence are copied into the website's public assets.
import fs from 'node:fs/promises';
import { realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { Dinov2Model, Tensor, env } from '@huggingface/transformers';
import { selectMaterialModelPoints, materialModelContexts, materialModelWide, materialModelPatch, materialModelPixels, materialModelSample, combineMaterialContext, materialModelProbabilities, validateMaterialModelHead } from '../lib/material-model-core.ts';
const args=Object.fromEntries(process.argv.slice(2).reduce((a,v,i,s)=>i%2?a:[...a,[v.replace(/^--/,''),s[i+1]]],[]));
if(!args.annotation||!args.out) throw Error('Usage: node --experimental-strip-types tests/material-model-real-inference.mjs --annotation LOCAL_JSON --region REGION_ID --out LOCAL_JSON [--frozen-head LOCAL_JSON]');
const require=createRequire(realpathSync(fileURLToPath(new URL('../node_modules/@huggingface/transformers/package.json',import.meta.url)))),sharp=require('sharp');
const sha=b=>createHash('sha256').update(b).digest('hex'),json=async p=>JSON.parse((await fs.readFile(p,'utf8')).replace(/^\uFEFF/,''));
const annotation=await json(args.annotation),region=annotation.regions.find(r=>r.id===args.region)||annotation.regions.find(r=>r.mask),sourceBytes=await fs.readFile(annotation.sourcePath);
assert.equal(sha(sourceBytes),annotation.sourceHash);
const {data:rgba,info}=await sharp(sourceBytes).flatten({background:'#fff'}).toColourspace('srgb').ensureAlpha().raw().toBuffer({resolveWithObject:true});
assert.equal(info.width,annotation.width);assert.equal(info.height,annotation.height);
const picked=selectMaterialModelPoints(region.mask,info.width,info.height);assert.equal(picked.points.length,5);
const modelDir=fileURLToPath(new URL('../public/models/material-dino-v5/',import.meta.url)),manifest=await json(modelDir+'manifest.json'),head=await json(modelDir+'head.json');validateMaterialModelHead(head);
assert.equal(sha(await fs.readFile(modelDir+manifest.model.file)),manifest.model.sha256);
if(args['frozen-head']) {const frozen=await json(args['frozen-head']);assert.deepEqual(head.weights,frozen.weights);assert.deepEqual(head.classes,frozen.classes);assert.deepEqual(head.active,frozen.active);}
env.allowRemoteModels=false;env.allowLocalModels=true;env.useBrowserCache=false;
const start=performance.now(),model=await Dinov2Model.from_pretrained(modelDir,{local_files_only:true,dtype:'q8',device:'cpu',session_options:{intraOpNumThreads:2,interOpNumThreads:1,executionMode:'sequential',graphOptimizationLevel:'all'}}),loadMs=performance.now()-start;
const contexts=materialModelContexts(info.width,info.height),cache=new Map(),viewRecords=[];
const cosine=(a,b)=>{let aa=0,bb=0,ab=0;for(let i=0;i<a.length;i++){aa+=a[i]*a[i];bb+=b[i]*b[i];ab+=a[i]*b[i];}return ab/Math.sqrt(aa*bb);};
async function referencePixels(view){
 const [x,y,x1,y1]=view.crop,rgb=await sharp(sourceBytes).flatten({background:{r:255,g:255,b:255}}).toColourspace('srgb').extract({left:x,top:y,width:x1-x,height:y1-y}).resize(view.resizedWidth,view.resizedHeight,{fit:'fill',kernel:'cubic'}).extend({left:view.padLeft,right:224-view.resizedWidth-view.padLeft,top:view.padTop,bottom:224-view.resizedHeight-view.padTop,background:{r:124,g:116,b:104}}).removeAlpha().raw().toBuffer();
 const t=new Float32Array(224*224*3),mean=[.485,.456,.406],std=[.229,.224,.225];for(let i=0;i<224*224;i++)for(let c=0;c<3;c++)t[c*224*224+i]=(rgb[i*3+c]*(1/255)-mean[c])/std[c];return t;
}
async function infer(t){const input=new Tensor('float32',t,[1,3,224,224]);let result;try{result=await model({pixel_values:input});assert.deepEqual(result.last_hidden_state.dims,[1,257,384]);return Float32Array.from(result.last_hidden_state.data.slice(384));}finally{input.dispose();for(const v of Object.values(result||{}))if(v instanceof Tensor)v.dispose();}}
async function pair(view){
 if(cache.has(view.id))return cache.get(view.id);
 const started=performance.now(),browserPixels=materialModelPixels(rgba,info.width,info.height,view),sharpPixels=await referencePixels(view);
 let byteAbsSum=0,byteMax=0;for(let c=0;c<3;c++)for(let i=0;i<224*224;i++){const delta=Math.abs(browserPixels[c*224*224+i]-sharpPixels[c*224*224+i])*[.229,.224,.225][c]*255;byteAbsSum+=delta;byteMax=Math.max(byteMax,delta);}
 const current=await infer(browserPixels),reference=await infer(sharpPixels),entry={current,reference};cache.set(view.id,entry);
 viewRecords.push({view:view.id,crop:view.crop,inputShape:[1,3,224,224],outputShape:[1,257,384],denseShape:[256,384],meanByteEquivalentDifference:byteAbsSum/browserPixels.length,maxByteEquivalentDifference:byteMax,denseFeatureCosine:cosine(current,reference),elapsedMs:performance.now()-started});return entry;
}
const pointRecords=[],currentSum=new Float64Array(8),referenceSum=new Float64Array(8);
try{
 for(const point of picked.points){
  const wideView=materialModelWide(point.center,contexts),local=await pair(point.native),wide=await pair(wideView),whole=await pair(contexts.whole),block=(v,i)=>v.subarray(i*384,(i+1)*384),wi=materialModelPatch(wideView,point.center).index,hi=materialModelPatch(contexts.whole,point.center).index;
  const current=combineMaterialContext(block(local.current,point.nativePatch),block(wide.current,wi),block(whole.current,hi)),reference=combineMaterialContext(block(local.reference,point.nativePatch),block(wide.reference,wi),block(whole.reference,hi)),cp=materialModelProbabilities(head,current),rp=materialModelProbabilities(head,reference);
  cp.forEach((v,i)=>{currentSum[i]+=v;referenceSum[i]+=rp[i];});
  pointRecords.push({...materialModelSample(point,contexts),contextFeatureCosine:cosine(current,reference),maxRawScoreDifference:Math.max(...cp.map((v,i)=>Math.abs(v-rp[i]))),currentRawScores:cp,trainingPreprocessRawScores:rp});
 }
}finally{await model.dispose();}
const n=pointRecords.length,current=Array.from(currentSum,v=>v/n),reference=Array.from(referenceSum,v=>v/n),report={version:manifest.version,test:'real-original-and-real-q8-weights-node-cpu-preprocessing-compatibility',sourceHash:annotation.sourceHash,modelHash:manifest.model.sha256,headHash:manifest.head.sha256,sourceWidth:info.width,sourceHeight:info.height,regionId:region.id,selectedPoints:n,interiorCandidates:picked.interiorPoints,loadMs,totalMs:performance.now()-start,peakRssMiB:process.resourceUsage().maxRSS/1024,views:viewRecords,points:pointRecords,classes:head.classes,meanCurrentRawScores:current,meanTrainingPreprocessRawScores:reference,maxMeanRawScoreDifference:Math.max(...current.map((v,i)=>Math.abs(v-reference[i]))),meaning:'Technical numeric compatibility only. Both inputs use the same CPU q8 backend; actual browser WASM is verified separately. Not a material accuracy score or blind test.',coordinateLimit:'Source is decoded stored PNG pixels. Browser JPEG EXIF orientation follows browser-decoded image coordinates; this test does not validate rotated JPEG training equivalence.'};
await fs.mkdir(dirname(args.out),{recursive:true});await fs.writeFile(args.out,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({out:args.out,selectedPoints:n,totalMs:report.totalMs,peakRssMiB:report.peakRssMiB,contextCosines:pointRecords.map(p=>p.contextFeatureCosine),maxMeanRawScoreDifference:report.maxMeanRawScoreDifference,views:viewRecords.map(v=>({id:v.view,cos:v.denseFeatureCosine,meanByteDifference:v.meanByteEquivalentDifference,maxByteDifference:v.maxByteEquivalentDifference}))}));
