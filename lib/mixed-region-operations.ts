import type {ManualPartMap,ManualShoePart} from './manual-shoe-parts';
import {combinePartMasks,maskArea,type PartMask} from './part-mask.ts';

/** A material split replaces its parent geometry; no material or confirmation is guessed. */
export function splitMaterialRegion(map:ManualPartMap,parentId:string,masks:readonly PartMask[],makeId:()=>string=()=>crypto.randomUUID()):{map:ManualPartMap;children:ManualShoePart[]}{
 const parent=map.parts.find(p=>p.id===parentId);
 if(!parent||parent.kind!=='surface'||!parent.mask)throw Error('先选择一块实际范围，再按材质边界拆分。');
 if(masks.length<2)throw Error('分界线尚未贯穿范围；原范围保持。');
 if(map.parts.length-1+masks.length>100)throw Error('子区数量超过上限，请减少分区；原范围保持。');
 const inside=masks.map(mask=>{
  if(mask.width!==parent.mask!.width||mask.height!==parent.mask!.height)throw Error('子区尺寸与原范围不一致。');
  const clipped=combinePartMasks([mask,parent.mask!],'intersect');
  if(maskArea(clipped)<8)throw Error('有材质子区过小，请重新划分。');
  return clipped;
 });
 for(let i=0;i<inside.length;i++)for(let j=0;j<i;j++)if(maskArea(combinePartMasks([inside[i],inside[j]],'intersect')))throw Error('材质子区相互重叠，请修正分界。');
 const parentLabel=parent.regionLabel||String(map.parts.indexOf(parent)+1);
 if(parentLabel.length>12)throw Error('子区层级过深，请先合并同材质范围。');
 const group=parent.designGroup||(parent.designMode==='independent'?'分区 '+parentLabel:'整体');
 const letter=(at:number)=>{let label='';for(let n=at+1;n>0;n=Math.floor((n-1)/26))label=String.fromCharCode(65+(n-1)%26)+label;return label;};
 if(inside.some((_,i)=>!/^\d{1,3}[A-Z]{0,2}$/.test(parentLabel+letter(i))))throw Error('子区编号层级过深，请先合并同材质范围后再拆分。');
 const children=inside.map((mask,i):ManualShoePart=>({...parent,id:makeId(),parentId:parent.id,regionLabel:parentLabel+letter(i),name:'范围 '+parentLabel+letter(i),mask,points:[],material:'unknown',confirmed:false,selected:false,candidate:false,designMode:'linked',designGroup:group}));
 const at=map.parts.indexOf(parent),parts=[...map.parts.slice(0,at),...children,...map.parts.slice(at+1)];
 return {map:{...map,parts},children};
}

/** One visible label for candidates, confirmed areas and material children alike. */
export function regionDisplayLabel(part:ManualShoePart,index:number){return part.regionLabel||String(index+1);}
export function nextRegionNumber(parts:readonly ManualShoePart[]){return 1+Math.max(0,...parts.map((p,i)=>Number((p.regionLabel||String(i+1)).match(/^\d+/)?.[0]||0)));}
