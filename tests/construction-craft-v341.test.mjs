import test from 'node:test';
import assert from 'node:assert/strict';
import { workflow } from './helpers/design-workflow-fixture.mjs';
import { readFileSync } from 'node:fs';
import { constructionCraftBrief, constructionCraftRoutes } from '../lib/construction-craft.ts';

test('A and B references become eight construction-aware craft routes', () => {
  assert.equal(constructionCraftRoutes.length, 8);
  for (const route of constructionCraftRoutes) {
    assert.ok(route.primaryCanvas.length > 10, route.name);
    assert.ok(route.studioCraft.length > 10, route.name);
    assert.ok(route.preserve.length > 6, route.name);
  }
});

test('selected materials never infer a shoe construction route', () => {
  const brief = constructionCraftBrief(['mesh', 'film', 'foam'], { colors: [], brightness: 0, saturation: 0, contrast: 0, silhouette: { aspectRatio: 2.7, upperCoverage: .55, edgeDensity: .2, candidate: 'technical_layered' } });
  assert.match(brief, /上传原图是鞋型、裁片、接缝、部件关系、材质身份和底色的唯一依据/);
  assert.match(brief, /不是结构或材质识别结论/);
  assert.match(brief, /所选材质=mesh、film、foam/);
  assert.match(brief, /不用于推断鞋型、扩大设计面、替换材质或改变未选区域底色/);
  assert.doesNotMatch(brief, /技术跑鞋网面＋实体骨架|厚泡棉侧墙跑鞋|模压洞洞鞋/);
  assert.match(brief, /不得移植参考鞋的裁片、独立结构绑带或附件/);
});

test('workflow carries conditional material permissions and a separate sample-only craft comparison', async () => {
  const materials = ['mesh', 'film', 'foam'];
  const result = await workflow({ count: 1, materials, surfaces: ['forefoot', 'midfoot', 'sidewall'] });
  assert.equal(result.calls.length, 1);
  const draft = result.drafts[0], call = result.calls[0], hypothesis = draft.designHypothesis;
  assert.equal(draft.status, 'ready');
  assert.deepEqual(hypothesis.resources.filter(resource => resource.kind === 'material-permission').map(resource => resource.id), materials.map(id => `material:${id}`));
  assert.ok(hypothesis.resources.filter(resource => resource.kind === 'material-permission').every(resource => resource.evidence === 'permission-only'));
  assert.ok(hypothesis.resources.filter(resource => resource.kind === 'region').every(resource => resource.evidence === 'needs-image-confirmation'));
  assert.equal(draft.productionPlan.status, '待制作评估 / 试样');
  assert.ok(draft.productionPlan.craftComparisons.some(item => item.referenceEffect.includes('网面')));
  assert.ok(draft.productionPlan.craftComparisons.some(item => item.referenceEffect.includes('中底侧墙')));
  for (const comparison of draft.productionPlan.craftComparisons) {
    assert.ok(comparison.referenceEffect && comparison.studioMethod && comparison.boundary);
    assert.ok(!call.fields.styleDirective.includes(comparison.studioMethod), 'production prose must stay outside the creative task card');
  }
  assert.equal(call.prompt, call.outboundPrompt);
  assert.match(call.prompt, /选材只决定工艺，不证明原图材质/);
  assert.match(call.prompt, /If suitability is unknown, keep that surface original/);
  const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
  const direction = readFileSync(new URL('../lib/design-direction.ts', import.meta.url), 'utf8');
  const migration = readFileSync(new URL('../drizzle/0044_v341_ab_construction_craft_cards.sql', import.meta.url), 'utf8');
  assert.match(page, /参考效果与本工作室工艺对照/);
  assert.match(direction, /参考图中的整片网面改色不直接执行/);
  assert.equal((migration.match(/craft-v341-/g) || []).length, 8);
});
