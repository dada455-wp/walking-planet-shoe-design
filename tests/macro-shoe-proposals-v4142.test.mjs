import test from 'node:test';
import assert from 'node:assert/strict';
import {buildMacroShoeGuide} from '../lib/shoe-macro-guide.ts';
import {ShoePartModel} from '../lib/shoe-part-model.ts';
import {organizePartCandidates} from '../lib/part-candidate-curation.ts';
import {encodePartMask,maskAt,maskArea} from '../lib/part-mask.ts';

function shoe(width=240,height=140,mirror=false,padding=15){
 const rgba=new Uint8Array(width*height*4).fill(255);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const u=mirror?width-1-x:x;
  const body=u>=padding&&u<width-padding&&y>=height*.47&&y<height*.86;
  const rear=u>=width*.42&&u<width-padding&&y>=height*.17&&y<height*.86;
  if(body||rear){const i=(y*width+x)*4;rgba[i]=36;rgba[i+1]=38;rgba[i+2]=40;}
 }
 return {rgba,width,height};
}
const asImage=sample=>({width:sample.width,height:sample.height,rgba:()=>({data:sample.rgba})});
function rect(box,width,height){return encodePartMask(Uint8Array.from({length:width*height},(_,i)=>{const x=(i%width+.5)/width,y=(Math.floor(i/width)+.5)/height;return x>=box.x0&&x<=box.x1&&y>=box.y0&&y<=box.y1?1:0;}),width,height);}

test('blank photos do not acquire manufactured six regions or a guessed material',()=>{
 assert.equal(buildMacroShoeGuide(new Uint8Array(240*140*4).fill(255),240,140),undefined);
 assert.equal(buildMacroShoeGuide(new Uint8Array(20),240,140),undefined);
});
test('guide follows the observed silhouette and mirrors search prompts for the actual direction',()=>{
 const left=shoe(),right=shoe(240,140,true),a=buildMacroShoeGuide(left.rgba,left.width,left.height),b=buildMacroShoeGuide(right.rgba,right.width,right.height);
 assert.equal(a.orientation,'toe-left');assert.equal(b.orientation,'toe-right');assert.ok(a.bounds.x0>0&&a.bounds.x1<1);
 assert.ok(Math.abs(a.bounds.x0-(1-b.bounds.x1))<.02);
 for(const query of a.queries){const other=b.queries.find(q=>q.id===query.id);if(!other)continue;assert.ok(Math.abs(query.box.x0-(1-other.box.x1))<.025);assert.ok(query.points.every(point=>point.add));assert.ok(!('material'in query)&&!('selected'in query));}
 assert.ok(a.groundSamples.every(point=>point.add===false));
});
test('padding changes place loose windows around the observed shoe, never around the whole photo',()=>{
 const broad=shoe(320,180,false,8),narrow=shoe(320,180,false,60),a=buildMacroShoeGuide(broad.rgba,320,180),b=buildMacroShoeGuide(narrow.rgba,320,180);
 assert.ok(b.bounds.x0>a.bounds.x0);assert.ok(b.bounds.x1<a.bounds.x1);
 assert.ok(b.queries.every(query=>query.box.x0>=b.bounds.x0-.001&&query.box.x1<=b.bounds.x1+.001));
});
test('white shoes on transparent backgrounds use observed alpha rather than disappear into a white colour assumption',()=>{
 const sample=shoe();
 for(let i=0;i<sample.rgba.length;i+=4){const object=sample.rgba[i]===36;sample.rgba[i]=sample.rgba[i+1]=sample.rgba[i+2]=255;sample.rgba[i+3]=object?255:0;}
 const guide=buildMacroShoeGuide(sample.rgba,sample.width,sample.height);
 assert.ok(guide&&guide.queries.length>0);assert.ok(guide.bounds.x0>0&&guide.bounds.x1<1);
});
test('real automatic orchestration starts with one observed seed and never invokes the old dense grid',async()=>{
 const sample=shoe(),model=new ShoePartModel(),calls=[];model.image=asImage(sample);
 model.automaticDetails=async()=>{throw Error('dense grid must remain explicit');};
 model.predict=async(points,box,options)=>{calls.push({points,box,options});return [{score:.92,mask:rect(box,sample.width,sample.height)}];};
 const guideCount=buildMacroShoeGuide(sample.rgba,sample.width,sample.height).queries.length;
 const regions=await model.automatic();
 assert.ok(regions.length>0&&regions.length<=guideCount+3);assert.ok(calls.length<=guideCount*2+3);
 assert.ok(calls.slice(0,guideCount).every(call=>call.box&&call.points.filter(p=>p.add).length===1&&call.options.addBoxCenter===false&&call.options.preserveComponent===true));
 assert.ok(calls.some(call=>call.points.some(p=>!p.add)),'sidewall is constrained by actual prior component/ground negatives');
 for(const region of regions){assert.ok(region.hint);assert.ok(maskArea(region.mask)>8);assert.ok(!('material'in region)&&!('selected'in region));}
 assert.ok(!regions.some(region=>region.hint==='底侧完整宽面候选'),'a broad mask containing negative prior components is rejected');
});
test('unsupported, cancelled and missing-silhouette searches stop without inventing a body plan',async()=>{
 const model=new ShoePartModel(),sample=shoe();model.image=asImage(sample);model.predict=async()=>[];
 await assert.rejects(model.automatic(),/未找到有足够支持/);
 await assert.rejects(model.automatic(()=>{},()=>true),/已取消结构提取/);
 model.image=asImage({width:240,height:140,rgba:new Uint8Array(240*140*4).fill(255)});
 await assert.rejects(model.automatic(),/无法确定单只鞋/);
});
test('eight distinct structural candidates stay available by default; an explicit six limit remains compatible',()=>{
 const items=Array.from({length:8},(_,i)=>({mask:rect({x0:i/8,y0:.2,x1:(i+.7)/8,y1:.8},240,140),score:.9-i*.01}));
 assert.equal(organizePartCandidates(items).primary.length,8);
 assert.equal(organizePartCandidates(items,[],{maxPrimary:6}).primary.length,6);
});
test('old manual box prompts retain their default center behavior while macro requests can disable it',async()=>{
 const sample=shoe(),model=new ShoePartModel();model.image=asImage(sample);const queries=[];
 model.infer=async values=>{queries.push(values[0]);return [[{score:.9,mask:rect({x0:.2,y0:.2,x1:.8,y1:.8},sample.width,sample.height)}]];};
 const points=[{x:.3,y:.3,add:true},{x:.5,y:.5,add:false}],box={x0:.2,y0:.2,x1:.8,y1:.8};
 await model.predict(points,box);await model.predict(points,box,{addBoxCenter:false});
 assert.equal(queries[0].labels.length,queries[1].labels.length+1);
 assert.equal(queries[0].labels.filter(label=>label===1).length,2);
 assert.equal(queries[1].labels.filter(label=>label===1).length,1);
});
