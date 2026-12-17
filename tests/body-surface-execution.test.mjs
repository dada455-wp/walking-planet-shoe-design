import test from 'node:test';
import assert from 'node:assert/strict';
import { parseDesignIntentContract as parse } from '../lib/design-intent-contract.ts';
import { effectiveBodyCoverage, resolveBodySurfaceExecution as resolve } from '../lib/body-surface-execution.ts';

const all = ['toe', 'forefoot', 'midfoot', 'quarter', 'heel', 'sidewall', 'logo', 'laces'];
const opportunity = (overrides = {}) => ({
  key: 'body-test', mainLabel: '外侧中腰', mainSurfaceId: 'midfoot', supportLabel: '',
  continuationLabels: [], continuationSurfaceIds: [], echoSurfaceIds: [], echoLabels: [],
  intentionalSpaceLabels: [], completionLabel: '', sidewallScale: 'large', sidewallDuty: 'inspect',
  coverageMode: 'focused', coverageLabel: '', protectedLabels: [], originalColorRole: '', instruction: '',
  ...overrides,
});
const run = (intent = '', overrides = {}) => resolve({
  authorizedSurfaces: all, selectedMaterials: ['leather', 'foam'], intentContract: parse(intent),
  opportunity: opportunity(), ...overrides,
});

test('open complete primary does not equate authorization with every surface painted', () => {
  const result = run();
  assert.deepEqual(result.primaryResourceIds, ['region:midfoot']);
  assert.deepEqual(result.supportResourceIds, []);
  assert.equal(result.scale, 'complete-primary');
  assert.ok(result.untouchedResourceIds.includes('region:heel'));
  assert.match(result.instruction, /完整主形、大色面、真实体量或长轮廓与负形/);
  assert.match(result.rationale, /不为凑第二装饰区/);
});

test('broad text binds a real related upper field even when opportunity has no continuations', () => {
  const result = run('大色面，保持克制');
  assert.equal(result.coverage, 'broad');
  assert.deepEqual(result.primaryResourceIds, ['region:midfoot', 'region:forefoot', 'region:quarter']);
  assert.deepEqual(result.continuationResourceIds, ['region:forefoot', 'region:quarter']);
  assert.equal(result.scale, 'linked-field');
  assert.ok(result.untouchedResourceIds.includes('region:sidewall'));
  assert.ok(result.untouchedResourceIds.includes('region:toe'));
});

test('linked and panoramic opportunity continuations execute instead of remaining labels', () => {
  for (const coverageMode of ['sectional', 'linked', 'panoramic']) {
    const result = run('', { opportunity: opportunity({ coverageMode, continuationSurfaceIds: ['forefoot', 'quarter', 'heel'] }) });
    assert.deepEqual(result.primaryResourceIds, ['region:midfoot', 'region:forefoot', 'region:quarter']);
    assert.ok(result.untouchedResourceIds.includes('region:heel'));
  }
});

test('local text overrides a panoramic opportunity and all its continuation candidates', () => {
  const result = run('局部设计，丰富细节', { opportunity: opportunity({ coverageMode: 'panoramic', continuationSurfaceIds: all, echoSurfaceIds: ['heel'], sidewallDuty: 'active' }) });
  assert.equal(result.scale, 'local');
  assert.deepEqual(result.primaryResourceIds, ['region:midfoot']);
  assert.deepEqual(result.continuationResourceIds, []);
  assert.deepEqual(result.supportResourceIds, []);
});

test('all eligible binds all compatible authorized body carriers but no brand or closure canvas', () => {
  const result = run('所有已授权区域都改色');
  assert.equal(result.coverage, 'all-eligible');
  assert.deepEqual(new Set(result.primaryResourceIds), new Set(all.slice(0, 6).map(id => `region:${id}`)));
  assert.deepEqual(result.supportResourceIds, []);
  assert.ok(!result.instruction.includes('region:logo'));
  assert.ok(!result.instruction.includes('region:laces'));
});

test('scoped upper broad and all remain upper-only even with an unrelated main opportunity', () => {
  for (const intent of ['鞋面大面积设计', '整个鞋面全部改色']) {
    const result = run(intent, { opportunity: opportunity({ mainSurfaceId: 'toe', continuationSurfaceIds: all, sidewallDuty: 'active' }) });
    assert.deepEqual(new Set(result.primaryResourceIds), new Set(['region:forefoot', 'region:midfoot', 'region:quarter']));
    assert.ok(result.untouchedResourceIds.includes('region:toe'));
    assert.ok(result.untouchedResourceIds.includes('region:heel'));
    assert.ok(result.untouchedResourceIds.includes('region:sidewall'));
  }
});

test('scoped toe broad may use its full one carrier without inventing a second zone', () => {
  const result = run('鞋头大面积改色');
  assert.deepEqual(result.primaryResourceIds, ['region:toe']);
  assert.deepEqual(result.supportResourceIds, []);
  assert.equal(result.scale, 'complete-primary');
});

test('explicit only-toe restriction cannot borrow other eligible surfaces', () => {
  const result = run('只改鞋头', { opportunity: opportunity({ coverageMode: 'panoramic', continuationSurfaceIds: all }) });
  assert.deepEqual(result.primaryResourceIds, ['region:toe']);
  assert.deepEqual(result.eligibleResourceIds, ['region:toe']);
  assert.equal(result.scale, 'local');
});

test('several explicitly requested local nodes remain local without losing a named request', () => {
  const result = run('鞋头局部设计，后跟局部设计');
  assert.equal(result.scale, 'local');
  assert.deepEqual(new Set([...result.primaryResourceIds, ...result.supportResourceIds]), new Set(['region:toe', 'region:heel']));
  assert.ok(result.untouchedResourceIds.includes('region:midfoot'));
});

test('unselected region requests never invent authorization', () => {
  const result = run('鞋头大面积改色', { authorizedSurfaces: ['midfoot', 'logo', 'laces'] });
  assert.deepEqual(result.primaryResourceIds, []);
  assert.match(result.rationale, /没有满足/);
});

test('foam authorizes sidewall only and leather alone cannot open sidewall', () => {
  assert.deepEqual(run('全部改色', { selectedMaterials: ['foam'] }).primaryResourceIds, ['region:sidewall']);
  const leather = run('全部改色', { selectedMaterials: ['leather'] });
  assert.ok(!leather.primaryResourceIds.includes('region:sidewall'));
  assert.ok(leather.untouchedResourceIds.includes('region:sidewall'));
});

test('mesh knit and suede alone never become broad primary carriers', () => {
  for (const material of ['mesh', 'knit', 'suede']) {
    for (const intent of ['大面积设计', '全部改色', '鞋面大面积设计']) {
      assert.deepEqual(run(intent, { selectedMaterials: [material] }).primaryResourceIds, [], `${material}: ${intent}`);
    }
    const local = run('局部设计', { selectedMaterials: [material] });
    assert.equal(local.scale, 'local');
    assert.equal(local.limitedMaterial, true);
    assert.deepEqual(local.primaryResourceIds, ['region:midfoot']);
  }
});

test('mixed material authorization remains conditional instead of asserting region material', () => {
  const result = run('鞋面大面积设计', { selectedMaterials: ['leather', 'mesh'] });
  assert.equal(result.primaryResourceIds.length, 3);
  assert.match(result.instruction, /材料勾选不是材质证明/);
  assert.match(result.instruction, /开放网面／针织／绒面只局部低覆盖，未知层原样/);
});

test('active authorized sidewall can be subordinate but inspect and material-only cannot force it', () => {
  const base = { coverageMode: 'linked', continuationSurfaceIds: ['forefoot', 'sidewall'] };
  assert.deepEqual(run('', { opportunity: opportunity({ ...base, sidewallDuty: 'active' }) }).supportResourceIds, ['region:sidewall']);
  assert.deepEqual(run('', { opportunity: opportunity({ ...base, sidewallDuty: 'inspect' }) }).supportResourceIds, []);
  assert.deepEqual(run('', { opportunity: opportunity({ ...base, sidewallDuty: 'active' }), selectedMaterials: ['leather'] }).supportResourceIds, []);
});

test('explicit echo is subordinate, disjoint, authorized and never a duplicate main', () => {
  const result = run('', { opportunity: opportunity({ echoSurfaceIds: ['heel', 'midfoot', 'heel', 'logo', 'laces'] }) });
  assert.deepEqual(result.echoResourceIds, ['region:heel']);
  assert.deepEqual(result.supportResourceIds, ['region:heel']);
  assert.deepEqual(result.primaryResourceIds, ['region:midfoot']);
});

test('surface exclusions are honored for all-eligible execution', () => {
  const result = run('全部改色，鞋头不改');
  assert.ok(!result.primaryResourceIds.includes('region:toe'));
  assert.ok(result.untouchedResourceIds.includes('region:toe'));
});

test('inner and right scoped coverage cannot be applied to the left outer master', () => {
  for (const intent of ['内侧全部改色', '右脚大面积设计']) {
    const result = run(intent);
    assert.equal(result.coverage, 'open');
    assert.deepEqual(result.primaryResourceIds, ['region:midfoot']);
  }
});

test('a scoped local request is not filled by a global broad carrier', () => {
  const result = run('大面积设计，前掌局部点睛');
  assert.ok(!result.primaryResourceIds.includes('region:forefoot'));
  assert.ok(result.supportResourceIds.includes('region:forefoot'));
});

test('global all-eligible picks a full carrier before a narrower local exception', () => {
  const result = run('全部改色，前掌局部点睛', { opportunity: opportunity({ mainSurfaceId: 'forefoot' }) });
  assert.equal(result.coverage, 'all-eligible');
  assert.ok(!result.primaryResourceIds.includes('region:forefoot'));
  assert.deepEqual(result.supportResourceIds, ['region:forefoot']);
  assert.equal(result.primaryResourceIds.length, 5);
});

test('planning breadth sees body scopes without promoting inner right brand or closure requests', () => {
  assert.equal(effectiveBodyCoverage(parse('鞋面大面积设计')), 'broad');
  assert.equal(effectiveBodyCoverage(parse('整个鞋面全部改色')), 'all-eligible');
  assert.equal(effectiveBodyCoverage(parse('鞋头局部设计')), 'local');
  for (const intent of ['内侧大面积设计', '右脚全部改色', '鞋带大面积设计', 'Logo全部改色']) {
    assert.equal(effectiveBodyCoverage(parse(intent)), 'open', intent);
  }
});

test('execution instruction remains compact instead of duplicating the body plan', () => {
  const instruction = run('全部改色').instruction;
  assert.ok(instruction.length <= 260, `${instruction.length} characters`);
});

test('no materials and no body authorization produce no fictional canvas', () => {
  assert.deepEqual(run('大面积设计', { selectedMaterials: [] }).primaryResourceIds, []);
  assert.deepEqual(run('', { authorizedSurfaces: ['logo', 'laces'] }).primaryResourceIds, []);
  assert.deepEqual(run('', { authorizedSurfaces: [] }).primaryResourceIds, []);
});

test('compiler is deterministic, de-duplicates bindings and does not mutate inputs', () => {
  const input = { authorizedSurfaces: ['midfoot', 'forefoot', 'midfoot'], selectedMaterials: ['leather'], intentContract: parse('大面积设计'), opportunity: opportunity({ continuationSurfaceIds: ['forefoot', 'forefoot'] }) };
  const snapshot = structuredClone(input);
  const first = resolve(input);
  assert.deepEqual(resolve(input), first);
  assert.deepEqual(input, snapshot);
  assert.deepEqual(first.primaryResourceIds, ['region:midfoot', 'region:forefoot']);
});
