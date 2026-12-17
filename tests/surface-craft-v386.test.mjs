import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildBatchSurfaceCraftPlan, surfaceCraftLanguages, surfaceCraftPrompt } from '../lib/surface-craft-language.ts';
import { designCompositionIdentities } from '../lib/design-randomization.ts';

const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');

test('surface craft is an independent, composition-compatible design axis', () => {
  assert.ok(surfaceCraftLanguages.length >= 10);
  const compositions = Array.from({ length: 24 }, (_, index) => designCompositionIdentities[index % designCompositionIdentities.length]);
  const plan = buildBatchSurfaceCraftPlan(compositions.length, compositions, length => (length - 1));
  assert.equal(plan.length, compositions.length);
  assert.ok(plan.every((craft, index) => craft.compatible.includes(compositions[index].key.split('::')[0])));
  assert.ok(new Set(plan.map(item => item.key)).size >= 6);
  assert.ok(plan.every(craft => /不得扩大设计区域/.test(surfaceCraftPrompt(craft))));
});

test('genome and task card derive craft and coverage from a coherent hypothesis', () => {
  assert.match(page, /const candidateSurfaceCrafts = coherentCandidates.map/);
  assert.match(page, /coherentCandidates\[genome.index\]\.hypothesis/);
  assert.doesNotMatch(page, /referenceLedSurfaceCraft/);
  assert.match(page, /makingKey: candidateSurfaceCrafts\[index\]\?\.key/);
  assert.match(page, /coverageKey: candidateOpportunities\[index\]\?\.coverageMode/);
  assert.match(page, /`工艺：\$\{surfaceCraftPrompt\(surfaceCraft\)\}/);
});
