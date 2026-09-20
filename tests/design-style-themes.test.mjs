import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildBatchStylePlan, buildBatchSupportingStylePlan, choosePaintApplicationPlan, decideOptionalStyleSymbol, designEmergenceAxes, designStyleThemes, gothicMotifLibrary, paintApplicationMethods, pickDesignEmergenceAxis, pickOptionalGothicMotif, styleExpressionDna, styleNamesAreCompatible, styleReferenceDna } from '../lib/design-style-themes.ts';

const cyclingRandom = () => {
  let value = 0;
  return length => value++ % length;
};

test('the requested style library is complete, actionable and assigned with controlled diversity', () => {
  const requested = ['甜酷','甜美','废土','军旅','工装','山系','做旧','森系','复古油滑风','波西米亚风','朋克','暗黑','赛博','哥特','极简主义','鸳鸯','日系','简约','撞色','涂鸦','二次元','国风','泼墨','机能','乳腺癌公益关怀','街头','美式','法式','高街','户外','硬核','幻彩','多巴胺','千禧','浪漫','繁花','亚文化','丧系','工业','重金属'];
  assert.deepEqual(designStyleThemes.map(item => item.name), requested);
  assert.ok(designStyleThemes.every(item => item.visualLanguage && item.paletteDirection && item.craftDirection && item.forbidden));
  const five = buildBatchStylePlan(5, cyclingRandom());
  const ten = buildBatchStylePlan(10, cyclingRandom());
  const thirty = buildBatchStylePlan(30, cyclingRandom());
  assert.equal(new Set(five.map(item => item.name)).size, 5);
  assert.ok(new Set(ten.map(item => item.name)).size >= 8);
  assert.equal(thirty.length, 30);
  assert.ok(new Set(thirty.map(item => item.name)).size >= 21);
  assert.ok(new Set(thirty.map(item => item.name)).size < 30);
  const excluded = new Set(designStyleThemes.slice(0, 15).map(item => item.name));
  const freshFifteen = buildBatchStylePlan(15, cyclingRandom(), excluded);
  assert.equal(freshFifteen.length, 15);
  assert.ok(freshFifteen.every(item => !excluded.has(item.name)));
  assert.match(styleReferenceDna('废土'), /不规则补丁式层级/);
  assert.match(styleReferenceDna('幻彩'), /紫蓝青变彩路径/);
  assert.equal(styleReferenceDna('未收录风格'), '');
  for (const style of ['涂鸦','亚文化','丧系','日系','美式','街头','工业','重金属']) {
    const dna = styleExpressionDna(style);
    assert.ok(dna?.meaning && dna.fixedForms && dna.symbolRule, style);
  }
  assert.match(styleExpressionDna('重金属').symbolRule, /禁止乐队 Logo/);
  assert.match(styleExpressionDna('丧系').symbolRule, /不出现自伤/);
});

test('automatic style planning is independent from the nine legacy parent families', () => {
  const styles = buildBatchStylePlan(10, cyclingRandom());
  assert.equal(styles.length, 10);
  assert.equal(new Set(styles.map(item => item.name)).size, 10);
  assert.ok(styles.some(item => ['波西米亚风','朋克','哥特','涂鸦','二次元','国风','泼墨','街头','浪漫','繁花','亚文化','重金属'].includes(item.name)));
});

test('each batch randomizes two to four pairwise-compatible styles with clear hierarchy', () => {
  const primaries = designStyleThemes.filter(style => ['甜美', '朋克', '山系', '街头', '国风', '甜酷', '日系', '机能'].includes(style.name));
  const plan = buildBatchSupportingStylePlan(primaries, cyclingRandom());
  assert.equal(plan.length, primaries.length);
  assert.deepEqual(new Set(plan.slice(0, 3).map(styles => styles.length)), new Set([1, 2, 3]));
  assert.ok(plan.every((styles, index) => styles.length >= 1 && styles.length <= 3 && styles.every(style => style.name !== primaries[index].name && styleNamesAreCompatible(style.name, primaries[index].name))));
  assert.ok(plan.every(styles => styles.every((style, index) => styles.slice(index + 1).every(other => styleNamesAreCompatible(style.name, other.name)))));
});

test('Gothic is a color-open form language with optional simple abstract symbols', () => {
  const gothic = designStyleThemes.find(style => style.name === '哥特');
  assert.match(gothic.visualLanguage, /不等于教堂建筑或固定图案/);
  assert.match(gothic.paletteDirection, /颜色不固定/);
  assert.match(gothic.forbidden, /禁止画教堂/);
  assert.ok(gothicMotifLibrary.length >= 6);
  for (const word of ['点阵', '颗粒', '短线', '断线', '缺口圆弧', '折角', '三角', '交叉', '连接节点', '色块', '边框'])
    assert.ok(gothicMotifLibrary.some(item => `${item.name}${item.forms}`.includes(word)), word);
  assert.doesNotMatch(gothicMotifLibrary.map(item => `${item.name}${item.forms}`).join('；'), /花苞|叶片|藤蔓|蛾翼|蝙蝠翼|羽毛|泪滴|缎带|链节|火焰|月牙|镜框|钥匙孔|宝石/);
  assert.equal(pickOptionalGothicMotif(['哥特'], () => 0), undefined);
  let calls = 0;
  assert.ok(pickOptionalGothicMotif(['哥特'], () => calls++ === 0 ? 1 : 0));
  assert.equal(pickOptionalGothicMotif(['浪漫'], () => 1), undefined);
});

test('paint execution uses spray, draw, coat and sprinkle with a primary and a supporting layer for expressive work', () => {
  assert.deepEqual(paintApplicationMethods.map(item => item.name), ['喷', '画', '涂', '撒']);
  let minimalCall = 0;
  const primaryOnly = choosePaintApplicationPlan(() => minimalCall++ === 0 ? 0 : 1, true);
  assert.match(primaryOnly, /主方法=喷/);
  assert.match(primaryOnly, /无辅助方法/);
  let call = 0;
  const paired = choosePaintApplicationPlan(length => call++ === 0 ? 1 % length : call === 2 ? 1 : 0);
  assert.match(paired, /主方法=画/);
  assert.match(paired, /辅助方法=/);
  assert.equal((paired.match(/主方法=/g) || []).length, 1);
  assert.equal((paired.match(/辅助方法=/g) || []).length, 1);
});

test('styles lead with coordinated color systems and symbols follow the intervention method', () => {
  const mountain = designStyleThemes.find(style => style.name === '山系');
  assert.match(mountain.paletteDirection, /确定一个主色系/);
  assert.match(mountain.paletteDirection, /二至三种/);
  assert.match(mountain.forbidden, /禁止画山峰、山脉、等高线、地貌/);
  assert.doesNotMatch(mountain.visualLanguage, /地形层级|户外路径/);
  assert.equal(decideOptionalStyleSymbol('none', () => 0).enabled, false);
  assert.equal(decideOptionalStyleSymbol('optional', () => 0).enabled, false);
  const enabled = decideOptionalStyleSymbol('required', () => 0);
  assert.equal(enabled.enabled, true);
  assert.match(enabled.instruction, /必须使用一组原创/);
});

test('generation sets the primary style and emotion before compatible supporting styles and color', () => {
  const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
  const migration = readFileSync(new URL('../drizzle/0015_v248_curated_style_reference_dna.sql', import.meta.url), 'utf8');
  assert.match(page, /const recentlyUsedStyles = new Set/);
  assert.match(page, /const stylePlan = buildBatchStylePlan\(count, randomIndex, recentlyUsedStyles\)/);
  assert.match(page, /const supportingStylePlan = buildBatchSupportingStylePlan\(stylePlan, randomIndex\)/);
  assert.match(page, /stylePlan\[index\]/);
  assert.match(page, /认证风格/);
  assert.match(page, /认证参考=/);
  assert.match(page, /const colorPlan = buildBatchColorPlan\(stylePlan, baseTone, randomIndex, inspirationLibrary, recentlyUsedColorSources, supportingStylePlan\.map\(styles => styles\.map\(style => style\.name\)\), recentlyUsedColorFamilies\)/);
  assert.match(page, /const compositionPlan = buildBatchCompositionPlan\(count, randomIndex, recentlyUsedCompositions\)/);
  assert.match(page, /const visualReferencePlan = buildBatchReferencePlan\(inspirationLibrary, count, randomIndex, recentlyUsedReferenceKeys, stylePlan\.map\(style => style\.name\)\)/);
  assert.match(page, /主设计动作=/);
  assert.doesNotMatch(page, /rawColorReferencePlan|assignedColorReference|colorReferencePlan/);
  assert.match(page, /compactColorDnaPrompt/);
  assert.doesNotMatch(page, /const compatibleReferences =/);
  assert.doesNotMatch(page, /buildBatchDiversityPlan\(count/);
  assert.match(page, /styleDirective/);
  assert.match(page, /设计名称/);
  assert.match(page, /设计风格/);
  assert.match(page, /artisticNamesByStyle/);
  assert.match(page, /artisticNameFinishes/);
  assert.doesNotMatch(page, /nameStarts|nameEnds/);
  assert.match(page, /主设计任务卡/);
  assert.match(page, /成稿证据固定为三层/);
  assert.match(page, /消费者个性与情绪=/);
  assert.match(page, /多风格真实融合/);
  assert.match(page, /来源=\$\{source}/);
  assert.equal(designEmergenceAxes.length, 6);
  assert.equal(pickDesignEmergenceAxis(() => 5).name, '意义转译');
  assert.match(migration, /V2\.48 五十一组原鞋到成品参考提炼规则/);
  assert.equal((migration.match(/'ref-v248-/g) || []).length, 9);
  assert.match(migration, /实体绑带仍须严格通过高帮、厚底、大纹路、前掌嵌入凹槽四条件/);
});
