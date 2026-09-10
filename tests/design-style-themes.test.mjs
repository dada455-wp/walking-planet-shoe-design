import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildBatchStylePlan, designStyleThemes } from '../lib/design-style-themes.ts';

const cyclingRandom = () => {
  let value = 0;
  return length => value++ % length;
};

test('the requested style library is complete, actionable and assigned with controlled diversity', () => {
  const requested = ['甜酷','甜美','废土','军旅','工装','山系','做旧','森系','复古油滑风','波西米亚风','朋克','暗黑','赛博','哥特','极简主义','鸳鸯','日系','简约','撞色','涂鸦','二次元','国风','泼墨','机能','乳腺癌公益关怀','街头','美式','法式'];
  assert.deepEqual(designStyleThemes.map(item => item.name), requested);
  assert.ok(designStyleThemes.every(item => item.visualLanguage && item.paletteDirection && item.craftDirection && item.forbidden));
  const five = buildBatchStylePlan(5, cyclingRandom());
  const ten = buildBatchStylePlan(10, cyclingRandom());
  const thirty = buildBatchStylePlan(30, cyclingRandom());
  assert.equal(new Set(five.map(item => item.name)).size, 5);
  assert.ok(new Set(ten.map(item => item.name)).size >= 8);
  assert.equal(thirty.length, 30);
  assert.ok(new Set(thirty.map(item => item.name)).size >= 21);
  assert.ok(new Set(thirty.map(item => item.name)).size < 30);
});

test('generation injects both style themes and structural diversity into every batch', () => {
  const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
  assert.match(page, /const stylePlan = buildBatchStylePlan\(count, randomIndex\)/);
  assert.match(page, /stylePlan\[index\]/);
  assert.match(page, /审美风格执行优先级/);
  assert.match(page, /参考 DNA 配色只保留可用比例关系/);
  assert.match(page, /styleDirective/);
  assert.match(page, /设计名称/);
  assert.match(page, /设计风格/);
});
