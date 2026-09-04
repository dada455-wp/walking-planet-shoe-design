import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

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
for (const count of [5, 10, 15, 20]) results.push(await runBatch(count));
console.log(JSON.stringify({ signatureCheck: 'passed', batches: results }));
