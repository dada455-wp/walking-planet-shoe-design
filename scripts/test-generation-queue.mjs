import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { originalViews, finishedViews, targetViewContract } from '../lib/design-views.ts';
import { designStyleThemes } from '../lib/design-style-themes.ts';

function exactSignature(image) {
  return createHash('sha256').update(image).digest('hex');
}

async function runBatch(count) {
  const pending = Array.from({ length: count }, (_, index) => index);
  const completed = [];
  let active = 0;
  let maxActive = 0;
  async function worker() {
    while (pending.length) {
      const item = pending.shift();
      if (item === undefined) return;
      active++;
      maxActive = Math.max(maxActive, active);
      await Promise.resolve();
      completed.push(item);
      active--;
    }
  }
  await Promise.all([worker(), worker()]);
  assert.equal(completed.length, count, `${count} 款应全部完成`);
  assert.equal(new Set(completed).size, count, `${count} 款不得重复领取任务`);
  assert.equal(pending.length, 0, `${count} 款队列不应残留等待项`);
  assert.ok(maxActive <= 2, '并发数不得超过 2');
  return { count, completed: completed.length, maxActive };
}

const sharedPrefix = 'data:image/png;base64,'.padEnd(80, 'A');
const sharedSuffix = 'IEND'.padStart(80, 'Z');
const imageA = `${sharedPrefix}${'1'.repeat(256)}${sharedSuffix}`;
const imageB = `${sharedPrefix}${'2'.repeat(256)}${sharedSuffix}`;
const legacyA = `${imageA.length}:${imageA.slice(0, 80)}:${imageA.slice(-80)}`;
const legacyB = `${imageB.length}:${imageB.slice(0, 80)}:${imageB.slice(-80)}`;
assert.equal(legacyA, legacyB, '旧算法应能复现 PNG 误判碰撞');
assert.notEqual(
  exactSignature(imageA),
  exactSignature(imageB),
  'SHA-256 必须区分中间内容不同的图片',
);

const results = [];
for (const count of [1, 3, 5, 10, 15, 20, 30]) results.push(await runBatch(count));

const pageSource = readFileSync(
  fileURLToPath(new URL('../app/page.tsx', import.meta.url)),
  'utf8',
);
const apiSource = readFileSync(
  fileURLToPath(new URL('../app/api/design/route.ts', import.meta.url)),
  'utf8',
);
assert.deepEqual(
  finishedViews.map(view => view.label),
  ['左外侧', '左内侧', '双脚后跟', '整双鞋 45°', '整双鞋俯视'],
);
assert.deepEqual(
  finishedViews.map(view => view.originalId), originalViews.map(view => view.id),
  '五张成品必须与五个上传槽位一一对应',
);
assert.equal(
  designStyleThemes.length,
  40,
  '自动设计应保留 40 种可轮换主风格',
);
assert.ok(apiSource.includes('quick-lace, cord lock, elastic speed-lace and dial-cable system exactly as uploaded'), '任何品牌快速鞋带都必须保持原样');
assert.ok(apiSource.includes('standard removable textile lace may change only as one complete lace color'), '普通鞋带只能整条改色');
for (const view of finishedViews) {
  const prompt = targetViewContract(view.id, 'view');
  assert.ok(prompt.includes('LOCKED FIVE-VIEW TRANSFER CONTRACT locked-five-view-transfer-v2'), '所有角度必须使用独立五视图锁定合同');
  assert.ok(!/composition footprint|substantial dominant field|LIBRARY-GROUNDED DESIGN BRIEF/i.test(prompt), '五视图不得继承主设计构图规则');
}
assert.match(targetViewContract('left_inner', 'view'), /entire medial middle and quarter.*receive NO design, NO recolor and NO transferred outer artwork/, '左内侧中腰必须保持原图');
assert.match(targetViewContract('pair_45', 'view'), /physical inner face is NOT a design canvas/, '45度内侧不得成为设计面');

console.log(
  JSON.stringify({
    signatureCheck: 'passed',
    angleMapping: 'passed',
    mainStyles: 40,
    laceAndInnerRules: 'passed',
    batches: results,
  }),
);
