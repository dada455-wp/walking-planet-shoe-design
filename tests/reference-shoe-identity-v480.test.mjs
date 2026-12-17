import test from 'node:test';
import assert from 'node:assert/strict';
import {workflow, programs, programData, makeOriginals} from './helpers/design-workflow-fixture.mjs';
import {masterReferenceIdentityPrompt} from '../lib/design-views.ts';

test('B75 source types keep target-only bytes first and share one identity authority in both transports', async()=>{
 for(const sid of ['N009','N046']) {
  const v=programData.sourceMapping.find(v=>v.sourceId===sid);
  const originals=makeOriginals();
  const result=await workflow({count:1,seed:3,programOnly:true,referencePrograms:programs.filter(p=>v.programIds.includes(p.id)),sourceVariants:[v],originals});
  assert.equal(result.calls.length,1,result.messages.join(';'));
  const call=result.calls[0];
  assert.equal(call.prepareStatus,200); assert.equal(call.relayStatus,200);
  assert.equal(call.prompt,call.outboundPrompt);
  const roles=JSON.parse(call.fields.imageRoles);
  assert.equal(roles[0],'ORIGINAL_LEFT_OUTER');assert.equal(roles.includes('DESIGN_REFERENCE'),false);
  assert.equal(await call.files[0].text(),await originals.find(p=>p.viewId==='left_outer').file.text());
  assert.equal((call.prompt.match(/TARGET_SHOE_IDENTITY_V1/g)||[]).length,1);
  assert.ok(call.prompt.startsWith('TARGET_SHOE_IDENTITY_V1'));
  assert.match(call.prompt,/不为参考效果加帮、换底、补皮片/);
  assert.match(call.prompt,/适配已有获准面/);
  assert.equal(result.drafts[0].referenceImagePlan.sourceId,sid);
 }
});

test('identity authority never invents missing reference inputs and rejects reversed roles',()=>{
 assert.equal(masterReferenceIdentityPrompt(['ORIGINAL_LEFT_OUTER']), '');
 assert.throws(()=>masterReferenceIdentityPrompt(['DESIGN_REFERENCE','ORIGINAL_LEFT_OUTER']),/顺序不正确/);
});
