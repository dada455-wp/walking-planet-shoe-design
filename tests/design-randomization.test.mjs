import test from 'node:test';
import assert from 'node:assert/strict';
import { buildBatchCompositionPlan, buildBatchReferencePlan, compositionMakingTranslation, compositionUsesBroadColorField, designCompositionIdentities, referenceSemanticKey, styleMeaningCompositionKeys, usableVisualReference } from '../lib/design-randomization.ts';

const cyclingRandom = () => {
  let value = 0;
  return length => value++ % length;
};

function entry(id, composition, category = 'historical', complete = true) {
  return {
    id, name: id, category, sourceType: 'test', status: 'active', summary: id,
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
  assert.equal(five.filter(compositionUsesBroadColorField).length, 3);
  assert.equal(ten.filter(compositionUsesBroadColorField).length, 5);
  const next = buildBatchCompositionPlan(3, cyclingRandom(), new Set(five.map(item => item.key)));
  assert.ok(next.every(item => !five.some(previous => previous.key === item.key)));
});

test('thirty drafts receive unique free-composition fingerprints without fixed color roles', () => {
  const plan = buildBatchCompositionPlan(30, cyclingRandom());
  assert.equal(new Set(plan.map(item => item.key)).size, 30);
  assert.equal(new Set(plan.map(item => item.compositionFingerprint)).size, 30);
  assert.ok(plan.every(item => item.paletteArchitecture === undefined));
  assert.ok(plan.every(item => item.key.includes('::')));
  assert.ok(plan.every(item => /空间语法=/.test(item.instruction)));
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

test('generic splatter is gated while each composition keeps its own making translation', () => {
  const byKey = new Map(designCompositionIdentities.map(item => [item.key, item]));
  assert.match(compositionMakingTranslation(byKey.get('gesture-spray'), '街头'), /明确允许手势型颜料语言/);
  assert.match(compositionMakingTranslation(byKey.get('panel-architecture'), '山系'), /禁止泼墨、飞溅、斜向扫刷、星芒、速度线和随机喷点/);
  assert.match(compositionMakingTranslation(byKey.get('panel-architecture'), '山系'), /精确遮罩、完整色面、套色边界/);
  assert.match(compositionMakingTranslation(byKey.get('cross-panel-color-field'), '泼墨'), /明确允许手势型颜料语言/);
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
