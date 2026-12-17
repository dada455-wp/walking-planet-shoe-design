import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractMaterialTexture,
  suggestMaterial,
  MATERIAL_TEXTURE_VERSION,
  MATERIAL_TEXTURE_FEATURES,
} from '../lib/material-texture-classifier.ts';
import { encodePartMask } from '../lib/part-mask.ts';
import {
  readMaterialOriginalPixels,
  extractOriginalMaterialFeatures,
  loadBundledMaterialSamples,
} from '../lib/material-learning-client.ts';

const width = 96,
  height = 80;
const hash = (n) => n.toString(16).padStart(64, '0');
const mask = Uint8Array.from({ length: width * height }, (_, i) =>
  Number(
    i % width >= 12 &&
      i % width < 84 &&
      Math.floor(i / width) >= 10 &&
      Math.floor(i / width) < 70,
  ),
);
function photo(style = 'weave', tint = 0) {
  const pixels = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const value =
        style === 'smooth'
          ? 128
          : style === 'weave'
            ? 60 + (x % 6 < 3 !== y % 6 < 3 ? 95 : 0) + ((x * 7 + y * 3) % 11)
            : style === 'grain'
              ? 40 + (Math.imul(x + 31, y + 17) % 151)
              : 70 + (x % 13 < 3 ? 90 : 0);
      const i = (y * width + x) * 4;
      pixels[i] = value + tint;
      pixels[i + 1] = value;
      pixels[i + 2] = value - tint;
      pixels[i + 3] = 255;
    }
  return { pixels, width, height, mask };
}
const texture = () => extractMaterialTexture(photo());
const sample = (n, material = 'mesh', patch = {}) => ({
  id: 'sample-' + n,
  groupId: 'shoe-' + n,
  sourceHash: hash(n),
  version: MATERIAL_TEXTURE_VERSION,
  features: texture().features,
  material,
  reviewed: true,
  ...patch,
});

test('masked texture returns finite, versioned descriptors while preserving source arrays', () => {
  const input = photo(),
    before = Buffer.from(input.pixels),
    beforeMask = Buffer.from(input.mask);
  const result = extractMaterialTexture(input);
  assert.equal(result.version, MATERIAL_TEXTURE_VERSION);
  assert.equal(result.features.length, MATERIAL_TEXTURE_FEATURES);
  assert.ok(
    result.features.every(
      (value) => Number.isFinite(value) && value >= 0 && value <= 1,
    ),
  );
  assert.equal(result.quality.usable, true);
  assert.ok(result.quality.interiorPixels < result.quality.maskedPixels);
  assert.equal(result.quality.maskedPixels, 72 * 60);
  assert.deepEqual(input.pixels, new Uint8ClampedArray(before));
  assert.deepEqual(input.mask, new Uint8Array(beforeMask));
  for (let start = 0; start < 30; start += 10)
    assert.ok(
      Math.abs(
        result.features.slice(start, start + 10).reduce((a, b) => a + b, 0) - 1,
      ) < 1e-12,
    );
});

test('changing colour without changing luminance cannot change the texture descriptor', () => {
  assert.deepEqual(
    extractMaterialTexture(photo('weave', 16)).features,
    texture().features,
  );
});

test('background and mark-like patterns outside a reviewed mask cannot affect classification features', () => {
  const input = photo(),
    expected = extractMaterialTexture(input);
  for (let i = 0; i < input.mask.length; i++)
    if (!input.mask[i]) {
      input.pixels[i * 4] = i % 3 ? 255 : 0;
      input.pixels[i * 4 + 1] = 0;
      input.pixels[i * 4 + 2] = 255;
    }
  assert.deepEqual(extractMaterialTexture(input), expected);
  const encoded = encodePartMask(input.mask, width, height);
  assert.deepEqual(
    extractMaterialTexture({ ...input, mask: encoded }),
    expected,
  );
});

test('a smooth patch, a tiny patch or a narrow boundary cannot produce an accepted material descriptor', () => {
  const smooth = extractMaterialTexture(photo('smooth'));
  assert.equal(smooth.quality.usable, false);
  assert.deepEqual(smooth.features, []);
  const input = photo();
  input.mask = Uint8Array.from({ length: width * height }, (_, i) =>
    Number(i % width >= 30 && i % width < 35),
  );
  const narrow = extractMaterialTexture(input);
  assert.equal(narrow.quality.usable, false);
  assert.deepEqual(narrow.features, []);
  assert.equal(
    suggestMaterial(narrow.features, [sample(1), sample(2), sample(3)]).status,
    'insufficient',
  );
  assert.throws(
    () => extractMaterialTexture({ ...input, mask: new Uint8Array(8) }),
    /尺寸/,
  );
});

test('three independent source shoes can support a single candidate, and position is not a feature shortcut', () => {
  const samples = Object.freeze([sample(1), sample(2), sample(3)]),
    features = texture().features;
  const result = suggestMaterial(features, samples);
  assert.equal(result.status, 'known');
  assert.deepEqual(result.candidates, [{ material: 'mesh', support: 1 }]);
  assert.equal(result.evidence.length, 3);
  assert.deepEqual(
    suggestMaterial(features, samples, { position: 'sidewall' }),
    suggestMaterial(features, samples, { position: 'toe' }),
  );
  assert.ok(!('accuracy' in result));
});

test('one shoe with many crops and duplicate source photos never becomes three independent confirmations', () => {
  const features = texture().features;
  const many = Array.from({ length: 20 }, (_, n) =>
    sample(n + 1, 'mesh', { groupId: 'one-shoe', sourceHash: hash(1) }),
  );
  assert.equal(suggestMaterial(features, many).status, 'insufficient');
  const duplicateSource = [
    sample(1),
    sample(2, 'mesh', { sourceHash: hash(1) }),
    sample(3, 'mesh', { sourceHash: hash(1) }),
  ];
  assert.equal(suggestMaterial(features, duplicateSource).status, 'ambiguous');
  assert.equal(
    suggestMaterial(features, [sample(1), sample(2)]).status,
    'ambiguous',
  );
});

test('held-out photos exclude every sample belonging to the same original shoe group', () => {
  const samples = [
    sample(1, 'film', { groupId: 'held-out' }),
    sample(2, 'film', { groupId: 'held-out' }),
    sample(3),
    sample(4),
    sample(5),
  ];
  const result = suggestMaterial(texture().features, samples, {
    sourceHash: hash(1),
  });
  assert.equal(result.status, 'known');
  assert.equal(result.candidates[0].material, 'mesh');
  assert.ok(result.evidence.every((item) => item.groupId !== 'held-out'));
});

test('reviewed leather-like, elastic-sole and woven-knit appearances remain explicitly ambiguous', () => {
  for (const [label, expected] of [
    ['leather-like', ['leather', 'synthetic']],
    ['elastic-sole', ['foam', 'rubber']],
    ['woven-knit', ['knit', 'woven']],
  ]) {
    const result = suggestMaterial(texture().features, [
      sample(1, label),
      sample(2, label),
      sample(3, label),
    ]);
    assert.equal(result.status, 'ambiguous');
    assert.deepEqual(
      result.candidates.map((item) => item.material).sort(),
      expected,
    );
    assert.ok(result.candidates.every((item) => item.support === 0.5));
  }
});

test('mixed, painted, rejected and malformed samples cannot teach a material', () => {
  const samples = [
    sample(1, 'film', { mixed: true }),
    sample(2, 'film', { painted: true }),
    sample(3, 'film', { reviewed: false }),
    sample(4, 'film', { features: [NaN] }),
    sample(5, 'film', { version: 'unknown-version' }),
  ];
  assert.equal(
    suggestMaterial(texture().features, samples).status,
    'insufficient',
  );
});

test('contradictory same-shoe neighbours cannot silently select one label by input order', () => {
  const samples = Array.from({ length: 3 }, (_, n) => [
    sample(n + 1, 'film'),
    sample(n + 11, 'rubber', { groupId: 'shoe-' + (n + 1) }),
  ]).flat();
  const forward = suggestMaterial(texture().features, samples),
    reverse = suggestMaterial(texture().features, [...samples].reverse());
  assert.equal(forward.status, 'ambiguous');
  assert.deepEqual(forward, reverse);
  assert.deepEqual(forward.candidates.map((item) => item.material).sort(), [
    'film',
    'rubber',
  ]);
});

test('unfamiliar descriptors and empty inputs return an explicit insufficient result', () => {
  const samples = [sample(1), sample(2), sample(3)];
  assert.equal(
    suggestMaterial(Array(MATERIAL_TEXTURE_FEATURES).fill(1), samples).status,
    'insufficient',
  );
  assert.equal(suggestMaterial([], samples).status, 'insufficient');
  assert.equal(suggestMaterial(texture().features, []).status, 'insufficient');
});

test('the browser adapter coalesces original reads and extracts from the saved mask resolution', async () => {
  const previousBitmap = globalThis.createImageBitmap,
    previousDocument = globalThis.document;
  const input = photo();
  let decodes = 0,
    closed = 0,
    draws = 0;
  globalThis.createImageBitmap = async () => {
    decodes++;
    return {
      width,
      height,
      close() {
        closed++;
      },
    };
  };
  globalThis.document = {
    createElement() {
      return {
        getContext() {
          return {
            drawImage() {
              draws++;
            },
            getImageData() {
              return { data: input.pixels };
            },
          };
        },
      };
    },
  };
  try {
    const original = new Blob(['original']);
    const [a, b] = await Promise.all([
      readMaterialOriginalPixels(original, width, height),
      readMaterialOriginalPixels(original, width, height),
    ]);
    assert.equal(a, b);
    assert.equal(decodes, 1);
    assert.equal(closed, 1);
    assert.equal(draws, 1);
    const result = await extractOriginalMaterialFeatures(
      original,
      encodePartMask(mask, width, height),
    );
    assert.deepEqual(result, texture());
    assert.equal(decodes, 1);
    await readMaterialOriginalPixels(
      new Blob(['different-original']),
      width,
      height,
    );
    assert.equal(decodes, 2);
  } finally {
    globalThis.createImageBitmap = previousBitmap;
    globalThis.document = previousDocument;
  }
});

test('failed or mismatched original decodes can be retried and do not become cached valid material evidence', async () => {
  const previousBitmap = globalThis.createImageBitmap,
    previousDocument = globalThis.document;
  let decodes = 0,
    closed = 0;
  globalThis.createImageBitmap = async () => {
    decodes++;
    return {
      width: decodes === 1 ? 300 : width,
      height,
      close() {
        closed++;
      },
    };
  };
  globalThis.document = {
    createElement() {
      return {
        getContext() {
          return {
            drawImage() {},
            getImageData() {
              return { data: photo().pixels };
            },
          };
        },
      };
    },
  };
  try {
    const original = new Blob(['original']);
    await assert.rejects(
      readMaterialOriginalPixels(original, width, height),
      /比例不对应/,
    );
    const retry = await extractOriginalMaterialFeatures(
      original,
      encodePartMask(mask, width, height),
    );
    assert.equal(retry.quality.usable, true);
    assert.equal(decodes, 2);
    assert.equal(closed, 2);
  } finally {
    globalThis.createImageBitmap = previousBitmap;
    globalThis.document = previousDocument;
  }
});

test('bundled sample loading is explicit, lazy and rejects incompatible descriptor versions', async () => {
  let calls = 0;
  const samples = [sample(1), sample(2, 'mesh', { painted: true })];
  const result = await loadBundledMaterialSamples(async () => {
    calls++;
    return { default: { samples } };
  });
  assert.equal(calls, 1);
  assert.deepEqual(result, [samples[0]]);
  await assert.rejects(
    loadBundledMaterialSamples(async () => ({
      samples: [sample(1, 'mesh', { version: 'other' })],
    })),
    /版本不匹配/,
  );
  await assert.rejects(
    loadBundledMaterialSamples(async () => ({})),
    /无法读取/,
  );
});
