import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { compileFunction } from 'node:vm';
import ts from 'typescript';
import * as manual from '../lib/manual-shoe-parts.ts';
import * as visible from '../lib/visible-material-regions.ts';
import * as classifier from '../lib/material-texture-classifier.ts';
import * as geometry from '../lib/part-mask.ts';
import * as drawn from '../lib/drawn-selection.ts';
import * as mixed from '../lib/mixed-region-operations.ts';
import * as curation from '../lib/part-candidate-curation.ts';
import * as conflicts from '../lib/part-region-conflicts.ts';
import * as reviewed from '../lib/reviewed-shoe-regions.ts';
import * as confirmedRegions from '../lib/confirmed-shoe-regions-store.ts';
import * as positions from '../lib/position-design.ts';

const sourceHash = 'a'.repeat(64),
  maskHash = 'b'.repeat(64);
const width = 48,
  height = 36;
const mask = geometry.encodePartMask(
  Uint8Array.from({ length: width * height }, (_, i) =>
    Number(
      i % width > 5 &&
        i % width < 42 &&
        Math.floor(i / width) > 5 &&
        Math.floor(i / width) < 30,
    ),
  ),
  width,
  height,
);
const original = new File(['original-photo'], 'shoe.png', {
  type: 'image/png',
});
const part = (patch = {}) => ({
  id: 'part1',
  name: '测试部件',
  kind: 'surface',
  surface: 'midfoot',
  material: 'unknown',
  selected: false,
  confirmed: false,
  candidate: true,
  points: [],
  mask,
  ...patch,
});
const map = (patch = {}) => ({
  version: 2,
  flow: 'drawn-regions-v4127',
  sourceHash,
  width,
  height,
  viewId: 'left_outer',
  parts: [part(patch)],
});
const saved = (patch = {}) => ({
  id: 'saved1',
  status: 'active',
  provenance: 'user-confirmed',
  featureVersion: classifier.MATERIAL_TEXTURE_VERSION,
  sourceHash,
  maskHash,
  material: 'leather',
  features: Array(60).fill(0.1),
  ...patch,
});
const modelDraft = (patch = {}) => ({
  version: 'material-dino-v5-draft-v1',
  status: 'draft',
  rawCandidates: [{ label: 'synthetic-material', score: 0.6 }, { label: 'fabric', score: 0.3 }],
  sourceHash, maskHash,
  modelHash: 'd'.repeat(64), headHash: 'e'.repeat(64),
  reason: '本机模型外观初判。',
  quality: { usable: true, sourceWidth: 1568, sourceHeight: 1003, maskWidth: width, maskHeight: height, sampledPoints: 1, interiorPoints: 1 },
  samples: [{ center: [600, 450], nativeCrop: [432, 282, 768, 618], nativePatchBounds: [593, 443, 607, 457], wideCrop: [0, 0, 1000, 1000], widePatchBounds: [580, 430, 620, 470], wholePatchBounds: [580, 430, 620, 470] }],
  ...patch,
});
const text = (node) =>
  Array.isArray(node)
    ? node.map(text).join('')
    : node && typeof node === 'object'
      ? text(node.props?.children)
      : node == null || typeof node === 'boolean'
        ? ''
        : String(node);
function all(node, predicate, result = []) {
  if (Array.isArray(node))
    node.forEach((child) => all(child, predicate, result));
  else if (node && typeof node === 'object') {
    if (predicate(node)) result.push(node);
    all(node.props?.children, predicate, result);
  }
  return result;
}
const tick = () => new Promise((resolve) => setTimeout(resolve, 3));
const deferred = () => {
  let resolve, reject;
  const promise = new Promise((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
};
const transpile = (name) =>
  ts.transpileModule(
    readFileSync(
      new URL('../components/' + name + '.tsx', import.meta.url),
      'utf8',
    ),
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
        jsx: ts.JsxEmit.React,
      },
    },
  ).outputText;

// Real hook effects, cleanups and callbacks run against controlled asynchronous
// storage reads. Image decoding and IndexedDB have separate integration tests.
function panelFixture({
  read = async () => [],
  history,
  source = { file: original, url: 'original' },
  initialMap = map(),
  record = async () => saved(),
  extract = async () => ({
    features: Array(60).fill(0.1),
    quality: { usable: true },
  }),
  predict = async () => modelDraft(),
  hashMask = async () => maskHash,
} = {}) {
  const values = [],
    refs = [],
    effects = [],
    listeners = new Map(),
    suggestions = [],
    fills = [],
    records = [],
    modelCalls = [];
  let stateIndex = 0,
    refIndex = 0,
    effectIndex = 0,
    dirty = true,
    tree;
  const React = {
    Fragment: 'fragment',
    createElement: (type, props, ...children) => ({
      type,
      props: { ...props, children },
    }),
  };
  const hooks = {
    useState(init) {
      const index = stateIndex++;
      if (!(index in values))
        values[index] = typeof init === 'function' ? init() : init;
      return [
        values[index],
        (next) => {
          const result =
            typeof next === 'function' ? next(values[index]) : next;
          if (!Object.is(result, values[index])) {
            values[index] = result;
            dirty = true;
          }
        },
      ];
    },
    useRef: (init) => (refs[refIndex++] ??= { current: init }),
    useEffect(fn, deps) {
      const index = effectIndex++,
        old = effects[index];
      if (!old || deps.some((value, n) => !Object.is(value, old.deps[n])))
        effects[index] = { deps, fn, cleanup: old?.cleanup, pending: true };
    },
  };
  const fakeWindow = {
    addEventListener(name, fn) {
      const set = listeners.get(name) || new Set();
      set.add(fn);
      listeners.set(name, set);
    },
    removeEventListener(name, fn) {
      listeners.get(name)?.delete(fn);
    },
  };
  const modules = {
    react: hooks,
    '../lib/manual-shoe-parts': manual,
    '../lib/position-design': positions,
    '../lib/visible-material-regions': visible,
    '../lib/material-texture-classifier': classifier,
    '../lib/material-learning-client': {
      extractOriginalMaterialFeatures: extract,
      loadBundledMaterialSamples: async () => [],
    },
    '../lib/material-model-client': {
      suggestOriginalMaterialModel: (...args) => {
        modelCalls.push(args);
        return predict(...args);
      },
    },
    '../lib/material-learning-store': {
      MATERIAL_LEARNING_EVENT: 'learning-change',
      materialOriginalHash: async (file) =>
        file.name === 'new.png' ? 'c'.repeat(64) : sourceHash,
      materialMaskHash: hashMask,
      readSamples: read,
      mineHistoricalSamples: async () => ({ recorded: 0, duplicates: 0 }),
      recordSample: async (...args) => {
        records.push(args);
        return record(...args);
      },
    },
  };
  const exports = {};
  compileFunction(transpile('material-learning-panel'), [
    'require',
    'exports',
    'React',
    'window',
  ])(
    (name) => {
      assert.ok(modules[name], name);
      return modules[name];
    },
    exports,
    React,
    fakeWindow,
  );
  const props = {
    accountId: 'account-a',
    source,
    map: initialMap,
    history,
    onSuggestions: (value) => suggestions.push(value),
    onFill: (...args) => fills.push(args),
  };
  function render() {
    stateIndex = 0;
    refIndex = 0;
    effectIndex = 0;
    dirty = false;
    tree = exports.MaterialLearningPanel(props);
    for (const effect of effects)
      if (effect.pending) {
        effect.pending = false;
        effect.cleanup?.();
        effect.cleanup = effect.fn();
      }
    return tree;
  }
  async function flush() {
    let quiet = 0;
    for (let n = 0; n < 30; n++) {
      if (dirty) {
        render();
        quiet = 0;
      }
      await tick();
      if (!dirty && ++quiet >= 3) return tree;
    }
    throw Error('材质学习页面持续重复渲染');
  }
  function button(label) {
    const matches = all(
      tree,
      (node) => node.type === 'button' && text(node) === label,
    );
    assert.equal(matches.length, 1, label);
    return matches[0].props;
  }
  return {
    props,
    exports,
    suggestions,
    fills,
    records,
    modelCalls,
    render,
    flush,
    button,
    tree: () => tree,
    update(patch) {
      Object.assign(props, patch);
      dirty = true;
      render();
    },
    unmount() {
      for (const effect of effects) effect.cleanup?.();
    },
    emit(account) {
      for (const fn of listeners.get('learning-change') || [])
        fn({ detail: { account } });
    },
  };
}

function smartFixture(initial = map(), panel = panelFixture()) {
  const values = [],
    refs = [];
  let si = 0,
    ri = 0;
  const props = {
    accountId: 'account-a',
    source: { file: original, url: 'original' },
    value: initial,
    hashSource: async () => sourceHash,
    onChange: (value) => {
      props.value = value;
    },
  };
  const React = {
    Fragment: 'fragment',
    createElement: (type, props, ...children) => ({
      type,
      props: { ...props, children },
    }),
  };
  const hooks = {
    useState: (init) => {
      const i = si++;
      if (!(i in values))
        values[i] = typeof init === 'function' ? init() : init;
      return [
        values[i],
        (next) => {
          values[i] = typeof next === 'function' ? next(values[i]) : next;
        },
      ];
    },
    useRef: (init) => (refs[ri++] ??= { current: init }),
    useMemo: (fn) => fn(),
    useEffect: () => {},
  };
  const modules = {
    react: hooks,
    '../lib/drawn-selection': drawn,
    '../lib/mixed-region-operations': mixed,
    '../lib/manual-shoe-parts': manual,
    '../lib/part-mask': geometry,
    '../lib/part-candidate-curation': curation,
    '../lib/part-region-conflicts': conflicts,
    '../lib/reviewed-shoe-regions': reviewed,
    '../lib/confirmed-shoe-regions-store': confirmedRegions,
    '../lib/visible-material-regions': visible,
    './joint-shoe-analysis-coordinator':{JointShoeAnalysisCoordinator:()=>null},'./material-learning-panel': panel.exports,
    '../lib/shoe-part-client': {
      ShoePartClient: class {
        close() {}
      },
    },
  };
  const exports = {};
  compileFunction(transpile('smart-shoe-part-picker'), [
    'require',
    'exports',
    'React',
  ])(
    (name) => {
      assert.ok(modules[name], name);
      return modules[name];
    },
    exports,
    React,
  );
  const render = () => {
    si = 0;
    ri = 0;
    return exports.SmartShoePartPicker(props);
  };
  render();
  values[1] = sourceHash;
  values[2] = { width, height };
  values[5] = false;
  const one = (predicate) => {
    const items = all(render(), predicate);
    assert.equal(items.length, 1);
    return items[0].props;
  };
  return {
    props,
    panel,
    render,
    learning: () =>
      one((node) => node.type === panel.exports.MaterialLearningPanel),
    button: (label) =>
      one((node) => node.type === 'button' && text(node) === label),
    field: (label) => one(node => node.props?.['aria-label'] === label),
    inspect() {
      one(
        (node) =>
          node.type === 'button' &&
          (node.props?.['aria-label'] === '选择候选范围 1' ||
            text(node).startsWith('1. ')),
      ).onClick();
    },
  };
}

test('suggesting and prefilling an unknown region never confirms or records it and the map update settles', async () => {
  const f = panelFixture({ read: async () => [saved()] });
  const changes = [];
  f.props.onFill = (hash, rows) => {
    changes.push(rows);
    f.update({
      map: {
        ...f.props.map,
        parts: f.props.map.parts.map((part) => ({
          ...part,
          material: rows[0].material,
        })),
      },
    });
  };
  f.render();
  await f.flush();
  assert.equal(changes.length, 1);
  assert.equal(f.props.map.parts[0].material, 'leather');
  assert.equal(f.props.map.parts[0].confirmed, false);
  assert.equal(f.props.map.parts[0].selected, false);
  assert.equal(f.props.map.parts[0].candidate, true);
  assert.equal(f.records.length, 0);
  f.unmount();
});

test('the mounted material panel runs the new original-photo model but never fills, confirms or learns its raw eight-class draft', async () => {
  const f = panelFixture();
  f.render();
  await f.flush();
  const suggestion = f.suggestions.at(-1).part1;
  assert.equal(f.modelCalls.length, 1);
  assert.equal(f.modelCalls[0][0], original);
  assert.deepEqual(f.modelCalls[0][1], mask);
  assert.equal(suggestion.status, 'ambiguous');
  assert.deepEqual(suggestion.candidates, [], 'raw fabric/synthetic must not map to a craft permission');
  assert.deepEqual(suggestion.model.rawCandidates, modelDraft().rawCandidates);
  assert.equal(f.fills.length, 0);
  assert.equal(f.records.length, 0);
  assert.equal(f.props.map.parts[0].material, 'unknown');
  assert.equal(f.props.map.parts[0].confirmed, false);
  assert.equal(f.props.map.parts[0].selected, false);
  assert.equal(f.exports.materialCandidateNames(suggestion), '合成材料（具体类型待确认） / 织物（布/针织待确认）');
  assert.ok(!text(f.tree()).includes('已学习你确认'));
  f.unmount();
});

test('same-photo active confirmation wins before inference and a confirmed part never runs the new model', async () => {
  for (const initialMap of [map(), map({ confirmed: true, candidate: false, material: 'mesh', selected: true })]) {
    const f = panelFixture({ read: async () => [saved()], initialMap });
    f.render();
    await f.flush();
    assert.equal(f.modelCalls.length, 0);
    assert.equal(f.suggestions.at(-1).part1?.status, initialMap.parts[0].confirmed ? undefined : 'known');
    assert.equal(initialMap.parts[0].material, initialMap.parts[0].confirmed ? 'mesh' : 'unknown');
    assert.equal(f.fills.length, initialMap.parts[0].confirmed ? 0 : 1);
    f.unmount();
  }
  const f = panelFixture({ initialMap: map({ confirmed: true, candidate: false, material: 'rubber', selected: true }) });
  f.render(); await f.flush();
  assert.equal(f.modelCalls.length, 0);
  assert.equal(f.fills.length, 0);
  f.unmount();
});

test('a displayed model draft stays separate when the actual picker material control is overridden and confirmed', async () => {
  const f = smartFixture();
  f.learning().onSuggestions({ part1: { status: 'ambiguous', candidates: [], evidence: [], reason: '待核对', model: modelDraft() } });
  assert.equal(f.props.value.parts[0].material, 'unknown');
  f.inspect();
  f.field('当前部件材质').onChange({ target: { value: 'mesh' } });
  assert.equal(f.props.value.parts[0].material, 'mesh');
  assert.equal(f.props.value.parts[0].confirmed, false);
  assert.equal(f.props.value.parts[0].selected, false);
  assert.equal(f.panel.records.length, 0);
  f.button('确认材质并参与设计').onClick();
  await tick();
  assert.equal(f.props.value.parts[0].material, 'mesh');
  assert.equal(f.props.value.parts[0].confirmed, true);
  assert.equal(f.panel.records.length, 1);
  assert.equal(f.panel.records[0][1].featureVersion, 'material-texture-v1');
  assert.equal(f.panel.records[0][1].features.length, 60);
});

test('unreviewed history and a different feature schema are not treated as exact user-confirmed material', async () => {
  for (const row of [saved({ status: 'needs-review', provenance: 'historical-confirmation' }), saved({ featureVersion: 'future-features' }), saved({ provenance: 'historical-confirmation' })]) {
    const f = panelFixture({ read: async () => [row] });
    f.render(); await f.flush();
    assert.equal(f.suggestions.at(-1).part1.status, 'ambiguous');
    assert.equal(f.modelCalls.length, 1);
    assert.equal(f.fills.length, 0);
    f.unmount();
  }
});

test('a withdrawn or conflicting active record cannot remain known while a new model attempt is pending', async () => {
  let rows = [saved()];
  const f = panelFixture({ read: async () => rows, predict: () => new Promise(() => {}) });
  f.render(); await f.flush();
  assert.equal(f.suggestions.at(-1).part1.status, 'known');
  rows = [];
  f.emit('account-a'); await f.flush();
  assert.equal(f.suggestions.at(-1).part1?.status, undefined);
  assert.equal(f.modelCalls.length, 1);
  f.unmount();
});

test('the actual picker passes only boundary-checked automatic regions to analysis and rejects their premature memory fill', () => {
  const f = smartFixture({ ...map(), parts: [part({ id: 'macro_1' })] });
  assert.deepEqual(f.learning().eligiblePartIds, []);
  f.learning().onFill(sourceHash, [{ id: 'macro_1', material: 'mesh', mask }]);
  assert.equal(f.props.value.parts[0].material, 'unknown');
  f.inspect();
  f.button('范围已核对，继续选材质').onClick();
  assert.deepEqual(f.learning().eligiblePartIds, ['macro_1']);
});

test('protected, locked, boundary-warning and unchecked-boundary regions never run material inference', async () => {
  const f = panelFixture({ initialMap: { ...map(), parts: [
    part({ id: 'protected', kind: 'outsole' }),
    part({ id: 'logo', kind: 'logo' }),
    part({ id: 'lace', kind: 'lace' }),
    part({ id: 'locked', confirmed: true, candidate: false, selected: false }),
    part({ id: 'warning', boundaryWarning: '先修边' }),
    part({ id: 'unchecked' }),
  ] } });
  f.props.eligiblePartIds = ['protected', 'logo', 'lace', 'locked', 'warning'];
  f.render(); await f.flush();
  assert.equal(f.modelCalls.length, 0);
  assert.equal(f.fills.length, 0);
  assert.deepEqual(f.suggestions.at(-1), {});
  f.unmount();
});

test('model failure leaves the editable material and prior draft suggestion intact and a retry uses the actual handler', async () => {
  let calls = 0;
  const f = panelFixture({ initialMap: map({ material: 'mesh' }), predict: async () => {
    if (++calls > 1) throw Error('资源读取失败');
    return modelDraft();
  } });
  f.render(); await f.flush();
  const before = f.suggestions.at(-1).part1;
  f.button('重试材质分析').onClick();
  await f.flush();
  assert.equal(calls, 2);
  assert.deepEqual(f.suggestions.at(-1).part1, before);
  assert.equal(f.props.map.parts[0].material, 'mesh');
  assert.equal(f.fills.length, 0);
  assert.match(text(f.tree()), /资源读取失败.*原有材质与设计稿保持/);
  f.unmount();
});

test('insufficient native detail and mismatched model source or mask hashes cannot become material assignments', async () => {
  for (const output of [modelDraft({ status: 'insufficient', rawCandidates: [], samples: [], reason: '原生内部细节不足' }), modelDraft({ sourceHash: 'f'.repeat(64) }), modelDraft({ maskHash: 'f'.repeat(64) })]) {
    const f = panelFixture({ predict: async () => output });
    f.render(); await f.flush();
    const result = f.suggestions.at(-1).part1;
    assert.equal(result.status, 'insufficient');
    assert.deepEqual(result.candidates, []);
    assert.ok(!result.model?.rawCandidates.length);
    assert.equal(f.props.map.parts[0].material, 'unknown');
    assert.equal(f.fills.length, 0);
    assert.equal(f.records.length, 0);
    f.unmount();
  }
});

test('cancel, account, photo and same-photo mask changes abort inference and ignore late candidates or progress', async () => {
  for (const change of ['cancel', 'account', 'photo', 'mask']) {
    const pending = deferred(); let calls = 0;
    const f = panelFixture({ predict: () => ++calls === 1 ? pending.promise : new Promise(() => {}) });
    f.render(); await f.flush();
    const options = f.modelCalls[0][2];
    options.onProgress('正在下载本机模型 35%');
    await f.flush();
    assert.match(text(f.tree()), /35%/);
    if (change === 'cancel') f.button('取消材质分析').onClick();
    if (change === 'account') f.update({ accountId: 'account-b' });
    if (change === 'photo') f.update({ source: { file: new File(['new'], 'new.png'), url: 'new' }, map: undefined });
    if (change === 'mask') f.update({ map: { ...map(), parts: [part({ mask: geometry.encodePartMask(new Uint8Array(width * height).fill(1), width, height) })] }, eligiblePartIds: [] });
    await f.flush();
    assert.equal(options.signal.aborted, true, change);
    f.suggestions.length = 0;
    options.onProgress('迟到旧进度');
    pending.resolve(modelDraft());
    await f.flush();
    assert.ok(f.suggestions.every(value => !value.part1?.model), change);
    assert.ok(!text(f.tree()).includes('迟到旧进度'), change);
    assert.equal(f.fills.length, 0);
    assert.equal(f.records.length, 0);
    f.unmount();
  }
});

test('original-detail disclosure uses runtime native-photo coordinates and frames checks as questions rather than observed truth', () => {
  const f = panelFixture();
  const tree = f.exports.MaterialCandidateDetail({ source: { file: original, url: 'blob:real-original' }, suggestion: { status: 'ambiguous', candidates: [], evidence: [], reason: '', model: modelDraft() } });
  const image = all(tree, node => node.type === 'img')[0];
  assert.equal(image.props.src, 'blob:real-original');
  const scale = 180 / 336;
  assert.equal(image.props.style.left, -432 * scale);
  assert.equal(image.props.style.top, -282 * scale);
  assert.equal(image.props.style.width, 1568 * scale);
  assert.match(text(tree), /336×336 像素/);
  assert.match(text(tree), /并非模型已看到/);
  assert.match(text(tree), /布\/针织待确认/);
  assert.match(text(tree), /不能只凭皮纹判为合成革/);
});

test('an account change cannot use another account’s delayed or previously loaded exact material records', async () => {
  const loadingB = deferred();
  const f = panelFixture({
    read: async (account) =>
      account === 'account-a' ? [saved()] : loadingB.promise,
  });
  f.render();
  await f.flush();
  f.fills.length = 0;
  f.suggestions.length = 0;
  f.update({ accountId: 'account-b' });
  await f.flush();
  assert.equal(f.fills.length, 0, '旧账号样本不能填入新账号原鞋');
  assert.ok(
    f.suggestions.every((rows) => !rows.part1 || rows.part1.status !== 'known'),
  );
  loadingB.resolve([]);
  await f.flush();
  f.unmount();
});

test('stale source analysis stops before applying suggestions or prefills to a new shoe', async () => {
  const oldRead = deferred();
  const f = panelFixture({ read: () => oldRead.promise });
  f.render();
  f.update({
    source: { file: new File(['new'], 'new.png'), url: 'new' },
    map: undefined,
  });
  oldRead.resolve([saved()]);
  await f.flush();
  assert.equal(f.fills.length, 0);
  assert.ok(f.suggestions.every((rows) => Object.keys(rows).length === 0));
  f.unmount();
});

test('a mismatched photo cannot borrow an exact old-photo material record from a transient stale map', async () => {
  const f = panelFixture({
    read: async () => [saved()],
    source: { file: new File(['different'], 'new.png'), url: 'new' },
  });
  f.render();
  await f.flush();
  assert.equal(f.fills.length, 0);
  assert.ok(
    f.suggestions.every((rows) => !rows.part1 || rows.part1.status !== 'known'),
  );
  f.unmount();
});

test('a slower old sample refresh cannot replace a newer correction in the same account', async () => {
  const old = deferred(),
    fresh = deferred();
  let reads = 0;
  const f = panelFixture({
    read: () =>
      ++reads === 1
        ? Promise.resolve([])
        : reads === 2
          ? old.promise
          : fresh.promise,
  });
  f.render();
  await f.flush();
  f.emit('account-a');
  f.emit('account-a');
  fresh.resolve([saved({ material: 'mesh' })]);
  await f.flush();
  assert.equal(f.suggestions.at(-1).part1.candidates[0].material, 'mesh');
  old.resolve([saved({ material: 'leather' })]);
  await f.flush();
  assert.equal(f.suggestions.at(-1).part1.candidates[0].material, 'mesh');
  f.unmount();
});

test('a real material confirmation helper passes the original, confirmed region and feature version to sample storage', async () => {
  const f = panelFixture();
  const confirmed = map({
    candidate: false,
    confirmed: true,
    selected: true,
    material: 'mesh',
  });
  await f.exports.learnConfirmedMaterial(
    'account-a',
    original,
    confirmed,
    'part1',
  );
  assert.equal(f.records.length, 1);
  const [account, input] = f.records[0];
  assert.equal(account, 'account-a');
  assert.equal(input.original, original);
  assert.equal(input.map, confirmed);
  assert.equal(input.partId, 'part1');
  assert.equal(input.provenance, 'user-confirmed');
  assert.equal(input.featureVersion, classifier.MATERIAL_TEXTURE_VERSION);
});

test('the actual numbered picker confirmation records the new human material while suggestions grant no design permission', async () => {
  const f = smartFixture();
  f.learning().onFill(sourceHash, [{ id: 'part1', material: 'mesh', mask }]);
  assert.equal(f.props.value.parts[0].material, 'mesh');
  assert.equal(f.props.value.parts[0].confirmed, false);
  assert.equal(f.props.value.parts[0].selected, false);
  assert.equal(f.panel.records.length, 0);
  f.inspect();
  f.button('确认材质并参与设计').onClick();
  await tick();
  assert.equal(f.props.value.parts[0].confirmed, true);
  assert.equal(f.props.value.parts[0].selected, true);
  assert.equal(f.panel.records.length, 1);
  assert.equal(f.panel.records[0][1].map.parts[0].material, 'mesh');
});

test('a delayed earlier material confirmation cannot overwrite a newer explicit correction for the same original region', async () => {
  const earlier = deferred();
  let calls = 0;
  const f = panelFixture({
    extract: () =>
      ++calls === 1
        ? earlier.promise
        : Promise.resolve({
            features: Array(60).fill(0.1),
            quality: { usable: true },
          }),
  });
  const first = f.exports.learnConfirmedMaterial(
    'account-a',
    original,
    map({
      candidate: false,
      confirmed: true,
      selected: true,
      material: 'mesh',
    }),
    'part1',
  );
  await f.exports.learnConfirmedMaterial(
    'account-a',
    original,
    map({
      candidate: false,
      confirmed: true,
      selected: true,
      material: 'leather',
    }),
    'part1',
  );
  earlier.resolve({ features: Array(60).fill(0.1), quality: { usable: true } });
  await first;
  assert.equal(
    f.records.at(-1)[1].map.parts[0].material,
    'leather',
    '最后明确确认的材质应继续有效',
  );
});

test('stale masks, other source photos and locked or already confirmed regions cannot receive an automatic material fill', () => {
  const f = smartFixture();
  const before = structuredClone(f.props.value);
  f.learning().onFill('c'.repeat(64), [
    { id: 'part1', material: 'mesh', mask },
  ]);
  assert.deepEqual(f.props.value, before);
  const differentMask = geometry.encodePartMask(
    new Uint8Array(width * height).fill(1),
    width,
    height,
  );
  f.learning().onFill(sourceHash, [
    { id: 'part1', material: 'mesh', mask: differentMask },
  ]);
  assert.deepEqual(f.props.value, before);
  f.props.value = map({
    candidate: false,
    confirmed: true,
    selected: true,
    material: 'leather',
  });
  const confirmed = structuredClone(f.props.value);
  f.learning().onFill(sourceHash, [{ id: 'part1', material: 'mesh', mask }]);
  assert.deepEqual(f.props.value, confirmed);
  f.props.value = map({
    candidate: false,
    confirmed: true,
    selected: false,
    material: 'unknown',
  });
  const locked = structuredClone(f.props.value);
  f.learning().onFill(sourceHash, [{ id: 'part1', material: 'mesh', mask }]);
  assert.deepEqual(f.props.value, locked);
});

test('locking a region for preservation cannot turn an untouched suggested material into a human training label', async () => {
  const f = smartFixture();
  f.learning().onFill(sourceHash, [{ id: 'part1', material: 'mesh', mask }]);
  f.inspect();
  f.button('锁定并保留原样').onClick();
  await tick();
  assert.equal(f.props.value.parts[0].selected, false);
  assert.equal(f.props.value.parts[0].confirmed, true);
  assert.equal(f.panel.records.length, 0, '锁定保留不是确认材质标签');
});

test('an open historical preview cannot be confirmed into a different account after account switching', async () => {
  const previousBitmap = globalThis.createImageBitmap,
    previousDocument = globalThis.document;
  globalThis.createImageBitmap = async () => ({ width, height, close() {} });
  globalThis.document = {
    createElement() {
      return {
        getContext() {
          return { drawImage() {} };
        },
        toBlob(callback) {
          callback(new Blob(['original-crop'], { type: 'image/png' }));
        },
      };
    },
  };
  const historical = map({
    candidate: false,
    confirmed: true,
    selected: true,
    material: 'mesh',
  });
  const entry = saved({
    status: 'needs-review',
    material: 'mesh',
    width,
    height,
    bounds: { x: 0.1, y: 0.1, width: 0.7, height: 0.7 },
  });
  const history = {
    drafts: [
      {
        originals: [{ viewId: 'left_outer', file: original }],
        originalPartMap: historical,
      },
    ],
  };
  const f = panelFixture({
    read: async (account) => (account === 'account-a' ? [entry] : []),
    history,
  });
  try {
    f.render();
    await f.flush();
    f.button('查看原鞋局部').onClick();
    await f.flush();
    assert.ok(all(f.tree(), (node) => node.type === 'img').length);
    f.update({ accountId: 'account-b', history: {} });
    await f.flush();
    const stale = all(
      f.tree(),
      (node) => node.type === 'button' && text(node) === '材质正确，加入学习',
    );
    if (stale.length) {
      stale[0].props.onClick();
      await f.flush();
    }
    assert.equal(f.records.length, 0, '旧账号预览不能写到新账号');
    assert.equal(stale.length, 0, '切账号应关闭旧原鞋预览');
  } finally {
    f.unmount();
    globalThis.createImageBitmap = previousBitmap;
    globalThis.document = previousDocument;
  }
});

test('a normal drawn-scope workspace can review the original crop found by historical mining', async () => {
  const previousBitmap = globalThis.createImageBitmap,
    previousDocument = globalThis.document;
  globalThis.createImageBitmap = async () => ({ width, height, close() {} });
  globalThis.document = {
    createElement() {
      return {
        getContext() {
          return { drawImage() {} };
        },
        toBlob(callback) {
          callback(new Blob(['original-crop'], { type: 'image/png' }));
        },
      };
    },
  };
  const historical = map({
    candidate: false,
    confirmed: true,
    selected: true,
    material: 'mesh',
  });
  const history = {
    uploads: [{ viewId: 'left_outer', file: original }],
    originalPartMap: {
      flow: 'scope-choice-v4138',
      mode: 'drawn',
      drawn: historical,
    },
  };
  const entry = saved({
    status: 'needs-review',
    material: 'mesh',
    width,
    height,
    bounds: { x: 0.1, y: 0.1, width: 0.7, height: 0.7 },
  });
  const f = panelFixture({ read: async () => [entry], history });
  try {
    f.render();
    await f.flush();
    f.button('查看原鞋局部').onClick();
    await f.flush();
    assert.equal(
      all(f.tree(), (node) => node.type === 'img').length,
      1,
      '当前入口正常保存的wrapper原鞋必须可以预览',
    );
  } finally {
    f.unmount();
    globalThis.createImageBitmap = previousBitmap;
    globalThis.document = previousDocument;
  }
});
