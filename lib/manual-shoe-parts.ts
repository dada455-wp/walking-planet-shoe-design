import {yieldToInterface} from './cooperative-work.ts';
import {cachePartRender} from './part-render-cache.ts';
import {imageDimensions} from './mask-png.ts';
import {parseDesignIntentContract,intentExclusionCompatible,intentColorFamily} from './design-intent-contract.ts';
import {findTongueDesignConflict} from './protected-surface-policy.ts';
import type {DesignHypothesis} from './design-hypothesis';
import type {PartExecutionPlan} from './concrete-surface-execution';
import {surfaceMaterialCapability} from './surface-material-capability.ts';
import {validPartMask,maskArea,decodePartMask,polygonPartMask,combinePartMasks,type PartMask} from './part-mask.ts';
import {parseRegionDesignIntent,resolveMaterialRegionIntent,REGION_MATERIAL_TREATMENT_REVISION} from './region-design-intent.ts';
import {sameManualPartTask,partMasksOverlap} from './part-region-conflicts.ts';

export const MANUAL_PART_MAP_ROLE='TARGET_PART_MAP';
export const PART_SURFACES={toe:'鞋头／包头实体片',forefoot:'前掌鞋面片',midfoot:'鞋侧中部片',quarter:'鞋侧后部片',heel:'独立后跟片',sidewall:'非接地中底侧面'} as const;
export const partSurfaceName=(surface:string)=>PART_SURFACES[surface as keyof typeof PART_SURFACES]||'部件位置待确认';
/** Planner hints are derived from confirmed parts, never the shoe-wide material union. */
export function manualPartMaterialScope(map?:ManualPartMap):Record<string,string[]>|undefined{
 if(!map?.flow)return;
 const result:Record<string,string[]>={};
 for(const p of map.parts)if(p.kind==='surface'&&p.selected&&!p.candidate){partMaterialAction(p);result[p.surface]=[...new Set([...(result[p.surface]||[]),p.material])];}
 return result;
}
/** Explicit local instructions outrank a generic scope; material/protection never widen. */
export function manualPartColorIntent(map:ManualPartMap,raw:string,revision=137){
 const global=parseDesignIntentContract(raw);
 return map.parts.flatMap((p,i)=>{
  if(p.kind!=='surface'||!p.selected||p.candidate)return [];
  if(revision>=REGION_MATERIAL_TREATMENT_REVISION){
   const intent=resolveMaterialRegionIntent(raw,[p.surface],p.designNote);
   const limited=partMaterialAction(p).capability==='limited';
   const broad=intent.coverage==='broad'||intent.coverage==='all-eligible';
   if(limited&&(broad||/涂实|密集|满版|填孔/u.test(intent.requirement||intent.positionText||intent.globalText)))throw Error(`选区#${i+1} ${p.name}：${PART_MATERIALS[p.material as keyof typeof PART_MATERIALS]}只允许小面积低覆盖，与整块填色要求冲突，尚未调用生图`);
   const local=limited||intent.coverage==='local';
   return [{partId:p.id,local,preserve:local||intent.preserve,broad,requested:intent.requested}];
  }
  const localNote=revision>=139?parseRegionDesignIntent(p.designNote||'',raw,p.surface as 'midfoot'):undefined;
  const note=localNote?.contract||parseDesignIntentContract(p.designNote||'');
  const scoped=global.scopedDirectives.filter(d=>['any','outer','both'].includes(d.scope.side)&&['any','left','both'].includes(d.scope.foot)&&(!d.scope.regions.length||d.scope.regions.includes(p.surface as 'midfoot')||d.scope.regions.includes('upper')&&['forefoot','midfoot','quarter'].includes(p.surface)));
  const coverage=note.coverage!=='open'?note.coverage:scoped.findLast(d=>d.coverage)?.coverage||global.coverage;
  const broad=['broad','all-eligible'].includes(coverage),limited=partMaterialAction(p).capability==='limited';
  if(limited&&broad)throw Error(`选区#${i+1} ${p.name}：${PART_MATERIALS[p.material as keyof typeof PART_MATERIALS]}只允许小面积低覆盖，与整块填色要求冲突，尚未调用生图`);
  const local=limited||coverage==='local',preserve=local||note.originalColorRole==='preserve'||global.originalColorRole==='preserve'||scoped.some(d=>d.originalColorRole==='preserve');
  return [{partId:p.id,local,preserve,broad,requested:localNote?.requestedColors.length?localNote.requestedColors:note.globalColors.requestedTokens.length?note.globalColors.requestedTokens:scoped.flatMap(d=>d.colors.requestedTokens)}];
 });
}
export const PART_MATERIALS={leather:'皮革',synthetic:'合成革',woven:'闭合织物',film:'塑料／TPU／薄膜',mesh:'开放网面',knit:'针织',suede:'麂皮／反绒',rubber:'非接地橡胶',foam:'中底泡棉',composite:'复合材料（逐层核对）'} as const;
export const PROTECTED_PART_KINDS={tongue:'完整鞋舌与全部标识',collar:'整片领口与内里',pull:'拉环／提带',speed:'速开系统／导向件',hardware:'原眼圈／孔口／金属件',trim:'原细绳／滚边／对比车线',outsole:'接地外底及其包边',logo:'原Logo（沿用独立Logo授权）'} as const;
export type PartPoint={x:number;y:number};
export type ManualShoePart={id:string;name:string;kind:'surface'|keyof typeof PROTECTED_PART_KINDS;surface:keyof typeof PART_SURFACES|'unconfirmed';material:keyof typeof PART_MATERIALS|'unknown';selected:boolean;points:PartPoint[];mask?:PartMask;candidate?:boolean;confirmed?:boolean;designMode?:'linked'|'independent';designGroup?:string;designNote?:string;parentId?:string;regionLabel?:string;boundaryWarning?:string};
export type ManualPartMap={version:1|2;flow?:'drawn-regions-v4127';sourceHash:string;parts:ManualShoePart[];width?:number;height?:number;viewId?:'left_outer'};
const hash=/^[a-f0-9]{64}$/;
const plain=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
export function polygonArea(points:readonly PartPoint[]){return Math.abs(points.reduce((n,p,i)=>{const q=points[(i+1)%points.length];return n+p.x*q.y-q.x*p.y;},0))/2;}
export function pointInPart(p:PartPoint,points:readonly PartPoint[]){let inside=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const a=points[i],b=points[j];if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)inside=!inside;}return inside;}
function intersects(a:PartPoint,b:PartPoint,c:PartPoint,d:PartPoint){
 const cross=(p:PartPoint,q:PartPoint,r:PartPoint)=>(q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x);
 const on=(p:PartPoint,q:PartPoint,r:PartPoint)=>Math.abs(cross(p,q,r))<1e-10&&r.x>=Math.min(p.x,q.x)&&r.x<=Math.max(p.x,q.x)&&r.y>=Math.min(p.y,q.y)&&r.y<=Math.max(p.y,q.y);
 return cross(a,b,c)*cross(a,b,d)<0&&cross(c,d,a)*cross(c,d,b)<0||on(a,b,c)||on(a,b,d)||on(c,d,a)||on(c,d,b);
}
export function validPartPolygon(points:unknown):points is PartPoint[]{
 if(!Array.isArray(points)||points.length<3||points.length>64||points.some(p=>!plain(p)||Object.keys(p).sort().join()!=='x,y'||!Number.isFinite(p.x)||!Number.isFinite(p.y)||Number(p.x)<0||Number(p.x)>1||Number(p.y)<0||Number(p.y)>1))return false;
 if(polygonArea(points)<.00005)return false;
 if(new Set(points.map(p=>`${p.x},${p.y}`)).size!==points.length)return false;
 for(let i=0;i<points.length;i++)for(let j=i+2;j<points.length;j++){if(i===0&&j===points.length-1)continue;if(intersects(points[i],points[(i+1)%points.length],points[j],points[(j+1)%points.length]))return false;}
 return true;
}
export function parseManualPartMap(value:unknown):ManualPartMap|undefined{
 if(!plain(value)||![1,2].includes(Number(value.version))||typeof value.sourceHash!=='string'||!hash.test(value.sourceHash)||!Array.isArray(value.parts)||value.parts.length>(value.version===2?100:40))return;
 if(value.version===1&&Object.keys(value).sort().join()!=='parts,sourceHash,version')return;
 if(value.version===2&&(Object.keys(value).sort().join()!==['height','parts','sourceHash','version','viewId','width',...(value.flow===undefined?[]:['flow'])].sort().join()||value.flow!==undefined&&value.flow!=='drawn-regions-v4127'||value.viewId!=='left_outer'||!Number.isInteger(value.width)||!Number.isInteger(value.height)||Number(value.width)<1||Number(value.height)<1||Number(value.width)>2048||Number(value.height)>2048))return;
 const ids=new Set<string>();
 for(const p of value.parts){
  if(!plain(p)||Object.keys(p).sort().join()!==['id','kind','material','name','points','selected','surface',...(p.mask===undefined?[]:['mask']),...(p.candidate===undefined?[]:['candidate']),...(p.confirmed===undefined?[]:['confirmed']),...(p.designMode===undefined?[]:['designMode']),...(p.designGroup===undefined?[]:['designGroup']),...(p.designNote===undefined?[]:['designNote']),...(p.parentId===undefined?[]:['parentId']),...(p.regionLabel===undefined?[]:['regionLabel']),...(p.boundaryWarning===undefined?[]:['boundaryWarning'])].sort().join()||typeof p.id!=='string'||!/^[a-zA-Z0-9_-]{1,64}$/.test(p.id)||ids.has(p.id)||typeof p.name!=='string'||!p.name.trim()||p.name.length>40||/[\u0000-\u001f\u007f]/u.test(p.name)||typeof p.kind!=='string'||p.kind!=='surface'&&!(p.kind in PROTECTED_PART_KINDS)||typeof p.surface!=='string'||!(p.surface in PART_SURFACES)&&!(value.version===2&&p.surface==='unconfirmed'&&!p.selected)||typeof p.material!=='string'||p.material!=='unknown'&&!(p.material in PART_MATERIALS)||typeof p.selected!=='boolean'||p.kind!=='surface'&&p.selected)return;
  if(value.version===1&&(p.mask!==undefined||p.candidate!==undefined||p.confirmed!==undefined||p.designMode!==undefined||p.designGroup!==undefined||p.designNote!==undefined||p.parentId!==undefined||p.regionLabel!==undefined||p.boundaryWarning!==undefined))return;
  if(p.boundaryWarning!==undefined&&(typeof p.boundaryWarning!=='string'||!p.boundaryWarning.trim()||p.boundaryWarning.length>160||/[\u0000-\u001f\u007f]/u.test(p.boundaryWarning)))return;
  if(p.parentId!==undefined&&(typeof p.parentId!=='string'||!(/^[a-zA-Z0-9_-]{1,64}$/).test(p.parentId)))return;
  if(p.regionLabel!==undefined&&(typeof p.regionLabel!=='string'||!(/^[0-9]{1,3}[A-Z]{0,2}$/).test(p.regionLabel)))return;
  if(p.confirmed!==undefined&&typeof p.confirmed!=='boolean')return;
  if(p.designMode!==undefined&&!['linked','independent'].includes(String(p.designMode)))return;
  if(p.designGroup!==undefined&&(typeof p.designGroup!=='string'||p.designGroup.length>20||/[\u0000-\u001f\u007f]/u.test(p.designGroup)))return;
  if(p.designNote!==undefined&&(typeof p.designNote!=='string'||p.designNote.length>160||/[\u0000-\u001f\u007f]/u.test(p.designNote)))return;
  if(p.candidate!==undefined&&(typeof p.candidate!=='boolean'||p.candidate&&p.selected))return;
  if(p.mask!==undefined){if(value.version!==2||!Array.isArray(p.points)||p.points.length||!validPartMask(p.mask)||p.mask.width!==value.width||p.mask.height!==value.height||maskArea(p.mask)<8)return;}
  else if(!validPartPolygon(p.points))return;
  ids.add(p.id);
 }
 return value as unknown as ManualPartMap;
}
/** Candidate proposals do not become permission or frozen image instructions until clicked/confirmed. */
export function freezeManualPartMap(map:ManualPartMap){return {...map,parts:map.parts.filter(p=>p.kind!=='surface'||(!p.candidate&&p.surface!=='unconfirmed'))};}
export function partPixelMask(map:ManualPartMap,p:ManualShoePart){if(p.mask)return p.mask;return polygonPartMask(p.points,map.width||1024,map.height||1024);}
/** User-confirmed visible inset only; never a leather permission for the whole sidewall. */
export function isConfirmedSidewallLeatherInset(p:ManualShoePart){return p.kind==='surface'&&p.surface==='sidewall'&&p.material==='leather'&&p.selected&&p.confirmed===true&&!p.candidate&&!!p.mask&&validPartMask(p.mask)&&maskArea(p.mask)>=8;}
export function sidewallLeatherInsetRequestIssue(map:ManualPartMap|undefined,revision:number){
 const insets=map?.parts.filter(p=>p.kind==='surface'&&p.selected&&p.surface==='sidewall'&&p.material==='leather')||[];
 if(!insets.length)return;
 if(revision<142)return '非接地皮革嵌片需使用V4.142逐区确认协议；旧稿权限保持，尚未调用生图。';
 if(map?.version!==2||map.flow!=='drawn-regions-v4127'||!insets.every(isConfirmedSidewallLeatherInset))return '非接地皮革嵌片须在原鞋上独立圈选像素范围并确认实际材质；不能以皮革材料列表开放整段中底。';
}
export function selectedPartMask(map:ManualPartMap):PartMask|undefined{
 const selected=map.parts.filter(p=>p.selected&&p.kind==='surface'&&!p.candidate).map(p=>partPixelMask(map,p));if(!selected.length)return;
 const cuts=map.parts.filter(p=>p.kind!=='surface'||(!p.candidate&&!p.selected&&p.surface!=='unconfirmed')).map(p=>partPixelMask(map,p));const joined=combinePartMasks(selected);return cuts.length?combinePartMasks([joined,...cuts],'subtract'):joined;
}
export function assertManualPartSource(value:unknown,sourceHash:string|undefined){if(value===undefined)return;const map=parseManualPartMap(value);if(!map||map.sourceHash!==sourceHash)throw Error('部件分区与当前左外侧原图不匹配，请核对或清除旧分区；尚未调用生图。');return map;}
export function manualPartSelection(map:ManualPartMap){
 if(map.flow&&map.parts.some(p=>!p.candidate&&p.kind==='surface'&&!p.confirmed))throw Error('请先确认每个圈选区域的位置和实际材质；尚未调用生图。');
 const active=map.parts.filter(p=>p.kind==='surface'&&p.selected&&!p.candidate);
 for(const p of active)if(map.flow||p.boundaryWarning)partMaterialAction(p);
 if(active.some(p=>p.surface==='unconfirmed'))throw Error('所选部件还有未确认的部位，尚未调用生图。');
 if(active.some(p=>p.material==='unknown'))throw Error('所选部件还有未确认材质，请先确认该片实际材质；尚未调用生图。');
 if(active.some(p=>p.surface==='sidewall'&&!['foam','rubber'].includes(p.material)&&!(map.version===2&&map.flow==='drawn-regions-v4127'&&isConfirmedSidewallLeatherInset(p))))throw Error('中底侧面只允许泡棉、非接地橡胶，或独立圈选并确认的非接地皮革嵌片；尚未调用生图。');
 if(map.version===2){const cuts=map.parts.filter(p=>p.kind!=='surface'||(!p.candidate&&!p.selected&&p.surface!=='unconfirmed')).map(p=>partPixelMask(map,p));if(cuts.length){const cut=combinePartMasks(cuts);for(const p of active)if(maskArea(combinePartMasks([partPixelMask(map,p),cut],'subtract'))<8)throw Error(`${p.name}被未选区域或保护件完全覆盖，请核对边界；尚未调用生图。`);}}
 return {surfaces:[...new Set(active.map(p=>p.surface as keyof typeof PART_SURFACES))],materials:[...new Set(active.map(p=>p.material))]};
}
export function manualPartMapKey(map:ManualPartMap){return JSON.stringify(map);}
export function manualPartExecutionIssues(h:DesignHypothesis,map:ManualPartMap){
 const issues:string[]=[];
 for(const p of map.parts.filter(p=>p.kind==='surface'&&p.selected)){
  const layers=h.layers?.filter(l=>l.medium==='surface'&&l.role!=='retained-anchor'&&l.resourceIds.includes('region:'+p.surface))||[];
  if(!layers.length)issues.push(`${p.name}没有实际设计层`);
  if(!map.flow&&surfaceMaterialCapability([p.material],p.surface)==='limited'&&layers.some(l=>l.craftKey!=='sparse-surface-trace'))issues.push(`${p.name}仅允许局部低覆盖，与本方案工艺不相容`);
 }
 return issues;
}
export function manualPartPrompt(map:ManualPartMap,bindings:readonly {layerId:string;resourceIds:string[]}[],execution?:PartExecutionPlan){
 return (map.version===1?'MANUAL_PARTS_V1：TARGET_PART_MAP是同一原鞋的人工分区查找图，彩色覆盖、编号和名称均不得画进成图。原鞋照片是唯一画布。':`MANUAL_PARTS_V1：TARGET_PART_MAP是同一原鞋的部件查找图，轮廓取保存的像素选区；彩色覆盖、编号和名称均不得画进成图。候选边界不是材质/保护件识别结论，保护规则优先。原鞋照片是唯一画布。`)+map.parts.map((p,i)=>{
  if(p.candidate)return '';
  const status=p.kind!=='surface'?'固定／独立权限，不开放鞋面绘画':p.selected?'本稿设计':'保留原鞋颜色';
  const task=execution?.regions.find(r=>r.partId===p.id);
  const layers=task?.namedTreatment?'按本编号工艺':p.kind==='surface'&&p.selected?bindings.filter(b=>b.resourceIds.includes('region:'+p.surface)).map(b=>b.layerId).join('/'):'无';
  const detail=task?`${p.regionLabel?`编号${p.regionLabel}（内部#${task.number}）`:`编号#${task.number}`}具体任务：用色=${task.colors.join('／')}；表现=${task.appearance}；覆盖=${task.coverage}；${task.shape?`REGION_ACTION_V1 ${task.actionLayerId}：底色=${task.baseColor||'保留本区原色'}；本区形状=${task.shape}；本区工艺=${task.craft}；有效选区宽高=${task.geometry!.width}×${task.geometry!.height}，像素面积=${task.geometry!.area}，非实物测量；`:''}${task.namedTreatment?'':`形状工艺取层${task.layerIds.join('/')}，本区要求优先；`}`:'';
  return `${p.regionLabel||i+1}.${p.name}：${status}；${p.kind==='surface'?partSurfaceName(p.surface)+'／'+(PART_MATERIALS[p.material as keyof typeof PART_MATERIALS]||'材质未知'):PROTECTED_PART_KINDS[p.kind]}；图层=${layers}；${map.version===2&&p.kind==='surface'&&p.selected?`选区方式=${p.designMode==='independent'?'单独设计，只在本区安排图形与工艺，不继承其他区的主图案':'联动设计，组='+ (p.designGroup||'整体')+'，组内共用构图与配色职责，分开落在各自范围'}；本区要求=${execution?.version==='material-regions-v4139'&&p.designNote&&task?.shape?.includes(p.designNote)?'见本编号具体绘画任务':p.designNote||'按已选方法在本区实际面积安排'}；本区明确要求优先于共享层的通用形状，不能扩到其他编号选区；`:''}${map.flow&&p.kind==='surface'&&p.selected?'逐区材质任务='+partMaterialAction(p).instruction+'；':''}${detail}边界取查找图同编号${map.version===2?'像素区域':'多边形'}内的真实部件`;
 }).join('；')+(execution?'。逐区执行：结合原鞋同编号放大图的真实接缝、轮廓及材质交界判断承载面，粗圈误含的其他材料／保护件不并入；允许本区相容实体面按设计整块涂满，不强制留白或细描边；矩形裁切只作上下文，最终范围取本编号像素与真实相容面交集，不擅自扩大到未选部件；每个编号都须落实，不能只设计另一编号；':'')+(map.flow?'。共享图层只提供构图模板，各编号实际工艺以本编号材质任务为准；网面低覆盖不限制其他实体片，整片许可也不转给网面。':'')+'。只在已选部件真实相容表面执行对应图层，先扣除其内全部保护件及原标；鞋身绘画在未选部件和分区之外保持原鞋；已独立选择的普通鞋带和非金属原Logo仍执行各自冻结合同，不要求画入鞋身选区。分区属于照片范围，不是实物面积测量或自动识别；不得把框内网面与覆件合成同一种材料。不沿分区边界加线或新造裁片。';
}
/** A same-photo annotation guide, never a new shoe or a painting mask. */
async function renderManualPartGuide(map:ManualPartMap,file:File):Promise<File>{
 const bitmap=await createImageBitmap(file);try{
  const scale=Math.min(1,1800/bitmap.width),canvas=document.createElement('canvas');canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale);
  const c=canvas.getContext('2d');if(!c)throw Error('无法准备部件分区图');c.drawImage(bitmap,0,0,canvas.width,canvas.height);
  const effective=map.version===2?selectedPartMask(map):undefined,allowed=effective?decodePartMask(effective):undefined;
  for(const {p,i} of map.parts.map((p,i)=>({p,i})).filter(({p})=>!p.candidate).sort((a,b)=>Number(a.p.kind!=='surface')-Number(b.p.kind!=='surface'))){const color=p.kind!=='surface'?'#d24b43':p.selected?'#245bff':'#697780';let q=p.points[0];
   if(p.mask){const mask=p.mask,a=decodePartMask(mask),layer=document.createElement('canvas');layer.width=mask.width;layer.height=mask.height;const context=layer.getContext('2d')!,pixels=context.createImageData(mask.width,mask.height),rgb=p.kind!=='surface'?[210,75,67]:p.selected?[36,91,255]:[105,119,128];let first=-1;for(let n=0;n<a.length;n++)if(a[n]&&(!p.selected||!allowed||allowed[n])){if(first<0)first=n;const at=n*4;pixels.data[at]=rgb[0];pixels.data[at+1]=rgb[1];pixels.data[at+2]=rgb[2];pixels.data[at+3]=90;}context.putImageData(pixels,0,0);c.drawImage(layer,0,0,canvas.width,canvas.height);if(first>=0)q={x:(first%mask.width)/mask.width,y:Math.floor(first/mask.width)/mask.height};else q={x:0,y:0};
   }else{c.beginPath();p.points.forEach((q,j)=>j?c.lineTo(q.x*canvas.width,q.y*canvas.height):c.moveTo(q.x*canvas.width,q.y*canvas.height));c.closePath();c.fillStyle=color+'35';c.fill();c.strokeStyle=color;c.lineWidth=3;c.stroke();}
   c.font='bold 24px sans-serif';c.fillStyle='white';c.fillRect(q.x*canvas.width,q.y*canvas.height-24,40,28);c.fillStyle=color;c.fillText(p.regionLabel||String(i+1),q.x*canvas.width+4,q.y*canvas.height-2);await yieldToInterface();}
  const blob=await new Promise<Blob>((ok,no)=>canvas.toBlob(b=>b?ok(b):no(Error('无法导出部件分区图')),'image/png'));return new File([blob],'target-manual-parts.png',{type:'image/png'});
 }finally{bitmap.close();}
}
async function renderManualPartEditMask(map:ManualPartMap,file:File){
 const selection=selectedPartMask(map);if(!selection||maskArea(selection)<8)throw Error('扣除未选片和保护件后没有可设计选区，尚未调用生图。');
 const bitmap=await createImageBitmap(file);try{const bits=decodePartMask(selection),layer=document.createElement('canvas');layer.width=selection.width;layer.height=selection.height;const ctx=layer.getContext('2d')!,rgba=ctx.createImageData(layer.width,layer.height);for(let i=0;i<bits.length;i++){const at=i*4;rgba.data[at]=255;rgba.data[at+1]=255;rgba.data[at+2]=255;rgba.data[at+3]=bits[i]?0:255;}ctx.putImageData(rgba,0,0);
  const canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;const c=canvas.getContext('2d')!;c.imageSmoothingEnabled=false;c.drawImage(layer,0,0,canvas.width,canvas.height);const blob=await new Promise<Blob>((ok,no)=>canvas.toBlob(b=>b?ok(b):no(Error('无法导出部件遮罩')),'image/png'));return await new Promise<string>((ok,no)=>{const reader=new FileReader();reader.onload=()=>ok(String(reader.result));reader.onerror=()=>no(Error('无法读取部件遮罩'));reader.readAsDataURL(blob);});
 }finally{bitmap.close();}
}
export const manualPartGuide=cachePartRender(renderManualPartGuide);
export const manualPartEditMask=cachePartRender(renderManualPartEditMask);
/** Crop context is not permission: the original pixel mask, including holes, is retained. */
export function partDetailCropRegions(map:ManualPartMap){
 const effective=selectedPartMask(map);if(!effective)return [];
 const allowed=decodePartMask(effective),w=effective.width,h=effective.height;
 return map.parts.flatMap((p,i)=>{
  if(p.kind!=='surface'||!p.selected||p.candidate)return [];
  const bits=decodePartMask(partPixelMask(map,p));let x0=w,y0=h,x1=0,y1=0,area=0;
  for(let n=0;n<bits.length;n++)if(bits[n]&&allowed[n]){const x=n%w,y=Math.floor(n/w);x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x+1);y1=Math.max(y1,y+1);area++;}
  if(area<8)throw Error(p.name+'没有有效像素，不能用空裁切代替选区');
  const px=Math.max(1,Math.ceil((x1-x0)*.03)),py=Math.max(1,Math.ceil((y1-y0)*.12));
  const left=Math.max(0,x0-px),top=Math.max(0,y0-py),right=Math.min(w,x1+px),bottom=Math.min(h,y1+py);
  return [{partId:p.id,number:i+1,x:left/w,y:top/h,width:(right-left)/w,height:(bottom-top)/h,pixelArea:area}];
 });
}
async function renderManualPartDetailGuide(map:ManualPartMap,file:File):Promise<File>{
 const regions=partDetailCropRegions(map),overview=await manualPartGuide(map,file);
 const source=await createImageBitmap(file),marked=await createImageBitmap(overview);
 try{
  const width=1800,columns=regions.length<=4?1:regions.length<=12?2:4,cellWidth=width/columns,cellHeight=320;
  const overviewHeight=Math.round(marked.height*width/marked.width),canvas=document.createElement('canvas');canvas.width=width;canvas.height=overviewHeight+Math.ceil(regions.length/columns)*cellHeight;
  const c=canvas.getContext('2d');if(!c)throw Error('无法建立逐区放大定位图');
  c.fillStyle='#fff';c.fillRect(0,0,canvas.width,canvas.height);c.drawImage(marked,0,0,width,overviewHeight);
  const effective=selectedPartMask(map)!,allowed=decodePartMask(effective);
  for(let i=0;i<regions.length;i++){
   const r=regions[i],x=(i%columns)*cellWidth,y=overviewHeight+Math.floor(i/columns)*cellHeight;
   const sw=r.width*source.width,sh=r.height*source.height,scale=Math.min((cellWidth-24)/sw,(cellHeight-48)/sh),dw=sw*scale,dh=sh*scale,dx=x+(cellWidth-dw)/2,dy=y+40+(cellHeight-48-dh)/2;
   const label=map.parts.find(p=>p.id===r.partId)?.regionLabel;
   c.fillStyle='#171717';c.font='22px sans-serif';c.fillText(label?`ORIGINAL REGION ${label} / INTERNAL #${r.number}`:`ORIGINAL REGION #${r.number} / SELECTED PIXELS ONLY`,x+12,y+28);
   c.drawImage(source,r.x*source.width,r.y*source.height,sw,sh,dx,dy,dw,dh);
   const mask=partPixelMask(map,map.parts.find(p=>p.id===r.partId)!),bits=decodePartMask(mask),overlay=document.createElement('canvas');overlay.width=mask.width;overlay.height=mask.height;
   const q=overlay.getContext('2d')!,pixels=q.createImageData(mask.width,mask.height);
   for(let n=0;n<bits.length;n++)if(bits[n]&&allowed[n]){const at=n*4;pixels.data[at]=36;pixels.data[at+1]=91;pixels.data[at+2]=255;pixels.data[at+3]=55;}
   q.putImageData(pixels,0,0);c.drawImage(overlay,r.x*mask.width,r.y*mask.height,r.width*mask.width,r.height*mask.height,dx,dy,dw,dh);
   await yieldToInterface();
  }
  const blob=await new Promise<Blob>((ok,no)=>canvas.toBlob(b=>b?ok(b):no(Error('无法导出逐区放大定位图')),'image/png'));
  return new File([blob],'target-numbered-part-crops.png',{type:'image/png'});
 }finally{source.close();marked.close();}
}
export const manualPartDetailGuide=cachePartRender(renderManualPartDetailGuide);
export async function withManualPartEvidence(plan:{files:File[];fields:Record<string,string>},value:unknown,original:File|undefined,renderGuide=manualPartGuide,renderMask=manualPartEditMask,execution?:PartExecutionPlan,renderDetail=manualPartDetailGuide){
 if(value===undefined)return plan;
 const map=parseManualPartMap(value);if(!map||!original)throw Error('人工部件分区缺少有效原图。');
 const digest=async(blob:Blob)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())),b=>b.toString(16).padStart(2,'0')).join('');
 assertManualPartSource(map,await digest(original));if(!map.parts.length)return plan;
 const guide=await (execution?renderDetail:renderGuide)(map,original);
 if(map.flow)manualPartSelection(map);
 const roles=JSON.parse(plan.fields.imageRoles) as string[];roles.push(MANUAL_PART_MAP_ROLE);
 const mask=map.version===2&&map.parts.some(p=>p.selected)?await renderMask(map,original):undefined;
 return {files:[...plan.files,guide],fields:{...plan.fields,imageRoles:JSON.stringify(roles),originalPartMap:JSON.stringify(map),...(execution?{partExecutionPlan:JSON.stringify(execution),partGuideVersion:'numbered-crops-v4134',partCropManifest:JSON.stringify(partDetailCropRegions(map))}:{}),...(map.flow?{partMaterialPlan:JSON.stringify(map.parts.filter(p=>p.selected).map(partMaterialAction))}:{}),targetOriginalHash:map.sourceHash,manualPartGuideHash:await digest(guide),...(mask?{partEditMask:mask,partOriginalSize:JSON.stringify(imageDimensions(new Uint8Array(await original.arrayBuffer()))),partEditMaskHash:await digest(new Blob([Uint8Array.from(atob(mask.split(',')[1]),c=>c.charCodeAt(0))]))}:{})}};
}

export function manualPartTasks(h:DesignHypothesis,map:ManualPartMap,revision=0){
 const active=map.parts.filter(p=>p.kind==='surface'&&p.selected&&!p.candidate);
 const masks=new Map(active.map(p=>[p.id,partPixelMask(map,p)]));
 if(map.version===2)for(let i=0;i<active.length;i++)for(let j=i+1;j<active.length;j++){
  const a=active[i],b=active[j];
  if(sameManualPartTask(a,b))continue;
  if(partMasksOverlap(masks.get(a.id)!,masks.get(b.id)!))throw Error(a.name+'与'+b.name+'范围重叠且任务不同，请减去重叠或合为同一联动任务');
 }
 return active.map(p=>{
  const note=p.designNote?.trim()||'',materialTreatments=revision>=REGION_MATERIAL_TREATMENT_REVISION,c=parseDesignIntentContract(note,materialTreatments),global=h.intentContract?.globalColors;
  if(c.conflicts.length)throw Error(p.name+'的要求冲突：'+c.conflicts.join('；'));
  const positive=materialTreatments?[c.globalPositiveText,...c.scopedDirectives.map(d=>d.colors.positiveText)].join(' '):note;
  if(note&&(findTongueDesignConflict(note,revision)||/覆盖.{0,5}(?:Logo|LOGO|原标)|更换.{0,5}(?:Logo|LOGO|标志)|改变.{0,5}结构/u.test(positive)))throw Error(p.name+'的要求涉及原鞋保护部件，请保留原保护边界');
  if(h.intentContract&&!intentExclusionCompatible(h.intentContract,note,{side:'outer',foot:'left',regions:[p.surface as import('./design-intent-contract').IntentRegion]}))throw Error(p.name+'的要求与全局明确限制冲突');
  if(global?.onlyColors&&c.globalColors.requestedTokens.some(t=>!global.requiredColors.includes(intentColorFamily(t))))throw Error(p.name+'指定色与全局限定色组冲突');
  const dense=materialTreatments?/涂实|密集|满版|填孔/u.test(positive):/涂实|密集|满版|整片/u.test(note);
  if(surfaceMaterialCapability([p.material],p.surface)==='limited'&&(['broad','all-eligible'].includes(c.coverage)||dense))throw Error(p.name+'材质仅允许局部低覆盖，不能执行该要求');
  const layerIds=(h.layers||[]).filter(l=>l.medium==='surface'&&l.resourceIds.includes('region:'+p.surface)).map(l=>l.id);
  if(!layerIds.length)throw Error(p.name+'没有实际设计层');
  return {partId:p.id,name:p.name,...(map.flow?{materialAction:partMaterialAction(p)}:{}),mode:p.designMode||'linked',group:p.designGroup||'整体',layerIds,requirement:note,scope:'仅同编号已画选区；保护件和其他选区不开放'};
 });
}

/** Per-region material execution, shared by UI confirmation, planner and both transports. */
export function partMaterialAction(p:ManualShoePart){
 if(p.boundaryWarning)throw Error(p.name+'：'+p.boundaryWarning+'；请先拆分或修边，再确认本区材质与参与。');
 if(p.kind!=='surface'||p.surface==='unconfirmed'||p.material==='unknown')throw Error(p.name+'：请分别确认本区位置与实际材质');
 if(p.surface==='sidewall'&&p.material==='leather'&&!isConfirmedSidewallLeatherInset(p))throw Error(p.name+'：非接地皮革嵌片须独立圈选像素范围并确认，不能授权整段中底');
 const capability=surfaceMaterialCapability([p.material],p.surface);
 if(capability==='none')throw Error(p.name+'：'+partSurfaceName(p.surface)+'与'+(PART_MATERIALS[p.material as keyof typeof PART_MATERIALS]||p.material)+'不匹配；泡棉侧面请选择“非接地中底侧面”，不能归入鞋面');
 const instruction=p.surface==='sidewall'&&p.material==='leather'?'仅同编号像素内的原非接地皮革嵌片执行本稿配色、图形与相容皮革工艺；保留原嵌片轮廓、纹理与缝边，不扩到周围橡胶、中底或接地外底':capability==='limited'?'仅本区采用稀疏低覆盖表面工艺，保留原底、孔隙或绒毛；不整片涂实、不继承共享层的密集工艺':capability==='layered'?'仅本区逐层处理，相容实体层执行本稿图形/配色，网层保留孔隙并局部低覆盖，未确认层原样':'仅本区相容实体表面执行本稿已定配色、图形与工艺；保留纹理和真实边界';
 return {partId:p.id,surface:p.surface,material:p.material,capability,instruction};
}

export function drawnRegionCount(value:unknown){if(value===undefined)return 0;const map=parseManualPartMap(value);if(!map)throw Error('圈选区域与当前原图不匹配，请核对或清除旧区域');if(!map.flow&&map.parts.length)throw Error('请在区域列表逐区确认位置和实际材质，再开始新设计；旧稿不自动改变');return manualPartSelection(map).surfaces.length;}
