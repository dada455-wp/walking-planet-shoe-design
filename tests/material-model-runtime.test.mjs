import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { encodePartMask, decodePartMask } from '../lib/part-mask.ts';
import { MATERIAL_MODEL_VERSION, MATERIAL_MODEL_LABELS } from '../lib/material-model-types.ts';
import { MATERIAL_MODEL_MAX_SOURCE_PIXELS, selectMaterialModelPoints, materialModelContexts, materialModelWide, materialModelView, materialModelPatch, materialModelSample, materialModelPixels, combineMaterialContext, normalizeMaterialBlock, materialModelProbabilities, validateMaterialModelHead } from '../lib/material-model-core.ts';
const rect = (w,h,x0,y0,x1,y1) => encodePartMask(Uint8Array.from({length:w*h},(_,i)=>Number(i%w>=x0&&i%w<x1&&Math.floor(i/w)>=y0&&Math.floor(i/w)<y1)),w,h);
const sha = b => createHash('sha256').update(b).digest('hex');

test('6151x4101 original uses 1600 working mask without resizing native 224 crops',()=>{
  const w=6151,h=4101,mw=1600,mh=Math.round(h/w*mw),mask=rect(mw,mh,450,350,1000,650),bits=decodePartMask(mask);
  assert.ok(w*h<MATERIAL_MODEL_MAX_SOURCE_PIXELS);
  const picked=selectMaterialModelPoints(mask,w,h), contexts=materialModelContexts(w,h);
  assert.equal(picked.points.length,5); assert.ok(picked.interiorPoints>5);
  for(const p of picked.points){
    const sample=materialModelSample(p,contexts),[x0,y0,x1,y1]=sample.nativePatchBounds;
    assert.equal(sample.nativeCrop[2]-sample.nativeCrop[0],224);assert.equal(sample.nativeCrop[3]-sample.nativeCrop[1],224);
    assert.equal(x1-x0,14);assert.equal(y1-y0,14);assert.equal(p.native.scaleX,1);assert.equal(p.native.scaleY,1);
    for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++) assert.equal(bits[Math.floor((y+.5)/h*mh)*mw+Math.floor((x+.5)/w*mw)],1);
    assert.ok(p.center[0]>1000); // Coordinates are original pixels, not working-mask pixels.
    assert.ok(sample.wholePatchBounds[2]-sample.wholePatchBounds[0]>380);
  }
});
test('narrow mask cannot produce fabricated pure native patches',()=>{ assert.equal(selectMaterialModelPoints(rect(448,448,100,0,108,448),448,448).points.length,0); });
test('a one-pixel hole between all nine successful probes excludes that native patch',()=>{
  const bits=new Uint8Array(224*224).fill(1),baseline=selectMaterialModelPoints(encodePartMask(bits,224,224),224,224);
  assert.equal(baseline.interiorPoints,256);bits[4*224+4]=0;
  // The hole at (4,4) is absent from the floor(14*[.15,.5,.85]) probe grid.
  for(const x of [2,7,11])for(const y of [2,7,11])assert.equal(bits[y*224+x],1);
  const picked=selectMaterialModelPoints(encodePartMask(bits,224,224),224,224);
  assert.equal(picked.interiorPoints,255);assert.ok(picked.points.every(p=>p.nativePatch!==0));
  // The same guarantee must hold when a smaller working mask is mapped back
  // to source pixels: this cell hides a 2x2 source-pixel hole between probes.
  const working=new Uint8Array(224*224).fill(1),full=selectMaterialModelPoints(encodePartMask(working,224,224),448,448);
  working[2*224+2]=0;
  for(const x of [2.1,7,11.9])for(const y of [2.1,7,11.9])assert.equal(working[Math.floor(y/2)*224+Math.floor(x/2)],1);
  const mapped=selectMaterialModelPoints(encodePartMask(working,224,224),448,448);
  assert.equal(mapped.interiorPoints,full.interiorPoints-1);
  assert.ok(mapped.points.every(p=>p.native.id!=='native-0-0'||p.nativePatch!==0));
});
test('small holes hidden between probes in every patch yield insufficient detail',()=>{
  const bits=new Uint8Array(224*224).fill(1);
  for(let row=0;row<16;row++)for(let col=0;col<16;col++){
    const x0=col*14,y0=row*14;
    for(const x of [2,7,11])for(const y of [2,7,11])assert.equal(bits[(y0+y)*224+x0+x],1);
    for(let y=4;y<6;y++)for(let x=4;x<6;x++)bits[(y0+y)*224+x0+x]=0;
  }
  const picked=selectMaterialModelPoints(encodePartMask(bits,224,224),224,224);
  assert.equal(picked.interiorPoints,0);assert.equal(picked.points.length,0);
});
test('original and mask aspect mismatch fails before inference',()=>{assert.throws(()=>selectMaterialModelPoints(rect(448,448,0,0,448,448),900,448),/比例/);});
test('no local upscaling or unbounded original decoding',()=>{ assert.equal(selectMaterialModelPoints(rect(200,200,0,0,200,200),200,200).points.length,0);assert.equal(selectMaterialModelPoints(rect(100,100,0,0,100,100),8192,8192).points.length,0); });
test('native tensor preserves exact source pixels including alpha flattened to white',()=>{
  const w=300,h=280,rgba=new Uint8Array(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++){let i=(y*w+x)*4;rgba.set([x%256,y%256,17,(x+y)%2?255:0],i);}
  const view=materialModelView('native',[30,20,254,244]),pixels=materialModelPixels(rgba,w,h,view),mean=[.485,.456,.406],std=[.229,.224,.225];
  for(const [x,y]of[[0,0],[100,80],[223,223]])for(let c=0;c<3;c++){const i=((y+20)*w+x+30)*4,a=rgba[i+3],value=Math.round((rgba[i+c]*a+255*(255-a))/255),expected=(value/255-mean[c])/std[c];assert.ok(Math.abs(pixels[c*224*224+y*224+x]-expected)<2e-7);}
});
test('whole/wide mapping has deterministic crop edge preference and 14-cell grid',()=>{
 const c=materialModelContexts(1000,600);assert.deepEqual(c.wide[0].crop,[0,0,650,390]);
 assert.equal(materialModelWide([700,400],c).id,'wide-br');assert.equal(materialModelWide([500,300],c).id,'wide-tl');
 const view=c.whole,p=materialModelPatch(view,[500,300]);assert.equal(p.index,8*16+8);assert.ok(p.bounds[0]<=500&&p.bounds[2]>500);assert.ok(p.bounds[1]<=300&&p.bounds[3]>300);
});
test('three blocks are L2 normalized separately and then together',()=>{
 const a=new Float32Array(384),b=new Float32Array(384),c=new Float32Array(384);a[0]=10;b[10]=.2;c[100]=-8;const x=combineMaterialContext(a,b,c);
 assert.ok(Math.abs(x.reduce((s,v)=>s+v*v,0)-1)<1e-6);for(const offset of [0,384,768])assert.ok(Math.abs(x.subarray(offset,offset+384).reduce((s,v)=>s+v*v,0)-1/3)<1e-6);
 assert.throws(()=>normalizeMaterialBlock([NaN]),/无效/);
});
test('shipping head preserves every frozen double weight and raw broad material labels',async()=>{
 const manifest=JSON.parse(await fs.readFile(new URL('../public/models/material-dino-v5/manifest.json',import.meta.url)));
 const bytes=await fs.readFile(new URL('../public/models/material-dino-v5/head.json',import.meta.url)),head=JSON.parse(bytes);validateMaterialModelHead(head);
 assert.equal(bytes.length,manifest.head.bytes);assert.equal(sha(bytes),manifest.head.sha256);assert.deepEqual(head.classes,MATERIAL_MODEL_LABELS);assert.equal(head.version,MATERIAL_MODEL_VERSION);
 assert.ok(!head.classes.includes('synthetic-leather'));assert.ok(!head.classes.includes('silicone'));
 const x=combineMaterialContext(new Float32Array(384).fill(1),new Float32Array(384).fill(2),new Float32Array(384).fill(3)),p=materialModelProbabilities(head,x);
 assert.ok(p.every(Number.isFinite));assert.ok(Math.abs(p.reduce((s,v)=>s+v,0)-1)<1e-12);
 assert.throws(()=>validateMaterialModelHead({...head,dim:384}),/版本/);
});
test('shipping assets are pinned, contain no source photographs or machine paths',async()=>{
 const base=new URL('../public/models/material-dino-v5/',import.meta.url),m=JSON.parse(await fs.readFile(new URL('manifest.json',base)));
 for(const a of m.assets){const b=await fs.readFile(new URL(a.file,base));assert.equal(b.length,a.bytes);assert.equal(sha(b),a.sha256);}
 assert.equal(m.model.bytes,24451943);assert.ok(m.model.bytes<25*1024*1024);assert.equal(m.limitations.mustConfirm,true);assert.equal(m.limitations.changesDesignPermission,false);
 for(const f of ['manifest.json','head.json','config.json','preprocessor_config.json'])assert.doesNotMatch(await fs.readFile(new URL(f,base),'utf8'),/(?:^|["\s])[A-Z]:[\\/]|sourcePath|inputPath|imageData/i);
});
test('client binds original/mask hashes, rejects stale mismatches, cancels and never writes',async()=>{
 const {materialOriginalHash,materialMaskHash}=await import('../lib/material-learning-store.ts');
 const {suggestOriginalMaterialModel}=await import('../lib/material-model-client.ts');
 const previous=globalThis.Worker,workers=[],requests=[],requestWaiters=new Map(),inflight=[],controllers=[];
 class FakeWorker {
   constructor(url){this.url=url;this.messages=[];workers.push(this);}
   postMessage(m){
     this.messages.push(m);
     if(m.action!=='suggest')return;
     requests.push(m);const waiter=requestWaiters.get(requests.length);
     if(waiter){requestWaiters.delete(requests.length);clearTimeout(waiter.timer);waiter.resolve(m);}
   }
   terminate(){this.terminated=true;}
 }
 const original=new File(['real-file-test'],'shoe.png',{type:'image/png'}),mask=rect(224,224,0,0,224,224),sourceHash=await materialOriginalHash(original),maskHash=await materialMaskHash(mask);
 const result={version:MATERIAL_MODEL_VERSION,status:'draft',sourceHash,maskHash,modelHash:'a'.repeat(64),headHash:'b'.repeat(64),rawCandidates:MATERIAL_MODEL_LABELS.map(label=>({label,score:.125})),quality:{usable:true,sourceWidth:224,sourceHeight:224,maskWidth:224,maskHeight:224,sampledPoints:1,interiorPoints:1},samples:[{center:[7,7],nativeCrop:[0,0,224,224],nativePatchBounds:[0,0,14,14],wideCrop:[0,0,224,224],widePatchBounds:[0,0,14,14],wholePatchBounds:[0,0,14,14]}],uncalibrated:true,reason:'draft'};
 // Hashes complete on a real asynchronous queue. Observe postMessage itself,
 // rather than assuming a fixed number of event-loop turns means it finished.
 const waitRequest=n=>requests[n-1]?Promise.resolve(requests[n-1]):new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>{requestWaiters.delete(n);reject(Error(`Worker request ${n} was not posted within 10 seconds`));},10_000);
   requestWaiters.set(n,{resolve,reject,timer});
 });
 const start=(region=mask,controller=new AbortController())=>{
   controllers.push(controller);const promise=suggestOriginalMaterialModel(original,region,{signal:controller.signal});
   inflight.push(promise);promise.catch(()=>{});return promise;
 };
 globalThis.Worker=FakeWorker;
 try {
   const pre=new AbortController();pre.abort();await assert.rejects(start(mask,pre),{name:'AbortError'});assert.equal(workers.length,0);
   const p=start();const q=await waitRequest(1);assert.equal(q.sourceHash,sourceHash);assert.equal(q.maskHash,maskHash);workers[0].onmessage({data:{id:q.id,result}});assert.equal((await p).status,'draft');
   const wrong=start(),qw=await waitRequest(2);workers[0].onmessage({data:{id:qw.id,result:{...result,sourceHash:'f'.repeat(64)}}});await assert.rejects(wrong,/不对应/);
   const controller=new AbortController(),cancelled=start(mask,controller),qc=await waitRequest(3);controller.abort();await assert.rejects(cancelled,{name:'AbortError'});workers[0].onmessage({data:{id:qc.id,result}});assert.ok(workers[0].messages.some(m=>m.action==='cancel'&&m.id===qc.id));
   const invalid=start(),qi=await waitRequest(4);workers[0].onmessage({data:{id:qi.id,result:{...result,samples:[{...result.samples[0],nativePatchBounds:[0,0,500,14]}]}}});await assert.rejects(invalid,/不对应/);
   const mutable=structuredClone(mask),snapshot=start(mutable);mutable.runs=[224*224];const qs=await waitRequest(5);assert.deepEqual(qs.mask,mask);assert.equal(qs.maskHash,maskHash);let settled=false;snapshot.then(()=>{settled=true;},()=>{});workers[0].onmessage({data:{id:qc.id,result}});await Promise.resolve();assert.equal(settled,false);workers[0].onmessage({data:{id:qs.id,result}});await snapshot;
   const failed=start(),qf=await waitRequest(6);workers[0].onmessage({data:{id:qf.id,error:'missing weight'}});await assert.rejects(failed,/missing weight/);
 } finally {
   for(const controller of controllers)controller.abort();
   await Promise.allSettled(inflight);
   for(const w of workers)w.onerror?.({message:'end test'});
   for(const waiter of requestWaiters.values()){clearTimeout(waiter.timer);waiter.reject(Error('Test fixture closed'));}
   requestWaiters.clear();globalThis.Worker=previous;
 }
});
