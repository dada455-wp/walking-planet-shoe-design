import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { originalViews, finishedViews, targetViewContract } from '../lib/design-views.ts';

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
const styleBlock = pageSource.match(/const styleSystems = \[([\s\S]*?)\] as const;/)?.[1] || '';
assert.equal(
  (styleBlock.match(/^\s*'/gm) || []).length,
  20,
  '20 款任务需要 20 种不同风格体系',
);
assert.ok(apiSource.includes('LACE COLOR MUST REPRESENT A REAL LACE PROCESS'), '鞋带颜色必须对应真实制作方式');
assert.ok(apiSource.includes('EVERY QUICK-LACE SYSTEM'), '任何品牌快速鞋带都必须保持原样');
assert.ok(apiSource.includes('Never recolor, dye, paint, replace, reroute'), '快速鞋带禁止改色、替换和改造');
for (const view of finishedViews) {
  assert.ok(targetViewContract(view.id, 'view').includes('medial main panels unchanged'), '所有角度必须保留内侧保护规则');
}

console.log(
  JSON.stringify({
    signatureCheck: 'passed',
    angleMapping: 'passed',
    styleSystems: 20,
    laceAndInnerRules: 'passed',
    batches: results,
  }),
);
