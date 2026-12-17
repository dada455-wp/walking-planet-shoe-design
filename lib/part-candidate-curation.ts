import {maskArea,type PartMask} from './part-mask.ts';
import {partMaskIntersectionArea} from './part-region-conflicts.ts';

export type CandidateGeometry={mask:PartMask;score?:number};
export type CandidateCurationReason='duplicate'|'nested'|'overlap'|'confirmed-overlap'|'limit';

/** Geometry proposals only: no position, material, confirmation or permission is inferred. */
export function organizePartCandidates<T extends CandidateGeometry>(items:readonly T[],confirmedMasks:readonly PartMask[]=[],options:{maxPrimary?:number}={}){
 const maxPrimary=Number.isFinite(options.maxPrimary)?Math.max(1,Math.min(24,Math.floor(options.maxPrimary!))):24;
 const ranked=items.map((item,index)=>({item,index,area:maskArea(item.mask),score:Number.isFinite(item.score)?item.score!:-index})).sort((a,b)=>b.score-a.score||a.index-b.index);
 const intersections=new Map<string,number>();
 const intersection=(a:typeof ranked[number],b:typeof ranked[number])=>{
  const key=a.index<b.index?a.index+':'+b.index:b.index+':'+a.index;
  let area=intersections.get(key);
  if(area===undefined){area=partMaskIntersectionArea(a.item.mask,b.item.mask);intersections.set(key,area);}
  return area;
 };
 const nested=(a:typeof ranked[number],b:typeof ranked[number])=>{const smaller=Math.min(a.area,b.area);return smaller>0&&intersection(a,b)/smaller>=.95;};
 const decisions:{item:T;reason:CandidateCurationReason}[]=[],reasons=new Map<number,CandidateCurationReason>();
 const unique:typeof ranked=[];
 for(const entry of ranked){
  const duplicate=unique.some(other=>{const inter=intersection(entry,other),union=entry.area+other.area-inter;return union>0&&inter/union>=.8;});
  if(duplicate)reasons.set(entry.index,'duplicate');else unique.push(entry);
 }
 const available=unique.filter(entry=>{
  if(confirmedMasks.some(mask=>partMaskIntersectionArea(entry.item.mask,mask,8)>=8)){reasons.set(entry.index,'confirmed-overlap');return false;}
  return true;
 });
 // A parent containing separate real proposals is an alternative, not one whole-shoe permission.
 const parents=new Set<number>();
 for(const parent of available){
  const children=available.filter(child=>child.area<parent.area&&nested(parent,child));
  if(children.some((a,i)=>children.slice(i+1).some(b=>intersection(a,b)<8)))parents.add(parent.index);
 }
 const chosen:typeof ranked=[];
 for(const entry of available){
  if(parents.has(entry.index)){reasons.set(entry.index,'nested');continue;}
  if(chosen.some(other=>nested(entry,other))){reasons.set(entry.index,'nested');continue;}
  if(chosen.some(other=>intersection(entry,other)>=8)){reasons.set(entry.index,'overlap');continue;}
  if(chosen.length>=maxPrimary){reasons.set(entry.index,'limit');continue;}
  chosen.push(entry);
 }
 for(const entry of ranked){const reason=reasons.get(entry.index);if(reason)decisions.push({item:entry.item,reason});}
 return {primary:chosen.map(entry=>entry.item),alternatives:decisions.map(row=>row.item),decisions};
}
