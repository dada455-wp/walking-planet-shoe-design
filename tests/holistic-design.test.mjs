import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { designCreationMode } from '../lib/design-style-themes.ts';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('each batch mixes anchored lineage with open creative synthesis', () => {
  assert.deepEqual(Array.from({ length: 10 }, (_, index) => designCreationMode(index)), [
    'anchored', 'open', 'open', 'anchored', 'open',
    'anchored', 'open', 'open', 'anchored', 'open',
  ]);
  const page = read('app/page.tsx');
  const route = read('app/api/design/route.ts');
  assert.match(page, /创作模式=LIBRARY-RECOMBINATION/);
  assert.match(page, /创作模式=OPEN-CREATIVE-SYNTHESIS/);
  assert.match(page, /独立空间语法重新生成/);
  assert.match(page, /完成明显创意跳跃/);
  assert.match(route, /MASTER CREATIVE TASK CARD/);
  assert.match(route, /execute this card visibly/);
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

test('finished work must contain an intervention signature beyond color matching', () => {
  const page = read('app/page.tsx');
  const route = read('app/api/design/route.ts');
  for (const phrase of ['远看主亮点', '清楚辅助关系', '近看边缘', '本稿不具备纯改色资格'])
    assert.ok(page.includes(phrase), phrase);
  assert.match(route, /palette swap, ordinary panel recolor, uniform gradient, tiny accent or isolated outline is an unfinished result/i);
  assert.match(route, /hero design action.*supporting surface relationship.*close-view evidence/is);
  assert.match(route, /not a house template/i);
});

test('physical rules stay in one production boundary and do not choose creativity', () => {
  const page = read('app/page.tsx');
  const route = read('app/api/design/route.ts');
  const active = page.slice(page.indexOf('function draftSeed('), page.indexOf('async function compressImage'));
  assert.match(route, /MASTER PRODUCTION BOUNDARY — this block controls physical truth only and must not choose the design/);
  assert.match(route, /classify every visible surface once as eligible primary, material-limited support or protected/i);
  assert.match(route, /build one coherent COMPOSITION FOOTPRINT/i);
  assert.match(route, /one substantial dominant field and enough related supporting surfaces/i);
  assert.match(route, /Do not satisfy an expressive brief with a tiny accent/i);
  assert.match(route, /midsole\/cupsole side band called “鞋帮”/);
  assert.match(route, /upper-side non-metal Logos/);
  assert.match(route, /complete non-metal rubber, silicone, TPU or plastic cages and overlays/);
  assert.match(route, /Select it only when the assigned intervention uses the cage/);
  assert.match(route, /if not selected, keep the entire family original/i);
  assert.match(route, /connected cage with many strips counts as one family/);
  assert.match(route, /True open mesh and open knit keep the uploaded base hue, lightness, saturation and visible fiber distribution dominant/);
  assert.match(route, /OPEN-MESH SUPPORTING-CONTINUATION LIMIT — FINAL MATERIAL PRIORITY/);
  assert.match(route, /Do not leave an artificial blank gap solely because the material changes to mesh/);
  assert.match(route, /never the primary canvas/);
  assert.match(page, /设计者确认材质=/);
  assert.match(page, /不得用小Logo、细描边、少量喷点或几块小色块代替主设计动作/);
  assert.doesNotMatch(page, /表面优先级固定为：A鞋舌/);
  assert.doesNotMatch(route, /surfaceCompletion|surfaceRecolorPriority|COMPLETE OUTER SURFACE MAP/);
  assert.doesNotMatch(active, /COMPLETE-OUTER-SURFACE-MAP/);
});

test('old drafts keep their approved combination and expression remains subordinate', () => {
  const page = read('app/page.tsx');
  const route = read('app/api/design/route.ts');
  assert.match(page, /LIBRARY-RECOMBINATION\|OPEN-CREATIVE-SYNTHESIS\|GRADUAL-LIBRARY-EXTENSION/);
  assert.match(page, /现有稿不强制重新发明主题/);
  assert.match(page, /颜料工艺=/);
  assert.match(route, /last apply the one coordinated palette and named paint methods/i);
  assert.match(route, /Supporting styles enrich the same artwork/i);
});
