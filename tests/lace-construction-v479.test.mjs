import test from 'node:test';
import assert from 'node:assert/strict';
import {buildLaceAttachmentContract,parseLaceAttachmentContract,validateLaceAttachmentContract,laceTreatmentPrompt,countLaceNewHoles} from '../lib/lace-design.ts';
import {buildLaceEntityPlan,validateLaceEntityPlan,laceEntityPlanPrompt} from '../lib/lace-entity-plan.ts';
import {workflow,createRouteFixture} from './helpers/design-workflow-fixture.mjs';
import {buildBodyLaceAttachment} from '../lib/lace-body-route.ts';
import {approvedLacePhotoKey} from '../lib/lace-photo-reference.ts';
const options={count:1,closureSystem:'ordinary',materials:['leather'],surfaces:['forefoot','midfoot','quarter','heel','laces']};
async function send(call,overrides,transport='prepare-direct'){
 const route=createRouteFixture(),body=new FormData();
 for(const[k,v]of Object.entries({...call.fields,...overrides,imageCount:String(call.files.length),transport,relayBaseUrl:'https://fixture.invalid/v1',relayApiKey:'fixture'}))body.append(k,String(v));
 for(const f of call.files)body.append('images',f);
 const response=await route.POST(new Request('https://site.invalid/api/design',{method:'POST',body}));
 return {response,route};
}

test('restored front bridge joins two rear-ended runs and the original closure remains independent',()=>{
 const expected=['lateral-rear','medial-mid-rear','lateral-mid-front','medial-front','lateral-front','medial-mid-front','lateral-mid-rear','medial-rear'];
 const attachment=buildBodyLaceAttachment('new-eyelets','support',{originalSystem:'ordinary',bodyPlan:{primaryRegions:['midfoot'],supportRegions:[],scale:'目标尺度',grouping:'主图形'}});
 assert.deepEqual(attachment.path.orderedAnchorIds,expected);
 const plan=buildLaceEntityPlan('new-eyelets',{originalSystem:'ordinary',attachment});
 assert.equal(plan.entities[0].action,'preserve');
 assert.equal(plan.entities[0].route.mode,'source-unchanged');
 assert.deepEqual(plan.entities[1].route.visits.map(visit=>visit.anchorId),expected);
 assert.ok(plan.entities[1].route.visits.every(visit=>visit.viaLoopId));
 const standalone=buildLaceAttachmentContract('new-eyelets','support',{originalSystem:'ordinary',blackCordFixing:true,metalEyelets:true,approvedPhotoRoute:true,path:{visualShape:'continuous-return-arcs'}});
 assert.deepEqual(standalone.path.orderedAnchorIds,expected.map(id=>id+'-station'));
 // Parsing stored cards must retain the route they actually saved.
 const stored=structuredClone(attachment);stored.path.orderedAnchorIds=stored.anchors.map(anchor=>anchor.id);
 assert.deepEqual(parseLaceAttachmentContract(stored).path.orderedAnchorIds,stored.path.orderedAnchorIds);
});

test('new requests reject a coherent but wrong zipper route and stale clients before spending a call',async()=>{
 const r=await workflow({...options,lace:'new-eyelets'});assert.equal(r.calls.length,1,r.messages.join(';'));
 const call=r.calls[0],attachment=JSON.parse(call.fields.laceAttachment);
 assert.match(call.prompt,/B全部位于A上方/);assert.match(call.prompt,/新孔排与原孔排之间保留清楚、连续的皮面间隔/);
 assert.match(call.prompt,/不要求一张侧图露出整只鞋两侧所有孔/);
 assert.match(call.prompt,/RESTORED_LACE_ROUTE_V4115/);
 const wrong=structuredClone(attachment);wrong.path.orderedAnchorIds=wrong.anchors.map(anchor=>anchor.id);
 const wrongPlan=buildLaceEntityPlan('new-eyelets',{originalSystem:'ordinary',attachment:wrong,role:wrong.role});
 for(const transport of ['prepare-direct','relay']){
  const rejected=await send(call,{laceAttachment:JSON.stringify(wrong),laceEntityPlan:JSON.stringify(wrongPlan),laceMethodGuideKey:approvedLacePhotoKey(wrong)},transport);
  assert.equal(rejected.response.status,400);assert.match((await rejected.response.json()).error,/逐排串孔路线/);assert.equal(rejected.route.outbound.length,0);
  const stale=await send(call,{clientBuild:'V4.114'},transport);
  assert.equal(stale.response.status,400);assert.match((await stale.response.json()).error,/刷新至V4.116/);assert.equal(stale.route.outbound.length,0);
  const saved=await send(call,{clientBuild:'V4.114',masterRequestKind:'saved-retry'},transport);
  assert.equal(saved.response.status,200);
 }
});

test('one added lace has only two ends and a partial routing repair retains approved five-hole placement',async()=>{
 const r=await workflow({...options,lace:'new-eyelets'});assert.equal(r.calls.length,1,r.messages.join(';'));
 const call=r.calls[0],plan=JSON.parse(call.fields.laceEntityPlan);
 assert.match(call.prompt,/ONE_ADDED_LACE_V4116/);
 assert.match(call.prompt,/中间不得凭空穿插出第三个绳头/);
 const trace=call.prompt.match(/端到端追踪=([^。]+)/)?.[1];
 assert.ok(trace?.startsWith('B:end:1 → '));assert.ok(trace?.endsWith(' → B:end:2'));
 assert.equal(plan.entities.filter(entity=>entity.action==='add').length,1);
 const repair=laceTreatmentPrompt('new-eyelets','revision',plan.attachment);
 assert.match(repair,/已有五个可见认可孔就保留五个/);
 assert.match(repair,/只重接同一根完整B/);
 assert.match(repair,/不能另补一段短绳/);
 const extraEnd=structuredClone(plan);extraEnd.entities[1].ends.push({endId:'B:end:3',visibility:'unknown-do-not-invent'});
 const branched=structuredClone(plan);branched.entities[1].route.segments[2].from=branched.entities[1].route.segments[1].from;
 for(const transport of ['prepare-direct','relay'])for(const bad of [extraEnd,branched]){
  const rejected=await send(call,{laceEntityPlan:JSON.stringify(bad)},transport);
  assert.equal(rejected.response.status,400);assert.equal(rejected.route.outbound.length,0);
 }
});
test('new physical graph routes B through black loops, never directly through the drilled anchors',()=>{
 const attachment=buildLaceAttachmentContract('new-eyelets','support',{originalSystem:'ordinary',blackCordFixing:true});
 assert.equal(attachment.fixing.loops.length,attachment.anchors.length);
 const plan=buildLaceEntityPlan('new-eyelets',{originalSystem:'ordinary',attachment,role:'support'});
 assert.ok(plan.entities[1].route.visits.every(v=>v.viaLoopId===attachment.fixing.loops.find(l=>l.anchorId===v.anchorId).loopId));
 assert.ok(Object.values(countLaceNewHoles(attachment)).every(c=>c.maximumNewHoles===4));
 const direct=structuredClone(plan);delete direct.entities[1].route.visits[0].viaLoopId;
 assert.equal(validateLaceEntityPlan(direct).valid,false);
 const broken=structuredClone(attachment);broken.fixing.loops.pop();assert.equal(validateLaceAttachmentContract(broken).valid,false);
 const copy=parseLaceAttachmentContract(attachment);copy.fixing.loops[0].loopId='changed';assert.notEqual(attachment.fixing.loops[0].loopId,'changed');
 const legacy=buildLaceAttachmentContract('new-eyelets','support',{originalSystem:'ordinary'});assert.equal(legacy.fixing,undefined);assert.deepEqual(parseLaceAttachmentContract(legacy),legacy);
});
test('confirmed 2+4 and 3+4 hole zones are independent continuous ropes with exact row membership',()=>{
 for(const[totalPairs,frontPairs]of [[6,2],[7,3]]){
  const plan=buildLaceEntityPlan('front-back',{originalSystem:'ordinary',zones:{totalPairs,frontPairs,evidence:'user-confirmed'},selectedColor:{A:'pink',B:'black'}});
  assert.deepEqual(plan.entities[0].route.originalRows,Array.from({length:frontPairs},(_,i)=>i+1));
  assert.deepEqual(plan.entities[1].route.originalRows,Array.from({length:totalPairs-frontPairs},(_,i)=>i+frontPairs+1));
  assert.match(laceEntityPlanPrompt(plan),/两副鞋带共4根/);
  const overlap=structuredClone(plan);overlap.entities[1].route.originalRows[0]=frontPairs;
  assert.equal(validateLaceEntityPlan(overlap).valid,false);
  assert.match(laceEntityPlanPrompt(plan,'view'),new RegExp(`总${totalPairs}排`));
 }
});
test('actual new hole requests carry the black loop graph identically through both transports',async()=>{
 const r=await workflow({...options,lace:'new-eyelets'});assert.equal(r.calls.length,1,r.messages.join(';'));
 const call=r.calls[0],p=JSON.parse(call.fields.laceEntityPlan);
 assert.ok(p.entities[1].route.visits.every(v=>v.viaLoopId));
 assert.deepEqual(p.attachment.sourceIds,['N005','N073']);
 assert.equal(call.prompt,call.outboundPrompt);assert.match(call.prompt,/粗带不直接穿孔/);
 assert.equal((call.prompt.match(/BLACK_CORD_FIXING_V1：/g)||[]).length,1);
 assert.doesNotMatch(call.prompt,/拉绳 B 穿过少量新增固定孔/);
 assert.match(laceTreatmentPrompt('new-eyelets','view',p.attachment),/新增孔→小黑绳环→外层带B/);
 for(const transport of ['prepare-direct','relay']){
  const legacy=structuredClone(p);delete legacy.attachment.fixing;for(const v of legacy.entities[1].route.visits)delete v.viaLoopId;
  const result=await send(call,{laceEntityPlan:JSON.stringify(legacy),laceAttachment:JSON.stringify(legacy.attachment)},transport);
  assert.equal(result.response.status,400);assert.equal(result.route.outbound.length,0);
 }
});
test('new front/back requires a known count, and an exact selected split is saved in actual requests',async()=>{
 const zones={totalPairs:7,frontPairs:2,evidence:'user-confirmed'};
 const r=await workflow({...options,lace:'front-back',laceZones:zones});assert.equal(r.calls.length,1,r.messages.join(';'));
 assert.deepEqual(JSON.parse(r.calls[0].fields.laceEntityPlan).zones,zones);
 assert.match(r.calls[0].prompt,/A仅用第1–2排/);assert.match(r.calls[0].prompt,/B仅用第3–7排/);
 const missing=await workflow({...options,lace:'front-back',laceZones:null});assert.equal(missing.calls.length,0);assert.match(missing.messages.join(';'),/原孔总排数/);
 const auto=await workflow({...options,count:8,lace:'automatic',laceZones:null});assert.ok(auto.drafts.every(d=>d.laceTreatment!=='front-back'));
});
