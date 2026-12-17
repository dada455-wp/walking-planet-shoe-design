import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { workflow, createRouteFixture } from './helpers/design-workflow-fixture.mjs';
import { APPROVED_LACE_PHOTO_SHA256, APPROVED_LACE_PHOTO_VERSION, approvedLacePhotoKey, readApprovedLacePhoto } from '../lib/lace-photo-reference.ts';
import { laceMethodGuideKey, LACE_METHOD_GUIDE_VERSION } from '../lib/lace-method-guide.ts';
import { buildBodyLaceAttachment } from '../lib/lace-body-route.ts';
import { buildLaceEntityPlan } from '../lib/lace-entity-plan.ts';
import { dLaceSourceIds } from '../lib/d-lace-evidence.ts';

test('approved reference reads the exact reviewed user photo and rejects replacement pixels',async()=>{
  const bytes = readFileSync(new URL('../public/lace-references/approved-lace-v4114.png',import.meta.url));
  const photo = await readApprovedLacePhoto(async()=>new Response(bytes));
  assert.equal(photo.type,'image/png');
  assert.equal(photo.size,bytes.length);
  await assert.rejects(readApprovedLacePhoto(async()=>new Response('a substitute diagram')),/照片校验失败/);
});

test('paint area does not choose new-hole count and a stale schematic cannot serve as the new photo reference',async()=>{
  for (const primaryRegions of [['midfoot'],['toe','forefoot','midfoot','quarter']]) {
    const contract = buildBodyLaceAttachment('new-eyelets','support',{bodyPlan:{primaryRegions,supportRegions:[],scale:'目标尺度',grouping:'主图形'},originalSystem:'ordinary'});
    assert.equal(contract.anchors.length,8);
    assert.ok(approvedLacePhotoKey(contract).includes(APPROVED_LACE_PHOTO_SHA256));
  }
  const result = await workflow({count:1,closureSystem:'ordinary',materials:['leather'],surfaces:['forefoot','midfoot','quarter'],lace:'new-eyelets'});
  assert.equal(result.calls.length,1,result.messages.join(';'));
  const call=result.calls[0],contract=JSON.parse(call.fields.laceAttachment);
  assert.equal(call.fields.laceMethodGuideVersion,APPROVED_LACE_PHOTO_VERSION);
  assert.match(call.prompt,/用户明确认可照片的走线及固定点放大裁切/);
  assert.doesNotMatch(call.prompt,/蓝带B代表|示意色与站距/);
  for (const transport of ['prepare-direct','relay']) {
    const fixture=createRouteFixture(),body=new FormData();
    for(const [key,value] of Object.entries({...call.fields,transport,imageCount:String(call.files.length),laceMethodGuideVersion:LACE_METHOD_GUIDE_VERSION,laceMethodGuideKey:laceMethodGuideKey(contract),relayBaseUrl:'https://fixture.invalid/v1',relayApiKey:'fixture'})) body.append(key,String(value));
    for(const file of call.files) body.append('images',file);
    const response=await fixture.POST(new Request('https://site.invalid/api/design',{method:'POST',body}));
    assert.equal(response.status,400);assert.equal(fixture.outbound.length,0);
  }
  for (const action of ['external-loops','external-hangers','forefoot-wrap']) {
    const attachment=buildBodyLaceAttachment(action,'support',{originalSystem:'ordinary',sourceIds:dLaceSourceIds(action),bodyPlan:{primaryRegions:['midfoot'],supportRegions:[],scale:'目标尺度',grouping:'主图形'}});
    const entityPlan=buildLaceEntityPlan(action,{originalSystem:'ordinary',attachment,role:'support'});
    const roles=JSON.parse(call.fields.imageRoles),files=call.files.filter((_,index)=>roles[index]!=='LACE_METHOD_GUIDE');
    for (const transport of ['prepare-direct','relay']) {
      const fixture=createRouteFixture(),body=new FormData();
      for (const [key,value] of Object.entries({...call.fields,transport,imageCount:String(files.length),imageRoles:JSON.stringify(roles.filter(role=>role!=='LACE_METHOD_GUIDE')),laceTreatment:action,laceAttachment:JSON.stringify(attachment||null),laceEntityPlan:JSON.stringify(entityPlan),relayBaseUrl:'https://fixture.invalid/v1',relayApiKey:'fixture'})) body.append(key,String(value));
      for(const file of files)body.append('images',file);
      const response=await fixture.POST(new Request('https://site.invalid/api/design',{method:'POST',body}));
      assert.equal(response.status,400);assert.match((await response.json()).error,/当前新稿采用已确认/);assert.equal(fixture.outbound.length,0);
    }
  }
});
