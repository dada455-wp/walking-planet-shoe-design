import test from 'node:test';
import assert from 'node:assert/strict';
import { designChangeSignature, designChangeSimilarity, isRepeatedThumbnailComposition } from '../lib/design-image-review.ts';

const width = 180, height = 120;
function shoe() {
  const pixels = new Uint8ClampedArray(width * height * 4).fill(255);
  for (let y = 28; y < 100; y++) for (let x = 15; x < 165; x++) {
    const at = (y * width + x) * 4;
    pixels[at] = y > 87 ? 35 : 220;
    pixels[at + 1] = y > 87 ? 35 : 212;
    pixels[at + 2] = y > 87 ? 35 : 196;
  }
  return pixels;
}
function paint(source, left, right, color) {
  const pixels = source.slice();
  for (let y = 40; y < 78; y++) for (let x = left; x < right; x++) {
    const at = (y * width + x) * 4;
    pixels[at] = color[0]; pixels[at + 1] = color[1]; pixels[at + 2] = color[2];
  }
  return pixels;
}

test('the same changed region in different colors is still a repeated thumbnail composition', () => {
  const original = shoe();
  const blue = designChangeSignature(original, paint(original, 25, 80, [35, 115, 200]), width, height);
  const red = designChangeSignature(original, paint(original, 25, 80, [205, 70, 45]), width, height);
  assert.ok(blue && red);
  assert.ok(designChangeSimilarity(blue, red) > .88);
  assert.ok(isRepeatedThumbnailComposition(blue, red));
});

test('moving the main visual to another shoe region is a different composition', () => {
  const original = shoe();
  const forefoot = designChangeSignature(original, paint(original, 25, 75, [35, 115, 200]), width, height);
  const quarter = designChangeSignature(original, paint(original, 105, 155, [35, 115, 200]), width, height);
  assert.ok(forefoot && quarter);
  assert.ok(designChangeSimilarity(forefoot, quarter) < .4);
  assert.equal(isRepeatedThumbnailComposition(forefoot, quarter), false);
});

test('the unchanged original cannot masquerade as a design family', () => {
  const original = shoe();
  const unchanged = designChangeSignature(original, original, width, height);
  const painted = designChangeSignature(original, paint(original, 25, 75, [35, 115, 200]), width, height);
  assert.ok(unchanged && painted);
  assert.equal(designChangeSimilarity(unchanged, painted), 0);
});
