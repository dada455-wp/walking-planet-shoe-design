import test from 'node:test';
import assert from 'node:assert/strict';
import { primaryDesignCoreKey, primaryVisualFamilyKey, surfaceLayerExecutionKey, selectDesignGenomeCandidates } from '../lib/design-genome.ts';
import { buildBodyDesignPlan } from '../lib/design-body-plan.ts';
import { applySpatialBodyPlan } from '../lib/design-spatial-composition.ts';
import { compileAnimeExpression } from '../lib/design-expression-supply.ts';

// Pure execution records only. No route, request, network or image-generation fixture.
const layer = (changes = {}) => ({
  id: 'main', role: 'primary', medium: 'surface', formKey: 'structural-contour-reading',
  craftKey: 'line-illustration', resourceIds: ['region:midfoot'], dependsOn: ['original'],
  instruction: '完整主轮廓随原鞋裁片组织', conditional: true, ...changes,
});
function hypothesis(changes = {}) {
  const bodyPlan = buildBodyDesignPlan({
    mechanism: 'structural-contour', form: 'structural-contour-reading',
    opportunity: { mainSurfaceId: 'midfoot', coverageMode: 'focused' },
    surfaces: ['forefoot', 'midfoot', 'quarter'], primarySurfaces: ['midfoot'],
    intent: { coverage: 'open', richness: 'open' },
  });
  return {
    bodyPlan,
    layers: [
      { id: 'original', role: 'retained-anchor', medium: 'original', formKey: '', craftKey: '', resourceIds: ['base'], dependsOn: [], instruction: '原资产', conditional: true },
      layer(),
      layer({ id: 'detail', role: 'discovery', formKey: 'related-original-motif', resourceIds: ['region:quarter'], dependsOn: ['main'] }),
    ],
    selected: { composition: 'structural-contour', visualForm: 'structural-contour-reading', craft: 'line-illustration', color: 'a', focus: 'a' },
    ...changes,
  };
}
function genome(index, plan = hypothesis(), changes = {}) {
  return {
    index, primaryStyle: 'same-style', supportingStyles: [], compositionKey: 'structural-contour',
    visualFormKey: 'structural-contour-reading', surfaceKey: 'same-carrier', referenceKey: 'same-source',
    colorKey: 'same-color', makingKey: 'line-illustration', symbolKey: 'optional', logoRole: 'original',
    creationTrack: 'open', allowsColorOnly: false, linkedSurfaceCount: 1,
    coherenceScore: 90, coherenceValid: true,
    bodyExecutionKey: JSON.stringify([plan.bodyPlan?.executionKey, surfaceLayerExecutionKey(plan.layers || [])]),
    primaryDesignCoreKey: primaryDesignCoreKey(plan),
    primaryVisualFamilyKey: primaryVisualFamilyKey(plan),
    ...changes,
  };
}
function withPrimary(changes) {
  const plan = hypothesis();
  return { ...plan, layers: plan.layers.map(item => item.role === 'primary' ? { ...item, ...changes } : item) };
}

test('same primary graph ignores discovery, support, palette, naming and source metadata', () => {
  const plan = hypothesis();
  const changed = structuredClone(plan);
  changed.selected = { ...changed.selected, composition: 'different-label', color: 'new-color-source', focus: 'new-name' };
  changed.firstRead = '不同描述';
  changed.sources = [{ id: 'new-source', label: 'different source' }];
  changed.layers = changed.layers.filter(item => item.role !== 'discovery');
  changed.layers.push(layer({ id: 'new-detail', role: 'discovery', formKey: 'pixel-figure-grammar', craftKey: 'precision-mask', resourceIds: ['region:forefoot'], dependsOn: ['main'] }));
  changed.layers.push(layer({ id: 'new-support', role: 'support', formKey: 'filled-color-field', craftKey: 'opaque-brush-field', dependsOn: ['main'] }));
  changed.layers.push(layer({ id: 'new-laces', role: 'support', medium: 'physical-lace', resourceIds: ['closure'], dependsOn: ['main'] }));
  assert.notEqual(surfaceLayerExecutionKey(plan.layers), surfaceLayerExecutionKey(changed.layers));
  assert.equal(primaryDesignCoreKey(plan), primaryDesignCoreKey(changed));
});

test('a different spatial goal without changed primary shape or carriers is the same core', () => {
  const plan = hypothesis();
  const before = JSON.stringify(plan);
  for (const goal of ['preserve-air', 'add-forefoot-volume', 'connect-motion', 'shift-weight', 'rhythm-contrast']) {
    const refined = { ...plan, bodyPlan: applySpatialBodyPlan(plan.bodyPlan, goal) };
    assert.notEqual(refined.bodyPlan.executionKey, plan.bodyPlan.executionKey);
    assert.equal(primaryDesignCoreKey(refined), primaryDesignCoreKey(plan), goal);
    const twice = { ...refined, bodyPlan: applySpatialBodyPlan(refined.bodyPlan, 'preserve-air') };
    assert.equal(primaryDesignCoreKey(twice), primaryDesignCoreKey(plan));
  }
  assert.equal(JSON.stringify(plan), before, 'saved body and layers are read, never rewritten');
});

test('real main form, carrier, craft and base organization remain different', () => {
  const plan = hypothesis();
  for (const changes of [
    { formKey: 'filled-color-field' },
    { craftKey: 'precision-mask' },
    { resourceIds: ['region:heel'] },
    { resourceIds: ['region:midfoot', 'region:quarter'] },
  ]) assert.notEqual(primaryDesignCoreKey(withPrimary(changes)), primaryDesignCoreKey(plan));
  const organization = JSON.parse(plan.bodyPlan.executionKey);
  for (const field of ['grouping', 'scale', 'direction', 'density']) {
    const changed = { ...plan, bodyPlan: { ...plan.bodyPlan, executionKey: JSON.stringify({ ...organization, [field]: 'different actual primary relationship' }) } };
    assert.notEqual(primaryDesignCoreKey(changed), primaryDesignCoreKey(plan), field);
  }
});

test('resource order, repeated carrier aliases, layer IDs and traversal order are not novelty', () => {
  const plan = withPrimary({ resourceIds: ['region:midfoot', 'region:quarter'] });
  const renamed = { ...plan, layers: plan.layers.map(item => ({
    ...item, id: `alias:${item.id}`, dependsOn: item.dependsOn.map(id => `alias:${id}`),
    resourceIds: [...item.resourceIds].reverse().concat(item.resourceIds[0]), instruction: 'another source description',
  })).reverse() };
  assert.equal(primaryDesignCoreKey(renamed), primaryDesignCoreKey(plan));
});

test('actual primary figure remains distinct from a field despite an overlapping form catalog', () => {
  const plan = withPrimary({ formKey: 'logo-symbol-focal' });
  const program = key => ({ ...plan, referenceProgram: { id: 'source-program', sourceIds: ['a'], grammar: [{ id: 'source-primary', key, role: 'primary', medium: 'surface' }] } });
  const figure = { ...program('original-hero-figure'), layers: plan.layers.map(item => item.role === 'primary' ? { ...item, instruction: '在获准非品牌主面建立原创主语；尺寸由鞋体决定。' } : item) };
  const field = program('glyph');
  assert.notEqual(primaryDesignCoreKey(figure), primaryDesignCoreKey(field));
  const renamed = { ...figure, referenceProgram: { ...figure.referenceProgram, id: 'renamed-program', sourceIds: ['b'], grammar: figure.referenceProgram.grammar.map(item => ({ ...item, id: 'renamed-layer', instruction: 'new source title' })) } };
  assert.equal(primaryDesignCoreKey(figure), primaryDesignCoreKey(renamed));
  assert.equal(primaryDesignCoreKey({ ...figure, referenceProgram: program('original-figure').referenceProgram }), primaryDesignCoreKey(figure));
  assert.equal(primaryDesignCoreKey(program('original-hero-figure')), primaryDesignCoreKey(field), 'unexecuted source grammar cannot invent a figure');
});

test('arbitrary source primary keys and IDs cannot change an identical executed primary', () => {
  const plan = withPrimary({ formKey: 'logo-symbol-focal' });
  for (const key of ['contour', 'original-hero-figure', 'future-main-shape', 'source-title-123']) {
    const changed = { ...plan, referenceProgram: { id: key, grammar: [{ id: `renamed:${key}`, key, role: 'primary', medium: 'surface', instruction: `Source ${key}` }] } };
    assert.equal(primaryDesignCoreKey(changed), primaryDesignCoreKey(plan), key);
  }
});

test('ordinary source grammar aliases do not manufacture a new main relationship', () => {
  const plan = hypothesis();
  const withGrammar = { ...plan, referenceProgram: { grammar: [{ id: 'other-id', key: 'contour', role: 'primary', medium: 'surface' }] } };
  assert.equal(primaryDesignCoreKey(plan), primaryDesignCoreKey(withGrammar));
  const field = withPrimary({ formKey: 'filled-color-field' });
  assert.equal(primaryDesignCoreKey(field), primaryDesignCoreKey({ ...field, referenceProgram: { grammar: [{ id: 'other-id', key: 'field', role: 'primary', medium: 'surface' }] } }));
});

test('a compiled anime primary is real expression while its label or a secondary expression is not a new core', () => {
  const plan = hypothesis();
  const compile = item => {
    const expression = compileAnimeExpression({ ...item, styleName: '二次元', grammarKeys: ['contour'] });
    assert.ok(expression);
    return { ...item, expressionKey: expression.key, instruction: `${item.instruction}；${expression.instruction}` };
  };
  const actual = { ...plan, layers: plan.layers.map(item => item.role === 'primary' ? compile(item) : item) };
  assert.notEqual(primaryDesignCoreKey(actual), primaryDesignCoreKey(plan));
  const tagOnly = { ...plan, layers: plan.layers.map(item => item.role === 'primary' ? { ...item, expressionKey: 'anime:contour' } : item) };
  assert.equal(primaryDesignCoreKey(tagOnly), primaryDesignCoreKey(plan));
  const auxiliary = { ...plan, layers: [...plan.layers, compile(layer({ id: 'anime-detail', role: 'discovery', dependsOn: ['main'] }))] };
  assert.equal(primaryDesignCoreKey(auxiliary), primaryDesignCoreKey(plan));
  const unknownTag = { ...plan, layers: plan.layers.map(item => item.role === 'primary' ? { ...item, expressionKey: 'anime:new-label', instruction: '二次元执行表达：没有具体编译形态' } : item) };
  assert.equal(primaryDesignCoreKey(unknownTag), primaryDesignCoreKey(plan));
});

test('complete broad structural linework is not merged with an actual small local contour', () => {
  const plan = hypothesis();
  const local = { ...plan, bodyPlan: buildBodyDesignPlan({ mechanism: 'minimal-precision', form: 'structural-contour-reading', opportunity: { mainSurfaceId: 'midfoot', coverageMode: 'accent' }, surfaces: ['midfoot'], primarySurfaces: ['midfoot'], intent: { coverage: 'local', richness: 'quiet' } }) };
  assert.notEqual(primaryDesignCoreKey(plan), primaryDesignCoreKey(local));
});

test('primary dependency relationships survive canonicalization, auxiliary wrappers do not add novelty', () => {
  const plan = hypothesis();
  const second = layer({ id: 'second', formKey: 'filled-color-field', craftKey: 'precision-mask', resourceIds: ['region:quarter'], dependsOn: ['main'] });
  const dependent = { ...plan, layers: [...plan.layers, second] };
  const independent = { ...plan, layers: [...plan.layers, { ...second, dependsOn: ['original'] }] };
  assert.notEqual(primaryDesignCoreKey(dependent), primaryDesignCoreKey(independent));
  const wrapped = { ...plan, layers: [...plan.layers, layer({ id: 'bridge', role: 'support', dependsOn: ['main'] }), { ...second, dependsOn: ['bridge'] }] };
  assert.equal(primaryDesignCoreKey(dependent), primaryDesignCoreKey(wrapped));
});

test('selector chooses another feasible primary before a high-scoring secondary or palette change', () => {
  const plan = hypothesis();
  const near = { ...plan, bodyPlan: applySpatialBodyPlan(plan.bodyPlan, 'connect-motion'), layers: [...plan.layers, layer({ id: 'new-detail', role: 'discovery', formKey: 'pixel-figure-grammar', dependsOn: ['main'] })] };
  const choices = [
    genome(0, plan, { coherenceScore: 100 }),
    genome(1, near, { coherenceScore: 99, colorKey: 'new-color', primaryStyle: 'new-style', referenceKey: 'new-reference', closurePathKey: 'new-lace-route' }),
    genome(2, withPrimary({ formKey: 'filled-color-field' }), { coherenceScore: 80 }),
    genome(3, withPrimary({ formKey: 'pixel-figure-grammar' }), { coherenceScore: 1000, coherenceValid: false }),
  ];
  const picked = selectDesignGenomeCandidates(choices, 2, 'structure-led', () => 0);
  assert.deepEqual(picked.map(item => item.index), [0, 2]);
});

test('a different visible main-form family wins over another fine variation of the same form', () => {
  const first = hypothesis();
  const sameForm = withPrimary({ craftKey: 'precision-mask' });
  const differentForm = withPrimary({ formKey: 'filled-color-field' });
  const picked = selectDesignGenomeCandidates([
    genome(0, first, { coherenceScore: 100 }),
    genome(1, sameForm, { coherenceScore: 99 }),
    genome(2, differentForm, { coherenceScore: 70 }),
  ], 2, 'structure-led', () => 0);
  assert.deepEqual(picked.map(item => item.index), [0, 2]);
});

test('recent history prefers an unused main core despite changed details and goal labels', () => {
  const plan = hypothesis();
  const changed = { ...plan, bodyPlan: applySpatialBodyPlan(plan.bodyPlan, 'shift-weight'), layers: plan.layers.filter(item => item.role !== 'discovery') };
  const choices = [genome(0, changed, { coherenceScore: 100 }), genome(1, withPrimary({ formKey: 'filled-color-field' }), { coherenceScore: 80 })];
  assert.deepEqual(selectDesignGenomeCandidates(choices, 1, 'structure-led', () => 0, [primaryDesignCoreKey(plan)]).map(item => item.index), [1]);
  assert.deepEqual(selectDesignGenomeCandidates(choices, 2, 'structure-led', () => 0, choices.map(item => item.primaryDesignCoreKey)).map(item => item.index), [0, 1], 'history is preference, never prohibition');
});

test('same-color mechanism comparison keeps the locked palette while requiring genuine core differences', () => {
  const choices = [
    genome(0, hypothesis(), { explorationMode: 'same-color-mechanisms', coherenceScore: 100 }),
    genome(1, hypothesis(), { explorationMode: 'same-color-mechanisms', coherenceScore: 99, referenceKey: 'other', closurePathKey: 'other' }),
    genome(2, withPrimary({ formKey: 'filled-color-field' }), { explorationMode: 'same-color-mechanisms' }),
  ];
  const picked = selectDesignGenomeCandidates(choices, 2, 'guided', () => 0);
  assert.deepEqual(picked.map(item => item.index), [0, 2]);
  assert.deepEqual([...new Set(picked.map(item => item.colorKey))], ['same-color']);
});

test('exhausted alternatives fall back honestly without a quota, nonce or candidate rewrite', () => {
  const plan = hypothesis();
  const choices = Array.from({ length: 5 }, (_, index) => genome(index, plan, { colorKey: `color-${index}`, referenceKey: `source-${index}`, closurePathKey: index === 2 ? 'different-valid-route' : 'same-route' }));
  const before = JSON.stringify(choices);
  const picked = selectDesignGenomeCandidates(choices, 5, 'structure-led', () => 0, [primaryDesignCoreKey(plan)]);
  assert.equal(picked.length, 5);
  assert.equal(new Set(picked.map(item => item.primaryDesignCoreKey)).size, 1);
  assert.equal(picked[1].index, 2, 'legitimate physical alternatives stay available once main cores are exhausted');
  assert.ok(picked.every(item => choices.includes(item)));
  assert.equal(JSON.stringify(choices), before);
});

test('legacy callers and incomplete saved plans keep their original fallback without promotion', () => {
  for (const old of [undefined, {}, { layers: [] }, { layers: [layer({ role: 'discovery' })] }, { layers: [layer({ medium: 'physical-lace', resourceIds: ['closure'] })] }]) {
    assert.equal(primaryDesignCoreKey(old), undefined);
  }
  const choices = [0, 1, 2].map(index => genome(index, hypothesis(), { primaryDesignCoreKey: undefined, bodyExecutionKey: index < 2 ? 'legacy-body-a' : 'legacy-body-b' }));
  assert.deepEqual(selectDesignGenomeCandidates(choices, 2, 'structure-led', () => 0).map(item => item.index), [0, 2]);
  assert.deepEqual(selectDesignGenomeCandidates(choices, 1, 'structure-led', () => 0, ['legacy-body-a']).map(item => item.index), [2]);
  assert.doesNotThrow(() => primaryDesignCoreKey({ ...hypothesis(), bodyPlan: { ...hypothesis().bodyPlan, executionKey: 'old opaque identity' } }));
});
