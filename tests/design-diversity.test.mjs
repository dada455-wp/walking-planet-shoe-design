import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildBatchDiversityPlan, changeMaskCoverage, changeMaskSimilarity, designDiversityFamilies } from '../lib/design-diversity.ts';

const cyclingRandom = () => {
  let value = 0;
  return length => value++ % length;
};

test('the detailed library is consolidated into nine executable parent DNA families', () => {
  assert.equal(designDiversityFamilies.length, 9);
  assert.equal(new Set(designDiversityFamilies.map(item => item.name)).size, 9);
  assert.ok(designDiversityFamilies.every(item => item.kind && item.required && item.forbidden));
  assert.equal(designDiversityFamilies.filter(item => item.graphicCount === 1).length, 1);
  assert.ok(designDiversityFamilies.filter(item => item.graphicCount === 0).every(item => /花卉|图形|插画/.test(item.forbidden)));
});

test('a five-design batch contains two color, one finish, one structure and one graphic direction', () => {
  const plan = buildBatchDiversityPlan(5, cyclingRandom());
  assert.equal(plan.length, 5);
  assert.equal(plan.filter(item => item.kind === 'color').length, 2);
  assert.equal(plan.filter(item => item.kind === 'finish').length, 1);
  assert.equal(plan.filter(item => item.kind === 'structure').length, 1);
  assert.equal(plan.filter(item => item.kind === 'graphic').length, 1);
});

test('larger batches preserve the 40/20/20/20 review mix', () => {
  for (const count of [10, 15, 20, 30]) {
    const plan = buildBatchDiversityPlan(count, cyclingRandom());
    assert.equal(plan.length, count);
    assert.equal(plan.filter(item => item.kind === 'color').length, count - 3 * Math.floor(count * 0.2));
    assert.equal(plan.filter(item => item.kind === 'finish').length, Math.floor(count * 0.2));
    assert.equal(plan.filter(item => item.kind === 'structure').length, Math.floor(count * 0.2));
    assert.equal(plan.filter(item => item.kind === 'graphic').length, Math.floor(count * 0.2));
  }
});

test('change-mask similarity ignores color names and compares where the design changed', () => {
  assert.equal(changeMaskSimilarity(Uint8Array.from([1, 1, 0, 0]), Uint8Array.from([1, 1, 0, 0])), 1);
  assert.equal(changeMaskSimilarity(Uint8Array.from([1, 1, 0, 0]), Uint8Array.from([0, 0, 1, 1])), 0);
  assert.equal(changeMaskSimilarity(Uint8Array.from([1, 1, 1, 0]), Uint8Array.from([1, 1, 0, 0])), 2 / 3);
  assert.equal(changeMaskCoverage(Uint8Array.from([1, 1, 0, 0])), 0.5);
});

test('generation compares history and retries twice when a result is weak or visually repetitive', () => {
  const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
  const route = readFileSync(new URL('../app/api/design/route.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(page, /const diversityPlan = buildBatchDiversityPlan\(count, randomIndex\)/);
  assert.match(page, /认证风格/);
  assert.match(page, /historicalVisualMetrics = await Promise\.allSettled/);
  assert.match(page, /sameOriginalFile\(historicalOriginal, currentLeftOriginal\)/);
  assert.match(page, /changeMaskSimilarity\(existing, changeMask\) >= 0\.64/);
  assert.match(page, /changeMaskCoverage\(changeMask\) < 0\.075/);
  assert.match(page, /weakExpressiveDraft \|\| visuallyRepeated \|\| colorRepeated/);
  assert.match(page, /qualityAttempt < 2/);
  assert.match(page, /REJECTED COMPOSITION DUPLICATE:[\s\S]*Do not trace or recolor the support cage/);
  assert.match(page, /REJECTED COLOR-FAMILY DUPLICATE/);
  assert.match(page, /自动差异化重做未返回，已保留当前成图/);
  assert.doesNotMatch(page, /构图区域或实际强调色过于相似，已拒收/);
  assert.match(route, /MASTER DESIGN TASK/);
  assert.match(route, /EXISTING STRUCTURAL-SIGNATURE family/);
  assert.match(route, /dominant, supporting or guide-only role/);
  for (const role of ['立体纹路角色=主导', '立体纹路角色=辅助', '立体纹路角色=导向'])
    assert.match(page, new RegExp(role));
  assert.match(page, /凸起实体可沿纹路喷画/);
});
