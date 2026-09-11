import test from 'node:test';
import assert from 'node:assert/strict';
import { hasBroadPorousMaterialRecolor, measurePorousMaterialRecolor } from '../lib/material-fidelity.ts';

const width = 40, height = 24;
function fixture(change) {
  const original = new Uint8ClampedArray(width * height * 4).fill(255);
  const candidate = new Uint8ClampedArray(original);
  for (let y = 5; y < 19; y++) for (let x = 4; x < 36; x++) {
    const offset = (y * width + x) * 4;
    const mesh = x < 24;
    const value = mesh ? ((x + y) % 2 ? 58 : 92) : 125;
    original[offset] = candidate[offset] = value;
    original[offset + 1] = candidate[offset + 1] = mesh ? 45 : 105;
    original[offset + 2] = candidate[offset + 2] = mesh ? value : 78;
    change({ candidate, offset, x, y, mesh });
  }
  return measurePorousMaterialRecolor(original, candidate, width, height);
}

test('uniform broad recolor over a textured porous area is rejected', () => {
  const metrics = fixture(({ candidate, offset, mesh }) => {
    if (!mesh) return;
    candidate[offset] = 30; candidate[offset + 1] = 145; candidate[offset + 2] = 210;
  });
  assert.equal(hasBroadPorousMaterialRecolor(metrics), true);
  assert.ok(metrics.strongChangedRatio > 0.8);
});

test('small local thin-spray accent on mesh remains acceptable', () => {
  const metrics = fixture(({ candidate, offset, x, y, mesh }) => {
    if (mesh && x > 9 && x < 14 && y > 9 && y < 14) {
      candidate[offset] = 38; candidate[offset + 1] = 125; candidate[offset + 2] = 170;
    }
  });
  assert.equal(hasBroadPorousMaterialRecolor(metrics), false);
});

test('moderate texture-region change remains for human review instead of automatic rejection', () => {
  const metrics = fixture(({ candidate, offset, x, mesh }) => {
    if (!mesh || x >= 16) return;
    candidate[offset] = 30; candidate[offset + 1] = 145; candidate[offset + 2] = 210;
  });
  assert.ok(metrics.strongChangedRatio > 0.4 && metrics.strongChangedRatio < 0.7);
  assert.equal(hasBroadPorousMaterialRecolor(metrics), false);
});

test('large recolor on a smooth eligible overlay does not look like broad mesh recolor', () => {
  const metrics = fixture(({ candidate, offset, mesh }) => {
    if (mesh) return;
    candidate[offset] = 205; candidate[offset + 1] = 155; candidate[offset + 2] = 35;
  });
  assert.equal(hasBroadPorousMaterialRecolor(metrics), false);
});
