import test from 'node:test';
import assert from 'node:assert/strict';
import {organizePartCandidates} from '../lib/part-candidate-curation.ts';
import {sameManualPartTask,partMaskIntersectionArea,partMasksOverlap,listPartRegionOverlaps,listPartConfirmationConflicts,subtractPartConfirmationConflicts,mergeLinkedPartRegions} from '../lib/part-region-conflicts.ts';
import {encodePartMask,decodePartMask,maskArea} from '../lib/part-mask.ts';
import {manualPartTasks} from '../lib/manual-shoe-parts.ts';

const rect=(x,y,w,h,width=48,height=32)=>encodePartMask(Uint8Array.from({length:width*height},(_,i)=>i%width>=x&&i%width<x+w&&Math.floor(i/width)>=y&&Math.floor(i/width)<y+h?1:0),width,height);
const pixels=(indices,width=48,height=32)=>encodePartMask(Uint8Array.from({length:width*height},(_,i)=>indices.includes(i)?1:0),width,height);
const candidate=(id,mask,score)=>({id,mask,...(score===undefined?{}:{score}),material:'unknown',surface:'unconfirmed'});
const part=(id,mask,patch={})=>({id,name:id,kind:'surface',material:'leather',surface:'midfoot',mask,points:[],selected:true,confirmed:true,designMode:'linked',...patch});
const map=parts=>({version:2,flow:'drawn-regions-v4127',sourceHash:'a'.repeat(64),viewId:'left_outer',width:48,height:32,parts});
const h={layers:[{id:'surface',medium:'surface',resourceIds:['region:midfoot','region:quarter']}]};
const freeze=value=>{if(value&&typeof value==='object'){Object.freeze(value);for(const child of Object.values(value))freeze(child);}return value;};

test('score wins IoU duplicates at the exact .8 threshold; every proposal remains available',()=>{
 const input=freeze([candidate('lower',rect(0,0,8,10),.7),candidate('higher',rect(0,0,10,10),.9),candidate('separate',rect(20,0,10,10),.8)]);
 const result=organizePartCandidates(input);
 assert.deepEqual(result.primary.map(p=>p.id),['higher','separate']);
 assert.deepEqual(result.alternatives.map(p=>p.id),['lower']);
 assert.equal(result.decisions[0].reason,'duplicate');
 assert.equal(result.primary[0],input[1]);assert.equal(result.alternatives[0],input[0]);
 assert.deepEqual(input.map(p=>[p.material,p.surface]),[['unknown','unconfirmed'],['unknown','unconfirmed'],['unknown','unconfirmed']]);
});

test('a whole parent yields to its separate child frontier even with a higher model score',()=>{
 const input=freeze([candidate('whole-shoe',rect(0,0,40,20),1),candidate('left',rect(1,1,10,15),.8),candidate('right',rect(25,1,10,15),.7),candidate('left-nested',rect(2,2,7,10),.6)]);
 const result=organizePartCandidates(input);
 assert.deepEqual(result.primary.map(p=>p.id),['left','right']);
 assert.deepEqual(new Set(result.alternatives.map(p=>p.id)),new Set(['whole-shoe','left-nested']));
 assert.equal(result.decisions.find(p=>p.item.id==='whole-shoe').reason,'nested');
});

test('a single nested family chooses one score-ranked representative rather than all outlines',()=>{
 const result=organizePartCandidates([candidate('parent',rect(0,0,20,20),.9),candidate('child',rect(1,1,10,10),.8)]);
 assert.deepEqual(result.primary.map(p=>p.id),['parent']);
 assert.equal(result.decisions[0].reason,'nested');
});

test('real crossing of eight pixels cannot appear twice as primary while seven is allowed',()=>{
 const base=pixels(Array.from({length:20},(_,i)=>i));
 for(const count of [7,8]){
  const overlap=pixels([...Array.from({length:count},(_,i)=>i),...Array.from({length:20},(_,i)=>100+i)]);
  const result=organizePartCandidates([candidate('a',base,.9),candidate('b',overlap,.8)]);
  assert.equal(result.primary.length,count===7?2:1);
  if(count===8)assert.equal(result.decisions[0].reason,'overlap');
 }
});

test('confirmed masks stay untouched and overlapping candidates move to alternatives',()=>{
 const confirmed=freeze([rect(0,0,10,10)]),input=freeze([candidate('crosses-confirmed',rect(8,0,10,10),1),candidate('separate',rect(24,0,10,10),.8)]);
 const before=JSON.stringify({confirmed,input}),result=organizePartCandidates(input,confirmed);
 assert.deepEqual(result.primary.map(p=>p.id),['separate']);
 assert.equal(result.decisions[0].reason,'confirmed-overlap');
 assert.equal(JSON.stringify({confirmed,input}),before);
});

test('explicit limits and caller order remain intact without imposing the old default six-piece template',()=>{
 const input=freeze(Array.from({length:10},(_,i)=>candidate(String(i),rect(i%5*9,Math.floor(i/5)*12,5,8))));
 for(const maxPrimary of [undefined,20,6,3]){
  const result=organizePartCandidates(input,[],{maxPrimary});
  assert.equal(result.primary.length,maxPrimary===3?3:maxPrimary===6?6:10);
  assert.equal(result.primary.length+result.alternatives.length,10);
  assert.deepEqual(result.primary.map(p=>p.id),input.slice(0,result.primary.length).map(p=>p.id));
 }
});

test('RLE pixel intersection matches decoded counts including alternating runs and threshold zero prefixes',()=>{
 let state=12345;const random=()=>{state=(state*1664525+1013904223)>>>0;return state/4294967296;};
 for(let n=0;n<80;n++){
  const a=encodePartMask(Array.from({length:1536},()=>random()<.15?1:0),48,32),b=encodePartMask(Array.from({length:1536},()=>random()<.15?1:0),48,32);
  const da=decodePartMask(a),db=decodePartMask(b),expected=da.reduce((sum,v,i)=>sum+(v&&db[i]?1:0),0);
  assert.equal(partMaskIntersectionArea(a,b),expected);assert.equal(partMasksOverlap(a,b),expected>=8);
 }
 assert.equal(partMaskIntersectionArea(rect(0,0,8,8),rect(0,0,8,8,32,48)),0);
});

test('same task comparison exactly preserves legacy material, position, linked defaults, group and raw note rules',()=>{
 const base=part('a',rect(0,0,10,10)),other=part('b',base.mask);
 assert.equal(sameManualPartTask(base,other),true);
 assert.equal(sameManualPartTask({...base,designMode:undefined},{...other,designMode:undefined,designGroup:'整体',designNote:''}),true);
 for(const patch of [{material:'mesh'},{surface:'quarter'},{designMode:'independent'},{designGroup:'other'},{designNote:' '},{designNote:'本区蓝色'}])assert.equal(sameManualPartTask(base,{...other,...patch}),false);
 assert.equal(sameManualPartTask({...base,designMode:'independent'},{...other,designMode:'independent'}),false);
});

test('actual generation guard preserves raw mask overlap and the exact eight-pixel boundary',()=>{
 const base=pixels(Array.from({length:20},(_,i)=>i));
 for(const count of [7,8]){
  const other=pixels([...Array.from({length:count},(_,i)=>i),...Array.from({length:20},(_,i)=>100+i)]);
  const current=map([part('a',base),part('b',other,{designGroup:'other'}),part('protected',base,{kind:'hardware',selected:false})]);
  if(count===8)assert.throws(()=>manualPartTasks(h,current),/范围重叠且任务不同/);
  else assert.equal(manualPartTasks(h,current).length,2);
 }
 assert.equal(manualPartTasks(h,map([part('a',base),part('b',base)])).length,2);
});

test('confirmation lists incompatible tasks, protected and preserve ranges without blocking a compatible task',()=>{
 const own=part('own',rect(0,0,20,20)),m=map([own,part('compatible',rect(1,1,4,4)),part('task',rect(5,1,4,4),{designNote:'blue'}),part('preserve',rect(9,1,4,4),{selected:false}),part('protected',rect(13,1,4,4),{kind:'trim',selected:false}),part('candidate',rect(0,0,20,20),{candidate:true,selected:false}),part('unknown',rect(0,0,20,20),{surface:'unconfirmed',selected:false})]);
 const all=listPartRegionOverlaps(m,own),blocked=listPartConfirmationConflicts(m,own);
 assert.deepEqual(all.map(row=>[row.otherId,row.reason,row.area,row.canMerge]),[['compatible','compatible',16,true],['task','task',16,false],['preserve','preserve',16,false],['protected','protected',16,false]]);
 assert.deepEqual(blocked.map(row=>row.otherId),['task','preserve','protected']);
});

test('subtract only changes the active geometry and withdraws its permission; other confirmed ranges are immutable',()=>{
 const own=part('own',rect(0,0,20,20)),preserve=part('preserve',rect(0,0,5,20),{selected:false}),task=part('task',rect(15,0,5,20),{designMode:'independent'}),compatible=part('compatible',rect(5,0,5,20)),m=freeze(map([own,preserve,task,compatible]));
 const result=subtractPartConfirmationConflicts(m,'own');
 assert.equal(maskArea(result.parts[0].mask),200);assert.equal(result.parts[0].confirmed,false);assert.equal(result.parts[0].selected,false);
 assert.equal(result.parts[1],preserve);assert.equal(result.parts[2],task);assert.equal(result.parts[3],compatible);
 assert.equal(maskArea(own.mask),400);
});

test('subtraction which empties a region is atomic and does not delete or edit any original part',()=>{
 const m=freeze(map([part('a',rect(0,0,10,10)),part('protected',rect(0,0,10,10),{kind:'logo',selected:false})])),before=JSON.stringify(m);
 assert.throws(()=>subtractPartConfirmationConflicts(m,'a'),/不足8像素/);assert.equal(JSON.stringify(m),before);
});

test('explicit same-task merge unions only those ranges, subtracts fixed protection and requires renewed confirmation',()=>{
 const a=part('a',rect(0,0,10,10)),b=part('b',rect(8,0,10,10)),protectedPart=part('protected',rect(4,0,2,10),{kind:'hardware',selected:false}),m=freeze(map([a,b,protectedPart]));
 const result=mergeLinkedPartRegions(m,['a','b']);
 assert.equal(result.parts.length,2);assert.equal(result.parts[0].id,'a');assert.equal(maskArea(result.parts[0].mask),160);
 assert.equal(result.parts[0].designMode,'linked');assert.equal(result.parts[0].selected,false);assert.equal(result.parts[0].confirmed,false);
 assert.equal(result.parts[1],protectedPart);assert.equal(maskArea(a.mask),100);assert.equal(maskArea(b.mask),100);
});

test('merges reject unknown, preserve, independent and nonidentical notes or tasks without partial mutation',()=>{
 const a=part('a',rect(0,0,10,10));
 for(const patch of [{material:'mesh'},{material:'unknown'},{surface:'quarter'},{selected:false},{confirmed:false},{candidate:true},{designMode:'independent'},{designGroup:'different'},{designNote:' '},{kind:'logo',selected:false}]){
  const m=freeze(map([a,part('b',rect(8,0,10,10),patch)])),before=JSON.stringify(m);
  assert.throws(()=>mergeLinkedPartRegions(m,['a','b']),/只能显式合并/);assert.equal(JSON.stringify(m),before);
 }
 const m=freeze(map([a,part('b',rect(8,0,10,10)),part('other-task',rect(15,0,10,10),{designNote:'orange'})])),before=JSON.stringify(m);
 assert.throws(()=>mergeLinkedPartRegions(m,['a','b']),/仍与其他任务冲突/);assert.equal(JSON.stringify(m),before);
});
