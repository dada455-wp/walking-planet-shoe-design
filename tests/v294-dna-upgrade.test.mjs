import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseDesignDna } from '../lib/library-dna.ts';
import { productionEligibility } from '../lib/design-direction.ts';

const entries = JSON.parse(readFileSync(new URL('../lib/curated-reference-dna-v294.json', import.meta.url), 'utf8'));
const migration = readFileSync(new URL('../drizzle/0021_v294_material_reference_dna_upgrade.sql', import.meta.url), 'utf8');
const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
const color = readFileSync(new URL('../lib/color-dna.ts', import.meta.url), 'utf8');

test('the nine original 51-photo reference groups and thirteen missing sub-DNAs are complete', () => {
  assert.equal(entries.length, 22);
  assert.equal(entries.filter(entry => entry.id.startsWith('ref-v248-')).length, 9);
  assert.equal(entries.filter(entry => entry.id.startsWith('ref-v294-')).length, 13);
  for (const entry of entries) {
    assert.ok(parseDesignDna(entry.designDna), entry.name);
    assert.ok(entry.designDna.regionStrategies.length >= 3, entry.name);
    assert.equal(productionEligibility(entry).eligible, true, entry.name);
    assert.match(migration, new RegExp(entry.id));
  }
});

test('the upgraded reference set restores the previously missing visual directions', () => {
  for (const phrase of ['动漫硬边线条', '暗黑美式运动迷彩', '拖鞋宽带与EVA侧墙画布', '银色骨架旧化', '无幻彩暗黑机能', '油画抽象大色块', '稀疏留白涂鸦', '卡通涂鸦鸳鸯', '复古简约甜酷', '街头户外Logo焦点', '中底侧墙连续彩虹', '黑金高街手绘', '独立鸳鸯关系']) {
    assert.ok(entries.some(entry => entry.name.includes(phrase)), phrase);
  }
});

test('reference evidence feeds one intervention with its integrated color relationship', () => {
  assert.match(page, /单一构图=\$\{compositionIdentity\.name\}/);
  assert.match(color, /配色只由原鞋底色、认证色种与当前构图决定/);
  assert.match(page, /辅助风格：/);
  assert.match(page, /制作转译=/);
  const v311 = readFileSync(new URL('../drizzle/0038_v311_intervention_method_randomization.sql', import.meta.url), 'utf8');
  assert.match(v311, /一个主介入方法；一个远看主亮点；一个近看层级/);
});
