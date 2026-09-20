import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
const route = readFileSync(new URL('../app/api/design/route.ts', import.meta.url), 'utf8');
const colorDna = readFileSync(new URL('../lib/color-dna.ts', import.meta.url), 'utf8');

test('generation requires a designer material selection and has no automatic fallback', () => {
  assert.match(page, /if \(!selectedMaterials\.length\)/);
  assert.match(page, /const materialsForRun = selectedMaterials/);
  assert.match(page, /请先根据实鞋选择至少一种鞋面材质/);
  assert.match(page, /generateBatch\(count, uploads, materialsForRun\)/);
  assert.doesNotMatch(page, /recommendedMaterials/);
  assert.doesNotMatch(page, /recommendMaterialsFromPhotos/);
  assert.match(page, /先看表面是否有网孔或绒毛，再判断是布面、皮面还是塑胶覆盖件/);
});

test('material selection uses five plain-language groups while retaining ten internal rules', () => {
  for (const group of ['透气软面', '可上色实体面', '特殊绒面', '塑胶与橡胶覆盖件', '复合鞋面']) assert.match(page, new RegExp(group));
  for (const material of ['mesh', 'knit', 'woven', 'synthetic', 'leather', 'suede', 'film', 'rubber', 'foam', 'composite']) assert.match(page, new RegExp(`${material}: \\{ group:`));
  assert.match(page, /EVA \/ PU 中底泡棉/);
  assert.match(route, /EVA or PU midsole foam may be designed only on the non-ground-contact sidewall/);
  assert.match(page, /怎么看：/);
  assert.match(page, /能怎么做：/);
  assert.doesNotMatch(page, /<small>\{material\.designLogic\}<\/small>/);
  assert.match(page, /materialBrief = selectedMaterialEntries\.map\(\(item\) => `\$\{item\.name\}：\$\{item\.designLogic\}`\)/);
});

test('temporary service and connection failures are automatically requeued once', () => {
  assert.match(page, /const transientRecoveryAttempts = new Map/);
  assert.match(page, /failureKind === 'service_busy' \|\| failureKind === 'connection'/);
  assert.match(page, /pending\.push\(seed\)/);
  assert.match(page, /已自动放回队列错峰续跑一次/);
});

test('non-graphic systems can finish through composition while generic splatter remains gated', () => {
  assert.match(route, /large color-field architecture, cross-panel wrapping, panel inlay/i);
  assert.match(route, /A plain palette swap with no deliberate area, boundary, hierarchy or surface relationship remains incomplete/i);
  assert.match(route, /gesture effects are permitted only when the task card explicitly assigns 喷绘手势/i);
  assert.match(route, /safe original motifs may be abstracted/i);
});

test('material and finish responsibilities stay separate', () => {
  assert.match(page, /颜料工艺=/);
  assert.match(page, /先完成一个整体、有主次、有综合色彩关系的设计，再按不同材料与部位选择制作方式/);
  assert.match(page, /制作方式只能实现设计，不能主导设计/);
  assert.match(route, /surface finishes, never material substitutions/i);
});

test('non-metal logos and model wordmarks are optional coordinated surfaces', () => {
  assert.match(page, /主设计动作=.*compositionIdentity\.name/);
  assert.match(colorDna, /compactColorDnaPrompt/);
  assert.match(page, /类似XA PRO 3D的原有型号文字与品牌条纹是可选设计面/);
  assert.match(page, /未选中时完整复制原图，不算遗漏/);
  assert.match(route, /existing model wordmark/i);
  assert.match(route, /They are never mandatory/i);
  assert.match(route, /Never erase, rewrite, add, substitute or deform text/i);
  assert.match(route, /never wash the entire upper or every leather panel into one undifferentiated replacement base color/i);
});
