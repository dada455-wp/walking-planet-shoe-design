import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { compileFunction } from 'node:vm';
import ts from 'typescript';
import { normalizeNameHistory, mergeNameHistory } from '../lib/design-name-history.ts';
import { validOriginalSet, validMasterOriginalSet } from '../lib/design-views.ts';
import { defaultDesignSurfaceIds } from '../lib/shoe-design-opportunity.ts';
import { migrateLaceTreatment } from '../lib/lace-design.ts';
import { validLaceZones } from '../lib/lace-entity-plan.ts';
import { EMPTY_STRUCTURE_PROFILE, parseSpatialGoal, parseStructureProfile } from '../lib/structure-space-plan.ts';

// Execute the actual page effects and write paths. IndexedDB reads/writes,
// React setters, object URLs, and browser lifecycle/timers are fault-injected.
// These tests never inspect or change a real browser's account records.
const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
const ast = ts.createSourceFile('page.tsx', page, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
function findNode(predicate) {
  const found = [];
  const visit = node => { if (predicate(node)) found.push(node); ts.forEachChild(node, visit); };
  visit(ast);
  assert.equal(found.length, 1, 'Expected exactly one actual source node');
  return found[0];
}
const actualFunction = name => findNode(node => ts.isFunctionDeclaration(node) && node.name?.text === name).getText(ast);
const actualEffect = marker => findNode(node => ts.isCallExpression(node) && node.expression.getText(ast) === 'useEffect'
  && node.arguments[0]?.getText(ast).includes(marker)).arguments[0].getText(ast);
const initSource = actualEffect('readRecoveryWorkspace(account.id)');
const autoSource = actualEffect('queueRecoveryWrite(latestRecovery.current || workspace)');
const hideSource = actualEffect("window.addEventListener('pagehide', flushRecovery)");
const snapshotSource = actualFunction('recoverySnapshot');
const queueSource = actualFunction('queueRecoveryWrite');
const appendSource = actualFunction('appendOtherRecovery');
function compile(source, expression, context) {
  const code = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
  return compileFunction(code + '\nreturn ' + expression + ';', Object.keys(context))(...Object.values(context));
}
function deferred() {
  let resolve, reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}
const settle = () => new Promise(resolve => setImmediate(resolve));
function eventTarget() {
  const listeners = new Map();
  return {
    visibilityState: 'visible',
    addEventListener: (name, fn) => { if (!listeners.has(name)) listeners.set(name, new Set()); listeners.get(name).add(fn); },
    removeEventListener: (name, fn) => listeners.get(name)?.delete(fn),
    dispatch: name => { for (const fn of (listeners.get(name) || [])) fn(); },
  };
}
function workspace(version = 3) {
  return {
    version, savedAt: '2026-10-12T00:00:00.000Z',
    drafts: [{ id: 'preserved-draft', name: '历史设计', imageUrl: 'data:image/png;base64,cHJlc2VydmVk', status: 'ready', views: ['preserved-master'], viewStatus: ['ready', 'waiting', 'waiting', 'waiting', 'waiting'] }],
    uploads: [], selectedMaterials: ['leather'], selectedDesignSurfaces: ['toe'],
    designIntent: 'keep this design', batch: 4, amount: 5, activeId: 'preserved-draft',
  };
}
function harness({ read = async () => undefined, scan = async () => [], write } = {}) {
  const writes = [], timers = new Map();
  let nextTimer = 1;
  const context = {
    originalLogoPlan: undefined, laceZones: undefined, validLaceZones,
    shoeAnalysisRef: { current: undefined },
    materialLearningRef: { current: [] }, materialLearningReadFailed: { current: false },
    confirmedShoeRegionsRef: { current: undefined }, confirmedShoeRegionsReadFailed: { current: false },
    pageExportBusy: { current: false },
    designNameHistoryRef: { current: undefined }, nameReservationsRef: { current: new Set() }, nameHistoryAccountRef: { current: 'own-account' }, manualNamePendingRef: { current: new Map() }, normalizeNameHistory, mergeNameHistory, recordDesignNames: () => {},
    forgetWorkspaceWriter:()=>{}, account: { id: 'own-account' }, navigator: { storage: { persist: async () => true } },
    window: eventTarget(), document: eventTarget(),
    readRecoveryWorkspace: read, readOtherRecoveryWorkspaces: scan,
    writeRecoveryWorkspace: async (id, value) => { writes.push({ id, workspace: structuredClone(value) }); if (write) await write(id, value); },
    recoveryLoaded: { current: false }, recoveryWriteAccount: { current: null },
    recoveryWritePending: { current: null }, recoveryWriteRunning: { current: false },
    recoveryWriteChain: { current: Promise.resolve() }, recoverySaveTimer: { current: null },
    recoveryErrorShown: { current: false }, latestRecovery: { current: null }, draftsRef: { current: [] },
    setTimeout: fn => { const id = nextTimer++; timers.set(id, fn); return id; },
    clearTimeout: id => timers.delete(id),
    URL: { createObjectURL: file => 'fixture:' + file.name },
    validOriginalSet, validMasterOriginalSet, migrateLaceTreatment, EMPTY_STRUCTURE_PROFILE, parseSpatialGoal, parseStructureProfile,
    uploads: [], drafts: [], selectedMaterials: [], selectedDesignSurfaces: [], logoTreatment: 'original',
    laceTreatment: 'automatic', innerTreatment: 'end_wrap_only', designIntent: '', designPriority: 'relationship-led',
    closureSystem: 'unknown', structureProfile: EMPTY_STRUCTURE_PROFILE, spatialGoal: 'open', batch: 0, amount: 5,
    activeId: '', centerTab: 'materials', otherRecoveries: [], recoveryImportBusy: false, message: '',
  };
  const groups = findNode(node => ts.isVariableDeclaration(node) && node.name.getText(ast) === 'designSurfaceGroups').getText(ast);
  context.expandDesignSurfaceGroups = compile('const ' + groups + ';\n' + actualFunction('expandDesignSurfaceGroups'), 'expandDesignSurfaceGroups', { defaultDesignSurfaceIds });
  for (const name of new Set((initSource + appendSource + queueSource).match(/\bset[A-Z]\w+/g))) {
    const key = name[3].toLowerCase() + name.slice(4);
    context[name] = value => { context[key] = typeof value === 'function' ? value(context[key]) : value; };
  }
  context.recoverySnapshot = (...args) => compile(snapshotSource, 'recoverySnapshot', context)(...args);
  context.queueRecoveryWrite = (...args) => compile(queueSource, 'queueRecoveryWrite', context)(...args);
  return {
    context, writes, timers,
    init: () => compile('const effect = ' + initSource + ';', 'effect', context)(),
    autosave: () => compile('const effect = ' + autoSource + ';', 'effect', context)(),
    lifecycle: () => compile('const effect = ' + hideSource + ';', 'effect', context)(),
    append: key => compile(appendSource, 'appendOtherRecovery', context)(key),
    flushTimers: () => { const pending = [...timers.values()]; timers.clear(); pending.forEach(fn => fn()); },
  };
}

for (const [label, read] of [
  ['read failure', async () => { throw Error('fixture IndexedDB read failure'); }],
  ['unknown version', async () => workspace(999)],
  ['null is not confirmed empty', async () => null],
  ['missing drafts', async () => ({ ...workspace(), drafts: undefined })],
  ['missing uploads', async () => ({ ...workspace(), uploads: undefined })],
]) test(`${String(label)}: autosave, queue, manual append, pagehide, visibility and cleanup cannot write`, async () => {
  const existing = workspace(), original = structuredClone(existing);
  const h = harness({ read, scan: async () => [{ storageKey: 'other-account', workspace: existing }] });
  const unmount = h.init();
  await settle();
  assert.equal(h.context.recoveryLoaded.current, false);
  assert.equal(h.context.recoveryWriteAccount.current, null);
  assert.match(h.context.message, /暂停.*保存/);
  h.context.drafts = [workspace().drafts[0]];
  h.autosave();
  assert.equal(h.timers.size, 0);
  await h.context.queueRecoveryWrite(h.context.recoverySnapshot());
  await h.append('other-account');
  const cleanup = h.lifecycle();
  h.context.window.dispatch('pagehide');
  h.context.document.visibilityState = 'hidden';
  h.context.document.dispatch('visibilitychange');
  cleanup(); unmount(); h.flushTimers();
  await settle();
  assert.deepEqual(h.writes, []);
  assert.deepEqual(existing, original, 'Read-only discovery must preserve source data');
});

test('known missing record and supported empty workspace grant write permission after their successful reads', async () => {
  for (const saved of [undefined, { ...workspace(), drafts: [], uploads: [] }]) {
    const pending = deferred();
    const h = harness({ read: () => pending.promise });
    const unmount = h.init();
    const cleanup = h.lifecycle();
    h.context.window.dispatch('pagehide');
    await h.context.queueRecoveryWrite(h.context.recoverySnapshot());
    assert.deepEqual(h.writes, [], 'A pending read is not evidence of an empty account');
    pending.resolve(saved); await settle();
    assert.equal(h.context.recoveryLoaded.current, true);
    assert.equal(h.context.recoveryWriteAccount.current, 'own-account');
    h.context.designIntent = 'new work after a verified read';
    h.autosave(); h.flushTimers(); await settle();
    assert.equal(h.writes.length, 1);
    assert.equal(h.writes[0].id, 'own-account');
    assert.equal(h.writes[0].workspace.designIntent, 'new work after a verified read');
    cleanup(); unmount();
  }
});

for (const version of [1, 2, 3]) test(`V${version} restoration preserves old images and converts interrupted steps before writing`, async () => {
  const saved = workspace(version);
  saved.drafts[0].status = 'generating';
  saved.drafts[0].viewStatus[1] = 'generating';
  const original = structuredClone(saved);
  const h = harness({ read: async () => saved });
  const unmount = h.init(); await settle();
  assert.equal(h.context.recoveryWriteAccount.current, 'own-account');
  assert.equal(h.context.drafts[0].imageUrl, saved.drafts[0].imageUrl);
  assert.equal(h.context.drafts[0].status, 'error');
  assert.equal(h.context.drafts[0].viewStatus[1], 'error');
  assert.equal(h.context.designIntent, saved.designIntent);
  assert.equal(h.context.centerTab, 'designs', 'Drafts remain visible without original photos');
  const cleanup = h.lifecycle();
  h.context.window.dispatch('pagehide'); await settle();
  assert.equal(h.writes.length, 1);
  assert.equal(h.writes[0].workspace.drafts[0].imageUrl, saved.drafts[0].imageUrl);
  assert.deepEqual(saved, original, 'Reading does not mutate the stored fixture');
  cleanup(); unmount();
});

test('other-account scan failure cannot discard an already successful own read or block its autosave', async () => {
  const scan = deferred(), own = workspace();
  const h = harness({ read: async () => own, scan: () => scan.promise });
  const unmount = h.init(); await settle();
  assert.deepEqual(h.context.drafts, own.drafts, 'Own restore must not wait for optional discovery');
  scan.reject(Error('fixture cursor failure')); await settle();
  assert.deepEqual(h.context.drafts, own.drafts);
  assert.equal(h.context.recoveryWriteAccount.current, 'own-account');
  assert.doesNotMatch(h.context.message, /无法读取|暂停.*保存/);
  h.autosave(); h.flushTimers(); await settle();
  assert.equal(h.writes.length, 1);
  assert.deepEqual(h.writes[0].workspace.drafts, own.drafts);
  unmount();
});

test('cleanup revokes permission, cancels delayed writes and ignores a late own read', async () => {
  const pending = deferred(), h = harness({ read: () => pending.promise });
  const unmount = h.init();
  const cleanup = h.lifecycle();
  unmount();
  pending.resolve(workspace()); await settle();
  h.context.window.dispatch('pagehide');
  await h.context.queueRecoveryWrite(h.context.recoverySnapshot());
  assert.equal(h.context.recoveryWriteAccount.current, null);
  assert.deepEqual(h.writes, []);
  cleanup();
  const ready = harness();
  const stop = ready.init(); await settle();
  ready.autosave(); assert.equal(ready.timers.size, 1);
  stop(); ready.flushTimers(); await settle();
  assert.deepEqual(ready.writes, []);
});

test('a write permission for one account cannot authorize another account or a stale queued callback', async () => {
  const h = harness(); const stop = h.init(); await settle();
  h.autosave();
  const staleTimer = [...h.timers.values()][0];
  stop();
  h.context.account = { id: 'different-account' };
  h.context.recoveryLoaded.current = true;
  h.context.recoveryWriteAccount.current = 'own-account';
  staleTimer();
  h.autosave();
  const cleanup = h.lifecycle();
  h.context.window.dispatch('pagehide'); await settle();
  assert.deepEqual(h.writes, []);
  cleanup();
});
