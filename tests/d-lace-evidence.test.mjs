import test from 'node:test';
import assert from 'node:assert/strict';
import { dLaceAutomaticActionAllowed, dLaceCaseFor, dLaceMasterPrompt, dLaceSourceIds, dMetalEyeletEligible, dNewEyeletMaterialAllowed, dNewEyeletPlacementIssues, dNewEyeletSymmetryIssues } from '../lib/d-lace-evidence.ts';
import { buildLaceAttachmentContract, laceTreatmentPrompt, validateLaceAttachmentContract } from '../lib/lace-design.ts';
import { buildBodyLaceAttachment } from '../lib/lace-body-route.ts';
import { buildLaceEntityPlan } from '../lib/lace-entity-plan.ts';

test('automatic additions use confirmed methods while D accessory evidence remains available for explicit choices', () => {
  const unknown = { familyIds: [], evidence: 'unknown' };
  const confirmed = { familyIds: ['mesh_with_discrete_overlays_or_guides'], evidence: 'user-confirmed' };
  assert.equal(dLaceAutomaticActionAllowed('external-loops', unknown), false);
  assert.equal(dLaceAutomaticActionAllowed('new-eyelets', confirmed), false);
  assert.equal(dLaceAutomaticActionAllowed('front-back', confirmed), true);
  assert.equal(dLaceAutomaticActionAllowed('external-loops', confirmed), false);
  assert.equal(dLaceCaseFor('external-loops', confirmed)?.sourceId, 'N142');
  assert.deepEqual(dLaceSourceIds('new-eyelets', confirmed), ['ref-v416-d-lace-architecture']);
});

test('D-led visible route remains one continuous lace with every declared support used', () => {
  const contract = buildBodyLaceAttachment('external-loops', 'support', {
    bodyPlan: { primaryRegions: ['midfoot'], supportRegions: [], grouping: '主图形', scale: '大尺度' },
    originalSystem: 'ordinary', sourceIds: ['N142'], spatialGoal: 'rhythm-contrast',
  });
  assert.ok(contract);
  assert.equal(validateLaceAttachmentContract(contract).valid, true);
  assert.deepEqual(new Set(contract.path.orderedAnchorIds), new Set(contract.anchors.map(anchor => anchor.id)));
  const plan = buildLaceEntityPlan('external-loops', { originalSystem: 'ordinary', attachment: contract, role: 'support' });
  assert.equal(plan.entities.length, 2);
  assert.equal(plan.entities[1].physicalEndCount, 2);
  assert.match(dLaceMasterPrompt('external-loops', contract.sourceIds), /N142/);
});

test('each shoe new-eyelet budget must pair medial and lateral holes', () => {
  const original = buildLaceAttachmentContract('new-eyelets', 'support', { originalSystem: 'ordinary', sourceIds: ['ref-v416-d-lace-architecture'] });
  assert.ok(original);
  assert.deepEqual(dNewEyeletSymmetryIssues(original), []);
  assert.deepEqual(dNewEyeletPlacementIssues(original), []);
  assert.ok(original.anchors.every(item => item.kind === 'reinforced-cord-hole'));
  assert.deepEqual([...new Set(original.anchors.map(item => item.station))], ['mid-front','mid-rear']);
  assert.match(laceTreatmentPrompt('new-eyelets','master',original), /本稿使用非金属拉绳固定孔，不添加金属眼扣/);
  const asymmetric = structuredClone(original);
  asymmetric.holeBudget.allocations.find(item => item.shoe === 'left' && item.side === 'medial').reservedNewHoles++;
  assert.match(dNewEyeletSymmetryIssues(asymmetric).join('；'), /不对称/);
  const misplaced = structuredClone(original);
  misplaced.anchors[0].position = 'panel-interior';
  assert.match(dNewEyeletPlacementIssues(misplaced).join('；'), /不在原鞋眼邻近/);
  assert.match(dLaceMasterPrompt('new-eyelets', original.sourceIds), /内外两侧逐站成对/);
  assert.match(dLaceMasterPrompt('new-eyelets', original.sourceIds, true), /绝不在网布、针织/);
});

test('new holes require a selected leather carrier and never treat mesh or knit as punchable', () => {
  assert.equal(dNewEyeletMaterialAllowed(['mesh', 'knit']), false);
  assert.equal(dNewEyeletMaterialAllowed(['woven', 'film']), false);
  assert.equal(dNewEyeletMaterialAllowed(['mesh', 'leather']), false);
  assert.equal(dNewEyeletMaterialAllowed(['synthetic', 'knit']), false);
  assert.equal(dNewEyeletMaterialAllowed(['woven', 'leather']), false);
  assert.equal(dNewEyeletMaterialAllowed(['leather', 'foam']), true);
});

test('metal eyelets require explicit request plus confirmed suitable panel; cord holes remain default', () => {
  const profile = {familyIds:['ordinary_with_outer_panel_stations'],evidence:'user-confirmed'};
  assert.equal(dMetalEyeletEligible('', ['leather'], profile), false);
  assert.equal(dMetalEyeletEligible('使用金属眼扣', ['mesh'], profile), false);
  assert.equal(dMetalEyeletEligible('使用金属眼扣', ['leather'], {...profile,evidence:'unknown'}), false);
  assert.equal(dMetalEyeletEligible('使用金属眼扣', ['leather'], profile), true);
  const metal = buildLaceAttachmentContract('new-eyelets','support',{originalSystem:'ordinary',metalEyelets:true});
  assert.ok(metal.anchors.every(item=>item.kind==='reinforced-metal-eyelet'));
  assert.equal(validateLaceAttachmentContract(metal).valid,true);
  assert.match(laceTreatmentPrompt('new-eyelets','master',metal), /本稿计划局部金属眼扣/);
});

test('body composition cannot scatter new holes beyond the eyelet-adjacent corridor', () => {
  for (const region of ['toe','quarter','sidewall']) {
    const contract = buildBodyLaceAttachment('new-eyelets','support',{
      bodyPlan:{primaryRegions:[region],supportRegions:[],grouping:'主图形',scale:'大尺度'},
      originalSystem:'ordinary',sourceIds:['ref-v416-d-lace-architecture'],spatialGoal:'connect-motion',
    });
    assert.ok(contract);
    assert.deepEqual([...new Set(contract.anchors.map(item=>item.station))],['front','mid-front','mid-rear','rear']);
    assert.equal(contract.fixing.loops.length,contract.anchors.length);
    assert.ok(contract.anchors.every(item=>item.kind==='reinforced-metal-eyelet'));
    assert.deepEqual(dNewEyeletPlacementIssues(contract),[]);
    assert.deepEqual(dNewEyeletSymmetryIssues(contract),[]);
    assert.equal(validateLaceAttachmentContract(contract).valid,true);
  }
});
