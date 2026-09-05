import test from 'node:test';
import assert from 'node:assert/strict';
import { chooseDirectionReference, directionWeight, directionPrompt, defaultDirection, mutateColorRatios } from '../lib/design-direction.ts';

const entry = { id: 'dna', status: 'active', category: 'theme', creativeRisk: 0.45, trendScore: 5, emotion: ['自信'], designDna: { colorTension: 4, colorRelation: '低饱和底色，冷暖对比' } };
test('draft, archived and rule entries never participate in inspiration selection', () => {
  const excluded = [{ ...entry, status: 'draft' }, { ...entry, status: 'archived' }, { ...entry, category: 'rule' }];
  assert.equal(chooseDirectionReference(excluded, defaultDirection), undefined);
  assert.equal(chooseDirectionReference([...excluded, entry], defaultDirection, () => 0), entry);
});
test('zero trend setting removes popularity bias; high trend changes weights', () => {
  const low = { ...entry, trendScore: 0 }, high = { ...entry, trendScore: 10 };
  assert.equal(directionWeight(low, { ...defaultDirection, trendWeight: 0 }), directionWeight(high, { ...defaultDirection, trendWeight: 0 }));
  assert.ok(directionWeight(high, { ...defaultDirection, trendWeight: 1 }) > directionWeight(low, { ...defaultDirection, trendWeight: 1 }));
});
test('risk, emotion and color direction influence actual reference preference', () => {
  const calm = { ...entry, creativeRisk: 0.2 }, bold = { ...entry, creativeRisk: 0.9 };
  assert.ok(directionWeight(calm, { ...defaultDirection, risk: 'Safe' }) > directionWeight(bold, { ...defaultDirection, risk: 'Safe' }));
  assert.ok(directionWeight(bold, { ...defaultDirection, risk: 'Experimental' }) > directionWeight(calm, { ...defaultDirection, risk: 'Experimental' }));
  assert.ok(directionWeight(entry, { ...defaultDirection, emotion: '自信', colorLanguage: '高对比' }) > directionWeight(entry, defaultDirection));
});
test('deterministic weighted selection preserves source records and accepts legacy entries', () => {
  const legacy = { ...entry, id: 'legacy', designDna: undefined };
  const before = JSON.stringify([entry, legacy]);
  assert.equal(chooseDirectionReference([entry, legacy], defaultDirection, () => 0)?.id, 'dna');
  assert.equal(chooseDirectionReference([entry, legacy], defaultDirection, () => 1)?.id, 'legacy');
  assert.equal(JSON.stringify([entry, legacy]), before);
});
test('no-graphic and logo choices become explicit generation instructions without claiming visual review', () => {
  const prompt = directionPrompt({ ...defaultDirection, graphic: '无图形', logo: '保留原色原形', risk: 'Experimental' });
  assert.match(prompt, /禁止图形、符号/);
  assert.match(prompt, /Logo保持原颜色、位置、大小与形态/);
  assert.match(prompt, /所有制作及原鞋保护规则仍然有效/);
  assert.match(prompt, /不代表通过独立视觉审稿/);
});
test('gene mutation changes proportions within risk budget, preserves total and original entry', () => {
  const colors = [{ percent: 60 }, { percent: 30 }, { percent: 10 }];
  assert.deepEqual(mutateColorRatios(colors, 'Safe', () => 0.5), colors);
  const mutated = mutateColorRatios(colors, 'Bold', () => 0.5);
  assert.notDeepEqual(mutated, colors);
  assert.equal(mutated.reduce((sum, color) => sum + color.percent, 0), 100);
  assert.ok(mutated.every((c, i) => c.percent >= 1 && Math.abs(c.percent - colors[i].percent) <= 5));
  assert.deepEqual(colors, [{ percent: 60 }, { percent: 30 }, { percent: 10 }]);
});
