import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {getReviewedShoeRegions} from '../lib/reviewed-shoe-regions.ts';
import {partMaskIntersectionArea} from '../lib/part-region-conflicts.ts';
import {decodePartMask,maskArea} from '../lib/part-mask.ts';
import {workflow} from './helpers/design-workflow-fixture.mjs';
import {executeViewRequest} from './helpers/view-request-fixture.mjs';

const hash='7d902c0e3ac8e5b5a279daaba810bc9964c04d01613986db4197fd46b9aea0af';
test('reviewed photograph gives independent eight-region copies, materials recorded and no automatic permission',()=>{
 const map=getReviewedShoeRegions(hash,1293,654);assert.ok(map);assert.equal(map.parts.length,8);
 assert.deepEqual(map.parts.map(p=>p.material),['leather','suede','leather','film','film','rubber','rubber','leather']);
 assert.ok(map.parts.every(p=>!p.selected&&!p.confirmed&&p.candidate===true&&maskArea(p.mask)>8));
 assert.equal(getReviewedShoeRegions('0'.repeat(64),1293,654),undefined);assert.equal(getReviewedShoeRegions(hash,1200,607),undefined);
 map.parts[0].mask.runs[0]++;assert.notEqual(getReviewedShoeRegions(hash,1293,654).parts[0].mask.runs[0],map.parts[0].mask.runs[0]);
});
test('rubber body and leather inset share no pixels; known contact tread and original marks remain outside body selection',()=>{
 const map=getReviewedShoeRegions(hash,1293,654);
 for(let i=0;i<map.parts.length;i++)for(let j=i+1;j<map.parts.length;j++)assert.equal(partMaskIntersectionArea(map.parts[i].mask,map.parts[j].mask),0);
 for(const [x,y]of [[1049,604],[376,614],[1148,376],[520,216],[980,200]])assert.ok(map.parts.every(p=>!decodePartMask(p.mask)[y*map.width+x]),`protected point ${x}/${y}`);
 assert.equal(map.parts[6].surface,'sidewall');assert.equal(map.parts[7].surface,'sidewall');
});
test('all eight actual-photo regions can become one real master request through both transports under the existing budget',async()=>{
 const bytes=readFileSync(new URL('./fixtures/reviewed-shoe-v4142.png',import.meta.url));
 assert.equal(createHash('sha256').update(bytes).digest('hex'),hash);
 const map=getReviewedShoeRegions(hash,1293,654);map.parts=map.parts.map(p=>({...p,selected:true,confirmed:true,candidate:false}));
 const originals=[{viewId:'left_outer',file:new File([bytes],'reviewed-shoe.png',{type:'image/png'})}];
 const result=await workflow({numberedRevision:142,count:2,seed:184,originals,originalPartMap:map,materials:[],surfaces:[],uiDefaults:true,automaticDesignMix:false});
 assert.equal(result.calls.length,2,result.messages.join(';'));
 for(const call of result.calls){assert.equal(call.prepareStatus,200,JSON.stringify(call.prepared));assert.equal(call.relayStatus,200);assert.equal(call.prompt,call.outboundPrompt);assert.ok(call.fields.styleDirective.length<=5900);assert.equal(JSON.parse(call.fields.partExecutionPlan).regions.length,8);assert.equal(call.fields.clientBuild,'V4.142');assert.ok(call.prompt.startsWith('LOCKED_RULEBOOK R15\n'));}
});

test('new R15 five-view requests preserve master transfer and inner-side choices',async()=>{
 for(const inner of ['end_wrap_only','mirror_outer'])for(const target of ['left_outer','left_inner','pair_heels','pair_45','pair_top']){
  const result=await executeViewRequest({target,inner,fields:{clientBuild:'V4.142',protectedBoundaryVersion:'R4'}});
  assert.ok(result.prompt.startsWith('LOCKED_RULEBOOK R15\n'));assert.ok(result.prompt.includes('FIVE-VIEW TRANSFER CONTRACT'));assert.ok(!result.roles.includes('DESIGN_REFERENCE'));assert.ok(!result.roles.includes('TARGET_PART_MAP'));assert.ok(result.prompt.length<14000);
 }
});
