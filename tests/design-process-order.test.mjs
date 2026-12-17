import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
const route = readFileSync(new URL('../app/api/design/route.ts', import.meta.url), 'utf8');

test('automatic design no longer selects a primary craft before color and supporting styles', () => {
  assert.doesNotMatch(page, /craftContractForComposition|craftContractPrompt|craftFamilyKey/);
  assert.match(page, /`视觉主导：\$\{creationMode\}\$\{visualAuthorityBrief\}`/);
  assert.match(page, /`设计范围：\$\{compositionBrief\}`/);
  assert.match(page, /制作转译=/);
  assert.match(route, /do not alter shoe construction or use generic effects as filler/);
  assert.doesNotMatch(route, /PRIMARY CRAFT CONTRACT/);
});

test('making methods are chosen by material and region after the coherent design exists', () => {
  assert.match(page, /compositionMakingTranslation\(compositionIdentity, theme\?\.name \|\| ''\)/);
  assert.match(page, /`颜色：\$\{colorBrief\}`/);
});

test('removing the craft lock does not restore generic splatter decoration', () => {
  assert.match(route, /do not alter shoe construction or use generic effects as filler/);
  assert.match(page, /只用既定配色并服务主构图/);
});
