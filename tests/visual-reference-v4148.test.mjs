import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {compileFunction} from 'node:vm';
import ts from 'typescript';
import * as referencePolicy from '../lib/visual-reference-policy.ts';
import {changeDesignScope} from '../lib/position-design.ts';
import {encodePartMask} from '../lib/part-mask.ts';
import {createRouteFixture, makeOriginals, workflow} from './helpers/design-workflow-fixture.mjs';

const revision = 148;
const defaults = {
  numberedRevision: revision,
  count: 1,
  seed: 184,
  materials: [],
  surfaces: [],
  uiDefaults: true,
  uiLaceTreatment: 'original',
  automaticDesignMix: false,
  closureSystem: 'quicklace',
};
const hash = async file => createHash('sha256').update(Buffer.from(await file.arrayBuffer())).digest('hex');
const board = id => referencePolicy.visualReferenceChoices.find(choice => choice.ids.includes(id));
const select = (id, text = '') => referencePolicy.replaceReferenceChoice(text, id);

function positions(rows, options = {}) {
  return workflow({
    ...defaults,
    originalPartMap: changeDesignScope(undefined, 'positions', {version: 1, flow: 'position-materials-v4138', rows}),
    ...options,
  });
}

function rectangle(x0, y0, x1, y1) {
  const width = 40, height = 30;
  const pixels = new Uint8Array(width * height);
  for (let y = y0; y < y1; y++) {
    pixels.fill(1, y * width + x0, y * width + x1);
  }
  return encodePartMask(pixels, width, height);
}

async function drawn(options = {}) {
  const originals = options.originals || makeOriginals();
  const sourceHash = await hash(originals[0].file);
  const parts = [
    {id: 'rear-film', name: '独立后跟薄膜', surface: 'heel', material: 'film', mask: rectangle(25, 4, 37, 14)},
    {id: 'rubber-wall', name: '非接地橡胶侧墙', surface: 'sidewall', material: 'rubber', mask: rectangle(3, 16, 37, 22)},
  ].map((part, index) => ({
    ...part, kind: 'surface', points: [], regionLabel: String(index + 1),
    confirmed: true, selected: true, designMode: 'linked', designGroup: '整体',
  }));
  parts.push({
    id: 'ground', name: '接地底齿', kind: 'outsole', surface: 'sidewall',
    material: 'unknown', selected: false, points: [], mask: rectangle(3, 23, 37, 28),
  });
  return workflow({
    ...defaults,
    originals,
    originalPartMap: {version: 2, flow: 'drawn-regions-v4127', viewId: 'left_outer', width: 40, height: 30, sourceHash, parts},
    ...options,
  });
}

function assertSuccessful(call) {
  assert.equal(call.prepareStatus, 200, JSON.stringify(call.prepared));
  assert.equal(call.relayStatus, 200, JSON.stringify(call.relayRecords));
  assert.equal(call.outboundPrompt, call.prompt);
  assert.equal(call.networkRequests.length, 1);
}

async function assertReference(result, call, id, originals, manual = true) {
  assertSuccessful(call);
  assert.equal(call.fields.clientBuild, 'V4.' + revision);
  assert.equal(call.outboundPrompt.split('\n', 1)[0], 'LOCKED_RULEBOOK R19');
  const selected = board(id);
  assert.ok(selected, id + ' must exist in the visible catalog');
  const plan = JSON.parse(call.fields.visualReferencePlan);
  assert.equal(plan.selection, manual ? 'manual' : undefined);
  assert.equal(plan.sourceId, id);
  assert.equal(plan.sourceSha256, selected.sha256);
  assert.equal(plan.url, selected.url);
  const roles = JSON.parse(call.fields.imageRoles);
  const index = roles.indexOf('DESIGN_REFERENCE');
  assert.equal(roles[0], 'ORIGINAL_LEFT_OUTER');
  assert.ok(index > 0);
  assert.equal(roles.filter(role => role === 'DESIGN_REFERENCE').length, 1);
  const outbound = call.outbound.getAll('image[]');
  assert.equal(await hash(call.files[0]), await hash(originals[0].file));
  assert.equal(await hash(outbound[0]), call.fields.targetOriginalHash);
  assert.equal(await hash(call.files[index]), plan.boardSha256);
  assert.equal(await hash(outbound[index]), plan.boardSha256);
  assert.ok(result.referenceReads.some(entry => entry.plan?.boardSha256 === plan.boardSha256));
  const instruction = manual ? 'MANUAL_VISUAL_REFERENCE_V1' : 'VISUAL_REFERENCE_V1';
  assert.equal(call.outboundPrompt.split(instruction).length, 2);
  if (manual) {
    assert.ok(call.outboundPrompt.includes('手选参考=' + id));
    assert.ok(result.drafts.every(draft => draft.designHypothesis?.manualReferenceAdaptation?.sourceId === id));
  }
  assert.match(call.outboundPrompt, /ORIGINAL_LEFT_OUTER是唯一待定制实鞋/);
  return plan;
}

async function send(call, transport, fields = {}) {
  const route = createRouteFixture();
  const body = new FormData();
  const requestFields = {
    ...call.fields, ...fields, transport, imageCount: String(call.files.length),
    relayBaseUrl: 'https://fixture.invalid/v1', relayApiKey: 'fixture',
  };
  for (const [key, value] of Object.entries(requestFields)) body.append(key, String(value));
  for (const file of call.files) body.append('images', file);
  const response = await route.POST(new Request('https://fixture.invalid/api/design', {method: 'POST', body}));
  return {response, route};
}

const jsx = (type, props) => ({type, props});
function walkPicker(node, out = []) {
  if (Array.isArray(node)) {
    for (const child of node) walkPicker(child, out);
  } else if (node && typeof node === 'object') {
    out.push(node);
    walkPicker(node.props?.children, out);
  }
  return out;
}

function mountPicker() {
  const source = readFileSync(new URL('../components/visual-reference-picker.tsx', import.meta.url), 'utf8');
  const compiled = ts.transpileModule(source, {
    compilerOptions: {module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022},
  }).outputText;
  const values = [];
  let cursor = 0;
  let intent = '保留原鞋标识';
  const useState = initial => {
    const index = cursor++;
    if (!(index in values)) values[index] = initial;
    return [values[index], update => { values[index] = typeof update === 'function' ? update(values[index]) : update; }];
  };
  const imports = {
    react: {useState},
    'react/jsx-runtime': {jsx, jsxs: jsx, Fragment: 'fragment'},
    '../lib/visual-reference-policy': referencePolicy,
  };
  const exports = {};
  compileFunction(compiled, ['exports', 'require'])(exports, name => {
    assert.ok(imports[name], 'unexpected picker dependency ' + name);
    return imports[name];
  });
  return {
    render() {
      cursor = 0;
      return walkPicker(exports.VisualReferencePicker({intent, onChange: value => { intent = value; }}));
    },
    get intent() { return intent; },
  };
}

test('the actual picker keeps one selected board and preserves the written design requirement', () => {
  const picker = mountPicker();
  const mode = () => picker.render().find(node => node.props?.['aria-label'] === '参考方式');
  mode().props.onChange({target: {value: 'selected'}});
  const search = () => picker.render().find(node => node.props?.['aria-label'] === '搜索参考');
  for (const id of ['N083', 'N087', 'N084']) {
    search().props.onChange({target: {value: id}});
    const choice = picker.render().find(node => node.type === 'button' &&
      walkPicker(node.props.children).some(child => child.type === 'img' && child.props.src === board(id).url));
    assert.ok(choice, 'actual picker must offer ' + id);
    choice.props.onClick();
    assert.equal(referencePolicy.referenceChoice(picker.intent), id);
    assert.equal(referencePolicy.referenceIntentText(picker.intent), '保留原鞋标识');
    assert.equal((picker.intent.match(/【构图参考:/g) || []).length, 1);
  }
  assert.equal(mode().props.value, 'selected');
});

test('N083 can supply its surface and color relationship to authorized materials without authorizing the source rope', async () => {
  const originals = makeOriginals();
  const result = await positions([
    {position: 'upper', material: 'composite'},
    {position: 'sidewall', material: 'foam'},
  ], {originals, intent: select('N083')});
  assert.equal(result.calls.length, 1, result.messages.join('\n'));
  const [call] = result.calls;
  const selected = await assertReference(result, call, 'N083', originals);
  assert.equal(call.fields.laceTreatment, 'original');
  assert.equal(JSON.parse(call.fields.designSurfaceSelection).includes('laces'), false);
  const plan = JSON.parse(call.fields.positionExecutionPlan);
  assert.deepEqual(plan.regions.map(({partId, material}) => [partId, material]), [
    ['upper', 'composite'], ['sidewall', 'foam'],
  ]);
  assert.match(call.outboundPrompt, /接地外底/);
  const colors = referencePolicy.selectedReferencePalette(selected).colors.split('、');
  assert.deepEqual(plan.regions.map(task => task.colors), [colors, colors]);
  assert.ok(colors.every(color => call.outboundPrompt.includes(color)));
  assert.equal(result.drafts[0].designHypothesis.manualReferenceAdaptation.sourceMethodRetained, false);
});

test('N087 stays selected throughout a batch when the target has only a leather upper design position', async () => {
  const originals = makeOriginals();
  const result = await positions([{position: 'upper', material: 'leather'}], {
    originals, count: 3, intent: select('N087'),
  });
  assert.equal(result.calls.length, 3, result.messages.join('\n'));
  const hashes = new Set();
  for (const call of result.calls) {
    const selected = await assertReference(result, call, 'N087', originals);
    hashes.add(selected.boardSha256);
    const plan = JSON.parse(call.fields.positionExecutionPlan);
    assert.deepEqual(plan.regions.map(({partId, material}) => [partId, material]), [['upper', 'leather']]);
    assert.equal(JSON.parse(call.fields.designSurfaceSelection).includes('sidewall'), false);
    assert.deepEqual(plan.regions[0].colors, referencePolicy.selectedReferencePalette(selected).colors.split('、'));
  }
  assert.equal(hashes.size, 1);
  for (const draft of result.drafts) {
    assert.match(draft.designHypothesis.manualReferenceAdaptation.mainRegion, /鞋面|前掌|中腰|后腰/);
  }
});

test('N084 uses the actual drawn rear and rubber sidewall, keeping outsole and unselected regions protected', async () => {
  const originals = makeOriginals();
  const result = await drawn({originals, intent: select('N084')});
  assert.equal(result.calls.length, 1, result.messages.join('\n'));
  const [call] = result.calls;
  const selected = await assertReference(result, call, 'N084', originals);
  const map = JSON.parse(call.fields.originalPartMap);
  assert.equal(map.parts.find(part => part.id === 'ground').selected, false);
  assert.equal(call.outbound.has('mask'), true);
  const plan = JSON.parse(call.fields.partExecutionPlan);
  assert.deepEqual(plan.regions.map(({partId, material}) => [partId, material]), [
    ['rear-film', 'film'], ['rubber-wall', 'rubber'],
  ]);
  assert.equal(call.fields.laceTreatment, 'original');
  assert.equal(call.fields.logoTreatment, 'original');
  const colors = referencePolicy.selectedReferencePalette(selected).colors.split('、');
  assert.deepEqual(plan.regions.map(task => task.colors), [colors, colors]);
  assert.match(result.drafts[0].designHypothesis.manualReferenceAdaptation.mainRegion, /后跟|侧墙|中底/);
  // This verified source has a warm pink detail small enough to miss in a dominant-color sample.
  assert.ok(colors.includes('#CDB7B0'));
  assert.ok(call.outboundPrompt.includes('#CDB7B0'));
});

test('automatic and free reference modes retain their respective board and image contracts', async () => {
  const originals = makeOriginals();
  const rows = [{position: 'upper', material: 'leather'}];
  const auto = await positions(rows, {originals, intent: select('auto')});
  assert.equal(auto.calls.length, 1, auto.messages.join('\n'));
  const autoId = JSON.parse(auto.calls[0].fields.visualReferencePlan).sourceId;
  await assertReference(auto, auto.calls[0], autoId, originals, false);

  const free = await positions(rows, {originals, intent: select('free')});
  assert.equal(free.calls.length, 1, free.messages.join('\n'));
  const [call] = free.calls;
  assertSuccessful(call);
  assert.equal(call.fields.referenceInputPolicy, 'relationship-only-v482');
  assert.equal(call.fields.visualReferencePlan, undefined);
  assert.equal(JSON.parse(call.fields.imageRoles).includes('DESIGN_REFERENCE'), false);
  assert.equal(free.referenceReads.length, 0);
  assert.equal(await hash(call.outbound.getAll('image[]')[0]), await hash(originals[0].file));
});

test('a historical V4.147 master still retries with its saved board and R18 in both transports', async () => {
  const rows = [{position: 'upper', material: 'leather'}];
  const result = await positions(rows, {numberedRevision: 147, intent: select('auto')});
  assert.equal(result.calls.length, 1, result.messages.join('\n'));
  const [call] = result.calls;
  assertSuccessful(call);
  assert.equal(call.prompt.split('\n', 1)[0], 'LOCKED_RULEBOOK R18');
  const roles = JSON.parse(call.fields.imageRoles);
  const index = roles.indexOf('DESIGN_REFERENCE');
  assert.ok(index > 0);
  const frozen = JSON.parse(call.fields.visualReferencePlan);
  for (const transport of ['prepare-direct', 'relay']) {
    const {response, route} = await send(call, transport, {masterRequestKind: 'saved-retry'});
    assert.equal(response.status, 200, await response.text());
    assert.equal(route.outbound.length, transport === 'relay' ? 1 : 0);
    if (transport === 'relay') {
      assert.equal(route.outbound[0].prompt.split('\n', 1)[0], 'LOCKED_RULEBOOK R18');
      assert.equal(await hash(route.outbound[0].body.getAll('image[]')[index]), frozen.boardSha256);
    }
  }
});

test('the explicit sidewall color takes precedence only on that authorized position', async () => {
  const originals = makeOriginals();
  const result = await positions([
    {position: 'upper', material: 'leather'},
    {position: 'sidewall', material: 'rubber'},
  ], {originals, intent: select('N087', '非接地中底侧墙局部使用橙色喷色')});
  assert.equal(result.calls.length, 1, result.messages.join('\n'));
  const [call] = result.calls;
  const selected = await assertReference(result, call, 'N087', originals);
  const [upper, wall] = JSON.parse(call.fields.positionExecutionPlan).regions;
  assert.equal(wall.partId, 'sidewall');
  assert.deepEqual(wall.colors, ['橙色']);
  assert.match(wall.coverage, /局部/);
  assert.equal(upper.partId, 'upper');
  assert.deepEqual(upper.colors, referencePolicy.selectedReferencePalette(selected).colors.split('、'));
  assert.ok(call.outboundPrompt.includes('position:sidewall：材质=rubber'));
  assert.ok(call.outboundPrompt.includes('用色=橙色'));
});

test('a missing or corrupt hand-selected board stops before either transport', async () => {
  for (const response of [() => new Response('missing', {status: 404}), () => new Response('corrupt')]) {
    const reads = [];
    const result = await positions([{position: 'upper', material: 'leather'}], {
      intent: select('N087'),
      referenceBoardRead: async url => { reads.push(url); return response(); },
    });
    assert.deepEqual([...new Set(reads)], [board('N087').url]);
    assert.equal(result.calls.length, 0);
    assert.equal(result.networkRequests.length, 0);
    assert.ok(result.drafts.some(draft => draft.status === 'error' && /参考完成稿.*(?:读取失败|校验失败)/.test(draft.failureMessage)));
  }
});
