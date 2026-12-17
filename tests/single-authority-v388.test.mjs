import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { designCompositionIdentities, referenceLedComposition } from '../lib/design-randomization.ts';

const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
const route = readFileSync(new URL('../app/api/design/route.ts', import.meta.url), 'utf8');

const reference = {
  id: 'brush-reference', name: '定向泼墨参考', category: 'historical', sourceType: 'test', status: 'active',
  summary: '一条大笔触从中腰向后扩散', emotion: [], palette: ['青', '橙'],
  composition: '大笔触与受控飞溅形成单一主场', techniques: ['喷绘', '飞溅'], cultureElements: [], materialFit: [],
  creativeRisk: .5, trendScore: 1, createdAt: '2026-10-07', updatedAt: '2026-10-07',
  designDna: { expression: '宽窄变化的泼墨手势', colors: [], colorRelation: '不等面积撞色' },
};

test('a reference contributes one compatible relation without replacing the chosen composition', () => {
  const fallback = designCompositionIdentities.find(item => item.key === 'panel-architecture');
  const composition = referenceLedComposition(reference, fallback, 2);
  assert.equal(composition.baseKey, fallback.key);
  assert.match(composition.name, /参考变奏/);
  assert.match(composition.instruction, /只从参考中选择一种/);
  assert.match(composition.instruction, /不得照搬参考鞋部位、覆盖范围、配色或工艺/);
});

test('active generation fixes structure first and then derives dependent creative axes', () => {
  const referenceIndex = page.indexOf('const candidateReferences');
  const compositionIndex = page.indexOf('const candidateCompositions');
  const opportunityIndex = page.indexOf('const opportunityPool');
  const colorIndex = page.indexOf('const candidateColors');
  assert.ok(opportunityIndex > 0 && opportunityIndex < referenceIndex);
  assert.ok(referenceIndex < compositionIndex && compositionIndex < colorIndex);
  assert.match(page, /整双鞋共1—3种相容风格/);
  assert.match(page, /单一配色合同/);
  assert.doesNotMatch(page, /referenceLeads\s*\? \[\]/);
  assert.match(route, /library of design possibility/);
  assert.match(page, /单一配色合同/);
});

test('candidate selection does not force a batch symbol quota or broad-color quota', () => {
  const genome = readFileSync(new URL('../lib/design-genome.ts', import.meta.url), 'utf8');
  const randomization = readFileSync(new URL('../lib/design-randomization.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(genome, /requiredSymbolQuota/);
  assert.doesNotMatch(randomization, /broadTarget/);
  assert.match(randomization, /Balance visual intervention families/);
});
