import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { compileFunction } from 'node:vm';
import ts from 'typescript';
import { designCreationMode } from '../lib/design-style-themes.ts';
import { workflow, plan, modules, makeOriginals } from './helpers/design-workflow-fixture.mjs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
function successful(state) {
  assert.equal(state.calls.length, 1, state.messages.join(';'));
  assert.equal(state.drafts[0].status, 'ready', state.messages.join(';'));
  assert.equal(state.calls[0].prepareStatus, 200);
  assert.equal(state.calls[0].relayStatus, 200);
  assert.equal(state.calls[0].prompt, state.calls[0].outboundPrompt);
  assert.equal(state.calls[0].fields.styleDirective, state.drafts[0].styleDirective);
  return { draft: state.drafts[0], call: state.calls[0], hypothesis: state.drafts[0].designHypothesis };
}
function functionSource(name) {
  const ast = ts.createSourceFile('page.tsx', read('app/page.tsx'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  let found;
  const visit = node => { if (ts.isFunctionDeclaration(node) && node.name?.text === name) found = node.getText(ast); ts.forEachChild(node, visit); };
  visit(ast); assert.ok(found, name); return found;
}

test('each batch mixes anchored lineage with open creative synthesis', () => {
  assert.deepEqual(Array.from({ length: 10 }, (_, index) => designCreationMode(index)), [
    'anchored', 'anchored', 'anchored', 'anchored', 'open',
    'anchored', 'anchored', 'anchored', 'anchored', 'open',
  ]);
  const page = read('app/page.tsx');
  const route = read('app/api/design/route.ts');
  assert.match(page, /模式=资料重组/);
  assert.match(page, /模式=开放演化/);
  assert.match(page, /只沿一个创意轴/);
  assert.match(route, /MASTER DESIGN TASK/);
});

// Replaces the old requirement to retain original-color space in every draft.
test('fixed color intent leaves compatible style and composition choices open', async () => {
  const candidates = plan({ intent: '只用蓝色', count: 24, includeEstablishedMethods: true });
  assert.ok(new Set(candidates.map(c => c.style.name)).size > 1);
  assert.ok(new Set(candidates.map(c => c.composition.key)).size > 1);
  for (const candidate of candidates) {
    assert.equal(candidate.color.colors, '蓝色');
    assert.equal(candidate.hypothesis.consistency.valid, true);
    assert.equal(candidate.hypothesis.intentContract.originalColorRole, 'open');
  }
  const { hypothesis, call } = successful(await workflow({ count: 1, intent: '只用蓝色' }));
  assert.deepEqual(hypothesis.intentContract.globalColors.requiredColors, ['blue']);
  assert.ok(call.prompt.includes('蓝色'));
});

test('finished work carries executable intervention grammar beyond a palette label', async () => {
  const { hypothesis, call } = successful(await workflow({ count: 1, intent: '只用蓝色，漫画体积，轮廓、阴影与高光' }));
  const surface = hypothesis.layers.filter(layer => layer.medium === 'surface');
  assert.ok(surface.length >= 3);
  assert.ok(surface.some(layer => layer.role === 'primary'));
  assert.ok(surface.some(layer => layer.dependsOn.some(id => id !== 'original')));
  assert.ok(surface.every(layer => layer.formKey && layer.craftKey && layer.resourceIds.length));
  for (const token of ['轮廓', '阴影', '高光']) assert.ok(call.prompt.includes(token), token);
  assert.match(call.prompt, /one readable composition/i);
});

test('sidewall and Logo roles respect independently selected areas and actions', async () => {
  const original = successful(await workflow({ count: 1, surfaces: ['midfoot', 'logo'], logo: 'original', materials: ['leather'] }));
  assert.deepEqual(original.draft.designSurfaceIds, ['midfoot']);
  assert.ok(!original.hypothesis.resources.some(resource => resource.id === 'logo-action'));
  const recolor = successful(await workflow({ count: 1, surfaces: ['midfoot', 'logo'], logo: 'recolor', materials: ['leather'] }));
  assert.ok(recolor.draft.designSurfaceIds.includes('logo'));
  assert.equal(recolor.hypothesis.resources.find(resource => resource.id === 'logo-action')?.evidence, 'permission-only');
  assert.match(recolor.call.prompt, /原轮廓|original outline/i);
  for (const options of [
    { materials: ['leather'], surfaces: ['sidewall'] },
    { materials: ['foam'], surfaces: ['midfoot'] },
  ]) {
    const denied = await workflow({ count: 1, intent: '中底侧墙改成蓝色', ...options });
    assert.equal(denied.calls.length, 0, denied.messages.join(';'));
    assert.match(denied.messages.join(';'), /授权|材料|实体面/);
  }
});

test('selected foam or rubber sidewall work remains conditional on actual source material', async () => {
  for (const material of ['foam', 'rubber']) {
    const { draft, hypothesis, call } = successful(await workflow({ count: 1, materials: [material], surfaces: ['sidewall'], intent: '只改中底侧墙，大面积改成蓝色' }));
    assert.deepEqual(draft.designSurfaceIds, ['sidewall']);
    assert.equal(hypothesis.intentContract.coverage, 'broad');
    assert.equal(hypothesis.resources.find(resource => resource.id === `material:${material}`)?.evidence, 'permission-only');
    assert.equal(hypothesis.resources.find(resource => resource.id === 'region:sidewall')?.evidence, 'needs-image-confirmation');
    assert.ok(hypothesis.layers.filter(layer => layer.medium === 'surface').every(layer => layer.conditional));
    assert.ok(hypothesis.layers.filter(layer => layer.medium === 'surface').every(layer => layer.resourceIds.every(id => !id.startsWith('region:') || id === 'region:sidewall')));
    assert.match(call.prompt, /visually verified|visually confirmed|原图确认/i);
    assert.match(call.prompt, /ground.outsole|ground-contact outsole|接地外底/i);
    assert.match(call.prompt, /exact region is selected.*material is visually verified.*compatible process/i);
    assert.match(call.prompt, /suitability is unknown.*keep that surface original/i);
    // This inherited global rule contradicted the real sidewall plan. A toe-only
    // rule is valid; a blanket leather-only gate for every surface is not.
    assert.doesNotMatch(call.prompt, /Broad recoloring is allowed only on a visually verified, selected closed leather\/synthetic-leather panel\./);
  }
  // Automatic coverage must identify the selected material rather than infer
  // foam from sidewall geometry. Compare both materials at three evidence levels.
  for (const material of ['rubber', 'foam']) for (const coverage of [undefined, 30, 8]) {
    const signal = coverage === undefined ? undefined : { colors: [{ hex: '#EEEEEE', percent: 80 }], brightness: .7, saturation: .1, contrast: .3,
      silhouette: { candidate: 'low_profile', edgeDensity: .15, aspectRatio: 2, upperCoverage: .5 },
      regions: [{ region: 'sidewall', coverage, edgeDensity: .15 }] };
    const { hypothesis, call } = successful(await workflow({ count: 1, materials: [material], surfaces: ['sidewall'], signal }));
    assert.deepEqual(hypothesis.resources.filter(resource => resource.kind === 'material-permission').map(resource => resource.id), [`material:${material}`]);
    const duty = call.prompt.split('本稿鞋帮职责=')[1]?.split('\n')[0];
    assert.ok(duty);
    assert.match(duty, material === 'rubber' ? /所选非接地橡胶/ : /所选泡棉/);
    assert.doesNotMatch(duty, material === 'rubber' ? /所选泡棉/ : /所选非接地橡胶/);
    assert.match(duty, /原图确认/);
    assert.match(duty, /工艺适配未知.*保持原样/);
    assert.match(duty, /禁止人为画厚/);
  }
});

test('full authorized recolor and local toe work retain different scopes without opening mesh', async () => {
  const full = successful(await workflow({ count: 1, intent: '全部可施工区域重新配色，不保留原色' }));
  assert.equal(full.hypothesis.intentContract.coverage, 'all-eligible');
  assert.equal(full.hypothesis.intentContract.originalColorRole, 'replace-selected');
  assert.ok(full.hypothesis.layers.some(layer => layer.id === 'replacement-field'));
  assert.equal(full.draft.designSurfaceIds.length, 6);
  assert.doesNotMatch(full.call.prompt, /Never wash every visible upper surface into one unified color/);
  const local = successful(await workflow({ count: 1, materials: ['leather'], surfaces: ['toe', 'midfoot'], intent: '只改鞋头，红色' }));
  assert.deepEqual(local.draft.designSurfaceIds, ['toe']);
  assert.ok(local.hypothesis.resources.filter(resource => resource.kind === 'region').every(resource => resource.surface === 'toe'));
  const mesh = await workflow({ count: 1, materials: ['mesh'], surfaces: ['toe'], intent: '鞋头整片改成红色' });
  assert.equal(mesh.calls.length, 0, mesh.messages.join(';'));
});

test('color hierarchy and mesh constraints reach the actual request without fixed reference quotas', async () => {
  const { hypothesis, call } = successful(await workflow({ count: 1, materials: ['leather', 'mesh'], surfaces: ['midfoot'], intent: '只用蓝色' }));
  assert.deepEqual(hypothesis.intentContract.globalColors.requiredColors, ['blue']);
  assert.equal(hypothesis.resources.find(resource => resource.id === 'material:mesh')?.evidence, 'permission-only');
  assert.match(call.prompt, /open mesh.*retain their base color.*small, low-coverage continuation/i);
  assert.match(call.prompt, /only.*composition reaches|when the composition reaches/i);
  assert.match(call.prompt, /面积.*命题|面积.*设计|area/i);
  assert.doesNotMatch(call.prompt, /必须保留原色空间|必须增加第二种强调色/);
  const noCanvas = await workflow({ count: 1, materials: ['mesh'], surfaces: ['midfoot'], intent: '只用蓝色' });
  assert.equal(noCanvas.calls.length, 0);
});

test('generation emits one current creative contract and a final source boundary through both transports', async () => {
  const { draft, call } = successful(await workflow({ count: 1, intent: '只改鞋头，红色' }));
  assert.equal(call.prompt.replace(/\r/g, '').split(draft.styleDirective.replace(/\r/g, '')).length - 1, 1);
  assert.equal((call.prompt.match(/MASTER DESIGN EXECUTION:/g) || []).length, 1);
  assert.equal((call.prompt.match(/SOURCE AND BUILD LOCKS:/g) || []).length, 1);
  assert.ok(call.prompt.indexOf('SOURCE AND BUILD LOCKS:') > call.prompt.indexOf('MASTER DESIGN EXECUTION:'));
  assert.deepEqual(JSON.parse(call.fields.designSurfaceSelection), ['toe']);
  assert.doesNotMatch(call.prompt, /COMPOSITION FREEDOM|CORE IMAGE BOUNDARIES|finalProtectedAreaLock/);
});

test('physical protection does not reopen unselected creative regions in the actual request', async () => {
  const { draft, hypothesis, call } = successful(await workflow({ count: 1, materials: ['leather'], surfaces: ['midfoot'], intent: '只用蓝色' }));
  assert.deepEqual(draft.designSurfaceIds, ['midfoot']);
  assert.ok(hypothesis.resources.filter(resource => resource.kind === 'region').every(resource => resource.surface === 'midfoot'));
  for (const token of ['tongue', 'collar', 'lining', 'heel pull', 'tread']) assert.ok(call.prompt.includes(token), token);
  const areaGuard = call.prompt.split('\n').find(line => line.startsWith('AREAS:'));
  assert.ok(areaGuard?.startsWith('AREAS: Change only [外侧中腰]; keep ['));
  for (const token of ['鞋头', '后跟', '非金属Logo', '鞋带']) assert.ok(areaGuard.includes(token), token);
  assert.equal(hypothesis.lace.role, 'preserved');
});

test('old draft retry sends its stored approved directive without recomputing creative choices', async () => {
  const state = await workflow({ count: 1, intent: '只用蓝色' });
  successful(state);
  const approved = 'LEGACY_APPROVED_PALETTE_AND_COMPOSITION_421';
  const draft = { ...structuredClone(state.drafts[0]), id: 'legacy', status: 'error', styleDirective: approved, originals: makeOriginals(), designSurfaceIds: ['midfoot'], views: Array(5).fill(undefined), imageUrl: undefined };
  let updated = draft; const calls = [];
  const context = { ...modules, serviceReady: true, upgradeFiveViewDraft: async value => value, libraryEntries: [],
    draftStyleDirective: state.actual.draftStyleDirective, runtimeDesignDna: state.actual.runtimeDesignDna,
    initialDesignSurfaceIds: [], creativeNonce: () => 'retry', deletedDraftIds: { current: new Set() },
    updateDraft: (_id, fn) => { updated = fn(updated); }, updateDraftDurably: async (_id, fn) => { updated = fn(updated); },
    callDesignApiWithGeometry: async (fields, files) => { calls.push({ fields, files }); return 'legacy-retry-image'; },
    setMessage: () => {}, classifyGenerationFailure: () => 'unknown',
  };
  const code = ts.transpileModule(functionSource('retryDraftMaster'), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
  const retry = compileFunction(code + '\nreturn retryDraftMaster;', Object.keys(context))(...Object.values(context));
  await retry(draft);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].fields.styleDirective, approved);
  assert.deepEqual(JSON.parse(calls[0].fields.designSurfaceSelection), ['midfoot']);
  assert.equal(updated.styleDirective, approved);
  assert.equal(updated.imageUrl, 'legacy-retry-image');
  assert.equal(updated.status, 'ready');
  assert.equal(state.actual.draftStyleDirective({ name: 'older', styleDirective: '' }).includes('older'), true);
});
