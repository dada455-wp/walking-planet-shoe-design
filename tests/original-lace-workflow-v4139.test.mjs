import test from'node:test';
import assert from'node:assert/strict';
import{workflow,createRouteFixture}from'./helpers/design-workflow-fixture.mjs';
import{laceHoleBudgetSummary}from'../lib/lace-design.ts';
import{changeDesignScope}from'../lib/position-design.ts';
import{protectedPartsPrompt}from'../lib/protected-surface-policy.ts';
import{ORIGINAL_LACE_SOURCES}from'../lib/original-lace-data.ts';
const options={count:1,numberedRevision:139,materials:['leather'],closureSystem:'ordinary',structureProfile:{evidence:'user-confirmed',familyIds:['ordinary_with_outer_panel_stations']},requestedLaceTreatment:'new-eyelets',automaticDesignMix:false};
for(const [name,surfaces]of [['body-and-lace',['midfoot']],['lace-only',[]]])test('real V4.139 page and both transports use the original connection method: '+name,async()=>{
 const scope=name==='body-and-lace'?{originalPartMap:changeDesignScope(undefined,'positions',{version:1,flow:'position-materials-v4138',rows:[{position:'upper',material:'leather'}]})}:{};
 const r=await workflow({...options,surfaces,...scope});assert.equal(r.calls.length,1,r.messages.join(';'));const c=r.calls[0];assert.equal(c.prepareStatus,200,r.messages.join(';'));assert.equal(c.relayStatus,200,r.messages.join(';'));assert.equal(c.prompt,c.outboundPrompt);
 const attachment=JSON.parse(c.fields.laceAttachment),entity=JSON.parse(c.fields.laceEntityPlan),roles=JSON.parse(c.fields.imageRoles);assert.equal(c.fields.clientBuild,'V4.139');assert.match(c.fields.targetOriginalHash,/^[a-f0-9]{64}$/);assert.equal(attachment.originalMethod.targetOriginalHash,c.fields.targetOriginalHash);assert.equal(attachment.originalMethod.version,'original-d-v4139');assert.equal(c.fields.laceMethodGuideVersion,'original-d-v4139');assert.match(c.fields.laceMethodGuideKey,/N073/);assert.ok(roles.includes('LACE_METHOD_GUIDE'));assert.equal(laceHoleBudgetSummary(attachment).status,'conditional');assert.equal(entity.entities.find(e=>e.laceId==='A').action,'preserve');assert.equal(entity.entities.filter(e=>e.action==='add').length,1);
 assert.equal(c.prompt.split('ORIGINAL_D_LACE_METHOD_V4139').length,2);assert.doesNotMatch(c.prompt,/RESTORED_LACE_ROUTE_V4115|APPROVED_OUTER_ROUTE_V1|两路交替跨舌|新增金属孔只承接|必须.{0,8}金属孔眼/);assert.match(c.prompt,/实际孔数unknown/);assert.equal(c.networkRequests.length,1);
 assert.match(c.prompt,/另有的细黑绳固定环，粗带不直接穿新增孔/);assert.match(c.prompt,/固定细绳不是第三根跨脚背鞋带/);assert.equal(attachment.originalMethod.sourceId,'N073');assert.equal(attachment.originalMethod.sha256,ORIGINAL_LACE_SOURCES.N073.sha256);assert.match(c.prompt,new RegExp('source=N073/'+ORIGINAL_LACE_SOURCES.N073.sha256));
 assert.equal(c.prompt.split('COMPONENT_ACTIONS_R4').length,2);assert.ok(c.prompt.endsWith(protectedPartsPrompt('master',true,true)));
 if(name==='lace-only'){assert.ok(!roles.includes('DESIGN_REFERENCE'));assert.deepEqual(JSON.parse(c.fields.designSurfaceSelection).filter(id=>id!=='laces'),[]);assert.ok(JSON.parse(c.fields.designSurfaceSelection).includes('laces'));}
 for(const transport of ['prepare-direct','relay']){
  const route=createRouteFixture(),body=new FormData();for(const[k,v]of Object.entries({...c.fields,targetOriginalHash:'0'.repeat(64),transport,imageCount:String(c.files.length),relayBaseUrl:'https://fixture.invalid/v1',relayApiKey:'fixture'}))body.append(k,String(v));for(const f of c.files)body.append('images',f);
  const response=await route.POST(new Request('https://fixture.invalid/api/design',{method:'POST',body}));assert.equal(response.status,400);assert.equal(route.outbound.length,0);
 }
});
