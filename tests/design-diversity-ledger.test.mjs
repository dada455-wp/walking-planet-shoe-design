import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('diversity ledger records successful selections but never narrows new generation', () => {
  const migration = readFileSync(new URL('../drizzle/0048_v359_diversity_ledger.sql', import.meta.url), 'utf8');
  const route = readFileSync(new URL('../app/api/diversity/route.ts', import.meta.url), 'utf8');
  const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
  assert.match(migration, /CREATE TABLE `design_diversity_usage`/);
  assert.match(migration, /PRIMARY KEY \(`account_id`,`dimension`,`value_key`\)/);
  assert.match(route, /requireInternalUser/);
  assert.match(route, /use_count=design_diversity_usage\.use_count\+1/);
  assert.doesNotMatch(page, /loadDiversityUsage\(\)/);
  assert.doesNotMatch(page, /completedBatchAvoid|previousAvoid|recentlyUsedColor/);
  const recordAt = page.indexOf('void recordDiversityUsage([');
  const generateAt = page.indexOf('let image = await callDesignApiWithGeometry');
  assert.ok(recordAt > generateAt);
  assert.ok(recordAt > page.indexOf("runStateRef.current === 'ended'"));
  assert.match(page, /Recent saved palette evidence applies only a bounded soft reuse cost/);
  assert.match(page, /oldHash !== targetOriginalHash/);
  assert.doesNotMatch(page, /excludedSourceKeys:.*recent|excludedFamilyKeys:.*recent/);
  assert.doesNotMatch(page, /\|batch-\$\{batch\}\|slot-/);
  assert.match(page, /compositionKey\?\.split\('::'\)\[0\]/);
});
