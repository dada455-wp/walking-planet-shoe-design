import test from 'node:test';
import assert from 'node:assert/strict';
import { workflow, programs } from './helpers/design-workflow-fixture.mjs';
import { readFileSync } from 'node:fs';
import { buildBatchColorPlan, colorChromaticFamilyCount, colorDnaFamilyKey, colorDnaLibrary, colorDnaPrompt, colorRelationFamilies, compactColorDnaPrompt, colorDistributionSimilarity, hasCertifiedColorSeed } from '../lib/color-dna.ts';

const cyclingRandom = () => {
  let value = 0;
  return length => value++ % length;
};

test('the color library exposes the approved A/B/C relationships', () => {
  assert.deepEqual(colorRelationFamilies.map(item => item.name), [
    '黑灰白无彩明度层级', '中性底与综合色碰撞', '不等面积撞色', '定向邻近色渐变',
    '低饱和土色', '金属综合色彩体系', '粉彩多色', '做旧综合色', '前后冷暖对话',
    '同色材质深浅层级', '暗底星光与发光色层级', '近白技术层次',
  ]);
  assert.ok(colorRelationFamilies.every(item => item.baseWeight.black && item.baseWeight.white && item.baseWeight.other));
});

test('C reference seeds expand hue and finish coverage without replacing certified palettes', () => {
  for (const name of ['黑底银蓝星尘', '黑底湖蓝亮橙赛车', '炭灰地升紫罗兰', '旧白酒红烟灰', '近白银灰镭射', '奶油美拉德层级'])
    assert.ok(colorDnaLibrary.some(item => item.name === name), name);
  assert.ok(colorDnaLibrary.length >= 33);
});

test('base-aware planning keeps a compatible relationship on every real color seed', () => {
  for (const base of ['black', 'white', 'other']) {
    const plan = buildBatchColorPlan(10, base, cyclingRandom());
    assert.equal(plan.length, 10);
    assert.ok(plan.every(item => item.relationKey));
    assert.ok(plan.every(item => item.colors && item.ratio));
  }
});

test('color selection ignores style hue stereotypes and follows usage history', () => {
  const source = readFileSync(new URL('../lib/color-dna.ts', import.meta.url), 'utf8');
  assert.match(source, /styleAffinity/);
  assert.doesNotMatch(source, /styleCompatibilityPenalty/);
  const usage = new Map(colorDnaLibrary.map(item => [item.sourceKey, 5]));
  usage.set('curated:黑底电光蓝', 0);
  const [color] = buildBatchColorPlan(1, 'black', cyclingRandom(), [], new Set(), new Set(), new Set(), [], ['赛博'], { sourceUsage: usage });
  assert.ok(color.sourceKey==='curated:黑底电光蓝' || color.sourceKey.startsWith('exploration:'));
  const other=buildBatchColorPlan(1,'black',cyclingRandom(),[],new Set(),new Set(),new Set(),[],['甜美'],{sourceUsage:usage})[0];
  assert.equal(color.sourceKey,other.sourceKey,'style labels do not force a hue stereotype');
  const brief = compactColorDnaPrompt(color, 'black', '原图像素识别为黑色');
  assert.ok(brief.length < 600, `compact color brief is ${brief.length} characters`);
  assert.match(brief, /色种/);
  assert.match(brief, /颜色数量不代表设计质量/);
  assert.match(brief, /设计命题、原结构和已选材质/);
});

test('active library colors retain their certified relationship instead of receiving a random override', () => {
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
  const plan = buildBatchColorPlan(6, 'white', cyclingRandom(), [trend], new Set(), new Set(), new Set(), [trend.id]);
  assert.ok(plan.some(item => item.sourceId === trend.id));
  assert.ok(plan.some(item => item.sourceKind === 'curated'));
  const trendColor = plan.find(item => item.sourceId === trend.id);
  assert.match(trendColor.colors, /潮汐蓝 #197C9B/);
  assert.match(trendColor.colors, /日落橙 #F06A35/);
  assert.equal(trendColor.structuredColors.length, 2);
  assert.equal(trendColor.colorRelation, trend.designDna.colorRelation);
  assert.equal(trendColor.relationKey, 'unequal-contrast');
  const prompt = colorDnaPrompt(trendColor, 'white');
  assert.match(prompt, /认证色样=/);
  assert.match(prompt, /主辅色面积、方向和留白都按本稿设计决定/);
  assert.match(compactColorDnaPrompt(trendColor, 'white'), /关系=不等面积撞色\/冷暖互补，以蓝为主、橙为焦点/);
  assert.match(compactColorDnaPrompt(trendColor, 'white'), /只作原参考层级/);
});

test('photo composition and its certified palette remain one creative seed', () => {
  const photo = {
    id: 'photo-seed-1', name: '海岸对照', category: 'historical', status: 'active',
    palette: ['不应读取的概念词'], techniques: ['透明叠色'], emotion: ['清爽'], trendScore: 7, updatedAt: '2026-09-24',
    designDna: {
      colors: [
        { role: '主色', name: '潮汐蓝', hex: '#197C9B', percent: 65 },
        { role: '强调色', name: '日落橙', hex: '#F06A35', percent: 35 },
      ],
      colorRelation: '冷暖互补，以蓝为主、橙为焦点', expression: '前后连续色面',
    },
  };
  const other = {
    ...photo, id: 'photo-seed-2', name: '苔原层级',
    designDna: {
      colors: [
        { role: '主色', name: '苔绿', hex: '#65745A', percent: 72 },
        { role: '强调色', name: '暖砂', hex: '#D4A15E', percent: 28 },
      ],
      colorRelation: '低饱和冷暖层级', expression: '错层色面',
    },
  };
  const [selected] = buildBatchColorPlan(1, 'other', cyclingRandom(), [other, photo], new Set(), new Set(), new Set(), [photo.id]);
  assert.equal(selected.sourceId, photo.id);
  assert.match(selected.colors, /潮汐蓝/);
  assert.equal(selected.colorRelation, photo.designDna.colorRelation);
});

test('generic palette words cannot masquerade as certified color seeds', () => {
  const vague = {
    id: 'vague', name: '概念色', category: 'theme', status: 'active',
    palette: ['高级中性色', '温暖主色'], techniques: [], emotion: [], trendScore: 9, updatedAt: '2026-09-24',
  };
  assert.equal(hasCertifiedColorSeed(vague), false);
  const plan = buildBatchColorPlan(5, 'white', cyclingRandom(), [vague]);
  assert.ok(plan.every(item => item.sourceKind === 'curated'));
});

test('semantic hue families still prevent recent near-duplicate palettes', () => {
  const libraryPalette = {
    name: '设计资料 · 荒野信号', colors: '灰白 / 军绿 / 安全橙',
    structuredColors: [
      { role: '主色', name: '橄榄军绿', hex: '#667044', percent: 70 },
      { role: '强调色', name: '高亮橙', hex: '#F36A21', percent: 30 },
    ],
  };
  const curated = colorDnaLibrary.find(item => item.name === '白底橄榄亮橙');
  assert.equal(colorDnaFamilyKey(libraryPalette), colorDnaFamilyKey(curated));
  const excluded = new Set([colorDnaFamilyKey(curated)]);
  const plan = buildBatchColorPlan(3, 'white', cyclingRandom(), [], new Set(), excluded);
  assert.ok(plan.every(item => !excluded.has(colorDnaFamilyKey({ ...item, name: item.name.replace(/^.*? · /, '') }))));
});

test('multicolour candidate evidence is measurable and color prompts no longer force a single accent stripe', () => {
  const palette = {
    name: '潮汐蓝与日落橙', colors: '蓝 60% / 橙 30% / 紫 10%',
    structuredColors: [
      { role: '主色', name: '潮汐蓝', hex: '#197C9B', percent: 60 },
      { role: '强调色', name: '日落橙', hex: '#F06A35', percent: 30 },
      { role: '辅助色', name: '夜紫', hex: '#742E8B', percent: 10 },
    ],
  };
  assert.ok(colorChromaticFamilyCount(palette) >= 3);
  const color = colorDnaLibrary.find(item => item.name === '黑底电光蓝');
  assert.ok(color);
  const prompt = compactColorDnaPrompt(color, 'black');
  assert.match(prompt, /不强加第二种强调色/);
  assert.match(prompt, /颜色与构图、纹样尺度和材料表现共同成立/);
  assert.doesNotMatch(colorRelationFamilies.find(item => item.key === 'neutral-accent').instruction, /禁止再加入第二种/);
});

test('generation compiles one source-led composition and palette through Draft and both transports', async () => {
  const source = programs.find(program => program.id === 'panel-volume-unify');
  const result = await workflow({ count: 2, intent: '大面积设计，简洁', programOnly: true, referencePrograms: [source] });
  assert.equal(result.calls.length, 2);
  for (const [index, draft] of result.drafts.entries()) {
    const hypothesis = draft.designHypothesis, call = result.calls[index];
    assert.equal(draft.status, 'ready');
    assert.equal(hypothesis.referenceProgram.id, source.id);
    assert.ok(source.sourceBindings.some(binding => binding.sourceId === hypothesis.referenceVariant.sourceId));
    assert.ok(source.mechanismKeys.includes(draft.compositionKey));
    assert.ok(source.palette.relationKeys.includes(draft.colorRelationKey));
    assert.equal(hypothesis.selected.composition, draft.compositionKey);
    assert.equal(hypothesis.selected.visualForm, draft.visualFormKey);
    assert.equal(hypothesis.selected.color, `${draft.colorSourceKey}:${draft.colorRelationKey}`);
    assert.equal(hypothesis.consistency.valid, true);
    assert.equal(hypothesis.consistency.scope, 'plan-only');
    const ids = new Set(hypothesis.layers.map(layer => layer.id));
    for (const layer of hypothesis.layers) {
      assert.ok(layer.dependsOn.every(id => ids.has(id)));
      assert.ok(layer.resourceIds.every(id => hypothesis.resources.some(resource => resource.id === id)));
    }
    assert.equal(call.fields.styleDirective, draft.styleDirective);
    assert.equal(call.prepareStatus, 200);
    assert.equal(call.relayStatus, 200);
    assert.equal(call.prompt, call.outboundPrompt);
    assert.equal((call.prompt.match(/单一配色合同：/g) || []).length, 1);
    assert.ok(call.prompt.includes(hypothesis.referenceVariant.sourceId));
    assert.ok(call.prompt.includes(hypothesis.wholeShoePlan?.main||hypothesis.firstRead));
    for (const layer of hypothesis.layers) assert.ok(call.prompt.includes(`${layer.id}[${layer.role}/${layer.medium}`));
    assert.match(call.prompt, /参考图、风格和工艺均不得再提供第二套颜色/);
    assert.equal(call.fields.avoid, '');
  }
  // Historical metrics remain diagnostic; they never add color-mutation retries.
  const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(page, /colorDistributionSimilarity\(existing, colorSignature\)|buildBatchPaletteDepartures|paletteDeparturePlan/);
});

test('distribution similarity remains stable', () => {
  assert.equal(colorDistributionSimilarity([1, 0, 0], [1, 0, 0]), 1);
  assert.equal(colorDistributionSimilarity([1, 0, 0], [0, 1, 0]), 0);
});
