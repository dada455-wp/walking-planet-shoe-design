import test from 'node:test';
import assert from 'node:assert/strict';
import {workflow,makeOriginals,modules} from './helpers/design-workflow-fixture.mjs';
import {changeDesignScope} from '../lib/position-design.ts';
import {encodePartMask} from '../lib/part-mask.ts';
import {executeViewRequest} from './helpers/view-request-fixture.mjs';

const positions=rows=>changeDesignScope(undefined,'positions',{version:1,flow:'position-materials-v4138',rows});
const run=options=>workflow({numberedRevision:141,count:1,seed:184,originals:makeOriginals(),originalPartMap:positions([{position:'upper',material:'leather'}]),materials:[],surfaces:[],uiDefaults:true,automaticDesignMix:false,...options});
function success(result,revision=141){
 assert.equal(result.calls.length,1,result.messages.join(';'));
 const call=result.calls[0];assert.equal(call.prepareStatus,200);assert.equal(call.relayStatus,200);assert.equal(call.prompt,call.outboundPrompt);assert.equal(call.fields.clientBuild,`V4.${revision}`);
 assert.ok(call.prompt.startsWith(`LOCKED_RULEBOOK ${revision>=141?'R14':'R13'}\n`));return call;
}

test('new prepared regions reach both real transports under R14 while saved139 retains R13',async()=>{
 for(const revision of [141,139]){
  const call=success(await run({numberedRevision:revision}),revision);
  assert.equal(JSON.parse(call.fields.positionExecutionPlan).version,'position-materials-v4139');
  assert.equal(call.fields.referenceInputPolicy,'visual-reference-v4139');
  assert.equal(JSON.parse(call.fields.imageRoles).filter(role=>role==='DESIGN_REFERENCE').length,1);
 }
});

test('two confirmed material regions remain separate in actual R14 task assembly',async()=>{
 const originals=makeOriginals(),sourceHash=await modules.analysisSha256(await originals[0].file.arrayBuffer());
 const rect=(x0,x1)=>encodePartMask(Uint8Array.from({length:1200},(_,i)=>i%40>=x0&&i%40<x1&&Math.floor(i/40)>=6&&Math.floor(i/40)<24?1:0),40,30);
 const map={version:2,flow:'drawn-regions-v4127',sourceHash,width:40,height:30,viewId:'left_outer',parts:[['leather','leather',rect(2,17)],['mesh','mesh',rect(23,38)]].map(([id,material,mask])=>({id,name:id,kind:'surface',surface:'midfoot',material,mask,points:[],selected:true,confirmed:true,designMode:'linked'}))};
 const call=success(await run({originals,originalPartMap:map}));
 const tasks=JSON.parse(call.fields.partExecutionPlan).regions;
 assert.equal(tasks.length,2);assert.deepEqual(tasks.map(task=>task.material),['leather','mesh']);
 assert.equal(JSON.parse(call.fields.originalPartMap).parts.length,2);
});

test('R14 preparation preserves independent Logo and ordinary whole-lace permissions',async()=>{
 const logo=success(await run({originalPartMap:positions([]),surfaces:['logo'],intent:'只改Logo，Logo渐变'}));
 assert.deepEqual(JSON.parse(logo.fields.designSurfaceSelection),['logo']);
 assert.equal(logo.fields.referenceInputPolicy,'relationship-only-v482');
 assert.ok(JSON.parse(logo.fields.originalComponentPlan).bindings.some(binding=>binding.target==='logo-finish'));
 const lace=success(await run({originalPartMap:positions([]),surfaces:[],uiLaceTreatment:'recolor',automaticDesignMix:true,closureSystem:'ordinary'}));
 assert.equal(lace.fields.laceTreatment,'recolor');assert.equal(lace.fields.referenceInputPolicy,'relationship-only-v482');
 assert.ok(!lace.fields.positionDesignSelection&&!lace.fields.originalPartMap);
});

test('new R14 five-view transfer keeps original roles and inner policy without candidate or reference inputs',async()=>{
 for(const inner of ['end_wrap_only','mirror_outer'])for(const target of ['left_outer','left_inner','pair_heels','pair_45','pair_top']){
  const result=await executeViewRequest({target,inner,fields:{clientBuild:'V4.141',protectedBoundaryVersion:'R4'}});
  assert.ok(result.prompt.startsWith('LOCKED_RULEBOOK R14\n'));
  assert.ok(result.prompt.includes('FIVE-VIEW TRANSFER CONTRACT'));
  assert.ok(!result.roles.includes('DESIGN_REFERENCE')&&!result.roles.includes('TARGET_PART_MAP'));
  assert.ok(result.prompt.length<14000);
 }
});
