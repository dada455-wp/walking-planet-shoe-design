import test from 'node:test';
import assert from 'node:assert/strict';
import { workflow, createRouteFixture } from './helpers/design-workflow-fixture.mjs';
import { buildBodyLaceAttachment } from '../lib/lace-body-route.ts';
import { laceMethodGuideKey, laceMethodGuideSvg, LACE_METHOD_GUIDE_ROLE } from '../lib/lace-method-guide.ts';
import { approvedLacePhotoKey } from '../lib/lace-photo-reference.ts';
import { dLaceAutomaticActionAllowed } from '../lib/d-lace-evidence.ts';

const options = { count:1, closureSystem:'ordinary', materials:['leather'], surfaces:['forefoot','midfoot','quarter'], lace:'new-eyelets' };
async function send(call, fields, files, transport) {
  const fixture = createRouteFixture(), body = new FormData();
  for (const [key,value] of Object.entries({...call.fields,...fields,imageCount:String(files.length),transport,relayBaseUrl:'https://fixture.invalid/v1',relayApiKey:'fixture'})) body.append(key,String(value));
  for (const file of files) body.append('images',file);
  const response = await fixture.POST(new Request('https://site.invalid/api/design',{method:'POST',body}));
  return {response,fixture};
}

test('actual drilled-lace requests send the approved photo and one execution owner through both transports',async()=>{
  const result = await workflow(options);
  assert.equal(result.calls.length,1,result.messages.join(';'));
  const call = result.calls[0], attachment = JSON.parse(call.fields.laceAttachment);
  const roles = JSON.parse(call.fields.imageRoles);
  assert.equal(call.prepareStatus,200); assert.equal(call.relayStatus,200);
  assert.equal(call.prompt,call.outboundPrompt);
  assert.equal(roles.filter(role=>role===LACE_METHOD_GUIDE_ROLE).length,1);
  assert.ok(!roles.includes('DESIGN_REFERENCE'));
  assert.equal(call.fields.laceMethodGuideKey,approvedLacePhotoKey(attachment));
  assert.equal(call.prompt.split('LACE_METHOD_EXECUTION_V1').length,2);
  assert.match(call.prompt,/rear仅指最后一排原系带孔邻近/);
  assert.match(call.prompt,/不能把B穿进原A的孔排/);
  assert.match(call.prompt,/整套新增孔、环与B一起取消/);
  const closure = result.drafts[0].designHypothesis.layers.find(layer=>layer.id==='closure');
  assert.match(closure.instruction,/仅执行本稿LACING ACTION及LACE_ENTITY_PLAN_V1/);
  assert.equal(call.outbound.getAll('image[]').length,call.files.length);

  const guideIndex = roles.indexOf(LACE_METHOD_GUIDE_ROLE);
  const withoutGuide = call.files.filter((_,index)=>index!==guideIndex);
  for (const transport of ['prepare-direct','relay']) {
    const missing = await send(call,{imageRoles:JSON.stringify(roles.filter(role=>role!==LACE_METHOD_GUIDE_ROLE))},withoutGuide,transport);
    assert.equal(missing.response.status,400); assert.equal(missing.fixture.outbound.length,0);
    const stale = await send(call,{laceMethodGuideKey:'stale'},call.files,transport);
    assert.equal(stale.response.status,400); assert.equal(stale.fixture.outbound.length,0);
    const old = await send(call,{clientBuild:'V4.112',masterRequestKind:'saved-retry',imageRoles:JSON.stringify(roles.filter(role=>role!==LACE_METHOD_GUIDE_ROLE)),laceMethodGuideKey:'',laceMethodGuideVersion:''},withoutGuide,transport);
    assert.equal(old.response.status,200);
  }
});

test('guide fits the saved station count without inserting a reference shoe or a universal hole template',()=>{
  for (const [regions,rows,count] of [[['midfoot'],4,2],[['forefoot','quarter'],5,3],[['toe','forefoot','midfoot','quarter'],7,4]]) {
    const attachment = buildBodyLaceAttachment('new-eyelets','support',{originalHoleRows:rows,bodyPlan:{primaryRegions:regions,supportRegions:[],scale:'目标尺度',grouping:'目标分组'},originalSystem:'ordinary'});
    const svg = laceMethodGuideSvg(attachment);
    assert.equal((svg.match(/r="15"/g)||[]).length,count*2);
    assert.match(svg,/ONE continuous outer cord/);
    assert.doesNotMatch(svg,/<image|Nike|Salomon|Dunk/i);
  }
});

test('automatic additions use confirmed methods while explicit historical accessory actions stay distinct',()=>{
  const profile = {evidence:'user-confirmed',familyIds:['ordinary_with_outer_panel_stations']};
  for (const action of ['external-loops','external-hangers','forefoot-wrap']) assert.equal(dLaceAutomaticActionAllowed(action,profile,['leather']),false);
  assert.equal(dLaceAutomaticActionAllowed('new-eyelets',profile,['leather']),true);
  assert.equal(dLaceAutomaticActionAllowed('front-back',profile,['leather']),true);
});
