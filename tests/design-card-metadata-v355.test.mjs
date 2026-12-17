import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
const cardStart = page.indexOf('<div className="sf4-design-identity">');
const cardEnd = page.indexOf('</div>', cardStart);
const card = page.slice(cardStart, cardEnd);

test('design card shows only name, style and color relationship', () => {
  assert.ok(cardStart >= 0 && cardEnd > cardStart);
  assert.match(card, /<span>设计名称<\/span>/);
  assert.match(card, /<span>设计风格<\/span>/);
  assert.match(card, /<span>配色关系<\/span>/);
  assert.doesNotMatch(card, /主设计区|整鞋关系|构图身份|配色色系/);
});

test('color relationship display strips legacy source and timestamp details', () => {
  assert.match(page, /colorRelationFamilies\.find\(relation => relation\.key === item\.colorRelationKey\)\?\.name/);
  assert.match(page, /item\.designPalette\?\.split/);
});
