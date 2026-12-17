import test from 'node:test';
import assert from 'node:assert/strict';
import { buildBodyDesignPlan } from '../lib/design-body-plan.ts';
import { applySpatialBodyPlan, spatialBodyPrompt, spatialCompositionScore } from '../lib/design-spatial-composition.ts';
import { designCompositionIdentities } from '../lib/design-randomization.ts';

const goals = ['open', 'preserve-air', 'add-forefoot-volume', 'connect-motion', 'shift-weight', 'rhythm-contrast'];
const bodySurfaces = ['toe', 'forefoot', 'midfoot', 'quarter', 'heel', 'sidewall'];
const forefootStrap = 'existing_forefoot_strap_plus_lacing';
function body({ surfaces = bodySurfaces, primarySurfaces = ['midfoot'], intent = { coverage: 'all-eligible', richness: 'rich' }, lacePrimary = false } = {}) {
  return buildBodyDesignPlan({
    mechanism: 'panel-architecture', form: 'panel-collage',
    opportunity: { mainSurfaceId: primarySurfaces[0], coverageMode: 'panoramic' },
    surfaces, primarySurfaces, intent, lacePrimary,
  });
}

test('open preserves exact body identity and gives every method a neutral score', () => {
  const original = body();
  assert.strictEqual(applySpatialBodyPlan(original, 'open', [forefootStrap]), original);
  for (const composition of designCompositionIdentities) {
    for (const surface of [...bodySurfaces, undefined]) {
      assert.equal(spatialCompositionScore('open', composition.key, surface), 0);
    }
  }
});

test('goal scores are bounded preferences, not method bans, quotas or a closed catalog', () => {
  for (const goal of goals) {
    for (const mechanism of [...designCompositionIdentities.map(item => item.key), 'future-method', '']) {
      for (const surface of [...bodySurfaces, 'logo', 'laces', undefined]) {
        const score = spatialCompositionScore(goal, mechanism, surface);
        assert.ok(Number.isFinite(score));
        assert.ok(score >= 0 && score <= 3.5);
      }
    }
    assert.equal(spatialCompositionScore(goal, 'future-method'), 0);
  }
  assert.equal(spatialCompositionScore('future-goal', 'panel-architecture', 'forefoot'), 0);
});

test('goal changes method ranking and forefoot or motion placement priorities', () => {
  assert.ok(spatialCompositionScore('preserve-air', 'negative-space-cut') > spatialCompositionScore('preserve-air', 'patina-layering'));
  assert.ok(spatialCompositionScore('rhythm-contrast', 'density-matrix') > spatialCompositionScore('rhythm-contrast', 'negative-space-cut'));
  assert.ok(spatialCompositionScore('connect-motion', 'directional-gradient', 'midfoot') > spatialCompositionScore('connect-motion', 'directional-gradient', 'heel'));
  assert.ok(spatialCompositionScore('add-forefoot-volume', 'panel-architecture', 'forefoot') > spatialCompositionScore('add-forefoot-volume', 'panel-architecture', 'heel'));
  assert.ok(spatialCompositionScore('shift-weight', 'fore-rear-dialogue') > spatialCompositionScore('shift-weight', 'density-matrix'));
  assert.equal(spatialCompositionScore('connect-motion', 'directional-gradient::variant'), spatialCompositionScore('connect-motion', 'directional-gradient'));
});

test('every active goal changes executable spatial fields and resource instructions', () => {
  const original = body();
  const before = structuredClone(original);
  const variants = goals.slice(1).map(goal => applySpatialBodyPlan(original, goal));
  assert.deepEqual(original, before);
  for (const variant of variants) {
    for (const key of ['grouping', 'scale', 'direction', 'density', 'instruction', 'executionKey']) assert.notEqual(variant[key], original[key], key);
    assert.ok(variant.resourceRoles.every((item, index) => item.instruction !== original.resourceRoles[index].instruction));
    assert.deepEqual(variant.primaryRegions, original.primaryRegions);
    assert.deepEqual(variant.supportRegions, original.supportRegions);
    assert.deepEqual(variant.resourceRoles.map(item => [item.resourceId, item.role]), original.resourceRoles.map(item => [item.resourceId, item.role]));
    const encoded = JSON.parse(variant.executionKey);
    assert.equal(encoded.grouping, variant.grouping);
    assert.equal(encoded.direction, variant.direction);
    assert.deepEqual(encoded.resourceRoles, variant.resourceRoles);
  }
  assert.equal(new Set(variants.map(item => item.executionKey)).size, 5);
});

test('preserving air retains all-color rich or quiet intent and readable geometry', () => {
  for (const richness of ['rich', 'quiet']) {
    const original = body({ intent: { coverage: 'all-eligible', richness } });
    const adjusted = applySpatialBodyPlan(original, 'preserve-air');
    assert.ok(adjusted.scale.startsWith(original.scale));
    assert.ok(adjusted.density.startsWith(original.density));
    assert.match(adjusted.instruction, /整片换色和丰富细节继续执行/);
    assert.match(adjusted.density, /不强制露原色、减色或极简/);
    assert.match(adjusted.direction, /真实空隙处分段对位/);
    assert.deepEqual(adjusted.resourceRoles.map(item => item.resourceId), bodySurfaces.map(id => `region:${id}`));
  }
});

test('local scope remains local and spatial goals cannot invent missing forefoot carriers', () => {
  const original = body({ surfaces: ['heel'], primarySurfaces: ['heel'], intent: { coverage: 'local', richness: 'rich' } });
  for (const goal of goals.slice(1)) {
    const adjusted = applySpatialBodyPlan(original, goal);
    assert.deepEqual(adjusted.primaryRegions, ['heel']);
    assert.deepEqual(adjusted.supportRegions, []);
    assert.deepEqual(adjusted.resourceRoles.map(item => item.resourceId), ['region:heel']);
    assert.match(adjusted.scale, /^局部主形/);
  }
  const adjusted = applySpatialBodyPlan(original, 'add-forefoot-volume');
  assert.match(adjusted.direction, /前掌未进入本稿可执行资源/);
  assert.match(adjusted.grouping, /不伪造前掌设计/);
});

test('front mass is optical grouping and never a physical-volume or material-safety claim', () => {
  const adjusted = applySpatialBodyPlan(body({ primarySurfaces: ['forefoot'] }), 'add-forefoot-volume');
  assert.match(adjusted.scale, /保持原鞋实体厚度和轮廓/);
  assert.match(adjusted.density, /不是增加颜料厚度或制造实体鼓包/);
  assert.match(adjusted.withoutLacesCheck, /二维分组不等于新增实体体积/);
  assert.match(adjusted.withoutLacesCheck, /另走明确授权的实体合同/);
  assert.ok(adjusted.resourceRoles.every(item => item.instruction.includes('未知时保留并待核对')));
});

test('occupied forefoot family avoids duplicate mass and only conditionally uses an existing upper carrier', () => {
  const original = body({ primarySurfaces: ['forefoot'] });
  const ordinary = applySpatialBodyPlan(original, 'add-forefoot-volume');
  const occupied = applySpatialBodyPlan(original, 'add-forefoot-volume', [forefootStrap]);
  assert.notEqual(ordinary.executionKey, occupied.executionKey);
  assert.match(occupied.grouping, /避免前掌重复堆重/);
  assert.match(occupied.direction, /若原图证实宽带占位/);
  assert.match(occupied.direction, /已获准中腰实体面朝鞋喉/);
  assert.match(occupied.direction, /鞋舌、闭合系统或保护边界即停止/);
  assert.deepEqual(occupied.primaryRegions, ['forefoot']);
  assert.deepEqual(occupied.resourceRoles.map(item => item.resourceId), original.resourceRoles.map(item => item.resourceId));
  const frontOnly = applySpatialBodyPlan(body({ surfaces: ['forefoot'], primarySurfaces: ['forefoot'] }), 'add-forefoot-volume', [forefootStrap]);
  assert.match(frontOnly.direction, /没有获准中腰承接面/);
  assert.doesNotMatch(frontOnly.resourceRoles.map(item => item.resourceId).join(','), /midfoot|throat|tongue/);
});

test('visual-weight goal does not imply physical center of mass, stability or safety', () => {
  const adjusted = applySpatialBodyPlan(body({ primarySurfaces: ['heel'] }), 'shift-weight');
  assert.match(adjusted.direction, /独立后跟获准面/);
  assert.match(adjusted.withoutLacesCheck, /视觉重心不等于物理重心/);
  assert.match(adjusted.withoutLacesCheck, /不能从色块或光泽推断支撑、安全或舒适/);
  assert.deepEqual(adjusted.primaryRegions, ['heel']);
});

test('rhythm keeps rich detail without mandatory hardware, hole counts or layer quotas', () => {
  const adjusted = applySpatialBodyPlan(body(), 'rhythm-contrast');
  assert.match(adjusted.density, /不按固定件数、层数或色数配额删减/);
  assert.match(adjusted.direction, /不重排原孔位或闭合路径/);
  assert.ok(adjusted.resourceRoles.every(item => item.instruction.includes('不凭节奏要求增加孔、环或实体带')));
});

test('lace-led plans keep their existing priority and subordinate surface memberships', () => {
  const original = body({ primarySurfaces: [], lacePrimary: true });
  const adjusted = applySpatialBodyPlan(original, 'shift-weight');
  assert.deepEqual(adjusted.primaryRegions, []);
  assert.ok(adjusted.resourceRoles.every(item => item.role === 'response'));
  assert.ok(adjusted.withoutLacesCheck.startsWith(original.withoutLacesCheck));
  assert.match(adjusted.direction, /既有鞋身从属面/);
});

test('empty, non-body and malformed resources never become new painting carriers', () => {
  const empty = body({ surfaces: [], primarySurfaces: [] });
  assert.strictEqual(applySpatialBodyPlan(empty, 'add-forefoot-volume'), empty);
  const original = body({ surfaces: ['midfoot'], primarySurfaces: ['midfoot'] });
  original.resourceRoles.push({ resourceId: 'closure', role: 'response', instruction: 'Keep original closure' });
  original.resourceRoles.push({ resourceId: 'region:heel', role: 'response', instruction: 'Not a selected body carrier' });
  const adjusted = applySpatialBodyPlan(original, 'connect-motion');
  assert.deepEqual(adjusted.resourceRoles.slice(1), original.resourceRoles.slice(1));
  assert.deepEqual(adjusted.primaryRegions, ['midfoot']);
  assert.deepEqual(adjusted.supportRegions, []);
  assert.strictEqual(applySpatialBodyPlan(original, 'future-goal'), original);
});

test('compact body prompt preserves all spatial fields and resource IDs without tail truncation', () => {
  for (const primarySurfaces of [bodySurfaces, ['midfoot'], ['forefoot'], [], ['heel']]) {
    for (const goal of goals) {
      const adjusted = applySpatialBodyPlan(body({ primarySurfaces }), goal, [forefootStrap]);
      const prompt = spatialBodyPrompt(adjusted);
      assert.ok(prompt.length <= 1000, `${goal} prompt has ${prompt.length} characters`);
      for (const key of ['grouping', 'scale', 'direction', 'density', 'withoutLacesCheck']) assert.ok(prompt.includes(adjusted[key]), key);
      for (const { resourceId } of adjusted.resourceRoles) assert.ok(prompt.includes(resourceId), resourceId);
      assert.equal(prompt.match(/原图材质、边界或承载关系未知时保留并待核对/g)?.length, 1);
      assert.match(prompt, /覆盖、原色职责、丰富度及区域色服从原合同/);
    }
  }
});

test('compact prompt retains unique custom duties while grouping exact repeated roles', () => {
  const original = body();
  original.resourceRoles[0].instruction += '；此处独有的非平均斜向色块不能删除';
  const adjusted = applySpatialBodyPlan(original, 'preserve-air');
  const prompt = spatialBodyPrompt(adjusted);
  assert.match(prompt, /此处独有的非平均斜向色块不能删除/);
  assert.ok(prompt.includes('region:forefoot+region:quarter+region:heel+region:sidewall'));
  assert.ok(!prompt.includes('region:toe+region:forefoot'));
});
