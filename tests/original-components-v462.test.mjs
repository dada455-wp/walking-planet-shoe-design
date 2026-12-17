import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { compileFunction } from 'node:vm';
import ts from 'typescript';
import { compileOriginalComponentPlan, validateOriginalComponentPlan } from '../lib/original-component-plan.ts';
import { replacesOriginalLogo, conflictsWithOriginalLogo } from '../lib/new-master-surface-policy.ts';
import { appendImageEditFidelity } from '../lib/image-edit-fidelity.ts';
import {ImageRequestQueue} from '../lib/image-request-queue.ts';
import * as failure from '../lib/generation-failure.ts';
import { workflow, createRouteFixture } from './helpers/design-workflow-fixture.mjs';
import { executeViewRequest } from './helpers/view-request-fixture.mjs';

const surfaces=['toe','forefoot','midfoot','quarter','heel','logo'];
const base={scope:{surfaces,keepLogo:false},layers:[
  {id:'graphic',medium:'surface',formKey:'pixel-figure-grammar',resourceIds:['region:midfoot','region:quarter']},
  {id:'logo-action',medium:'surface',resourceIds:['logo-action']},
  {id:'lace',medium:'physical-lace',resourceIds:['closure']},
]};

test('body artwork and original Logo finish have disjoint targets without losing body scope',()=>{
  const before=structuredClone(base), result=compileOriginalComponentPlan(base);
  assert.deepEqual(base,before);
  assert.deepEqual(result.originalComponentPlan.bindings,[
    {layerId:'graphic',target:'panel-surface',resourceIds:['region:midfoot','region:quarter']},
    {layerId:'logo-action',target:'logo-finish',resourceIds:['logo-action']},
  ]);
  assert.equal(result.originalComponentPlan.evidence,'original-image-required');
  assert.equal(compileOriginalComponentPlan(result),result,'Saved plans are not recompiled');
  assert.deepEqual(result.layers,base.layers,'Creative grammar, laces and palette are not replaced');
});

test('a motif cannot bind to Logo or protected anchors even when Logo is selected',()=>{
  for(const resourceIds of [['logo-action'],['region:midfoot','logo-action'],['original-anchor'],['region:collar'],['closure']]){
    assert.throws(()=>compileOriginalComponentPlan({...base,layers:[{...base.layers[0],resourceIds}]}),/混用/);
  }
  const plan=compileOriginalComponentPlan(base).originalComponentPlan;
  assert.ok(validateOriginalComponentPlan(plan,['midfoot'],false).length);
  assert.ok(validateOriginalComponentPlan({...plan,evidence:'detected'},surfaces,true).length);
  assert.ok(validateOriginalComponentPlan({...plan,bindings:[...plan.bindings,plan.bindings[0]]},surfaces,true).length);
});

test('Logo appearance permission never authorizes deletion; color and surrounding art remain allowed',()=>{
  for(const intent of ['把Logo换成像素蝴蝶','用图案替换原Logo','删除原标','抹掉Logo，保留鞋型']){
    assert.equal(replacesOriginalLogo(intent),true,intent);
    assert.equal(conflictsWithOriginalLogo(intent,true),true,intent);
  }
  for(const intent of ['Logo改成蓝色','Logo渐变','不覆盖Logo，周围画蝴蝶','覆盖Logo周边的原底色','Logo周围延伸相似形态','保留Logo形状','不要删除原标'])
    assert.equal(replacesOriginalLogo(intent),false,intent);
});

for(const intent of ['粉色成片肌理，Logo改色','像素蝴蝶，配合同题周边绘制','平涂蝴蝶图形，配合同题周边绘制'])
test(`new complete draft separates original components in both actual requests: ${intent}`,async()=>{
  const r=await workflow({count:3,intent,materials:['leather','synthetic','foam'],surfaces:[...surfaces,'sidewall'],uiDefaults:true});
  assert.equal(r.calls.length,3,r.messages.join(';'));
  for(const [i,c] of r.calls.entries()){
    assert.equal(c.prepareStatus,200);assert.equal(c.relayStatus,200);assert.equal(c.prompt,c.outboundPrompt);
    assert.ok(Number(c.fields.clientBuild.replace('V4.',''))>=62);
    const p=JSON.parse(c.fields.originalComponentPlan);
    assert.deepEqual(p,r.drafts[i].designHypothesis.originalComponentPlan);
    assert.ok(p.bindings.every(binding=>binding.target!=='panel-surface'||binding.resourceIds.every(id=>id.startsWith('region:')&&id!=='region:logo')));
    assert.equal(c.prompt.split('ORIGINAL_COMPONENTS_V1').length-1,1);
    assert.match(c.prompt,/扣除LOGO清单中每项原标本体及识别边界、鞋眼圈／孔口、车线/);
    assert.match(c.prompt,/鞋舌、领口内里、拉环与原鞋眼不追随主题色/);
    assert.match(c.prompt,/不能擦除、覆盖、像素化重画、替换为图案/);
    assert.match(c.prompt,/原鞋眼圈含非金属圈的颜色、形状、数量、孔口及车线保持/);
    if(intent.startsWith('平涂')) assert.ok(!r.drafts[i].designHypothesis.layers.some(l=>l.formKey==='pixel-figure-grammar'));
  }
});

function request(call,transport,patch={}){
  const body=new FormData();
  for(const [key,value] of Object.entries({...call.fields,transport,imageCount:String(call.files.length),relayBaseUrl:'https://fixture.invalid/v1',relayApiKey:'fixture',relayModel:'fixture-model',...patch})) body.append(key,String(value));
  call.files.forEach(file=>body.append('images',file));
  return new Request('https://site.invalid/api/design',{method:'POST',body});
}

test('invalid new plans stop before service calls while old saved contracts still work',async()=>{
  const r=await workflow({count:1,materials:['leather'],surfaces:['midfoot'],uiDefaults:true});
  const call=r.calls[0];
  for(const transport of ['prepare-direct','relay']){
    for(const originalComponentPlan of ['null','{}',JSON.stringify({version:1,evidence:'original-image-required',bindings:[{layerId:'art',target:'panel-surface',resourceIds:['logo-action']}]})]){
      const route=createRouteFixture();
      const response=await route.POST(request(call,transport,{originalComponentPlan}));
      assert.equal(response.status,400);assert.equal(route.outbound.length,0);
    }
    const legacy=createRouteFixture();
    const response=await legacy.POST(request(call,transport,{clientBuild:'V4.61',originalComponentPlan:'null'}));
    assert.equal(response.status,200);await response.text();
  }
});

test('byte-duplicate retry reuses the saved object division rather than drawing a new plan',async()=>{
  const r=await workflow({count:1,intent:'像素蝴蝶',materials:['leather'],surfaces,uiDefaults:true,generatedImages:['same','new'],initialImageSignatures:['same']});
  assert.equal(r.calls.length,2);
  assert.equal(r.calls[0].fields.originalComponentPlan,r.calls[1].fields.originalComponentPlan);
  assert.equal(r.calls[1].prepareStatus,200);
});

test('views use the target original Logo and ignore obsolete creative component plans',async()=>{
  for(const target of ['left_inner','pair_heels','pair_45','pair_top']){
    const r=await executeViewRequest({target,inner:'mirror_outer',fields:{clientBuild:'V4.62',designSurfaceSelection:JSON.stringify(surfaces),logoTreatment:'recolor',originalComponentPlan:'not a plan'}});
    assert.match(r.prompt,/母版删标／换图案不算设计变化/);
    assert.ok(!r.prompt.includes('ORIGINAL_COMPONENTS_V1'));
    assert.match(r.prompt,/same authorized|同一获准表面/);
  }
});

test('direct browser and forwarded requests use the same model-specific fidelity without extra calls',async()=>{
  const r=await workflow({count:1,materials:['leather'],surfaces:['midfoot'],uiDefaults:true});
  const planned=r.calls[0];
  const page=readFileSync(new URL('../app/page.tsx',import.meta.url),'utf8');
  const source=page.slice(page.indexOf('async function callDesignApi('),page.indexOf('async function readSilhouette('));
  const js=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText;
  for(const model of ['gpt-image-1','gpt-image-1.5','gpt-image-1-mini','gpt-image-2','gpt-image-2-2026-04-21','V1']){
    const route=createRouteFixture();let direct;
    const context={...failure,appendImageEditFidelity,FormData,File,AbortController,DOMException,crypto,Date,imageRequestQueue:new ImageRequestQueue(2),imageQueueEpoch:0,
      window:{setTimeout:()=>1,clearTimeout(){},setInterval:()=>2,clearInterval(){}},
      localStorage:{getItem:()=>JSON.stringify({baseUrl:'https://fixture.invalid/v1',apiKey:'fixture',model})},
      waitForRelayPressure:async()=>{},noteRelayPressure(){},reportDesignProgress(){},recoverySafeImage:async image=>image,
      CLIENT_DESIGN_TIMEOUT_MS:960000,QUICK_RELAY_RETRY_MAX_MS:45000,
      fetch:async(url,init)=>{
        if(url==='/api/design') return route.POST(new Request('https://site.invalid/api/design',init));
        assert.equal(url,'https://fixture.invalid/v1/images/edits');assert.equal(direct,undefined);
        direct=init.body;return Response.json({data:[{b64_json:'fixture'}]});
      }};
    const call=compileFunction(js+'\nreturn callDesignApi;',Object.keys(context))(...Object.values(context));
    await call(planned.fields,planned.files);
    const forwarded=await route.POST(request(planned,'relay',{relayModel:model}));await forwarded.text();
    assert.equal(route.outbound.length,1);
    const expected=['gpt-image-1','gpt-image-1.5'].includes(model)?'high':null;
    assert.equal(direct.get('input_fidelity'),expected);
    assert.equal(route.outbound[0].body.get('input_fidelity'),expected);
    assert.equal(direct.get('prompt'),route.outbound[0].body.get('prompt'));
  }
});
