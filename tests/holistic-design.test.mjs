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
  assert.match(page, /模式=资料重组/);
  assert.match(page, /模式=开放创作/);
  assert.match(page, /产生新的主形、空间关系和节奏/);
  assert.match(route, /MASTER DESIGN TASK/);
});

test('approved style, color, theme and references remain the foundation', () => {
  const page = read('app/page.tsx');
  const color = read('lib/color-dna.ts');
  assert.match(page, /参考=\$\{reference\.name\}/);
  assert.match(page, /只借用意义与材料经验，不沿用其版式和配色/);
  assert.match(color, /配色是完成风格意义的表现形式/);
  assert.match(color, /最终色盘必须明显服务主风格意义/);
  assert.match(color, /色数由风格意义与构图需要决定/);
  assert.doesNotMatch(page, /const conceptModes|const audienceProfiles|const symbolFamilies|const toeTreatments|const wholePanelUpperSystems|const styleSystems|const palettes/);
});

test('finished work must contain an intervention signature beyond color matching', () => {
  const page = read('app/page.tsx');
  const route = read('app/api/design/route.ts');
  for (const phrase of ['亮点必须来自风格意义形成的设计巧思', '远看有记忆点', '中距离有构图与颜色关系', '近看细节来自真实结构'])
    assert.ok(page.includes(phrase), phrase);
  assert.match(route, /a tiny accent, thin outline, cautious recolor or uniform whole-upper wash is incomplete/i);
});

test('multi-style color and mesh participation are executable instead of label-only permissions', () => {
  const page = read('app/page.tsx');
  const color = read('lib/color-dna.ts');
  const route = read('app/api/design/route.ts');
  assert.match(page, /多风格真实融合/);
  assert.match(page, /style\.visualLanguage/);
  assert.match(page, /style\.paletteDirection/);
  assert.match(page, /构图反差/);
  assert.match(page, /不提前选择工艺/);
  assert.match(color, /资料色可保留、替换、拆分、混合或扩展/);
  assert.match(color, /需协调但不固定为最大面积/);
  for (const mode of ['透明色域切入', '断续色面穿行', '偏心综合色岛', '稀疏短线层', '边缘透明消散', '负形留网']) assert.match(page, new RegExp(mode));
  assert.match(page, /网面参与方案=/);
  assert.match(route, /Apply only the task card's local translucent, broken or sparse continuation/i);
});

test('generation prompt keeps one design layer and one production boundary layer', () => {
  const page = read('app/page.tsx');
  const route = read('app/api/design/route.ts');
  assert.match(page, /const conciseMaterialRule/);
  assert.match(route, /MASTER DESIGN TASK/);
  assert.match(route, /MASTER PRODUCTION BOUNDARY/);
  assert.match(route, /IMMUTABLE UPPER-OPENING MASK — FINAL PRIORITY/);
  assert.equal(route.includes('finalProtectedAreaLock'), false);
  assert.equal(route.includes('COMPOSITION FREEDOM'), false);
  assert.equal(route.includes('CORE IMAGE BOUNDARIES'), false);
  assert.match(route, /网面参与方案.*finalOpenMeshLock/);
});

test('physical rules stay in one production boundary and do not choose creativity', () => {
  const page = read('app/page.tsx');
  const route = read('app/api/design/route.ts');
  const active = page.slice(page.indexOf('function draftSeed('), page.indexOf('async function compressImage'));
  assert.match(route, /MASTER PRODUCTION BOUNDARY/);
  assert.match(route, /the entire tongue including label, trim, edges and stitching/);
  assert.match(route, /every heel pull tab, fabric\/leather loop and rear top extension/);
  assert.match(route, /Position never changes this protection/);
  assert.match(route, /Eligible when selected by the task/);
  assert.match(route, /Execute the assigned main action at full readable scale/);
  assert.match(route, /repeated raised solid ridges, zigzags, grooves, molded bands or cage strips/);
  assert.match(route, /OPEN-MESH LIMIT/);
  assert.match(page, /设计者确认材质=/);
  assert.match(page, /这是整体设计，不是普通逐片换色/);
  assert.doesNotMatch(page, /表面优先级固定为：A鞋舌/);
  assert.doesNotMatch(route, /surfaceCompletion|surfaceRecolorPriority|COMPLETE OUTER SURFACE MAP/);
  assert.doesNotMatch(active, /COMPLETE-OUTER-SURFACE-MAP/);
});

test('old drafts keep their approved combination and expression remains subordinate', () => {
  const page = read('app/page.tsx');
  const route = read('app/api/design/route.ts');
  assert.match(page, /LIBRARY-RECOMBINATION\|OPEN-CREATIVE-SYNTHESIS\|GRADUAL-LIBRARY-EXTENSION/);
  assert.match(page, /现有稿不强制重新发明主题/);
  assert.match(page, /制作转译=/);
  assert.match(page, /任务顺序=材质边界→风格意义→构图→配色→辅助风格→可选细节→制作转译/);
});
