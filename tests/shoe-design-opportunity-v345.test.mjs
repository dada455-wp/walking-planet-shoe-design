import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildBatchShoeOpportunityPlan } from '../lib/shoe-design-opportunity.ts';
import { designCompositionIdentities } from '../lib/design-randomization.ts';

const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
const route = readFileSync(new URL('../app/api/design/route.ts', import.meta.url), 'utf8');

const signal = {
  colors: [{ hex: '#ECE7DE', percent: 68 }, { hex: '#232323', percent: 24 }],
  brightness: .68, saturation: .12, contrast: .36,
  regions: [
    { region: 'toe', coverage: 15, edgeDensity: .2, contrast: .2, brightness: .7, saturation: .1, colors: [], technique: { gradient: 0, hardMask: 0, distress: 0, speckle: 0, brush: 0, direction: 'horizontal' } },
    { region: 'forefoot', coverage: 12, edgeDensity: .24, contrast: .2, brightness: .7, saturation: .1, colors: [], technique: { gradient: 0, hardMask: 0, distress: 0, speckle: 0, brush: 0, direction: 'horizontal' } },
    { region: 'midfoot', coverage: 31, edgeDensity: .18, contrast: .3, brightness: .6, saturation: .1, colors: [], technique: { gradient: 0, hardMask: 0, distress: 0, speckle: 0, brush: 0, direction: 'horizontal' } },
    { region: 'quarter', coverage: 25, edgeDensity: .22, contrast: .25, brightness: .6, saturation: .1, colors: [], technique: { gradient: 0, hardMask: 0, distress: 0, speckle: 0, brush: 0, direction: 'horizontal' } },
    { region: 'heel', coverage: 11, edgeDensity: .28, contrast: .3, brightness: .5, saturation: .1, colors: [], technique: { gradient: 0, hardMask: 0, distress: 0, speckle: 0, brush: 0, direction: 'vertical' } },
    { region: 'sidewall', coverage: 18, edgeDensity: .16, contrast: .2, brightness: .65, saturation: .1, colors: [], technique: { gradient: 0, hardMask: 0, distress: 0, speckle: 0, brush: 0, direction: 'horizontal' } },
    { region: 'sole', coverage: 7, edgeDensity: .3, contrast: .2, brightness: .5, saturation: .1, colors: [], technique: { gradient: 0, hardMask: 0, distress: 0, speckle: 0, brush: 0, direction: 'horizontal' } },
  ],
};

test('shoe analysis explores the toe as a possible main surface while keeping the relation graph coherent', () => {
  const plan = buildBatchShoeOpportunityPlan(12, signal, ['leather', 'foam'], designCompositionIdentities.slice(0, 12));
  assert.equal(plan.length, 12);
  assert.ok(plan.some(item => item.mainLabel.includes('鞋头')));
  assert.ok(plan.every(item => /主形=/.test(item.instruction)));
  assert.ok(plan.every(item => /鞋头和后跟可作主场/.test(item.instruction)));
  assert.ok(plan.every(item => item.continuationLabels.length <= 2 && item.echoLabels.length <= 3));
  assert.ok(plan.every(item => 1 + item.continuationLabels.length + item.echoLabels.length >= 1));
  assert.ok(plan.every(item => /完成度=/.test(item.instruction)));
  assert.ok(plan.every(item => /已选位置分别落地/.test(item.instruction)));
  assert.ok(plan.every(item => /原图颜色|原鞋/.test(item.originalColorRole)));
  assert.ok(plan.every(item => item.instruction.length < 1200));
});

test('large selected foam sidewalls receive a full-length duty only after visual material confirmation', () => {
  const plan = buildBatchShoeOpportunityPlan(20, signal, ['synthetic', 'foam'], Array.from({ length: 20 }, (_, index) => designCompositionIdentities[index % designCompositionIdentities.length]));
  assert.ok(plan.every(item => item.sidewallScale === 'large'));
  const assigned = plan.filter(item => item.mainLabel.includes('鞋帮') || item.continuationLabels.some(label => label.includes('鞋帮')));
  assert.ok(assigned.length > 0 && assigned.length < plan.length);
  assert.ok(plan.some(item => item.sidewallDuty === 'active'));
  assert.ok(plan.some(item => item.sidewallDuty === 'inspect'));
  assert.ok(plan.every(item => /所选泡棉不是材质识别证据/.test(item.instruction)));
  assert.ok(plan.every(item => /否则取消该节点并保持原材质和底色/.test(item.instruction)));
  assert.ok(plan.every(item => item.mainLabel && Array.isArray(item.continuationLabels) && Array.isArray(item.echoLabels)));
  assert.ok(plan.every(item => /已选位置分别落地/.test(item.instruction)));
});

test('low-confidence foam segmentation requires visual inspection instead of declaring a thin sidewall', () => {
  const unselected = buildBatchShoeOpportunityPlan(1, signal, ['synthetic'], designCompositionIdentities.slice(0, 1))[0];
  assert.equal(unselected.sidewallScale, 'unselected');
  const lowSignal = { ...signal, regions: signal.regions.map(item => item.region === 'sidewall' ? { ...item, coverage: 4 } : item) };
  const low = buildBatchShoeOpportunityPlan(1, lowSignal, ['synthetic', 'foam'], designCompositionIdentities.slice(0, 1))[0];
  assert.equal(low.sidewallScale, 'uncertain');
  assert.match(low.instruction, /像素、阴影或裁切/);
  assert.match(low.instruction, /肉眼宽厚就按宽厚鞋帮设计/);
  assert.match(low.instruction, /不得把“未识别”|禁止用低覆盖数值/);
});

test('selected foam gives sidewalls a real but non-mandatory batch participation quota', () => {
  for (const coverage of [9, 3, 0]) {
    const weakSignal = { ...signal, regions: signal.regions.map(item => item.region === 'sidewall' ? { ...item, coverage } : item) };
    const compositions = Array.from({ length: 20 }, (_, index) => designCompositionIdentities[index % designCompositionIdentities.length]);
    const plan = buildBatchShoeOpportunityPlan(20, weakSignal, ['synthetic', 'foam'], compositions);
    const active = plan.filter(item => item.sidewallDuty === 'active');
    assert.ok(active.length >= 3, `coverage ${coverage} should actively use the selected sidewall in part of the batch`);
    assert.ok(active.length < plan.length, `coverage ${coverage} must leave room for focused non-sidewall drafts`);
    assert.ok(active.every(item => item.mainLabel.includes('鞋帮') || item.continuationLabels.some(label => label.includes('鞋帮'))));
    assert.ok(plan.every(item => /低清分区没有否决权|主动参与|完整参与/.test(item.instruction)));
  }
});

test('final generation guard protects tongue and collar seams and rejects generic visual collapse', () => {
  assert.match(route, /Do not change the tongue or its marks/);
  assert.match(route, /Change only explicitly authorized, clearly identified surfaces/);
  assert.match(route, /A material choice permits a process only on a matching existing surface/);
  assert.match(route, /one readable composition/);
  assert.match(page, /每稿中体现设计/);
});

test('one, five, ten and thirty draft batches vary graph size while keeping every graph coherent', () => {
  for (const count of [1, 5, 10, 30]) {
    const compositions = Array.from({ length: count }, (_, index) => designCompositionIdentities[index % designCompositionIdentities.length]);
    const plan = buildBatchShoeOpportunityPlan(count, signal, ['synthetic', 'foam'], compositions);
    assert.equal(plan.length, count);
    assert.ok(plan.every(item => 1 + item.continuationLabels.length + item.echoLabels.length >= 1));
    assert.ok(plan.every(item => 1 + item.continuationLabels.length + item.echoLabels.length <= 4));
    if (count >= 5) assert.ok(new Set(plan.map(item => item.key)).size >= 3);
    if (count >= 10) assert.ok(new Set(plan.map(item => item.coverageMode)).size >= 4);
  }
});

test('composition respects selected surfaces and Logo changes require an explicit action', () => {
  const logo = designCompositionIdentities.find(item => item.key === 'logo-led-identity');
  const plan = buildBatchShoeOpportunityPlan(1, signal, ['leather'], [logo], 'guided', ['midfoot', 'quarter', 'logo'])[0];
  assert.match(`${plan.mainLabel} ${plan.continuationLabels.join(' ')}`, /外侧中腰/);
  assert.match(`${plan.mainLabel} ${plan.continuationLabels.join(' ')}`, /非金属Logo/);
  assert.match(route, /inside the original contour only/);
  assert.doesNotMatch(route, /promote.*enlarge proportionally/s);
  assert.match(route, /Never enlarge/);
  assert.match(route, /Never enlarge, duplicate, derive, extend or redraw the mark/);
});

test('designer-selected surfaces directly limit the opportunity graph', () => {
  const plan = buildBatchShoeOpportunityPlan(8, signal, ['leather', 'foam'], [], 'guided', ['midfoot', 'heel']);
  assert.ok(plan.every(item => {
    const assigned = `${item.mainLabel} ${item.continuationLabels.join(' ')} ${item.echoLabels.join(' ')}`;
    return assigned.includes('外侧中腰') && assigned.includes('独立外后跟');
  }));
  assert.ok(plan.every(item => !`${item.mainLabel} ${item.continuationLabels.join(' ')} ${item.echoLabels.join(' ')}`.includes('鞋头')));
  assert.match(route, /Do not recolor, resize, redraw, cover, copy, or add any Logo/);
});

test('active workflow is shoe-led and uses the dynamic relationship graph', () => {
  assert.match(page, /`设计范围：\$\{compositionBrief\}`/);
  assert.match(page, /const opportunityPool = buildBatchShoeOpportunityPlan\(candidateCount/);
  assert.match(page, /const candidateOpportunities = coherentCandidates.map/);
  assert.match(page, /designOpportunity.continuationLabels/);
  assert.match(page, /designOpportunity.echoLabels/);
  assert.doesNotMatch(page, /buildBatchConceptPlan|designConceptBrief|conceptPlan/);
  assert.match(page, /completionFocus: designOpportunity.completionLabel/);
});
