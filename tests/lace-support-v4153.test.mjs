import test from 'node:test';
import assert from 'node:assert/strict';
import {fixedLaceMaterialContext,laceMaterialActionIssue,dLaceAutomaticActionAllowed,laceRevisionSupportIssue,resolveRevisionLaceSupportMaterial,laceSettingsHelp} from '../lib/d-lace-evidence.ts';
import {parseStructureProfile} from '../lib/structure-space-plan.ts';
import {buildOriginalLaceAttachment,originalLaceMethodRequestIssues} from '../lib/original-lace-method.ts';
import {parseLaceAttachmentContract,laceHoleBudgetSummary} from '../lib/lace-design.ts';
import {compileLockedLacingRules} from '../lib/sneaker-lacing-rules.ts';
import {newMasterSourceFields} from '../lib/visual-reference-policy.ts';
import {encodePartMask} from '../lib/part-mask.ts';
import {createRouteFixture,makeOriginals,modules,workflow} from './helpers/design-workflow-fixture.mjs';

const profile=material=>({familyIds:['ordinary_with_outer_panel_stations'],evidence:'user-confirmed',laceSupport:{material,evidence:material==='unknown'?'unknown':'user-confirmed'}});
const context=(material,system='ordinary')=>fixedLaceMaterialContext(profile(material),system);
const hash='a'.repeat(64);

test('153 fixed support is independent from painted body material, including mixed textile regions',()=>{
  for(const textile of ['mesh','woven','knit']){
    assert.equal(laceMaterialActionIssue('new-eyelets',['leather',textile],context('leather')),undefined);
    assert.equal(laceMaterialActionIssue('new-eyelets',[textile],context('synthetic')),undefined);
    for(const support of [textile,'unknown'])assert.match(laceMaterialActionIssue('new-eyelets',['leather'],context(support)),/固定支撑/);
  }
  assert.ok(laceMaterialActionIssue('new-eyelets',['leather'],fixedLaceMaterialContext()));
  assert.equal(dLaceAutomaticActionAllowed('new-eyelets',profile('unknown'),['leather'],context('unknown')),false);
  assert.equal(dLaceAutomaticActionAllowed('new-eyelets',profile('leather'),['mesh'],context('leather')),true);
  // Two arguments still mean the historical whole-batch material gate.
  assert.ok(laceMaterialActionIssue('new-eyelets',['leather','mesh']));
  assert.ok(laceMaterialActionIssue('double-existing',['mesh']));
});

test('original-hole double laces use the ordinary system and capacity contract, not textile exclusions',()=>{
  for(const action of ['front-back','double-existing']){
    assert.equal(laceMaterialActionIssue(action,['mesh'],context('unknown')),undefined);
    for(const system of ['quicklace','dial','none','unknown'])assert.match(laceMaterialActionIssue(action,['leather'],context('leather',system)),/普通可拆/);
  }
  assert.match(laceSettingsHelp,/共孔须有足够容量/);
});

test('support confirmation survives profile storage without treating a structure family as material proof',()=>{
  assert.deepEqual(parseStructureProfile(profile('leather')),profile('leather'));
  assert.equal(parseStructureProfile({...profile('leather'),laceSupport:{material:'leather',evidence:'unknown'}}),undefined);
  assert.equal(parseStructureProfile({...profile('leather'),laceSupport:{material:'foam',evidence:'user-confirmed'}}),undefined);
  assert.ok(laceMaterialActionIssue('new-eyelets',['leather'],fixedLaceMaterialContext({familyIds:['ordinary_with_outer_panel_stations'],evidence:'user-confirmed'},'ordinary')));
});

test('153 contracts bind support to the original hash, retain black loops and five-hole limits, and leave 152 serialization unchanged',()=>{
  const legacy=buildOriginalLaceAttachment({targetOriginalHash:hash,originalSystem:'ordinary'});
  const originalBytes=JSON.stringify(legacy);
  assert.deepEqual(originalLaceMethodRequestIssues(legacy,{targetOriginalHash:hash}),[]);
  assert.ok(originalLaceMethodRequestIssues(legacy,{targetOriginalHash:hash,requireSupportMaterial:true}).length);
  assert.equal(JSON.stringify(parseLaceAttachmentContract(legacy)),originalBytes);
  const current=buildOriginalLaceAttachment({targetOriginalHash:hash,originalSystem:'ordinary',supportMaterial:'leather'});
  assert.deepEqual(originalLaceMethodRequestIssues(current,{targetOriginalHash:hash,requireSupportMaterial:true}),[]);
  assert.ok(originalLaceMethodRequestIssues(current,{targetOriginalHash:'b'.repeat(64),requireSupportMaterial:true}).length);
  assert.equal(current.originalMethod.holeEdge,'cord-hole');
  assert.equal(current.fixing.kind,'black-cord-loop');
  for(const side of Object.values(laceHoleBudgetSummary(current).perSide))assert.equal(side.maximumNewHoles,5);
  const bad=structuredClone(current);bad.originalMethod.supportMaterial='mesh';assert.equal(parseLaceAttachmentContract(bad),undefined);
  assert.equal(newMasterSourceFields({clientBuild:'V4.152',targetOriginalHash:hash}).laceMaterialPolicy,undefined);
  assert.equal(newMasterSourceFields({clientBuild:'V4.153',targetOriginalHash:hash}).laceMaterialPolicy,'fixed-support-v4153');
});

function rectangle(x0,y0,x1,y1){const pixels=new Uint8Array(40*30);for(let y=y0;y<y1;y++)pixels.fill(1,y*40+x0,y*40+x1);return encodePartMask(pixels,40,30);}
async function run({support='leather',action='new-eyelets',revision=153,textile=true,closure='ordinary'}={}){
  const originals=makeOriginals(),sourceHash=await modules.analysisSha256(await originals[0].file.arrayBuffer());
  const materials=textile?['leather','mesh']:['leather'];
  const parts=materials.map((material,i)=>({id:'part-'+i,name:material,regionLabel:String(i+1),kind:'surface',surface:'midfoot',material,mask:rectangle(2+i*10,5,10+i*10,20),points:[],selected:true,confirmed:true,designMode:'independent'}));
  parts.push({id:'ground',name:'接地外底',kind:'outsole',surface:'sidewall',material:'unknown',mask:rectangle(2,24,38,28),points:[],selected:false});
  return workflow({count:1,numberedRevision:revision,materials,surfaces:['midfoot','laces'],originals,originalPartMap:{version:2,flow:'drawn-regions-v4127',viewId:'left_outer',width:40,height:30,sourceHash,parts},closureSystem:closure,structureProfile:profile(support),uiDefaults:true,uiLaceTreatment:action,automaticDesignMix:false,intent:'【构图参考:free】'});
}
function success(result){assert.equal(result.calls.length,1,result.messages.join('\n'));const call=result.calls[0];assert.equal(call.prepareStatus,200,JSON.stringify(call.prepared));assert.equal(call.relayStatus,200,JSON.stringify(call.relayRecords));assert.equal(call.outboundPrompt,call.prompt);return call;}
async function replay(call,transport,alter){const route=createRouteFixture(),body=new FormData(),fields={...call.fields,masterRequestKind:'saved-retry',transport,imageCount:String(call.files.length),relayBaseUrl:'https://fixture.invalid/v1',relayApiKey:'fixture'};alter?.(fields);for(const[key,value]of Object.entries(fields))body.append(key,String(value));for(const file of call.files)body.append('images',file);return {route,response:await route.POST(new Request('https://fixture.invalid/api/design',{method:'POST',body}))};}

test('actual 153 master assembly sends mixed-material body and independent leather fixing through both paths',async()=>{
  const call=success(await run());
  const attachment=JSON.parse(call.fields.laceAttachment);
  assert.equal(attachment.originalMethod.supportMaterial,'leather');
  assert.equal(call.fields.laceMaterialPolicy,'fixed-support-v4153');
  assert.match(call.prompt,/固定孔支撑材质=皮革/);
  assert.match(call.prompt,/不默认添加金属孔眼/);
  assert.match(call.prompt,/不强制四站、固定前端回程/);
  assert.doesNotMatch(call.prompt,/本批新稿不打孔、不增加鞋带|包括混合皮革鞋面/);
  for(const transport of ['prepare-direct','relay'])for(const mutate of [
    fields=>delete fields.laceMaterialPolicy,
    fields=>{const a=JSON.parse(fields.laceAttachment);delete a.originalMethod.supportMaterial;fields.laceAttachment=JSON.stringify(a);const entities=JSON.parse(fields.laceEntityPlan);entities.attachment=a;fields.laceEntityPlan=JSON.stringify(entities);},
    fields=>{const a=JSON.parse(fields.laceAttachment);a.originalMethod.supportMaterial='mesh';fields.laceAttachment=JSON.stringify(a);},
  ]){const {route,response}=await replay(call,transport,mutate);assert.equal(response.status,400,await response.text());assert.equal(route.outbound.length,0);}
});

test('unknown or textile fixed support stops before any image call, even if a body leather region is selected',async()=>{
  for(const support of ['unknown','mesh']){const r=await run({support});assert.equal(r.calls.length,0);assert.equal(r.networkRequests.length,0);assert.match(r.messages.join('\n'),/固定支撑/);}
});

test('153 existing-hole double laces work on mixed textile shoes while protected original systems still reject',async()=>{
  for(const action of ['front-back','double-existing']){
    const call=success(await run({support:'unknown',action}));
    assert.equal(JSON.parse(call.fields.laceEntityPlan).originalSystem,'ordinary');
    assert.match(call.prompt,action==='double-existing'?/原孔容量足够/:/原孔共6排/);
    const blocked=await run({support:'unknown',action,closure:'quicklace'});assert.equal(blocked.calls.length,0);assert.match(blocked.messages.join('\n'),/普通可拆/);
  }
});

test('a frozen 152 master retries its existing support-free original-D contract without adopting 153 policy',async()=>{
  const call=success(await run({revision:152,textile:false,support:'unknown'}));
  const before=call.fields.laceAttachment;
  assert.equal(JSON.parse(before).originalMethod.supportMaterial,undefined);
  assert.equal(call.fields.laceMaterialPolicy,undefined);
  for(const transport of ['prepare-direct','relay']){const {response}=await replay(call,transport);assert.equal(response.status,200,await response.text());}
  assert.equal(call.fields.laceAttachment,before);
});

test('153 repair requires support only for new holes and never reinterprets existing approved holes',()=>{
  for(const request of ['新增2个固定孔','在原鞋眼旁重新打孔'])assert.match(laceRevisionSupportIssue(request),/独立皮革/);
  assert.equal(laceRevisionSupportIssue('在皮片新增2个孔','leather'),undefined);
  assert.match(laceRevisionSupportIssue('网面增加2个固定孔','leather'),/不能新增/);
  for(const request of ['保留现有新增孔，只改鞋带走线','不要新增孔，只把B改蓝色','不新增孔，只改走线','新增孔不要动，只改走线','只调整原孔鞋带颜色'])assert.equal(laceRevisionSupportIssue(request),undefined);
  const legacy=compileLockedLacingRules({stage:'revision',treatment:'original'});
  assert.doesNotMatch(legacy,/已单独确认材质/);
  const current=compileLockedLacingRules({stage:'revision',treatment:'original',materialPolicy:'fixed-support-v4153'});
  assert.match(current,/未知支撑不打孔/);
  assert.match(current,/未点名原带、孔位/);
});

test('a repair can state the actual local support but general leather and uncertain claims cannot unlock holes',()=>{
  for(const request of ['确认新增孔的固定支撑是皮革，新增两孔','原鞋眼旁既有补强片是皮革，新增两孔']){
    assert.equal(resolveRevisionLaceSupportMaterial(request),'leather');
    assert.equal(laceRevisionSupportIssue(request,resolveRevisionLaceSupportMaterial(request)),undefined);
  }
  assert.equal(resolveRevisionLaceSupportMaterial('原鞋眼邻近既有补强片为合成革，新增两孔'),'synthetic');
  for(const request of ['鞋面有皮革，新增两孔','原鞋眼旁补强片可能是皮革，新增两孔','原鞋眼旁补强片不是皮革，新增两孔','原鞋眼旁补强片是针织，新增两孔']){
    assert.equal(resolveRevisionLaceSupportMaterial(request),undefined);
    assert.match(laceRevisionSupportIssue(request,resolveRevisionLaceSupportMaterial(request)),/固定支撑/);
  }
  assert.equal(resolveRevisionLaceSupportMaterial('原鞋眼旁补强片是针织，新增两孔','leather'),undefined);
  assert.equal(resolveRevisionLaceSupportMaterial('只改走线','leather'),'leather');
});
