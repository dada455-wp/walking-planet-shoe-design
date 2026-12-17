import test from 'node:test';
import assert from 'node:assert/strict';
import {workflow,createRouteFixture} from './helpers/design-workflow-fixture.mjs';
import {buildBodyLaceAttachment} from '../lib/lace-body-route.ts';
import {buildLaceAttachmentContract,parseLaceAttachmentContract,laceTreatmentPrompt,validateLaceAttachmentContract,countLaceNewHoles} from '../lib/lace-design.ts';
import {buildLaceEntityPlan} from '../lib/lace-entity-plan.ts';

test('known original lacing rows propose bounded stations with the same continuous arc method',()=>{
 for(const [regions,rows,count] of [[['midfoot'],4,2],[['forefoot','quarter'],5,3],[['toe','forefoot','midfoot','quarter'],7,4]]){
  const p=buildBodyLaceAttachment('new-eyelets','support',{originalHoleRows:rows,bodyPlan:{primaryRegions:regions,supportRegions:[],scale:'目标尺度',grouping:'目标分组'},originalSystem:'ordinary'});
  assert.equal(p.anchors.length,count*2);assert.equal(p.path.visualShape,'continuous-return-arcs');
  assert.ok(p.anchors.every(a=>a.kind==='reinforced-metal-eyelet' && a.evidence==='target-check-required'));
  assert.equal(validateLaceAttachmentContract(p).valid,true);
  assert.ok(Object.values(countLaceNewHoles(p)).every(side=>side.maximumNewHoles===count));
  const plan=buildLaceEntityPlan('new-eyelets',{originalSystem:'ordinary',attachment:p});
  assert.equal(plan.entities[0].action,'preserve');assert.ok(plan.entities[1].route.visits.every(v=>v.viaLoopId));
  assert.match(laceTreatmentPrompt('new-eyelets','view',p),/连续大弧线、前端跨接与回弯/);
 }
 const old=buildLaceAttachmentContract('new-eyelets','support',{blackCordFixing:true});
 assert.deepEqual(parseLaceAttachmentContract(old),old);assert.equal(old.path.visualShape,undefined);
});

test('actual non-brand-specific new-hole workflow sends one approved method through both transports and rejects fallback routes',async()=>{
 const r=await workflow({count:1,closureSystem:'ordinary',materials:['leather'],surfaces:['forefoot','midfoot','quarter'],lace:'new-eyelets'});
 assert.equal(r.calls.length,1,r.messages.join(';'));
 const c=r.calls[0];assert.equal(c.prepareStatus,200);assert.equal(c.relayStatus,200);assert.equal(c.prompt,c.outboundPrompt);
 assert.equal((c.prompt.match(/APPROVED_OUTER_ROUTE_V1：/g)||[]).length,1);
 assert.match(c.prompt,/不限Dunk/);assert.match(c.prompt,/前端完整跨接与回弯/);assert.match(c.prompt,/不能简化成常规短X/);
 assert.match(c.prompt,/绝不在网布、针织/);
 const p=JSON.parse(c.fields.laceEntityPlan);p.attachment.path.visualShape='crossed-fan';
 for(const transport of ['prepare-direct','relay']){
  const route=createRouteFixture(),body=new FormData();
  for(const[k,v]of Object.entries({...c.fields,laceEntityPlan:JSON.stringify(p),laceAttachment:JSON.stringify(p.attachment),imageCount:String(c.files.length),transport,relayBaseUrl:'https://fixture.invalid/v1',relayApiKey:'fixture'}))body.append(k,String(v));
  for(const f of c.files)body.append('images',f);
  const response=await route.POST(new Request('https://site.invalid/api/design',{method:'POST',body}));
  assert.equal(response.status,400);assert.equal(route.outbound.length,0);
 }
});

test('both original-hole double-lace methods remain independent from drilling and black-loop hardware',async()=>{
 for(const lace of ['double-existing','front-back']){
  const r=await workflow({count:1,closureSystem:'ordinary',materials:['leather'],surfaces:['forefoot','midfoot','quarter'],lace,laceZones:{totalPairs:7,frontPairs:3,evidence:'user-confirmed'}});
  assert.equal(r.calls.length,1,r.messages.join(';'));
  const c=r.calls[0],p=JSON.parse(c.fields.laceEntityPlan);
  assert.equal(p.entities.length,2);assert.equal(p.attachment,undefined);
  assert.doesNotMatch(c.prompt,/APPROVED_OUTER_ROUTE_V1/);assert.equal(c.prompt,c.outboundPrompt);
  assert.ok(p.entities.every(e=>e.physicalEndCount===2 && e.color.mode==='whole-single-color'));
 }
});
