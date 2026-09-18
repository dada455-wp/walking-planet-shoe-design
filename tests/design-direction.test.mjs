import test from 'node:test';
import assert from 'node:assert/strict';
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
  assert.match(outer, /皮革、合成革、TPU／塑件或非接地橡胶覆件可选择一块完整现有裁片做整片喷涂/);
  assert.match(outer, /网布、飞织和开放针织锁定上传原图底色及整体色彩分布/);
  assert.match(makeProductionPlan({...args, expression: 'Block'}).regions.find(r => r.region === '左右外侧鞋面区域').method, /网布、飞织和开放针织锁定上传原图底色及整体色彩分布/);
  for (const word of ['麂皮不要大范围喷改色','网布与麂皮','网布 / 飞织 / 开放针织区域','锁定上传原图的网面底色、明暗、饱和度和整体色彩分布','禁止整片改色、全局综合色、统一变暗变亮、大面积渐变','手感、透气、附着和耐折','中底外侧宽带／侧墙','网面外侧实体覆盖骨架','不能整组保持原色，也不能只做极少点缀','外侧中腰中央承载面','不因打孔、条纹间隔或材料缝隙默认留白','跨缝色块、笔触或图形在空隙处断开','条件式前掌整体绑带','高帮、厚底、鞋底大纹路','前掌连续凹槽','任一项缺失、遮挡或不确定就取消绑带','鞋头前包边减少设计','接缝','不预设覆盖率','返工','不是 AI 已验证']) assert.ok(text.includes(word), word);
  for (const word of ['外侧鞋面 Logo／文字','交叉品牌条纹','条纹之间及后方的中腰承载面','条纹周边皮革包边','中底侧墙压印／浮雕 Logo','可分别使用不同颜色','金属 Logo 保留原金属颜色','皮纹、表面纹路、车线','拼写、顺序、间距']) assert.ok(text.includes(word), word);
  for (const word of ['先按可见厚度、高度和有效面积确定优先级','宽厚侧墙','细薄、低矮侧墙','不强制作为重点','不得为了扩大画布把细鞋帮画厚']) assert.ok(text.includes(word), word);
  for (const word of ['整鞋可设计表面完整度','可设计实体、限制表达材质和保护区','高帮、低帮与鞋帮厚薄只决定主次','主视觉、辅助、连续衔接或有意支撑留白','不能因漏识别留下原色孤岛','成品不能呈现只完成一部分的状态']) assert.ok(text.includes(word), word);
});

test('mixed leather and mesh plan keeps whole-panel color on eligible overlays only', () => {
  const plan = makeProductionPlan({ expression: 'Spray Gradient', techniques: ['喷色'], materials: '天然皮革 + 工程网布 + TPU', rules: [] });
  const outer = plan.regions.find(r => r.region === '左右外侧鞋面区域').method;
  const mesh = plan.regions.find(r => r.region === '网布 / 飞织 / 开放针织区域');
  assert.match(outer, /皮革、合成革、TPU／塑件或非接地橡胶覆件/);
  assert.match(outer, /不能成为均匀整片色面/);
  assert.match(mesh.method, /锁定上传原图的网面底色、明暗、饱和度和整体色彩分布/);
  assert.match(mesh.method, /其余网面复制原图/);
  assert.match(mesh.check, /确认整体颜色未漂移/);
});

test('active generation uses eligible surfaces without old slot systems or technique-led choices', () => {
  const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
  const route = readFileSync(new URL('../app/api/design/route.ts', import.meta.url), 'utf8');
  const diversity = readFileSync(new URL('../lib/design-diversity.ts', import.meta.url), 'utf8');
  const migration = readFileSync(new URL('../drizzle/0009_v242_bold_whole_panel_design.sql', import.meta.url), 'utf8');
  assert.match(page, /const wholePanelMode = hasEligibleWholePanelSurface/);
  for (const phrase of ['单区焦点系统', '双区主辅系统', '前中后三段系统', '材质焦点系统', '单区渐变系统']) assert.ok(!page.includes(phrase), phrase);
  assert.match(page, /确定主场、辅助、Logo／鞋帮关系和留白/);
  assert.match(page, /材质只划定真实表面和物理空隙，不选择风格、配色、主题或构图/);
  for (const phrase of ['CLEAN TONAL', 'SIGNAL COLOR BREAK', 'PASTEL PANEL SPLIT', 'TONAL LUXURY', 'METALLIC SURFACE']) assert.ok(diversity.includes(phrase), phrase);
  for (const phrase of ['Leather, suede, closed textile, TPU/plastic and non-ground-contact rubber surfaces may carry broad design fields', 'complete central midfoot backing visible between and behind those stripes', 'Preserve the uploaded shoe\'s exact physical structure']) assert.ok(route.includes(phrase), phrase);
  assert.match(page, /\['woven', 'synthetic', 'leather', 'film', 'rubber', 'foam'\]/);
  assert.doesNotMatch(page, /\['woven', 'synthetic', 'leather', 'film', 'rubber', 'foam', 'composite'\]/);
  for (const phrase of ['MASTER PRODUCTION BOUNDARY', 'must not choose the design', 'Shoe height and side-band thickness change emphasis only, never editable eligibility', 'Use the assigned INTERVENTION METHOD as the source of visual difference']) assert.ok(route.includes(phrase), phrase);
  for (const phrase of ['整片改色', '整片喷涂', '整片渐变', '跨裁片连续色场', '不能新增、删除或抹平结构']) assert.ok(migration.includes(phrase), phrase);
});

test('selected suede has precise sample-only constraints in actual plan and DNA prompt', () => {
 const plan = makeProductionPlan({expression:'Gradient', techniques:['喷涂'], materials:'麂皮 / Suede', rules:[]});
 const text = productionPlanPrompt(plan);
 for (const phrase of ['麂皮禁止整体改色','小面积、低覆盖薄喷或局部笔绘','显色、附着、耐折与绒面恢复均待实物试样','不预设百分比、涂料、层数或温度']) assert.ok(text.includes(phrase), phrase);
 assert.ok(plan.regions.some(r => r.region === '麂皮 / 反绒区域'));
});
