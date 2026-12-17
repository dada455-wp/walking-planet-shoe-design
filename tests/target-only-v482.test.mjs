import test from 'node:test';
import assert from 'node:assert/strict';
import {workflow,createRouteFixture,programs,programData} from './helpers/design-workflow-fixture.mjs';

test('N009 N046 N069 keep full source relationships but no foreign shoe bytes in either transport',async()=>{
 for(const sid of ['N009','N046','N069']){
  const source=programData.sourceMapping.find(v=>v.sourceId===sid);
  const r=await workflow({count:1,seed:3,programOnly:true,sourceVariants:[source],referencePrograms:programs.filter(p=>source.programIds.includes(p.id)),referenceBoardRead:()=>{throw Error('Foreign shoe must not be fetched');}});
  assert.equal(r.calls.length,1,r.messages.join(';'));
  const c=r.calls[0],d=r.drafts[0];
  assert.equal(d.referenceInputPolicy,'relationship-only-v482');assert.equal(d.referenceImagePlan.sourceId,sid);
  assert.equal(c.fields.referenceInputPolicy,'relationship-only-v482');
  assert.equal(c.prepareStatus,200);assert.equal(c.relayStatus,200);assert.equal(c.prompt,c.outboundPrompt);
  assert.deepEqual(JSON.parse(c.fields.imageRoles),['ORIGINAL_LEFT_OUTER']);
  assert.match(c.prompt,/单源完整关系/);assert.match(c.prompt,/来源描述中的品牌/);
  assert.match(c.prompt,/禁止添加目标原图不存在的品牌图标/);
  assert.equal(await r.actual.masterReferenceFile(JSON.parse(JSON.stringify(d))),undefined);
 }
});

test('server rejects injected complete reference shoes in prepare and relay before reaching image service',async()=>{
 const r=await workflow({count:1,seed:3});const c=r.calls[0];
 for(const transport of ['prepare-direct','relay']){
  const route=createRouteFixture(),body=new FormData();
  for(const[k,v]of Object.entries({...c.fields,transport,imageCount:'2',imageRoles:JSON.stringify(['ORIGINAL_LEFT_OUTER','DESIGN_REFERENCE']),relayBaseUrl:'https://fixture.invalid/v1',relayApiKey:'fixture'}))body.append(k,String(v));
  body.append('images',c.files[0]);body.append('images',new File(['foreign shoe and logo'],'foreign.jpg',{type:'image/jpeg'}));
  const response=await route.POST(new Request('https://site.invalid/api/design',{method:'POST',body}));
  assert.equal(response.status,400);assert.equal(route.outbound.length,0);
 }
});
