import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lineDominantPlan, explicitLineMainRequest, nonLineImageContract } from '../lib/design-visual-strategy.ts';
import { selectDesignGenomeCandidates } from '../lib/design-genome.ts';
import { plan } from './helpers/design-workflow-fixture.mjs';

const layer = (formKey, craftKey = 'precision-mask') => ({
  id: 'main', role: 'primary', medium: 'surface', formKey, craftKey,
  resourceIds: ['region:midfoot'], dependsOn: ['original'], instruction: 'main',
});

test('a filled-color label cannot disguise a cage recolor as a distinct non-line concept', () => {
  const cage = { layers: [layer('filled-color-field')] };
  assert.equal(lineDominantPlan(cage, 'structural-cage-lead'), true);
  assert.equal(lineDominantPlan(cage, 'panel-architecture'), false);
  assert.equal(lineDominantPlan({ layers: [layer('structural-contour-reading', 'line-illustration')] }, 'panel-architecture'), true);
  assert.match(nonLineImageContract(cage), /完整主色面.*不能仅沿骨架边缘换色/);
  assert.equal(lineDominantPlan({ layers: [layer('structure-color-hierarchy')] }, 'structural-cage-lead'), true);
  assert.equal(lineDominantPlan({ layers: [{...layer('structure-color-hierarchy'), instruction:'完整覆片采用整面渐变，与黑色网窗构成完整块面'}] }, 'structural-cage-lead'), false);
});

test('ordinary ten-image batches select actual non-line plans before paying for line variants', () => {
  const candidates = Array.from({ length: 30 }, (_, index) => ({
    index, primaryStyle: `style-${index}`, supportingStyles: [],
    compositionKey: index < 20 ? 'structural-cage-lead' : `non-line-${index}`,
    visualFormKey: `form-${index}`, surfaceKey: `surface-${index}`,
    referenceKey: `reference-${index}`, colorKey: `color-${index}`,
    makingKey: 'precision-mask', symbolKey: 'none', logoRole: 'follow',
    creationTrack: 'open', allowsColorOnly: false, linkedSurfaceCount: 2,
    coherenceScore: index < 20 ? 100 : 80, coherenceValid: true,
    lineDominant: index < 20,
  }));
  const ordinary = selectDesignGenomeCandidates(candidates, 10, 'guided', () => 0);
  assert.equal(ordinary.length, 10);
  assert.equal(ordinary.filter(item => item.lineDominant).length, 0);
  const explicit = selectDesignGenomeCandidates(candidates, 10, 'guided', () => 0, [], { explicitLineMain: true });
  assert.ok(explicit.filter(item => item.lineDominant).length > 2);
  assert.equal(explicitLineMainRequest('不要线条，改用完整色块'), false);
  assert.equal(explicitLineMainRequest('请以轮廓线为主'), true);
});

test('the image card no longer shows planning essays below each design', () => {
  const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(page, /<summary>这款为什么这样设计<\/summary>/);
  assert.doesNotMatch(page, /<summary>查看本款制作预案<\/summary>/);
});

test('different shoe structures retain five varied main designs under the same selection rule', () => {
  const shoes = [
    { name: 'layered trail shoe', materials: ['mesh', 'film', 'rubber', 'foam'], silhouette: 'technical_layered', closureSystem: 'quicklace' },
    { name: 'leather low top', materials: ['leather', 'rubber', 'foam'], silhouette: 'low_profile', closureSystem: 'ordinary' },
    { name: 'canvas high top', materials: ['canvas', 'rubber', 'foam'], silhouette: 'high_top', closureSystem: 'ordinary' },
  ];
  for (const shoe of shoes) {
    const signal = { colors: [{ hex: '#EEEEEE', percent: 80 }], brightness: .7, saturation: .1, contrast: .3,
      silhouette: { candidate: shoe.silhouette, edgeDensity: .15, aspectRatio: 2, upperCoverage: .5 },
      regions: [{ region: 'midfoot', coverage: 30, edgeDensity: .15 }] };
    const candidates = plan({ seed: 71, count: 40, signal, materials: shoe.materials, closureSystem: shoe.closureSystem,
      surfaces: ['toe', 'forefoot', 'midfoot', 'quarter', 'heel', 'sidewall'], includeEstablishedMethods: true });
    const genomes = candidates.map((item, index) => ({ index, primaryStyle: item.style.name, supportingStyles: [],
      compositionKey: item.composition.key, visualFormKey: item.visualForm.key, surfaceKey: item.opportunity.key,
      referenceKey: item.hypothesis.referenceProgram?.id || 'none', colorKey: item.color.colors,
      makingKey: item.surfaceCraft.key, symbolKey: item.composition.symbolMode || 'none', logoRole: 'follow',
      creationTrack: 'open', allowsColorOnly: !!item.composition.allowsColorOnly, linkedSurfaceCount: 2,
      coherenceScore: item.hypothesis.consistency.score, coherenceValid: item.hypothesis.consistency.valid,
      lineDominant: lineDominantPlan(item.hypothesis, item.composition.key) }));
    const selected = selectDesignGenomeCandidates(genomes, 5, 'guided', () => 0);
    assert.equal(selected.length, 5, shoe.name);
    assert.equal(selected.filter(item => item.lineDominant).length, 0, shoe.name);
    assert.ok(new Set(selected.map(item => item.compositionKey)).size >= 3, shoe.name);
  }
});
