import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { designCreationMode } from '../lib/design-style-themes.ts';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('each batch mixes anchored lineage with open creative synthesis', () => {
  assert.deepEqual(Array.from({ length: 10 }, (_, index) => designCreationMode(index)), [
    'open', 'open', 'open', 'anchored', 'open',
    'open', 'open', 'open', 'anchored', 'open',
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
  assert.match(page, /开放稿只读取其消费者意义、材料经验或工艺风险/);
  assert.match(page, /不继承主形、区域分配、尺度、边缘、节奏和配色/);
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

test('multi-style color and mesh participation are executable instead of label-only permissions', () => {
  const page = read('app/page.tsx');
  const color = read('lib/color-dna.ts');
  const route = read('app/api/design/route.ts');
  assert.match(page, /多风格真实融合/);
  assert.match(page, /style\.visualLanguage/);
  assert.match(page, /style\.paletteDirection/);
  assert.match(page, /style\.craftDirection/);
  assert.match(color, /资料色是起点而不是封闭清单/);
  assert.match(color, /原鞋主色.*不得每稿都固定为最大面积背景/);
  for (const mode of ['透明色域切入', '断续色面穿行', '偏心综合色岛', '稀疏短线层', '边缘透明消散', '负形留网']) assert.match(page, new RegExp(mode));
  assert.match(page, /网面参与方案（必须可见但不能成为主画布）/);
  assert.match(route, /task card's named mesh-participation scheme is an execution requirement/i);
  assert.match(route, /Do not reduce the whole design to cage recoloring with untouched mesh/i);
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
  assert.match(route, /True open mesh and open knit keep their uploaded color and visible fibers dominant/);
  assert.match(route, /OPEN-MESH SUPPORTING-CONTINUATION LIMIT — FINAL MATERIAL PRIORITY/);
  assert.match(route, /active support surfaces rather than default blank zones/);
  assert.match(route, /never becomes a continuous replacement base/);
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
