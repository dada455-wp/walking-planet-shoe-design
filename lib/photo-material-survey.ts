import {buildMacroShoeGuide} from './shoe-macro-guide.ts';
import {extractMaterialTexture,suggestMaterial,type MaterialTextureSample,type MaterialTextureSuggestion} from './material-texture-classifier.ts';

export type PhotoMaterialOverview={sourceHash:string;width:number;height:number;probes:{id:string;bounds:{x:number;y:number;width:number;height:number};suggestion:MaterialTextureSuggestion}[]};

/** Initial appearance evidence from the original photograph, before any user
 * selection. Probe rectangles are texture samples, never editable shoe parts. */
export async function surveyPhotoMaterials(input:{pixels:ArrayLike<number>;width:number;height:number;sourceHash:string;samples:readonly MaterialTextureSample[];cancelled?:()=>boolean}):Promise<PhotoMaterialOverview>{
 const {pixels,width,height,sourceHash,samples,cancelled=()=>false}=input;
 if(!/^[a-f0-9]{64}$/u.test(sourceHash)||!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>1600||height>1600||pixels.length!==width*height*4)throw Error('原图材质初判的来源或尺寸无效');
 const guide=buildMacroShoeGuide(pixels,width,height);
 if(!guide)throw Error('当前照片没有足够清楚的单只鞋轮廓，请核对原图');
 const output:PhotoMaterialOverview={sourceHash,width,height,probes:[]};
 const b=guide.bounds,extentX=(b.x1-b.x0)*width,extentY=(b.y1-b.y0)*height;
 const edge=Math.max(24,Math.min(100,Math.round(Math.min(extentX*.09,extentY*.20))));
 const seen=new Set<string>();
 for(let row=0;row<4;row++)for(let column=0;column<7;column++){
  if(cancelled())throw Error('已取消旧原图的材质初判');
  const x=Math.max(0,Math.min(width-edge,Math.round((b.x0+(column+.5)/7*(b.x1-b.x0))*width-edge/2)));
  const y=Math.max(0,Math.min(height-edge,Math.round((b.y0+(row+.5)/4*(b.y1-b.y0))*height-edge/2)));
  const w=Math.min(edge,width),h=Math.min(edge,height),key=[x,y,w,h].join(':');
  if(seen.has(key))continue;seen.add(key);
  const patch=new Uint8ClampedArray(w*h*4),inside=new Uint8Array(w*h);let foreground=0;
  for(let py=0;py<h;py++)for(let px=0;px<w;px++){
   const from=((y+py)*width+x+px)*4,to=(py*w+px)*4;
   for(let c=0;c<4;c++)patch[to+c]=pixels[from+c];
   const rgb=[pixels[from],pixels[from+1],pixels[from+2]];
   const visible=pixels[from+3]>160&&(Math.min(...rgb)<246||Math.max(...rgb)-Math.min(...rgb)>8);
   if(visible){inside[py*w+px]=1;foreground++;}
  }
  if(foreground<w*h*.8)continue;
  const texture=extractMaterialTexture({pixels:patch,width:w,height:h,mask:inside});
  const suggestion=texture.quality.usable?suggestMaterial(texture.features,samples,{sourceHash}):{status:'insufficient' as const,candidates:[],evidence:[],reason:texture.quality.reason||'这块原图没有足够可区分的纹理'};
  output.probes.push({id:'photo-'+row+'-'+column,bounds:{x:x/width,y:y/height,width:w/width,height:h/height},suggestion});
  await new Promise<void>(resolve=>setTimeout(resolve,0));
 }
 return output;
}
