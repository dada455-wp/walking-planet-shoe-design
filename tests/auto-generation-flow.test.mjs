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
  assert.match(page, /仅设计非接地中底侧墙/);
  assert.match(page, /怎么看：/);
  assert.match(page, /能怎么做：/);
  assert.doesNotMatch(page, /<small>\{material\.designLogic\}<\/small>/);
  assert.match(page, /materialBrief = selectedMaterialEntries\.map\(\(item\) => `\$\{item\.name\}：\$\{conciseMaterialRule\[item\.id\]/);
});

test('temporary service and connection failures are automatically requeued once', () => {
  assert.match(page, /const transientRecoveryAttempts = new Map/);
  assert.match(page, /failureKind === 'service_busy' \|\| failureKind === 'connection'/);
  assert.match(page, /pending\.push\(seed\)/);
  assert.match(page, /已自动放回队列错峰续跑一次/);
});

test('non-graphic systems can finish through composition while generic splatter remains gated', () => {
  assert.match(page, /本稿可以不增加独立图案/);
  assert.match(page, /这是整体设计，不是普通逐片换色/);
  assert.match(route, /Gesture effects appear only when the task explicitly allows them/i);
});

test('material and finish responsibilities stay separate', () => {
  assert.match(page, /制作转译=/);
  assert.match(page, /任务顺序=材质边界→风格意义→构图→配色→辅助风格→可选细节→制作转译/);
  assert.match(route, /Preserve their exact geometry, text identity, grain, fibers, holes, stitching and relief/i);
});

test('non-metal logos and model wordmarks are optional coordinated surfaces', () => {
  assert.match(page, /主设计动作=.*compositionIdentity\.name/);
  assert.match(colorDna, /compactColorDnaPrompt/);
  assert.match(page, /类似XA PRO 3D的原有型号文字与品牌条纹是可选设计面/);
  assert.match(page, /未选中时完整复制原图，不算遗漏/);
  assert.match(route, /recognizable non-metal Logos and wordmarks/i);
  assert.match(route, /Preserve their exact geometry, text identity/);
  assert.match(route, /uniform whole-upper wash is incomplete/i);
});
