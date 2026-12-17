import test from 'node:test';
import assert from 'node:assert/strict';
import { logoSurfacePrompt } from '../lib/protected-surface-policy.ts';
import { designCompositionIdentities, compositionMakingTranslation } from '../lib/design-randomization.ts';
import { workflow, createRouteFixture, makeOriginals, modules } from './helpers/design-workflow-fixture.mjs';
import { executeViewRequest } from './helpers/view-request-fixture.mjs';

// Regression evidence: the Rhyton original has a GUCCI wordmark AND a GG
// emblem with a band. All three supplied outputs kept GG but lost GUCCI.
// Synthetic request tests below do NOT detect those marks or certify pixels.
function completeInventory(prompt) {
  assert.equal(prompt.split('ORIGINAL_MARKS_V1').length - 1, 1);
  const body = prompt.startsWith('TARGET_SHOE_IDENTITY_V1')
    ? prompt.slice(prompt.indexOf('\nORIGINAL IDENTITY\n') + 1) : prompt;
  assert.match(body, /^(?:ORIGINAL IDENTITY\n)?LOGO: /);
  if (prompt.includes('MASTER DESIGN TASK')) assert.ok(prompt.indexOf('ORIGINAL_MARKS_V1') < prompt.indexOf('MASTER DESIGN TASK'));
  for (const text of ['整排品牌字标、独立图标、组合徽记与品牌条纹', '平面印字／褪色印花',
    '保留一个图标不能代替保留另一排字', '遇笔画中断', '可借空隙局部显露',
    '不封死整个裁片', '不能把实心字改为空心轮廓']) assert.ok(prompt.includes(text), text);
}

test('Logo selection changes appearance permission, never the set of original marks', () => {
  for (const action of ['recolor', 'echo', 'promote']) {
    const selected = logoSurfacePrompt(true, action, ['外侧中腰']);
    completeInventory(selected);
    assert.match(selected, /非金属原标可改色、渐变或表面处理；少量细节可强化笔画/);
    assert.match(selected, /不能把主图铺进笔画或改变负形边界/);
  }
  const unselected = logoSurfacePrompt(false, 'original');
  completeInventory(unselected);
  assert.match(unselected, /including original colors/);
  assert.doesNotMatch(unselected, /勾选可/);
});

for (const intent of ['像素水豚，依附LOGO周围，突出原标', '手绘动物图形，配合同题周边绘制', '蓝色大面积笔触色面'])
test(`actual master preserves every mark before artwork, in both transports: ${intent}`, async () => {
  for (const selected of [true, false]) {
    const surfaces = ['toe','forefoot','midfoot','quarter','heel','sidewall', ...(selected ? ['logo'] : [])];
    const r = await workflow({ seed: 466, count: 2, intent, materials:['leather','synthetic','foam'], surfaces, uiDefaults:true });
    assert.equal(r.calls.length, 2, r.messages.join(';'));
    for (const [i, call] of r.calls.entries()) {
      assert.equal(call.prepareStatus, 200); assert.equal(call.relayStatus, 200);
      assert.equal(call.prompt, call.outboundPrompt);
      completeInventory(call.prompt);
      assert.match(call.prompt, /不能按整块皮革面积规划后再盖字/);
      assert.match(call.prompt, /配色比例只计获准可绘面/);
      if (intent.includes('图形') || intent.includes('像素')) {
        assert.match(call.prompt, /先扣除全部原标占位/);
        assert.match(call.prompt, /可依附原Logo周围并借其遮挡局部显露/);
        assert.ok(r.drafts[i].designHypothesis.graphicPlacement);
      }
      const plan = JSON.parse(call.fields.originalComponentPlan);
      assert.ok(plan.bindings.filter(b => b.target === 'panel-surface').every(b => !b.resourceIds.includes('logo-action')));
      if (!selected) assert.match(call.prompt, /including original colors/);
      assert.ok(call.fields.styleDirective.length <= 5900);
    }
  }
});

test('all derived angles preserve the target-original inventory, including unselected revised masters', async () => {
  for (const target of ['left_outer','left_inner','pair_45','pair_top','pair_heels']) {
    for (const selected of [false, true]) {
      const r = await executeViewRequest({target, fields:{
        designAuthority:'current-master-image', revisionScopeStatus:'recorded-edits',
        designSurfaceSelection:JSON.stringify(['midfoot','heel', ...(selected ? ['logo'] : [])]),
        logoTreatment:selected ? 'recolor' : 'original',
      }});
      completeInventory(r.prompt);
      assert.match(r.prompt, /母版删标／换图案不算设计变化/);
      assert.doesNotMatch(r.prompt, /ORIGINAL_COMPONENTS_V1/);
      if (!selected) assert.match(r.prompt, /including original colors/);
    }
  }
});

test('old view requests without surface metadata still get one original-mark authority', async () => {
  const plan = modules.planDesignImages('view', makeOriginals(), new File(['master'],'master.png',{type:'image/png'}), undefined, 'left_inner');
  for (const transport of ['prepare-direct','relay']) {
    const route = createRouteFixture(), form = new FormData();
    for (const [key, value] of Object.entries({...plan.fields, mode:'view',targetView:'left_inner', transport,
      imageCount:String(plan.files.length), relayBaseUrl:'https://fixture.invalid/v1',relayApiKey:'fixture'})) form.append(key,String(value));
    plan.files.forEach(file => form.append('images',file));
    const res = await route.POST(new Request('https://site.invalid/api/design',{method:'POST',body:form}));
    assert.equal(res.status,200,await res.clone().text());
    if (transport === 'prepare-direct') completeInventory((await res.json()).prompt);
    else { await res.text(); completeInventory(route.outbound[0].body.get('prompt')); }
  }
});

test('unknown historical revision scope does not undo approved Logo colors', async () => {
  const r = await executeViewRequest({target:'pair_heels', fields:{
    designAuthority:'current-master-image', revisionScopeStatus:'legacy-review-required',
    knownRevisionSurfaceSelection:'["heel"]', designSurfaceSelection:'["midfoot"]',
  }});
  completeInventory(r.prompt);
  assert.match(r.prompt, /Transfer only the approved visible color, gradient or surface finish/);
  assert.doesNotMatch(r.prompt, /including original colors/);
  assert.match(r.prompt, /母版删标／换图案不算设计变化/);
});

test('local correction keeps the same identity boundary without redesigning unnamed parts', async () => {
  const r = await executeViewRequest({mode:'modify',target:'left_outer',fields:{instruction:'只恢复原来的整排品牌字标，保留周围水豚图案'}});
  completeInventory(r.prompt);
  assert.match(r.prompt, /otherwise retain CURRENT_TARGET/);
  assert.match(r.prompt, /Every unmentioned color/);
});

test('fallback catalogs no longer offer Logo interiors as a pattern canvas', () => {
  const carrier = designCompositionIdentities.find(c => c.key === 'carrier-pattern-inlay');
  assert.match(carrier.instruction, /非品牌实体裁片/);
  assert.match(compositionMakingTranslation(carrier), /非品牌裁片余面/);
  const micro = designCompositionIdentities.find(c => c.key === 'micro-macro-hierarchy');
  assert.doesNotMatch(micro.fallback, /集中到Logo内/);
  const identity = designCompositionIdentities.find(c => c.key === 'logo-led-identity');
  assert.match(identity.instruction, /在周围延伸相似形态/);
  assert.doesNotMatch(compositionMakingTranslation(identity), /同构放大/);
});
