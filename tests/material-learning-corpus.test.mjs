import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  isMaterialTextureSample,
  MATERIAL_TEXTURE_FEATURES,
  MATERIAL_TEXTURE_VERSION,
  suggestMaterial,
} from '../lib/material-texture-classifier.ts';

const readJson = (path) =>
  JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const corpus = readJson('../lib/material-learning-abc-v4155.json');
const sources = readJson('../lib/reference-programs-v421.json').sourceMapping;
const annotations = new Map(corpus.patches.map((patch) => [patch.id, patch]));
const sourceById = new Map(sources.map((source) => [source.sourceId, source]));
const hashPattern = /^[a-f0-9]{64}$/;
const appearanceEvidence = 'analyst-visual-not-physical-composition';
const expectedCounts = {
  mesh: 8,
  suede: 7,
  'leather-like': 8,
  'woven-knit': 8,
};
const expectedCandidates = (label) =>
  label === 'leather-like'
    ? ['leather', 'synthetic']
    : label === 'woven-knit'
      ? ['woven', 'knit']
      : [label];

test('the real ABC corpus has 31 versioned appearance samples from ten original shoe groups', () => {
  assert.equal(corpus.evidenceLevel, appearanceEvidence);
  assert.equal(corpus.featureVersion, MATERIAL_TEXTURE_VERSION);
  assert.equal(corpus.sourceFiles, 132);
  assert.equal(corpus.uniqueSources, 118);
  assert.equal(corpus.samples.length, 31);
  assert.equal(corpus.patches.length, 31);
  assert.equal(new Set(corpus.samples.map((sample) => sample.id)).size, 31);
  assert.equal(annotations.size, 31);
  assert.equal(new Set(corpus.samples.map((sample) => sample.groupId)).size, 10);
  assert.equal(corpus.shoeGroups, 10);
  assert.deepEqual(
    Object.fromEntries(
      Object.keys(expectedCounts).map((material) => [
        material,
        corpus.samples.filter((sample) => sample.material === material).length,
      ]),
    ),
    expectedCounts,
  );
  assert.deepEqual(
    [...new Set(corpus.samples.map((sample) => sample.material))].sort(),
    Object.keys(expectedCounts).sort(),
  );
  for (const sample of corpus.samples) {
    assert.ok(isMaterialTextureSample(sample), sample.id);
    assert.equal(sample.version, MATERIAL_TEXTURE_VERSION, sample.id);
    assert.equal(sample.features.length, MATERIAL_TEXTURE_FEATURES, sample.id);
    assert.ok(
      sample.features.every(
        (value) => Number.isFinite(value) && value >= 0 && value <= 1,
      ),
      sample.id,
    );
    assert.equal(sample.evidenceLevel, appearanceEvidence, sample.id);
    assert.equal(sample.reviewed, true, sample.id);
    assert.equal(sample.mixed, false, sample.id);
    assert.equal(sample.painted, false, sample.id);
  }
});

test('every bundled descriptor retains its original source hash, group and reviewed crop provenance', () => {
  const groupByHash = new Map();
  for (const sample of corpus.samples) {
    const patch = annotations.get(sample.annotationId);
    assert.ok(patch, sample.id);
    assert.equal(patch.id, sample.id);
    const source = sourceById.get(patch.sourceId);
    assert.ok(source, `missing source record for ${sample.id}`);
    assert.match(sample.sourceHash, hashPattern);
    assert.match(sample.patchSHA, hashPattern);
    assert.equal(sample.sourceHash, source.sha256, sample.id);
    assert.equal(patch.sourceHash, sample.sourceHash, sample.id);
    assert.equal(patch.patchSHA, sample.patchSHA, sample.id);
    assert.equal(patch.groupId, sample.groupId, sample.id);
    assert.equal(patch.material, sample.material, sample.id);
    assert.equal(patch.appearanceLabel, sample.material, sample.id);
    assert.equal(patch.frameRole, 'captioned-before-original', sample.id);
    assert.equal(patch.evidenceLevel, appearanceEvidence, sample.id);
    assert.ok(patch.basis.trim().length > 0, sample.id);
    assert.ok(patch.limitations.length > 0, sample.id);
    assert.match(sample.sourceLabel, /original.*appearance/, sample.id);
    if (groupByHash.has(sample.sourceHash))
      assert.equal(
        sample.groupId,
        groupByHash.get(sample.sourceHash),
        `crops of one original must not masquerade as different shoes: ${sample.id}`,
      );
    groupByHash.set(sample.sourceHash, sample.groupId);
  }
  assert.equal(groupByHash.size, 10);
  for (const material of Object.keys(expectedCounts))
    assert.equal(
      new Set(
        corpus.samples
          .filter((sample) => sample.material === material)
          .map((sample) => sample.groupId),
      ).size,
      3,
      `${material} has three independent original shoes, not three crops`,
    );
});

test('all reviewed crop coordinates remain inside the original frame at their native resolution', () => {
  for (const patch of corpus.patches) {
    const [width, height] = patch.sourceSize;
    const [fx0, fy0, fx1, fy1] = patch.frameBox;
    const [x0, y0, x1, y1] = patch.patchBoxInFrame;
    assert.ok(
      [...patch.sourceSize, ...patch.frameBox, ...patch.patchBoxInFrame].every(
        Number.isInteger,
      ),
      patch.id,
    );
    assert.ok(width > 0 && height > 0, patch.id);
    assert.ok(
      fx0 >= 0 && fy0 >= 0 && fx1 <= width && fy1 <= height &&
        fx1 > fx0 && fy1 > fy0,
      patch.id,
    );
    assert.ok(
      x0 >= 0 && y0 >= 0 && x1 <= fx1 - fx0 && y1 <= fy1 - fy0 &&
        x1 > x0 && y1 > y0,
      patch.id,
    );
    assert.deepEqual(
      patch.patchBoxInSource,
      [fx0 + x0, fy0 + y0, fx0 + x1, fy0 + y1],
      patch.id,
    );
    assert.equal(patch.width, x1 - x0, patch.id);
    assert.equal(patch.height, y1 - y0, patch.id);
  }
});

test('real leave-whole-shoe-group-out evaluation never promotes this limited corpus to known material', (context) => {
  const outcomes = [];
  for (const sample of corpus.samples) {
    const prediction = suggestMaterial(sample.features, corpus.samples, {
      sourceHash: sample.sourceHash,
    });
    const training = corpus.samples.filter(
      (other) => other.groupId !== sample.groupId &&
        other.sourceHash !== sample.sourceHash,
    );
    assert.deepEqual(
      prediction,
      suggestMaterial(sample.features, training),
      `automatic exclusion must equal an explicit whole-shoe holdout: ${sample.id}`,
    );
    assert.notEqual(
      prediction.status,
      'known',
      `limited appearance evidence must not become confirmed material: ${sample.id}`,
    );
    for (const evidence of prediction.evidence) {
      assert.notEqual(evidence.sourceHash, sample.sourceHash, sample.id);
      assert.notEqual(evidence.groupId, sample.groupId, sample.id);
      assert.ok(training.some((other) => other.id === evidence.sampleId), sample.id);
    }
    const expected = expectedCandidates(sample.material);
    outcomes.push({
      material: sample.material,
      status: prediction.status,
      includesExpected: prediction.candidates.some((candidate) =>
        expected.includes(candidate.material),
      ),
      topExpected: expected.includes(prediction.candidates[0]?.material),
    });
  }
  // These are observations, not an accuracy target or a passing recall claim.
  // This regression protects abstention and provenance; it does not establish
  // cross-shoe material recognition quality or physical material composition.
  context.diagnostic(JSON.stringify({
    limitation: 'Appearance candidates only; low recall is not recognition success.',
    byClass: Object.keys(expectedCounts).map((material) => {
      const rows = outcomes.filter((outcome) => outcome.material === material);
      return {
        material,
        count: rows.length,
        known: rows.filter((outcome) => outcome.status === 'known').length,
        candidateContainsVisualLabel: rows.filter((outcome) => outcome.includesExpected).length,
        topCandidateContainsVisualLabel: rows.filter((outcome) => outcome.topExpected).length,
      };
    }),
  }));
});
