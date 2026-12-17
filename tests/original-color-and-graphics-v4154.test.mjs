import test from 'node:test';
import assert from 'node:assert/strict';
import {ORIGINAL_PART_RESTORE_FORMAT,restoreMeasuredPartColors} from '../lib/protected-part-map.ts';
import {AUTOMATIC_PROTECTED_RESTORE_FORMAT} from '../lib/protected-restore.ts';
import {encodePartMask} from '../lib/part-mask.ts';
import {changeDesignScope} from '../lib/position-design.ts';
import {createRouteFixture,makeOriginals,modules,workflow} from './helpers/design-workflow-fixture.mjs';

function shoeFrame(){
  const width=64,height=40;
  const pixels=new Uint8ClampedArray(width*height*4).fill(255);
  const labels=new Uint8Array(width*height),foreground=new Uint8Array(width*height);
  for(let y=6;y<35;y++)for(let x=4;x<60;x++){
    const p=y*width+x;
    foreground[p]=1;
    pixels.set([98,72,124],p*4);
    if(y>=30)labels[p]=8;
    else if(y<13&&x>36)labels[p]=2;
    else if(y<19&&x>20&&x<28&&y!==13)labels[p]=1;
  }
  return {width,height,pixels,labels,foreground};
}

test('restore samples independent original colors and leaves every unlabelled pixel exact',()=>{
  const current=shoeFrame(),original=shoeFrame();
  for(let p=0;p<original.labels.length;p++){
    const id=original.labels[p],x=p%original.width;
    if(id===1)original.pixels.set(x<25?[23,24,25]:[168,115,67],p*4);
    if(id===2)original.pixels.set([66,39,28],p*4);
    if(id===8)original.pixels.set([13,15,18],p*4);
  }
  const result=restoreMeasuredPartColors(current,original);
  assert.equal(result.parts.length,3);
  const at=(x,y)=>[...result.pixels.slice((y*current.width+x)*4,(y*current.width+x)*4+3)];
  assert.deepEqual(at(22,10),[23,24,25]);
  assert.deepEqual(at(26,10),[168,115,67]);
  assert.deepEqual(at(41,10),[66,39,28]);
  assert.deepEqual(at(22,13),[98,72,124]);
  for(let p=0;p<current.labels.length;p++){
    if(!current.labels[p])assert.deepEqual(result.pixels.slice(p*4,p*4+4),current.pixels.slice(p*4,p*4+4));
  }
  assert.equal(restoreMeasuredPartColors(current,current).changedPixels,0);
});

test('rejects an omitted tongue, moved collar, or outsole mask spilled onto background',()=>{
  const current=shoeFrame(),original=shoeFrame();
  const missing={...current,labels:current.labels.map(id=>id===1?0:id)};
  assert.throws(()=>restoreMeasuredPartColors(missing,original),/完整鞋舌.*未能同时定位/);
  const moved={...current,labels:current.labels.map(id=>id===2?0:id)};
  for(let y=20;y<27;y++)moved.labels.fill(2,y*64+37,y*64+60);
  assert.throws(()=>restoreMeasuredPartColors(moved,original),/领口.*定位范围不一致/);
  current.labels.fill(8,0,64);
  assert.throws(()=>restoreMeasuredPartColors(current,original),/接地外底.*超出鞋体边界/);
});

test('V4.154 uses one locator request in both transports and rejects the photo protocol for this revision',async()=>{
  const route=createRouteFixture();
  const plan=modules.planDesignImages('restore_protected',makeOriginals(),undefined,new File(['paired evidence'],'board.png'),'left_outer');
  const request=(transport,format=ORIGINAL_PART_RESTORE_FORMAT)=>{
    const form=new FormData();
    for(const [k,v] of Object.entries({...plan.fields,mode:'restore_protected',clientBuild:'V4.154',protectedRestoreFormat:format,targetView:'left_outer',transport,imageCount:'2',relayBaseUrl:'https://fixture.invalid/v1',relayApiKey:'fixture'}))form.set(k,v);
    plan.files.forEach(f=>form.append('images',f));
    return new Request('https://fixture.invalid/api/design',{method:'POST',body:form});
  };
  const prepared=await route.POST(request('prepare-direct'));
  assert.equal(prepared.status,200);
  const {prompt}=await prepared.json();
  assert.match(prompt,/^LOCKED_RULEBOOK R23\nLOCATE_PROTECTED_PARTS_V4154/);
  assert.match(prompt,/between crossing laces/);
  assert.doesNotMatch(prompt,/LOCAL ORIGINAL-COLOR RESTORE/);
  const relay=await route.POST(request('relay'));
  assert.equal(relay.status,200);
  await relay.text();
  assert.equal(route.outbound.length,1);
  assert.equal(route.outbound[0].prompt,prompt);
  const stale=await route.POST(request('prepare-direct',AUTOMATIC_PROTECTED_RESTORE_FORMAT));
  assert.equal(stale.status,400);
});

const designOptions={count:1,seed:184,numberedRevision:154,materials:[],surfaces:[],uiDefaults:true,automaticDesignMix:false};
test('independent suede and leather motifs replace the shared appearance in actual outgoing requests',async()=>{
  const originals=makeOriginals();
  const sourceHash=await modules.analysisSha256(await originals[0].file.arrayBuffer());
  const makePart=(id,material,note,start)=>({
    id,name:id,surface:'midfoot',kind:'surface',material,designNote:note,designMode:'independent',selected:true,confirmed:true,points:[],
    mask:encodePartMask(Uint8Array.from({length:1200},(_,i)=>i%40>=start&&i%40<start+10&&i>=200&&i<840?1:0),40,30),
  });
  const parts=[
    makePart('suede','suede','保留原底色，只在本区画一朵浅蓝色小花图案',3),
    makePart('leather','leather','保留原底色，本区画一枚橙色蝴蝶图案',16),
  ];
  const run=await workflow({...designOptions,originals,originalPartMap:{version:2,flow:'drawn-regions-v4127',viewId:'left_outer',width:40,height:30,sourceHash,parts},intent:'【构图参考:free】'});
  assert.equal(run.calls.length,1,run.messages.join('\n'));
  const [call]=run.calls;
  assert.equal(call.prepareStatus,200);
  assert.equal(call.relayStatus,200);
  assert.equal(call.prompt,call.outboundPrompt);
  assert.doesNotMatch(call.prompt,/REGION_METHOD_V1|ZERO-GRAPHIC LOCK|肌理密度场/);
  const [suede,leather]=JSON.parse(call.fields.partExecutionPlan).regions;
  assert.equal(suede.appearance,'局部低覆盖小图案');
  assert.match(suede.shape,/浅蓝色小花.*绒毛/);
  assert.equal(leather.appearance,'指定图案');
  assert.match(leather.shape,/橙色蝴蝶/);
  assert.equal(suede.base,'original');
  assert.equal(leather.base,'original');
  assert.match(call.prompt,/REGION_ACTION_V1 part:suede/);
  assert.match(call.prompt,/REGION_ACTION_V1 part:leather/);
});

test('a position-specific graphic leaves the other position on its automatic method',async()=>{
  const selection={version:1,flow:'position-materials-v4138',rows:[{position:'toe',material:'leather'},{position:'sidewall',material:'foam'}]};
  const run=await workflow({...designOptions,originalPartMap:changeDesignScope(undefined,'positions',selection),intent:'【构图参考:free】鞋头保留原底色，画一枚蓝色小花图案'});
  assert.equal(run.calls.length,1,run.messages.join('\n'));
  const [call]=run.calls;
  assert.equal(call.prepareStatus,200);
  assert.equal(call.relayStatus,200);
  assert.equal(call.prompt,call.outboundPrompt);
  const [toe,wall]=JSON.parse(call.fields.positionExecutionPlan).regions;
  assert.equal(toe.namedTreatment,true);
  assert.match(toe.shape,/蓝色小花/);
  assert.equal(wall.namedTreatment,undefined);
  assert.doesNotMatch(wall.shape,/小花/);
});
