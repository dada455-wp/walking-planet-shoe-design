import test from 'node:test';
import assert from 'node:assert/strict';
import { buildBatchCompositionPlan, buildBatchOptionalSidewallLogoPlan, buildBatchReferencePlan, compositionMakingTranslation, compositionUsesBroadColorField, designCompositionIdentities, referenceSemanticKey, styleMeaningCompositionKeys, usableVisualReference } from '../lib/design-randomization.ts';

const cyclingRandom = () => {
  let value = 0;
  return length => value++ % length;
};

function entry(id, composition, category = 'historical', complete = true, sourceType = 'test') {
  return {
    id, name: id, category, sourceType, status: 'active', summary: id,
    emotion: [], palette: ['黑'], composition, techniques: ['遮罩'], cultureElements: [], materialFit: [],
    creativeRisk: 0.5, trendScore: 1, createdAt: '2026-09-15', updatedAt: '2026-09-15',
    designDna: complete ? { expression: `${id}表达`, colors: [], colorRelation: '主辅关系' } : undefined,
  };
}

test('visual references use complete DNA and avoid repeated semantic composition clusters', () => {
  const repeatedA = entry('历史A', '高对比分区，主辅色形成清晰视觉重心');
  const repeatedB = entry('历史B', '高对比分区，主辅色形成清晰视觉重心');
  const tonal = entry('历史C', '低至中对比层次，以色块比例和留白建立节奏');
  const graphic = entry('历史D', '大图案与手绘笔触形成主场');
  const material = entry('材质说明', '材质保护', 'material');
  const incomplete = entry('空结构', '独立构图', 'historical', false);
  const source = [repeatedA, repeatedB, tonal, graphic, material, incomplete];
  assert.equal(usableVisualReference(material), false);
  assert.equal(usableVisualReference(incomplete), false);
  assert.equal(referenceSemanticKey(repeatedA), referenceSemanticKey(repeatedB));
  const plan = buildBatchReferencePlan(source, 3, cyclingRandom());
  assert.equal(plan.length, 3);
  assert.equal(new Set(plan.map(item => referenceSemanticKey(item))).size, 3);
  assert.ok(plan.every(item => !['材质说明', '空结构'].includes(item.name)));
});

test('five and ten draft batches receive distinct intervention identities and broad method coverage', () => {
  const five = buildBatchCompositionPlan(5, cyclingRandom());
  const ten = buildBatchCompositionPlan(10, cyclingRandom());
  assert.equal(new Set(five.map(item => item.key)).size, 5);
  assert.equal(new Set(ten.map(item => item.key)).size, 10);
  assert.ok(new Set(five.map(item => item.interventionFamily)).size >= 4);
  assert.ok(new Set(ten.map(item => item.interventionFamily)).size >= 7);
  assert.equal(five.filter(item => item.allowsColorOnly).length, 0);
  assert.ok(ten.filter(item => item.allowsColorOnly).length <= 1);
  assert.ok(five.some(compositionUsesBroadColorField));
  assert.ok(ten.some(item => !compositionUsesBroadColorField(item)));
  const next = buildBatchCompositionPlan(3, cyclingRandom(), new Set(five.map(item => item.key)));
  assert.ok(next.every(item => !five.some(previous => previous.key === item.key)));
});

test('sidewall and non-metal Logo recoloring is frequent but never batch-wide or mandatory', () => {
  const five = buildBatchOptionalSidewallLogoPlan(5, cyclingRandom());
  const ten = buildBatchOptionalSidewallLogoPlan(10, cyclingRandom());
  assert.equal(five.filter(Boolean).length, 3);
  assert.equal(ten.filter(Boolean).length, 6);
  assert.ok(five.some(item => item === undefined));
  assert.ok(ten.some(item => item === undefined));
  for (const item of [...five, ...ten].filter(Boolean)) {
    assert.match(item.instruction, /鞋帮与Logo可选/);
    assert.match(item.instruction, /保持原样|保留对应原样|强制改色/);
  }
});

test('thirty drafts receive unique free-composition fingerprints without fixed color roles', () => {
  const plan = buildBatchCompositionPlan(30, cyclingRandom());
  assert.equal(new Set(plan.map(item => item.key)).size, 30);
  assert.equal(new Set(plan.map(item => item.compositionFingerprint)).size, 30);
  assert.ok(plan.every(item => item.paletteArchitecture === undefined));
  assert.ok(plan.every(item => item.key.includes('::')));
  assert.ok(plan.every(item => /唯一空间动作=/.test(item.instruction)));
});

test('broad color fields are authorized by composition instead of material availability alone', () => {
  const byKey = new Map(designCompositionIdentities.map(item => [item.key, item]));
  for (const key of ['panel-architecture', 'cross-panel-color-field', 'panel-inlay', 'logo-led-identity', 'structural-cage-lead', 'sidewall-story', 'directional-gradient', 'negative-space-cut']) {
    assert.equal(compositionUsesBroadColorField(byKey.get(key)), true, key);
  }
  for (const key of ['hero-graphic-canvas', 'gesture-spray', 'patina-layering', 'material-finish-contrast', 'motif-field', 'fore-rear-dialogue', 'micro-macro-hierarchy', 'minimal-precision']) {
    assert.equal(compositionUsesBroadColorField(byKey.get(key)), false, key);
  }
});

test('making translation follows the chosen composition instead of one shared four-technique menu', () => {
  const byKey = new Map(designCompositionIdentities.map(item => [item.key, item]));
  const keys = ['gesture-spray', 'panel-architecture', 'cross-panel-color-field', 'interlocking-modules', 'transparent-overlap', 'density-matrix', 'organic-network', 'shadow-relief', 'registered-echo'];
  const results = keys.map(key => compositionMakingTranslation(byKey.get(key), '山系'));
  assert.equal(new Set(results).size, keys.length);
  assert.ok(results.every(result => /本稿制作语言/.test(result)));
  assert.ok(results.every(result => /不再默认追加描边、留白、飞溅或笔绘四件套/.test(result)));
  assert.match(results[3], /咬合模块/);
  assert.match(results[4], /透明色域/);
  assert.match(results[5], /网点、短线或微型色块/);
});

test('style meaning guides composition without collapsing styles into one fixed layout', () => {
  assert.ok(styleMeaningCompositionKeys('山系').includes('cross-panel-color-field'));
  assert.ok(styleMeaningCompositionKeys('工业').includes('structural-cage-lead'));
  assert.ok(styleMeaningCompositionKeys('泼墨').includes('gesture-spray'));
  assert.ok(styleMeaningCompositionKeys('甜美').includes('panel-inlay'));
  assert.ok(styleMeaningCompositionKeys('哥特').includes('patina-layering'));
  assert.ok(styleMeaningCompositionKeys('未知风格').length >= 6);
});

test('visual reference planning prefers DNA that explicitly supports the assigned style', () => {
  const outdoor = entry('户外参考', '实体骨架路径');
  outdoor.designDna.aliases = ['户外', '山系'];
  outdoor.designDna.meaning = '探索自然';
  const sweet = entry('甜酷参考', '软硬曲线主场');
  sweet.designDna.aliases = ['甜酷'];
  sweet.designDna.meaning = '甜感与锋利反差';
  const [chosen] = buildBatchReferencePlan([outdoor, sweet], 1, cyclingRandom(), new Set(), ['甜酷']);
  assert.equal(chosen.id, '甜酷参考');
});

test('only the dedicated motif field makes symbols part of the selected design method', () => {
  const required = designCompositionIdentities.filter(item => item.symbolMode === 'required');
  assert.deepEqual(required.map(item => item.key), ['motif-field']);
  for (const key of ['hero-graphic-canvas', 'gesture-spray', 'micro-macro-hierarchy']) {
    assert.equal(designCompositionIdentities.find(item => item.key === key)?.symbolMode, 'optional');
  }
  for (const style of ['机能', '多巴胺', '浪漫', '哥特', '未知风格']) {
    assert.ok(styleMeaningCompositionKeys(style).includes('motif-field'), style);
  }
});

test('hidden candidate pools retain enough motif-field genomes for final symbol quotas', () => {
  const twenty = buildBatchCompositionPlan(20, cyclingRandom());
  const forty = buildBatchCompositionPlan(40, cyclingRandom());
  assert.ok(twenty.filter(item => item.symbolMode === 'required').length >= 2);
  assert.ok(forty.filter(item => item.symbolMode === 'required').length >= 4);
});

test('large batches keep C references in the shared least-used pool without fixed positions', () => {
  const older = Array.from({ length: 16 }, (_, index) => entry(`旧参考${index}`, `旧构图${index}`));
  const cEntries = Array.from({ length: 6 }, (_, index) => entry(`C参考${index}`, `C组新构图${index}`, 'historical', true, 'user_curated_c_43'));
  const plan = buildBatchReferencePlan([...older, ...cEntries], 20, cyclingRandom());
  const cPositions = plan.flatMap((item, index) => item?.sourceType === 'user_curated_c_43' ? [index] : []);
  assert.ok(cPositions.length > 0);
  assert.notDeepEqual(cPositions, [4, 9, 14, 19]);
  assert.ok(plan.some(item => item?.sourceType !== 'user_curated_c_43'));
});

test('C references add material density, cage-window and carrier-pattern grammars', () => {
  const byKey = new Map(designCompositionIdentities.map(item => [item.key, item]));
  for (const key of ['material-density-flow', 'cage-window-underlay', 'carrier-pattern-inlay']) {
    assert.ok(byKey.has(key), key);
    assert.match(compositionMakingTranslation(byKey.get(key), '机能'), /本稿制作语言/);
  }
  assert.match(byKey.get('material-density-flow').instruction, /开放网面/);
  assert.match(byKey.get('cage-window-underlay').instruction, /不能两者都留白/);
  assert.match(byKey.get('carrier-pattern-inlay').instruction, /保留品牌几何/);
});
