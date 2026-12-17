import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildBatchStylePlan, buildBatchSupportingStylePlan, decideOptionalStyleSymbol, designCreationMode, designEmergenceAxes, designStyleThemes, gothicMotifLibrary, pickDesignEmergenceAxis, pickOptionalGothicMotif, styleExpressionDna, styleExpressionDnaLibrary, styleNamesAreCompatible, styleReferenceDna } from '../lib/design-style-themes.ts';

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
  assert.equal(Object.keys(styleExpressionDnaLibrary).length, requested.length);
  assert.deepEqual(new Set(Object.keys(styleExpressionDnaLibrary)), new Set(requested));
  for (const style of requested) {
    const dna = styleExpressionDna(style);
    assert.ok(dna?.meaning && dna.fixedForms && dna.symbolRule, style);
    assert.ok(dna.fixedForms.length >= 35, `${style} needs a developed form grammar`);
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

test('each draft uses one primary style and zero to two mutually compatible supports', () => {
  const primaries = designStyleThemes.filter(style => ['甜美', '朋克', '山系', '街头', '国风', '甜酷', '日系', '机能'].includes(style.name));
  const plan = buildBatchSupportingStylePlan(primaries, cyclingRandom());
  assert.equal(plan.length, primaries.length);
  assert.ok(plan.some(styles => styles.length === 0));
  assert.ok(plan.some(styles => styles.length === 1));
  assert.ok(plan.some(styles => styles.length === 2));
  assert.ok(plan.every(styles => styles.length <= 2));
  assert.ok(plan.every((styles, index) => styles.every(style => style.name !== primaries[index].name && styleNamesAreCompatible(style.name, primaries[index].name))));
  assert.ok(plan.every(styles => styles.every((style, index) => styles.slice(index + 1).every(other => styleNamesAreCompatible(style.name, other.name)))));
});


test('long-term usage counts keep saturated style pools balanced', () => {
  const usage = new Map(designStyleThemes.map(style => [style.name, 8]));
  usage.set('重金属', 1);
  const [next] = buildBatchStylePlan(1, cyclingRandom(), usage);
  assert.equal(next.name, '重金属');
});

test('approved lineage leads four drafts and one draft evolves openly', () => {
  assert.deepEqual(Array.from({ length: 5 }, (_, index) => designCreationMode(index)), ['anchored', 'anchored', 'anchored', 'anchored', 'open']);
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

test('styles lead with coordinated color systems and symbols follow the intervention method', () => {
  const mountain = designStyleThemes.find(style => style.name === '山系');
  assert.match(mountain.paletteDirection, /确定一个主色系/);
  assert.match(mountain.paletteDirection, /二至三种/);
  assert.match(mountain.forbidden, /禁止画山峰、山脉、等高线、地貌/);
  assert.doesNotMatch(mountain.visualLanguage, /地形层级|户外路径/);
  assert.equal(decideOptionalStyleSymbol('none', () => 0).enabled, false);
  assert.equal(decideOptionalStyleSymbol('optional', () => 1).enabled, false);
  assert.equal(decideOptionalStyleSymbol('optional', () => 0, ['街头']).enabled, true);
  assert.match(decideOptionalStyleSymbol('optional', () => 0, ['街头']).instruction, /必须实际画出/);
  const enabled = decideOptionalStyleSymbol('required', () => 0, ['涂鸦']);
  assert.equal(enabled.enabled, true);
  assert.match(enabled.instruction, /符号场/);
  assert.match(enabled.instruction, /街头原创徽记语言/);
  assert.match(enabled.instruction, /不以字母、数字、箭头或细线代替徽记/);
  const dark = decideOptionalStyleSymbol('required', () => 0, ['暗黑']);
  assert.match(dark.instruction, /骷髅、刀片轮廓或拳套徽记/);
});

test('generation keeps forty styles distinct, combines one to three compatible styles, and unlocks reference, composition and color', () => {
  const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
  const migration = readFileSync(new URL('../drizzle/0015_v248_curated_style_reference_dna.sql', import.meta.url), 'utf8');
  assert.match(page, /const stylePool = buildBatchStylePlan\(candidateCount, randomIndex\)/);
  assert.match(page, /buildBatchSupportingStylePlan\(stylePool, randomIndex\)/);
  assert.match(page, /candidateStyles\[genome\.index\]/);
  assert.match(page, /认证风格/);
  assert.match(page, /主风格“\$\{theme\?\.name/);
  assert.match(page, /整双鞋共1—3种相容风格/);
  assert.match(page, /compositions: designCompositionIdentities/);
  assert.match(page, /const referencePool = buildBatchReferencePlan\(inspirationLibrary, candidateCount, randomIndex, new Set\(\), \[\]\)/);
  assert.match(page, /colors: colorPool, references: referencePool/);
  assert.match(page, /单一构图=\$\{compositionIdentity\.name\}/);
  assert.doesNotMatch(page, /rawColorReferencePlan|assignedColorReference|colorReferencePlan/);
  assert.match(page, /compactColorDnaPrompt/);
  assert.doesNotMatch(page, /const compatibleReferences =/);
  assert.doesNotMatch(page, /buildBatchDiversityPlan\(count/);
  assert.match(page, /styleDirective/);
  assert.match(page, /设计名称/);
  assert.match(page, /设计风格/);
  assert.match(page, /artisticNamesByStyle/);
  assert.match(page, /温柔有刃/);
  assert.match(page, /向荒野生长/);
  assert.match(page, /允许慢一点/);
  assert.match(page, /为热爱轰鸣/);
  assert.match(page, /buildDistinctDesignName/);
  assert.match(page, /usedNames/);
  assert.doesNotMatch(page, /nameStarts|nameEnds/);
  assert.doesNotMatch(page, /主风格只调节情绪与边缘气质，不另起形态、构图或工艺/);
  assert.doesNotMatch(page, /referenceLeads\s*\? \[\]/);
  assert.match(page, /主风格“\$\{theme\?\.name.*意义=\$\{fixedStyleExpression\?\.meaning/s);
  assert.match(page, /辅助风格：/);
  assert.match(page, /只贡献\$\{role\.name\}/);
  assert.match(page, /形态=\$\{fixedStyleExpression\?\.fixedForms/);
  assert.match(page, /整双鞋共1—3种相容风格/);
  assert.match(page, /辅助风格各自只贡献一种从属特征/);
  assert.equal(designEmergenceAxes.length, 6);
  assert.equal(pickDesignEmergenceAxis(() => 5).name, '意义转译');
  assert.match(migration, /V2\.48 五十一组原鞋到成品参考提炼规则/);
  assert.equal((migration.match(/'ref-v248-/g) || []).length, 9);
  assert.match(migration, /实体绑带仍须严格通过高帮、厚底、大纹路、前掌嵌入凹槽四条件/);
});
