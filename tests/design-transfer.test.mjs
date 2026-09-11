import test from 'node:test';
import assert from 'node:assert/strict';
import { hasVisibleDesignTransfer, measureVisibleDesignTransfer } from '../lib/design-transfer.ts';

function solid(width, height, red, green, blue) {
  const pixels = new Uint8ClampedArray(width * height * 4);
  for (let index = 0; index < width * height; index++) {
    const offset = index * 4;
    pixels[offset] = red;
    pixels[offset + 1] = green;
    pixels[offset + 2] = blue;
    pixels[offset + 3] = 255;
  }
  return pixels;
}

test('unchanged overhead original fails the visible design transfer check', () => {
  const reference = solid(20, 10, 35, 35, 35);
  const metrics = measureVisibleDesignTransfer(reference, reference.slice(), 20, 10);
  assert.equal(metrics.strongChangedRatio, 0);
  assert.equal(hasVisibleDesignTransfer(metrics), false);
  const minorRenderNoise = solid(20, 10, 43, 40, 38);
  assert.equal(hasVisibleDesignTransfer(measureVisibleDesignTransfer(reference, minorRenderNoise, 20, 10)), false);
});

test('a clear outer-upper color field passes the visible design transfer check', () => {
  const reference = solid(20, 10, 35, 35, 35);
  const candidate = reference.slice();
  for (let index = 0; index < 12; index++) {
    const offset = index * 4;
    candidate[offset] = 20;
    candidate[offset + 1] = 170;
    candidate[offset + 2] = 235;
  }
  const metrics = measureVisibleDesignTransfer(reference, candidate, 20, 10);
  assert.ok(metrics.strongChangedRatio >= 0.05);
  assert.equal(hasVisibleDesignTransfer(metrics), true);
});
