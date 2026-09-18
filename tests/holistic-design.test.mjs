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
  assert.match(route, /keeps that lineage and changes the named axis/);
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
  for (const phrase of ['清楚主色系', '综合色彩层级', '远看主亮点', 'Logo或鞋帮与整体的关系', '本稿不具备纯改色资格'])
    assert.ok(page.includes(phrase), phrase);
  assert.match(route, /color-area proportion and finish alone are insufficient/i);
  assert.match(route, /a distant signature and close-view evidence/i);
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
  assert.match(page, /实体骨架、非金属Logo、原有型号文字、品牌条纹、侧墙与其他适配实体面共同组成候选主设计面/);
  assert.match(page, /按本稿介入方法建立一个整体设计版图/);
  assert.match(page, /不能为了少改而把大图形、整片分区、跨裁片喷绘、骨架路径、Logo主导或侧墙叙事缩成小点缀/);
  assert.match(page, /表面优先级固定为：A鞋舌、鞋舌标签、鞋口包边与上沿/);
  assert.match(page, /检查缩略图和三米距离是否已有明显整体变化/);
  assert.doesNotMatch(route, /surfaceCompletion|surfaceRecolorPriority|COMPLETE OUTER SURFACE MAP/);
  assert.doesNotMatch(active, /COMPLETE-OUTER-SURFACE-MAP/);
});

test('old drafts keep their approved combination and expression remains subordinate', () => {
  const page = read('app/page.tsx');
  const route = read('app/api/design/route.ts');
  assert.match(page, /LIBRARY-RECOMBINATION\|GRADUAL-LIBRARY-EXTENSION/);
  assert.match(page, /现有稿不强制重新发明主题/);
  assert.match(page, /颜料执行工艺=/);
  assert.match(route, /Use a primary paint method plus the compatible supporting method/i);
  assert.match(route, /may not become unrelated themes/i);
});
