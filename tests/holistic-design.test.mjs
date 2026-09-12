import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('draft generation uses one emergent creative chain instead of a closed DNA template', () => {
  const page = read('app/page.tsx');
  const route = read('app/api/design/route.ts');
  assert.match(page, /创作链=EMERGENT-CREATIVE-CHAIN/);
  assert.match(page, /风格种子=/);
  assert.match(page, /配色种子=/);
  assert.match(page, /本稿只采用一个演化方向/);
  assert.match(page, /推导一个新的子主题、构图关系或颜色关系/);
  assert.match(route, /creative seeds, not as a closed DNA template/);
  assert.match(route, /Derive a new subtheme, composition or color relationship/);
  assert.doesNotMatch(page, /inferDesignExecutionProfile|designExecutionPrompt|customizationDnaPrompt/);
});

test('style, color and reference records are foundations rather than parent templates', () => {
  const page = read('app/page.tsx');
  const color = read('lib/color-dna.ts');
  assert.match(page, /只借用一项/);
  assert.match(page, /不继承参考的整套模板、配色或符号/);
  assert.match(color, /不是固定色卡或逐项落位模板/);
  assert.match(color, /自行改变主辅比例、推导综合色、交换明暗角色或重新分配落位/);
  assert.doesNotMatch(page, /const conceptModes|const audienceProfiles|const symbolFamilies|const toeTreatments|const wholePanelUpperSystems|const styleSystems|const palettes/);
});

test('physical rules exist once as a production boundary and do not choose the design', () => {
  const page = read('app/page.tsx');
  const route = read('app/api/design/route.ts');
  const active = page.slice(page.indexOf('function draftSeed('), page.indexOf('async function compressImage'));
  assert.match(route, /MASTER PRODUCTION BOUNDARY — this block controls physical truth only and must not choose the design/);
  assert.match(route, /classify every visible surface once as editable solid, material-limited or protected/i);
  assert.match(route, /Shoe height and side-band thickness change emphasis only, never editable eligibility/);
  assert.match(route, /midsole\/cupsole side band called “鞋帮”/);
  assert.match(route, /upper-side non-metal Logos/);
  assert.match(route, /complete non-metal rubber, silicone, TPU or plastic cages and overlays/);
  assert.match(route, /split and register artwork across gaps without filling or bridging voids/);
  assert.match(route, /toe-to-heel and upper-to-sidewall check/);
  assert.doesNotMatch(route, /surfaceCompletion|surfaceRecolorPriority|COMPLETE OUTER SURFACE MAP/);
  assert.doesNotMatch(active, /COMPLETE-OUTER-SURFACE-MAP/);
});

test('old drafts receive the emergent chain without another surface-rule copy', () => {
  const page = read('app/page.tsx');
  assert.match(page, /if \(\/EMERGENT-CREATIVE-CHAIN\/\.test\(saved\)\) return saved/);
  assert.match(page, /不要把旧 DNA 当作必须复刻的母版/);
  assert.match(page, /每稿只选择一个最有效的演化方向/);
  assert.doesNotMatch(page, /if \(\/COMPLETE-OUTER-SURFACE-MAP\/\.test\(saved\)\)/);
});

test('expression remains subordinate and unrelated filler is rejected', () => {
  const page = read('app/page.tsx');
  const route = read('app/api/design/route.ts');
  assert.match(page, /表达方式候选=/);
  assert.match(page, /只在整体设计确定后选择最合适的方式实现/);
  assert.match(route, /add unrelated filler merely to look complex/i);
  assert.match(route, /Expression methods are selected only after the design exists/);
});
