import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {workflow,makeOriginals,modules,createRouteFixture} from './helpers/design-workflow-fixture.mjs';
import {changeDesignScope} from '../lib/position-design.ts';
import {encodePartMask} from '../lib/part-mask.ts';
import {logoSurfacePrompt} from '../lib/protected-surface-policy.ts';

const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const positions=rows=>changeDesignScope(undefined,'positions',{version:1,flow:'position-materials-v4138',rows});
async function run(options={}){
 return workflow({numberedRevision:139,count:1,seed:184,originals:makeOriginals(),originalPartMap:positions([{position:'upper',material:'leather'}]),materials:[],surfaces:[],uiDefaults:true,automaticDesignMix:false,...options});
}
const successful=r=>{
 assert.equal(r.calls.length,1,r.messages.join(';'));
 const c=r.calls[0];assert.equal(c.prepareStatus,200,JSON.stringify(c.prepared));assert.equal(c.relayStatus,200);assert.equal(c.prompt,c.outboundPrompt);assert.equal(c.fields.clientBuild,'V4.139');return c;
};
async function send(call,{fields={},files=call.files,transport='relay'}={}){
 const route=createRouteFixture(),body=new FormData();
 for(const[k,v]of Object.entries({...call.fields,...fields,transport,imageCount:String(files.length),relayBaseUrl:'https://fixture.invalid/v1',relayApiKey:'fixture'}))body.append(k,String(v));
 files.forEach(f=>body.append('images',f));
 const response=await route.POST(new Request('https://fixture.invalid/api/design',{method:'POST',body}));
 return {response,route};
}

test('new reference-driven page actually sends the frozen source board and matching hashes through both transports',async()=>{
 const r=await run(),c=successful(r),roles=JSON.parse(c.fields.imageRoles),i=roles.indexOf('DESIGN_REFERENCE');
 assert.equal(c.fields.referenceInputPolicy,'visual-reference-v4139');assert.equal(roles[0],'ORIGINAL_LEFT_OUTER');assert.ok(i>0);assert.equal(roles.filter(r=>r==='DESIGN_REFERENCE').length,1);
 const p=JSON.parse(c.fields.visualReferencePlan),draft=r.drafts.find(d=>d.referenceImagePlan?.sourceId===p.sourceId);assert.ok(draft);
 assert.deepEqual(p,draft.referenceImagePlan);assert.equal(p.sourceId,draft.designHypothesis.referenceVariant.sourceId);assert.equal(p.sourceSha256,draft.designHypothesis.referenceVariant.sha256);assert.equal(hash(Buffer.from(await c.files[i].arrayBuffer())),p.boardSha256);assert.equal(hash(Buffer.from(await c.outbound.getAll('image[]')[i].arrayBuffer())),p.boardSha256);
 assert.ok(r.referenceReads.some(v=>v.plan?.boardSha256===p.boardSha256));assert.match(c.prompt,/VISUAL_REFERENCE_V1/);assert.match(c.prompt,/TARGET_SHOE_IDENTITY_V1/);assert.match(c.prompt,/ORIGINAL_LEFT_OUTER是唯一待定制实鞋/);
 assert.equal(c.networkRequests.length,1);assert.equal(c.prompt.split('VISUAL_REFERENCE_V1').length,2);
});
test('explicit free creation sends no reference image or plan and preserves the target photo as the canvas',async()=>{
 const r=await run({intent:'【构图参考:free】'}),c=successful(r);
 assert.equal(c.fields.referenceInputPolicy,'relationship-only-v482');assert.equal(JSON.parse(c.fields.imageRoles).includes('DESIGN_REFERENCE'),false);assert.ok(!c.fields.visualReferencePlan);assert.equal(r.referenceReads.length,0);assert.doesNotMatch(c.prompt,/VISUAL_REFERENCE_V1/);
});
test('a missing or corrupted source board stops the page before an image-service request',async()=>{
 for(const read of [async()=>new Response('missing',{status:404}),async()=>new Response('corrupt')]){
  const r=await run({referenceBoardRead:read});assert.equal(r.calls.length,0,r.messages.join(';'));
  assert.ok(r.drafts.some(d=>d.status==='error'));assert.equal(r.networkRequests.length,0);
 }
});
test('relay refuses changed reference bytes or a mismatched frozen plan before sending to the image model',async()=>{
 const c=successful(await run()),roles=JSON.parse(c.fields.imageRoles),i=roles.indexOf('DESIGN_REFERENCE');assert.ok(i>0);
 const files=[...c.files];files[i]=new File(['wrong reference board'],'wrong.jpeg',{type:'image/jpeg'});
 const wrongBytes=await send(c,{files});assert.equal(wrongBytes.response.status,400);assert.equal(wrongBytes.route.outbound.length,0);assert.match((await wrongBytes.response.json()).error,/参考图片内容/);
 const p=JSON.parse(c.fields.visualReferencePlan);p.boardSha256='0'.repeat(64);
 for(const transport of ['prepare-direct','relay']){const wrongPlan=await send(c,{transport,fields:{visualReferencePlan:JSON.stringify(p)}});assert.equal(wrongPlan.response.status,400);assert.equal(wrongPlan.route.outbound.length,0);}
 for(const transport of ['prepare-direct','relay']){const freeWithRef=await send(c,{transport,fields:{referenceInputPolicy:'relationship-only-v482'}});assert.equal(freeWithRef.response.status,400);assert.equal(freeWithRef.route.outbound.length,0);}
});
test('new actual numbered requests use local blue/orange shapes and do not impose global subordinate composition',async()=>{
 const originals=makeOriginals(),sourceHash=await modules.analysisSha256(await originals[0].file.arrayBuffer());
 const rect=(x0,x1)=>encodePartMask(Uint8Array.from({length:1200},(_,i)=>i%40>=x0&&i%40<x1&&Math.floor(i/40)>=6&&Math.floor(i/40)<24?1:0),40,30);
 const originalPartMap={version:2,flow:'drawn-regions-v4127',sourceHash,width:40,height:30,viewId:'left_outer',parts:[['blue','画一只蓝色蝴蝶',rect(2,16)],['orange','橙色方块',rect(24,38)]].map(([id,designNote,mask])=>({id,name:id,kind:'surface',surface:'midfoot',material:'leather',mask,points:[],selected:true,confirmed:true,designMode:'independent',designNote}))};
 const c=successful(await run({originals,originalPartMap})),p=JSON.parse(c.fields.partExecutionPlan);
 assert.equal(p.version,'material-regions-v4139');assert.deepEqual(p.regions.map(r=>r.colors),[['蓝色'],['橙色']]);assert.match(p.regions[0].shape,/蓝色蝴蝶/);assert.match(p.regions[1].shape,/橙色方块/);assert.notEqual(p.regions[0].group,p.regions[1].group);
 assert.doesNotMatch(c.prompt,/全层是一套构图，主载体领读，连续区域从属/);assert.match(c.prompt,/仅同一联动组共用构图/);
});
test('preserve-base actual position requests cannot restore the conflicting fill instruction',async()=>{
 const c=successful(await run({intent:'保留原鞋底色，增加蝴蝶图形'})),p=JSON.parse(c.fields.positionExecutionPlan);
 assert.equal(p.version,'position-materials-v4139');assert.ok(p.regions.every(r=>r.base==='original'&&!r.baseColor));assert.ok(p.regions.every(r=>!/完整填充底色|先完整填色/u.test(r.shape+r.coverage)));
});
test('new actual position requests retain different form actions across the selected program batch',async()=>{
 const r=await run({count:10});assert.equal(r.calls.length,10,r.messages.join(';'));
 const regions=r.calls.map(c=>{assert.equal(c.prepareStatus,200,JSON.stringify(c.prepared));assert.equal(c.relayStatus,200);assert.ok(JSON.parse(c.fields.imageRoles).includes('DESIGN_REFERENCE'),'automatic reference selection cannot silently fall back to text-only');assert.ok(c.fields.visualReferencePlan);return JSON.parse(c.fields.positionExecutionPlan).regions[0];});
 const forms=new Set(regions.map(r=>r.form));assert.ok(forms.size>1,'fixed program batch must contain more than one form');assert.ok(new Set(regions.map(r=>r.shape)).size>=forms.size,'different forms cannot collapse to one generic full-fill shape');
});
test('independent Logo-only still generates without a fabricated body region or reference input',async()=>{
 const c=successful(await run({originalPartMap:positions([]),surfaces:['logo'],intent:'只改Logo，Logo渐变'}));
 assert.deepEqual(JSON.parse(c.fields.designSurfaceSelection),['logo']);assert.ok(!c.fields.originalPartMap&&!c.fields.positionDesignSelection&&!c.fields.partExecutionPlan&&!c.fields.positionExecutionPlan);
 assert.equal(c.fields.referenceInputPolicy,'relationship-only-v482');assert.ok(!c.fields.visualReferencePlan);assert.ok(!JSON.parse(c.fields.imageRoles).includes('DESIGN_REFERENCE'));
 assert.ok(JSON.parse(c.fields.originalComponentPlan).bindings.some(b=>b.target==='logo-finish'));assert.ok(c.prompt.includes(logoSurfacePrompt(true,c.fields.logoTreatment,[],'master',true)),'full original-Logo identity and authorised appearance contract must reach the actual request');assert.match(c.prompt,/LOCKED_RULEBOOK R13/);
});
test('ordinary whole-lace-only recolour still generates without authorising shoe artwork',async()=>{
 const c=successful(await run({originalPartMap:positions([]),surfaces:[],materials:['mesh'],closureSystem:'ordinary',intent:'只改鞋带，整根换成蓝色',automaticDesignMix:true}));
 assert.deepEqual(JSON.parse(c.fields.designSurfaceSelection),['laces']);assert.equal(c.fields.laceTreatment,'recolor');
 assert.ok(!c.fields.originalPartMap&&!c.fields.positionDesignSelection&&!c.fields.visualReferencePlan);assert.ok(!JSON.parse(c.fields.imageRoles).includes('DESIGN_REFERENCE'));
 const lace=JSON.parse(c.fields.laceEntityPlan);assert.equal(lace.entities.length,1);assert.match(JSON.stringify(lace.entities[0].color),/蓝/);assert.match(c.prompt,/LOCKED_RULEBOOK R13/);
});
test('the existing exact-duplicate retry keeps its same frozen visual reference contract',async()=>{
 const r=await run({initialImageSignatures:['same'],imageSignature:async()=> 'same'});
 assert.equal(r.calls.length,2,r.messages.join(';'));
 for(const c of r.calls){assert.equal(c.prepareStatus,200,JSON.stringify(c.prepared));assert.equal(c.relayStatus,200);assert.ok(c.fields.visualReferencePlan);assert.ok(JSON.parse(c.fields.imageRoles).includes('DESIGN_REFERENCE'));}
 assert.equal(r.calls[0].fields.visualReferencePlan,r.calls[1].fields.visualReferencePlan);
});
test('default automatic menu generates Logo-only with empty materials and no body positions',async()=>{
 const c=successful(await run({automaticDesignMix:true,uiDefaults:true,materials:[],surfaces:['logo'],originalPartMap:positions([]),intent:''}));
 assert.deepEqual(JSON.parse(c.fields.designSurfaceSelection),['logo']);assert.ok(!c.fields.positionDesignSelection&&!c.fields.originalPartMap);
 assert.equal(c.fields.referenceInputPolicy,'relationship-only-v482');assert.ok(!c.fields.visualReferencePlan);assert.ok(!JSON.parse(c.fields.imageRoles).includes('DESIGN_REFERENCE'));
 assert.ok(JSON.parse(c.fields.originalComponentPlan).bindings.some(b=>b.target==='logo-finish'));assert.equal(c.fields.laceTreatment,'original');
 assert.ok(c.prompt.includes(logoSurfacePrompt(true,c.fields.logoTreatment,[],'master',true)));
});
test('default automatic menu generates ordinary lace recolour without a written lace-only instruction',async()=>{
 const c=successful(await run({automaticDesignMix:true,uiDefaults:true,materials:[],surfaces:[],originalPartMap:positions([]),closureSystem:'ordinary',uiLaceTreatment:'recolor',intent:''}));
 assert.deepEqual(JSON.parse(c.fields.designSurfaceSelection),['laces']);assert.equal(c.fields.laceTreatment,'recolor');assert.equal(c.fields.logoTreatment,'original');
 assert.ok(!c.fields.positionDesignSelection&&!c.fields.originalPartMap&&!c.fields.visualReferencePlan);assert.ok(!JSON.parse(c.fields.imageRoles).includes('DESIGN_REFERENCE'));
 const component=JSON.parse(c.fields.originalComponentPlan);assert.ok(!component.bindings.some(b=>b.target==='panel-surface'));
 assert.equal(JSON.parse(c.fields.laceEntityPlan).entities.length,1);
});
