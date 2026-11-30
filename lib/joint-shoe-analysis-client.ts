'use client';
import {readMaterialOriginalPixels,extractOriginalMaterialFeatures,loadBundledMaterialSamples} from './material-learning-client.ts';
import {materialOriginalHash,materialMaskHash,type MaterialLearningSample} from './material-learning-store.ts';
import {MATERIAL_TEXTURE_VERSION,suggestMaterial,type MaterialTextureSample} from './material-texture-classifier.ts';
import {surveyPhotoMaterials,type PhotoMaterialOverview} from './photo-material-survey.ts';
import {buildJointShoeAnalysis,type JointShoeAnalysisInput,type JointRegionObservation} from './joint-shoe-analysis.ts';
import {partPixelMask,type ManualPartMap} from './manual-shoe-parts.ts';
import {isLockedShoePart} from './visible-material-regions.ts';
import type {ConfirmedShoeRegions} from './confirmed-shoe-regions-store.ts';

let starters:Promise<MaterialTextureSample[]>|undefined;
const bundled=()=>starters??=loadBundledMaterialSamples(()=>import('./material-learning-abc-v4155.json')).catch(error=>{starters=undefined;throw error;});
const surveys=new WeakMap<Blob,Map<string,Promise<PhotoMaterialOverview>>>();

/** Local appearance evidence only. Predictions never become confirmed material,
 * role, boundary or a learning label. Original pixels never leave this client. */
export async function analyzeJointShoePhoto(original:File,map:ManualPartMap|undefined,records:MaterialLearningSample[],options:{cancelled?:()=>boolean;notice?:(text:string)=>void;confirmedRegions?:ConfirmedShoeRegions[]}={}){
 const cancelled=options.cancelled??(()=>false),notice=options.notice??(()=>{});
 const check=()=>{if(cancelled())throw Error('已停止旧照片的分析');};
 const sourceHash=await materialOriginalHash(original);check();
 if(map&&(map.version!==2||map.sourceHash!==sourceHash))throw Error('联合核对的范围不属于当前原鞋');
 let width=map?.width||0,height=map?.height||0;
 if(!width||!height){const bitmap=await createImageBitmap(original);try{const scale=Math.min(1,1600/bitmap.width,1600/bitmap.height);width=Math.round(bitmap.width*scale);height=Math.round(bitmap.height*scale);}finally{bitmap.close();}}check();
 const active=records.filter(row=>row.status==='active'&&row.featureVersion===MATERIAL_TEXTURE_VERSION);
 const learned:MaterialTextureSample[]=active.map(row=>({id:row.id,groupId:row.sourceHash,sourceHash:row.sourceHash,material:row.material,features:row.features,version:MATERIAL_TEXTURE_VERSION,reviewed:true,sourceLabel:'本人核对的原鞋材料'}));
 const samples=[...await bundled(),...learned];check();
 // The key includes the correction vectors: a changed label or feature set must
 // not reuse a survey from before that correction, even for the same photograph.
 const key=JSON.stringify([width,height,active.map(row=>[row.id,row.sourceHash,row.maskHash,row.material,row.features])]);
 let cache=surveys.get(original);if(!cache){cache=new Map();surveys.set(original,cache);}
 let pending=cache.get(key);
 if(!pending){pending=(async()=>surveyPhotoMaterials({...await readMaterialOriginalPixels(original,width,height),sourceHash,samples}))();cache.set(key,pending);if(cache.size>2)cache.delete(cache.keys().next().value!);void pending.catch(()=>{if(cache?.get(key)===pending)cache.delete(key);});}
 notice('正在初判照片中的材质外观…');
 const photoOverview=await pending;check();
 const observations:Record<string,JointRegionObservation>={};
 notice(map?.parts.length?'正在逐区核对材质、边界和保护范围…':'照片材质初判完成；提取结构后继续逐区核对。');
 for(const part of map?.parts||[]){
  check();if(part.kind!=='surface')continue;
  const mask=partPixelMask(map!,part),maskHash=await materialMaskHash(mask);check();
  const exact=active.find(row=>row.sourceHash===sourceHash&&row.maskHash===maskHash);
  let confirmedRegion:ConfirmedShoeRegions|undefined;
  for(const record of options.confirmedRegions||[]){
   if(record.sourceHash!==sourceHash||record.width!==map!.width||record.height!==map!.height||record.provenance!=='user-confirmed')continue;
   for(const saved of record.map.parts){
    if(saved.kind==='surface'&&saved.material===part.material&&saved.material!=='unknown'&&saved.material!=='composite'&&saved.mask&&await materialMaskHash(saved.mask)===maskHash){confirmedRegion=record;break;}
   }
   if(confirmedRegion)break;
  }
  check();
  if(confirmedRegion||exact&&exact.material===part.material){observations[part.id]={sourceHash,maskHash,materialConfirmation:confirmedRegion?{material:part.material as typeof active[number]['material'],authority:'confirmed-photo-record',recordId:confirmedRegion.id}:{material:exact!.material,authority:'user-confirmation',recordId:exact!.id}};}
  if(isLockedShoePart(part))continue;
  let material;
  if(exact)material={status:'known' as const,candidates:[{material:exact.material,support:1}],evidence:[{sampleId:exact.id,groupId:exact.sourceHash,sourceHash:exact.sourceHash,distance:0,sourceLabel:'本人已核对的同原图同范围'}],reason:'复用本人对同一原图、同一像素范围的材质确认。'};
  else try{const texture=await extractOriginalMaterialFeatures(original,mask);check();material=suggestMaterial(texture.features,samples,{sourceHash,position:part.surface});}catch(error){check();material={status:'insufficient' as const,candidates:[],evidence:[],reason:error instanceof Error?error.message:'本区纹理证据不足'};}
  observations[part.id]={...observations[part.id],sourceHash,maskHash,material};
 }
 check();
 const input:JointShoeAnalysisInput={sourceHash,width,height,partMap:map,photoOverview,observations};
 const analysis=await buildJointShoeAnalysis(input);check();
 return {input,analysis};
}
