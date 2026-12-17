import test from 'node:test';
import assert from 'node:assert/strict';
import {combinePartMasks,encodePartMask,maskArea,maskAt,partMaskIoU,splitPartMask} from '../lib/part-mask.ts';
import {partMaskIntersectionArea} from '../lib/part-region-conflicts.ts';
import {separateVisiblePartLayers,trimTouchingPanelEdges} from '../lib/visible-part-layers.ts';
import {buildMacroShoeGuide} from '../lib/shoe-macro-guide.ts';
import {ShoePartModel} from '../lib/shoe-part-model.ts';

const makeMask=(width,height,contains)=>encodePartMask(Uint8Array.from({length:width*height},(_,i)=>contains(i%width,Math.floor(i/width))?1:0),width,height);
const rect=(x0,y0,x1,y1)=>makeMask(50,36,(x,y)=>x>=x0&&y>=y0&&x<x1&&y<y1);
const proposal=(id,mask,rest={})=>({id,mask,score:.94,...rest});

test('a supported embedded overlay remains separate and the parent retains its hole and both visible sides',async()=>{
 const hole=rect(5,10,9,15),parent=proposal('parent',combinePartMasks([rect(2,6,44,31),hole],'subtract'));
 const child=proposal('overlay',rect(18,6,25,31));
 const expected=combinePartMasks([parent.mask,child.mask],'subtract');
 const result=await separateVisiblePartLayers([parent,child],async ({points,remainder,children})=>{
  assert.equal(points.filter(point=>point.add).length,2);
  assert.equal(points.filter(point=>!point.add).length,2);
  assert.ok(points.every(point=>maskAt(point.add?remainder:child.mask,point.x,point.y)));
  assert.deepEqual(children,[child]);
  return [{mask:expected,score:.89}];
 },1);
 assert.equal(result[1],child);
 assert.equal(partMaskIoU(result[0].mask,expected),1);
 assert.equal(partMaskIntersectionArea(result[0].mask,child.mask),0);
 assert.equal(partMaskIntersectionArea(result[0].mask,hole),0);
 assert.equal(splitPartMask(result[0].mask,8).length,2);
 assert.equal(maskArea(result[0].mask)+maskArea(child.mask),maskArea(parent.mask));
 assert.ok(result.every(part=>!part.boundaryWarning&&!('material' in part)&&!('selected' in part)&&!('confirmed' in part)));
});

test('a recheck that ignores negatives or only supports a small remnant cannot trim either original candidate',async()=>{
 const parent=proposal('parent',rect(2,3,44,31)),child=proposal('overlay',rect(17,10,26,22));
 let checks=0;
 const result=await separateVisiblePartLayers([parent,child],async ({points})=>{
  checks++;
  const isolatedPoints=makeMask(50,36,(x,y)=>points.some(point=>point.add&&Math.floor(point.x*50)===x&&Math.floor(point.y*36)===y));
  return [proposal('ignores-negatives',parent.mask),proposal('only-anchors',isolatedPoints)];
 },2);
 assert.equal(checks,1);
 assert.equal(result[0].mask,parent.mask);
 assert.equal(result[1].mask,child.mask);
 assert.equal(result.filter(part=>!part.alternative).length,1);
 assert.equal(result.filter(part=>part.alternative).length,1);
 assert.ok(result.every(part=>!part.boundaryWarning),'different scales of the same outline need no blanket warning');
});

test('partial crossings stay as two review candidates and keep an existing ground warning',async()=>{
 const a=proposal('upper',rect(2,4,30,27));
 const b=proposal('bottom',rect(16,12,41,35),{boundaryWarning:'厚底接地边缘待修'});
 const separate=proposal('other',rect(44,3,49,30));
 const result=await separateVisiblePartLayers([a,b,separate],()=>assert.fail('partial crossing is not an overlay'),2);
 assert.equal(result[0].mask,a.mask);
 assert.equal(result[0],a);
 assert.equal(result[1].mask,b.mask);
 assert.equal(result[1].alternative,true);
 assert.equal(result[1].boundaryWarning,b.boundaryWarning);
 assert.equal(result[2],separate);
});

test('a partial crossing with no separate protected-edge warning stays in the advanced list until it is repaired',async()=>{
 const a=proposal('a',rect(2,4,30,27)),b=proposal('b',rect(16,12,41,35),{score:.8});
 const result=await separateVisiblePartLayers([a,b],()=>assert.fail('a crossing is not a containment'),2);
 assert.equal(result[0],a);
 assert.equal(result[1].mask,b.mask);
 assert.equal(result[1].alternative,true);
 assert.match(result[1].boundaryWarning,/重叠.*修边/);
});

test('overlapping children or exhausted recheck budget leave all input masks for review',async()=>{
 const parent=proposal('parent',rect(1,1,49,35));
 const a=proposal('a',rect(5,5,25,27)),b=proposal('b',rect(15,8,37,30));
 for(const [input,budget] of [[[parent,a,b],2],[[parent,a],0]]){
  const result=await separateVisiblePartLayers(input,()=>assert.fail('ambiguous or unbudgeted split'),budget);
  assert.ok(result.every((part,index)=>part.mask===input[index].mask));
  assert.ok(result.some(part=>part.alternative));
  assert.ok(result.some(part=>!part.alternative));
 }
});

test('automatic extraction sends exclusive positive and overlay negative points through its normal model entry point',async()=>{
 const width=240,height=144,rgba=new Uint8Array(width*height*4).fill(255);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const u=(x+.5)/width,v=(y+.5)/height;
  if(u>=.08&&u<=.92&&v>=(u<.55?.44-.45*(u-.08):.23)&&v<.83)rgba.set([115,70,43,255],(y*width+x)*4);
 }
 const guide=buildMacroShoeGuide(rgba,width,height);
 const front=guide.queries.find(q=>q.id==='front-upper'),overlay=guide.queries.find(q=>q.id==='front-overlay');
 assert.ok(front&&overlay);
 const around=(points,pad)=>makeMask(width,height,(x,y)=>{
  const u=(x+.5)/width,v=(y+.5)/height;
  return u>=Math.min(...points.map(p=>p.x))-pad&&u<=Math.max(...points.map(p=>p.x))+pad
   &&v>=Math.min(...points.map(p=>p.y))-pad&&v<=Math.max(...points.map(p=>p.y))+pad;
 });
 const child=around(overlay.points,.05),parent=around([...front.points,...overlay.points],.08);
 const visible=combinePartMasks([parent,child],'subtract');
 const model=new ShoePartModel();model.image={width,height,rgba:()=>({data:rgba})};
 let checks=0,calls=0;
 model.predict=async (points,box,options)=>{
  calls++;
  const positive=points.filter(p=>p.add),negative=points.filter(p=>!p.add);
  if(positive.length===2&&negative.length===2&&positive.every(p=>maskAt(visible,p.x,p.y))&&negative.every(p=>maskAt(child,p.x,p.y))){
   checks++;
   assert.equal(options.preserveComponent,true);
   return [{mask:visible,score:.91}];
  }
  const includes=q=>positive.some(a=>a.x===q.points[Math.floor(q.points.length/2)].x&&a.y===q.points[Math.floor(q.points.length/2)].y);
  if(includes(front))return [{mask:parent,score:.96}];
  if(includes(overlay))return [{mask:child,score:.95}];
  return [];
 };
 const regions=await model.automatic();
 assert.equal(checks,1);
 assert.ok(calls<=guide.queries.length*2+3);
 const a=regions.find(p=>p.hint===front.hint),b=regions.find(p=>p.hint===overlay.hint);
 assert.equal(partMaskIoU(a.mask,visible),1);
 assert.equal(partMaskIoU(b.mask,child),1);
 assert.equal(partMaskIntersectionArea(a.mask,b.mask),0);
});

test('main panel recovery trims a thin shared fringe and rejects a deeper overlap even when it is small',()=>{
 const width=210,height=120;
 const panel=makeMask(width,height,(x,y)=>x>=4&&x<100&&y>=5&&y<105);
 const neighbour=makeMask(width,height,(x,y)=>x>=99&&x<199&&y>=34&&y<74);
 const adjusted=trimTouchingPanelEdges(panel,[neighbour]);
 assert.ok(adjusted);
 assert.equal(maskArea(panel)-maskArea(adjusted),40);
 assert.equal(partMaskIntersectionArea(adjusted,neighbour),0);
 assert.equal(maskArea(neighbour),4000);
 const deep=makeMask(width,height,(x,y)=>(x>=110&&x<210&&y>=15&&y<95)||(x>=50&&x<55&&y>=45&&y<50));
 assert.equal(partMaskIntersectionArea(panel,deep),25);
 assert.equal(trimTouchingPanelEdges(panel,[deep]),undefined);
 const broad=makeMask(width,height,(x,y)=>x>=90&&x<199&&y>=34&&y<74);
 assert.equal(trimTouchingPanelEdges(panel,[broad]),undefined);
});

test('a missing front panel can use a supported smaller model scale without discarding the overlay or the original alternative',async()=>{
 const width=240,height=144,rgba=new Uint8Array(width*height*4).fill(255);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const u=(x+.5)/width,v=(y+.5)/height;
  if(u>=.08&&u<=.92&&v>=(u<.55?.44-.45*(u-.08):.23)&&v<.83)rgba.set([115,70,43,255],(y*width+x)*4);
 }
 const guide=buildMacroShoeGuide(rgba,width,height);
 const front=guide.queries.find(q=>q.id==='front-upper'),overlay=guide.queries.find(q=>q.id==='front-overlay'),heel=guide.queries.find(q=>q.id==='rear-overlay');
 assert.ok(front&&overlay&&heel);
 const around=(points,pad)=>makeMask(width,height,(x,y)=>{
  const u=(x+.5)/width,v=(y+.5)/height;
  return u>=Math.min(...points.map(p=>p.x))-pad&&u<=Math.max(...points.map(p=>p.x))+pad
   &&v>=Math.min(...points.map(p=>p.y))-pad&&v<=Math.max(...points.map(p=>p.y))+pad;
 });
 const child=around(overlay.points,.04),parent=around([...front.points,...overlay.points],.07),heelMask=around(heel.points,.04);
 const frontOnly=combinePartMasks([parent,child],'subtract');
 const model=new ShoePartModel();model.image={width,height,rgba:()=>({data:rgba})};
 const same=(a,b)=>a.x===b.x&&a.y===b.y;
 let searches=0,recoveryQueries=0;
 model.predict=async points=>{
  searches++;
  const positive=points.filter(p=>p.add);
  if(positive.length===2&&same(positive[0],front.points[0])&&same(positive[1],front.points.at(-1))){
   recoveryQueries++;
   return [{mask:parent,score:.96},{mask:frontOnly,score:.72}];
  }
  if(positive.length!==1)return [];
  for(const [query,mask,score]of [[front,parent,.82],[overlay,child,.96],[heel,heelMask,.95]]){
   if(same(positive[0],query.points[Math.floor(query.points.length/2)]))return [{mask,score}];
  }
  return [];
 };
 const regions=await model.automatic();
 assert.equal(recoveryQueries,1);
 assert.ok(searches<=guide.queries.length*2+3);
 const old=regions.find(part=>part.hint===front.hint&&part.alternative);
 const recovered=regions.find(part=>part.hint===front.hint&&!part.alternative);
 const overlayRegion=regions.find(part=>part.hint===overlay.hint&&!part.alternative);
 assert.ok(old&&recovered&&overlayRegion);
 assert.equal(partMaskIoU(old.mask,parent),1);
  assert.match(old.boundaryWarning,/先拆分或修边/);
 assert.equal(partMaskIoU(recovered.mask,frontOnly),1);
 assert.equal(partMaskIoU(overlayRegion.mask,child),1);
 assert.equal(partMaskIntersectionArea(recovered.mask,overlayRegion.mask),0);
 assert.ok(!('material' in recovered)&&!('selected' in recovered)&&!('confirmed' in recovered));
});
