import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../app/design-revision.css', import.meta.url), 'utf8');
const log = readFileSync(new URL('../DEVELOPMENT_LOG.md', import.meta.url), 'utf8');

test('right panel offers a separate master-draft revision before angle repair', () => {
  assert.match(page, /修改当前设计稿/);
  assert.match(page, /按修改要求重新生成/);
  assert.match(page, /redesignMaster\(RESTORE_TONGUE_COLLAR_PROMPT\)/);
  assert.ok(page.indexOf('修改当前设计稿') < page.indexOf('五角度成品重新生成与返修'));
  assert.match(page, /planDesignImages\('redesign', source\.originals, undefined, currentFile, 'left_outer'\)/);
});

test('master revision preserves its source and initializes a fresh five-view branch', () => {
  assert.match(page, /setDrafts\(current => \[nextDraft, \.\.\.current\]\)/);
  assert.match(page, /views: \[image, \.\.\.Array\(4\)\]/);
  assert.match(page, /viewStatus: \['ready', \.\.\.Array\(4\)\.fill\('waiting'\)\]/);
  assert.match(page, /boundaryChecks: Array\(5\)\.fill\('pending'\)/);
  assert.match(page, /原稿未覆盖/);
});

test('left-inner uses the upload unless approved toe, heel or strap continuity must continue', () => {
  assert.match(page, /needsLeftInner = leftInnerNeedsRendering\(draft\.dna\)/);
  assert.match(page, /finishedViews\[index\]\.id === 'left_inner' && !needsLeftInner/);
  assert.match(page, /fileToDataUrl\(original\.file\)/);
  assert.match(page, /leftInnerMode: 'original'/);
  assert.match(page, /leftInnerMode: index === 1 \? 'generated'/);
  assert.match(page, /index === 1 && d\.leftInnerMode !== 'generated'/);
});

test('top view runs before heel and 45 degree views and retries one temporary failure', () => {
  assert.match(page, /const missing = \[1, 4, 2, 3\]\.filter/);
  assert.match(page, /const attempts = index === 4 \? 2 : 1/);
  assert.match(page, /俯视图第一次未完成，正在自动重试/);
  assert.match(page, /index === 4 && attempt === 0/);
  assert.match(page, /超过 15 分钟\|已停止等待/);
});

test('visible recovery preset and release log name every newly protected edge', () => {
  for (const text of ['整片鞋舌', '鞋口包边/滚边', '靠近内里的上沿']) {
    assert.match(page, new RegExp(text.replace('/', '\\/')));
    assert.match(log, new RegExp(text.replace('/', '\\/')));
  }
  assert.match(css, /\.sf4-master-revision/);
  assert.match(css, /font-size:14px/);
});

test('slow image generation waits long enough and gives visible feedback', () => {
  assert.match(page, /CLIENT_DESIGN_TIMEOUT_MS = 16 \* 60 \* 1000/);
  for (const phrase of ['慢速模型可能需要 3–15 分钟', '请保持页面打开', '网站会持续等待最多 15 分钟', '生成中 · 最长等待 15 分钟']) assert.ok(page.includes(phrase), phrase);
  assert.match(log, /慢速生图延长等待与状态反馈/);
});

test('slow generation bypasses the Sites request limit and reports elapsed time', () => {
  assert.match(page, /transport', 'prepare-direct'/);
  assert.match(page, /await fetch\(prepared\.endpoint/);
  assert.match(page, /soleform-design-progress/);
  assert.match(page, /已等待 \$\{Math\.floor\(\(Date\.now\(\) - startedAt\) \/ 1000\)\} 秒/);
  assert.match(page, /图片服务未开放浏览器直连，已切换网站转发/);
  assert.match(page, /第 \$\{attempt \+ 1\} 次未完成，正在自动续跑/);
});

test('design recovery vault persists images, originals and interrupted task state', () => {
  assert.match(page, /indexedDB\.open\(RECOVERY_DB, 1\)/);
  assert.match(page, /objectStore\(RECOVERY_STORE\)\.put\(workspace, userId\)/);
  assert.match(page, /drafts,/);
  assert.match(page, /uploads: uploads\.map/);
  assert.match(page, /status: wasInterrupted \? 'error'/);
  assert.match(page, /URL\.createObjectURL\(item\.file\)/);
  assert.match(page, /window\.addEventListener\('pagehide', flushRecovery\)/);
  assert.match(page, /recoverySafeImage\(await requestDirect\(attempt\)\)/);
  assert.match(page, /return fileToDataUrl\(await response\.blob\(\)\)/);
  assert.match(page, /已从设计保险箱恢复/);
  assert.match(page, /任务已存入设计保险箱/);
});

test('finished views can regenerate selected derived angles without a repair prompt', () => {
  assert.match(page, /async function regenerateViews\(indices: number\[\] = picks\)/);
  assert.match(page, /index > 0/);
  assert.match(page, /index !== 1 \|\| d\.leftInnerMode === 'generated'/);
  assert.match(page, /planDesignImages\('view', d\.originals, masterFile, undefined, target\)/);
  assert.match(page, /regenerate-\$\{target\}-\$\{attempt\}-\$\{creativeNonce\(\)\}/);
  assert.match(page, /boundaryChecks: resetBoundaryChecks\(item\.boundaryChecks, index\)/);
  assert.match(page, /重新生成所选角度/);
  assert.match(page, /无需填写返修要求/);
  assert.match(page, /未选角度保持不变/);
  assert.match(page, /geometryCorrection = error\.correction/);
  assert.match(page, /正在按原图画布自动纠正/);
  assert.match(page, /轮廓重合 \$\{overlap\}%/);
});
