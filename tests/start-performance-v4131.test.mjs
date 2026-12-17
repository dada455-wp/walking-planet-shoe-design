import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import {
  buildBatchColorPlan,
  buildBatchColorPlanAsync,
} from '../lib/color-dna.ts';
import { buildCoherentDesignCandidatesAsync } from '../lib/design-hypothesis.ts';
import { cachePartRender } from '../lib/part-render-cache.ts';
import { runCooperatively, cooperativeMap } from '../lib/cooperative-work.ts';
import { workflow, plan } from './helpers/design-workflow-fixture.mjs';
const digest = (value) =>
  createHash('sha256').update(JSON.stringify(value)).digest('hex');
const baselines = JSON.parse(
  readFileSync(
    new URL('./fixtures/color-performance-v4131.json', import.meta.url),
  ),
);
const argsFor = (row) => {
  let rng = row.seed;
  const args = [
    row.count,
    row.base,
    (n) => {
      rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0;
      return Math.floor((rng / 4294967296) * n);
    },
    [],
    new Set(),
    new Set(),
    new Set(),
    [],
    [],
    { palettes: [{ colors: '蓝色与白色', ratio: '蓝 70% / 白 30%' }] },
    { originalColorRole: row.preserve ? 'preserve' : 'open' },
  ];
  return { args, getRng: () => rng };
};
test('cached color calculations preserve all baseline outputs, random draws and original-color policies', async () => {
  for (const row of baselines) {
    for (const fn of [buildBatchColorPlan, buildBatchColorPlanAsync]) {
      const { args, getRng } = argsFor(row),
        out = await fn(...args);
      assert.equal(digest(out), row.hash, JSON.stringify(row));
      assert.equal(getRng(), row.rng);
    }
  }
});
test('cooperative candidate planner preserves five old material/scope/Logo plans exactly', async () => {
  for (const row of JSON.parse(
    readFileSync(
      new URL('./fixtures/planning-performance-v4131.json', import.meta.url),
    ),
  )) {
    const sync = plan(row.options),
      out = await plan({
        ...row.options,
        planner: buildCoherentDesignCandidatesAsync,
      });
    assert.equal(digest(sync), row.hash);
    assert.equal(digest(out), row.hash);
  }
});
test('large palette preparation lets event-loop timers run while preserving every candidate', async () => {
  let ticks = 0;
  const timer = setInterval(() => ticks++, 1);
  try {
    const { args } = argsFor({ ...baselines[0], count: 600 });
    const out = await buildBatchColorPlanAsync(...args);
    assert.equal(out.length, 600);
    assert.ok(ticks > 3, 'timer/input tasks must execute during planning');
  } finally {
    clearInterval(timer);
  }
});
test('cooperative scheduling preserves callback order/errors and closes iterators on failure', async () => {
  const seen = [];
  const out = await runCooperatively(
    cooperativeMap([1, 2, 3], (v) => {
      seen.push(v);
      return v * 2;
    }),
    async () => {},
    0,
  );
  assert.deepEqual(out, [2, 4, 6]);
  assert.deepEqual(seen, [1, 2, 3]);
  let closed = false;
  function* failing() {
    try {
      yield;
      throw Error('stop');
    } finally {
      closed = true;
    }
  }
  await assert.rejects(
    runCooperatively(failing(), async () => {}),
    /stop/,
  );
  assert.equal(closed, true);
});
test('part rendering coalesces concurrent work, invalidates changed geometry/file and retries failures', async () => {
  let calls = 0;
  const cached = cachePartRender(async (map, file) => {
    calls++;
    await new Promise((r) => setTimeout(r, 1));
    if (map.fail) throw Error('render');
    return { map, file };
  });
  const map = { parts: [{ id: 'a' }] },
    file = new File(['original'], 'a.png');
  const [a, b] = await Promise.all([
    cached(map, file),
    cached(structuredClone(map), file),
  ]);
  assert.equal(a, b);
  assert.equal(calls, 1);
  await cached({ ...map, parts: [{ id: 'b' }] }, file);
  await cached(map, new File(['other'], 'a.png'));
  assert.equal(calls, 3);
  for (let i = 0; i < 2; i++)
    await assert.rejects(cached({ ...map, fail: true }, file), /render/);
  assert.equal(calls, 5);
});
test('ending or replacing a run during preparation never creates drafts or calls image services', async () => {
  for (const stage of ['color', 'plan'])
    for (const replace of [false, true]) {
      const r = await workflow({
        count: 10,
        uiDefaults: true,
        generationKind: 'batch',
        onPreparationStage: (at, context) => {
          if (at !== stage) return;
          if (replace) context.generationEpoch.current++;
          else context.runStateRef.current = 'ended';
        },
      });
      assert.equal(r.calls.length, 0);
      assert.equal(r.drafts.length, 0);
    }
});
