import test from 'node:test';
import assert from 'node:assert/strict';
import { createRouteFixture, workflow } from './helpers/design-workflow-fixture.mjs';

test('new master keeps the full compiled design but sends each protection and angle rule at its owning stage', async () => {
  const result = await workflow({
    seed: 21,
    count: 5,
    materials: ['leather', 'mesh', 'film', 'foam'],
    surfaces: ['toe', 'forefoot', 'midfoot', 'quarter', 'heel', 'sidewall'],
    uiDefaults: true,
  });
  assert.equal(result.calls.length, 5, result.messages.join('; '));
  for (const call of result.calls) {
    const card = call.fields.styleDirective;
    const prompt = call.prompt;
    assert.match(call.fields.clientBuild, /^V4\.\d+$/);
    assert.equal(call.prepareStatus, 200);
    assert.equal(call.relayStatus, 200);
    assert.equal(prompt, call.outboundPrompt);
    assert.doesNotMatch(card, /左内侧动作=|表面与品牌锁：/);
    assert.match(prompt, /SOURCE AND BUILD LOCKS:/);
    assert.match(prompt, /LOGO: Preserve all existing marks exactly/);
    assert.match(prompt, /execute its complete main and dependent layers/);
    assert.doesNotMatch(prompt, /Transfer exactly one compatible relation/);
    assert.equal(prompt.split('SOURCE AND BUILD LOCKS:').length - 1, 1);
    assert.equal(prompt.split('\nLOGO:').length - 1, 1);
  }
  assert.ok(result.drafts.slice(-5).some(draft => draft.designHypothesis?.referenceProgram && draft.designHypothesis.layers?.some(layer => layer.role === 'support')),
    'The sample must exercise a reference program with dependent design layers');
});

test('current new-hole requests retain the D image, hole-placement and leather-carrier gates', async () => {
  const result = await workflow({
    count: 1,
    materials: ['leather', 'mesh'],
    surfaces: ['forefoot', 'midfoot', 'quarter'],
    closureSystem: 'ordinary',
    structureProfile: { familyIds: ['ordinary_with_outer_panel_stations'], evidence: 'user-confirmed' },
    requestedLaceTreatment: 'new-eyelets',
    automaticDesignMix: false,
  });
  assert.equal(result.calls.length, 1, result.messages.join('; '));
  const call = result.calls[0];
  assert.equal(call.prepareStatus, 200);
  assert.match(call.prompt, /绝不在网布、针织/);
  const body = new FormData();
  for (const [key, value] of Object.entries({
    ...call.fields,
    laceMaterialSelections: JSON.stringify(['mesh', 'knit']),
    transport: 'prepare-direct',
    imageCount: String(call.files.length),
    relayBaseUrl: 'https://fixture.invalid/v1',
    relayApiKey: 'fixture',
    relayModel: 'fixture-model',
  })) body.append(key, String(value));
  for (const file of call.files) body.append('images', file);
  const blocked = await createRouteFixture().POST(new Request('https://site.invalid/api/design', { method: 'POST', body }));
  assert.equal(blocked.status, 400);
  assert.match((await blocked.json()).error, /不能打在网布或针织上/);
});
