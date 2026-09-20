import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
const route = readFileSync(new URL('../app/api/design/route.ts', import.meta.url), 'utf8');

test('automatic design no longer selects a primary craft before color and supporting styles', () => {
  assert.doesNotMatch(page, /craftContractForComposition|craftContractPrompt|craftFamilyKey/);
  assert.match(page, /材质边界→风格意义→构图→配色→辅助风格→可选细节→制作转译/);
  assert.match(page, /制作转译=/);
  assert.match(route, /Gesture effects appear only when the task explicitly allows them/);
  assert.doesNotMatch(route, /PRIMARY CRAFT CONTRACT/);
});

test('making methods are chosen by material and region after the coherent design exists', () => {
  assert.match(page, /compositionMakingTranslation\(compositionIdentity, theme\?\.name \|\| ''\)/);
  assert.match(page, /任务顺序=材质边界→风格意义→构图→配色→辅助风格→可选细节→制作转译/);
});

test('removing the craft lock does not restore generic splatter decoration', () => {
  assert.match(route, /Gesture effects appear only when the task explicitly allows them/);
  assert.match(page, /只能服务主构图/);
});
