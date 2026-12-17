import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {paletteFingerprint} from '../lib/color-dna.ts';
import {primaryVisualFamilyKey} from '../lib/design-genome.ts';
import {changeDesignScope} from '../lib/position-design.ts';
import {replaceReferenceChoice, visualReferenceChoices} from '../lib/visual-reference-policy.ts';
import {createRouteFixture, makeOriginals, workflow} from './helpers/design-workflow-fixture.mjs';

const sourceId = 'N094';
const revision = 149;
const reference = visualReferenceChoices.find(choice => choice.ids.includes(sourceId));
const rows = [
  {position: 'upper', material: 'suede'},
  {position: 'toe', material: 'rubber'},
  {position: 'sidewall', material: 'rubber'},
];
const authorized = new Set(['forefoot', 'midfoot', 'quarter', 'toe', 'sidewall']);
const hash = async file => createHash('sha256').update(Buffer.from(await file.arrayBuffer())).digest('hex');

function brownUggOriginals() {
  const originals = makeOriginals();
  const outer = originals.find(original => original.viewId === 'left_outer');
  outer.file = new File([
    readFileSync(new URL('./fixtures/continuous-suede-platform-v4143.png', import.meta.url)),
  ], 'brown-ugg-left-outer.png', {type: 'image/png'});
  return originals;
}

function manualBatch(options = {}) {
  return workflow({
    numberedRevision: revision,
    count: 10,
    generationKind: 'batch',
    seed: 184,
    originals: brownUggOriginals(),
    materials: [],
    surfaces: [],
    baseTone: 'other',
    baseEvidence: '棕色毛面与浅米色厚底原鞋',
    closureSystem: 'quicklace',
    uiDefaults: true,
    uiLaceTreatment: 'original',
    automaticDesignMix: false,
    originalPartMap: changeDesignScope(undefined, 'positions', {version: 1, flow: 'position-materials-v4138', rows}),
    intent: replaceReferenceChoice('', sourceId),
    ...options,
  });
}

function assertSuccessful(call) {
  assert.equal(call.prepareStatus, 200, JSON.stringify(call.prepared));
  assert.equal(call.relayStatus, 200, JSON.stringify(call.relayRecords));
  assert.equal(call.outboundPrompt, call.prompt);
  assert.equal(call.networkRequests.length, 1);
}

function regionExecution(call) {
  return JSON.parse(call.fields.positionExecutionPlan).regions;
}

function assertProtectedScope(call, draft) {
  const surfaces = JSON.parse(call.fields.designSurfaceSelection);
  assert.deepEqual(new Set(surfaces), authorized);
  assert.equal(call.fields.logoTreatment, 'original');
  assert.equal(call.fields.laceTreatment, 'original');
  assert.match(call.outboundPrompt, /接地外底、底纹、凸齿/);
  const tasks = regionExecution(call);
  assert.deepEqual(tasks.map(({partId, material}) => [partId, material]), rows.map(({position, material}) => [position, material]));
  assert.equal(tasks[0].base, 'original');
  assert.match(tasks[0].coverage, /小面积|低覆盖|局部/);
  for (const layer of draft.designHypothesis.layers.filter(layer => layer.medium === 'surface')) {
    for (const resource of layer.resourceIds) {
      if (resource.startsWith('region:')) assert.ok(authorized.has(resource.slice(7)), resource);
    }
  }
}

function accentFamily(draft) {
  const swatches = paletteFingerprint(draft.paletteContract).swatches;
  return (swatches.find(swatch => swatch.role === 'main' && swatch.family !== 'achromatic')
    || swatches.find(swatch => swatch.family !== 'achromatic')
    || swatches[0])?.family;
}

function transmittedMotifs(draft, prompt) {
  return draft.designHypothesis.layers.flatMap(layer => {
    if (layer.medium !== 'surface' || !layer.resourceIds.some(resource => authorized.has(resource.slice(7)))) {
      return [];
    }
    const subject = layer.illustratedSubject || layer.pixelSubject;
    const motif = subject?.motif || layer.supportingSymbol?.motif;
    const outline = subject?.silhouette || layer.instruction.match(/辅助符号：([^；。\n]+)/u)?.[1];
    return motif && outline && prompt.includes(outline) ? [motif] : [];
  });
}

async function sendMaster(call, transport, overrides = {}) {
  const route = createRouteFixture();
  const body = new FormData();
  const fields = {
    ...call.fields, masterRequestKind: 'saved-retry', ...overrides, transport,
    imageCount: String(call.files.length), relayBaseUrl: 'https://fixture.invalid/v1', relayApiKey: 'fixture',
  };
  for (const [key, value] of Object.entries(fields)) body.append(key, String(value));
  for (const file of call.files) body.append('images', file);
  const response = await route.POST(new Request('https://fixture.invalid/api/design', {method: 'POST', body}));
  return {response, route};
}

test('ten brown UGG drafts use one analyzed reference and independent actual palettes and visual actions', async () => {
  const originals = brownUggOriginals();
  const originalSha256 = await hash(originals[0].file);
  const result = await manualBatch({originals});
  assert.equal(result.calls.length, 10, result.messages.join('\n'));
  assert.equal(result.networkRequests.length, 10);
  assert.equal(result.referenceReads.length, 0);
  const mainFamilies = new Set();
  const forms = new Set();
  const locations = new Set();
  const originalMotifs = new Set();
  let originalMotifDrafts = 0;
  let multiColorDrafts = 0;
  for (const call of result.calls) {
    assertSuccessful(call);
    assert.equal(call.fields.clientBuild, 'V4.149');
    assert.equal(call.fields.referenceInputPolicy, 'relationship-only-v482');
    assert.equal(call.fields.visualReferencePlan, undefined);
    const roles = JSON.parse(call.fields.imageRoles);
    assert.equal(roles[0], 'ORIGINAL_LEFT_OUTER');
    assert.equal(roles.includes('DESIGN_REFERENCE'), false);
    const outbound = call.outbound.getAll('image[]');
    assert.equal(outbound.length, roles.length);
    assert.equal(await hash(outbound[0]), originalSha256);
    const draft = result.drafts.find(item => item.imageUrl === call.image);
    assert.ok(draft);
    assert.equal(draft.referenceImagePlan.sourceId, sourceId);
    assert.equal(draft.referenceImagePlan.sourceSha256, reference.sha256);
    assert.equal(draft.referenceImagePlan.selection, 'manual');
    assert.equal(draft.referenceImagePlan.url, reference.url);
    assert.equal(draft.designHypothesis.manualReferenceAdaptation.sourceId, sourceId);
    assert.ok(call.outboundPrompt.includes('手选参考=' + sourceId));
    assert.ok(!call.outboundPrompt.includes('MANUAL_VISUAL_REFERENCE_V1'));
    assertProtectedScope(call, draft);

    assert.ok(!/下部绿色至淡黄宽面渐变|绿色原标志与少量叶形呼应|#539F6C、#B3BC96、#98734E、#533924/u.test(call.outboundPrompt),
      'the source palette and leaf description must stay out of the image request');

    const transmittedColors = regionExecution(call).flatMap(task => {
      const sections = call.outboundPrompt.split('REGION_ACTION_V1 ' + task.actionLayerId + '：');
      assert.equal(sections.length, 2);
      const action = sections[1].split(/\n|REGION_ACTION_V1 /, 1)[0];
      assert.ok(action.includes('用色=' + task.colors.join('/') + '；'), task.partId + ' actual colors');
      return task.colors;
    });
    const hues = new Set(paletteFingerprint({colors: [...new Set(transmittedColors)].join('＋')}).swatches
      .map(swatch => swatch.family).filter(family => family !== 'achromatic'));
    if (hues.size >= 2) multiColorDrafts++;

    const family = accentFamily(draft);
    if (family) mainFamilies.add(family);
    const form = primaryVisualFamilyKey(draft.designHypothesis);
    if (form) forms.add(form);
    const primaries = draft.designHypothesis.layers.filter(layer => layer.medium === 'surface' && layer.role === 'primary');
    locations.add(primaries.flatMap(layer => layer.resourceIds).sort().join('/'));
    const motifs = transmittedMotifs(draft, call.outboundPrompt).filter(motif => !/叶|草/u.test(motif));
    if (motifs.length) {
      originalMotifDrafts++;
      for (const motif of motifs) originalMotifs.add(motif);
    }
  }
  assert.ok(mainFamilies.size >= 4, 'actual primary color families: ' + [...mainFamilies].join(', '));
  assert.ok(multiColorDrafts >= 5, 'drafts sending at least two distinct chromatic families: ' + multiColorDrafts);
  assert.ok(forms.size >= 3, 'actual primary visual mechanisms: ' + [...forms].join(', '));
  assert.ok(locations.size >= 2, 'actual primary placement: ' + [...locations].join(', '));
  assert.ok(originalMotifDrafts >= 2, 'drafts with an executable non-leaf motif: ' + originalMotifDrafts);
  assert.ok(originalMotifs.size >= 2, 'original motifs: ' + [...originalMotifs].join(', '));
});

test('a requested sidewall color stays in its permitted region when N094 is used for analysis', async () => {
  const result = await manualBatch({
    count: 3,
    intent: replaceReferenceChoice('非接地中底侧墙局部使用紫色喷色', sourceId),
  });
  assert.equal(result.calls.length, 3, result.messages.join('\n'));
  for (const call of result.calls) {
    assertSuccessful(call);
    const tasks = regionExecution(call);
    const wall = tasks.find(task => task.partId === 'sidewall');
    assert.deepEqual(wall.colors, ['紫色']);
    assert.equal(wall.base, 'original');
    assert.equal(wall.craft, 'transparent-airbrush');
    assert.match(wall.coverage, /局部/);
    for (const task of tasks.filter(task => task.partId !== 'sidewall')) {
      assert.notDeepEqual(task.colors, ['紫色']);
    }
    const draft = result.drafts.find(item => item.imageUrl === call.image);
    assertProtectedScope(call, draft);
    assert.equal(JSON.parse(call.fields.imageRoles).includes('DESIGN_REFERENCE'), false);
  }
});

test('a saved V4.148 N094 master still retries with the frozen original board in both transports', async () => {
  const result = await manualBatch({numberedRevision: 148, count: 1});
  assert.equal(result.calls.length, 1, result.messages.join('\n'));
  const [call] = result.calls;
  assertSuccessful(call);
  assert.equal(call.fields.referenceInputPolicy, 'visual-reference-v4139');
  assert.equal(call.outboundPrompt.split('\n', 1)[0], 'LOCKED_RULEBOOK R19');
  const plan = JSON.parse(call.fields.visualReferencePlan);
  const index = JSON.parse(call.fields.imageRoles).indexOf('DESIGN_REFERENCE');
  assert.equal(plan.sourceId, sourceId);
  assert.equal(plan.selection, 'manual');
  assert.ok(index > 0);
  assert.equal(await hash(call.files[index]), plan.boardSha256);

  for (const transport of ['prepare-direct', 'relay']) {
    const {response, route} = await sendMaster(call, transport);
    assert.equal(response.status, 200, await response.text());
    assert.equal(route.outbound.length, transport === 'relay' ? 1 : 0);
    if (transport === 'relay') {
      assert.equal(route.outbound[0].prompt.split('\n', 1)[0], 'LOCKED_RULEBOOK R19');
      assert.equal(await hash(route.outbound[0].body.getAll('image[]')[index]), plan.boardSha256);
    }

    const attemptedNew = await sendMaster(call, transport, {
      clientBuild: 'V4.149',
      masterRequestKind: 'new',
    });
    assert.equal(attemptedNew.response.status, 400);
    assert.match((await attemptedNew.response.json()).error, /手选参考.*不能附完整参考图/);
    assert.equal(attemptedNew.route.outbound.length, 0);
  }
});

test('the analysis-only change applies to another manual board while automatic and free modes keep their contracts', async () => {
  const originals = makeOriginals();
  const originalPartMap = changeDesignScope(undefined, 'positions', {
    version: 1, flow: 'position-materials-v4138', rows: [{position: 'upper', material: 'leather'}],
  });
  for (const mode of ['N087', 'auto', 'free']) {
    const result = await manualBatch({count: 1, originals, originalPartMap, intent: replaceReferenceChoice('', mode)});
    assert.equal(result.calls.length, 1, result.messages.join('\n'));
    const [call] = result.calls;
    assertSuccessful(call);
    const roles = JSON.parse(call.fields.imageRoles);
    assert.equal(roles[0], 'ORIGINAL_LEFT_OUTER');
    if (mode === 'auto') {
      assert.equal(call.fields.referenceInputPolicy, 'visual-reference-v4139');
      const index = roles.indexOf('DESIGN_REFERENCE');
      const selected = JSON.parse(call.fields.visualReferencePlan);
      assert.ok(index > 0);
      assert.equal(await hash(call.outbound.getAll('image[]')[index]), selected.boardSha256);
      continue;
    }
    assert.equal(call.fields.referenceInputPolicy, 'relationship-only-v482');
    assert.equal(roles.includes('DESIGN_REFERENCE'), false);
    assert.equal(result.referenceReads.length, 0);
    if (mode === 'N087') {
      assert.equal(result.drafts[0].referenceImagePlan.sourceId, mode);
      assert.equal(result.drafts[0].referenceImagePlan.selection, 'manual');
    } else {
      assert.equal(result.drafts[0].referenceImagePlan, undefined);
    }
  }
});
