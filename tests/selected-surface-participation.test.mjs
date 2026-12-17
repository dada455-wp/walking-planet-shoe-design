import test from 'node:test';
import assert from 'node:assert/strict';
import { compileSelectedSurfaceParticipation as compile, validateSelectedSurfaceMaterials as validate, synchronizeBodySurfaceExecution as sync, selectedSurfaceParticipationSharedInstruction as sharedInstruction } from '../lib/selected-surface-participation.ts';

const all = ['forefoot', 'midfoot', 'quarter', 'toe', 'heel', 'sidewall', 'logo', 'laces'];
const layer = (overrides = {}) => ({ id: 'main', role: 'primary', medium: 'surface', formKey: 'filled-color-field', craftKey: 'precision-mask', resourceIds: ['region:midfoot'], dependsOn: ['original'], instruction: '保留完整主色场、来源语法、全部覆盖和同色合同', conditional: true, ...overrides });
const original = layer({ id: 'original', role: 'retained-anchor', medium: 'original', resourceIds: ['base', 'original-anchor'], dependsOn: [], formKey: undefined, craftKey: undefined, instruction: '保护原结构及Logo' });
const run = (overrides = {}) => compile({ layers: [original, layer()], authorizedSurfaces: all, selectedMaterials: ['leather', 'foam'], ...overrides });

test('each selected UI body region participates, including forefoot midfoot and quarter', () => {
  const result = run();
  assert.equal(result.participation.valid, true);
  assert.deepEqual(result.participation.groups.map(group => group.id), ['upper', 'toe', 'heel', 'sidewall']);
  assert.ok(result.participation.groups.every(group => group.status === 'planned'));
  assert.deepEqual(new Set(result.participation.groups[0].resourceIds), new Set(['region:forefoot','region:midfoot','region:quarter']));
  assert.equal(result.layers.length, 3);
  for (const added of result.layers.slice(2)) {
    assert.equal(added.role, 'support');
    assert.deepEqual(added.dependsOn, ['main']);
    assert.equal(added.formKey, 'filled-color-field');
    assert.equal(added.craftKey, 'precision-mask');
    assert.equal(added.conditional, true);
    assert.match(sharedInstruction, /本稿色组与区域配色/);
    assert.match(sharedInstruction, /原图确认材质与工艺相容/);
    assert.ok(added.instruction.length < 60);
    assert.doesNotMatch(added.instruction, /主要鞋面|鞋头|后跟|中底侧面|main|本稿色组|原图确认材质/);
    assert.match(added.instruction, /主场已有色役与明暗形成不等量回应/);
  }
});

test('existing primary grammar is retained with one explicit central duty and no source mutation', () => {
  const layers = [original, layer(), layer({ id: 'source:back', role: 'support', resourceIds: ['region:heel'], dependsOn: ['main'], instruction: '同一源语法完整后端回应' })];
  const before = structuredClone(layers);
  const result = run({ layers, authorizedSurfaces: ['midfoot', 'heel'] });
  assert.deepEqual(result.layers.map(item=>item.id==='main'?{...item,instruction:item.instruction.split('；MIDFOOT_DESIGN_DUTY_V1：')[0]}:item), before);
  assert.equal(result.layers[1].instruction.split('MIDFOOT_DESIGN_DUTY_V1：').length,2);
  assert.deepEqual(layers, before);
  assert.notEqual(result.layers[1].resourceIds, layers[1].resourceIds);
  assert.notEqual(result.layers[1].dependsOn, layers[1].dependsOn);
  assert.deepEqual(run({ layers: result.layers, authorizedSurfaces: ['midfoot', 'heel'] }), result);
});

test('existing original, logo and closure actions never impersonate a selected body group', () => {
  const result = run({ layers: [original, layer({ resourceIds: ['logo-action'] }), layer({ id: 'lace', role: 'support', medium: 'physical-lace', resourceIds: ['closure'] })] });
  assert.equal(result.participation.valid, false);
  assert.ok(result.participation.groups.every(group => group.status === 'blocked'));
  assert.equal(result.layers.length, 3);
  assert.equal(run({ layers: [original], authorizedSurfaces: ['logo', 'laces'], selectedMaterials: [] }).participation.valid, true);
});

test('materials validate each selected group specifically before generation', () => {
  for (const material of ['foam', 'unknown']) {
    const check = validate(['midfoot', 'toe', 'heel'], [material]);
    assert.equal(check.valid, false);
    assert.equal(check.errors.length, 3);
    assert.match(check.errors.join(' '), /主要鞋面.*鞋头.*后跟/);
  }
  assert.equal(validate(['sidewall'], ['leather']).valid, false);
  assert.match(validate(['sidewall'], ['leather']).errors[0], /中底侧面.*泡棉或橡胶/);
  assert.equal(validate(['sidewall'], ['foam']).valid, true);
  assert.equal(validate(all, ['rubber']).valid, true);
  assert.equal(validate(all, ['leather', 'mesh', 'foam']).valid, true);
  assert.equal(validate(['midfoot'], ['mesh']).groups[0].limited, true);
  assert.equal(run({ selectedMaterials: ['leather'] }).participation.groups.find(group => group.id === 'sidewall').status, 'blocked');
});

test('limited-only upper is sparse conditional participation, never a broad fill', () => {
  for (const material of ['mesh', 'knit', 'suede']) {
    const result = run({ selectedMaterials: [material, 'foam'], layers: [original, layer({ formKey: 'material-limited-pattern', craftKey: 'sparse-surface-trace' })] });
    assert.equal(result.participation.valid, true);
    for (const added of result.layers.filter(item => item.id.startsWith('participation:') && !item.resourceIds.includes('region:sidewall'))) {
      assert.equal(added.craftKey, 'sparse-surface-trace');
      assert.match(added.instruction, /不整片涂实/);
    }
    assert.equal(run({ selectedMaterials: [material] }).participation.valid, false);
  }
});

test('a sidewall primary gives limited upper only sparse dependent continuation', () => {
  const result = run({ layers: [original, layer({ resourceIds: ['region:sidewall'] })], selectedMaterials: ['knit', 'foam'] });
  assert.equal(result.participation.valid, true);
  assert.equal(result.layers.find(item => item.id === 'participation:upper').craftKey, 'sparse-surface-trace');
  assert.equal(result.layers.find(item => item.id === 'main').craftKey, 'precision-mask');
});

test('explicit craft exclusions block missing participation rather than fabricate another method', () => {
  const result = run({ layers: [original, layer({ resourceIds: ['region:sidewall'] })], selectedMaterials: ['knit', 'foam'], allowedCraftKeys: ['precision-mask'] });
  assert.equal(result.participation.valid, false);
  assert.match(result.participation.errors.join(' '), /相容工艺未获允许/);
  assert.equal(result.layers.length, 2);
  assert.equal(run({ allowedCraftKeys: [] }).participation.valid, false);
});

test('no unauthorized region, independent action or arbitrary ornament is added', () => {
  const result = run({ authorizedSurfaces: ['quarter', 'heel'], layers: [original, layer({ formKey: 'pixel-figure-grammar', craftKey: 'line-illustration', resourceIds: ['region:quarter'] })] });
  assert.deepEqual(result.layers.at(-1).resourceIds, ['region:heel']);
  assert.match(result.layers.at(-1).instruction, /像素/);
  assert.equal(result.layers.at(-1).formKey, 'pixel-figure-grammar');
  assert.equal(result.layers.filter(item => item.role === 'primary').length, 1);
  assert.deepEqual(result.participation.groups.map(group => group.id), ['upper', 'heel']);
});

test('full and same-color source contracts are preserved rather than globally reduced', () => {
  const result = run({ coverage: 'all-eligible' });
  assert.ok(result.layers[1].instruction.startsWith(layer().instruction+'；MIDFOOT_DESIGN_DUTY_V1：'));
  assert.match(result.layers.at(-1).instruction, /完整落实明确覆盖/);
  assert.doesNotMatch(result.layers.at(-1).instruction, /不要求填满/);
  const full = layer({ resourceIds: all.slice(0, 6).map(id => `region:${id}`) });
  const executed=run({ layers: [original, full], coverage: 'all-eligible' }).layers;
  assert.deepEqual(executed.map(item=>item.id==='main'?{...item,instruction:item.instruction.split('；MIDFOOT_DESIGN_DUTY_V1：')[0]}:item),[original,full]);
});

test('final execution synchronization removes stale untouched and preserves primary precedence', () => {
  const execution = { version: 1, coverage: 'broad', scale: 'complete-primary', eligibleResourceIds: all.slice(0, 6).map(id => `region:${id}`), primaryResourceIds: ['region:midfoot'], continuationResourceIds: [], echoResourceIds: ['region:heel'], supportResourceIds: [], untouchedResourceIds: ['region:toe', 'region:heel', 'region:sidewall'], limitedMaterial: false, rationale: 'old', instruction: 'old untouched heel' };
  const before = structuredClone(execution);
  const compiled = run();
  const finalLayers = [...compiled.layers, layer({ id: 'overlap', role: 'support', resourceIds: ['region:midfoot', 'region:toe'] })];
  const result = sync(execution, finalLayers, all);
  assert.deepEqual(result.primaryResourceIds, ['region:midfoot']);
  assert.deepEqual(new Set(result.supportResourceIds), new Set(['region:forefoot','region:quarter','region:toe', 'region:heel', 'region:sidewall']));
  assert.deepEqual(result.untouchedResourceIds, []);
  assert.equal(result.coverage, 'broad');
  assert.deepEqual(execution, before);
  assert.doesNotMatch(result.instruction, /old/);
  assert.ok(!result.untouchedResourceIds.some(id => result.supportResourceIds.includes(id)));
});

test('limited material cannot quietly downgrade explicit broad or full coverage', () => {
  for (const coverage of ['broad', 'all-eligible']) {
    const result = run({ coverage, authorizedSurfaces: ['midfoot', 'heel'], selectedMaterials: ['knit'], layers: [original, layer({ formKey: 'material-limited-pattern', craftKey: 'sparse-surface-trace' })] });
    assert.equal(result.participation.valid, false);
    assert.match(result.participation.errors.join(' '), /大面积或全部覆盖要求/);
    assert.equal(result.layers.length, 2);
  }
});

test('identical additions share one dependent layer while each group receipt remains exact', () => {
  const result = run();
  const additions = result.layers.filter(item => item.id.startsWith('participation:'));
  assert.equal(additions.length, 1);
  assert.deepEqual(new Set(additions[0].resourceIds), new Set(['region:forefoot','region:quarter','region:toe', 'region:heel', 'region:sidewall']));
  assert.deepEqual(additions[0].dependsOn, ['main']);
  for (const id of ['toe', 'heel', 'sidewall']) {
    const group = result.participation.groups.find(item => item.id === id);
    assert.deepEqual(group.resourceIds, [`region:${id}`]);
    assert.deepEqual(group.layerIds, [additions[0].id]);
  }
  assert.deepEqual(run({ layers: result.layers }), result);
});

test('existing source layers are never merged, including different crafts with the same response', () => {
  const source = layer({ id: 'source:toe', role: 'support', resourceIds: ['region:toe'], craftKey: 'opaque-brush-field', instruction: '沿主场已有色役与明暗形成不等量回应，不另起色场。' });
  const before = structuredClone(source);
  const result = run({ layers: [original, layer(), source] });
  assert.deepEqual(result.layers.find(item => item.id === source.id), before);
  const addition = result.layers.find(item => item.id.startsWith('participation:'));
  assert.equal(addition.craftKey, 'precision-mask');
  assert.equal(addition.instruction, source.instruction);
  assert.deepEqual(new Set(addition.resourceIds), new Set(['region:forefoot','region:quarter','region:heel', 'region:sidewall']));
  assert.notEqual(result.participation.groups.find(item => item.id === 'toe').layerIds[0], result.participation.groups.find(item => item.id === 'heel').layerIds[0]);
});

test('limited and ordinary support instructions do not merge even with the same form and craft', () => {
  const result = run({ selectedMaterials: ['knit', 'foam'], layers: [original, layer({ formKey: 'material-limited-pattern', craftKey: 'sparse-surface-trace' })] });
  const additions = result.layers.filter(item => item.id.startsWith('participation:'));
  assert.equal(additions.length, 2);
  assert.deepEqual(new Set(additions[0].resourceIds), new Set(['region:forefoot','region:quarter','region:toe', 'region:heel']));
  assert.deepEqual(additions[1].resourceIds, ['region:sidewall']);
  assert.equal(additions[0].formKey, additions[1].formKey);
  assert.equal(additions[0].craftKey, additions[1].craftKey);
  assert.notEqual(additions[0].instruction, additions[1].instruction);
  assert.match(additions[0].instruction, /不整片涂实/);
});

test('selected upper cannot be fulfilled by front and rear carriers while usable midfoot is absent',()=>{
 const result=run({authorizedSurfaces:['forefoot','midfoot','quarter'],layers:[original,layer({resourceIds:['region:forefoot'],instruction:'前端U形包头沿原前端组织'})]});
 const center=result.layers.find(item=>item.resourceIds.includes('region:midfoot'));
 assert.ok(center);assert.match(center.instruction,/MIDFOOT_DESIGN_DUTY_V1/);assert.match(center.instruction,/中足不照搬包头或后跟形/);
 assert.deepEqual(new Set(result.participation.groups[0].requiredResourceIds),new Set(['region:forefoot','region:midfoot','region:quarter']));
 assert.ok(result.participation.groups[0].layerIds.includes(center.id));
});
