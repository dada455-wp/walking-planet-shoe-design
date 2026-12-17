import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildBatchColorPlan, colorDnaLibrary, colorDnaFamilyKey, colorDnaPrompt,
  compactColorDnaPrompt, compatibleColorRelations,
  paletteFingerprint, paletteSimilarity, paletteRepeatPenalty,
} from '../lib/color-dna.ts';

const seeded = (seed = 1) => length => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed % length; };
const plan = (count, base, role, history = {}) => buildBatchColorPlan(count, base, seeded(71), [], new Set(), new Set(), new Set(), [], [], history, { originalColorRole: role });
const color = name => colorDnaLibrary.find(item => item.name === name);
const sample = (hex, percent = 100, role = '主色') => ({ role, name: 'independent name', hex, percent });
const dna = structuredColors => ({ name: 'test', base: 'white', colors: '描述标题不参与取色', ratio: '', placement: '', finish: '', structuredColors });

test('open and replace-selected admit every curated seed independently of photographed base', () => {
  for (const base of ['black', 'white', 'other']) {
    for (const role of ['open', 'replace-selected']) {
      const result = plan(colorDnaLibrary.length, base, role);
      assert.equal(new Set(result.map(item => item.sourceKey)).size, colorDnaLibrary.length);
      assert.deepEqual(new Set(result.map(item => item.base)), new Set(['black', 'white']));
      assert.ok(result.every(item => item.originalColorRole === role));
      assert.ok(result.every(item => !/保留原鞋主色|原黑|原白/u.test(item.colors)));
    }
  }
});

test('explicit preserve keeps base compatibility and a role-specific contract', () => {
  for (const base of ['black', 'white']) {
    const result = plan(10, base, 'preserve');
    assert.ok(result.every(item => item.base === base));
    assert.ok(result.every(item => /按明确要求保留原底色/u.test(compactColorDnaPrompt(item, base))));
  }
  const [replacement] = plan(1, 'other', 'replace-selected');
  assert.match(compactColorDnaPrompt(replacement, 'other'), /替换原底色，不设原色保留份额/u);
});

test('silver, gold and descriptive labels cannot certify a chromatic palette as achromatic', () => {
  for (const name of ['黑红旧银', '黑底Tiffany蓝描边', '奶油酒红香槟金', '近白银灰镭射', '黑底古金']) {
    const item = color(name);
    assert.ok(!compatibleColorRelations(item).includes('achromatic-value'), name);
    assert.doesNotMatch(colorDnaPrompt({ ...item, relationKey: 'achromatic-value' }, 'black'), /只用黑、炭灰/u);
    assert.doesNotMatch(compactColorDnaPrompt({ ...item, relationKey: 'achromatic-value' }, 'black'), /只用黑、炭灰/u);
  }
  const vivid = { ...dna([sample('#EB2548', 70), sample('#BFC2C8', 30, '辅助色')]), name: '黑灰白 无彩 银色', colorRelation: '黑白灰' };
  assert.notEqual(colorDnaFamilyKey(vivid), 'achromatic');
  assert.ok(!compatibleColorRelations(vivid).includes('achromatic-value'));
  assert.equal(colorDnaFamilyKey({ ...vivid, name: '蓝紫 多彩', structuredColors: [sample('#888888')] }), 'achromatic');
});

test('tonal, near-white and gradient labels follow actual hues, values and shares', () => {
  assert.ok(compatibleColorRelations(color('黑灰白单色层级')).includes('achromatic-value'));
  assert.ok(compatibleColorRelations(color('黑底电光蓝')).includes('tonal-material-depth'));
  assert.ok(compatibleColorRelations(color('黑底电光蓝')).includes('dark-luminous'));
  assert.ok(!compatibleColorRelations(color('黑紫洋红夜光')).includes('tonal-material-depth'));
  assert.ok(!compatibleColorRelations(color('黑红旧银')).includes('near-white-technical'));
  assert.ok(compatibleColorRelations(color('近白银灰镭射')).includes('near-white-technical'));
  const muted = dna([sample('#85846A', 65), sample('#B8B898', 35, '辅助色')]);
  assert.ok(compatibleColorRelations(muted).includes('earth-muted'));
});

test('a certified library relationship remains when compatible, and cannot override its actual swatches', () => {
  const entry = {
    id: 'contradiction', name: '同色黑白灰', category: 'historical', status: 'active', palette: [], techniques: [], emotion: [], trendScore: 9, updatedAt: '2026-10-12',
    designDna: { colors: [sample('#196EC2', 65), sample('#F07731', 35, '辅助色')], colorRelation: '无彩层级，只使用黑白灰', expression: '' },
  };
  const [result] = buildBatchColorPlan(1, 'black', seeded(), [entry], new Set(), new Set(), new Set(), [entry.id]);
  assert.notEqual(result.relationKey, 'achromatic-value');
  assert.doesNotMatch(compactColorDnaPrompt(result, 'black'), /只使用黑白灰|无彩层级/u);
  assert.equal(result.structuredColors[0].hex, '#196EC2');
});

test('perceptual identity ignores source, title and relationship tags but observes actual area and chroma', () => {
  const original = dna([sample('#196EC2', 70), sample('#F07731', 30, '辅助色')]);
  const renamed = { ...original, name: 'different source', sourceKey: 'source-two', relationKey: 'metallic', structuredColors: [...original.structuredColors].reverse() };
  assert.equal(paletteFingerprint(original).key, paletteFingerprint(renamed).key);
  assert.equal(paletteSimilarity(original, renamed), 1);
  const nearby = dna([sample('#1C71C4', 70), sample('#F27935', 30, '辅助色')]);
  const reversed = dna([sample('#196EC2', 30, '辅助色'), sample('#F07731', 70)]);
  const grey = dna([sample('#909090', 70), sample('#BBBBBB', 30, '辅助色')]);
  assert.ok(paletteSimilarity(original, nearby) > .95);
  assert.ok(paletteSimilarity(original, reversed) < .8);
  assert.ok(paletteSimilarity(original, grey) < .6);
  assert.ok(Math.abs(paletteRepeatPenalty(original, [renamed], 7) - 7) < 1e-10);
  assert.ok(paletteRepeatPenalty(original, [nearby], 7) > 5);
  assert.equal(paletteRepeatPenalty(original, [grey], 7), 0);
  assert.ok(paletteRepeatPenalty(original, Array(100).fill(renamed), 7) <= 7);
});

test('actual palette history changes ranking without banning quiet, dark, neutral or colorful choices', () => {
  const [first] = plan(1, 'black', 'open');
  const [next] = plan(1, 'black', 'open', { palettes: [paletteFingerprint(first)] });
  assert.notEqual(paletteFingerprint(first).key, paletteFingerprint(next).key);
  const all = plan(colorDnaLibrary.length, 'black', 'open', { palettes: [first] });
  for (const name of ['黑灰白单色层级', '黑底电光蓝', '奶油美拉德层级', '米白湖蓝玫红对话'])
    assert.ok(all.some(item => item.sourceKey === color(name).sourceKey), name);
});
