import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeDesignName } from '../lib/design-naming.ts';
import {
  DESIGN_NAME_HISTORY_LIMIT,
  mergeNameHistory,
  normalizeNameHistory,
} from '../lib/design-name-history.ts';

function readHistory(value) {
  const result = normalizeNameHistory(value);
  assert.equal(result.status, 'compatible');
  return result.history;
}

test('an omitted legacy log can seed old draft names without changing drafts', () => {
  const drafts = [
    { id: 'old-a', name: '星河·向光', imageUrl: 'fixture:old-master' },
    { id: 'old-b', name: '赤霞新生', originalDetailReviews: { status: 'matched' } },
  ];
  const original = structuredClone(drafts);
  const history = mergeNameHistory(readHistory(undefined), drafts.map(draft => draft.name));
  assert.deepEqual(history, { version: 1, names: ['星河·向光', '赤霞新生'] });
  assert.deepEqual(drafts, original);
  assert.deepEqual(Object.keys(history).sort(), ['names', 'version']);
  assert.doesNotMatch(JSON.stringify(history), /imageUrl|fixture:|originalDetailReviews/);
});

test('serialized history survives refresh and retains names after their drafts are deleted', () => {
  let workspace = {
    drafts: [{ id: 'delete-me', name: '海蓝逐浪' }],
    designNameHistory: mergeNameHistory(readHistory(undefined), ['海蓝逐浪', '桃雾盛放']),
  };
  workspace.drafts = [];
  workspace = JSON.parse(JSON.stringify(workspace));
  const restored = readHistory(workspace.designNameHistory);
  assert.deepEqual(restored.names, ['海蓝逐浪', '桃雾盛放']);
  const next = mergeNameHistory(restored, ['苔光新生']);
  assert.deepEqual(next.names, ['海蓝逐浪', '桃雾盛放', '苔光新生']);
  assert.deepEqual(workspace.drafts, []);
});

test('normalization shares the naming key while preserving the latest exact display string', () => {
  const display = '  Ｎｅｏｎ　·　星河  ';
  const history = readHistory({
    version: 1,
    names: ['neon星河', '赤霞新生', 'NEON-星河', display, '   ', '···'],
  });
  assert.equal(normalizeDesignName(display), normalizeDesignName('neon星河'));
  assert.deepEqual(history.names, ['赤霞新生', display]);
  const composed = readHistory({ version: 1, names: ['Café·向光', 'Cafe\u0301 向光'] });
  assert.deepEqual(composed.names, ['Cafe\u0301 向光']);
});

test('a repeated use moves to newest and never mutates an earlier snapshot', () => {
  const previous = Object.freeze({ version: 1, names: Object.freeze(['星河向光', '赤霞新生', '海蓝逐浪']) });
  const incoming = Object.freeze(['星河·向光', '桃雾盛放', '赤霞 新 生']);
  const next = mergeNameHistory(previous, incoming);
  assert.deepEqual(next.names, ['海蓝逐浪', '星河·向光', '桃雾盛放', '赤霞 新 生']);
  assert.deepEqual(previous.names, ['星河向光', '赤霞新生', '海蓝逐浪']);
  assert.deepEqual(incoming, ['星河·向光', '桃雾盛放', '赤霞 新 生']);
});

test('normalization and merging bound the most recent unique names at 1024', () => {
  assert.equal(DESIGN_NAME_HISTORY_LIMIT, 1024);
  const names = Array.from({ length: DESIGN_NAME_HISTORY_LIMIT + 10 }, (_, index) => `星河向光${index}`);
  const history = readHistory({ version: 1, names });
  assert.equal(history.names.length, DESIGN_NAME_HISTORY_LIMIT);
  assert.deepEqual(history.names, names.slice(10));
  const oldestRetained = history.names[0];
  const next = mergeNameHistory(history, [oldestRetained, '桃雾盛放']);
  assert.equal(next.names.length, DESIGN_NAME_HISTORY_LIMIT);
  assert.equal(next.names[0], names[12], 'An actually reused old name remains; the next-oldest name is pruned');
  assert.deepEqual(next.names.slice(-2), [oldestRetained, '桃雾盛放']);
});

test('caller-owned account logs and batch reservation sets stay independent', () => {
  const accountA = { designNameHistory: mergeNameHistory(readHistory(undefined), ['星河向光']) };
  const accountB = { designNameHistory: mergeNameHistory(readHistory(undefined), ['赤霞新生']) };
  const beforeB = structuredClone(accountB);
  const batchReserved = new Set(accountA.designNameHistory.names.map(normalizeDesignName));
  // A synchronous reservation is visible to the next candidate in the batch,
  // even before a UI state update or the final recovery-record save occurs.
  const reserve = name => {
    const key = normalizeDesignName(name);
    if (batchReserved.has(key)) return false;
    batchReserved.add(key);
    accountA.designNameHistory = mergeNameHistory(accountA.designNameHistory, [name]);
    return true;
  };
  assert.equal(reserve('海蓝逐浪'), true);
  assert.equal(reserve('海蓝·逐浪'), false);
  assert.equal(reserve('星河 向光'), false);
  assert.deepEqual(accountA.designNameHistory.names, ['星河向光', '海蓝逐浪']);
  assert.deepEqual(accountB, beforeB);
  assert.deepEqual(readHistory(undefined).names, [], 'There is no module-global cross-account memory');
});

test('future versions remain opaque and cannot be downgraded by merging', () => {
  const raw = { version: 2, names: ['星河向光'], futureState: { retained: true } };
  const original = structuredClone(raw);
  const result = normalizeNameHistory(raw);
  assert.equal(result.status, 'unsupported');
  assert.strictEqual(result.raw, raw);
  assert.equal('history' in result, false);
  assert.throws(() => mergeNameHistory(raw, ['桃雾盛放']), /Preserve the original record/);
  assert.deepEqual(raw, original);
});

for (const [label, raw] of Object.entries({
  null: null,
  'a bare list': ['星河向光'],
  'a string': '星河向光',
  'missing version': { names: ['星河向光'] },
  'a string version': { version: '1', names: ['星河向光'] },
  'missing names': { version: 1 },
  'non-array names': { version: 1, names: '星河向光' },
  'non-string entries': { version: 1, names: ['星河向光', 3] },
  'sparse entries': { version: 1, names: Array(1) },
})) test(`a malformed log (${label}) is preserved instead of silently reset`, () => {
  const result = normalizeNameHistory(raw);
  assert.equal(result.status, 'invalid');
  assert.strictEqual(result.raw, raw);
  assert.equal('history' in result, false);
  assert.throws(() => mergeNameHistory(raw, ['桃雾盛放']), /Preserve the original record/);
});

test('runtime malformed incoming entries are rejected without changing the saved history', () => {
  const previous = mergeNameHistory(readHistory(undefined), ['海蓝逐浪']);
  assert.throws(() => mergeNameHistory(previous, ['桃雾盛放', { imageUrl: 'fixture:private-image' }]), /display-name strings/);
  assert.deepEqual(previous.names, ['海蓝逐浪']);
});
