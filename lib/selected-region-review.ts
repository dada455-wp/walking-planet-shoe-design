import {foregroundSilhouette,compareSilhouettes} from './design-geometry.ts';
import {decodePartMask} from './part-mask.ts';
import {selectedPartMask,partPixelMask,type ManualPartMap} from './manual-shoe-parts.ts';

export type RegionImageReview={version:1;sourceHash:string;imageDigest?:string;regions:{partId:string;number:number;status:'change-detected'|'no-visible-change'|'uncertain';changedRatio?:number;reason:string}[]};
const median=(values:number[])=>{values.sort((a,b)=>a-b);return values[Math.floor(values.length/2)]||0;};
export function uncertainRegionReview(map:ManualPartMap,reason:string):RegionImageReview{
 return {version:1,sourceHash:map.sourceHash,regions:map.parts.flatMap((p,i)=>p.kind==='surface'&&p.selected?[{partId:p.id,number:i+1,status:'uncertain' as const,reason}]:[])};
}
/** Local change evidence only. Never accepts design meaning, material suitability or protected-area correctness. */
export function compareSelectedRegionPixels(a:Uint8ClampedArray,b:Uint8ClampedArray,w:number,h:number,map:ManualPartMap):RegionImageReview{
 if(a.length!==w*h*4||b.length!==a.length)throw Error('选区核对照片尺寸无效');
 const allowed=selectedPartMask(map);if(!allowed)return uncertainRegionReview(map,'没有可比较选区');
 const am=foregroundSilhouette(a,w,h),bm=foregroundSilhouette(b,w,h),geometry=compareSilhouettes(am,bm,w,h,true);
 if(!geometry.ok||geometry.intersectionOverUnion<.90||geometry.maxBoundsShift>.025)return uncertainRegionReview(map,'图片轮廓／画幅不能可靠对齐，未将差异当作设计');
 const union=decodePartMask(allowed);
 const mapIndex=(x:number,y:number)=>Math.min(allowed.height-1,Math.floor((y+.5)*allowed.height/h))*allowed.width+Math.min(allowed.width-1,Math.floor((x+.5)*allowed.width/w));
 const anchors:number[][]=[[],[],[]];
 for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){const n=y*w+x;if(!am[n]||!bm[n]||union[mapIndex(x,y)])continue;
  if([-2,0,2].some(d=>union[mapIndex(x+d,y)]||union[mapIndex(x,y+d)]))continue;
  for(let c=0;c<3;c++)anchors[c].push(b[n*4+c]-a[n*4+c]);}
 if(anchors[0].length<50)return uncertainRegionReview(map,'未选稳定部位不足，无法排除光线或位置变化');
 const shift=anchors.map(v=>median([...v]));
 if(shift.some(v=>Math.abs(v)>18))return uncertainRegionReview(map,'整图明暗／色偏变化过大，需看图核对');
 const residual:number[]=[];for(let i=0;i<anchors[0].length;i++)residual.push(Math.hypot(...anchors.map((v,c)=>v[i]-shift[c])));
 residual.sort((a,b)=>a-b);if(residual[Math.floor(residual.length*.8)]>18)return uncertainRegionReview(map,'未选部位也有明显变化，局部对照不可靠');
 const review:RegionImageReview={version:1,sourceHash:map.sourceHash,regions:[]};
 for(const [i,p]of map.parts.entries()){
  if(p.kind!=='surface'||!p.selected)continue;
  const bits=decodePartMask(partPixelMask(map,p));let count=0,changed=0,total=0;
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
   const n=y*w+x,k=mapIndex(x,y);if(!bits[k]||!union[k]||!am[n]||!bm[n])continue;
   // Ignore the uncertain one-sample selection boundary, not its interior holes.
   if([-1,1].some(d=>!bits[mapIndex(x+d,y)]||!bits[mapIndex(x,y+d)]))continue;
   const distance=Math.hypot(...[0,1,2].map(c=>b[n*4+c]-a[n*4+c]-shift[c]));count++;total+=distance;if(distance>24)changed++;
  }
  const ratio=count?changed/count:0,mean=count?total/count:0;
  const status=count<24?'uncertain':ratio<.005&&mean<4?'no-visible-change':ratio>=.025?'change-detected':'uncertain';
  review.regions.push({partId:p.id,number:i+1,status,changedRatio:ratio,reason:status==='no-visible-change'?'本区未见明确变化，疑似未落实设计':status==='change-detected'?'检测到本区像素变化；设计内容与边界仍需看图核对':'局部过小或变化较弱，无法可靠判断'});
 }
 return review;
}
export async function reviewSelectedRegionImage(original:File,image:string,map:ManualPartMap):Promise<RegionImageReview>{
 try{
  const response=await fetch(image);if(!response.ok)throw Error('无法读取成图');const blob=await response.blob();
  const bitmaps:ImageBitmap[]=[];
  const w=320,h=192;
  try{
   bitmaps.push(await createImageBitmap(original));bitmaps.push(await createImageBitmap(blob));
   const frames=bitmaps.map(bitmap=>{const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;const c=canvas.getContext('2d',{willReadFrequently:true});if(!c)throw Error('浏览器无法进行逐区比较');c.fillStyle='#fff';c.fillRect(0,0,w,h);c.drawImage(bitmap,0,0,w,h);return c.getImageData(0,0,w,h).data;});
   const result=compareSelectedRegionPixels(frames[0],frames[1],w,h,map);
   result.imageDigest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())),v=>v.toString(16).padStart(2,'0')).join('');return result;
  }finally{bitmaps.forEach(b=>b.close());}
 }catch(error){return uncertainRegionReview(map,error instanceof Error?error.message:'逐区比较无法完成');}
}
