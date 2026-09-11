import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildBatchColorPlan, colorDnaLibrary, colorDnaPrompt, colorDistributionSimilarity } from '../lib/color-dna.ts';
import { designStyleThemes } from '../lib/design-style-themes.ts';

const cyclingRandom = () => {
  let value = 0;
  return length => value++ % length;
};

test('black and white shoes each receive ten distinct premium color DNAs', () => {
  const themes = designStyleThemes.slice(0, 10);
  for (const base of ['black', 'white']) {
    const plan = buildBatchColorPlan(themes, base, cyclingRandom());
    assert.equal(plan.length, 10);
    assert.equal(new Set(plan.map(item => item.name)).size, 10);
    assert.ok(plan.every(item => item.base === base));
  }
  for (const name of ['黑底Tiffany蓝描边','黑底电光蓝','黑底古金','白底Tiffany蓝银','白底彩虹渐变'])
    assert.ok(colorDnaLibrary.some(item => item.name === name), name);
  assert.match(colorDnaPrompt(colorDnaLibrary[0], 'black'), /已取得Tiffany蓝颜色使用许可/);
  assert.match(colorDnaPrompt(colorDnaLibrary[0], 'black'), /颜色许可不等于品牌标识许可/);
  assert.match(colorDnaPrompt(colorDnaLibrary[0], 'black', true), /整片改色主模式/);
  assert.match(colorDnaPrompt(colorDnaLibrary[0], 'black', true), /不得把强调色缩成线条、Logo描边、喷点、手绘或小面积渐变/);
  assert.equal(colorDistributionSimilarity([1, 0, 0], [1, 0, 0]), 1);
  assert.equal(colorDistributionSimilarity([1, 0, 0], [0, 1, 0]), 0);
});

test('generation detects the original base and injects a unique batch color plan before reference DNA', () => {
  const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
  assert.match(page, /await detectShoeBaseTone/);
  assert.match(page, /const colorPlan = buildBatchColorPlan\(stylePlan, baseTone, randomIndex\)/);
  assert.match(page, /批次色彩分流（高优先级且必须可见）/);
  assert.match(page, /同批其他款拥有不同色系DNA/);
  assert.match(page, /colorDistributionSimilarity\(existing, colorSignature\) >= 0\.985/);
  assert.match(page, /构图区域或实际强调色过于相似/);
});
