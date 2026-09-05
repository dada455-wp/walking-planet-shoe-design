import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import * as views from '../lib/design-views.ts';

const originals = () => views.originalViews.map(view => ({ viewId: view.id, file: `file:${view.id}` }));

test('five upload roles differ from five output roles and inner has no original target', () => {
  assert.deepEqual(views.originalViews.map(v => v.id), ['left_outer', 'right_outer', 'pair_heels', 'pair_45', 'pair_top']);
  assert.deepEqual(views.finishedViews.map(v => v.id), ['left_outer', 'left_inner', 'pair_heels', 'pair_45', 'pair_top']);
  assert.equal(views.finishedViews[1].originalId, null);
  assert.equal(views.finishedViews[3].originalId, 'pair_45');
  assert.equal(views.finishedViews[4].originalId, 'pair_top');
});

test('legacy left-inner upload is preserved, not relabeled right-outer or accepted', () => {
  const legacy = originals().map(({ file }) => ({ file }));
  const before = JSON.stringify(legacy);
  assert.equal(views.uploadedViewId(legacy[1], 1), 'left_inner');
  assert.equal(views.validOriginalSet(legacy), false);
  assert.throws(() => views.snapshotOriginals(legacy), /旧版第二张为左内侧/);
  assert.equal(JSON.stringify(legacy), before);
  legacy[1] = originals()[1];
  assert.equal(views.validOriginalSet(legacy), true);
});

test('swapped top and 45-degree input roles are rejected before generation', () => {
  const swapped = originals();
  [swapped[3], swapped[4]] = [swapped[4], swapped[3]];
  assert.equal(views.validOriginalSet(swapped), false);
  assert.throws(() => views.snapshotOriginals(swapped));
});

test('each draft snapshot survives later upload replacement/removal', () => {
  const uploaded = originals();
  const snapshot = views.snapshotOriginals(uploaded);
  uploaded[0].file = 'different-shoe';
  uploaded[1] = undefined;
  assert.equal(snapshot[0].file, 'file:left_outer');
  assert.equal(snapshot[1].file, 'file:right_outer');
  assert.equal(views.validOriginalSet(snapshot), true);
});

test('all originals are retained in master, derived views and selected-image repairs', () => {
  for (const mode of ['master', 'view', 'modify', 'repair']) {
    const plan = views.planDesignImages(mode, originals(), 'master', 'current');
    assert.deepEqual(plan.files.slice(-5), originals().map(v => v.file));
    const roles = JSON.parse(plan.fields.imageRoles);
    assert.equal(roles.length, plan.files.length);
    assert.equal(plan.files.length, mode === 'master' ? 5 : mode === 'view' ? 6 : 7);
    assert.match(views.validateViewRequest(plan.fields.referenceVersion, mode, 'left_outer', plan.fields.imageRoles, plan.files.length), /ORIGINAL_RIGHT_OUTER/);
  }
});

test('missing current image cannot be replaced by an outer master during repair', () => {
  assert.throws(() => views.planDesignImages('modify', originals(), 'master'), /尚未生成/);
  assert.throws(() => views.planDesignImages('view', originals()), /缺少本款/);
});

test('old clients, role mismatch, truncation and right-outer output fail closed', () => {
  const plan = views.planDesignImages('view', originals(), 'master');
  assert.throws(() => views.validateViewRequest('', 'view', 'left_inner', plan.fields.imageRoles, 6), /旧版角度协议/);
  assert.throws(() => views.validateViewRequest(plan.fields.referenceVersion, 'view', 'right_outer', plan.fields.imageRoles, 6), /不是本组/);
  assert.throws(() => views.validateViewRequest(plan.fields.referenceVersion, 'view', 'left_inner', plan.fields.imageRoles, 5), /不匹配/);
  assert.throws(() => views.validateViewRequest(plan.fields.referenceVersion, 'master', 'pair_45', plan.fields.imageRoles, 6), /角度无效/);
  const reversed = JSON.stringify(JSON.parse(plan.fields.imageRoles).reverse());
  assert.throws(() => views.validateViewRequest(plan.fields.referenceVersion, 'view', 'left_inner', reversed, 6), /不匹配/);
});

test('inner contract honestly declares missing direct original and protects inner panels', () => {
  const prompt = views.targetViewContract('left_inner', 'view');
  assert.match(prompt, /NO direct ORIGINAL_LEFT_INNER/);
  assert.match(prompt, /NEVER a left-inner base/);
  assert.match(prompt, /ORIGINAL_PAIR_45, ORIGINAL_PAIR_TOP and ORIGINAL_PAIR_HEELS/);
  assert.match(prompt, /Preserve original medial-side panel colors/);
  assert.match(prompt, /toe\/heel continuity/);
  assert.match(views.targetViewContract('left_inner', 'modify'), /Preserve CURRENT_TARGET framing/);
});

test('45 degree and top respect occlusion, original pair arrangement and visible outer mapping', () => {
  const pair = views.targetViewContract('pair_45', 'view');
  assert.match(pair, /ORIGINAL_PAIR_45/);
  assert.match(pair, /Do NOT force a right-outer\/left-inner arrangement/);
  assert.match(pair, /LEFT OUTER, RIGHT INNER and a sliver of RIGHT OUTER/);
  assert.match(pair, /occluded design stays occluded/);
  const top = views.targetViewContract('pair_top', 'modify');
  assert.match(top, /ORIGINAL_PAIR_TOP/);
  assert.match(top, /BOTH medial-side main panels, tongues, lining and soles unchanged/);
  assert.match(top, /never flatten or wrap an outer graphic/);
});

// Actual route transport with a fake relay: no production API calls or image fees.
globalThis.__shoeViews = views;
let source = readFileSync(new URL('../app/api/design/route.ts', import.meta.url), 'utf8');
source = source.replace("import { requireInternalUser } from '@/lib/internal-auth';", 'const requireInternalUser = async () => globalThis.__shoeAuthDenied ? {response: Response.json({error:"denied"},{status:403})} : {};');
source = source.replace("import { targetViewContract, validateViewRequest, type FinishedViewId, type ImageMode } from '@/lib/design-views';", 'const {targetViewContract,validateViewRequest} = globalThis.__shoeViews;');
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
const route = await import('data:text/javascript;base64,' + Buffer.from(compiled).toString('base64'));
const makeRequest = (mode, target, override = {}) => {
  const photoFiles = views.originalViews.map(v => ({ viewId: v.id, file: new File([v.id], v.id + '.png', { type: 'image/png' }) }));
  const plan = views.planDesignImages(mode, photoFiles, new File(['master'], 'master.png'), new File(['current'], 'current.png'));
  const body = new FormData();
  Object.entries({ ...plan.fields, mode, targetView: target, angle: views.finishedViews.find(v => v.id === target)?.label || target, theme: '测试主题', dna: '保持主稿', relayBaseUrl: 'https://relay.example/v1', relayApiKey: 'test-only', ...override }).forEach(([k,v]) => body.append(k, v));
  plan.files.forEach(file => body.append('images', file));
  return new Request('https://site.test/api/design', { method: 'POST', body });
};

test('actual route forwards every original with explicit roles for all output views and repairs', async () => {
  const saved = globalThis.fetch;
  const sent = [];
  globalThis.fetch = async (_url, init) => {
    sent.push(init.body);
    return Response.json({ data: [{ b64_json: 'fixture' }] });
  };
  try {
    for (const target of views.finishedViews.map(v => v.id)) {
      for (const mode of ['view', 'modify']) {
        const response = await route.POST(makeRequest(mode, target));
        assert.equal(response.status, 200, await response.clone().text());
        const outbound = sent.at(-1);
        const files = outbound.getAll('image[]');
        assert.equal(files.length, mode === 'view' ? 6 : 7);
        assert.deepEqual(files.slice(-5).map(f => f.name), views.originalViews.map(v => v.id + '.png'));
        assert.match(outbound.get('prompt'), /IMAGE ROLE MANIFEST/);
        assert.match(outbound.get('prompt'), /Production is a prerequisite/);
        assert.match(outbound.get('prompt'), /pending physical samples/);
        assert.match(outbound.get('prompt'), /not proof of manufacturability/);
        assert.match(outbound.get('prompt'), /BOTH INNER\/MEDIAL main side panels/);
        if (target === 'left_inner') assert.match(outbound.get('prompt'), /NO direct ORIGINAL_LEFT_INNER/);
        if (mode === 'modify') assert.match(outbound.get('prompt'), /CURRENT_TARGET is the one selected/);
      }
    }
    assert.equal((await route.POST(makeRequest('master', 'left_outer'))).status, 200);
    assert.equal(sent.at(-1).getAll('image[]').length, 5);
  } finally { globalThis.fetch = saved; }
});

test('route rejects stale/unlabeled clients before contacting the image relay and retains auth', async () => {
  const saved = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async () => { calls++; throw new Error('must not call'); };
  try {
    assert.equal((await route.POST(makeRequest('view', 'left_inner', { referenceVersion: '' }))).status, 409);
    assert.equal((await route.POST(makeRequest('view', 'left_inner', { imageRoles: '[]' }))).status, 409);
    assert.equal((await route.POST(makeRequest('view', 'right_outer'))).status, 409);
    globalThis.__shoeAuthDenied = true;
    assert.equal((await route.POST(makeRequest('view', 'left_inner'))).status, 403);
    assert.equal(calls, 0);
  } finally { globalThis.fetch = saved; globalThis.__shoeAuthDenied = false; }
});
