import type {ManualPartMap,ManualShoePart} from './manual-shoe-parts';
import {combinePartMasks,maskArea,polygonPartMask,type PartMask} from './part-mask.ts';

/** The task comparison used by the historical generation guard, without normalization. */
export function sameManualPartTask(a:ManualShoePart,b:ManualShoePart){
 return a.material===b.material&&a.surface===b.surface&&(a.designMode||'linked')==='linked'&&(b.designMode||'linked')==='linked'&&(a.designGroup||'整体')===(b.designGroup||'整体')&&(a.designNote||'')===(b.designNote||'');
}

/** RLE intersection; stopAt is only for threshold queries, never for reported pixel counts. */
export function partMaskIntersectionArea(a:PartMask,b:PartMask,stopAt=Infinity){
 if(a.width!==b.width||a.height!==b.height)return 0;
 let i=0,j=0,ae=a.runs[0],be=b.runs[0],at=0,area=0;
 while(i<a.runs.length&&j<b.runs.length){
  const end=Math.min(ae,be);
  if(i%2&&j%2){area+=end-at;if(area>=stopAt)return area;}
  at=end;
  if(ae===end){i++;ae+=a.runs[i]||0;}
  if(be===end){j++;be+=b.runs[j]||0;}
 }
 return area;
}
export function partMasksOverlap(a:PartMask,b:PartMask,minArea=8){return partMaskIntersectionArea(a,b,minArea)>=minArea;}

const regionMask=(map:ManualPartMap,p:ManualShoePart)=>p.mask||polygonPartMask(p.points,map.width||1024,map.height||1024);
const mergeable=(a:ManualShoePart,b:ManualShoePart)=>a.kind==='surface'&&b.kind==='surface'&&a.confirmed===true&&b.confirmed===true&&a.selected&&b.selected&&!a.candidate&&!b.candidate&&a.material!=='unknown'&&b.material!=='unknown'&&a.surface!=='unconfirmed'&&b.surface!=='unconfirmed'&&sameManualPartTask(a,b);
export type PartRegionOverlap={otherId:string;otherName:string;area:number;reason:'compatible'|'task'|'preserve'|'protected';canMerge:boolean};

/** The caller supplies the proposed participation state; this never confirms or edits a region. */
export function listPartRegionOverlaps(map:ManualPartMap,current:ManualShoePart):PartRegionOverlap[]{
 const own=regionMask(map,current),result:PartRegionOverlap[]=[];
 for(const other of map.parts){
  if(other.id===current.id||other.candidate)continue;
  if(other.kind==='surface'&&!other.selected&&other.surface==='unconfirmed')continue;
  const area=partMaskIntersectionArea(own,regionMask(map,other));
  if(area<8)continue;
  const reason=other.kind!=='surface'?'protected':!other.selected?'preserve':sameManualPartTask(current,other)?'compatible':'task';
  result.push({otherId:other.id,otherName:other.name,area,reason,canMerge:reason==='compatible'&&mergeable(current,other)});
 }
 return result;
}
export function listPartConfirmationConflicts(map:ManualPartMap,current:ManualShoePart){return listPartRegionOverlaps(map,current).filter(row=>row.reason!=='compatible');}

/** Explicit subtraction only changes the current region, then withdraws its old permission. */
export function subtractPartConfirmationConflicts(map:ManualPartMap,currentId:string):ManualPartMap{
 const current=map.parts.find(p=>p.id===currentId);
 if(!current||current.kind!=='surface')throw Error('先选择需要减去冲突的鞋身范围。');
 const conflicts=listPartConfirmationConflicts(map,{...current,selected:true,candidate:false});
 if(!conflicts.length)return map;
 const ids=new Set(conflicts.map(row=>row.otherId)),cuts=map.parts.filter(p=>ids.has(p.id)).map(p=>regionMask(map,p));
 const mask=combinePartMasks([regionMask(map,current),...cuts],'subtract');
 if(maskArea(mask)<8)throw Error('减去冲突后范围不足8像素；原范围保持，请重画或取消本区。');
 return {...map,parts:map.parts.map(p=>p.id===currentId?{...p,mask,points:[],candidate:false,confirmed:false,selected:false}:p)};
}

/** An explicit, all-or-nothing merge. Different materials, positions, notes or modes never merge. */
export function mergeLinkedPartRegions(map:ManualPartMap,ids:readonly string[]):ManualPartMap{
 const unique=[...new Set(ids)];
 if(unique.length<2)throw Error('请至少选择两块同任务范围。');
 const regions=unique.map(id=>map.parts.find(p=>p.id===id));
 if(regions.some(p=>!p))throw Error('合并范围已变化；原范围保持。');
 const selected=regions as ManualShoePart[],first=selected[0];
 if(!selected.every(p=>mergeable(first,p)))throw Error('只能显式合并同位置、同材质、同联动组和完全相同备注的已确认参与范围；原范围保持。');
 const mergedIds=new Set(unique),others=map.parts.filter(p=>!mergedIds.has(p.id));
 const cuts=others.filter(p=>!p.candidate&&(p.kind!=='surface'||!p.selected&&p.surface!=='unconfirmed')).map(p=>regionMask(map,p));
 let mask=combinePartMasks(selected.map(p=>regionMask(map,p)));
 if(cuts.length)mask=combinePartMasks([mask,...cuts],'subtract');
 if(maskArea(mask)<8)throw Error('合并范围被保护或保留范围覆盖；原范围保持。');
 const merged:ManualShoePart={...first,mask,points:[],designMode:'linked',candidate:false,confirmed:false,selected:false};
 if(listPartConfirmationConflicts({...map,parts:others},{...merged,selected:true,confirmed:true}).length)throw Error('合并后仍与其他任务冲突；请先减去冲突，原范围保持。');
 const firstIndex=map.parts.indexOf(first);
 return {...map,parts:map.parts.flatMap((p,i)=>i===firstIndex?[merged]:mergedIds.has(p.id)?[]:[p])};
}
