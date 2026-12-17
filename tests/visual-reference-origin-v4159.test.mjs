import test from 'node:test';
import assert from 'node:assert/strict';
import {changeDesignScope} from '../lib/position-design.ts';
import {detailEvidenceHash} from '../lib/original-detail-review.ts';
import {
  RELATIONSHIP_ONLY_REFERENCE_POLICY, VISUAL_REFERENCE_POLICY,
  replaceReferenceChoice, validateOriginalOnlyMasterInput,
} from '../lib/visual-reference-policy.ts';
import {createRouteFixture, makeOriginals, workflow} from './helpers/design-workflow-fixture.mjs';

const originalPartMap = changeDesignScope(undefined, 'positions', {
  version: 1, flow: 'position-materials-v4138', rows: [{position: 'upper', material: 'leather'}],
});

function batch(choice, overrides = {}) {
  return workflow({
    numberedRevision: 159, generationKind: 'batch', count: 2, seed: 184,
    originals: makeOriginals(), originalPartMap, materials: [], surfaces: [],
    uiDefaults: true, uiLaceTreatment: 'original', automaticDesignMix: false,
    intent: replaceReferenceChoice('', choice), ...overrides,
  });
}

for (const choice of ['auto', 'N087', 'free']) {
  test('V4.159 ' + choice + ' sends only the target shoe in both transports', async () => {
    const originals = makeOriginals();
    const originalHash = await detailEvidenceHash(originals[0].file);
    const result = await batch(choice, {originals});
    assert.equal(result.calls.length, 2, result.messages.join('\n'));
    assert.equal(result.referenceReads.length, 0);
    for (const call of result.calls) {
      assert.equal(call.prepareStatus, 200, JSON.stringify(call.prepared));
      assert.equal(call.relayStatus, 200);
      assert.equal(call.outboundPrompt, call.prompt);
      assert.equal(call.fields.referenceInputPolicy, RELATIONSHIP_ONLY_REFERENCE_POLICY);
      assert.equal(call.fields.visualReferencePlan, undefined);
      assert.equal(call.fields.targetOriginalHash, originalHash);
      const roles = JSON.parse(call.fields.imageRoles);
      assert.equal(roles[0], 'ORIGINAL_LEFT_OUTER');
      assert.ok(roles.slice(1).every(role => role === 'TARGET_ORIGINAL_DETAIL_BOARD' || role === 'TARGET_PART_MAP'));
      const images = call.outbound.getAll('image[]');
      assert.equal(images.length, roles.length);
      assert.equal(await detailEvidenceHash(images[0]), originalHash);
      assert.match(call.prompt, /^LOCKED_RULEBOOK R28\n/u);
      assert.match(call.prompt, /裁片边界、接缝、网窗轮廓和底墙线沿INPUT 1/u);
      assert.doesNotMatch(call.prompt, /VISUAL_REFERENCE_V1|DESIGN_REFERENCE/u);
      const draft = result.drafts.find(item => item.imageUrl === call.image);
      assert.ok(draft);
      if (choice === 'auto') {
        assert.ok(draft.referenceImagePlan?.sourceId);
        assert.equal(draft.referenceImagePlan.sourceId, draft.designHypothesis.referenceVariant.sourceId);
        assert.equal(draft.referenceImagePlan.selection, undefined);
      }
      else if (choice === 'N087') assert.equal(draft.referenceImagePlan.sourceId, choice);
      else assert.equal(draft.referenceImagePlan, undefined);
      const execution = JSON.parse(call.fields.positionExecutionPlan);
      assert.ok(execution.regions.some(region => region.shape && region.colors.length));
    }
  });
}

async function send(call, transport, overrides, files) {
  const route = createRouteFixture();
  const body = new FormData();
  for (const [key, value] of Object.entries({
    ...call.fields, ...overrides, transport, masterRequestKind: 'saved-retry',
    imageCount: String(files.length), relayBaseUrl: 'https://fixture.invalid/v1', relayApiKey: 'fixture',
  })) body.set(key, value);
  if (transport === 'relay') for (const file of files) body.append('images', file);
  const response = await route.POST(new Request('https://fixture.invalid/api/design', {method:'POST',body}));
  return { response, outbound: route.outbound };
}

test('V4.159 retries reject creative attachments and a mismatched target file before generation', async () => {
  const result = await batch('auto', {count: 1});
  const [call] = result.calls;
  assert.ok(call, result.messages.join('\n'));
  const roles = JSON.parse(call.fields.imageRoles);
  const mismatched = new File(['different physical shoe'], 'wrong.png', {type:'image/png'});
  for (const transport of ['prepare-direct','relay']) {
    const valid = await send(call, transport, {}, call.files);
    assert.equal(valid.response.status, 200, await valid.response.text());
    const rejected = await send(call, transport, {
      referenceInputPolicy: VISUAL_REFERENCE_POLICY, visualReferencePlan: JSON.stringify(result.drafts[0].referenceImagePlan),
      imageRoles: JSON.stringify([roles[0], 'DESIGN_REFERENCE', ...roles.slice(1)]),
    }, [call.files[0], mismatched, ...call.files.slice(1)]);
    assert.equal(rejected.response.status, 400, await rejected.response.text());
    assert.equal(rejected.outbound.length, 0);
  }
  const wrongFiles = [mismatched, ...call.files.slice(1)];
  await assert.rejects(validateOriginalOnlyMasterInput(call.fields.referenceInputPolicy,roles,call.fields.targetOriginalHash,false,wrongFiles), /实际发送的照片不是本稿绑定/u);
  const rejected = await send(call, 'relay', {}, wrongFiles);
  assert.equal(rejected.response.status, 400);
  assert.match((await rejected.response.json()).error, /实际发送的照片不是本稿绑定/u);
  assert.equal(rejected.outbound.length, 0);
});
