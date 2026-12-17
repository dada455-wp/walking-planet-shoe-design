import test from 'node:test';
import assert from 'node:assert/strict';
import {workflow,makeOriginals,modules,createRouteFixture} from './helpers/design-workflow-fixture.mjs';
import {encodePartMask,combinePartMasks,maskArea} from '../lib/part-mask.ts';
import {surfaceMaterialCapability,scopedSurfaceMaterials} from '../lib/surface-material-capability.ts';
import {partMaterialAction,manualPartSelection,sidewallLeatherInsetRequestIssue} from '../lib/manual-shoe-parts.ts';
import {freezePositionSelection,positionColorIntent} from '../lib/position-design.ts';

const rect=(x0,y0,x1,y1)=>encodePartMask(Uint8Array.from({length:1200},(_,i)=>i%40>=x0&&i%40<x1&&Math.floor(i/40)>=y0&&Math.floor(i/40)<y1?1:0),40,30);
const part=(id,material,mask,selected=true,designNote='')=>({id,name:id,kind:'surface',surface:'sidewall',material,mask,points:[],selected,confirmed:true,designMode:'linked',designNote});
async function fixture({both=false,count=1,revision=142,patchMap,otherMaterial}={}){
 const originals=makeOriginals(),sourceHash=await modules.analysisSha256(await originals[0].file.arrayBuffer()),inset=rect(15,17,25,23),body=combinePartMasks([rect(2,14,38,28),inset],'subtract');
 const map={version:2,flow:'drawn-regions-v4127',sourceHash,width:40,height:30,viewId:'left_outer',parts:[part('leather-inset',otherMaterial||'leather',inset,true,'本区蓝色'),part('rubber-body','rubber',body,both,both?'本区橙色':''),{...part('outsole','rubber',rect(2,28,38,30),false),kind:'outsole'}]};
 patchMap?.(map);
 const r=await workflow({numberedRevision:revision,count,seed:184,originals,originalPartMap:map,materials:[],surfaces:[],uiDefaults:true,automaticDesignMix:false,intent:'【构图参考:free】'});
 return {...r,map};
}
const successful=r=>{assert.equal(r.calls.length,1,r.messages.join(';'));const c=r.calls[0];assert.equal(c.prepareStatus,200,JSON.stringify(c.prepared));assert.equal(c.relayStatus,200);assert.equal(c.prompt,c.outboundPrompt);return c;};
async function send(call,fields={},transport='relay',files=call.files){
 const route=createRouteFixture(),body=new FormData();
 for(const[k,v]of Object.entries({...call.fields,...fields,transport,imageCount:String(files.length),relayBaseUrl:'https://fixture.invalid/v1',relayApiKey:'fixture'}))if(v!==undefined)body.append(k,String(v));
 files.forEach(f=>body.append('images',f));
 const response=await route.POST(new Request('https://fixture.invalid/api/design',{method:'POST',body}));
 return {response,route};
}

test('capability allows real sidewall leather only as scoped planning; unrelated sidewall materials stay closed',()=>{
 assert.equal(surfaceMaterialCapability(['leather'],'sidewall'),'solid');
 assert.deepEqual(scopedSurfaceMaterials(['leather'],'sidewall'),[]);
 assert.deepEqual(scopedSurfaceMaterials(['leather','rubber'],'sidewall'),['rubber']);
 assert.deepEqual(scopedSurfaceMaterials(['leather'],'sidewall',{sidewall:['leather']}),['leather']);
 for(const material of ['synthetic','woven','film','mesh','knit','suede','composite','unknown'])assert.equal(surfaceMaterialCapability([material],'sidewall'),'none',material);
});

test('manual inset needs a confirmed real pixel region; no position-only, unconfirmed or unknown-material shortcut',()=>{
 const inset=part('inset','leather',rect(15,17,25,23)),map={version:2,flow:'drawn-regions-v4127',sourceHash:'a'.repeat(64),width:40,height:30,viewId:'left_outer',parts:[inset]};
 assert.deepEqual(manualPartSelection(map),{surfaces:['sidewall'],materials:['leather']});assert.match(partMaterialAction(inset).instruction,/仅同编号像素内.*皮革嵌片/);
 assert.match(partMaterialAction(inset).instruction,/不扩到周围橡胶、中底或接地外底/);
 for(const patch of [{confirmed:false},{candidate:true},{mask:undefined},{material:'unknown'}])assert.throws(()=>partMaterialAction({...inset,...patch}),/确认|圈选/);
 assert.match(sidewallLeatherInsetRequestIssue(map,141),/V4.142/);assert.equal(sidewallLeatherInsetRequestIssue(map,142),undefined);
 assert.match(sidewallLeatherInsetRequestIssue({...map,flow:undefined},142),/独立圈选/);
 const positions={version:1,flow:'position-materials-v4138',rows:[{position:'sidewall',material:'leather'}]};
 assert.throws(()=>freezePositionSelection(positions),/皮革嵌片.*独立圈选/);assert.throws(()=>positionColorIntent(positions,''),/皮革嵌片.*独立圈选/);
});

test('actual page generates just the confirmed leather inset with real sidewall identity through both transports',async()=>{
 const r=await fixture(),c=successful(r),execution=JSON.parse(c.fields.partExecutionPlan),materialPlan=JSON.parse(c.fields.partMaterialPlan),component=JSON.parse(c.fields.originalComponentPlan);
 assert.deepEqual(JSON.parse(c.fields.designSurfaceSelection),['sidewall']);assert.deepEqual(JSON.parse(c.fields.laceMaterialSelections),['leather']);
 assert.equal(c.fields.clientBuild,'V4.142');assert.equal(execution.regions.length,1);assert.equal(execution.regions[0].partId,'leather-inset');assert.equal(execution.regions[0].material,'leather');assert.equal(execution.regions[0].geometry.area,60);assert.deepEqual(execution.regions[0].colors,['蓝色']);
 assert.deepEqual(materialPlan.map(p=>[p.surface,p.material,p.capability]),[['sidewall','leather','solid']]);assert.deepEqual(component.sidewall.materials,['leather']);
 assert.ok(component.bindings.every(b=>b.resourceIds.every(id=>id==='region:sidewall')));assert.match(c.prompt,/原非接地皮革嵌片/);assert.match(c.prompt,/不扩到周围橡胶、中底或接地外底/);
 assert.ok(!execution.regions.some(p=>p.partId==='rubber-body'||p.partId==='outsole'));assert.equal(c.networkRequests.length,1);
});

test('rubber body and its separate leather inset retain two materials, two masks and independent local colours in actual requests',async()=>{
 const r=await fixture({both:true}),c=successful(r),execution=JSON.parse(c.fields.partExecutionPlan),plan=JSON.parse(c.fields.partMaterialPlan),component=JSON.parse(c.fields.originalComponentPlan);
 assert.deepEqual(execution.regions.map(p=>[p.partId,p.material,p.colors]),[['leather-inset','leather',['蓝色']],['rubber-body','rubber',['橙色']]]);
 assert.deepEqual(plan.map(p=>p.surface),['sidewall','sidewall']);assert.deepEqual(new Set(component.sidewall.materials),new Set(['leather','rubber']));
 assert.equal(execution.regions[0].geometry.area,60);assert.equal(execution.regions[1].geometry.area,444);
 assert.equal(maskArea(combinePartMasks(r.map.parts.filter(p=>p.selected).map(p=>p.mask),'intersect')),0);
 assert.match(c.prompt,/本区蓝色/);assert.match(c.outboundPrompt,/本区橙色/);assert.equal(c.networkRequests.length,1);
});

test('old request revisions, counterfeit material scope and missing confirmed inset stop both transports without spending',async()=>{
 const c=successful(await fixture()),component=JSON.parse(c.fields.originalComponentPlan),map=JSON.parse(c.fields.originalPartMap);
 const wrongWall=structuredClone(component);wrongWall.sidewall.materials=['rubber'];
 const missingInset=structuredClone(map);missingInset.parts[0].confirmed=false;
 const noPixels=structuredClone(map);delete noPixels.parts[0].mask;noPixels.parts[0].points=[{x:.3,y:.3},{x:.6,y:.3},{x:.6,y:.6},{x:.3,y:.6}];
 for(const transport of ['prepare-direct','relay'])for(const fields of [{clientBuild:'V4.141'},{originalComponentPlan:JSON.stringify(wrongWall)},{originalPartMap:JSON.stringify(missingInset)},{originalPartMap:JSON.stringify(noPixels)}]){
  const result=await send(c,fields,transport);assert.equal(result.response.status,400,JSON.stringify(fields));assert.equal(result.route.outbound.length,0);assert.match((await result.response.json()).error,/皮革|嵌片|材质/);
 }
});

test('unsupported non-ground materials do not inherit the newly approved leather inset exception',async()=>{
 for(const material of ['synthetic','film','composite']){const r=await fixture({otherMaterial:material});assert.equal(r.calls.length,0);assert.ok(r.messages.some(s=>/材质|不匹配|中底/.test(s)),r.messages.join(';'));}
});

test('position-only leather cannot reach generation or either transport as a sidewall permission',async()=>{
 const originalPartMap={flow:'scope-choice-v4138',mode:'positions',positions:{version:1,flow:'position-materials-v4138',rows:[{position:'sidewall',material:'leather'}]}};
 const r=await workflow({numberedRevision:142,count:1,originals:makeOriginals(),originalPartMap,materials:['leather'],surfaces:[],uiDefaults:true,automaticDesignMix:false,intent:'【构图参考:free】'});
 assert.equal(r.calls.length,0);assert.ok(r.messages.some(s=>/皮革嵌片.*独立圈选/.test(s)),r.messages.join(';'));
 const c=successful(await fixture()),roles=JSON.parse(c.fields.imageRoles),files=c.files.filter((_,i)=>roles[i]!=='TARGET_PART_MAP'),component=JSON.parse(c.fields.originalComponentPlan);component.partProtocol='position-materials-v4139';
 const fields={originalComponentPlan:JSON.stringify(component),originalPartMap:undefined,partMaterialPlan:undefined,partEditMask:undefined,partEditMaskHash:undefined,partExecutionPlan:undefined,partOriginalSize:undefined,manualPartGuideHash:undefined,partGuideVersion:undefined,partCropManifest:undefined,imageRoles:JSON.stringify(roles.filter(role=>role!=='TARGET_PART_MAP')),positionDesignSelection:JSON.stringify({...originalPartMap.positions,sourceHash:c.fields.targetOriginalHash})};
 for(const transport of ['prepare-direct','relay']){const result=await send(c,fields,transport,files);assert.equal(result.response.status,400);assert.equal(result.route.outbound.length,0);assert.match((await result.response.json()).error,/皮革嵌片.*像素圈选|皮革嵌片.*独立圈选/);}
});

test('a leather inset map with another photo hash is rejected by both transports',async()=>{
 const c=successful(await fixture()),map=JSON.parse(c.fields.originalPartMap);map.sourceHash='b'.repeat(64);
 for(const transport of ['prepare-direct','relay']){const result=await send(c,{originalPartMap:JSON.stringify(map)},transport);assert.equal(result.response.status,400);assert.equal(result.route.outbound.length,0);assert.match((await result.response.json()).error,/原图不匹配/);}
});
