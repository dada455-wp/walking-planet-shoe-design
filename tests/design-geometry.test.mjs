import test from 'node:test';
import assert from 'node:assert/strict';
import { compareSilhouettes, foregroundSilhouette } from '../lib/design-geometry.ts';

function rectangle(width, height, left, top, right, bottom) {
  const mask = new Uint8Array(width * height);
  for (let y = top; y <= bottom; y++) for (let x = left; x <= right; x++) mask[y * width + x] = 1;
  return mask;
}

test('shoe silhouette accepts an unchanged in-place paint result', () => {
  const mask = rectangle(100, 60, 12, 14, 87, 48);
  assert.equal(compareSilhouettes(mask, mask, 100, 60, true).ok, true);
});

test('shoe silhouette accepts moderate foreground expansion caused by recoloring pale panels', () => {
  const original = rectangle(100, 60, 20, 15, 79, 44);
  const recolored = rectangle(100, 60, 14, 14, 85, 45);
  const check = compareSilhouettes(original, recolored, 100, 60);
  assert.ok(check.intersectionOverUnion > 0.75);
  assert.ok(check.areaRatio > 1.24);
  assert.equal(check.ok, true);
});

test('shoe silhouette rejects shifted or resized geometry', () => {
  const original = rectangle(100, 60, 12, 14, 87, 48);
  assert.equal(compareSilhouettes(original, rectangle(100, 60, 20, 14, 95, 48), 100, 60).ok, false);
  assert.equal(compareSilhouettes(original, rectangle(100, 60, 18, 18, 81, 44), 100, 60).ok, false);
});

test('foreground extraction fills white regions enclosed by the shoe outline', () => {
  const width = 12, height = 8;
  const rgba = new Uint8ClampedArray(width * height * 4).fill(255);
  const dark = (x, y) => { const offset = (y * width + x) * 4; rgba[offset] = rgba[offset + 1] = rgba[offset + 2] = 10; };
  for (let x = 2; x <= 9; x++) { dark(x, 2); dark(x, 6); }
  for (let y = 2; y <= 6; y++) { dark(2, y); dark(9, y); }
  const mask = foregroundSilhouette(rgba, width, height);
  assert.equal(mask[4 * width + 5], 1);
  assert.equal(mask[0], 0);
});
