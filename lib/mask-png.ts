import {Unzlib} from 'fflate';
import {decodePartMask,type PartMask} from './part-mask.ts';
const crc32=(b:Uint8Array)=>{let c=0xffffffff;for(const v of b){c^=v;for(let k=0;k<8;k++)c=(c>>>1)^((c&1)?0xedb88320:0);}return(c^0xffffffff)>>>0;};
export function imageDimensions(b:Uint8Array):{width:number;height:number}{
 const v=new DataView(b.buffer,b.byteOffset,b.byteLength);
 if(b.length>=24&&b.slice(0,8).join()==='137,80,78,71,13,10,26,10')return {width:v.getUint32(16),height:v.getUint32(20)};
 if(b[0]===255&&b[1]===216){for(let p=2;p+8<b.length;){if(b[p++]!==255)continue;const m=b[p++];if(m===0xd9||m===0xda)break;if(m===0xd8||m===1||m>=0xd0&&m<=0xd7)continue;const n=v.getUint16(p);if(n<2||p+n>b.length)break;if([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf].includes(m))return{height:v.getUint16(p+3),width:v.getUint16(p+5)};p+=n;}}
 const name=(p:number,n:number)=>String.fromCharCode(...b.slice(p,p+n));
 if(b.length>=30&&name(0,4)==='RIFF'&&name(8,4)==='WEBP'){
  if(name(12,4)==='VP8X')return {width:1+b[24]+(b[25]<<8)+(b[26]<<16),height:1+b[27]+(b[28]<<8)+(b[29]<<16)};
  if(name(12,4)==='VP8 ')return{width:v.getUint16(26,true)&16383,height:v.getUint16(28,true)&16383};
  if(name(12,4)==='VP8L'&&b[20]===47){const n=v.getUint32(21,true);return{width:(n&16383)+1,height:((n>>>14)&16383)+1};}
 }
 throw Error('无法核对原图尺寸，请使用有效PNG、JPEG或WebP原鞋照片');
}
/** Full PNG structure/CRC/scanline validation, bounded streaming decode and optional alpha equality. */
export function validateMaskPng(b:Uint8Array,context?:{selection?:PartMask;originalSize?:{width:number;height:number}}){
 if(b.length<57||b.slice(0,8).join()!=='137,80,78,71,13,10,26,10')throw Error('部件遮罩不是完整PNG');
 const v=new DataView(b.buffer,b.byteOffset,b.byteLength),chunks:Uint8Array[]=[];let w=0,h=0,end=false,header=false,idat=false,closed=false;
 for(let p=8;p<b.length;){if(p+12>b.length)throw Error('PNG数据截断');const n=v.getUint32(p),t=String.fromCharCode(...b.slice(p+4,p+8)),q=p+8;if(q+n+4>b.length||crc32(b.subarray(p+4,q+n))!==v.getUint32(q+n))throw Error('PNG内容或校验损坏');
  if(!header&&t!=='IHDR')throw Error('PNG缺少图像头');
  if(t==='IHDR'){if(header||n!==13)throw Error('PNG图像头异常');header=true;w=v.getUint32(q);h=v.getUint32(q+4);if(!w||!h||w>8000||h>8000||w*h>24000000||b[q+8]!==8||b[q+9]!==6||b[q+10]||b[q+11]||b[q+12])throw Error('遮罩须为8位RGBA、非交错PNG');}
  else if(t==='IDAT'){if(closed)throw Error('PNG图像块顺序异常');idat=true;chunks.push(b.subarray(q,q+n));}
  else if(t==='IEND'){if(n||!idat||q+n+4!==b.length)throw Error('PNG结尾异常');end=true;}
  else {if(idat)closed=true;if(t[0]===t[0].toUpperCase())throw Error('遮罩包含不支持的PNG关键块');}
  p=q+n+4;
 }
 if(!end)throw Error('PNG缺少完整结尾');
 if(context?.originalSize&&(w!==context.originalSize.width||h!==context.originalSize.height))throw Error('遮罩与原鞋照片尺寸不一致');
 const mask=context?.selection,bits=mask?decodePartMask(mask):undefined,stride=w*4;
 let prev=new Uint8Array(stride),row=new Uint8Array(stride+1),at=0,y=0;
 const paeth=(a:number,b:number,c:number)=>{const p=a+b-c,da=Math.abs(p-a),db=Math.abs(p-b),dc=Math.abs(p-c);return da<=db&&da<=dc?a:db<=dc?b:c;};
 const decoder=new Unzlib((data)=>{for(const byte of data){if(y>=h)throw Error('PNG解码数据过长');row[at++]=byte;if(at!==stride+1)continue;const f=row[0];if(f>4)throw Error('PNG过滤器异常');for(let x=0;x<stride;x++){const a=x>=4?row[x-3]:0,b=prev[x],c=x>=4?prev[x-4]:0;row[x+1]=(row[x+1]+(f===1?a:f===2?b:f===3?Math.floor((a+b)/2):f===4?paeth(a,b,c):0))&255;}
   for(let x=0;x<w;x++){const alpha=row[4*x+4];if(alpha!==0&&alpha!==255)throw Error('遮罩透明度必须明确为选中或未选');if(bits&&mask){const sx=Math.min(mask.width-1,Math.floor((x+.5)*mask.width/w)),sy=Math.min(mask.height-1,Math.floor((y+.5)*mask.height/h));if((alpha===0)!==!!bits[sy*mask.width+sx])throw Error('遮罩透明区域与保存选区不一致');}}
   prev.set(row.subarray(1));at=0;y++;
  }});
 try{for(let i=0;i<chunks.length;i++)for(let p=0;p<chunks[i].length;p+=1024)decoder.push(chunks[i].subarray(p,p+1024),i===chunks.length-1&&p+1024>=chunks[i].length);}catch(e){throw Error('遮罩PNG解码失败：'+(e instanceof Error?e.message:'数据异常'));}
 if(y!==h||at)throw Error('PNG图像数据不完整');return{width:w,height:h};
}
