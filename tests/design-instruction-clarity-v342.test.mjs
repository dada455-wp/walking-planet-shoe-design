import test from 'node:test';
import assert from 'node:assert/strict';
import { workflow } from './helpers/design-workflow-fixture.mjs';
import { readFileSync } from 'node:fs';
import { constructionCraftBrief } from '../lib/construction-craft.ts';

const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
const route = readFileSync(new URL('../app/api/design/route.ts', import.meta.url), 'utf8');
const views = readFileSync(new URL('../lib/design-views.ts', import.meta.url), 'utf8');

test('master generation sends exactly one source-and-build boundary through both transports', async () => {
  const result = await workflow({ count: 2, surfaces: ['forefoot', 'midfoot'], materials: ['leather'], logo: 'original', lace: 'original' });
  assert.equal(result.calls.length, 2);
  for (const [index, call] of result.calls.entries()) {
    assert.equal(result.drafts[index].status, 'ready');
    assert.equal(call.prompt, call.outboundPrompt);
    assert.equal(call.prepareStatus, 200);
    assert.equal(call.relayStatus, 200);
    assert.equal((call.prompt.match(/SOURCE AND BUILD LOCKS:/g) || []).length, 1);
    assert.equal((call.prompt.match(/MASTER DESIGN EXECUTION:/g) || []).length, 1);
    assert.equal((call.prompt.match(/\nAREAS:/g) || []).length, 1);
    assert.deepEqual(JSON.parse(call.fields.imageRoles), ['ORIGINAL_LEFT_OUTER']);
    assert.deepEqual(JSON.parse(call.fields.designSurfaceSelection), ['forefoot', 'midfoot']);
    assert.equal(call.files.length, 1);
    assert.equal(call.files[0], result.drafts[index].originals.find(photo => photo.viewId === 'left_outer').file);
    for (const retired of ['IMMUTABLE UPPER-OPENING MASK — FINAL PRIORITY', 'OPEN-MESH LIMIT', 'FINAL TOE / MESH / GROUND MAP — LAST INSTRUCTION WINS']) assert.ok(!call.prompt.includes(retired));
    assert.match(call.prompt, /Keep panel boundaries, existing perforations, layers, and texture intact/);
    assert.match(call.prompt, /Change only explicitly authorized, clearly identified surfaces/);
    assert.match(call.prompt, /Preserve all existing marks exactly/);
    assert.match(call.prompt, /Do not change the tongue or its marks, collar wrap\/opening, lining, heel pull loop/);
  }
});

test('task card has one required structure plan and a separate optional line without a rewrite pass', () => {
  assert.match(page, /`设计范围：\$\{compositionBrief\}`/);
  assert.match(page, /`符号：\$\{symbolBrief\}`/);
  assert.match(page, /`工艺：\$\{surfaceCraftPrompt\(surfaceCraft\)\}\$\{supportingStyleBrief\}\$\{optionalRelationBrief\}`/);
  assert.doesNotMatch(page, /requiredTasks|sidewallLogoBrief/);
  assert.doesNotMatch(page, /styleDirective = styleDirective\.replace/);
  assert.doesNotMatch(page, /鞋头最前端接近地面的高磨损包边减少处理/);
});

test('construction choice remains concise and excludes production-plan prose', () => {
  const brief = constructionCraftBrief(['leather', 'synthetic', 'mesh', 'knit', 'suede', 'film', 'rubber', 'foam', 'composite']);
  assert.ok(brief.length < 900, `construction brief is ${brief.length} characters`);
  assert.doesNotMatch(brief, /本工作室转译=|保护=/);
  assert.match(brief, /上传原图是鞋型、裁片、接缝、部件关系、材质身份和底色的唯一依据/);
  assert.match(brief, /所选材质.*只决定.*可采用什么工艺/);
  assert.doesNotMatch(brief, /选一个主路线|技术跑鞋网面＋实体骨架|厚泡棉侧墙跑鞋/);
});

test('active prompts contain one source of truth for design and five-view work', () => {
  assert.doesNotMatch(route, /derivedViewProductionBoundary|targetViewContract/);
  assert.doesNotMatch(views, /REGISTERED DERIVED-VIEW TRANSFER|TARGET ORIGINAL: ORIGINAL_PAIR/);
  assert.match(views, /There is no DESIGN_MASTER input in this request/);
});
