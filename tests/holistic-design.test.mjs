import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { designCreationMode } from '../lib/design-style-themes.ts';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('certified designs lead each batch and exploration grows gradually', () => {
  assert.deepEqual(Array.from({ length: 10 }, (_, index) => designCreationMode(index)), [
    'certified', 'certified', 'certified', 'certified', 'gradual',
    'certified', 'certified', 'certified', 'certified', 'gradual',
  ]);
  const page = read('app/page.tsx');
  const route = read('app/api/design/route.ts');
  assert.match(page, /创作模式=LIBRARY-RECOMBINATION/);
  assert.match(page, /创作模式=GRADUAL-LIBRARY-EXTENSION/);
  assert.match(page, /可交叉重组的独立种子/);
  assert.match(page, /渐进变化一次/);
  assert.match(route, /LIBRARY-GROUNDED DESIGN BRIEF/);
  assert.match(route, /change only the one named axis/);
});

test('approved style, color, theme and references remain the foundation', () => {
  const page = read('app/page.tsx');
  const color = read('lib/color-dna.ts');
  assert.match(page, /认证参考=/);
  assert.match(page, /只提取其中与.*相关的主形、尺度、边缘、疏密、材料关系或文化意义/);
  assert.match(color, /配色是风格落地的第一视觉层/);
  assert.match(color, /最终颜色、比例和落位必须共同强化主风格、辅助风格与目标情绪/);
  assert.match(color, /GRADUAL-LIBRARY-EXTENSION/);
  assert.doesNotMatch(page, /const conceptModes|const audienceProfiles|const symbolFamilies|const toeTreatments|const wholePanelUpperSystems|const styleSystems|const palettes/);
});

test('finished work must contain design structure beyond color matching', () => {
  const page = read('app/page.tsx');
  const route = read('app/api/design/route.ts');
  for (const phrase of ['清楚主色系', '综合色彩层级', '至少一处辅助呼应', 'Logo 或鞋帮与整体的设计关系', '完整配色、色面比例、边界、留白和材质光泽可以独立完成设计'])
    assert.ok(page.includes(phrase), phrase);
  assert.match(route, /A complete design may be resolved through color-area proportion, exact boundaries, negative space, finish and Logo relationship without any symbol/i);
  assert.match(route, /a clear primary field, a secondary response, an integrated Logo or sidewall relationship and close-view hierarchy/i);
});

test('physical rules stay in one production boundary and do not choose creativity', () => {
  const page = read('app/page.tsx');
  const route = read('app/api/design/route.ts');
  const active = page.slice(page.indexOf('function draftSeed('), page.indexOf('async function compressImage'));
  assert.match(route, /MASTER PRODUCTION BOUNDARY — this block controls physical truth only and must not choose the design/);
  assert.match(route, /classify every visible surface once as editable solid, material-limited or protected/i);
  assert.match(route, /Shoe height and side-band thickness change emphasis only, never editable eligibility/);
  assert.match(route, /midsole\/cupsole side band called “鞋帮”/);
  assert.match(route, /upper-side non-metal Logos/);
  assert.match(route, /complete non-metal rubber, silicone, TPU or plastic cages and overlays/);
  assert.match(route, /connected structural cage\/exoskeleton family/);
  assert.match(route, /never eligible for the intentionally-integrated-neutral exception/);
  assert.match(route, /connected cage with many strips counts as one family/);
  assert.match(route, /True open mesh and open knit keep the uploaded base hue, lightness, saturation and overall color distribution/);
  assert.match(route, /OPEN-MESH BASE-COLOR LOCK — FINAL MATERIAL PRIORITY/);
  assert.match(page, /全部相连条带按一组完整可设计表面计算/);
  assert.match(page, /不能成为整组原色留白/);
  assert.match(page, /表面优先级固定为：A保护区完全复制原图/);
  assert.match(page, /开放网面是否整体偏色/);
  assert.doesNotMatch(route, /surfaceCompletion|surfaceRecolorPriority|COMPLETE OUTER SURFACE MAP/);
  assert.doesNotMatch(active, /COMPLETE-OUTER-SURFACE-MAP/);
});

test('old drafts keep their approved combination and expression remains subordinate', () => {
  const page = read('app/page.tsx');
  const route = read('app/api/design/route.ts');
  assert.match(page, /LIBRARY-RECOMBINATION\|GRADUAL-LIBRARY-EXTENSION/);
  assert.match(page, /现有稿不强制重新发明主题/);
  assert.match(page, /颜料执行工艺=/);
  assert.match(route, /Expression methods are selected only after the design exists/);
  assert.match(route, /add unrelated filler merely to look complex/i);
});
