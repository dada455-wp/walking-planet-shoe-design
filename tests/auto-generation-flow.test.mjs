import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
const route = readFileSync(new URL('../app/api/design/route.ts', import.meta.url), 'utf8');

test('generation requires a designer material selection and has no automatic fallback', () => {
  assert.match(page, /if \(!selectedMaterials\.length\)/);
  assert.match(page, /const materialsForRun = selectedMaterials/);
  assert.match(page, /请先根据实鞋选择至少一种鞋面材质/);
  assert.match(page, /generateBatch\(count, uploads, materialsForRun\)/);
  assert.doesNotMatch(page, /recommendedMaterials/);
  assert.doesNotMatch(page, /recommendMaterialsFromPhotos/);
  assert.match(page, /系统不再自动代选，也不会因纹理推测拒收成稿/);
});

test('temporary service and connection failures are automatically requeued once', () => {
  assert.match(page, /const transientRecoveryAttempts = new Map/);
  assert.match(page, /failureKind === 'service_busy' \|\| failureKind === 'connection'/);
  assert.match(page, /pending\.push\(seed\)/);
  assert.match(page, /已自动放回队列错峰续跑一次/);
});

test('a restrained color or material concept is accepted without decorative filler', () => {
  assert.match(route, /Do not add unrelated filler merely to look complex/i);
  assert.match(route, /Add a graphic or symbol only when the main style and meaning call for it/i);
  assert.match(route, /expression methods chosen after the style, color and composition/i);
});
