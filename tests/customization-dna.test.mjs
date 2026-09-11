import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { buildBatchCustomizationPlan, customizationDnaLibrary, customizationDnaPrompt } from '../lib/customization-dna.ts';

const cyclingRandom = () => {
  let value = 0;
  return length => value++ % length;
};

test('customization DNA covers consumer desire, distant impact and close-view identity', () => {
  assert.equal(customizationDnaLibrary.length, 10);
  for (const dna of customizationDnaLibrary) {
    const prompt = customizationDnaPrompt(dna);
    assert.match(prompt, /购买动机/);
    assert.match(prompt, /远看主焦点/);
    assert.match(prompt, /近看巧思/);
    assert.match(prompt, /品牌显眼度/);
    assert.match(prompt, /远看为什么显眼/);
    assert.match(prompt, /近看为什么专属/);
  }
});

test('five and ten design batches receive distinct customization identities', () => {
  const five = buildBatchCustomizationPlan(5, cyclingRandom());
  const ten = buildBatchCustomizationPlan(10, cyclingRandom());
  assert.equal(new Set(five.map(item => item.name)).size, 5);
  assert.equal(new Set(ten.map(item => item.name)).size, 10);
});

test('generation sends consumer desire and customization acceptance to the image model', () => {
  const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
  const route = readFileSync(new URL('../app/api/design/route.ts', import.meta.url), 'utf8');
  assert.match(page, /const customizationPlan = buildBatchCustomizationPlan\(count, randomIndex\)/);
  assert.match(page, /customizationDnaPrompt\(customization\)/);
  assert.match(page, /customizationPlan\[index\]/);
  assert.match(route, /CUSTOMER-VALUE ACCEPTANCE — FINAL CREATIVE CHECK/);
  assert.match(route, /deliberate hero feature readable at a distance/i);
  assert.match(route, /Close-view details are optional and must serve that style/i);
  assert.match(route, /large original artwork or another style-appropriate composition/i);
});

test('curated references and customer-value rule are persisted in the DNA library', () => {
  const migration = readFileSync(new URL('../drizzle/0016_v258_customer_value_customization.sql', import.meta.url), 'utf8');
  for (const id of ['ref-v258-punk-gold-showcase', 'ref-v258-punk-monochrome-handmade', 'rule-v258-customer-value-customization']) {
    assert.match(migration, new RegExp(id));
  }
  assert.match(migration, /一个远距离主焦点和一至三个近看专属细节/);
  assert.match(migration, /禁止普通换色、随机贴纸/);
  assert.match(migration, /禁止复制参考图中的奢侈品牌花纹、文字、商标与鞋底装饰/);
});

test('all DNA migrations apply and activate the V2.58 records', () => {
  const db = new DatabaseSync(':memory:');
  for (const file of readdirSync(new URL('../drizzle/', import.meta.url)).filter(name => name.endsWith('.sql')).sort()) {
    db.exec(readFileSync(new URL(`../drizzle/${file}`, import.meta.url), 'utf8'));
  }
  const records = db.prepare("SELECT id, status FROM design_library_entries WHERE id LIKE '%v258%' ORDER BY id").all()
    .map(record => ({ id: record.id, status: record.status }));
  assert.deepEqual(records, [
    { id: 'ref-v258-punk-gold-showcase', status: 'active' },
    { id: 'ref-v258-punk-monochrome-handmade', status: 'active' },
    { id: 'rule-v258-customer-value-customization', status: 'active' },
  ]);
  db.close();
});
