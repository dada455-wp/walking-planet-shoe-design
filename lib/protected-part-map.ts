import {SNEAKER_PROTECTED_PARTS} from './sneaker-rulebook.ts';
/** A segmentation guide is never a replacement shoe. RGB values below are IDs, not paint. */
export const PROTECTED_PART_MAP_FORMAT = 'paired-protected-parts-v2';
export const ORIGINAL_PART_RESTORE_FORMAT = 'original-color-paired-parts-v4154';
export const PROTECTED_PARTS = SNEAKER_PROTECTED_PARTS;
export const PROTECTED_PART_RULE = PROTECTED_PARTS.map(p=>p.name).join('；');
export function protectedPartMapPrompt(){
  const colors=PROTECTED_PARTS.map(p=>`${p.id}: RGB(${p.color.join(',')}) = ${p.name}`).join('\n');
  return `AUTOMATIC_PROTECTED_PARTS_V2 — OUTPUT A PART-ID MAP, NOT A PHOTO OR ORIGINAL-COLOR GUESS.
INPUT 1 RESTORE_PART_BOARD is one fixed 1536x1024 evidence board. TOP half y=0..511 is the CURRENT exterior design. BOTTOM half y=512..1023 is this exact shoe's frozen ORIGINAL exterior. Each half has its own existing coordinates. INPUT 2 ORIGINAL_LEFT_OUTER confirms original identity only. No creative reference or style is authorized.
Locate ALL listed visible protected parts in BOTH halves. No person will draw a region or choose a mask. Return ONE 1536x1024 map: keep the top and bottom coordinates separately, matching the exact silhouette, scale, seams and padding of INPUT 1. Do not align, move, zoom, mirror, redraw or exchange the two shoes. No replacement photo, shoe pieces, text, legend, divider, shadows or texture.
Use these SAME fixed IDs in both halves, regardless of actual colors:
${colors}
Everything else is solid RGB(0,0,0): background; empty holes; ordinary removable laces; added independent outer laces and their NEW attachment pieces; all permitted artwork, non-metal designed Logos, lower independent heel panels and non-ground midsole sidewalls. At overlaps label only the visible frontmost component; never fill an occluded underlying panel. Keep foreground ordinary laces black in the map even when they cross a protected tongue. Original marks on a protected tongue/collar/tab belong to that protected component, not to the permitted non-metal designed Logo category.
Fill COMPLETE seam-bounded protected panels, not outlines: the complete shoe tongue including its face, label, wordmark, woven tab and original marks; the whole original collar-wrap including textile, mesh, knit, leather or synthetic material, NOT merely the opening rim. Collar is the component that forms the opening, NOT an independent lower heel panel. Include visible lining, quick-lace system and original guide pieces only when actually present; do not confuse ordinary laces with Quicklace. Include original eyelet rims but keep hole interiors empty. Include decorative cords and original colored piping separately from ordinary laces. Ground-contact outsole includes the complete tread and its visible side rim, wrap and upturned edges, NOT the separate non-ground midsole.
These are categorical labels, never the original or CURRENT theme colors. A black original tongue and a beige designed tongue BOTH get red ID 1; a white original collar and pink designed collar BOTH get green ID 2. The website reads actual colors directly from original photo pixels for each matching part, keeps CURRENT_TARGET geometry and texture, never copies generated shoe pixels and leaves everything outside the target part masks unchanged. Do not omit a part merely because its current color appears close to the original.`;
}

export function originalPartRestorePrompt(){
  return protectedPartMapPrompt()
    .replace('AUTOMATIC_PROTECTED_PARTS_V2','LOCATE_PROTECTED_PARTS_V4154')
    .replace('INPUT 1 RESTORE_PART_BOARD','INPUT 1 CURRENT_TARGET')
    .replace('shoe pieces, text, legend, divider, shadows or texture.','shoe pieces, text, legend, divider, shadows or texture. Fill each visible protected component with a flat, fully opaque label. Keep empty margins and everything excluded solid black. Preserve the original left and right endpoints of each corresponding part in its own half.')
    .replace('the complete shoe tongue including its face, label, wordmark, woven tab and original marks','the entire tongue from root to top, including all visible faces between crossing laces, the side edges and binding, label, wordmark, pull/woven tab and any original marks');
}
export type PartBounds={left:number;top:number;right:number;bottom:number;count:number};
export function partBounds(labels:Uint8Array,width:number,height:number,id?:number):PartBounds|undefined{
  let left=width,top=height,right=-1,bottom=-1,count=0;
  for(let p=0;p<labels.length;p++)if(id===undefined?labels[p]>0:labels[p]===id){const x=p%width,y=Math.floor(p/width);left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);count++;}
  return count?{left,top,right,bottom,count}:undefined;
}
/** Accept ordinary PNG antialiasing, never interpret photographic colors as a valid part map. */
export function decodeProtectedParts(pixels:Uint8ClampedArray,width:number,height:number){
  if(pixels.length!==width*height*4)throw new Error('部件定位图尺寸不一致，当前设计保持。');
  const labels=new Uint8Array(width*height);let unknown=0,marked=0;
  for(let p=0;p<labels.length;p++){
    const i=p*4,rgb=[pixels[i],pixels[i+1],pixels[i+2]];
    if(pixels[i+3]<250)throw new Error('部件定位图不完整，当前设计保持。');
    if(Math.max(...rgb)<42||Math.min(...rgb)>238)continue; // also tolerate neutral white padding
    let best=0,error=Infinity;
    for(const part of PROTECTED_PARTS){const norm=part.color.reduce<number>((sum,v)=>sum+v*v,0),a=Math.min(1,part.color.reduce<number>((sum,v,c)=>sum+v*rgb[c],0)/norm),d=Math.hypot(...part.color.map((v,c)=>rgb[c]-a*v));if(a>=.35&&d<error){error=d;best=part.id;}}
    if(error>34){unknown++;continue;}labels[p]=best;marked++;
  }
  if(!marked||unknown>Math.max(12,marked*.025))throw new Error('图片服务未返回有效部件定位图，当前设计未替换；不是恢复成功。');
  return labels;
}
function nearestField(labels:Uint8Array,width:number,height:number,id:number){
  const nearest=new Int32Array(labels.length).fill(-1),dist=new Uint32Array(labels.length).fill(0x3fffffff);
  for(let p=0;p<labels.length;p++)if(labels[p]===id){nearest[p]=p;dist[p]=0;}
  const visit=(p:number,q:number,cost:number)=>{if(q>=0&&q<dist.length&&dist[q]+cost<dist[p]){dist[p]=dist[q]+cost;nearest[p]=nearest[q];}};
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){const p=y*width+x;if(x)visit(p,p-1,3);if(y){visit(p,p-width,3);if(x)visit(p,p-width-1,4);if(x+1<width)visit(p,p-width+1,4);}}
  for(let y=height-1;y>=0;y--)for(let x=width-1;x>=0;x--){const p=y*width+x;if(x+1<width)visit(p,p+1,3);if(y+1<height){visit(p,p+width,3);if(x)visit(p,p+width-1,4);if(x+1<width)visit(p,p+width+1,4);}}
  return nearest;
}
function integralLight(pixels:Uint8ClampedArray,width:number,height:number){
  const stride=width+1,data=new Float64Array(stride*(height+1));
  for(let y=0;y<height;y++){let row=0;for(let x=0;x<width;x++){const i=(y*width+x)*4;row+=(pixels[i]+pixels[i+1]+pixels[i+2])/3;data[(y+1)*stride+x+1]=data[y*stride+x+1]+row;}}
  return (x:number,y:number)=>{const x0=Math.max(0,x-4),x1=Math.min(width,x+5),y0=Math.max(0,y-4),y1=Math.min(height,y+5);return (data[y1*stride+x1]-data[y0*stride+x1]-data[y1*stride+x0]+data[y0*stride+x0])/((x1-x0)*(y1-y0));};
}

type RestoreFrame={pixels:Uint8ClampedArray;labels:Uint8Array;foreground:Uint8Array;width:number;height:number};
const relative=(value:number,start:number,end:number)=>(value-start)/Math.max(1,end-start);
const interpolate=(value:number,start:number,end:number)=>Math.round(start+value*(end-start));

function boundsInPhoto(frame:RestoreFrame,id:number,name:string){
  const area=partBounds(frame.labels,frame.width,frame.height,id);
  if(!area)return;
  let outside=0;
  for(let y=area.top;y<=area.bottom;y++)for(let x=area.left;x<=area.right;x++){
    const p=y*frame.width+x;
    if(frame.labels[p]===id&&!frame.foreground[p])outside++;
  }
  if(outside>Math.max(3,area.count*.04))throw Error(`「${name}」的定位超出鞋体边界，未应用恢复。`);
  return area;
}

function overlapInBounds(from:RestoreFrame,to:RestoreFrame,a:PartBounds,b:PartBounds,id:number){
  let hits=0;
  for(let y=a.top;y<=a.bottom;y++)for(let x=a.left;x<=a.right;x++){
    if(from.labels[y*from.width+x]!==id)continue;
    const ox=interpolate(relative(x,a.left,a.right),b.left,b.right);
    const oy=interpolate(relative(y,a.top,a.bottom),b.top,b.bottom);
    if(to.labels[oy*to.width+ox]===id)hits++;
  }
  return hits/a.count;
}

function originalColorAt(frame:RestoreFrame,donor:number,id:number){
  const x=donor%frame.width,y=Math.floor(donor/frame.width),start=donor*4;
  const sum=[0,0,0];
  let samples=0;
  // Average only similar neighboring original pixels so a label or color boundary stays distinct.
  for(let yy=Math.max(0,y-1);yy<=Math.min(frame.height-1,y+1);yy++)for(let xx=Math.max(0,x-1);xx<=Math.min(frame.width-1,x+1);xx++){
    const p=yy*frame.width+xx,i=p*4;
    if(frame.labels[p]!==id||!frame.foreground[p])continue;
    const distance=(frame.pixels[i]-frame.pixels[start])**2+(frame.pixels[i+1]-frame.pixels[start+1])**2+(frame.pixels[i+2]-frame.pixels[start+2])**2;
    if(distance>18**2)continue;
    for(let c=0;c<3;c++)sum[c]+=frame.pixels[i+c];
    samples++;
  }
  return sum.map(channel=>Math.round(channel/samples));
}

/** Coordinates come from the labels. The restored RGB comes from this draft's original photograph. */
export function restoreMeasuredPartColors(current:RestoreFrame,original:RestoreFrame){
  for(const frame of [current,original]){
    const size=frame.width*frame.height;
    if(frame.pixels.length!==size*4||frame.labels.length!==size||frame.foreground.length!==size)throw Error('保护件与照片尺寸不对应，未应用恢复。');
  }
  const output=current.pixels.slice(),mean=integralLight(current.pixels,current.width,current.height);
  const parts:{name:string;changed:number}[]=[];
  let changedPixels=0;
  const currentShoe=partBounds(current.foreground,current.width,current.height);
  const originalShoe=partBounds(original.foreground,original.width,original.height);
  if(!currentShoe||!originalShoe)throw Error('原鞋或当前稿轮廓无法定位，未应用恢复。');
  for(const [frame,shoe] of [[current,currentShoe],[original,originalShoe]] as const){
    if(frame.labels.reduce((count,id)=>count+Number(id>0),0)>shoe.count*.78)
      throw Error('保护件定位覆盖了过多鞋身，未应用恢复。');
  }
  for(const {id,name} of PROTECTED_PARTS){
    const to=boundsInPhoto(current,id,name),from=boundsInPhoto(original,id,name);
    if(!to&&!from&&id!==2&&id!==8)continue;
    if(!to||!from)throw Error(`「${name}」在原鞋和当前稿中未能同时定位，未应用恢复。`);
    const ratio=(to.count/currentShoe.count)/(from.count/originalShoe.count);
    const center=(part:PartBounds,shoe:PartBounds)=>[relative((part.left+part.right)/2,shoe.left,shoe.right),relative((part.top+part.bottom)/2,shoe.top,shoe.bottom)];
    const a=center(to,currentShoe),b=center(from,originalShoe);
    if(ratio<.45||ratio>2.25||Math.hypot(a[0]-b[0],a[1]-b[1])>.15||
      Math.min(overlapInBounds(current,original,to,from,id),overlapInBounds(original,current,from,to,id))<.65)
      throw Error(`「${name}」的两张图定位范围不一致，未应用恢复。`);
    // Limit nearest-neighbor search to normal registration and left-over occlusion at a part edge.
    const radius=Math.max(2,Math.min(8,Math.round(Math.max(original.width,original.height)/220)));
    let written=0, changed=0, verified=0;
    for(let y=to.top;y<=to.bottom;y++)for(let x=to.left;x<=to.right;x++){
      const p=y*current.width+x;
      if(current.labels[p]!==id||!current.foreground[p])continue;
      const ox=interpolate(relative(x,to.left,to.right),from.left,from.right);
      const oy=interpolate(relative(y,to.top,to.bottom),from.top,from.bottom);
      let donor=oy*original.width+ox;
      if(original.labels[donor]!==id||!original.foreground[donor]){
        donor=-1;
        let best=radius*radius+1;
        for(let sy=Math.max(from.top,oy-radius);sy<=Math.min(from.bottom,oy+radius);sy++)for(let sx=Math.max(from.left,ox-radius);sx<=Math.min(from.right,ox+radius);sx++){
          const q=sy*original.width+sx,dist=(sy-oy)**2+(sx-ox)**2;
          if(dist<best&&original.labels[q]===id&&original.foreground[q]){best=dist;donor=q;}
        }
      }
      if(donor<0)continue;
      const i=p*4,j=donor*4;
      const light=(current.pixels[i]+current.pixels[i+1]+current.pixels[i+2])/3;
      const alreadyMatches=[0,1,2].every(c=>current.pixels[i+c]===original.pixels[j+c]);
      if(alreadyMatches){written++;verified++;continue;}
      const donorColor=originalColorAt(original,donor,id);
      const detail=Math.max(.92,Math.min(1.08,light/Math.max(1,mean(x,y))));
      let different=false,withinOriginal=true;
      for(let c=0;c<3;c++){
        const source=donorColor[c];
        output[i+c]=Math.round(source*detail);
        different ||= output[i+c]!==current.pixels[i+c];
        withinOriginal &&= Math.abs(output[i+c]-source)<=Math.max(1,Math.ceil(source*.08));
      }
      if(withinOriginal)verified++;
      if(different)changed++;
      written++;
    }
    if(written<to.count*.94||verified!==written)throw Error(`「${name}」的原鞋颜色无法完整对应，未应用恢复。`);
    parts.push({name,changed});
    changedPixels+=changed;
  }
  return {pixels:output,parts,changedPixels};
}
/** Only measured donor colors are transferred; target shape/alpha and all unlabelled bytes stay exact. */
export function transferProtectedPartColors(current:Uint8ClampedArray,original:Uint8ClampedArray,targetLabels:Uint8Array,originalLabels:Uint8Array,width:number,height:number,originalWidth:number,originalHeight:number){
  if(current.length!==width*height*4||original.length!==originalWidth*originalHeight*4||targetLabels.length!==width*height||originalLabels.length!==originalWidth*originalHeight)throw new Error('部件与照片不对应，未应用恢复。');
  const output=new Uint8ClampedArray(current),mean=integralLight(current,width,height),targetAll=partBounds(targetLabels,width,height),donorAll=partBounds(originalLabels,originalWidth,originalHeight);
  if(!targetAll||!donorAll)throw new Error('未找到完整保护部件，当前设计保持。');
  const parts:{name:string;pixels:number;changed:number}[]=[];let changedPixels=0;
  // An exterior whole-shoe restore cannot silently omit the opening/collar or outsole.
  for(const id of [2,8])if(!partBounds(targetLabels,width,height,id)||!partBounds(originalLabels,originalWidth,originalHeight,id))throw new Error('部件定位遗漏整片领口或接地外底，未把局部结果记为恢复完成。');
  for(const part of PROTECTED_PARTS){
    const t=partBounds(targetLabels,width,height,part.id),o=partBounds(originalLabels,originalWidth,originalHeight,part.id);
    if(!t&&!o)continue;
    if(!t||!o)throw new Error(`本款${part.name}的原鞋与当前定位不成对，未应用恢复。`);
    const share=t.count/targetAll.count/(o.count/donorAll.count);
    if(share<.15||share>6.5)throw new Error(`本款${part.name}的定位范围差异过大，当前设计保持。`);
    const nearest=nearestField(originalLabels,originalWidth,originalHeight,part.id);let changed=0;
    for(let y=t.top;y<=t.bottom;y++)for(let x=t.left;x<=t.right;x++){
      const p=y*width+x;if(targetLabels[p]!==part.id)continue;
      const ox=Math.round(o.left+(x-t.left)/Math.max(1,t.right-t.left)*(o.right-o.left)),oy=Math.round(o.top+(y-t.top)/Math.max(1,t.bottom-t.top)*(o.bottom-o.top)),op=nearest[oy*originalWidth+ox];
      if(op<0)throw new Error('原鞋部件颜色无法读取，当前设计保持。');
      const px=op%originalWidth,py=Math.floor(op/originalWidth),rgb=[0,0,0];let samples=0;
      // Smooth only within the same real original part. Never borrow a neighboring design color.
      for(let yy=Math.max(0,py-2);yy<=Math.min(originalHeight-1,py+2);yy++)for(let xx=Math.max(0,px-2);xx<=Math.min(originalWidth-1,px+2);xx++){const q=yy*originalWidth+xx;if(originalLabels[q]!==part.id)continue;samples++;for(let c=0;c<3;c++)rgb[c]+=original[q*4+c];}
      const i=p*4,light=(current[i]+current[i+1]+current[i+2])/3,factor=Math.min(2.5,light/Math.max(8,mean(x,y)));let different=false;
      for(let c=0;c<3;c++){const value=Math.round(Math.min(255,Math.max(0,rgb[c]/samples)*factor));if(value!==current[i+c])different=true;output[i+c]=value;}
      if(different){changed++;changedPixels++;}
    }
    parts.push({name:part.name,pixels:t.count,changed});
  }
  return {pixels:output,changedPixels,parts};
}
