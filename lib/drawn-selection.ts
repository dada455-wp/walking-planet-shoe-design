import {decodePartMask,encodePartMask,maskArea,type PartMask} from './part-mask.ts';
/** Conservative photo-edge correction. Never chooses a shoe part or fills a panel. */
export function refineDrawnSelection(mask:PartMask,rgba:ArrayLike<number>,protectedMask?:PartMask){
 const {width:w,height:h}=mask,bits=decodePartMask(mask),out=bits.slice();
 if(rgba.length!==w*h*4)throw Error('修边照片与选区尺寸不一致');
 const blocked=protectedMask?decodePartMask(protectedMask):undefined;
 if(protectedMask&&(protectedMask.width!==w||protectedMask.height!==h))throw Error('保护区尺寸不一致');
 const distance=(a:number,b:number)=>Math.hypot(rgba[a*4]-rgba[b*4],rgba[a*4+1]-rgba[b*4+1],rgba[a*4+2]-rgba[b*4+2]);
 let changes=0;const budget=Math.max(1,Math.floor(maskArea(mask)*.05));
 // Only a one-pixel boundary ring is editable. Ambiguous/texture edges stay as drawn.
 for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){
  const i=y*w+x;if(blocked?.[i]){out[i]=0;continue;}
  const near=[i-1,i+1,i-w,i+w],inside=near.filter(n=>bits[n]),outside=near.filter(n=>!bits[n]);
  if(!inside.length||!outside.length||changes>=budget)continue;
  const same=(bits[i]?inside:outside),other=(bits[i]?outside:inside);
  if(other.length<3||!same.length)continue;
  const own=Math.min(...same.map(n=>distance(i,n))),opposite=Math.min(...other.map(n=>distance(i,n)));
  if(own>55&&opposite<12){out[i]=bits[i]?0:1;changes++;}
 }
 if(blocked)for(let i=0;i<out.length;i++)if(blocked[i])out[i]=0;
 return {mask:encodePartMask(out,w,h),changed:changes};
}
