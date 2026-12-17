import test from 'node:test';
import assert from 'node:assert/strict';
import { workflow, modules, createRouteFixture, makeOriginals } from './helpers/design-workflow-fixture.mjs';
import { readFileSync } from 'node:fs';
import { buildBatchSupportingStylePlan, designStyleThemes } from '../lib/design-style-themes.ts';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const page = read('app/page.tsx');
const route = read('app/api/design/route.ts');
const opportunity = read('lib/shoe-design-opportunity.ts');

test('master generation has one creative checklist and one physical boundary', () => {
  const active = page.slice(page.indexOf('styleDirective = assignedHypothesis'), page.indexOf('const liveRuleText'));
  assert.equal((active.match(/`设计范围：\$\{compositionBrief\}`/g) || []).length, 1);
  assert.equal((route.match(/const masterSurfaceMap/g) || []).length, 1);
  assert.doesNotMatch(active, /^\s*constructionBrief,\s*$/m);
  assert.doesNotMatch(active, /requiredTasks|sidewallLogoBrief/);
  assert.match(route, /Execute the task card as one readable composition/);
  assert.match(route, /named main surface lead/);
});

test('local broad and all-eligible coverage remain independent of richness in real requests', async () => {
  const surfaceIds = ['forefoot', 'midfoot', 'quarter', 'sidewall'];
  for (const [coverage, words] of [['local', '局部设计'], ['broad', '大面积设计'], ['all-eligible', '全部可施工区域改色']]) {
    for (const [richness, detail] of [['quiet', '简洁'], ['rich', '丰富多层次']]) {
      const intent = `${words}，${detail}`;
      const result = await workflow({ count: 1, surfaces: surfaceIds, intent });
      assert.equal(result.calls.length, 1, intent);
      const draft = result.drafts[0], hypothesis = draft.designHypothesis, call = result.calls[0];
      assert.equal(draft.status, 'ready');
      assert.equal(hypothesis.intentContract.coverage, coverage);
      assert.equal(hypothesis.intentContract.richness, richness);
      assert.equal(hypothesis.intentContract.raw, intent);
      assert.deepEqual(hypothesis.scope.surfaces, surfaceIds);
      assert.deepEqual(JSON.parse(call.fields.designSurfaceSelection), surfaceIds);
      assert.equal(hypothesis.consistency.valid, true);
      assert.equal(call.prompt, call.outboundPrompt);
      assert.ok(call.prompt.includes(intent));
      assert.match(call.prompt, /覆盖范围、原色职责、丰富度、区域颜色分别执行，不互相推导/);
      assert.doesNotMatch(call.prompt, /不得把整个可见鞋面、全部皮革或所有可设计实体统一换成|至少保留一块明显的原鞋主色/);
      if (coverage === 'all-eligible') assert.equal(hypothesis.intentContract.originalColorRole, 'replace-selected');
      for (const resource of hypothesis.resources.filter(item => item.kind === 'region')) assert.ok(surfaceIds.includes(resource.surface));
    }
  }
  assert.doesNotMatch(opportunity, /每个肉眼明显的大面积合格实体面必须归入/);
});

test('supporting styles stay bounded while every effective live rule reaches real requests without tail truncation', async () => {
  let value = 0;
  const plan = buildBatchSupportingStylePlan(designStyleThemes.slice(0, 12), length => value++ % length);
  assert.ok(plan.every(styles => styles.length <= 2));
  assert.ok(plan.some(styles => styles.length === 1));
  assert.ok(plan.some(styles => styles.length === 2));
  const snapshot=JSON.parse(read('tests/fixtures/live-asset-integration-v428.json'));
  const policy=modules.resolveDesignRulePolicy(snapshot.rules,'generate');
  assert.ok(policy.selected.length > 4);
  const state=await workflow({library:snapshot.rules,count:1,seed:71});
  assert.equal(state.calls.length,1,state.messages.join('\n'));
  assert.equal(state.calls[0].prompt,state.calls[0].outboundPrompt);
  for(const rule of policy.selected) assert.ok(state.calls[0].fields.dna.includes(rule.id),rule.id);
  assert.ok(state.calls[0].fields.dna.includes('规则依据：'+modules.SNEAKER_GENERATION_RULEBOOK_VERSION));
  assert.throws(()=>state.actual.runtimeDesignDna('x'.repeat(6001),[]),/超过请求容量/);
  const fixture=createRouteFixture();
  const images=modules.planDesignImages('master',makeOriginals()).files;
  const data=new FormData();
  for(const [key,val] of Object.entries({mode:'master',transport:'relay',dna:'x'.repeat(6001),imageCount:String(images.length),relayBaseUrl:'https://fixture.invalid/v1',relayApiKey:'fixture',relayModel:'fixture-model'})) data.append(key,val);
  for(const file of images)data.append('images',file);
  assert.equal((await fixture.POST(new Request('https://fixture.invalid/api/design',{method:'POST',body:data}))).status,400);
  assert.equal(fixture.outbound.length,0);
});
