import {SNEAKER_PROTECTED_PARTS} from './sneaker-rulebook.ts';
import {protectedComponentActionsPrompt} from './protected-surface-policy.ts';
export const PROTECTED_PHOTO_RESTORE_FORMAT='local-original-color-photo-v3';
export function protectedPhotoRestorePrompt(unified=false,componentActions=false,tongueBoundary=false){
 if(componentActions)return `LOCAL ORIGINAL-COLOR RESTORE — CURRENT_TARGET IS THE ONLY CANVAS.
Return ONE normal photographic image, exactly 1536x1024. INPUT 1 CURRENT_TARGET is the only editable photograph. INPUT 2 ORIGINAL_LEFT_OUTER supplies each protected part's actual original colors, not donor geometry.
${protectedComponentActionsPrompt('restore',tongueBoundary)}
Automatically locate the listed parts along their complete real boundaries. Do not invent absent parts. Match each part's actual hue, lightness and original color divisions independently; no universal black, white or theme-color target.
Keep all other CURRENT colors and designs: body panels, ordinary removable laces, added outer laces and NEW fixing pieces, approved non-metal Logos including the independent bottom-side badge mark, independent lower heel panels, and non-ground midsole sidewalls. Never recolor a surrounding carrier merely because its small mark is editable. Keep hole interiors empty.
Keep INPUT 1's exact camera, outline, scale, margins, part positions, seams, material texture, shadows and background. No pasted shoe pieces, stacked tongues, duplicate loops, mirroring, stretch, outline replacement or whole-shoe recoloring. Restore color over the current texture only.
Output one normal corrected photograph, no map, mask, segmentation, labels, legend, before/after pair or written status. This request is not proof that the returned image obeys it.`;
 return `LOCAL ORIGINAL-COLOR RESTORE — CURRENT_TARGET IS THE ONLY CANVAS.
Return ONE normal photographic image, exactly 1536x1024, of INPUT 1 CURRENT_TARGET with only the specified protected parts restored to their actual colors in INPUT 2 ORIGINAL_LEFT_OUTER. This is an in-place correction of the existing design, not a new design or a reconstruction.
Automatically locate ALL visible protected parts; no person will draw or choose a region:
${unified ? SNEAKER_PROTECTED_PARTS.map(p=>`${p.id}. ${p.name}`).join('\n')+'\nUse complete seam-bounded parts; do not confuse a separate lower heel panel or non-ground midsole with collar or outsole. Keep hole interiors empty. Ordinary removable laces and added outer laces with NEW fixing pieces stay CURRENT.\n' : `1. The complete shoe tongue, including its face, edges, projecting woven tab, Logo, wordmark and woven label.
2. The shoe opening AND the whole original collar-wrap component whose upper edge forms that opening, along its real seams. Include textile, mesh, knit, leather or synthetic material, not merely the rim. Restore visible lining and inner padding as well.
3. Original pull loops/tabs and their original marks.
4. The original Quicklace/speed-lace system, locks, cords and guide pieces actually present. Ordinary removable laces are separate and keep their CURRENT design color, texture and route.
5. Original eyelet rims and openings, hardware and metal Logos. Do not fill empty holes. Added independent outer laces and their NEW fixing pieces stay CURRENT.
6. Original decorative thin cords, fixed thin straps, colored piping/inlays, crossed stitch-cords and contrast stitching, each in its actual original color.
7. The complete ground-contact outsole, tread, lugs and its visible side rim, wrap and upturned edges. The separate non-ground midsole sidewall remains as CURRENT.
`}
Use the actual visible ORIGINAL color for EACH part, independently of the design theme. A black original tongue, collar or pull loop must become black, never CURRENT beige, brown or pink. Preserve the original color relationship of marks on those protected parts. Restore complete protected panels, not thin outlines. Do not invent absent parts.
Keep every other CURRENT color field, symbol, graphic, distress/scuff, non-metal designed Logo, independent lower heel panel, midsole sidewall and ordinary lace unchanged. The original photo is a color reference only; never replace a surrounding designed panel with the original panel or restore the whole shoe.
Match INPUT 1's exact camera, shoe outline, scale, margins, part positions, seams, material texture, shadows and white padding. Never move parts to INPUT 2's positions, mirror a side, add a second shoe, stack tongues, duplicate pull loops, cut out, stretch or paste shoe pieces. Color correction only; retain the current geometry and texture.
Output a normal corrected photograph. No segmentation or part-ID image, color-map, binary mask, false colors, labels, legend, extra frame, before/after pair or text. The website uses only stable color changes over the current photo's existing texture; it never adopts generated shoe pieces.`;
}
type Bounds={left:number;top:number;right:number;bottom:number;count:number};
function bounds(bg:Uint8Array,w:number,h:number):Bounds|undefined{let left=w,top=h,right=-1,bottom=-1,count=0;for(let p=0;p<bg.length;p++)if(!bg[p]){const x=p%w,y=Math.floor(p/w);left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y);count++;}return count?{left,top,right,bottom,count}:undefined;}
function means(pixels:Uint8ClampedArray,w:number,h:number,radius:number){
 const stride=w+1,planes=Array.from({length:3},()=>new Float64Array(stride*(h+1)));
 for(let c=0;c<3;c++)for(let y=0;y<h;y++){let row=0;for(let x=0;x<w;x++){row+=pixels[(y*w+x)*4+c];planes[c][(y+1)*stride+x+1]=planes[c][y*stride+x+1]+row;}}
 return(x:number,y:number,c:number)=>{const x0=Math.max(0,x-radius),x1=Math.min(w,x+radius+1),y0=Math.max(0,y-radius),y1=Math.min(h,y+radius+1),a=planes[c];return(a[y1*stride+x1]-a[y0*stride+x1]-a[y1*stride+x0]+a[y0*stride+x0])/((x1-x0)*(y1-y0));};
}
/** A natural photo supplies low-frequency color only, never donor contours or generated texture. */
export function restoreNaturalProtectedColors(current:Uint8ClampedArray,guide:Uint8ClampedArray,w:number,h:number,currentBg:Uint8Array,guideBg:Uint8Array,registeredCurrent:Uint8ClampedArray=current){
 const n=w*h;if(current.length!==n*4||guide.length!==current.length||registeredCurrent.length!==current.length||currentBg.length!==n||guideBg.length!==n)throw new Error('恢复照片与当前图尺寸不对应，未替换。');
 const a=bounds(currentBg,w,h),b=bounds(guideBg,w,h);if(!a||!b)throw new Error('返回图不是可核对的局部修复照片，当前设计保持；可查看本次返回图。');
 let overlap=0,union=0;for(let p=0;p<n;p++){if(!currentBg[p]&&!guideBg[p])overlap++;if(!currentBg[p]||!guideBg[p])union++;if(guide[p*4+3]<250)throw new Error('修复照片不完整，当前设计保持；可查看本次返回图。');}
 const shift=Math.max(Math.abs(a.left-b.left)/w,Math.abs(a.right-b.right)/w,Math.abs(a.top-b.top)/h,Math.abs(a.bottom-b.bottom)/h),ratio=b.count/a.count;
 if(overlap/union<.72||shift>.05||ratio<.75||ratio>1.3)throw new Error('返回图的鞋体位置或范围变化过大，未替换当前设计；可查看本次返回图。');
 const radius=Math.max(1,Math.min(6,Math.round(Math.max(w,h)*.003))),cm=means(registeredCurrent,w,h,radius),textureMean=registeredCurrent===current?cm:means(current,w,h,radius),gm=means(guide,w,h,radius),output=new Uint8ClampedArray(current);let changedPixels=0,selected=0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const p=y*w+x;if(currentBg[p])continue;const i=p*4,raw=[0,1,2].map(c=>guide[i+c]-registeredCurrent[i+c]),rawLength=Math.hypot(...raw);
  // Preserve codec noise, unchanged lace pixels and fine texture resynthesis.
  if(rawLength<20)continue;
  const before=[0,1,2].map(c=>cm(x,y,c)),after=[0,1,2].map(c=>gm(x,y,c)),delta=after.map((v,c)=>v-before[c]),strength=Math.hypot(...delta);
  // A weak center beside a strong field is interpolation spill, not another
  // editable pixel. Preserve that original boundary without erasing thin solid cords.
  if(strength<20||rawLength<strength*.9||raw.reduce((sum,v,c)=>sum+v*delta[c],0)/(rawLength*strength)<.55)continue;
  const target=[...after];
  if(rawLength>strength*1.5){
   // Thin piping/eyelet colors must not be averaged into the neighboring panel.
   const sums=[0,0,0],tolerance=Math.max(18,Math.hypot(guide[i],guide[i+1],guide[i+2])*.15);let count=0;
   for(let yy=Math.max(0,y-radius);yy<=Math.min(h-1,y+radius);yy++)for(let xx=Math.max(0,x-radius);xx<=Math.min(w-1,x+radius);xx++){const j=(yy*w+xx)*4;if(Math.hypot(guide[j]-guide[i],guide[j+1]-guide[i+1],guide[j+2]-guide[i+2])>tolerance)continue;count++;for(let c=0;c<3;c++)sums[c]+=guide[j+c];}
   if(count)for(let c=0;c<3;c++)target[c]=sums[c]/count;
  }
  selected++;let changed=false;
  for(let c=0;c<3;c++){const detail=Math.min(2.5,current[i+c]/Math.max(8,textureMean(x,y,c))),value=Math.round(Math.min(255,target[c]*detail));if(value!==current[i+c])changed=true;output[i+c]=value;}
  if(changed)changedPixels++;
 }
 if(selected>a.count*.78)throw new Error('返回图改动了过多鞋身范围，未采用；其他设计保持，可查看本次返回图。');
 return{pixels:output,changedPixels,selectedPixels:selected};
}
