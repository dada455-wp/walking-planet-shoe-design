import {decodeProtectedParts,PROTECTED_PART_RULE,restoreMeasuredPartColors} from './protected-part-map.ts';
import {PROTECTED_PHOTO_RESTORE_FORMAT,restoreNaturalProtectedColors} from './protected-photo-restore.ts';
import {foregroundSilhouette} from './design-geometry.ts';
export {protectedPhotoRestorePrompt} from './protected-photo-restore.ts';
export {ORIGINAL_PART_RESTORE_FORMAT,originalPartRestorePrompt,protectedPartMapPrompt} from './protected-part-map.ts';
export const PROTECTED_RESTORE_MASK_ROLE='RESTORE_REGION_MASK';
export const AUTOMATIC_PROTECTED_RESTORE_FORMAT=PROTECTED_PHOTO_RESTORE_FORMAT;
export const AUTOMATIC_PROTECTED_RESTORE_SIZE='1536x1024';
export const PROTECTED_RESTORE_RULE_TEXT=`自动恢复本款原鞋颜色：${PROTECTED_PART_RULE}。保留当前轮廓和纹理，不拼接重新生成的鞋片；普通鞋带及其他设计保持`;
export const PROTECTED_RESTORE_PROGRESS_EVENT='soleform-protected-restore-progress';
export type ProtectedRestoreNotice={draftId:string;status:'working'|'error'|'done'|'unchanged';stage:'preparing'|'waiting'|'applying';text:string;startedAt:number;updatedAt:number};
const notices=new Map<string,ProtectedRestoreNotice>();
export function getProtectedRestoreNotice(id:string){return notices.get(id);}
export function reportProtectedRestore(id:string,status:ProtectedRestoreNotice['status'],text:string,stage:ProtectedRestoreNotice['stage']='preparing',restart=false){
 const now=Date.now(),notice:ProtectedRestoreNotice={draftId:id,status,stage,text,startedAt:!restart&&notices.get(id)?.startedAt||now,updatedAt:now};
 notices.set(id,notice);if(notices.size>100)notices.delete(notices.keys().next().value!);
 if(typeof window!=='undefined')window.dispatchEvent(new CustomEvent(PROTECTED_RESTORE_PROGRESS_EVENT,{detail:notice}));
 return notice;
}
/** A local left-outer restore needs this draft's left-outer original, not an unrelated medial/four-view upgrade. */
export function protectedRestoreOriginal<T>(photos:readonly {viewId?:string;file:T}[]|undefined){
 if(!photos?.length)throw new Error('这款旧设计没有保存对应左外侧原鞋，无法恢复原色；当前设计保持不变。');
 const explicit=photos.filter(p=>p.viewId==='left_outer');
 if(explicit.length===1&&explicit[0].file)return [{viewId:'left_outer' as const,file:explicit[0].file}];
 // The documented legacy originalPhotoId order puts left_outer first. Mixed/explicit roles never use this fallback.
 if(!explicit.length&&photos.every(p=>!p.viewId)&&photos[0].file)return [{viewId:'left_outer' as const,file:photos[0].file}];
 throw new Error('本款左外侧原鞋记录缺失或重复，未调用图片服务；不会借用另一款鞋的原图。');
}
type Color=readonly [number,number,number];
export type AutomaticProtectedRestoreCanvas={sourceImage:string;width:number;height:number;x:number;y:number;drawWidth:number;drawHeight:number};
export const isProtectedRestoreKey=(value:unknown)=>typeof value==='string'&&['#FF00FF','#00FF00','#00FFFF'].includes(value);
const distance=(a:Color,b:Color)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);

/** Only trailing legacy restores can supply a pre-damage baseline. Never undo a later ordinary edit. */
export function protectedRestoreBase(source:string,history:readonly {imageUrl:string;instruction:string;restoreVersion?:string}[]|undefined,preset:string){
 let result=source;
 const legacyPreset='自动恢复鞋舌与织标、鞋口及整片领口、拉环、速开系统、内里、接地外底、原眼圈、金属件及原装饰绳和彩色滚边的原鞋颜色。保留当前轮廓和纹理，不拼接重新生成的鞋片；普通鞋带及其他设计保持';
 for(let i=(history?.length||0)-1;i>=0;i--){const item=history![i];if(![preset,legacyPreset].includes(item.instruction)||Number(/^V4\.(\d+)$/.exec(item.restoreVersion||'')?.[1]||0)>=97)break;result=item.imageUrl;}
 return result;
}
export function protectedRestoreLayout(width:number,height:number){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>8192||height>8192)throw new Error('当前设计图片尺寸无效，未调用恢复。');
 const scale=Math.min(1536/width,1024/height),drawWidth=Math.round(width*scale),drawHeight=Math.round(height*scale);
 return {width,height,x:Math.floor((1536-drawWidth)/2),y:Math.floor((1024-drawHeight)/2),drawWidth,drawHeight};
}
/** Edge-connected studio background, including empty interiors of pull loops; not a part detector. */
export function restoreBackground(pixels:Uint8ClampedArray,width:number,height:number){
 if(pixels.length!==width*height*4)throw new Error('图片尺寸不一致。');
 const bg=new Uint8Array(width*height),queue=new Int32Array(width*height);let read=0,write=0;
 const add=(p:number)=>{if(bg[p])return;const i=p*4,lo=Math.min(pixels[i],pixels[i+1],pixels[i+2]),hi=Math.max(pixels[i],pixels[i+1],pixels[i+2]);if(pixels[i+3]<20||(lo>=242&&hi-lo<=15)){bg[p]=1;queue[write++]=p;}};
 for(let x=0;x<width;x++){add(x);add((height-1)*width+x);}for(let y=0;y<height;y++){add(y*width);add(y*width+width-1);}
 while(read<write){const p=queue[read++],x=p%width;if(x)add(p-1);if(x+1<width)add(p+1);if(p>=width)add(p-width);if(p+width<bg.length)add(p+width);}
 return bg;
}
/** A bounded distance to the existing shoe pixels; never moves or expands the editable image. */
export function restoreEdgeDistance(bg:Uint8Array,width:number,height:number,limit:number){
 const d=new Uint16Array(bg.length);for(let p=0;p<d.length;p++)d[p]=bg[p]?limit+1:0;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){const p=y*width+x;if(!d[p])continue;let value=d[p];if(x)value=Math.min(value,d[p-1]+1);if(y){value=Math.min(value,d[p-width]+1);if(x)value=Math.min(value,d[p-width-1]+1);if(x+1<width)value=Math.min(value,d[p-width+1]+1);}d[p]=value;}
 for(let y=height-1;y>=0;y--)for(let x=width-1;x>=0;x--){const p=y*width+x;if(!d[p])continue;let value=d[p];if(x+1<width)value=Math.min(value,d[p+1]+1);if(y+1<height){value=Math.min(value,d[p+width]+1);if(x)value=Math.min(value,d[p+width-1]+1);if(x+1<width)value=Math.min(value,d[p+width+1]+1);}d[p]=value;}
 return d;
}
/** Actual frozen-original palette, excluding connected white background. */
export function originalRestorePalette(pixels:Uint8ClampedArray,width:number,height:number):Color[]{
 const bg=restoreBackground(pixels,width,height),bins=new Map<number,{count:number;sum:number[]}>();let count=0;
 for(let p=0;p<bg.length;p++)if(!bg[p]){const i=p*4,k=(pixels[i]>>4)*256+(pixels[i+1]>>4)*16+(pixels[i+2]>>4),b=bins.get(k)||{count:0,sum:[0,0,0]};b.count++;count++;for(let c=0;c<3;c++)b.sum[c]+=pixels[i+c];bins.set(k,b);}
 const palette=[...bins.values()].filter(b=>b.count>=Math.max(2,count*.001)).sort((a,b)=>b.count-a.count).slice(0,96).map(b=>b.sum.map(v=>Math.round(v/b.count)) as unknown as Color);
 if(!palette.length)throw new Error('无法读取原鞋颜色，未调用恢复。');return palette;
}
export async function prepareAutomaticProtectedRestore(source:string,original:Blob){
 if(!original)throw new Error('缺少本款外侧原鞋，未调用恢复。');
 const loaded=await Promise.allSettled([decodedImage(source),Promise.resolve().then(()=>createImageBitmap(original))]),images=loaded.flatMap(r=>r.status==='fulfilled'?[r.value]:[]);
 try{
  if(loaded.some(r=>r.status==='rejected'))throw new Error('原鞋或当前设计无法读取，未调用恢复。');
  const [base]=images,layout={sourceImage:source,...protectedRestoreLayout(base.width,base.height)},canvas=document.createElement('canvas');canvas.width=1536;canvas.height=1024;const ctx=canvas.getContext('2d');if(!ctx)throw new Error('无法准备局部原色修复。');
  ctx.fillStyle='#fff';ctx.fillRect(0,0,1536,1024);ctx.drawImage(base,layout.x,layout.y,layout.drawWidth,layout.drawHeight);
  const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('修复画布准备失败。')),'image/png'));
  return{layout,file:new File([blob],'current-target-local-restore.png',{type:'image/png'})};
 }finally{images.forEach(i=>i.close());}
}

const boardWidth=1536,halfHeight=512;
function restoreBoardPlacement(image:ImageBitmap){
 const scale=Math.min(boardWidth/image.width,halfHeight/image.height);
 const width=Math.max(1,Math.round(image.width*scale)),height=Math.max(1,Math.round(image.height*scale));
 return {x:Math.floor((boardWidth-width)/2),y:Math.floor((halfHeight-height)/2),width,height};
}

export async function prepareMeasuredProtectedRestore(source:string,original:Blob){
 const loaded=await Promise.allSettled([decodedImage(source),Promise.resolve().then(()=>createImageBitmap(original))]);
 const images=loaded.flatMap(result=>result.status==='fulfilled'?[result.value]:[]);
 try{
  if(images.length!==2)throw Error('当前设计或对应原鞋无法读取，尚未调用图片服务。');
  const board=document.createElement('canvas');
  board.width=boardWidth;board.height=halfHeight*2;
  const context=board.getContext('2d');
  if(!context)throw Error('无法准备保护件定位。');
  context.fillStyle='#fff';context.fillRect(0,0,board.width,board.height);
  images.forEach((image,index)=>{
   const fit=restoreBoardPlacement(image);
   context.drawImage(image,fit.x,fit.y+index*halfHeight,fit.width,fit.height);
  });
  const blob=await new Promise<Blob>((resolve,reject)=>board.toBlob(value=>value?resolve(value):reject(Error('保护件定位图准备失败。')),'image/png'));
  return new File([blob],'protected-restore-current-and-original.png',{type:'image/png'});
 }finally{images.forEach(image=>image.close());}
}

export async function compositeMeasuredProtectedRestore(source:string,original:Blob,generated:string){
 const loaded=await Promise.allSettled([decodedImage(source),Promise.resolve().then(()=>createImageBitmap(original)),decodedImage(generated)]);
 const images=loaded.flatMap(result=>result.status==='fulfilled'?[result.value]:[]);
 try{
  if(images.length!==3)throw Error('原鞋、当前稿或保护件定位图无法读取，当前稿保留。');
  const [base,donor,guide]=images;
  if(Math.abs(guide.width/guide.height-1.5)>.005||guide.width<768)throw Error('保护件定位图画幅不符，当前稿保留。');
  const board=document.createElement('canvas');board.width=boardWidth;board.height=halfHeight*2;
  const boardCtx=board.getContext('2d',{willReadFrequently:true});
  const canvas=document.createElement('canvas');
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  if(!boardCtx||!ctx)throw Error('无法核对保护件定位。');
  boardCtx.imageSmoothingEnabled=false;boardCtx.drawImage(guide,0,0,board.width,board.height);
  const boardLabels=decodeProtectedParts(boardCtx.getImageData(0,0,board.width,board.height).data,board.width,board.height);
  function frame(image:ImageBitmap,half:number){
   const fit=restoreBoardPlacement(image),width=image.width,height=image.height;
   canvas.width=width;canvas.height=height;ctx!.drawImage(image,0,0);
   const pixels=ctx!.getImageData(0,0,width,height).data;
   const foreground=foregroundSilhouette(pixels,width,height);
   const labels=new Uint8Array(width*height);
   for(let y=0;y<height;y++){
    const row=(fit.y+half*halfHeight+Math.floor((y+.5)*fit.height/height))*boardWidth+fit.x;
    for(let x=0;x<width;x++)labels[y*width+x]=boardLabels[row+Math.floor((x+.5)*fit.width/width)];
   }
   return {width,height,pixels,labels,foreground};
  }
  const target=frame(base,0),originalFrame=frame(donor,1);
  const result=restoreMeasuredPartColors(target,originalFrame);
  if(!result.changedPixels)return {image:source,parts:result.parts};
  canvas.width=base.width;canvas.height=base.height;
  ctx.putImageData(new ImageData(result.pixels,base.width,base.height),0,0);
  return {image:canvas.toDataURL('image/png'),parts:result.parts};
 }finally{images.forEach(image=>image.close());}
}
/** Historical v1 decoder for offline regression only. The active v2 path below never calls it. */
export function restoreProtectedColors(current:Uint8ClampedArray,map:Uint8ClampedArray,width:number,height:number,key:Color,palette:readonly Color[]){
 if(current.length!==width*height*4||map.length!==current.length||!palette.length)throw new Error('原色恢复数据不对应，当前稿保留。');
 const n=width*height,bg=restoreBackground(current,width,height),edgeLimit=Math.max(2,Math.min(16,Math.ceil(Math.max(width,height)*.0075))),edge=restoreEdgeDistance(bg,width,height,edgeLimit),selected=new Uint8Array(n),colors=new Map<number,{color:Color;alpha:number}|null>();let keyCount=0,marked=0,leak=0,farLeak=0,neutralBackground=0,foreign=0,foreground=0;
 for(let p=0;p<n;p++){
  if(!bg[p])foreground++;const i=p*4,rgb:[number,number,number]=[map[i],map[i+1],map[i+2]];
  if(map[i+3]<250)throw new Error('恢复颜色图不完整，当前设计未替换。');
  if(distance(rgb,key)<55){keyCount++;continue;}
  // White canvas padding is not a restoration candidate, even when the model leaves it white instead of keyed.
  if(bg[p]&&Math.min(...rgb)>=230&&Math.max(...rgb)-Math.min(...rgb)<=15){neutralBackground++;continue;}
  marked++;if(bg[p]){leak++;if(edge[p]>edgeLimit)farLeak++;continue;}
  const id=rgb[0]*65536+rgb[1]*256+rgb[2];
  if(!colors.has(id)){
   let best:{color:Color;alpha:number}|null=null,error=Infinity;
   for(const color of palette){const vector=color.map((v,c)=>v-key[c]),norm=vector.reduce((n,v)=>n+v*v,0);if(!norm)continue;
    const alpha=Math.max(0,Math.min(1,vector.reduce((n,v,c)=>n+(rgb[c]-key[c])*v,0)/norm));
    const residual=Math.hypot(...vector.map((v,c)=>rgb[c]-(key[c]+alpha*v)));
    if(residual<error){error=residual;best={color,alpha};}
   }
   // Decode antialiased key/color edges instead of mistaking their mixed RGB for a new donor color.
   colors.set(id,error<=35&&best&&best.alpha>=.12?best:null);
  }
  if(!colors.get(id)){foreign++;continue;}selected[p]=1;
 }
 if(keyCount+neutralBackground<n*.35||!marked||!foreground||marked-leak>foreground*.72)throw new Error('恢复结果不是局部原色图，当前设计未替换。');
 // Clip small boundary spill to the CURRENT photo. A distant/disproportionately displaced field still fails.
 if(farLeak>Math.max(8,marked*.006)||leak>marked*.35)throw new Error('原色范围明显偏离当前外侧，未应用。');
 if(foreign>marked*.015)throw new Error('恢复颜色与本款原鞋不符，已拦截，当前设计保留。');
 const stride=width+1,integral=new Float64Array(stride*(height+1));
 for(let y=0;y<height;y++){let row=0;for(let x=0;x<width;x++){const i=(y*width+x)*4;row+=(current[i]+current[i+1]+current[i+2])/3;integral[(y+1)*stride+x+1]=integral[y*stride+x+1]+row;}}
 const output=new Uint8ClampedArray(current);let changedPixels=0,selectedPixels=0;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const p=y*width+x;if(!selected[p])continue;selectedPixels++;const i=p*4,id=map[i]*65536+map[i+1]*256+map[i+2],target=colors.get(id)!;
  const x0=Math.max(0,x-4),x1=Math.min(width,x+5),y0=Math.max(0,y-4),y1=Math.min(height,y+5),mean=(integral[y1*stride+x1]-integral[y0*stride+x1]-integral[y1*stride+x0]+integral[y0*stride+x0])/((x1-x0)*(y1-y0));
  const light=(current[i]+current[i+1]+current[i+2])/3,factor=Math.min(2.5,light/Math.max(8,mean));let changed=false;
  for(let c=0;c<3;c++){const painted=Math.min(255,Math.max(6,target.color[c])*factor),value=Math.round(current[i+c]*(1-target.alpha)+painted*target.alpha);if(value!==current[i+c])changed=true;output[i+c]=value;}if(changed)changedPixels++;
 }
 if(!selectedPixels)throw new Error('没有可安全恢复的原鞋部件，当前稿保留。');
 return {pixels:output,selectedPixels,changedPixels,clippedEdgePixels:leak,ignoredBackgroundPixels:neutralBackground};
}
export async function compositeAutomaticProtectedRestore(source:string,generated:string,layout:AutomaticProtectedRestoreCanvas){
 if(layout.sourceImage!==source)throw new Error('当前设计已变化，恢复结果不再适用。');
 const loaded=await Promise.allSettled([decodedImage(source),decodedImage(generated)]),images=loaded.flatMap(r=>r.status==='fulfilled'?[r.value]:[]);
 try{
  if(loaded.some(r=>r.status==='rejected'))throw new Error('修复返回图无法读取，当前稿保留。');
  const [base,result]=images;if(base.width!==layout.width||base.height!==layout.height||Math.abs(result.width/result.height-1.5)>.015)throw new Error('修复返回图画幅不正确，当前设计未替换。');
  const sheet=document.createElement('canvas');sheet.width=1536;sheet.height=1024;const s=sheet.getContext('2d',{willReadFrequently:true});
  const output=document.createElement('canvas');output.width=base.width;output.height=base.height;const ctx=output.getContext('2d',{willReadFrequently:true});if(!s||!ctx)throw new Error('无法回填原色，当前稿保留。');
  s.drawImage(result,0,0,1536,1024);ctx.drawImage(base,0,0);const current=ctx.getImageData(0,0,base.width,base.height).data;ctx.clearRect(0,0,base.width,base.height);
  ctx.drawImage(sheet,layout.x,layout.y,layout.drawWidth,layout.drawHeight,0,0,base.width,base.height);const guide=ctx.getImageData(0,0,base.width,base.height).data;
  // Compare against an identical local resize roundtrip, so our own canvas
  // interpolation is never mistaken for a requested color edit.
  s.fillStyle='#fff';s.fillRect(0,0,1536,1024);s.drawImage(base,layout.x,layout.y,layout.drawWidth,layout.drawHeight);ctx.clearRect(0,0,base.width,base.height);ctx.drawImage(sheet,layout.x,layout.y,layout.drawWidth,layout.drawHeight,0,0,base.width,base.height);
  const registered=ctx.getImageData(0,0,base.width,base.height).data;
  const restored=restoreNaturalProtectedColors(current,guide,base.width,base.height,restoreBackground(current,base.width,base.height),restoreBackground(guide,base.width,base.height),registered);
  if(!restored.changedPixels)return source;const frame=ctx.createImageData(base.width,base.height);frame.data.set(restored.pixels);ctx.putImageData(frame,0,0);return output.toDataURL('image/png');
 }finally{images.forEach(i=>i.close());}
}
async function decodedImage(url:string){const response=await fetch(url);if(!response.ok)throw new Error('无法读取当前图片，未替换设计。');return createImageBitmap(await response.blob());}
