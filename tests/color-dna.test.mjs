import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildBatchColorPlan, colorDnaFamilyKey, colorDnaLibrary, colorDnaPrompt, compactColorDnaPrompt, colorDistributionSimilarity } from '../lib/color-dna.ts';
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
  const coloredShoePlan = buildBatchColorPlan(themes.slice(0, 3), 'other', cyclingRandom());
  assert.ok(coloredShoePlan.every(item => item.name.startsWith('原鞋主色适配 · ')));
  assert.ok(coloredShoePlan.every(item => item.colors.includes('保留原鞋主色')));
  assert.ok(coloredShoePlan.every(item => item.ratio.startsWith('原鞋主色')));
  for (const name of ['黑底Tiffany蓝描边','黑底电光蓝','黑底古金','白底Tiffany蓝银','白底彩虹渐变'])
    assert.ok(colorDnaLibrary.some(item => item.name === name), name);
  assert.match(colorDnaPrompt(colorDnaLibrary[0], 'black'), /配色是风格落地的第一视觉层/);
  assert.match(colorDnaPrompt(colorDnaLibrary[0], 'black', false, '', '岩灰、苔绿与雾蓝综合色'), /风格主色系方向=岩灰、苔绿与雾蓝综合色/);
  assert.match(colorDnaPrompt(colorDnaLibrary[0], 'black'), /先从该方向与原鞋主色中确定一个核心主色系/);
  assert.match(colorDnaPrompt(colorDnaLibrary[0], 'black'), /原鞋主色是本稿配色体系的强制锚点/);
  assert.match(colorDnaPrompt(colorDnaLibrary[0], 'black'), /同色延伸、邻近色丰富、冷暖或明度对比、互补强调四类关系中的一种/);
  assert.match(colorDnaPrompt(colorDnaLibrary[0], 'black'), /风格数量也不等于颜色数量/);
  assert.match(colorDnaPrompt(colorDnaLibrary[0], 'black'), /已取得Tiffany蓝颜色使用许可/);
  assert.match(colorDnaPrompt(colorDnaLibrary[0], 'black'), /颜色许可不等于品牌标识许可/);
  assert.match(colorDnaPrompt(colorDnaLibrary[0], 'black', true), /当前构图允许大色面/);
  assert.match(colorDnaPrompt(colorDnaLibrary[0], 'black', true), /完整的整体设计版图/);
  assert.match(colorDnaPrompt(colorDnaLibrary[0], 'black', true), /不设固定表面数量/);
  assert.match(colorDnaPrompt(colorDnaLibrary[0], 'black', true), /禁止整片换色或作为主画布/);
  assert.match(colorDnaPrompt(colorDnaLibrary[0], 'black', false), /禁止只改小Logo、细边条或零散小色块/);
  assert.match(compactColorDnaPrompt(colorDnaLibrary[0], 'black', '原图像素识别为黑色', '冷暖对比'), /原鞋主色=原图像素识别为黑色/);
  assert.match(compactColorDnaPrompt(colorDnaLibrary[0], 'black'), /禁止逐裁片平均分色/);
  assert.equal(colorDistributionSimilarity([1, 0, 0], [1, 0, 0]), 1);
  assert.equal(colorDistributionSimilarity([1, 0, 0], [0, 1, 0]), 0);
});

test('active daily trend palettes enter generation and mix independently from styles', () => {
  const trend = {
    id: 'trend-current-1', name: '当日海岸色', category: 'trend', status: 'active',
    palette: [], techniques: ['透明叠色'], emotion: ['清爽'], trendScore: 9.6, updatedAt: '2026-09-12',
    designDna: {
      colors: [
        { role: '主色', name: '潮汐蓝', hex: '#197C9B', percent: 65 },
        { role: '强调色', name: '日落橙', hex: '#F06A35', percent: 35 },
      ],
      colorRelation: '冷暖互补，以蓝为主、橙为焦点', expression: '清楚冷暖边界',
    },
  };
  const plan = buildBatchColorPlan(designStyleThemes.slice(0, 6), 'white', cyclingRandom(), [trend]);
  assert.equal(plan.length, 6);
  assert.ok(plan.some(item => item.sourceId === trend.id));
  assert.ok(plan.some(item => item.sourceKind === 'curated'));
  assert.deepEqual(new Set(plan.slice(0, 3).map(item => item.selectionMode)), new Set(['single-accent', 'two-color', 'multi-color']));
  const trendPrompt = colorDnaPrompt(plan.find(item => item.sourceId === trend.id), 'white');
  assert.match(trendPrompt, /每日趋势资料/);
  assert.match(trendPrompt, /潮汐蓝/);
  assert.match(trendPrompt, /最终颜色、比例和落位必须共同强化主风格、辅助风格与目标情绪/);
});

test('curated colors prefer an explicit affinity with the assigned style', () => {
  const punk = designStyleThemes.find(item => item.name === '朋克');
  const [selected] = buildBatchColorPlan([punk], 'black', cyclingRandom());
  assert.ok(selected.styleAffinity.includes('朋克'));
});

test('curated colors may match a compatible supporting style', () => {
  const unknownPrimary = { ...designStyleThemes[0], name: '测试主风格' };
  const [selected] = buildBatchColorPlan([unknownPrimary], 'black', cyclingRandom(), [], new Set(), [['朋克']]);
  assert.ok(selected.styleAffinity.includes('朋克'));
});

test('semantic palette families collapse differently named olive and orange records', () => {
  const libraryPalette = {
    name: '设计资料 · 荒野信号', colors: '灰白 / 军绿 / 安全橙',
    structuredColors: [
      { role: '主色', name: '橄榄军绿', hex: '#667044', percent: 70 },
      { role: '强调色', name: '高亮橙', hex: '#F36A21', percent: 30 },
    ],
  };
  const curated = colorDnaLibrary.find(item => item.name === '白底橄榄亮橙');
  assert.equal(colorDnaFamilyKey(libraryPalette), colorDnaFamilyKey(curated));
});

test('batch color planning avoids an excluded visual color family even when source ids differ', () => {
  const excluded = new Set([colorDnaFamilyKey(colorDnaLibrary.find(item => item.name === '白底橄榄亮橙'))]);
  const plan = buildBatchColorPlan(designStyleThemes.slice(0, 3), 'white', cyclingRandom(), [], new Set(), [], excluded);
  assert.ok(plan.every(item => !excluded.has(colorDnaFamilyKey(item))));
});

test('generation uses shoe-base color planning directly instead of a second color reference', () => {
  const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
  assert.match(page, /await analyzeShoeBaseColor/);
  assert.match(page, /原图像素初步识别/);
  assert.match(page, /const colorPlan = buildBatchColorPlan\(stylePlan, baseTone, randomIndex, inspirationLibrary, recentlyUsedColorSources, supportingStylePlan\.map\(styles => styles\.map\(style => style\.name\)\), recentlyUsedColorFamilies\)/);
  assert.match(page, /const recentlyUsedColorSources = new Set/);
  assert.doesNotMatch(page, /target-unclassified', creativeNonce\(\)/);
  assert.match(page, /主设计任务卡.*\$\{creationMode\}主风格=.*\$\{compositionBrief\}.*\$\{colorBrief\}/s);
  assert.match(page, /compactColorDnaPrompt\(color, baseTone, baseColorEvidence, fusionPaletteDirection, isOpenExploration\)/);
  assert.match(page, /item\.name}=\$\{item\.paletteDirection/);
  assert.match(readFileSync(new URL('../lib/color-dna.ts', import.meta.url), 'utf8'), /资料色是起点而不是封闭清单/);
  assert.match(readFileSync(new URL('../lib/color-dna.ts', import.meta.url), 'utf8'), /真实开放网布、飞织和开放针织只作受限辅助延伸面/);
  assert.doesNotMatch(page, /crossDna|assignedColorReference|rawColorReferencePlan/);
  assert.match(page, /colorDistributionSimilarity\(existing, colorSignature\) >= 0\.94/);
  assert.match(page, /本鞋历史／本批方案的构图落位近似/);
  assert.match(page, /本鞋历史／本批方案的综合色彩关系近似/);
});
