import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const client = readFileSync(new URL('../lib/library-client.ts', import.meta.url), 'utf8');
const dna = readFileSync(new URL('../lib/design-dna.ts', import.meta.url), 'utf8');
const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');

test('tall reference boards preserve useful width and split into proportional panels', () => {
  assert.match(client, /1536 \/ bitmap\.width/);
  assert.match(client, /12000 \/ bitmap\.height/);
  assert.match(client, /analysisFrames\(bitmap, viewId\)/);
  assert.match(client, /bitmap\.height \/ bitmap\.width < 1\.8/);
  assert.match(client, /const fit = Math\.min\(width \/ frame\.width, height \/ frame\.height\)/);
  assert.doesNotMatch(client, /1536 \/ Math\.max\(bitmap\.width, bitmap\.height\)/);
});

test('library analysis aggregates all panels and carries cross-view evidence into DNA', () => {
  assert.match(client, /aggregateRegions/);
  assert.match(client, /sourceImageCount/);
  assert.match(dna, /已拆分并保持比例分析/);
  assert.match(dna, /外侧主叙事/);
  assert.match(page, /referenceRegions/);
  assert.match(page, /只提供一种可迁移可能性/);
});
