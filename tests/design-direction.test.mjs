import test from 'node:test';
import assert from 'node:assert/strict';
import { workflow } from './helpers/design-workflow-fixture.mjs';
import { readFileSync } from 'node:fs';
import { chooseDirectionReference, directionWeight, directionPrompt, defaultDirection, mutateColorRatios, productionEligibility, makeProductionPlan, productionPlanPrompt } from '../lib/design-direction.ts';

const entry = { id: 'dna', status: 'active', category: 'theme', creativeRisk: 0.45, trendScore: 5, emotion: ['自信'], designDna: { colorTension: 4, colorRelation: '低饱和底色，冷暖对比' } };
test('draft, archived and rule entries never participate in inspiration selection', () => {
  const excluded = [{ ...entry, status: 'draft' }, { ...entry, status: 'archived' }, { ...entry, category: 'rule' }];
  assert.equal(chooseDirectionReference(excluded, defaultDirection), undefined);
  assert.equal(chooseDirectionReference([...excluded, entry], defaultDirection, () => 0), entry);
});
test('zero trend setting removes popularity bias; high trend changes weights', () => {
  const low = { ...entry, trendScore: 0 }, high = { ...entry, trendScore: 10 };
  assert.equal(directionWeight(low, { ...defaultDirection, trendWeight: 0 }), directionWeight(high, { ...defaultDirection, trendWeight: 0 }));
  assert.ok(directionWeight(high, { ...defaultDirection, trendWeight: 1 }) > directionWeight(low, { ...defaultDirection, trendWeight: 1 }));
});
test('risk, emotion and color direction influence actual reference preference', () => {
  const calm = { ...entry, creativeRisk: 0.2 }, bold = { ...entry, creativeRisk: 0.9 };
  assert.ok(directionWeight(calm, { ...defaultDirection, risk: 'Safe' }) > directionWeight(bold, { ...defaultDirection, risk: 'Safe' }));
  assert.ok(directionWeight(bold, { ...defaultDirection, risk: 'Experimental' }) > directionWeight(calm, { ...defaultDirection, risk: 'Experimental' }));
  assert.ok(directionWeight(entry, { ...defaultDirection, emotion: '自信', colorLanguage: '高对比' }) > directionWeight(entry, defaultDirection));
});
test('deterministic weighted selection preserves source records and accepts legacy entries', () => {
  const legacy = { ...entry, id: 'legacy', designDna: undefined };
  const before = JSON.stringify([entry, legacy]);
  assert.equal(chooseDirectionReference([entry, legacy], defaultDirection, () => 0)?.id, 'dna');
  assert.equal(chooseDirectionReference([entry, legacy], defaultDirection, () => 1)?.id, 'legacy');
  assert.equal(JSON.stringify([entry, legacy]), before);
});
test('no-graphic and logo choices become explicit generation instructions without claiming visual review', () => {
  const prompt = directionPrompt({ ...defaultDirection, graphic: '无图形', logo: '保留原色原形', risk: 'Experimental' });
  assert.match(prompt, /禁止图形、符号/);
  assert.match(prompt, /Logo保持原颜色、位置、大小、完整轮廓与比例/);
  assert.match(prompt, /所有制作及原鞋保护规则仍然有效/);
  assert.match(prompt, /至少包含一个清楚主视觉/);
  assert.match(prompt, /不强制跨部位呼应/);
  assert.match(prompt, /一块或多块适配的完整现有外侧裁片承载主风格/);
  assert.match(prompt, /不能把所有裁片平均平涂成互不相关的颜色/);
  assert.match(prompt, /不代表通过独立视觉审稿/);
});
test('logo prominence may expand across permitted outer areas with recognizable structural occlusion', () => {
  const enlarged = directionPrompt({ ...defaultDirection, logo: '放大主视觉' });
  assert.match(enlarged, /依原Logo形状等比放大/);
  for (const phrase of ['其他外侧允许区域','自然遮挡少量','明确可识别','禁止变形','替换','主动删减','跨入保护区']) assert.ok(enlarged.includes(phrase), phrase);
  const color = directionPrompt({ ...defaultDirection, logo: '色彩突出' });
  assert.match(color, /整面强调色、渐变、喷涂、对比描边或背景色差/);
  assert.match(color, /多字母可逐字母配不同颜色/);
  assert.match(color, /拼写、顺序、间距和方向/);
  assert.match(color, /金属 Logo 保持原色泽/);
});
test('gene mutation changes proportions within risk budget, preserves total and original entry', () => {
  const colors = [{ percent: 60 }, { percent: 30 }, { percent: 10 }];
  assert.deepEqual(mutateColorRatios(colors, 'Safe', () => 0.5), colors);
  const mutated = mutateColorRatios(colors, 'Bold', () => 0.5);
  assert.notDeepEqual(mutated, colors);
  assert.equal(mutated.reduce((sum, color) => sum + color.percent, 0), 100);
  assert.ok(mutated.every((c, i) => c.percent >= 1 && Math.abs(c.percent - colors[i].percent) <= 5));
  assert.deepEqual(colors, [{ percent: 60 }, { percent: 30 }, { percent: 10 }]);
});


test('production exclusion precedes trend and creative risk, without excluding bold paint', () => {
  for (const risk of ['Safe', 'Fresh', 'Bold', 'Experimental']) {
    for (const technique of ['刺绣', '热转印', '缝制新裁片', '电镀']) assert.equal(directionWeight({ ...entry, trendScore: 10, techniques: [technique] }, { ...defaultDirection, risk }), 0);
    assert.ok(directionWeight({ ...entry, techniques: ['遮罩撞色', '笔绘'] }, { ...defaultDirection, risk }) > 0);
  }
  assert.equal(productionEligibility({}).status, '待制作评估 / 试样');
  assert.equal(productionEligibility({techniques: ['禁止换材']}).eligible, true);
});

test('per-design making plan retains rules and materials, distinguishes spray and mask paths, never certifies samples', () => {
  const args = { expression: 'Gradient', techniques: ['喷色'], materials: '网布与麂皮', sourceProduction: '局部柔边', rules: ['麂皮不要大范围喷改色'] };
  const plan = makeProductionPlan(args), text = productionPlanPrompt(plan);
  assert.equal(plan.status, '待制作评估 / 试样');
  const outer = plan.regions.find(r => r.region === '左右外侧鞋面区域').method;
  assert.match(outer, /被构图选中且已确认适合的皮革、合成革、TPU／塑件或非接地橡胶覆件可做完整裁片喷涂/);
  assert.match(outer, /网布、飞织和开放针织默认保持原样/);
  assert.match(makeProductionPlan({...args, expression: 'Block'}).regions.find(r => r.region === '左右外侧鞋面区域').method, /网布、飞织和开放针织默认保持原样/);
  for (const word of ['麂皮不要大范围喷改色','网布与麂皮','全鞋共同事实基线','材质勾选只表示','不是自动识别或换材授权','网布 / 飞织 / 开放针织区域','默认完整保留原样','不能为了填补空白','未选中网面必须完全一致','手感、透气、附着和耐折','中底外侧宽带／侧墙','网面外侧实体覆盖骨架','未选中时整组复制原图','外侧中腰中央承载面','打孔闭合实体还是开放网面','未选中承载面保持原底色','系带只能执行设计师授权动作','原裁片','后跟拉环／提带','返工','不是 AI 已验证']) assert.ok(text.includes(word), word);
  const blockText = productionPlanPrompt(makeProductionPlan({...args, expression: 'Block', materials: '天然皮革'}));
  for (const word of ['咬合模块','透明叠色','套印错位','密度矩阵','有机网络','同色明暗浮层','材质光泽反差','定向擦染','渐变路径','不能成为默认四件套']) assert.ok(blockText.includes(word), word);
  assert.equal(plan.regions.some(r => r.region.includes('绑带')), false);
  for (const word of ['外侧鞋面原有 Logo／型号文字','品牌条纹','可选设计表面','完整改色、逐字／逐条配色','金属 Logo 保留原材质','文字内容、拼写、顺序、间距']) assert.ok(text.includes(word), word);
  for (const word of ['用原图确认它的上下边界、真实材质及是否进入构图','材质匹配且被选中','未选中、材质不明或边界不清时保持原底色','不得把其他部件并入侧墙','不得把细鞋帮画厚']) assert.ok(text.includes(word), word);
  for (const word of ['本稿整体设计版图','主场明确、辅助完整','除精准极简外','完整大裁片','多个关联裁片','完整骨架路径','缩略图与三米距离必须明显区别于原鞋','不能缩成小Logo、细描边、零散喷点或少量改色']) assert.ok(text.includes(word), word);
});

test('mixed leather and mesh plan keeps whole-panel color on eligible overlays only', () => {
  const plan = makeProductionPlan({ expression: 'Spray Gradient', techniques: ['喷色'], materials: '天然皮革 + 工程网布 + TPU', rules: [] });
  const outer = plan.regions.find(r => r.region === '左右外侧鞋面区域').method;
  const mesh = plan.regions.find(r => r.region === '网布 / 飞织 / 开放针织区域');
  assert.match(outer, /皮革、合成革、TPU／塑件或非接地橡胶覆件/);
  assert.match(outer, /原底色与网孔纹理必须占主导/);
  assert.match(mesh.method, /默认完整保留原样/);
  assert.match(mesh.method, /小范围低覆盖透明薄喷、稀疏手绘或断续笔触承接/);
  assert.match(mesh.method, /不能为了填补空白、统一颜色或呼应其他区域而自动改色/);
  assert.match(mesh.check, /未选中网面必须完全一致/);
});

test('active generation intersects material permission and selected surfaces without old slot systems', async () => {
  for (const materials of [['leather'], ['film'], ['rubber'], ['leather', 'foam'], ['leather', 'mesh'], ['leather', 'composite']]) {
    const result = await workflow({ count: 1, materials, surfaces: ['midfoot', 'sidewall'], intent: '大面积设计' });
    assert.equal(result.calls.length, 1, materials.join(','));
    const draft = result.drafts[0], hypothesis = draft.designHypothesis, call = result.calls[0];
    assert.equal(draft.status, 'ready');
    assert.deepEqual(draft.designSurfaceIds, ['midfoot', 'sidewall']);
    assert.deepEqual(JSON.parse(call.fields.designSurfaceSelection), draft.designSurfaceIds);
    assert.ok(hypothesis.resources.filter(resource => resource.kind === 'material-permission').every(resource => resource.evidence === 'permission-only'));
    for (const layer of hypothesis.layers) for (const resourceId of layer.resourceIds) {
      const resource = hypothesis.resources.find(item => item.id === resourceId);
      assert.ok(resource, resourceId);
      if (resource.kind === 'region') assert.ok(draft.designSurfaceIds.includes(resource.surface));
    }
    assert.equal(call.prompt, call.outboundPrompt);
    assert.match(call.prompt, /ORIGINAL_LEFT_OUTER is the only canvas/);
    assert.match(call.prompt, /Execute the task card as one readable composition/);
    assert.match(call.prompt, /that exact region is selected, its material is visually verified/);
    assert.match(call.prompt, /explicitly permits a compatible process for that material/);
    assert.match(call.prompt, /If suitability is unknown, keep that surface original/);
    assert.match(call.prompt, /Verified open mesh, knit and breathable textile retain their base color/);
    assert.match(call.prompt, /For the TOE upper, broad recoloring is allowed only/);
  }
  for (const materials of [['mesh'], ['composite']]) {
    const blocked = await workflow({ count: 1, materials, surfaces: ['midfoot', 'sidewall'], intent: '大面积设计' });
    assert.equal(blocked.calls.length, 0, 'a material label cannot manufacture an eligible solid canvas');
    assert.equal(blocked.drafts.length, 0);
    assert.ok(blocked.messages.some(message => /相容|实体面/.test(message)));
  }
  const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
  const diversity = readFileSync(new URL('../lib/design-diversity.ts', import.meta.url), 'utf8');
  const migration = readFileSync(new URL('../drizzle/0009_v242_bold_whole_panel_design.sql', import.meta.url), 'utf8');
  assert.doesNotMatch(page, /hasEligibleWholePanelSurface/);
  for (const phrase of ['单区焦点系统', '双区主辅系统', '前中后三段系统', '材质焦点系统', '单区渐变系统']) assert.ok(!page.includes(phrase), phrase);
  for (const phrase of ['CLEAN TONAL', 'SIGNAL COLOR BREAK', 'PASTEL PANEL SPLIT', 'TONAL LUXURY', 'METALLIC SURFACE']) assert.ok(diversity.includes(phrase), phrase);
  for (const phrase of ['整片改色', '整片喷涂', '整片渐变', '跨裁片连续色场', '不能新增、删除或抹平结构']) assert.ok(migration.includes(phrase), phrase);
});

test('selected suede has precise sample-only constraints in actual plan and DNA prompt', () => {
 const plan = makeProductionPlan({expression:'Gradient', techniques:['喷涂'], materials:'麂皮 / Suede', rules:[]});
 const text = productionPlanPrompt(plan);
 for (const phrase of ['麂皮禁止整体改色','小面积、低覆盖薄喷或局部笔绘','显色、附着、耐折与绒面恢复均待实物试样','不预设百分比、涂料、层数或温度']) assert.ok(text.includes(phrase), phrase);
 assert.ok(plan.regions.some(r => r.region === '麂皮 / 反绒区域'));
});
