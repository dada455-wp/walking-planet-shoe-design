import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const page = read('app/page.tsx');
const route = read('app/api/design/route.ts');

test('active master generation sends an available library design image as visual evidence', () => {
  assert.match(page, /entry\?\.imageKey \|\| entry\?\.analysis\?\.designKeys\?\.\[0\]/);
  assert.match(page, /referenceImageKey = referenceLeads \? visualReferenceKey\(reference\) : undefined/);
  assert.match(page, /libraryReferenceToFile\(seed\.referenceImageKey/);
  assert.match(page, /planDesignImages\('master', seed\.originals, undefined, undefined, 'left_outer', undefined, designReference\)/);
});

test('visual reference transfers expression while the original remains the only canvas', () => {
  assert.match(route, /DESIGN_REFERENCE is present, inspect it visually before rendering/);
  assert.match(route, /never a second canvas/);
  assert.match(route, /painting, pattern, distress, collage, illustration or a large graphic/);
  assert.match(route, /preserve the selected relation at a clearly readable scale instead of reducing it to generic recoloring, piping or a few lines/);
  assert.match(route, /ORIGINAL_LEFT_OUTER is the only canvas/);
  assert.match(page, /从形态、尺度、方向、疏密、边缘或连续关系中选一种/);
  assert.match(page, /不复制它的鞋型、落位、覆盖、配色或工艺/);
});
