import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildBatchStylePlan, designStyleThemes, styleExpressionDna, styleReferenceDna } from '../lib/design-style-themes.ts';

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

test('generation makes style primary and samples visual and color references independently', () => {
  const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
  const migration = readFileSync(new URL('../drizzle/0015_v248_curated_style_reference_dna.sql', import.meta.url), 'utf8');
  assert.match(page, /const stylePlan = buildBatchStylePlan\(count, randomIndex\)/);
  assert.match(page, /stylePlan\[index\]/);
  assert.match(page, /唯一主风格=/);
  assert.match(page, /主视觉参考=/);
  assert.match(page, /独立配色参考=/);
  assert.match(page, /const visualReferencePlan = buildBatchReferencePlan\(inspirationLibrary, count, direction\)/);
  assert.match(page, /const rawColorReferencePlan = buildBatchReferencePlan\(colorCandidates, count, direction\)/);
  assert.match(page, /available = available\.filter\(item => item\.id !== selected\.id\)/);
  assert.match(page, /reference\?\.id === visualReferencePlan\[index\]\?\.id/);
  assert.match(page, /不得再加入消费者 DNA、随机构图模板、随机符号家族、随机鞋头方案或母 DNA/);
  assert.doesNotMatch(page, /const compatibleReferences =/);
  assert.doesNotMatch(page, /buildBatchDiversityPlan\(count/);
  assert.match(page, /styleDirective/);
  assert.match(page, /设计名称/);
  assert.match(page, /设计风格/);
  assert.match(page, /artisticNamesByStyle/);
  assert.match(page, /artisticNameFinishes/);
  assert.doesNotMatch(page, /nameStarts|nameEnds/);
  assert.match(page, /唯一执行顺序：1保持原鞋结构、左外侧视图和保护区/);
  assert.match(migration, /V2\.48 五十一组原鞋到成品参考提炼规则/);
  assert.equal((migration.match(/'ref-v248-/g) || []).length, 9);
  assert.match(migration, /实体绑带仍须严格通过高帮、厚底、大纹路、前掌嵌入凹槽四条件/);
});
