import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseDesignDna } from '../lib/library-dna.ts';
import { productionEligibility } from '../lib/design-direction.ts';

const entries = JSON.parse(readFileSync(new URL('../lib/curated-reference-dna-v294.json', import.meta.url), 'utf8'));
const migration = readFileSync(new URL('../drizzle/0021_v294_material_reference_dna_upgrade.sql', import.meta.url), 'utf8');
const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');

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

test('reference, composition, palette and finish roles cannot overwrite each other', () => {
  assert.match(page, /本稿批次独占构图负责空间落位，认证参考不得另起第二套构图/);
  assert.match(page, /配色只由本稿配色DNA决定/);
  assert.match(page, /辅助风格不得.*增加第二套构图或自行叠加工艺/);
  assert.match(page, /唯一表面工艺=/);
  assert.match(migration, /单一构图、单一表面工艺、独立配色/);
});
