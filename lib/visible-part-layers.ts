import {combinePartMasks,decodePartMask,maskArea,maskAt,type PartMask} from './part-mask.ts';
import {partMaskIntersectionArea} from './part-region-conflicts.ts';
import {organizePartCandidates} from './part-candidate-curation.ts';

type Point = {x:number;y:number;add:boolean};
type Candidate = {mask:PartMask;score:number;boundaryWarning?:string;alternative?:true};
type LayerCheck<T> = {parent:T;points:Point[];remainder:PartMask;children:readonly T[]};
const OVERLAP_WARNING = '候选边界有重叠，尚未核清分界。请沿原鞋可见边缘拆分或修边';
const ENVELOPE_WARNING = '这个大范围同时包含多个候选边界。请核清实际部件并拆分后再确认';

/** Resolve only a thin registration fringe between independently proposed outlines. */
export function trimTouchingPanelEdges(mask:PartMask, neighbours:readonly PartMask[]):PartMask|undefined {
  const area=maskArea(mask);
  const contacts:PartMask[]=[];
  let overlapBudget=area*.01;
  for(const neighbour of neighbours){
    const shared=partMaskIntersectionArea(mask,neighbour);
    if(!shared)continue;
    if(shared>overlapBudget||shared>maskArea(neighbour)*.01)return;
    overlapBudget-=shared;
    contacts.push(neighbour);
  }
  if(!contacts.length)return mask;

  const {width,height}=mask;
  const panel=decodePartMask(mask);
  const insideTwoPixels=(bits:Uint8Array,index:number)=>{
    const x=index%width,y=Math.floor(index/width);
    if(x<2||y<2||x>=width-2||y>=height-2)return false;
    for(let dy=-2;dy<=2;dy++){
      const span=2-Math.abs(dy);
      for(let dx=-span;dx<=span;dx++)if(!bits[index+dy*width+dx])return false;
    }
    return true;
  };
  for(const neighbour of contacts){
    const bits=decodePartMask(neighbour);
    for(let i=0;i<bits.length;i++){
      if(panel[i]&&bits[i]&&insideTwoPixels(panel,i)&&insideTwoPixels(bits,i))return;
    }
  }
  return combinePartMasks([mask,...contacts],'subtract');
}

/** Two well-separated samples inside the actual mask, including concave or split areas. */
function interiorPoints(mask:PartMask,add:boolean):Point[] {
  const {width,height}=mask;
  const pixels=decodePartMask(mask);
  const depth=new Uint16Array(pixels.length);
  let first=-1;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const i=y*width+x;
    if(!pixels[i])continue;
    depth[i]=1+Math.min(x?depth[i-1]:0,y?depth[i-width]:0);
  }
  for(let y=height-1;y>=0;y--)for(let x=width-1;x>=0;x--){
    const i=y*width+x;
    if(!depth[i])continue;
    depth[i]=Math.min(depth[i],1+Math.min(x+1<width?depth[i+1]:0,y+1<height?depth[i+width]:0));
    if(depth[i]>=2&&(first<0||depth[i]>depth[first]))first=i;
  }
  if(first<0)return [];
  const fx=first%width,fy=Math.floor(first/width);
  let second=-1,score=0;
  for(let i=0;i<depth.length;i++){
    if(depth[i]<2)continue;
    const distance=(i%width-fx)**2+(Math.floor(i/width)-fy)**2;
    if(distance<9)continue;
    const value=distance*(1+depth[i]/depth[first]);
    if(value>score){second=i;score=value;}
  }
  if(second<0)return [];
  return [first,second].map(i=>({x:(i%width+.5)/width,y:(Math.floor(i/width)+.5)/height,add}));
}

/** A second image query must support both the remaining visible shape and the separate child boundary. */
function supportsRemainder(answer:Candidate,check:LayerCheck<Candidate>){
  if(!Number.isFinite(answer.score)||answer.score<.7)return false;
  if(!check.points.every(point=>maskAt(answer.mask,point.x,point.y)===point.add))return false;
  const common=partMaskIntersectionArea(answer.mask,check.remainder);
  if(common<maskArea(check.remainder)*.9||common<maskArea(answer.mask)*.9)return false;
  return check.children.every(child=>{
    const shared=partMaskIntersectionArea(answer.mask,child.mask);
    return shared<8||shared<=maskArea(child.mask)*.05;
  });
}

/** Suggest visible layers only when the image recheck supports the exact geometric subtraction. */
export async function separateVisiblePartLayers<T extends Candidate>(
  candidates:readonly T[],
  recheck:(check:LayerCheck<T>)=>Promise<readonly Candidate[]>,
  maxRechecks:number,
):Promise<T[]> {
  const output=[...candidates];
  const areas=candidates.map(candidate=>maskArea(candidate.mask));
  const intersections=candidates.map((a,i)=>candidates.map((b,j)=>j>i?partMaskIntersectionArea(a.mask,b.mask):0));
  const common=(a:number,b:number)=>intersections[Math.min(a,b)][Math.max(a,b)];
  const contains=(parent:number,child:number)=>!candidates[parent].alternative&&!candidates[child].alternative
    &&areas[parent]>areas[child]&&common(parent,child)>=Math.max(8,areas[child]*.95)
    &&common(parent,child)<.8*(areas[parent]+areas[child]-common(parent,child));
  const childrenByParent=new Map<number,number[]>();
  for(let child=0;child<candidates.length;child++){
    const parents=candidates.map((_,i)=>i).filter(parent=>contains(parent,child)).sort((a,b)=>areas[a]-areas[b]);
    const parent=parents[0];
    if(parent===undefined||parents.slice(1).some(ancestor=>!contains(ancestor,parent)))continue;
    childrenByParent.set(parent,[...(childrenByParent.get(parent)||[]),child]);
  }
  let rechecks=0;
  for(const [index,childIndices] of childrenByParent){
    if(rechecks>=maxRechecks)break;
    const parent=candidates[index],children=childIndices.map(child=>candidates[child]);
    if(children.some(child=>child.boundaryWarning))continue;
    if(childIndices.some((a,i)=>childIndices.slice(i+1).some(b=>common(a,b)>=8)))continue;
    const remainder=combinePartMasks([parent.mask,...children.map(child=>child.mask)],'subtract');
    if(maskArea(remainder)<Math.max(8,areas[index]*.12))continue;
    const positive=interiorPoints(remainder,true);
    const negatives=children.map(child=>interiorPoints(combinePartMasks([child.mask,parent.mask],'intersect'),false));
    if(positive.length<2||negatives.some(points=>points.length<2))continue;
    const check={parent,points:[...positive,...negatives.flat()],remainder,children};
    rechecks++;
    const answers=await recheck(check);
    if(answers.some(answer=>supportsRemainder(answer,check)))output[index]={...parent,mask:remainder};
  }

  const available=output.flatMap((candidate,index)=>candidate.boundaryWarning||candidate.alternative?[]:[{index,mask:candidate.mask,score:candidate.score}]);
  const organized=organizePartCandidates(available);
  const alternatives=new Map(organized.decisions.map(({item,reason})=>[item.index,reason]));
  return output.map((candidate,index)=>{
    if(candidate.boundaryWarning)return {...candidate,alternative:true};
    if(candidate.alternative)return candidate;
    const reason=alternatives.get(index);
    if(!reason)return candidate;
    // A contained outline can be another model scale for the same piece.
    // An envelope or partial crossing needs repair before that alternative is used.
    const envelope=reason==='nested'&&organized.primary.filter(part=>contains(index,part.index)).length>=2;
    const warning=envelope?ENVELOPE_WARNING:reason==='overlap'?OVERLAP_WARNING:undefined;
    return {...candidate,alternative:true,...(warning?{boundaryWarning:warning}:{})};
  });
}
