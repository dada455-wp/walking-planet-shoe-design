import test from 'node:test';
import assert from 'node:assert/strict';
import {
  expressionRouteFamily, expressionRouteFamilies, selectExpressionRouteFamily, executedExpressionFamily,
  animeExpressionCompatible, compileAnimeExpression, isAnimeExpressionRequested,
} from '../lib/design-expression-supply.ts';

const rng = seed => length => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return Math.floor(seed / 4294967296 * length); };
const program = (key, extra = [], id = key) => ({ program: { id, mechanismKeys: ['hero-graphic-canvas'], grammar: [{ id: 'main', key, role: 'primary', medium: 'surface', supported: true, dependsOn: [] }, ...extra] } });
const method = key => ({ method: { key } });
const routes = [program('pixel'), program('contour'), program('organic'), program('glyph'), program('field'), program('repeat'), program('patina'), program('broad-brush-field'), program('end-to-end-dialogue'), method('limited-surface-expression')];

function sequence(items, count = 200, seed = 22) {
  const usage = new Map(), randomIndex = rng(seed), selected = [];
  for (let index = 0; index < count; index++) {
    const family = selectExpressionRouteFamily(items, { usage, randomIndex });
    selected.push(family.familyKey);
    usage.set(family.usageKey, (usage.get(family.usageKey) || 0) + 1);
  }
  return selected;
}

test('family chances and seeded draws do not grow with source counts', () => {
  const multiplied = [...routes, ...Array.from({ length: 140 }, (_, i) => program('field', [], `source-${i}`)), ...Array.from({ length: 27 }, () => method('panel-architecture'))];
  const weights = items => expressionRouteFamilies(items).map(({ familyKey, weight }) => [familyKey, weight]);
  assert.deepEqual(weights(routes), weights(multiplied));
  assert.deepEqual(sequence(routes), sequence(multiplied));
  assert.equal(expressionRouteFamilies(multiplied).find(f => f.familyKey === 'field').routes.length, 168);
});

test('pixel primary has supply independent of ordinary field sources; discovery stays subordinate', () => {
  const discovery = { id: 'tiny-pixel', key: 'pixel', role: 'discovery', medium: 'surface', supported: true, dependsOn: ['main'] };
  assert.equal(expressionRouteFamily(program('pixel')), 'pixel');
  assert.equal(expressionRouteFamily(program('field', [discovery])), 'field');
  const selected = sequence(routes, 1000);
  const counts = Object.fromEntries(expressionRouteFamilies(routes).map(f => [f.familyKey, selected.filter(key => key === f.familyKey).length]));
  assert.ok(counts.pixel > 60, JSON.stringify(counts));
  assert.ok(Object.values(counts).every(value => value > 50 && value < 150), JSON.stringify(counts));
});

test('usage is soft, never a batch quota or an unseen-family requirement', () => {
  const usage = new Map([['expression-family:contour', 1000000]]);
  const first = expressionRouteFamilies(routes, usage)[0];
  assert.equal(first.familyKey, 'contour');
  assert.ok(first.weight > 0);
  for (let i = 0; i < 12; i++) {
    const choice = selectExpressionRouteFamily(routes, { usage, randomIndex: () => 0 });
    assert.equal(choice.familyKey, 'contour');
    usage.set(choice.usageKey, (usage.get(choice.usageKey) || 0) + 1);
  }
});

test('family selection preserves already-qualified source routes and does not mutate inputs', () => {
  const source = Object.freeze(program('pixel'));
  const eligible = Object.freeze([source]);
  const usage = new Map([['expression-family:pixel', 3]]);
  const result = selectExpressionRouteFamily(eligible, { usage, randomIndex: () => { throw new Error('one family needs no draw'); } });
  assert.equal(result.routes[0], source);
  assert.equal(usage.get('expression-family:pixel'), 3);
  assert.equal(selectExpressionRouteFamily([], { randomIndex: () => 0 }), undefined);
  assert.ok(!sequence(routes.filter(r => expressionRouteFamily(r) !== 'pixel')).includes('pixel'));
});

test('execution-equivalent grammar aliases and methods share one family', () => {
  assert.equal(expressionRouteFamily(program('filled-color-field')), expressionRouteFamily(method('cross-panel-color-field')));
  assert.equal(expressionRouteFamily(program('structural-contour-reading')), expressionRouteFamily(method('structural-contour')));
  assert.equal(expressionRouteFamily(program('repeated-pattern-field')), expressionRouteFamily(method('motif-field')));
  assert.equal(expressionRouteFamily(program('surface-texture-field')), expressionRouteFamily(method('patina-layering')));
  assert.equal(expressionRouteFamily(program('future-grammar')), 'grammar:future-grammar');
});

test('recent family classification uses only the executed primary surface form', () => {
  const layer = (formKey, role = 'primary', medium = 'surface') => ({ formKey, role, medium });
  const examples = [
    ['pixel-figure-grammar', 'pixel'], ['organic-network-field', 'organic'],
    ['material-limited-pattern', 'limited'], ['structural-contour-reading', 'contour'],
    ['structure-color-hierarchy', 'field'], ['filled-color-field', 'field'],
    ['broad-brush-field', 'gesture'], ['surface-texture-field', 'texture'],
    ['tonal-shadow-pattern', 'pattern'], ['logo-symbol-focal', 'figure'],
    ['panel-collage', 'field'], ['end-to-end-dialogue', 'narrative'],
  ];
  for (const [form, family] of examples) assert.equal(executedExpressionFamily({ layers: [layer(form)] }), family);
  assert.equal(executedExpressionFamily({ layers: [layer('pixel-figure-grammar', 'discovery'), layer('filled-color-field')] }), 'field');
  assert.equal(executedExpressionFamily({ layers: [layer('pixel-figure-grammar', 'primary', 'physical-lace'), layer('tonal-shadow-pattern')] }), 'pattern');
  assert.equal(executedExpressionFamily({ layers: [layer('pixel-figure-grammar', 'retained-anchor', 'original')] }), undefined);
  assert.equal(executedExpressionFamily({ layers: [layer('pixel-figure-grammar', 'support')] }), undefined);
});

test('source metadata, labels and unresolved legacy forms do not seed executed usage', () => {
  const metadata = { referenceProgram: program('pixel').program, semanticCues: [{ source: { name: '像素' } }], selected: { visualForm: 'pixel-figure-grammar' }, style: '二次元' };
  assert.equal(executedExpressionFamily(metadata), undefined);
  assert.equal(executedExpressionFamily(undefined), undefined);
  assert.equal(executedExpressionFamily({ layers: [{ role: 'primary', medium: 'surface', formKey: 'future-unknown-form' }] }), undefined);
  assert.equal(executedExpressionFamily({ layers: [{ role: 'primary', medium: 'surface', formKey: 'pixel' }] }), undefined);
  assert.equal(executedExpressionFamily({ ...metadata, layers: [{ role: 'primary', medium: 'surface', formKey: 'filled-color-field', expressionKey: 'anime:flat-mass' }] }), 'field');
});

test('anime aliases recognize simple patterns without requiring characters or volume', () => {
  for (const intent of ['二次元风格', '动漫简单图样', '动画感抽象纹样', 'anime style']) assert.equal(isAnimeExpressionRequested(intent), true, intent);
  for (const intent of ['不要二次元', '不用动漫图案', '禁止 anime', '普通色场']) assert.equal(isAnimeExpressionRequested(intent), false, intent);
  assert.equal(isAnimeExpressionRequested('不要动漫人物，使用二次元抽象图样'), true);
});

const expression = (formKey, craftKey, extras = {}) => compileAnimeExpression({ styleName: '二次元', role: 'primary', medium: 'surface', resourceIds: ['region:midfoot'], formKey, craftKey, ...extras });

test('anime supplies multiple genuinely executable forms rather than a generic style cue', () => {
  const inputs = [
    ['structural-contour-reading', 'line-illustration', 'anime:contour'],
    ['pixel-figure-grammar', 'precision-mask', 'anime:pixel'],
    ['logo-symbol-focal', 'line-illustration', 'anime:original-graphic'],
    ['filled-color-field', 'precision-mask', 'anime:flat-mass'],
    ['panel-collage', 'precision-mask', 'anime:abstract-narrative'],
    ['tonal-shadow-pattern', 'repeat-pattern', 'anime:pattern'],
  ];
  for (const [form, craft, expected] of inputs) {
    const result = expression(form, craft);
    assert.equal(result.key, expected);
    assert.match(result.instruction, /二次元执行表达/);
    assert.match(result.instruction, /原材料纹理、接缝和原Logo/);
    assert.match(result.instruction, /不迁移现成动漫IP/);
    assert.deepEqual(result.resourceIds, ['region:midfoot']);
  }
  assert.match(expression('filled-color-field', 'opaque-brush-field').instruction, /明暗、高光和轮廓按已编译各层协作，全部共用本稿色组/);
  assert.match(expression('tonal-shadow-pattern', 'tonal-finish').instruction, /保持本层低对比/);
});

test('labels, ordinary texture and incompatible crafts cannot count as executable anime', () => {
  for (const [formKey, craftKey] of [['surface-texture-field', 'drybrush-patina'], ['filled-color-field', 'transparent-airbrush'], ['pixel-figure-grammar', 'controlled-splatter'], ['material-limited-pattern', 'sparse-surface-trace']]) {
    assert.equal(animeExpressionCompatible({ formKey, craftKey }), false);
    assert.equal(expression(formKey, craftKey), undefined);
  }
  assert.equal(expression('filled-color-field', 'precision-mask', { styleName: '工业' }), undefined);
  assert.equal(expression('structural-contour-reading', 'line-illustration', { grammarKeys: ['patina'] }), undefined);
});

test('anime refinements preserve primary, support and discovery roles and exact carriers', () => {
  for (const role of ['primary', 'support', 'discovery']) {
    const resourceIds = Object.freeze(['region:quarter', 'material:synthetic']);
    const result = expression('pixel-figure-grammar', 'line-illustration', { role, resourceIds });
    assert.equal(result.role, role);
    assert.deepEqual(result.resourceIds, resourceIds);
    if (role !== 'primary') assert.match(result.instruction, /不升为主场|不另起主角/);
    assert.doesNotMatch(result.instruction, /region:toe|region:heel/);
  }
  for (const extra of [{ role: 'retained-anchor' }, { medium: 'original' }, { medium: 'physical-lace' }, { resourceIds: ['region:logo'] }, { resourceIds: ['region:midfoot', 'region:logo'] }, { resourceIds: [] }]) assert.equal(expression('filled-color-field', 'precision-mask', extra), undefined);
});

test('explicit exclusions and no-symbol work remain in force', () => {
  assert.equal(expression('logo-symbol-focal', 'line-illustration', { symbolMode: 'none' }), undefined);
  assert.ok(expression('filled-color-field', 'precision-mask', { symbolMode: 'none', intent: '二次元，不要人物，不要符号' }));
  assert.ok(expression('tonal-shadow-pattern', 'tonal-finish', { symbolMode: 'none', intent: '动漫简单图样，不要人物' }));
  assert.ok(expression('filled-color-field', 'precision-mask', { symbolMode: 'none', intent: '不要动漫人物，使用二次元抽象图样' }));
  assert.equal(expression('structural-contour-reading', 'line-illustration', { intent: '二次元，不要线画' }), undefined);
  assert.equal(expression('pixel-figure-grammar', 'line-illustration', { intent: '二次元，不要像素' }), undefined);
  assert.ok(expression('pixel-figure-grammar', 'line-illustration', { intent: '二次元，不要像素恐龙' }));
  assert.equal(expression('filled-color-field', 'precision-mask', { intent: '不要二次元' }), undefined);
  assert.equal(expression('filled-color-field', 'precision-mask', { compositionKey: 'logo-led-identity' }), undefined);
});
