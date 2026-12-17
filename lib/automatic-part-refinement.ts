import {decodePartMask,encodePartMask,maskArea,maskBounds,partMaskIoU,type PartMask} from './part-mask.ts';
import {partMaskIntersectionArea} from './part-region-conflicts.ts';
import {trimTouchingPanelEdges} from './visible-part-layers.ts';

type Point={x:number;y:number};
type Outline={mask:PartMask;score:number};
type Observation={point:Point;outlines:readonly Outline[]};
export type PartRefinementCrop={left:number;top:number;right:number;bottom:number};

export function partRefinementCrop(mask:PartMask,focusMiddle=false):PartRefinementCrop{
 const {x,y,width:w,height:h}=maskBounds(mask);
 const {width,height}=mask;
 const padding=Math.round(Math.max(w*width,h*height)*(focusMiddle?.05:.08));
 const insetX=focusMiddle?Math.round(w*width*.27):0;
 const insetTop=focusMiddle?Math.round(h*height*.27):0;
 const insetBottom=focusMiddle?Math.round(h*height*.15):0;
 return {left:Math.max(0,Math.round(x*width)-padding+insetX),top:Math.max(0,Math.round(y*height)-padding+insetTop),
  right:Math.min(width-1,Math.round((x+w)*width)-1+padding-insetX),bottom:Math.min(height-1,Math.round((y+h)*height)-1+padding-insetBottom)};
}

const luminance=(p:Uint8Array,i:number)=>(p[i*4]*3+p[i*4+1]*6+p[i*4+2])/10;

/** Select real interior points. Surface contrast steers the search without itself drawing a boundary. */
export function partRefinementSeeds(mask:PartMask,rgba:Uint8Array,fine=false):Point[]{
 const {width,height}=mask,bits=decodePartMask(mask);
 const columns=fine?10:8,rows=fine?8:7;
 const cellWidth=width/columns,cellHeight=height/rows;
 const points:Point[]=[];
 for(let row=0;row<rows;row++)for(let col=0;col<columns;col++){
  let best:Point|undefined,top=-Infinity;
  for(let gy=1;gy<=3;gy++)for(let gx=1;gx<=3;gx++){
   const x=Math.floor(cellWidth*(col+gx/4)),y=Math.floor(cellHeight*(row+gy/4));
   if(x<6||x>=width-6||y<6||y>=height-6)continue;
   const at=y*width+x,inner=[at,at-5,at+5,at-width*5,at+width*5];
   if(inner.some(i=>!bits[i]))continue;
   const values=inner.map(i=>luminance(rgba,i));
   const roughness=Math.max(...values)-Math.min(...values);
   const near=[at-2,at+2,at-width*2,at+width*2].map(i=>luminance(rgba,i));
   const interiorVariation=Math.max(...near)-Math.min(...near);
   const score=(roughness-interiorVariation*1.8)-Math.hypot(gx-2,gy-2)*4;
   if(score>top){best={x:(x+.5)/width,y:(y+.5)/height};top=score;}
  }
  if(best)points.push(best);
 }
 return points;
}

/** Tolerate only a thin margin at an actual part seam, never arbitrary overlaps. */
export function chooseIndependentPartOutlines(parent:PartMask,rgba:Uint8Array,observations:readonly Observation[]){
 const {width,height}=parent,parentArea=maskArea(parent);
 const groups:{outline:Outline;seam:number;seeds:Set<number>}[]=[];
 for(const {point,outlines} of observations){
  const seed=Math.floor(point.y*height)*width+Math.floor(point.x*width);
  for(const outline of outlines){
   if(!Number.isFinite(outline.score)||outline.score<.80)continue;
   const area=maskArea(outline.mask);
   if(area<Math.max(64,parentArea*.018)||area>parentArea*.55)continue;
   const bounds=maskBounds(outline.mask);
   if(bounds.x*width<4||bounds.y*height<4||(bounds.x+bounds.width)*width>width-4||(bounds.y+bounds.height)*height>height-4)continue;
   if(partMaskIntersectionArea(parent,outline.mask)<area*.93)continue;
   const bits=decodePartMask(outline.mask);
   if(!bits[seed])continue;
   const existing=groups.find(group=>partMaskIoU(group.outline.mask,outline.mask)>=.68);
   if(existing){existing.seeds.add(seed);continue;}
   const seam=partSeamEvidence(bits,rgba,width,height);
   if(seam<.25)continue;
   groups.push({outline,seam,seeds:new Set([seed])});
  }
 }
 const supported=groups.filter(g=>g.seeds.size>=2||g.outline.score>=.91&&g.seam>=.43);
 supported.sort((a,b)=>quality(b)-quality(a));
 function quality(g:typeof groups[number]){
  return Math.sqrt(maskArea(g.outline.mask))*g.outline.score*(.28+g.seam)*Math.min(1.35,.9+g.seeds.size*.12);
 }
 const selected:Outline[]=[];
 for(const {outline} of supported){
  const mask=trimTouchingPanelEdges(outline.mask,selected.map(item=>item.mask));
  if(!mask)continue;
  selected.push({...outline,mask});
  if(selected.length===4)break;
 }
 return selected;
}

/** Do not offer texture extraction from a crop touching background or an
 * unverified top edge (e.g. collar, lining, tongue, or laces). */
export function partNeedsProtectionReview(mask:PartMask,foreground:Uint8Array,upperDepth:Uint16Array){
 const bits=decodePartMask(mask);
 let area=0,outside=0,upper=0;
 const rim=Math.max(10,Math.round(mask.height*.043));
 for(let i=0;i<bits.length;i++)if(bits[i]){
  area++;
  if(!foreground[i])outside++;
  else if(upperDepth[i]<=rim)upper++;
 }
 return !area||outside>area*.025||upper>area*.16;
}

/** For each pixel, measure down from the nearest background above it, including
 * visible gaps under a raised pull tab, instead of using a whole-shoe height rule. */
export function shoeUpperDepth(foreground:Uint8Array,width:number,height:number){
 const depth=new Uint16Array(foreground.length);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const i=y*width+x;
  if(foreground[i])depth[i]=1+(y?depth[i-width]:0);
 }
 return depth;
}

/** Measure local cross-boundary color or texture change; shadows within a flat piece are weak evidence. */
function partSeamEvidence(bits:Uint8Array,rgba:Uint8Array,width:number,height:number){
 let seen=0,different=0;
 for(let y=5;y<height-5;y++)for(let x=5;x<width-5;x++){
  const at=y*width+x;
  if(!bits[at])continue;
  for(const step of [-1,1,-width,width]){
   if(bits[at+step]||bits[at+step*3]||!bits[at-step*2])continue;
   const inside=at-step*2,outside=at+step*3,tangent=Math.abs(step)===width?1:width;
   const insideTexture=Math.abs(luminance(rgba,inside-tangent)-luminance(rgba,inside+tangent));
   const outsideTexture=Math.abs(luminance(rgba,outside-tangent)-luminance(rgba,outside+tangent));
   const insideColor=(luminance(rgba,inside)+luminance(rgba,inside+tangent))/2;
   const outsideColor=(luminance(rgba,outside)+luminance(rgba,outside+tangent))/2;
   seen++;
   if(Math.abs(insideColor-outsideColor)>14||Math.abs(insideTexture-outsideTexture)>18)different++;
  }
 }
 return seen?different/seen:0;
}

export function cropLocalPartMask(mask:PartMask,crop:PartRefinementCrop){
 const width=crop.right-crop.left+1,height=crop.bottom-crop.top+1,source=decodePartMask(mask);
 const pixels=new Uint8Array(width*height);
 for(let y=0;y<height;y++){
  const start=(crop.top+y)*mask.width+crop.left;
  pixels.set(source.subarray(start,start+width),y*width);
 }
 return encodePartMask(pixels,width,height);
}

export function placeLocalPartMask(mask:PartMask,crop:PartRefinementCrop,width:number,height:number){
 const source=decodePartMask(mask),pixels=new Uint8Array(width*height);
 for(let y=0;y<mask.height;y++)pixels.set(source.subarray(y*mask.width,(y+1)*mask.width),(crop.top+y)*width+crop.left);
 return encodePartMask(pixels,width,height);
}
