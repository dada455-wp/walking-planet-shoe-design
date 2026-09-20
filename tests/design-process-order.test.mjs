import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
const route = readFileSync(new URL('../app/api/design/route.ts', import.meta.url), 'utf8');

test('automatic design no longer selects a primary craft before color and supporting styles', () => {
  assert.doesNotMatch(page, /craftContractForComposition|craftContractPrompt|craftFamilyKey/);
  assert.match(page, /材料边界→主风格意义→构图→配色→辅助风格→可选细节→制作转译/);
  assert.match(page, /不设全鞋统一主工艺/);
  assert.match(route, /Do not select or impose one primary craft for the whole shoe/);
  assert.doesNotMatch(route, /PRIMARY CRAFT CONTRACT/);
});

test('making methods are chosen by material and region after the coherent design exists', () => {
  assert.match(page, /先完成风格、构图、配色与主次关系/);
  assert.match(page, /compositionMakingTranslation\(compositionIdentity, theme\?\.name \|\| ''\)/);
  assert.match(page, /不从通用工艺菜单随机补效果/);
  assert.match(page, /制作方式只能实现设计，不能主导设计/);
  assert.match(route, /follow the task card's composition-specific making translation by region/);
  assert.match(route, /Do not consult a shared menu of effects/);
});

test('removing the craft lock does not restore generic splatter decoration', () => {
  assert.match(route, /Stars, starbursts, speed lines and splatter are never universal completion marks/);
  assert.match(page, /不使用跨风格通用符号菜单/);
});
