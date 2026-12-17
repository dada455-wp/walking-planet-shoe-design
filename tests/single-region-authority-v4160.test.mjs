import test from 'node:test';
import assert from 'node:assert/strict';
import {encodePartMask} from '../lib/part-mask.ts';
import {changeDesignScope} from '../lib/position-design.ts';
import {createRouteFixture,makeOriginals,modules,workflow} from './helpers/design-workflow-fixture.mjs';

const frame={id:'frame',position:'upper',component:'overlay-frame',material:'film'};
const mesh={id:'mesh',position:'upper',component:'exposed-textile',material:'mesh',
  note:'保留原底色，局部加一枚蓝色小星形'};
const position=(rows,version=2)=>changeDesignScope(undefined,'positions',{version,flow:'position-materials-v4138',rows});

function run(options={}) {
  return workflow({
    generationKind:'batch',count:1,seed:184,numberedRevision:160,materials:[],surfaces:[],
    uiDefaults:true,automaticDesignMix:false,uiLaceTreatment:'original',intent:'【构图参考:free】',
    originalPartMap:position([frame]),...options,
  });
}

function callFor(result) {
  assert.equal(result.calls.length,1,result.messages.join('\n'));
  const [call]=result.calls;
  assert.equal(call.prepareStatus,200,JSON.stringify(call.prepared));
  assert.equal(call.relayStatus,200);
  assert.equal(call.prompt,call.outboundPrompt);
  return call;
}

function assertRegionalPrompt(call) {
  assert.match(call.prompt,/^LOCKED_RULEBOOK R29\n/u);
  assert.match(call.prompt,/ORIGINAL_COMPONENTS_V1：鞋身逐区任务是范围与落色的唯一依据/u);
  assert.doesNotMatch(call.prompt,/^AREAS:|本稿必参与位置=|^范围执行：/mu);
  assert.match(call.prompt,/COMPONENT_ACTIONS_R4/u);
  assert.match(call.prompt,/裁片边界、接缝、网窗轮廓和底墙线沿INPUT 1/u);
}

test('explicit full base and graphic bind separately, regardless of common wording or color order',async()=>{
  for(const note of [
    '整片改为橙色，画一个黑色方块','整片改成橙色，画一个黑色方块','整片改色为橙色，画一个黑色方块',
    '整片橙色，画一个黑色方块','整片涂成橙色，画一个黑色方块','画一个黑色方块，底色改成橙色',
  ]){
    const call=callFor(await run({originalPartMap:position([{...frame,note},mesh])}));
    assertRegionalPrompt(call);
    const [shell,textile]=JSON.parse(call.fields.positionExecutionPlan).regions;
    assert.equal(shell.base,'planned-color',note);
    assert.equal(shell.baseColor,'橙色',note);
    assert.deepEqual(shell.colors,['橙色','黑色']);
    assert.match(shell.shape,/黑色方块/u);
    assert.match(shell.coverage,/底色填满本区真实相容面/u);
    assert.equal(textile.base,'original');
    assert.deepEqual(textile.colors,['蓝色']);
    assert.match(textile.coverage,/小面积低覆盖/u);
    assert.equal(call.prompt.split('REGION_ACTION_V1 position:frame：').length,2);
    assert.equal(call.prompt.split('REGION_ACTION_V1 position:mesh：').length,2);
  }
});

test('no added region authority for only one overlay; V4.159 retry uses its saved broader prompt',async()=>{
  const options={originalPartMap:position([{...frame,note:'整片改成橙色，画一个黑色方块'}])};
  const legacy=callFor(await run({...options,numberedRevision:159}));
  const current=callFor(await run(options));
  assert.match(legacy.prompt,/^LOCKED_RULEBOOK R28\n/u);
  assert.match(legacy.prompt,/^AREAS: Change only \[前掌实体面、外侧中腰、外侧后腰\]/mu);
  assertRegionalPrompt(current);
  assert.ok(current.prompt.length<legacy.prompt.length);
  assert.deepEqual(JSON.parse(current.fields.positionExecutionPlan).regions.map(region=>region.partId),['frame']);
  const route=createRouteFixture();
  for(const transport of ['prepare-direct','relay']){
    const form=new FormData();
    const fields={...legacy.fields,transport,masterRequestKind:'saved-retry',imageCount:legacy.files.length,
      relayBaseUrl:'https://fixture.invalid/v1',relayApiKey:'fixture'};
    for(const [key,value] of Object.entries(fields))form.set(key,String(value));
    if(transport==='relay')for(const file of legacy.files)form.append('images',file);
    const response=await route.POST(new Request('https://site.invalid/api/design',{method:'POST',body:form}));
    assert.equal(response.status,200);
    assert.equal(transport==='relay'?route.outbound.at(-1).prompt:(await response.json()).prompt,legacy.prompt);
  }
});

test('base handling stays attached to both real pixel selections and position-only selection',async()=>{
  const originals=makeOriginals();
  const sourceHash=await modules.detailEvidenceHash(originals[0].file);
  const mask=(left,right,top,bottom)=>encodePartMask(Uint8Array.from({length:1200},
    (_,i)=>i%40>=left&&i%40<right&&Math.floor(i/40)>=top&&Math.floor(i/40)<bottom?1:0),40,30);
  const partMap={version:2,viewId:'left_outer',sourceHash,width:40,height:30,flow:'drawn-regions-v4127',parts:[
    {id:'1',name:'麂皮鞋身',kind:'surface',surface:'midfoot',material:'suede',selected:true,confirmed:true,points:[],
      mask:mask(5,28,5,16),designNote:'保留原底色，局部画一朵紫色小花'},
    {id:'2',name:'泡棉',kind:'surface',surface:'sidewall',material:'foam',selected:true,confirmed:true,points:[],
      mask:mask(4,33,18,26),designNote:'整片改成蓝色，画一枚白色圆点'},
  ]};
  const call=callFor(await run({originals,originalPartMap:partMap}));
  assertRegionalPrompt(call);
  const [suede,foam]=JSON.parse(call.fields.partExecutionPlan).regions;
  assert.equal(suede.base,'original');
  assert.match(suede.shape,/紫色小花/u);
  assert.equal(foam.baseColor,'蓝色');
  assert.match(foam.shape,/白色圆点/u);
  assert.equal(call.outbound.has('mask'),true);
  const broad=callFor(await run({originalPartMap:position([{position:'upper',material:'leather'}],1),
    intent:'主要鞋面整片换成橙色，再画一个黑色方块'}));
  assertRegionalPrompt(broad);
  assert.equal(JSON.parse(broad.fields.positionExecutionPlan).regions[0].baseColor,'橙色');
});

test('incompatible full base instructions are stopped without an image request',async()=>{
  for(const row of [
    {...mesh,label:'中央网窗',note:'整片改成橙色，局部加蓝色星形'},
    {...frame,label:'前掌骨架',note:'本区保留原底色，整片改成橙色，画个黑色方块'},
  ]){
    const rejected=await run({originalPartMap:position([row])});
    assert.equal(rejected.calls.length,0);
    assert.match(rejected.messages.join('\n'),/低覆盖|原底色.*冲突/u);
  }
});

test('lace-only text shows a scope conflict before planning, and works on its own',async()=>{
  for(const automaticDesignMix of [true,false]){
    const laceOptions={automaticDesignMix,closureSystem:'ordinary',intent:'【构图参考:N087】仅鞋带改成蓝色'};
    const conflict=await run(laceOptions);
    assert.equal(conflict.calls.length,0);
    assert.match(conflict.messages.join('\n'),/只改鞋带，但本次仍选了鞋身或 Logo/u);
    assert.doesNotMatch(conflict.messages.join('\n'),/配色已准备/u);
    const call=callFor(await run({...laceOptions,originalPartMap:position([])}));
    assert.equal(call.fields.laceTreatment,'recolor');
    assert.equal(call.fields.positionDesignSelection,undefined);
    assert.equal(call.fields.visualReferencePlan,undefined);
  }
});
