import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { craftContractForComposition, craftContractPrompt } from '../lib/design-craft.ts';
import { designCompositionIdentities } from '../lib/design-randomization.ts';

test('every composition method owns an explicit and distinct craft contract', () => {
  const contracts = designCompositionIdentities.map(craftContractForComposition);
  assert.equal(contracts.length, designCompositionIdentities.length);
  assert.equal(new Set(contracts.map(item => item.key)).size, designCompositionIdentities.length);
  assert.ok(contracts.every(item => item.primaryAction && item.supportAction && item.forbiddenFallback && item.symbolPolicy));
});

test('generic splatter and starbursts cannot leak into non-gesture craft families', () => {
  const byKey = new Map(designCompositionIdentities.map(item => [item.key, craftContractForComposition(item)]));
  assert.match(byKey.get('gesture-spray').primaryAction, /飞溅/);
  for (const key of ['panel-architecture', 'logo-led-identity', 'material-finish-contrast', 'directional-gradient', 'negative-space-cut', 'minimal-precision']) {
    const prompt = craftContractPrompt(byKey.get(key));
    assert.match(prompt, /禁止回退=/, key);
    assert.match(prompt, /不得从通用工艺菜单另加笔刷、泼墨、飞溅、星芒、速度线或随机符号/, key);
  }
});

test('the page applies craft after composition and no longer opens a generic technique menu', () => {
  const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
  const route = readFileSync(new URL('../app/api/design/route.ts', import.meta.url), 'utf8');
  assert.match(page, /craftContractForComposition\(compositionIdentity\)/);
  assert.match(page, /主工艺合同/);
  assert.doesNotMatch(page, /const expressionMethod = choosePaintApplicationPlan/);
  assert.match(route, /Execute only the PRIMARY CRAFT CONTRACT/);
  assert.match(route, /Stars and starbursts are not universal completion marks/);
});
