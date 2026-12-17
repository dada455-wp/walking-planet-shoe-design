import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { designCompositionIdentities } from '../lib/design-randomization.ts';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('visual language library contains materially different composition families', () => {
  const keys = new Set(designCompositionIdentities.map(item => item.key));
  for (const key of ['interlocking-modules', 'transparent-overlap', 'density-matrix', 'organic-network', 'shadow-relief', 'registered-echo']) assert.ok(keys.has(key), key);
  assert.ok(new Set(designCompositionIdentities.map(item => item.interventionFamily)).size >= 12);
});

test('production plan no longer offers a conditional strap path or the fixed four-technique menu', () => {
  const source = read('lib/design-direction.ts');
  assert.doesNotMatch(source, /region: '条件式前掌整体绑带'/);
  assert.doesNotMatch(source, /再用描边、留白、飞溅、笔绘或新主题图案统一线面/);
  assert.match(source, /不能成为默认四件套/);
});

test('active image boundary allows only explicit lace actions and archives old strap permissions', () => {
  const route = read('app/api/design/route.ts');
  const migration = read('drizzle/0045_v347_visual_language_and_no_straps.sql');
  assert.match(route, /LACING ACTION:/);
  assert.match(route, /only exception to the general rule that existing holes stay unchanged/);
  assert.match(route, /quick-lace mechanism/);
  assert.match(migration, /rule-v236-outer-upper-logo-toe/);
  assert.match(migration, /rule-v237-strap-eligibility/);
  assert.match(migration, /status='archived'/);
  assert.match(migration, /rule-v347-no-added-straps/);
});
