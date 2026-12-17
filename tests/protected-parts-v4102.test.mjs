import test from 'node:test';
import assert from 'node:assert/strict';
import {PROTECTED_PARTS,decodeProtectedParts,transferProtectedPartColors,protectedPartMapPrompt} from '../lib/protected-part-map.ts';
import {workflow,createRouteFixture,modules,makeOriginals} from './helpers/design-workflow-fixture.mjs';
function fixture(){
 const w=96,h=64,base=new Uint8ClampedArray(w*h*4),original=new Uint8ClampedArray(base.length),labels=new Uint8Array(w*h);
 const boxes=[[1,20,7,16,9],[2,65,11,19,10],[3,60,24,20,4],[4,87,8,4,8],[5,37,13,13,3],[6,30,23,6,4],[7,12,38,60,2],[8,8,48,80,8]];
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const p=y*w+x,i=p*4,delta=(x+y)%2*12,body=x>=4&&x<92&&y>=4&&y<60;base.set(body?[164+delta,110+delta,126+delta,255]:[255,255,255,255],i);original.set(body?[32,32,32,255]:[255,255,255,255],i);}
 for(const [id,x,y,bw,bh]of boxes)for(let yy=y;yy<y+bh;yy++)for(let xx=x;xx<x+bw;xx++){const p=yy*w+xx;labels[p]=id;const c=id===6?[190,190,180]:id===7?(xx<42?[205,65,25]:[35,155,185]):[20+id,20+id,20+id];original.set([...c,255],p*4);}
 // A removable ordinary lace crosses the tongue. It must not become a protected part.
 for(let y=9;y<12;y++)for(let x=23;x<33;x++)labels[y*w+x]=0;
 return {w,h,base,original,labels};
}
test('all eight protected categories restore from measured original colors, with exact untouched design/alpha',()=>{
 const {w,h,base,original,labels}=fixture(),before=new Uint8ClampedArray(base),r=transferProtectedPartColors(base,original,labels,labels,w,h,w,h);
 assert.equal(r.parts.length,8);assert.ok(r.parts.every(p=>p.changed>0));assert.deepEqual(base,before);
 for(let p=0;p<labels.length;p++){const i=p*4;if(!labels[p])assert.deepEqual(r.pixels.slice(i,i+4),base.slice(i,i+4));else assert.equal(r.pixels[i+3],base[i+3]);}
 const at=(x,y)=>[...r.pixels.slice((y*w+x)*4,(y*w+x)*4+3)];
 assert.ok(at(70,15).every(v=>v<35),'whole collar interior becomes original dark color');
 assert.deepEqual(at(25,10),[...base.slice((10*w+25)*4,(10*w+25)*4+3)],'ordinary lace stays designed');
 assert.ok(at(32,24)[0]>160,'original metal color is retained');
 assert.ok(at(20,38)[0]>at(20,38)[2],'first original piping color');
 assert.ok(at(60,38)[2]>at(60,38)[0],'second original piping color');
 assert.notEqual(at(70,15)[0],at(71,15)[0],'current texture contrast remains');
});
test('different photo sizes and placement use the paired actual parts instead of pasting a source shoe',()=>{
 const {w,h,base,original,labels}=fixture(),ow=w*2,oh=h*2,op=new Uint8ClampedArray(ow*oh*4),ol=new Uint8Array(ow*oh);
 for(let y=0;y<oh;y++)for(let x=0;x<ow;x++){const q=Math.floor(y/2)*w+Math.floor(x/2),p=y*ow+x;ol[p]=labels[q];op.set(original.slice(q*4,q*4+4),p*4);}
 const r=transferProtectedPartColors(base,op,labels,ol,w,h,ow,oh);assert.equal(r.pixels.length,base.length);assert.equal(r.parts.length,8);
 for(let p=0;p<labels.length;p++)if(!labels[p])assert.deepEqual(r.pixels.slice(p*4,p*4+4),base.slice(p*4,p*4+4));
 assert.ok(r.pixels[(15*w+70)*4]<35);
});
test('a missing collar, outsole or unpaired existing part is a visible failure, never partial success',()=>{
 const {w,h,base,original,labels}=fixture();
 for(const id of [1,2,4,8]){const broken=labels.map(v=>v===id?0:v);assert.throws(()=>transferProtectedPartColors(base,original,broken,labels,w,h,w,h),/遗漏|不成对/);}
});
test('fixed IDs and normal antialiasing decode independent of original or themed paint colors',()=>{
 const w=24,h=12,pixels=new Uint8ClampedArray(w*h*4);for(let p=0;p<w*h;p++)pixels.set([0,0,0,255],p*4);
 for(const part of PROTECTED_PARTS){pixels.set([...part.color,255],part.id*4);pixels.set([...part.color.map(v=>Math.round(v*.7)),255],(w+part.id)*4);}
 const labels=decodeProtectedParts(pixels,w,h);for(const part of PROTECTED_PARTS){assert.equal(labels[part.id],part.id);assert.equal(labels[w+part.id],part.id);}
 assert.equal(labels[0],0);
});
test('photographs, original-color guesses, transparency and empty maps are not accepted as segment labels',()=>{
 const {w,h,base}=fixture();assert.throws(()=>decodeProtectedParts(base,w,h),/有效部件/);
 const empty=new Uint8ClampedArray(w*h*4);assert.throws(()=>decodeProtectedParts(empty,w,h),/不完整/);
 for(let p=0;p<w*h;p++)empty.set([0,0,0,255],p*4);assert.throws(()=>decodeProtectedParts(empty,w,h),/有效部件/);
});
test('creation assembles one final complete boundary after all artwork, region and lace plans in both transports',async()=>{
 const r=await workflow({count:3,seed:61,materials:['leather','synthetic','foam'],surfaces:['toe','forefoot','midfoot','quarter','heel','sidewall','logo'],uiDefaults:true});
 assert.ok(r.calls.length>0,r.message);for(const call of r.calls){const p=call.prompt;assert.equal(p.split('PROTECTED_PARTS_V2').length-1,1);assert.ok(p.indexOf('PROTECTED_PARTS_V2')>p.lastIndexOf('LACING ACTION:'));for(const part of ['完整鞋舌及其Logo、字标、织标','形成鞋口的整片领口部件','Quicklace等原速开系统与原导向件','原眼圈、孔口、金属件、金属Logo','对比色车线','侧边圈、包边和上翻边'])assert.ok(p.includes(part),part);
  const form=new FormData();Object.entries({...call.fields,transport:'relay',imageCount:String(call.files.length),relayBaseUrl:'https://fixture.invalid/v1',relayApiKey:'fixture'}).forEach(([k,v])=>form.set(k,String(v)));call.files.forEach(f=>form.append('images',f));const route=createRouteFixture(),response=await route.POST(new Request('https://site.invalid/api/design',{method:'POST',body:form}));await response.text();assert.equal(response.status,200);assert.equal(route.outbound[0].prompt,p);
 }
});
test('new restore protocol cannot reinterpret an old color-map request or ordinary photo as a part board',async()=>{
 const route=createRouteFixture(),plan=modules.planDesignImages('restore_protected',makeOriginals(),undefined,new File(['board'],'board.png'),'left_outer');
 for(const [version,format]of [['V4.101','original-color-map-v1'],['V4.101',modules.AUTOMATIC_PROTECTED_RESTORE_FORMAT]]){const form=new FormData();Object.entries({...plan.fields,mode:'restore_protected',targetView:'left_outer',clientBuild:version,protectedRestoreFormat:format,transport:'prepare-direct',imageCount:'2',relayBaseUrl:'https://fixture.invalid/v1',relayApiKey:'fixture'}).forEach(([k,v])=>form.set(k,v));plan.files.forEach(f=>form.append('images',f));const response=await route.POST(new Request('https://site.invalid/api/design',{method:'POST',body:form}));assert.equal(response.status,400);assert.match((await response.json()).error,/刷新/);}
 assert.equal(route.outbound.length,0);assert.match(protectedPartMapPrompt(),/TOP half.*CURRENT[\s\S]*BOTTOM half.*ORIGINAL/);
});
