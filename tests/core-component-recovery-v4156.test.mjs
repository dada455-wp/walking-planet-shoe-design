import test from 'node:test';
import assert from 'node:assert/strict';
import {ShoePartModel} from '../lib/shoe-part-model.ts';
import {buildMacroShoeGuide} from '../lib/shoe-macro-guide.ts';
import {encodePartMask,maskAt,partMaskIoU} from '../lib/part-mask.ts';

// Run the actual extraction/search/curation method. Only predict is replaced;
// there is no model loading, image-service call or material classifier here.
const width=240,height=144;
function rectangle(x0,y0,x1,y1){
 return encodePartMask(Uint8Array.from({length:width*height},(_,i)=>{
  const x=(i%width+.5)/width,y=(Math.floor(i/width)+.5)/height;
  return x>=x0&&x<x1&&y>=y0&&y<y1?1:0;
 }),width,height);
}
function samePoint(a,b){return a.x===b.x&&a.y===b.y;}
function fixture({coverOne=true,coverAll=false,answer='none'}={}){
 const rgba=new Uint8Array(width*height*4).fill(255);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const u=(x+.5)/width,v=(y+.5)/height;if(u<.08||u>.92)continue;
  const top=u<.55?.44-.45*(u-.08):.23;
  if(v>=top&&v<.83)rgba.set(v<.64?[115,70,43]:[185,158,119],(y*width+x)*4);
 }
 const guide=buildMacroShoeGuide(rgba,width,height);assert.ok(guide);
 const main=guide.queries.find(q=>q.id==='main-upper'),rear=guide.queries.find(q=>q.id==='rear-overlay'),toe=guide.queries.find(q=>q.id==='toe-overlay');assert.ok(main&&rear&&toe);
 const center=q=>q.points[Math.floor(q.points.length/2)];
 const previous=rectangle(.40,.45,.70,.83);
 const left=coverAll?rectangle(.15,.46,.59,.69):rectangle(.13,.59,.25,.69);
 const back=coverOne?rectangle(.62,.48,.87,.57):rectangle(.73,.53,.87,.61);
 const complete=rectangle(.40,.46,.70,.58),partial=rectangle(.39,.44,.50,.58);
 assert.ok(main.points.every(point=>maskAt(previous,point.x,point.y)),'the original main candidate satisfies the retained full-seed prerequisite');
 if(coverOne)assert.equal(main.points.filter(point=>maskAt(back,point.x,point.y)).length,1,'rear panel touches one, not all, middle seed');
 const calls=[],model=new ShoePartModel();model.image={width,height,rgba:()=>({data:rgba})};
 const isMainRecovery=points=>points.length===main.points.length&&points.every(point=>point.add)&&main.points.every(point=>points.some(p=>samePoint(p,point)));
 model.predict=async(points,box,options)=>{
  const call={points:structuredClone(points),box,options,mainRecovery:isMainRecovery(points)};calls.push(call);
  if(call.mainRecovery)return answer==='none'?[]:[{mask:answer==='partial'?partial:complete,score:.97}];
  const positive=points.filter(point=>point.add);
  if(points.some(point=>!point.add)||positive.length!==1)return [];
  if(samePoint(positive[0],center(main)))return [{mask:previous,score:.82}];
  if(samePoint(positive[0],center(toe)))return [{mask:left,score:.94}];
  if(samePoint(positive[0],center(rear)))return [{mask:back,score:.95}];
  return [];
 };
 return {model,guide,main,previous,left,back,complete,partial,calls,isMainRecovery};
}
function assertUnconfirmed(regions){for(const region of regions){assert.ok(!('material' in region));assert.ok(!('selected' in region));assert.ok(!('confirmed' in region));}}
function assertBudget(f){assert.ok(f.calls.length<=f.guide.queries.length*2+3,`searches ${f.calls.length} remain inside original ${f.guide.queries.length*2+3} budget`);assert.ok(f.calls.every(call=>call.options.addBoxCenter===false&&call.options.preserveComponent===true));}

test('one neighbouring rear panel covering one middle seed cannot skip the actual complete-main recovery query',async()=>{
 const f=fixture(),regions=await f.model.automatic();
 assert.equal(f.calls.filter(call=>call.mainRecovery).length,1);
 assert.ok(regions.some(region=>partMaskIoU(region.mask,f.left)===1));assert.ok(regions.some(region=>partMaskIoU(region.mask,f.back)===1));
 assert.ok(regions.some(region=>partMaskIoU(region.mask,f.previous)===1&&region.alternative));
 assertBudget(f);assertUnconfirmed(regions);
});

test('the complete-main recovery query stops when the entire seed set is already covered by separate primary panels',async()=>{
 const f=fixture({coverAll:true});assert.ok(f.main.points.every(point=>maskAt(f.left,point.x,point.y)||maskAt(f.back,point.x,point.y)));
 const regions=await f.model.automatic();assert.equal(f.calls.filter(call=>call.mainRecovery).length,0);assertBudget(f);assertUnconfirmed(regions);
});

test('a high-score new window supporting only part of the original main seed set cannot replace its broader prior candidate',async()=>{
 const f=fixture({answer:'partial'});assert.ok(f.main.points.some(point=>maskAt(f.partial,point.x,point.y)));assert.ok(f.main.points.some(point=>!maskAt(f.partial,point.x,point.y)));
 const regions=await f.model.automatic();assert.equal(f.calls.filter(call=>call.mainRecovery).length,1);assert.ok(!regions.some(region=>partMaskIoU(region.mask,f.partial)===1));assert.ok(regions.some(region=>partMaskIoU(region.mask,f.previous)===1));assertBudget(f);assertUnconfirmed(regions);
});

test('supporting every seed still cannot accept a replacement whose interior substantially overlaps an independent neighbour',async()=>{
 const f=fixture({answer:'complete'});assert.ok(f.main.points.every(point=>maskAt(f.complete,point.x,point.y)));
 const regions=await f.model.automatic();assert.equal(f.calls.filter(call=>call.mainRecovery).length,1);assert.ok(!regions.some(region=>partMaskIoU(region.mask,f.complete)===1));assert.ok(regions.some(region=>partMaskIoU(region.mask,f.previous)===1));assertBudget(f);assertUnconfirmed(regions);
});

test('a new complete outline is accepted only when all original seeds survive and independent neighbour masks stay intact',async()=>{
 const f=fixture({coverOne:false,answer:'complete'}),regions=await f.model.automatic();
 const recovered=regions.find(region=>region.hint===f.main.hint&&partMaskIoU(region.mask,f.complete)===1);assert.ok(recovered);assert.ok(f.main.points.every(point=>maskAt(recovered.mask,point.x,point.y)));assert.equal(recovered.boundaryWarning,undefined);
 assert.ok(regions.some(region=>partMaskIoU(region.mask,f.left)===1));assert.ok(regions.some(region=>partMaskIoU(region.mask,f.back)===1));assertBudget(f);assertUnconfirmed(regions);
});

test('cancelling after the main recovery search rejects immediately and performs no later separation searches',async()=>{
 const f=fixture({answer:'partial'});
 await assert.rejects(f.model.automatic(()=>{},()=>f.calls.some(call=>call.mainRecovery)),/已取消结构提取；原有选择仍保留/);
 assert.equal(f.calls.filter(call=>call.mainRecovery).length,1);assert.equal(f.calls.at(-1).mainRecovery,true);assertBudget(f);
});
