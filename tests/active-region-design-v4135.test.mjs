import test from 'node:test';
import assert from 'node:assert/strict';
import {workflow,makeOriginals,modules,programs,createRouteFixture} from './helpers/design-workflow-fixture.mjs';
import {encodePartMask} from '../lib/part-mask.ts';
import {compareSelectedRegionPixels,reviewSelectedRegionImage} from '../lib/selected-region-review.ts';
const w=80,h=60;
const rect=(x0,y0,x1,y1)=>encodePartMask(Uint8Array.from({length:w*h},(_,i)=>i%w>=x0&&i%w<x1&&Math.floor(i/w)>=y0&&Math.floor(i/w)<y1?1:0),w,h);
function map(hash='a'.repeat(64)){return {version:2,flow:'drawn-regions-v4127',sourceHash:hash,width:w,height:h,viewId:'left_outer',parts:[['upper','midfoot','synthetic',rect(12,15,68,27)],['wall','sidewall','foam',rect(12,34,68,46)]].map(([id,surface,material,mask])=>({id,name:id,kind:'surface',surface,material,mask,points:[],selected:true,confirmed:true}))};}
async function planned(){const originals=makeOriginals(),parts=map(await modules.analysisSha256(await originals[0].file.arrayBuffer()));parts.width=40;parts.height=30;parts.parts.forEach((p,i)=>{p.mask=encodePartMask(Uint8Array.from({length:1200},(_,n)=>n%40>=6&&n%40<34&&Math.floor(n/40)>=(i?17:7)&&Math.floor(n/40)<(i?23:13)?1:0),40,30);});return workflow({numberedRevision:135,count:1,originals,originalPartMap:parts,surfaces:['logo'],uiDefaults:true,automaticDesignMix:false,referencePrograms:programs.filter(p=>p.id==='sidewall-frieze-figure'),includeEstablishedMethods:false,programOnly:true});}
async function send(call,patch,transport='prepare-direct'){
 const route=createRouteFixture(),body=new FormData();for(const[k,v]of Object.entries({...call.fields,transport,imageCount:String(call.files.length),relayBaseUrl:'https://fixture.invalid/v1',relayApiKey:'fixture',...patch}))body.append(k,String(v));for(const f of call.files)body.append('images',f);
 return {route,response:await route.POST(new Request('https://fixture.invalid/api/design',{method:'POST',body}))};
}
test('the exact passive upper-volume source now yields a mandatory real drawing action for both chosen regions through both transports',async()=>{
 const source=programs.find(p=>p.id==='sidewall-frieze-figure');assert.match(source.grammar.find(g=>g.id==='upper-volume-answer').instruction,/上方由原结构/);
 const r=await planned();assert.equal(r.calls.length,1,r.messages.join(';'));const c=r.calls[0];assert.equal(c.prepareStatus,200);assert.equal(c.relayStatus,200);assert.equal(c.prompt,c.outboundPrompt);
 assert.equal(c.fields.clientBuild,'V4.135');assert.match(c.prompt,/^LOCKED_RULEBOOK R10/);assert.doesNotMatch(c.prompt,/上方由原结构或已批准完整带体量作回应|以较低对比、较低密度或不同尺度响应/);
 const plan=JSON.parse(c.fields.partExecutionPlan);assert.equal(plan.version,'numbered-actions-v4135');assert.equal(plan.regions.length,2);
 for(const id of new Set(plan.regions.map(p=>p.actionLayerId)))assert.equal(c.prompt.split('ACTIVE_REGION_LAYER_V1 '+id+'：').length,2);
 assert.equal(c.networkRequests.length,1);assert.ok(r.drafts[0].regionImageReview.regions.every(r=>r.status==='uncertain'),'mock pixels must not be called verified');
});
test('dropping an actual action while keeping all typed layer IDs, or restoring the passive source clause, is rejected before either transport spends',async()=>{
 const r=await planned(),c=r.calls[0],plan=JSON.parse(c.fields.partExecutionPlan),id=plan.regions[0].actionLayerId;
 for(const transport of ['prepare-direct','relay'])for(const styleDirective of [c.fields.styleDirective.replace('ACTIVE_REGION_LAYER_V1 '+id+'：','removed-action：'),c.fields.styleDirective+'；上方由原结构或已批准完整带体量作回应']){
  const {response,route}=await send(c,{styleDirective},transport);assert.equal(response.status,400);assert.equal(route.outbound.length,0);
 }
});
test('saved V4.134 retains its old receipt and R9 boundary instead of requiring new action markers',async()=>{
 const r=await planned(),c=r.calls[0],parts=JSON.parse(c.fields.originalPartMap),component=JSON.parse(c.fields.originalComponentPlan),old=modules.compilePartExecution(parts,component);
 const {response}=await send(c,{clientBuild:'V4.134',masterRequestKind:'saved-retry',partExecutionPlan:JSON.stringify(old),styleDirective:c.fields.styleDirective.replaceAll('ACTIVE_REGION_LAYER_V1 ','HISTORICAL_LAYER ')});assert.equal(response.status,200);assert.match((await response.json()).prompt,/^LOCKED_RULEBOOK R9/);
});
function frame(){const a=new Uint8ClampedArray(w*h*4);for(let i=0;i<w*h;i++){const inside=i%w>=6&&i%w<74&&Math.floor(i/w)>=8&&Math.floor(i/w)<52;a.set(inside?[55,60,65,255]:[255,255,255,255],i*4);}return a;}
function paint(a,box,color){for(let y=box[1];y<box[3];y++)for(let x=box[0];x<box[2];x++)a.set([...color,255],(y*w+x)*4);return a;}
test('one-zone-only results are flagged in either direction; both-zone changes remain evidence rather than automatic design acceptance',()=>{
 const a=frame();for(const first of [true,false]){const b=paint(a.slice(),first?[12,15,68,27]:[12,34,68,46],[180,50,90]);const r=compareSelectedRegionPixels(a,b,w,h,map());assert.deepEqual(r.regions.map(r=>r.status),first?['change-detected','no-visible-change']:['no-visible-change','change-detected']);}
 const both=paint(paint(a.slice(),[12,15,68,27],[150,80,70]),[12,34,68,46],[45,140,160]);assert.ok(compareSelectedRegionPixels(a,both,w,h,map()).regions.every(r=>r.status==='change-detected'));
});
test('unaligned images, large global recolor and tiny regions become uncertain; small lighting shift is not counted as design',()=>{
 const a=frame(),shifted=new Uint8ClampedArray(a.length).fill(255);for(let y=0;y<h;y++)for(let x=0;x<w-3;x++)shifted.set(a.slice((y*w+x)*4,(y*w+x+1)*4),(y*w+x+3)*4);
 assert.ok(compareSelectedRegionPixels(a,shifted,w,h,map()).regions.every(r=>r.status==='uncertain'));
 const recolored=a.map((v,i)=>i%4!==3&&v<200?v+35:v);assert.ok(compareSelectedRegionPixels(a,recolored,w,h,map()).regions.every(r=>r.status==='uncertain'));
 const lighting=a.map((v,i)=>i%4!==3&&v<200?v+7:v);assert.ok(compareSelectedRegionPixels(a,lighting,w,h,map()).regions.every(r=>r.status==='no-visible-change'));
 const small=map();small.parts[0].mask=rect(12,15,16,18);assert.equal(compareSelectedRegionPixels(a,a,w,h,small).regions[0].status,'uncertain');
});
test('pixel-read failure is explicitly uncertain without any image-generation or analysis endpoint call',async()=>{
 const old=globalThis.fetch;let calls=0;globalThis.fetch=async url=>{calls++;assert.equal(url,'data:fixture');throw Error('decode failed');};try{const r=await reviewSelectedRegionImage(new File(['original'],'original.png'),'data:fixture',map());assert.equal(calls,1);assert.ok(r.regions.every(r=>r.status==='uncertain'));}finally{globalThis.fetch=old;}
});
test('the actual page stores and announces an omitted-region warning without triggering another image call',async()=>{
 const originals=makeOriginals(),parts=map(await modules.analysisSha256(await originals[0].file.arrayBuffer()));parts.width=40;parts.height=30;parts.parts.forEach((p,i)=>{p.mask=encodePartMask(Uint8Array.from({length:1200},(_,n)=>n%40>=6&&n%40<34&&Math.floor(n/40)>=(i?17:7)&&Math.floor(n/40)<(i?23:13)?1:0),40,30);});
 const regionReviewResult={version:1,sourceHash:parts.sourceHash,regions:[{partId:'upper',number:1,status:'change-detected',reason:'synthetic changed pixels'},{partId:'wall',number:2,status:'no-visible-change',reason:'synthetic unchanged pixels'}]};
 const r=await workflow({count:1,generationKind:'batch',originals,originalPartMap:parts,surfaces:[],uiDefaults:true,automaticDesignMix:false,regionReviewResult});assert.equal(r.calls.length,1,r.messages.join(';'));assert.equal(r.calls[0].networkRequests.length,1);assert.deepEqual(r.drafts[0].regionImageReview,regionReviewResult);assert.ok(r.messages.some(s=>s.includes('疑似未落实')));assert.ok(r.drafts[0].imageUrl,'retain output for inspection');
});
