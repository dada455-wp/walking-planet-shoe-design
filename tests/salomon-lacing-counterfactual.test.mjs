import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { compileFunction } from 'node:vm';
import ts from 'typescript';
import { workflow, programs, programData, modules, createRouteFixture, makeOriginals, catalogs } from './helpers/design-workflow-fixture.mjs';

// Regression evidence: N016's rechecked independent fine closure + coarse
// cross-tongue overlay; S02/S08 instead show same-side cage tracing. Synthetic
// target bytes below exercise planning/transport, never judge generated pixels.
const bodyIntent = '本次鞋身主设计，鞋带仅作辅助。原黑细闭合系统保留，独立外层灰色粗圆绳通过实体骨架外缘的小环跨过鞋舌，不沿同侧骨架高低点串成锯齿。孔背安装由我负责，先完成概念设计，生产未验证。';
const source = (id) => {
  const result = programData.sourceMapping.find(item => item.sourceId === id);
  assert.ok(result, id);
  return result;
};
const sourceOptions = (id) => ({
  referencePrograms: programs.filter(item => source(id).programIds.includes(item.id)),
  sourceVariants: [source(id)],
  programOnly: true,
});
const assertSent = (state, count) => {
  assert.equal(state.calls.length, count, state.messages.join(';'));
  assert.equal(state.drafts.length, count);
  for (const call of state.calls) {
    assert.equal(call.prepareStatus, 200);
    assert.equal(call.relayStatus, 200);
    assert.equal(call.prompt, call.outboundPrompt);
  }
};
const painted = h => h.layers.filter(layer => layer.medium === 'surface');
const physical = h => h.layers.filter(layer => layer.medium === 'physical-lace');
function assertAttachmentSent(draft, call) {
  const attachment = draft.laceAttachment;
  assert.ok(attachment);
  assert.deepEqual(JSON.parse(call.fields.laceAttachment), attachment);
  assert.deepEqual(attachment, draft.designHypothesis.lace.attachment);
  assert.ok(call.prompt.includes('mode=' + attachment.mode));
  assert.ok(call.prompt.includes('role=' + attachment.role));
  assert.ok(call.prompt.includes(attachment.path.orderedAnchorIds.join(' → ')));
  for (const anchor of attachment.anchors) assert.ok(call.prompt.includes(anchor.id + '='));
}


// These initial regressions were independently red on released fed9321:
// all 5 N016 plans overrode body-first; all 5 N013 plans added a second lace;
// execution-key-only route changes did not participate in candidate selection.
test('this shoe body-first request keeps an executable surface primary while its N016 overlay stays subordinate', async () => {
  const state = await workflow({
    count: 5, seed: 7, intent: bodyIntent,
    designPriority: 'body-led', closureSystem: 'quicklace', lace: 'external-loops',
    materials: ['film', 'mesh', 'rubber'],
    ...sourceOptions('N016'),
  });
  assertSent(state, 5);
  for (const [index, draft] of state.drafts.entries()) {
    assertAttachmentSent(draft, state.calls[index]);
    const h = draft.designHypothesis;
    assert.equal(h.referenceVariant?.sourceId, 'N016');
    assert.equal(h.lace.role, 'support');
    const primary = painted(h).filter(layer => layer.role === 'primary');
    assert.ok(primary.length > 0, 'The surface needs an executable main layer after assigning supporting lacing');
    assert.ok(primary.every(layer => layer.formKey && layer.craftKey && layer.resourceIds.length));
    assert.ok(physical(h).length > 0, 'The requested external lace must not silently disappear');
    assert.ok(physical(h).every(layer => layer.role === 'support'));
    assert.equal(draft.laceTreatment, 'external-loops');
    assert.ok(draft.laceAttachment, 'A menu label is not an executable attachment contract');
    assert.deepEqual(draft.laceAttachment, h.lace.attachment);
    assert.equal(draft.laceAttachment.mode, 'small-loop-overlay');
  }
});

test('N013 original-hole gauge replacement does not turn into another lace, new holes, or wrap', async () => {
  const state = await workflow({
    count: 5, seed: 7,
    intent: '只用蓝色，沿原孔整条换粗圆绳，不增加孔位，不增加第二条鞋带。',
    designPriority: 'relationship-led', closureSystem: 'ordinary', lace: 'replace-gauge',
    ...sourceOptions('N013'),
  });
  assertSent(state, 5);
  for (const [index, draft] of state.drafts.entries()) {
    assertAttachmentSent(draft, state.calls[index]);
    assert.equal(draft.designHypothesis.referenceVariant?.sourceId, 'N013');
    assert.equal(draft.laceTreatment, 'replace-gauge');
    assert.ok(draft.laceAttachment, 'Gauge replacement must reach Draft as a real contract');
    assert.deepEqual(draft.laceAttachment, draft.designHypothesis.lace.attachment);
    assert.equal(draft.laceAttachment.mode, 'existing-hole-replacement');
    assert.equal(draft.laceAttachment.newHoles, 'none');
    assert.equal(draft.laceAttachment.path.independentEntity, 'replacement-A');
    assert.ok(!['double-existing', 'new-eyelets', 'forefoot-wrap'].includes(draft.laceTreatment));
    assert.deepEqual(draft.designHypothesis.intentContract.globalColors.requiredColors, ['blue']);
  }
});

test('actual execution identity participates in diversity when metadata cannot distinguish physical concepts', () => {
  const base = {
    primaryStyle: 'same', supportingStyles: [], compositionKey: 'same',
    visualFormKey: 'same', surfaceKey: 'same', referenceKey: 'same', colorKey: 'same',
    makingKey: 'same', symbolKey: 'same', logoRole: 'same', laceTreatment: 'external-loops',
    creationTrack: 'open', allowsColorOnly: false, linkedSurfaceCount: 2,
    coherenceScore: 10, coherenceValid: true,
  };
  const candidates = [
    { ...base, index: 0, coherenceKey: 'body-led:cross-tongue:small-loops' },
    { ...base, index: 1, coherenceKey: 'body-led:cross-tongue:small-loops' },
    { ...base, index: 2, coherenceKey: 'body-led:wrap:existing-eyelets' },
  ];
  const selected = modules.selectDesignGenomeCandidates(candidates, 2, 'structure-led', () => 0);
  assert.equal(new Set(selected.map(item => item.coherenceKey)).size, 2);
});

test('an available different physical path remains selectable after body identity is exhausted', () => {
  const base = {
    primaryStyle: 'same', supportingStyles: [], compositionKey: 'same',
    visualFormKey: 'same', surfaceKey: 'same', referenceKey: 'same', colorKey: 'same',
    makingKey: 'same', symbolKey: 'same', logoRole: 'same', laceTreatment: 'external-loops',
    creationTrack: 'open', allowsColorOnly: false, linkedSurfaceCount: 2,
    coherenceScore: 10, coherenceValid: true, bodyExecutionKey: 'same-real-body',
  };
  const candidates = [
    { ...base, index: 0, coherenceKey: 'body-path-a', closurePathKey: 'route-a' },
    { ...base, index: 1, coherenceKey: 'body-path-a', closurePathKey: 'route-a' },
    { ...base, index: 2, coherenceKey: 'body-path-b', closurePathKey: 'route-b' },
  ];
  const selected = modules.selectDesignGenomeCandidates(candidates, 2, 'structure-led', () => 0);
  assert.equal(new Set(selected.map(item => item.closurePathKey)).size, 2);
});

test('unknown installation remains a concept while invalid physical graph edges cannot pass as small loops', () => {
  const contract = modules.buildLaceAttachmentContract('external-loops', 'support', {
    originalSystem: 'quicklace', sourceIds: ['N016'],
  });
  const checked = modules.validateLaceAttachmentContract(contract);
  assert.equal(checked.valid, true);
  assert.equal(checked.productionReady, false);
  assert.ok(checked.unresolved.length);
  assert.equal(contract.originalClosure, 'preserved');
  assert.equal(contract.installation.backsideFixation, 'user-to-resolve');
  assert.ok(contract.anchors.every(a => a.evidence === 'target-check-required'));
  assert.equal(contract.path.hiddenRouting, 'unresolved-do-not-invent');
  assert.equal(contract.path.termination, 'unresolved-do-not-invent');
  const corruptions = [
    c => { c.path.topology = 'same-side-cage-trace'; },
    c => { c.anchors.forEach(a => { a.side = 'lateral'; }); },
    c => { c.anchors[0].position = 'low-cage-turn'; },
    c => { c.anchors[0].support = 'original-quick-guide'; },
    c => { c.anchors[0].support = 'bare-mesh'; },
    c => { c.anchors[0].support = 'brand'; },
    c => { c.anchors[0].support = 'sole'; },
    c => { c.anchors[0].kind = 'reinforced-metal-eyelet'; },
    c => { c.path.orderedAnchorIds = ['fabricated-anchor']; },
    c => { c.installation.durability = 'verified'; },
    c => { c.authorized = false; },
  ];
  for (const mutate of corruptions) {
    const copy = structuredClone(contract); mutate(copy);
    assert.equal(modules.validateLaceAttachmentContract(copy).valid, false, JSON.stringify(copy));
  }
});

test('N013 automatic physical variants also obey original-hole replacement evidence', async () => {
  const state = await workflow({
    count: 12, seed: 17, intent: '只用蓝色',
    designPriority: 'relationship-led', closureSystem: 'ordinary', lace: 'automatic',
    ...sourceOptions('N013'),
  });
  assertSent(state, 12);
  let replacements = 0;
  for (const draft of state.drafts) {
    const h = draft.designHypothesis;
    if (h.referenceVariant?.sourceId !== 'N013' || !h.referenceProgram?.grammar.some(layer => layer.medium === 'physical' && layer.supported !== false)) continue;
    assert.equal(draft.laceTreatment, 'replace-gauge', 'A source showing one replaced lace cannot authorize overlay actions');
    assert.equal(draft.laceAttachment?.newHoles, 'none');
    assert.equal(draft.laceAttachment?.path.independentEntity, 'replacement-A');
    replacements++;
  }
  assert.ok(replacements > 0, 'The genuine N013 replacement route must remain reachable');
});

test('known incompatible gauge replacement replans a complete surface design before the request', async () => {
  const state = await workflow({
    count: 4, seed: 7, intent: '原细快速闭合系统保留，鞋身做丰富设计',
    closureSystem: 'quicklace', designPriority: 'lace-led', lace: 'replace-gauge',
  });
  assertSent(state, 4);
  for (const draft of state.drafts) {
    const h = draft.designHypothesis;
    assert.equal(draft.laceTreatment, 'original');
    assert.equal(physical(h).length, 0);
    assert.ok(painted(h).some(layer => layer.role === 'primary' && layer.formKey && layer.craftKey));
    assert.notEqual(h.lace.role, 'primary');
    assert.equal(draft.laceAttachment, undefined);
  }
  const laceOnly = await workflow({
    count: 1, seed: 7, surfaces: [], closureSystem: 'quicklace',
    designPriority: 'lace-led', lace: 'replace-gauge',
  });
  assert.equal(laceOnly.calls.length, 0, 'No authorized surface exists to replan an incompatible lace-only task');
  assert.ok(laceOnly.messages.some(Boolean));
});

test('API enforces the transmitted attachment graph before either transport can call a model', async () => {
  const state = await workflow({count: 1, seed: 7, designPriority: 'body-led', closureSystem: 'quicklace', lace: 'external-loops', intent: bodyIntent});
  assertSent(state, 1);
  const seed = state.calls[0], original = state.drafts[0].laceAttachment;
  assertAttachmentSent(state.drafts[0], seed);
  const invalid = [
    c => { c.path.topology = 'same-side-cage-trace'; },
    c => { c.anchors[0].kind = 'reinforced-metal-eyelet'; },
    c => { c.anchors[0].support = 'original-quick-guide'; },
    c => { c.path.orderedAnchorIds.push('not-defined'); },
    c => { c.installation.output = 'production-ready'; },
  ];
  for (const mutate of invalid) for (const transport of ['prepare-direct', 'relay']) {
    const altered = structuredClone(original); mutate(altered);
    const route = createRouteFixture(), body = new FormData();
    for (const [key, value] of Object.entries({...seed.fields, transport,
      laceAttachment: JSON.stringify(altered), imageCount: String(seed.files.length),
      relayBaseUrl: 'https://fixture.invalid/v1', relayApiKey: 'fixture'})) body.append(key, String(value));
    for (const file of seed.files) body.append('images', file);
    const response = await route.POST(new Request('https://fixture.invalid/api/design', {method: 'POST', body}));
    assert.equal(response.status, 400, await response.clone().text());
    assert.equal(route.outbound.length, 0);
  }
});

test('N016 full surface and overlay collaboration compiles distinct dependent carriers with real source provenance', async () => {
  const n016 = source('N016');
  const options = {
    count: 6, seed: 43, intent: '鞋身主设计，丰富表达，只用蓝色，鞋带辅助',
    designPriority: 'body-led', closureSystem: 'quicklace', lace: 'external-loops',
    materials: ['film', 'mesh', 'rubber'],
    referencePrograms: programs.filter(item => item.id === 'overlaid-route-surface-coupling'),
    sourceVariants: [n016], programOnly: true,
  };
  const state = await workflow(options);
  assertSent(state, 6);
  let structural = 0, sidewall = 0;
  for (const [index, draft] of state.drafts.entries()) {
    const h = draft.designHypothesis;
    assertAttachmentSent(draft, state.calls[index]);
    assert.equal(h.referenceVariant.sha256, '2737aac7fb131f6e6b8848826b528b5f1041bf1750b24aa80ea04ba240542d6c');
    assert.equal(h.lace.attachment.sourceIds.includes('N016'), true);
    assert.deepEqual(h.intentContract.globalColors.requiredColors, ['blue']);
    const main = painted(h).find(layer => layer.role === 'primary');
    assert.ok(main?.formKey && main.craftKey);
    for (const layer of physical(h)) assert.ok(layer.dependsOn.includes(main.id));
    for (const layer of painted(h)) {
      if (layer.id === 'program:body-structural-reading') {
        structural++;
        assert.equal(layer.formKey, 'structural-contour-reading');
        assert.ok(layer.resourceIds.every(id => id !== 'region:sidewall'));
        assert.ok(layer.dependsOn.includes(main.id));
      }
      if (layer.id === 'program:body-low-field-response') {
        sidewall++;
        assert.deepEqual(layer.resourceIds, ['region:sidewall']);
        assert.ok(layer.dependsOn.includes(main.id));
      }
    }
  }
  assert.ok(structural > 0 && sidewall > 0, 'Actual source-specific supporting grammar must be reachable, not merely written in data');
  const ablated = structuredClone(n016);
  for (const binding of ablated.programBindings) delete binding.additionalGrammar;
  const control = await workflow({...options, sourceVariants: [ablated]});
  assertSent(control, 6);
  assert.ok(control.drafts.every(draft => !draft.designHypothesis.layers.some(layer => ['program:body-structural-reading', 'program:body-low-field-response'].includes(layer.id))));
});

test('body-led is task-specific while an explicit ordinary-lace leading concept remains executable', async () => {
  const common = {count: 4, seed: 19, closureSystem: 'ordinary', lace: 'replace-gauge', ...sourceOptions('N013')};
  const leading = await workflow({...common, designPriority: 'lace-led', intent: '粗绳是主角，鞋身配合，只用蓝色'});
  const supporting = await workflow({...common, designPriority: 'body-led', intent: '鞋身主设计，鞋带辅助，只用蓝色'});
  assertSent(leading, 4); assertSent(supporting, 4);
  assert.ok(leading.drafts.every(draft => draft.designHypothesis.lace.role === 'primary'));
  assert.ok(supporting.drafts.every(draft => draft.designHypothesis.lace.role === 'support'));
  assert.ok(supporting.drafts.every(draft => painted(draft.designHypothesis).some(layer => layer.role === 'primary')));
});

test('a body-priority plan does not paint every authorized region merely to describe supporting roles', async () => {
  const state = await workflow({count: 6, seed: 31, intent: '局部设计，丰富表达，鞋身主设计，鞋带保持原样', designPriority: 'body-led', lace: 'original', referencePrograms: [], sourceVariants: [], sources: []});
  assertSent(state, 6);
  for (const draft of state.drafts) {
    const h = draft.designHypothesis;
    const executed = new Set(painted(h).flatMap(layer => layer.resourceIds));
    for (const role of h.bodyPlan.resourceRoles) assert.ok(executed.has(role.resourceId), 'An unused authorized surface cannot be narrated as executed: ' + role.resourceId);
    assert.equal(h.intentContract.coverage, 'local');
  }
});

test('negated visual roles cannot reverse the requested main subject', async () => {
  for (const [intent, expected] of [
    ['不要让鞋带当主角，只用蓝色', 'support'],
    ['不要以鞋身为主，鞋带作为主角，只用蓝色', 'primary'],
  ]) {
    const state = await workflow({count: 3, seed: 21, intent, lace: 'replace-gauge', closureSystem: 'ordinary', ...sourceOptions('N013')});
    assertSent(state, 3);
    assert.ok(state.drafts.every(draft => draft.designHypothesis.lace.role === expected));
  }
});

test('an explicit current-shoe closure statement constrains execution while a brand or reference name cannot invent anatomy', async () => {
  const known = await workflow({count: 2, seed: 7, intent: '原鞋是Quicklace快速系带，原系统完整保留。希望换粗圆绳', closureSystem: 'unknown', lace: 'replace-gauge'});
  assertSent(known, 2);
  assert.ok(known.drafts.every(draft => draft.laceTreatment === 'original'));
  for (const intent of ['萨罗蒙蓝色设计', '参考N016的表面关系']) {
    const unknown = await workflow({count: 1, seed: 7, intent, closureSystem: 'unknown', lace: 'external-loops'});
    assertSent(unknown, 1);
    assert.equal(unknown.drafts[0].laceAttachment.originalSystem, 'unknown');
    assert.ok(unknown.drafts[0].laceAttachment.anchors.every(anchor => anchor.evidence === 'target-check-required'));
  }
});

test('full permitted coverage and rich body expression survive the supporting-loop request without changing a locked palette', async () => {
  const surfaces = ['toe', 'forefoot', 'midfoot', 'quarter', 'heel', 'sidewall'];
  const state = await workflow({count: 10, seed: 73, surfaces, materials: ['leather', 'foam'],
    intent: '同配色比较，只用蓝色。全部获准区域改色，鞋身主设计，丰富表达，鞋带辅助',
    designPriority: 'body-led', closureSystem: 'quicklace', lace: 'external-loops'});
  assertSent(state, 10);
  const bodyExecutions = new Set();
  for (const [index, draft] of state.drafts.entries()) {
    const h = draft.designHypothesis, call = state.calls[index];
    assertAttachmentSent(draft, call);
    assert.equal(h.intentContract.coverage, 'all-eligible');
    assert.equal(h.intentContract.richness, 'rich');
    assert.deepEqual(h.intentContract.globalColors.requiredColors, ['blue']);
    assert.equal(h.lace.role, 'support');
    assert.ok(call.prompt.includes(h.bodyPlan.instruction));
    const executed = new Set(painted(h).flatMap(layer => layer.resourceIds));
    for (const surface of surfaces) assert.ok(executed.has('region:' + surface));
    for (const item of h.bodyPlan.resourceRoles) assert.ok(executed.has(item.resourceId));
    bodyExecutions.add(JSON.stringify(painted(h).map(layer => ({role: layer.role, form: layer.formKey, craft: layer.craftKey, resources: layer.resourceIds, dependencies: layer.dependsOn}))));
  }
  assert.ok(bodyExecutions.size >= 3, 'Different labels and lace colors cannot substitute for executable surface alternatives');
});

const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
const pageAst = ts.createSourceFile('page.tsx', page, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
function actualNode(predicate) {
  const matches = [];
  const visit = node => { if (predicate(node)) matches.push(node); ts.forEachChild(node, visit); };
  visit(pageAst); assert.equal(matches.length, 1); return matches[0];
}
function compileActual(source, context, result) {
  const js = ts.transpileModule(source, {compilerOptions: {target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext}}).outputText;
  return compileFunction(js + '\nreturn ' + result + ';', Object.keys(context))(...Object.values(context));
}

test('new original evidence resets shoe-specific closure and role choices only after upload commits', async () => {
  for (const functionName of ['setUploadAt', 'setUploadBatch']) {
    const node = actualNode(node => ts.isFunctionDeclaration(node) && node.name?.text === functionName);
    const state = {uploads: makeOriginals().map(item => ({...item, url: 'old:' + item.viewId})), closureSystem: 'quicklace', designPriority: 'body-led'};
    let failDecode = true;
    const context = {...modules, ...catalogs,
      uploadBusyRef: {current: false},
      uploadAngles: modules.originalViews.map(item => item.label),
      URL: {createObjectURL: file => 'fixture:' + file.name, revokeObjectURL: () => {}},
      compressImage: async file => {if (failDecode) throw Error('fixture decode failure'); return file;},
    };
    const setters = new Set(node.getText(pageAst).match(/\bset[A-Z]\w+/g));
    setters.delete(functionName);
    for (const name of setters) context[name] = value => {
      const key = name.slice(3, 4).toLowerCase() + name.slice(4);
      state[key] = typeof value === 'function' ? value(state[key]) : value;
    };
    const upload = compileActual(node.getText(pageAst), context, functionName);
    const files = makeOriginals().map(item => item.file);
    const invoke = () => functionName === 'setUploadAt' ? upload(0, files[0]) : upload(files);
    const originals = state.uploads;
    await invoke();
    assert.equal(state.uploads, originals);
    assert.equal(state.closureSystem, 'quicklace');
    assert.equal(state.designPriority, 'body-led');
    failDecode = false;
    await invoke();
    assert.notEqual(state.uploads, originals);
    assert.equal(state.closureSystem, 'unknown', functionName);
    assert.equal(state.designPriority, 'relationship-led', functionName);
  }
});

test('both recovery effects react to the new menu fields and snapshot their current values', () => {
  const snapshot = actualNode(node => ts.isFunctionDeclaration(node) && node.name?.text === 'recoverySnapshot');
  const snapshotContext = {
    draftsRef: {current: []}, latestRecovery: {current: undefined}, uploads: [],
    selectedMaterials: ['film'], selectedDesignSurfaces: ['midfoot'], logoTreatment: 'original',
    laceTreatment: 'external-loops', innerTreatment: 'end_wrap_only', designIntent: '完整改色',
    designPriority: 'body-led', closureSystem: 'quicklace', structureProfile:{familyIds:[],evidence:'unknown'},spatialGoal:'open', batch: 1, amount: 5, activeId: '',
  };
  const getSnapshot = compileActual(snapshot.getText(pageAst), snapshotContext, 'recoverySnapshot');
  const saved = getSnapshot();
  assert.equal(saved.designPriority, 'body-led');
  assert.equal(saved.closureSystem, 'quicklace');
  assert.deepEqual(saved.selectedDesignSurfaces, ['midfoot']);
  for (const marker of ['queueRecoveryWrite(latestRecovery.current || workspace)', "window.addEventListener('pagehide', flushRecovery)"]) {
    const effect = actualNode(node => ts.isCallExpression(node) && node.expression.getText(pageAst) === 'useEffect' && node.arguments[0]?.getText(pageAst).includes(marker));
    assert.ok(ts.isArrayLiteralExpression(effect.arguments[1]));
    const names = effect.arguments[1].elements.map(node => node.getText(pageAst));
    assert.ok(names.includes('designPriority'), marker);
    assert.ok(names.includes('closureSystem'), marker);
  }
});
