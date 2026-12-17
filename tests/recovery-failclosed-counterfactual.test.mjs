import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { compileFunction } from 'node:vm';
import ts from 'typescript';
import { modules, makeOriginals } from './helpers/design-workflow-fixture.mjs';
import {MATERIAL_LEARNING_EVENT,previewMaterialLearningSamples} from '../lib/material-learning-store.ts';
import * as pagination from '../lib/draft-pagination.ts';
import {CONFIRMED_SHOE_REGIONS_EVENT,previewConfirmedShoeRegions} from '../lib/confirmed-shoe-regions-store.ts';

// Execute the actual component's hooks, recovery effects, snapshot and writers.
// Only React scheduling, browser events/timers/URLs and IndexedDB are simulated.
// This fixture never reads real browser data or calls a service/image model.
const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
const ast = ts.createSourceFile('page.tsx', page, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const component = ast.statements.find(node => ts.isFunctionDeclaration(node) && node.name?.text === 'ShoeWorkspace');
assert.ok(component);
const end = component.body.statements.findIndex(node => ts.isExpressionStatement(node)
  && ts.isCallExpression(node.expression) && node.expression.expression.getText(ast) === 'useEffect'
  && node.expression.arguments[0]?.getText(ast).includes("window.addEventListener('pagehide', flushRecovery)"));
assert.ok(end >= 0, 'The real pagehide recovery effect must be present');
const body = component.body.statements.slice(0, end + 1).map(node => node.getText(ast)).join('\n');
const declarations = new Map();
for (const node of ast.statements) {
  if (ts.isFunctionDeclaration(node) && node.name && node !== component)
    declarations.set(node.name.text, node.getText(ast));
  if (ts.isVariableStatement(node)) for (const declaration of node.declarationList.declarations)
    if (ts.isIdentifier(declaration.name)) declarations.set(declaration.name.text, `const ${declaration.getText(ast)};`);
}
const selected = new Map();
function collectDependencies(source) {
  const tree = ts.createSourceFile('dependency.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  function visit(node) {
    if (ts.isIdentifier(node) && declarations.has(node.text) && !selected.has(node.text)) {
      const declaration = declarations.get(node.text);
      selected.set(node.text, declaration);
      collectDependencies(declaration);
    }
    ts.forEachChild(node, visit);
  }
  visit(tree);
}
collectDependencies(body);
const exposed = ['drafts', 'uploads', 'activeId', 'amount', 'batch', 'selectedMaterials', 'selectedDesignSurfaces',
  'designIntent', 'otherRecoveries', 'message', 'centerTab', 'recoveryLoaded', 'draftsRef', 'latestRecovery',
  'recoveryWriteChain', 'recoverySnapshot', 'queueRecoveryWrite', 'appendOtherRecovery', 'setDesignIntent', 'setDrafts'];
const actualCode = ts.transpileModule([...selected.values()].join('\n')
  + `\nfunction renderRecovery({ account }) {\n${body}\nreturn { ${exposed.join(', ')} };\n}`, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
}).outputText;
const libraryTree=ts.createSourceFile('library-refresh.ts',readFileSync(new URL('../lib/library-refresh.ts',import.meta.url),'utf8'),ts.ScriptTarget.Latest,true);
const libraryStateDeclaration=libraryTree.statements.find(node=>ts.isVariableStatement(node)&&node.declarationList.declarations.some(item=>item.name.getText(libraryTree)==='newLibraryReadState'));
assert.ok(libraryStateDeclaration);
const newLibraryReadState=compileFunction(ts.transpileModule(libraryStateDeclaration.getText(libraryTree).replace(/^export\s+/u,''),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText+'\nreturn newLibraryReadState;')();

// Files/Blobs are immutable; keep their prototypes, as real IndexedDB does.
function clone(value) {
  if (value instanceof Blob) return value;
  if (Array.isArray(value)) return value.map(clone);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, clone(item)]));
  return value;
}
function savedDraft(id = 'saved-draft') {
  return { id, name: `Preserved ${id}`, status: 'ready', imageUrl: `data:image/png;base64,${id}`,
    views: [`data:image/png;base64,${id}`, undefined, undefined, undefined, undefined],
    viewStatus: ['ready', 'waiting', 'waiting', 'waiting', 'waiting'],
    // Opaque historical decisions must survive instead of being regenerated.
    designHypothesis: { fixtureHistoricalDecision: 'retain-exactly' },
  };
}
function savedWorkspace(overrides = {}) {
  return { version: 3, savedAt: '2026-10-12T12:00:00.000Z', drafts: [savedDraft()],
    uploads: makeOriginals().map(item => ({ ...item, name: item.file.name, assignedBy: 'manual' })),
    selectedMaterials: ['leather'], selectedDesignSurfaces: ['toe'], logoTreatment: 'original',
    laceTreatment: 'original', innerTreatment: 'end_wrap_only', designIntent: 'Existing saved intent',
    designPriority: 'body-led', closureSystem: 'ordinary', structureProfile: { familyIds: [], evidence: 'unknown' },
    spatialGoal: 'open', batch: 9, amount: 5, activeId: 'saved-draft', ...overrides };
}
function events() {
  const listeners = new Map();
  return {
    visibilityState: 'visible',
    addEventListener(type, handler) { if (!listeners.has(type)) listeners.set(type, new Set()); listeners.get(type).add(handler); },
    removeEventListener(type, handler) { listeners.get(type)?.delete(handler); },
    dispatch(type) { for (const handler of listeners.get(type) || []) handler({ type }); },
  };
}

function recoveryFixture(options = {}) {
  const saved = Object.hasOwn(options, 'saved') ? options.saved : savedWorkspace();
  let { holdRead = false } = options;
  const { other, getError = false, cursorError = false, openError = false, urlErrorAt = 0 } = options;
  const account = { id: 'current-account', role: 'designer' };
  const store = new Map(saved === undefined ? [] : [[account.id, clone(saved)]]);
  if (other) store.set('other-account', clone(other));
  const original = clone(saved), writes = [], reads = [], browser = events(), document = events();
  const hooks = [], pendingEffects = [], timers = new Map(), deferredReads = [];
  let cursor = 0, dirty = true, current, timerId = 0, objectUrlCount = 0, disposed = false;
  const asyncRequest = operation => {
    const request = {};
    queueMicrotask(() => {
      try { request.result = operation(); request.onsuccess?.(); }
      catch (error) { request.error = error; request.onerror?.(); }
    });
    return request;
  };
  const indexedDB = { open() {
    return asyncRequest(() => {
      if (openError) throw Error('Injected IndexedDB open failure');
      return {
        close() {},
        transaction(name, mode) {
          assert.equal(name, 'workspaces');
          return { objectStore() { return {
            get(key) {
              reads.push(key);
              const operation = () => { if (getError) throw Error('Injected account read failure'); return clone(store.get(key)); };
              if (!holdRead) return asyncRequest(operation);
              const request = {};
              deferredReads.push(() => {
                try { request.result = operation(); request.onsuccess?.(); }
                catch (error) { request.error = error; request.onerror?.(); }
              });
              return request;
            },
            openCursor() {
              const request = {}, entries = [...store.entries()];
              let index = 0;
              function advance() {
                if (cursorError) { request.error = Error('Injected unrelated vault scan failure'); request.onerror?.(); return; }
                const entry = entries[index++];
                request.result = entry ? { key: entry[0], value: clone(entry[1]), continue() { queueMicrotask(advance); } } : null;
                request.onsuccess?.();
              }
              queueMicrotask(advance);
              return request;
            },
            put(workspace, key) {
              assert.equal(mode, 'readwrite');
              writes.push({ key, workspace: clone(workspace) });
              store.set(key, clone(workspace));
              return asyncRequest(() => key);
            },
          }; } };
        },
      };
    });
  } };
  // The page now delegates persistence to the split-workspace module. Keep the
  // existing fault-injected backing store/requests as that dependency's adapter.
  const storageRequest=operation=>new Promise((resolve,reject)=>{
    const opening=indexedDB.open();opening.onerror=()=>reject(opening.error);
    opening.onsuccess=()=>{const request=operation(opening.result);request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);};
  });
  const context = { ...modules,...pagination, indexedDB, window: browser, document,newLibraryReadState,
    readWorkspace:key=>storageRequest(db=>db.transaction('workspaces','readonly').objectStore().get(key)),
    writeWorkspace:(key,value)=>storageRequest(db=>db.transaction('workspaces','readwrite').objectStore().put(value,key)),
    readOtherWorkspaces:user=>new Promise((resolve,reject)=>{const opening=indexedDB.open();opening.onerror=()=>reject(opening.error);opening.onsuccess=()=>{const found=[],request=opening.result.transaction('workspaces','readonly').objectStore().openCursor();request.onerror=()=>reject(request.error);request.onsuccess=()=>{const cursor=request.result;if(!cursor){resolve(found);return;}if(cursor.key!==user)found.push({storageKey:cursor.key,workspace:cursor.value});cursor.continue();};};}),
    forgetWorkspaceWriter:()=>{},
    // These legacy workspaces contain no learning samples; no real browser DB
    // is opened by the new optional learning effect.
    MATERIAL_LEARNING_EVENT,readSamples:async()=>[],
    mergeMaterialLearningSamples:async(_account,values)=>previewMaterialLearningSamples([],values),
    CONFIRMED_SHOE_REGIONS_EVENT,readConfirmedShoeRegions:async()=>[],
    mergeConfirmedShoeRegions:async(_account,values)=>previewConfirmedShoeRegions([],values),
    navigator: { storage: { persist: async () => true } },
    URL: { createObjectURL(file) {
      objectUrlCount++;
      if (!(file instanceof Blob) || objectUrlCount === urlErrorAt) throw Error('Injected upload deserialization failure');
      return `blob:fixture-${objectUrlCount}`;
    }, revokeObjectURL() {} },
    setTimeout(callback) { const id = ++timerId; timers.set(id, callback); return id; },
    clearTimeout(id) { timers.delete(id); },
    useState(initial) {
      const index = cursor++;
      if (!hooks[index]) hooks[index] = { value: typeof initial === 'function' ? initial() : initial };
      return [hooks[index].value, value => {
        const next = typeof value === 'function' ? value(hooks[index].value) : value;
        if (!Object.is(next, hooks[index].value)) { hooks[index].value = next; dirty = true; }
      }];
    },
    useRef(initial) { const index = cursor++; if (!hooks[index]) hooks[index] = { current: initial }; return hooks[index]; },
    useMemo(factory,dependencies) {
      const index=cursor++,previous=hooks[index];
      if(!previous||dependencies.some((value,i)=>!Object.is(value,previous.dependencies[i])))hooks[index]={dependencies,value:factory()};
      return hooks[index].value;
    },
    useEffect(callback, dependencies) {
      const index = cursor++, previous = hooks[index];
      if (!previous || dependencies.some((value, i) => !Object.is(value, previous.dependencies[i]))) {
        const hook = { dependencies, cleanup: previous?.cleanup };
        hooks[index] = hook;
        pendingEffects.push(() => { hook.cleanup?.(); hook.cleanup = callback(); });
      }
    },
  };
  const dependencyNames = Object.keys(context).filter(name => !selected.has(name));
  const render = compileFunction(actualCode + '\nreturn renderRecovery;', dependencyNames)(...dependencyNames.map(name => context[name]));
  function renderPending() {
    let renders = 0;
    while (dirty && !disposed) {
      assert.ok(++renders < 30, 'Recovery render must settle');
      dirty = false; cursor = 0;
      current = render({ account });
      for (const effect of pendingEffects.splice(0)) effect();
    }
  }
  async function settle() {
    renderPending();
    // Await the actual promise chains, including separate reads and queued writes.
    await new Promise(resolve => setImmediate(resolve));
    renderPending();
    await new Promise(resolve => setImmediate(resolve));
    renderPending();
  }
  async function flushTimers() {
    for (const [id, callback] of timers) { timers.delete(id); callback(); }
    await settle();
  }
  return { account, store, original, writes, reads, browser, document, settle, flushTimers,
    get state() { return current; },
    releaseRead() { holdRead = false; for (const finish of deferredReads.splice(0)) finish(); },
    async leave() {
      browser.dispatch('pagehide'); document.visibilityState = 'hidden'; document.dispatch('visibilitychange');
      await settle(); await flushTimers();
    },
    dispose() { disposed = true; for (const hook of hooks) hook?.cleanup?.(); timers.clear(); },
  };
}

async function assertFailedRecoveryPreservesRecord(options) {
  const fixture = recoveryFixture(options);
  await fixture.settle();
  await fixture.leave();
  assert.equal(fixture.writes.length, 0, 'Failed or unsupported recovery must never overwrite the account record during pagehide, visibilitychange or autosave');
  assert.deepEqual(fixture.store.get(fixture.account.id), fixture.original);
  assert.equal(fixture.state.recoveryLoaded.current, false, 'Failure is not permission to save an empty or partial workspace');
  // Direct draft persistence also uses this real queue, not only the effects.
  await fixture.state.queueRecoveryWrite(savedWorkspace({ drafts: [savedDraft('new-after-failure')] }));
  await fixture.settle();
  assert.equal(fixture.writes.length, 0, 'The shared writer must independently reject writes after failed recovery');
  assert.deepEqual(fixture.store.get(fixture.account.id), fixture.original);
  assert.ok(fixture.state.message, 'The unsafe recovery state must be visible to the user');
  fixture.dispose();
}

test('current account read failure preserves the original record through both lifecycle events and direct persistence', async () => {
  await assertFailedRecoveryPreservesRecord({ getError: true });
});
test('IndexedDB open failure never grants save permission', async () => {
  await assertFailedRecoveryPreservesRecord({ openError: true });
});
test('unsupported future schema is not treated as a new empty workspace', async () => {
  await assertFailedRecoveryPreservesRecord({ saved: savedWorkspace({ version: 99 }) });
});
test('an existing null record is not confused with a confirmed missing IndexedDB key', async () => {
  await assertFailedRecoveryPreservesRecord({ saved: null });
});
test('malformed saved draft data fails closed instead of replacing the vault with defaults', async () => {
  for (const drafts of [null, { not: 'an array' }, [null], [{ ...savedDraft(), viewStatus: null }]])
    await assertFailedRecoveryPreservesRecord({ saved: savedWorkspace({ drafts }) });
});
test('a partial saved workspace cannot silently become an empty successful recovery', async () => {
  for (const field of ['drafts', 'uploads']) {
    const saved = savedWorkspace();
    delete saved[field];
    await assertFailedRecoveryPreservesRecord({ saved });
  }
});
test('malformed upload containers remain untouched rather than being saved as empty originals', async () => {
  for (const uploads of [null, { not: 'an array' }, [{ name: 'missing-bytes.png' }]])
    await assertFailedRecoveryPreservesRecord({ saved: savedWorkspace({ uploads }) });
});
test('failure after partially restoring uploads cannot autosave a truncated workspace', async () => {
  await assertFailedRecoveryPreservesRecord({ urlErrorAt: 2 });
});
test('a late control parse failure after draft hydration still forbids autosave', async () => {
  await assertFailedRecoveryPreservesRecord({ saved: savedWorkspace({ selectedDesignSurfaces: 42 }) });
});
test('pagehide and direct writes while the account read is pending leave the vault untouched', async () => {
  const fixture = recoveryFixture({ holdRead: true });
  await fixture.settle();
  await fixture.leave();
  await fixture.state.queueRecoveryWrite(savedWorkspace({ drafts: [] }));
  assert.equal(fixture.writes.length, 0);
  assert.deepEqual(fixture.store.get(fixture.account.id), fixture.original);
  fixture.releaseRead(); await fixture.settle();
  assert.deepEqual(fixture.state.drafts.map(item => item.id), ['saved-draft']);
  fixture.dispose();
});
test('unmount during a pending read ignores the late result and revokes old write handlers', async () => {
  const fixture = recoveryFixture({ holdRead: true });
  await fixture.settle();
  const oldQueue = fixture.state.queueRecoveryWrite;
  fixture.dispose();
  fixture.releaseRead(); await fixture.settle(); await fixture.leave();
  await oldQueue(savedWorkspace({ drafts: [] }));
  assert.equal(fixture.state.recoveryLoaded.current, false);
  assert.equal(fixture.writes.length, 0);
  assert.deepEqual(fixture.store.get(fixture.account.id), fixture.original);
});
test('unmount cancels a pending save and old closures cannot resume writes afterward', async () => {
  const fixture = recoveryFixture();
  await fixture.settle();
  const oldQueue = fixture.state.queueRecoveryWrite;
  fixture.state.setDesignIntent('Pending edit before leaving'); await fixture.settle();
  fixture.dispose(); await fixture.flushTimers();
  await oldQueue(savedWorkspace({ drafts: [] }));
  assert.equal(fixture.writes.length, 0);
  assert.deepEqual(fixture.store.get(fixture.account.id), fixture.original);
});
test('unrelated vault scan failure does not discard a successfully read current workspace', async () => {
  const fixture = recoveryFixture({ cursorError: true });
  await fixture.settle();
  assert.deepEqual(fixture.state.drafts.map(item => item.id), ['saved-draft']);
  assert.equal(fixture.state.designIntent, 'Existing saved intent');
  assert.equal(fixture.state.recoveryLoaded.current, true);
  await fixture.leave();
  assert.ok(fixture.writes.length > 0, 'Current-account saving remains usable');
  assert.deepEqual(fixture.store.get(fixture.account.id).drafts, fixture.original.drafts);
  fixture.dispose();
});
test('successful V1, V2 and V3 recovery retains saved images and historical decisions while autosave still works', async () => {
  for (const version of [1, 2, 3]) {
    const saved = savedWorkspace({ version });
    if (version < 3) for (const field of ['selectedDesignSurfaces', 'logoTreatment', 'laceTreatment', 'innerTreatment',
      'designPriority', 'closureSystem', 'structureProfile', 'spatialGoal']) delete saved[field];
    const fixture = recoveryFixture({ saved });
    await fixture.settle();
    assert.equal(fixture.state.recoveryLoaded.current, true);
    assert.deepEqual(fixture.state.drafts, fixture.original.drafts);
    fixture.state.setDesignIntent(`Edited after V${version} recovery`);
    await fixture.settle(); await fixture.flushTimers(); await fixture.leave();
    assert.ok(fixture.writes.length > 0);
    assert.ok(fixture.writes.every(write => write.key === fixture.account.id));
    const persisted = fixture.store.get(fixture.account.id);
    assert.deepEqual(persisted.drafts, fixture.original.drafts);
    assert.equal(persisted.designIntent, `Edited after V${version} recovery`);
    assert.equal(persisted.uploads.length, 5);
    fixture.dispose();
  }
});
test('a confirmed missing account record can save a brand-new empty workspace', async () => {
  const fixture = recoveryFixture({ saved: undefined });
  await fixture.settle();
  assert.equal(fixture.state.recoveryLoaded.current, true);
  await fixture.leave();
  assert.ok(fixture.writes.length > 0);
  assert.deepEqual(fixture.store.get(fixture.account.id).drafts, []);
  assert.equal(fixture.store.size, 1);
  fixture.dispose();
});
test('an existing valid empty workspace and a saved draft with no original photos remain usable', async () => {
  for (const drafts of [[], [savedDraft()]]) {
    const fixture = recoveryFixture({ saved: savedWorkspace({ uploads: [], drafts }) });
    await fixture.settle(); await fixture.leave();
    assert.equal(fixture.state.recoveryLoaded.current, true);
    assert.deepEqual(fixture.state.drafts, drafts);
    assert.ok(fixture.writes.length > 0);
    assert.deepEqual(fixture.store.get(fixture.account.id).drafts, drafts);
    fixture.dispose();
  }
});
test('other account vaults are discoverable without automatically appending or rewriting their records', async () => {
  const other = savedWorkspace({ drafts: [savedDraft('other-draft')], activeId: 'other-draft' });
  const fixture = recoveryFixture({ other });
  await fixture.settle();
  assert.deepEqual(fixture.state.drafts.map(item => item.id), ['saved-draft']);
  assert.deepEqual(fixture.state.otherRecoveries.map(item => item.storageKey), ['other-account']);
  await fixture.leave();
  assert.ok(fixture.writes.every(write => write.key === fixture.account.id));
  assert.deepEqual(fixture.store.get('other-account'), other);
  assert.deepEqual(fixture.store.get(fixture.account.id).drafts.map(item => item.id), ['saved-draft']);
  fixture.dispose();
});
test('discoverable old vaults cannot be appended while the current account record is unreadable', async () => {
  const other = savedWorkspace({ drafts: [savedDraft('other-draft')], activeId: 'other-draft' });
  const fixture = recoveryFixture({ other, getError: true });
  await fixture.settle();
  assert.deepEqual(fixture.state.otherRecoveries.map(item => item.storageKey), ['other-account']);
  await fixture.state.appendOtherRecovery('other-account'); await fixture.settle(); await fixture.leave();
  assert.equal(fixture.writes.length, 0);
  assert.deepEqual(fixture.store.get(fixture.account.id), fixture.original);
  assert.deepEqual(fixture.store.get('other-account'), other);
  fixture.dispose();
});
