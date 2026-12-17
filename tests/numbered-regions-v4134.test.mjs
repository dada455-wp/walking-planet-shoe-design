import test from 'node:test';
import assert from 'node:assert/strict';
import {workflow,makeOriginals,modules,createRouteFixture} from './helpers/design-workflow-fixture.mjs';
import {encodePartMask,combinePartMasks,maskArea,decodePartMask} from '../lib/part-mask.ts';
import {partDetailCropRegions,selectedPartMask,manualPartDetailGuide} from '../lib/manual-shoe-parts.ts';
import {compileConcreteSurfaceExecution} from '../lib/concrete-surface-execution.ts';
const rect=(x0,y0,x1,y1)=>encodePartMask(Uint8Array.from({length:1200},(_,i)=>i%40>=x0&&i%40<x1&&Math.floor(i/40)>=y0&&Math.floor(i/40)<y1?1:0),40,30);
async function fixture(logo=false){
 const originals=makeOriginals(),hole=rect(18,21,21,23),wall=combinePartMasks([rect(2,20,38,25),hole],'subtract');
 const map={version:2,flow:'drawn-regions-v4127',sourceHash:await modules.analysisSha256(await originals[0].file.arrayBuffer()),width:40,height:30,viewId:'left_outer',parts:[['upper','midfoot','leather',rect(3,9,37,18)],['wall','sidewall','foam',wall]].map(([id,surface,material,mask])=>({id,name:id,kind:'surface',surface,material,mask,selected:true,confirmed:true,points:[]}))};
 return {map,originals,result:await workflow({numberedRevision:135,count:2,originals,originalPartMap:map,surfaces:logo?['logo']:[],intent:logo?'Logo渐变':'',uiDefaults:true,automaticDesignMix:false,requestedLaceTreatment:'original'})};
}
async function send(call,patch,transport){
 const route=createRouteFixture(),body=new FormData();
 for(const[k,v]of Object.entries({...call.fields,transport,imageCount:String(call.files.length),relayBaseUrl:'https://fixture.invalid/v1',relayApiKey:'fixture',...patch}))if(v!==null)body.append(k,String(v));
 for(const file of call.files)body.append('images',file);
 const response=await route.POST(new Request('https://fixture.invalid/api/design',{method:'POST',body}));return {response,route};
}
test('upper and numbered foam sidewall both reach real evidence adapter and both transports, with independent Logo permission retained',async()=>{
 for(const logo of [false,true]){
  const {map,result}=await fixture(logo);assert.equal(result.calls.length,2,result.messages.join(';'));
  for(const call of result.calls){
   assert.equal(call.prepareStatus,200);assert.equal(call.relayStatus,200);assert.equal(call.prompt,call.outboundPrompt);assert.equal(call.fields.clientBuild,'V4.135');assert.match(call.prompt,/^LOCKED_RULEBOOK R10/);
   const execution=JSON.parse(call.fields.partExecutionPlan),component=JSON.parse(call.fields.originalComponentPlan);
   assert.deepEqual(execution.regions.map(r=>[r.partId,r.number]),[['upper',1],['wall',2]]);assert.deepEqual(execution.regions[1].colors,component.sidewall.colors);
   assert.match(execution.regions[1].coverage,/只相对本编号可绘范围/);assert.match(call.prompt,/编号#2具体任务：用色=/);assert.match(call.prompt,/非接地中底为编号#2/);assert.match(call.prompt,/下方、周围未选外底仍全部保持原鞋/);
   assert.deepEqual(JSON.parse(call.fields.partCropManifest),partDetailCropRegions(map));assert.equal(call.files.at(-1).name,'target-numbered-part-crops.png');assert.equal(JSON.parse(call.fields.imageRoles).at(-1),'TARGET_PART_MAP');
   assert.equal(call.outbound.has('mask'),!logo);assert.equal(call.networkRequests.length,1,'no extra image call');if(logo)assert.match(call.prompt,/PART_GUIDE_WITH_INDEPENDENT_ACTIONS_V1/);
   assert.ok(execution.regions.every(r=>r.review==='pending-image-review'));assert.equal(execution.regions[1].colors.length>0,true);
  }
 }
});
test('missing region, changed color, number or magnified crop bindings fail before either image transport spends',async()=>{
 const {result}=await fixture(),call=result.calls[0],plan=JSON.parse(call.fields.partExecutionPlan),crops=JSON.parse(call.fields.partCropManifest);
 const omitted=structuredClone(plan);omitted.regions.pop();const recolored=structuredClone(plan);recolored.regions[1].colors=['wrong'];const numbered=structuredClone(plan);numbered.regions[1].number=1;const cropped=structuredClone(crops);cropped[1].y=0;
 for(const transport of ['prepare-direct','relay'])for(const patch of [{partExecutionPlan:null},{partExecutionPlan:JSON.stringify(omitted)},{partExecutionPlan:JSON.stringify(recolored)},{partExecutionPlan:JSON.stringify(numbered)},{partGuideVersion:null},{partCropManifest:JSON.stringify(cropped)}]){
  const {response,route}=await send(call,patch,transport);assert.equal(response.status,400);assert.equal(route.outbound.length,0);
 }
});
test('different shoes may carry multiple materials and linked or independent regions without transferring mesh restrictions to solid panels',async()=>{
 const {map,originals}=await fixture();
 map.parts[0].mask=rect(3,9,18,18);map.parts[0].designGroup='整片色面';
 map.parts.push({...map.parts[0],id:'mesh',name:'网布区',material:'mesh',mask:rect(21,9,36,18),designMode:'independent',designNote:'局部稀疏小圆点'}, {...map.parts[0],id:'heel',name:'后跟覆件',surface:'heel',material:'film',mask:rect(28,3,38,8),designGroup:'整片色面'});
 const result=await workflow({count:1,originals,originalPartMap:map,surfaces:[],uiDefaults:true,automaticDesignMix:false});assert.equal(result.calls.length,1,result.messages.join(';'));
 const call=result.calls[0];assert.equal(call.prepareStatus,200);assert.equal(call.relayStatus,200);
 const regions=result.drafts[0].designHypothesis.concreteSurfacePlan.regions;assert.equal(regions[0].group,regions[3].group);assert.equal(regions[2].mode,'independent');
 assert.deepEqual(JSON.parse(call.fields.partExecutionPlan).regions.map(r=>r.number),[1,2,3,4]);assert.match(call.prompt,/相容实体面按设计整块涂满/);assert.match(call.prompt,/粗圈误含的其他材料／保护件不并入/);
 assert.equal(regions[0].materialAction.capability,'solid');assert.equal(regions[2].materialAction.capability,'limited');
});
test('historical R8 requests and already compiled cards retain their frozen execution instead of acquiring R9 requirements',async()=>{
 const {result}=await fixture(),call=result.calls[0];
 for(const transport of ['prepare-direct','relay']){
  const {response}=await send(call,{clientBuild:'V4.127',masterRequestKind:'saved-retry',partExecutionPlan:null,partCropManifest:null,partGuideVersion:null},transport);
  assert.equal(response.status,200);if(transport==='prepare-direct'){const body=await response.json();assert.match(body.prompt,/^LOCKED_RULEBOOK R8/);assert.doesNotMatch(body.prompt,/编号#2具体任务|非接地中底为编号/);}
 }
 const h=structuredClone(result.drafts[0].designHypothesis);delete h.concreteSurfacePlan.partExecution;assert.equal(compileConcreteSurfaceExecution(h),h);assert.equal(h.concreteSurfacePlan.partExecution,undefined);
});
test('crop bounds refer to effective selected pixels, retain cutouts and never turn the padded rectangle into paint permission',async()=>{
 const {map}=await fixture(),before=structuredClone(map),mask=selectedPartMask(map),crops=partDetailCropRegions(map);
 assert.deepEqual(map,before);assert.equal(crops[1].pixelArea,180-6);assert.equal(maskArea(mask),306+174);const bits=decodePartMask(mask);assert.equal(bits[21*40+19],0);
 assert.equal(crops.length,2);assert.ok(crops[1].y>crops[0].y);assert.ok(crops[1].width*crops[1].height*1200>crops[1].pixelArea);
});
test('actual numbered board draws each crop from the original photo with uniform scaling and its exact selected-pixel overlay',async()=>{
 const {map,originals}=await fixture(),original=originals[0].file,draws=[],overlays=[],canvases=[];
 const prior={document:globalThis.document,createImageBitmap:globalThis.createImageBitmap};
 globalThis.createImageBitmap=async file=>({width:40,height:30,original:file===original,close(){}});
 globalThis.document={createElement(){const canvas={width:0,height:0,toBlob(cb){cb(new Blob(['synthetic geometry-only Canvas adapter'],{type:'image/png'}));}};
 const context={drawImage(source,...args){draws.push({source,args});},fillRect(){},fillText(){},createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)};},putImageData(pixels){overlays.push(pixels.data);}};canvas.getContext=()=>context;canvases.push(canvas);return canvas;}};
 try{
  const file=await manualPartDetailGuide(map,original);assert.equal(file.name,'target-numbered-part-crops.png');const originalsDrawn=draws.filter(d=>d.source.original&&d.args.length===8);assert.equal(originalsDrawn.length,2);
  for(const [i,d]of originalsDrawn.entries()){const crop=partDetailCropRegions(map)[i];assert.ok(Math.abs(d.args[2]/d.args[3]-d.args[6]/d.args[7])<1e-9);assert.equal(d.args[0],crop.x*40);assert.equal(d.args[1],crop.y*30);}
  assert.deepEqual(overlays.filter(a=>a.some((_,i)=>i%4===3&&a[i]===55)).map(a=>Array.from(a).filter((v,i)=>i%4===3&&v===55).length),[306,174]);
 }finally{globalThis.document=prior.document;globalThis.createImageBitmap=prior.createImageBitmap;}
});
