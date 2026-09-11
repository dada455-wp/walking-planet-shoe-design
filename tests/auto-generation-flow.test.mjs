import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
const route = readFileSync(new URL('../app/api/design/route.ts', import.meta.url), 'utf8');

test('generation can start with automatic material fallback and keeps manual correction optional', () => {
  assert.match(page, /const materialsForRun = selectedMaterials\.length/);
  assert.match(page, /recommendedMaterials\.length/);
  assert.match(page, /: \['composite'\]/);
  assert.match(page, /generateBatch\(count, uploads, materialsForRun\)/);
  assert.doesNotMatch(page, /请先根据原鞋照片选择至少一种鞋面材质/);
  assert.match(page, /材质、配色、构图和风格默认自动/);
});

test('temporary service and connection failures are automatically requeued once', () => {
  assert.match(page, /const transientRecoveryAttempts = new Map/);
  assert.match(page, /failureKind === 'service_busy' \|\| failureKind === 'connection'/);
  assert.match(page, /pending\.push\(seed\)/);
  assert.match(page, /已自动放回队列错峰续跑一次/);
});

test('a restrained color or material concept is accepted without decorative filler', () => {
  assert.match(route, /zero to two close-view signature details/i);
  assert.match(route, /do not reject a restrained color\/material concept/i);
  assert.match(route, /add no symbols, hand drawing, speckles or decorative marks/i);
});
