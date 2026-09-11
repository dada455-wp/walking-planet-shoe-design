import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildBatchDiversityPlan, changeMaskSimilarity } from '../lib/design-diversity.ts';

const cyclingRandom = () => {
  let value = 0;
  return length => value++ % length;
};

test('a five-design batch assigns three true full-panel recolor families', () => {
  const plan = buildBatchDiversityPlan(5, cyclingRandom());
  assert.equal(plan.length, 5);
  assert.equal(new Set(plan.map(item => item.name)).size, 5);
  assert.equal(plan.filter(item => item.wholePanel).length, 3);
  assert.ok(plan.filter(item => item.wholePanel).every(item => /完整|整片/.test(item.required)));
  assert.ok(plan.filter(item => item.wholePanel).every(item => /皮革|合成革|TPU|橡胶|网布|飞织|开放针织/.test(`${item.style}${item.required}${item.forbidden}`)));
});

test('a ten-design batch assigns exactly five full-panel designs', () => {
  const plan = buildBatchDiversityPlan(10, cyclingRandom());
  assert.equal(plan.filter(item => item.wholePanel).length, 5);
});

test('five-or-more batches reserve an outer-upper graphic combination family', () => {
  for (const count of [5, 10, 15, 20, 30]) {
    const plan = buildBatchDiversityPlan(count, cyclingRandom());
    const graphic = plan.find(item => item.name === '鞋帮图案联动');
    assert.ok(graphic, `missing graphic family for ${count}`);
    assert.match(graphic.required, /完整外侧鞋帮原裁片/);
    assert.match(graphic.required, /Logo 配色／外描边|相邻实体裁片/);
  }
});

test('large non-metal logos can be a full-panel hero without changing brand identity', () => {
  const diversity = readFileSync(new URL('../lib/design-diversity.ts', import.meta.url), 'utf8');
  const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
  for (const phrase of ['大Logo主视觉', '非金属 Logo', '多字母 Logo', '金属 Logo', '拼写、顺序、间距']) {
    assert.ok(diversity.includes(phrase), phrase);
    assert.ok(page.includes(phrase), phrase);
  }
  assert.match(page, /不能绕开 Logo 只设计周边/);
});

test('the thirty-design option cycles through every diverse family without missing assignments', () => {
  const plan = buildBatchDiversityPlan(30, cyclingRandom());
  assert.equal(plan.length, 30);
  assert.ok(plan.every(item => item.name && item.required && item.forbidden));
  assert.equal(plan.filter(item => item.wholePanel).length, 15);
  assert.ok(new Set(plan.map(item => item.name)).size >= 12);
});

test('change-mask similarity ignores color names and compares where the design changed', () => {
  assert.equal(changeMaskSimilarity(Uint8Array.from([1, 1, 0, 0]), Uint8Array.from([1, 1, 0, 0])), 1);
  assert.equal(changeMaskSimilarity(Uint8Array.from([1, 1, 0, 0]), Uint8Array.from([0, 0, 1, 1])), 0);
  assert.equal(changeMaskSimilarity(Uint8Array.from([1, 1, 1, 0]), Uint8Array.from([1, 1, 0, 0])), 2 / 3);
});

test('generation compares siblings and rejects a color-only layout repeat', () => {
  const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
  const route = readFileSync(new URL('../app/api/design/route.ts', import.meta.url), 'utf8');
  assert.match(page, /const diversityPlan = buildBatchDiversityPlan\(count, randomIndex\)/);
  assert.match(page, /const siblingAvoid = seeds/);
  assert.match(page, /changeMaskSimilarity\(existing, changeMask\) >= 0\.8/);
  assert.match(page, /构图区域或实际强调色过于相似，已拒收/);
  assert.match(route, /Changing only the colors is a failed distinction/);
  assert.match(route, /STYLE ACCEPTANCE TEST/);
});
