import test from'node:test';
import assert from'node:assert/strict';
import{readFileSync}from'node:fs';
import{createHash}from'node:crypto';
import{buildOriginalLaceAttachment,compileOriginalLaceMethod,originalLaceMethodRequestIssues,explicitlyRequestedMetalEyelets}from'../lib/original-lace-method.ts';
import{buildLaceAttachmentContract,parseLaceAttachmentContract,validateLaceAttachmentContract,laceHoleBudgetSummary,laceAttachmentPrompt,laceHoleBudgetPrompt}from'../lib/lace-design.ts';
import{buildLaceEntityPlan,validateLaceEntityPlan}from'../lib/lace-entity-plan.ts';
import{compileLockedLacingRules}from'../lib/sneaker-lacing-rules.ts';
import{dNewEyeletPlacementIssues,laceMaterialActionIssue}from'../lib/d-lace-evidence.ts';
import{approvedLacePhotoKey,laceMethodPhotoVersion,prepareApprovedLacePhoto,originalLacePhotoCrops}from'../lib/lace-photo-reference.ts';
import{ORIGINAL_LACE_SOURCES}from'../lib/original-lace-data.ts';
const hash='a'.repeat(64),make=(o={})=>buildOriginalLaceAttachment({targetOriginalHash:hash,originalSystem:'ordinary',...o});
test('original D connection uses bounded candidate support groups, never two measured holes or forced four stations',()=>{
 const a=make(),summary=laceHoleBudgetSummary(a);assert.equal(summary.status,'conditional');assert.equal(a.originalMethod.evidence,'not-measured');assert.equal(a.path.visualShape,undefined);assert.equal(a.anchors.length,2);assert.equal(a.holeBudget.holes.length,0);assert.ok(a.anchors.every(p=>p.kind==='reinforced-cord-hole'&&p.scope==='visible-support-group'&&p.station===undefined));
 for(const p of Object.values(summary.perSide)){assert.equal(p.newHoles,'unknown');assert.equal(p.maximumNewHoles,5);}
 assert.deepEqual(dNewEyeletPlacementIssues(a),[]);assert.deepEqual(originalLaceMethodRequestIssues(a,{targetOriginalHash:hash}),[]);assert.match(laceHoleBudgetPrompt(a),/actual|unknown/);assert.doesNotMatch(laceHoleBudgetPrompt(a),/新增0|verified/);
});
test('the new serializer owns one connection method and contains no mandatory metal or canonical return path',()=>{
 const a=make(),plan=buildLaceEntityPlan('new-eyelets',{attachment:a,originalSystem:'ordinary',selectedColor:{B:'蓝色'}});assert.equal(validateLaceEntityPlan(plan,{attachment:a,treatment:'new-eyelets'}).valid,true);
 const text=compileLockedLacingRules({stage:'master',treatment:'new-eyelets',attachment:a,plan});assert.equal(text.split('ORIGINAL_D_LACE_METHOD_V4139').length,2);assert.doesNotMatch(text,/RESTORED_LACE_ROUTE_V4115|APPROVED_OUTER_ROUTE_V1|两路交替跨舌|新增金属孔只承接/);assert.match(text,/粗带不直接穿新增孔/);assert.match(text,/不是两个实体孔/);assert.match(text,/最多5/);assert.equal(plan.entities[0].action,'preserve');assert.equal(plan.entities[1].color.selectedColor,'蓝色');assert.equal(plan.entities[1].physicalEndCount,2);assert.ok(plan.entities[1].route.visits.every(p=>p.viaLoopId));assert.match(laceAttachmentPrompt(a),/原带A/);
});
test('metal hole edges need an explicit lacing request and still retain the separate black fixing loops',()=>{
 assert.equal(explicitlyRequestedMetalEyelets('鞋带打孔采用金属孔眼'),true);assert.equal(explicitlyRequestedMetalEyelets('鞋带不要金属孔眼'),false);assert.equal(explicitlyRequestedMetalEyelets('金属银色鞋面'),false);
 const a=make({metalEyelets:true});assert.ok(a.anchors.every(p=>p.kind==='reinforced-metal-eyelet'));assert.equal(a.fixing.kind,'black-cord-loop');assert.ok(originalLaceMethodRequestIssues(a,{targetOriginalHash:hash}).length);assert.deepEqual(originalLaceMethodRequestIssues(a,{targetOriginalHash:hash,intent:'鞋带打孔采用金属孔眼'}),[]);
});
test('a confirmed different anchor count and its chosen order stay frozen rather than becoming a four-station return route',()=>{
 const anchors=['front','mid','rear'].flatMap((station,i)=>['lateral','medial'].map(side=>({id:side+'-'+station,side,station,pairId:'pair-'+i,kind:'reinforced-cord-hole',support:'closed-panel',position:'reinforcement-edge-station',evidence:'target-visible',scope:'individual-visible-anchor'})));
 const ids=anchors.map(a=>a.id).reverse(),a=make({confirmedAnchors:anchors,orderedAnchorIds:ids});assert.equal(a.originalMethod.layout,'confirmed-anchors');assert.equal(laceHoleBudgetSummary(a).status,'bounded');assert.equal(laceHoleBudgetSummary(a).perSide.left_outer.newHoles,3);assert.deepEqual(a.path.orderedAnchorIds,ids);assert.deepEqual(originalLaceMethodRequestIssues(a,{targetOriginalHash:hash}),[]);
});
test('missing bindings, unlimited group budget, wrong source and a loop or A/B mutation cannot enter a new request',()=>{
 const a=make();for(const change of [v=>v.originalMethod.targetOriginalHash='b'.repeat(64),v=>v.originalMethod.sha256='0'.repeat(64),v=>v.holeBudget.allocations[0].reservedNewHoles=6,v=>v.anchors[0].support='bare-mesh',v=>v.fixing.loops.pop(),v=>v.path.orderedAnchorIds.reverse()]){const bad=structuredClone(a);change(bad);assert.ok(originalLaceMethodRequestIssues(bad,{targetOriginalHash:hash}).length);}
 assert.ok(laceMaterialActionIssue('new-eyelets',['leather','mesh']));assert.ok(laceMaterialActionIssue('new-eyelets',['woven']));assert.equal(laceMaterialActionIssue('recolor',['mesh']),undefined);
});
test('saved legacy contracts and their existing metal/return routes parse without applying the new method',()=>{
 const a=buildLaceAttachmentContract('new-eyelets','support',{originalSystem:'ordinary',approvedPhotoRoute:true,blackCordFixing:true,metalEyelets:true});const before=JSON.stringify(a),p=parseLaceAttachmentContract(a);assert.equal(JSON.stringify(a),before);assert.equal(p.originalMethod,undefined);assert.equal(p.path.visualShape,undefined);assert.equal(laceMethodPhotoVersion(a),'approved-lace-photo-v4114');
 const current=make();assert.equal(laceMethodPhotoVersion(current),'original-d-v4139');assert.match(approvedLacePhotoKey(current),/N073/);assert.deepEqual(parseLaceAttachmentContract(current),current);
});
test('the explicit new-draft compiler preserves the selected color and all non-lacing content',()=>{
 const old=buildLaceAttachmentContract('new-eyelets','support',{originalSystem:'ordinary',approvedPhotoRoute:true,blackCordFixing:true,metalEyelets:true});const h={intent:'蓝色鞋带',lace:{treatment:'new-eyelets',role:'support',reason:'原理由',unresolved:[],attachment:old,entityPlan:buildLaceEntityPlan('new-eyelets',{attachment:old,originalSystem:'ordinary',selectedColor:{B:'蓝色'}})},layers:[{id:'paint',medium:'surface',instruction:'原绘画'},{id:'closure',medium:'physical-lace',instruction:'旧模板'}]};const before=JSON.stringify(h),out=compileOriginalLaceMethod(h,hash);assert.equal(JSON.stringify(h),before);assert.equal(out.layers[0],h.layers[0]);assert.equal(out.lace.entityPlan.entities[1].color.selectedColor,'蓝色');assert.equal(out.lace.attachment.originalMethod.sourceId,'N073');assert.equal(validateLaceAttachmentContract(out.lace.attachment).valid,true);
});
test('new photo preparation uses exact original source pixels and connection crops, with a target-bound key',async()=>{
 const before={fetch:globalThis.fetch,createImageBitmap:globalThis.createImageBitmap,document:globalThis.document};
 const draws=[];let closed=0;
 try{
  for(const[sourceId,source]of Object.entries(ORIGINAL_LACE_SOURCES)){const bytes=readFileSync(new URL('../public'+source.url,import.meta.url));assert.equal(createHash('sha256').update(bytes).digest('hex'),source.sha256);assert.ok(originalLacePhotoCrops[sourceId].every(([x,y,w,h])=>x>=0&&y>=0&&w>0&&h>0&&x+w<=bytes.readUInt32BE(16)&&y+h<=bytes.readUInt32BE(20)));}
  globalThis.fetch=async url=>new Response(readFileSync(new URL('../public'+url,import.meta.url)));
  globalThis.createImageBitmap=async()=>({close(){closed++;}});
  globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){},drawImage(...args){draws.push(args.slice(1));}}),toBlob:done=>done(new Blob(['fixture-board'],{type:'image/png'}))})};
  const a=make(),out=await prepareApprovedLacePhoto(a);assert.equal(out.file.name,'original-d-v4139.png');assert.equal(out.key,approvedLacePhotoKey(a));assert.equal(draws.length,2);assert.deepEqual(draws.map(d=>d.slice(0,4)),originalLacePhotoCrops.N073);assert.equal(closed,1);
  globalThis.fetch=async()=>new Response('corrupt');await assert.rejects(()=>prepareApprovedLacePhoto(a),/校验失败/);
 }finally{Object.assign(globalThis,before);}
});
