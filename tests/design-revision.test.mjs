import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import {compileFunction} from 'node:vm';
import { executeViewRequest } from './helpers/view-request-fixture.mjs';

const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../app/design-revision.css', import.meta.url), 'utf8');
const workflowCss = readFileSync(new URL('../app/workflow-v4.css', import.meta.url), 'utf8');
const log = readFileSync(new URL('../DEVELOPMENT_LOG.md', import.meta.url), 'utf8');

test('compatible old designs upgrade in place while ambiguous right-outer drafts stay blocked', () => {
  assert.match(page, /async function upgradeFiveViewDraft/);
  assert.match(page, /canUpgradeFiveViewDraft\(source\.viewVersion, source\.originals\)/);
  assert.match(page, /views: \[source\.imageUrl \|\| source\.views\[0\], undefined, undefined, undefined, undefined\]/);
  assert.match(page, /旧派生角度已清除，左外侧主图与原始五视图保留/);
  assert.match(page, /无法确认第二张是左内侧还是右外侧/);
  assert.match(page, /2400 \/ Math\.max\(bitmap\.width, bitmap\.height\)/);
  assert.match(page, /0\.92/);
  assert.match(log, /V3\.82/);
});

test('every selected five-view revision replaces the image in its existing draft and slot', () => {
  assert.match(page, /async function revise\([\s\S]*targetDraft: Draft \| undefined = d/);
  assert.match(page, /workingViews\[index\] = image/);
  assert.match(page, /views\[index\] = image/);
  assert.match(page, /imageUrl: index === 0 \? image : item\.imageUrl/);
  assert.match(page, /所选图片已在原位置更新并替换修改前图片，没有新增设计稿/);
  assert.match(page, /按要求返修并替换当前图/);
  assert.doesNotMatch(page, /setDrafts\(current => \[nextDraft, \.\.\.current\]\)/);
});

test('each design card can revise only its own left-outer master in place', () => {
  assert.match(page, /修改本款设计稿/);
  assert.match(page, /draftRevisionPrompts\[item\.id\]/);
  assert.match(page, /revise\(\[0\], draftRevisionPrompts\[item\.id\], item, 'card'\)/);
  assert.match(page, /只修改这款左外侧主图并在原位置替换/);
});

test('compact cards zoom the master while a separate button opens finished views', () => {
  assert.match(page, /onClick=\{\(\) => selectDraft\(item\.id\)\}/);
  assert.match(page, /setZoom\(\{ src: item\.imageUrl!, label: `\$\{item\.name\} · 左外侧` \}\)/);
  assert.match(page, /className="sf4-card-view-button" type="button" disabled=\{!item\.imageUrl\}/);
  assert.match(page, /selectDraft\(item\.id\); setCenterTab\('views'\)/);
  assert.match(page, /点击主图放大检查/);
  assert.match(page, /className="sf4-card-revise" onClick=\{\(event\) => event\.stopPropagation\(\)\}/);
  assert.doesNotMatch(page, /className="sf4-card-views-grid"/);
  assert.match(workflowCss, /\.sf4-grid\{grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
  assert.doesNotMatch(workflowCss, /\/\* V3\.32 — each design card owns and displays its full view set \*\//);
});

test('finished images support visible single and selected-only downloads', () => {
  assert.match(page, /下载此图/);
  assert.match(page, /async function downloadSelectedViews\(\)/);
  assert.match(page, /selected\.map\(async \(index\)/);
  assert.match(page, /下载所选图片/);
  assert.doesNotMatch(page, /选择位置下载全部/);
  assert.doesNotMatch(page, /onClick=\{\(\) => void downloadSet\(\)\}/);
  assert.doesNotMatch(page, />\s*新建项目\s*</);
  assert.match(page, /availableViewIndexes = providedViewIndexes\(d\)/);
  assert.match(page, /filter\(item => availableViewIndexes\.includes\(item\.index\)\)/);
  assert.match(page, /completeViews === expectedViewCount/);
  assert.match(page, /一次选择 4 或 5 张/);
});

test('wrong derived views can be deleted alone and regenerated without deleting other designs', () => {
  assert.match(page, /function deleteFinishedViews\(indices: number\[\] = picks\)/);
  assert.match(page, /index > 0/);
  assert.match(page, /views\[index\] = undefined/);
  assert.match(page, /state\[index\] = 'waiting'/);
  assert.match(page, /boundaryChecks\[index\] = 'pending'/);
  assert.match(page, /const cascade = selected\.includes\(1\)/);
  assert.match(page, /setPicks\(cascade\)/);
  assert.match(page, /依赖它的后跟、45°和俯视图也已清除/);
  assert.match(page, /删除此角度/);
  assert.match(page, /删除所选错误角度/);
  assert.match(page, /已删除或生成错误的衍生角度也能重新生成并补回原位置/);
  assert.match(page, /disabled=\{!regenerativePicks\.length\}/);
  assert.doesNotMatch(page, /disabled=\{\(index === 1 && d\.leftInnerMode !== 'generated'\) \|\| !d\.views\[index\]/);
});

test('tongue and collar recovery also updates the current left-outer slot in place', () => {
  assert.match(page, /revise\(\[0\], RESTORE_TONGUE_COLLAR_PROMPT\)/);
  assert.match(page, /protectedAreaRestore \? 'restore_protected' as const : 'modify' as const/);
  assert.match(page, /protectedAreaRestore \? undefined : await dataUrlToFile/);
  assert.match(page, /恢复鞋舌、鞋口领口皮片、拉环、快速鞋带、内里和接地外底/);
  assert.match(page, /普通鞋带、独立后跟裁片及其他设计保持当前稿/);
  assert.match(page, /恢复鞋舌与领口皮片/);
  assert.match(page, /不新增修改稿/);
  assert.match(page, /只更新当前稿的左外侧原位置/);
});

test('left-inner always inspects the master while preserving the medial middle', () => {
  assert.match(page, /needsLeftInner = leftInnerNeedsRendering\(draft\.dna\)/);
  assert.doesNotMatch(page, /finishedViews\[index\]\.id === 'left_inner' && !needsLeftInner/);
  assert.match(page, /mode: 'view',[\s\S]{0,180}styleDirective: '',[\s\S]{0,80}dna: ''/);
  assert.match(page, /leftInnerMode: index === 1 \? 'generated'/);
  assert.doesNotMatch(page, /index === 1 && d\.leftInnerMode !== 'generated'/);
});

test('each draft exposes a saved mirrored-inner option and invalidates dependent views when changed', () => {
  assert.match(page, /type InnerDesignMode = 'mirror_outer' \| 'end_wrap_only'/);
  assert.match(page, /左内侧与左外侧同设计（镜像）/);
  assert.match(page, /setInnerDesignMode\(item\.id, event\.target\.checked \? 'mirror_outer' : 'end_wrap_only'\)/);
  assert.match(page, /for \(const index of \[1, 2, 3, 4\]\)/);
  assert.match(page, /innerDesignMode: draftInnerPolicy\(draft\)/);
  assert.match(page, /两张照片同向也不互换结构/);
});

test('derived views start only on demand and run with a bounded worker pool', () => {
  assert.match(page, /const missing = \[1, 4, 2, 3\]\.filter/);
  assert.match(page, /await generateView\(1\)/);
  assert.match(page, /const designedInnerFile = innerImage/);
  assert.match(page, /const viewQueue = missing\.filter/);
  assert.match(page, /const viewWorkers = Math\.min\(viewQueue\.length, localRelaySerial \? 1 : 2\)/);
  assert.match(page, /Array\.from\(\{ length: viewWorkers \}, \(\) => viewWorker\(\)\)/);
  assert.match(page, /其余角度.*最多两张同时生成/);
  assert.match(page, /已暂停后跟、45°[与和]俯视图/);
  assert.match(page, /生成 \/ 继续五视图/);
  assert.doesNotMatch(page, /const attempts = index === 4 \? 2 : 1/);
  assert.doesNotMatch(page, /QUALITY_AUTO_RETRY_MAX_MS/);
  assert.match(page, /超过 16 分钟/);
  assert.doesNotMatch(page, /assertVisibleTopTransfer\(files\[originalIndex\], image\)/);
  assert.doesNotMatch(page, /TopViewDesignTransferError/);
  assert.match(page, /正在按上传原图的角度和比例自动纠正一次/);
});

test('post-generation quality retries only exact duplicates once', () => {
  assert.doesNotMatch(page, /QualityAttemptBudget/);
  assert.doesNotMatch(page, /PRIOR ATTEMPT REJECTED/);
  assert.match(page, /const image = await callDesignApi\(fields, files\)/);
  assert.match(page, /return image/);
  assert.match(page, /EXACT IMAGE DUPLICATE/);
  assert.doesNotMatch(page, /REJECTED QUALITY ATTEMPT|REJECTED COMPOSITION DUPLICATE|REJECTED COLOR-FAMILY DUPLICATE/);
  assert.doesNotMatch(page, /DIVERSITY RETRY|visuallyRepeated|colorRepeated/);
  assert.match(page, /if \(exactRepeated\)/);
  assert.match(page, /完全重复图片的单次重生未返回/);
});

test('visible recovery preset and release log name every newly protected edge', () => {
  for (const text of ['整片鞋舌', '鞋口包边/滚边', '靠近内里的上沿', '整块领口皮片']) {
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
  assert.match(page, /QUICK_RELAY_RETRY_MAX_MS = 45 \* 1000/);
  assert.match(page, /正在进行唯一一次快速续跑/);
  assert.match(page, /为避免再次长时间等待，系统没有自动重试/);
});

test('provider pressure is staggered and failures explain their actual stage', () => {
  assert.match(page, /开发日志 <span>\{developmentLog\[0\]\?\.version\}<\/span>/);
  assert.doesNotMatch(page, /开发日志 <span>V\d/);
  assert.match(page, /RELAY_PRESSURE_COOLDOWN_MS = 30 \* 1000/);
  assert.match(page, /RELAY_PRESSURE_STAGGER_MS = 12 \* 1000/);
  assert.match(page, /noteRelayPressure\(response\.status, response\)/);
  assert.match(page, /await waitForRelayPressure\(fields\)/);
  assert.match(page, /图片服务刚出现拥堵，本稿自动错峰等待/);
  assert.match(page, /图片服务拥堵／限流/);
  assert.match(page, /成图已返回，但质量检查退回/);
  assert.match(page, /failureMessage: text/);
  assert.match(page, /resolveDesignRulePolicy\(entries, 'generate'\)/);
  assert.match(page, /runtimeDesignDna\(draft\.dna, libraryEntries\)/);
  assert.match(page, /runtimeDesignDna\(seed\.dna, freshLibrary\)/);
  assert.match(log, /历史发布规则以十几条启用记录重复拼入每款 Design DNA/);
});

test('material fidelity is selected by the designer without pixel-based rejection', () => {
  assert.doesNotMatch(page, /assertPorousMaterialFidelity/);
  assert.doesNotMatch(page, /PorousMaterialRecolorError/);
  assert.match(page, /请先根据实鞋选择至少一种鞋面材质/);
  assert.match(page, /任何品牌的快速鞋带、细绳锁扣、弹性速系与旋钮钢索系统都保持上传原样/);
});

test('design recovery vault persists images, originals and interrupted task state', () => {
  assert.match(page, /indexedDB\.open\(RECOVERY_DB, 1\)/);
  assert.match(page, /objectStore\(RECOVERY_STORE\)\.put\(workspace, userId\)/);
  assert.match(page, /drafts,/);
  assert.match(page, /uploads: uploads\.map/);
  assert.match(page, /status: wasInterrupted \? 'error'/);
  assert.match(page, /URL\.createObjectURL\(item\.file\)/);
  assert.match(page, /window\.addEventListener\('pagehide', flushRecovery\)/);
  assert.match(page, /document\.addEventListener\('visibilitychange', flushWhenHidden\)/);
  assert.match(page, /recoverySaveTimer\.current = setTimeout/);
  assert.match(page, /async function updateDraftDurably/);
  assert.ok((page.match(/await updateDraftDurably\(/g) || []).length >= 5);
  assert.match(page, /setDrafts\(\[\.\.\.next\]\)/);
  assert.match(page, /void queueRecoveryWrite\(workspace\)/);
  assert.match(page, /recoveryWritePending\.current = workspace/);
  assert.match(page, /recoverySafeImage\(await requestDirect\(attempt\)\)/);
  assert.match(page, /return fileToDataUrl\(await response\.blob\(\)\)/);
  assert.match(page, /已从设计保险箱恢复/);
  assert.match(page, /任务已存入设计保险箱/);
  assert.match(page, /saved\.version !== 1 && saved\.version !== 2 && saved\.version !== 3/);
  assert.match(page, /version: 3,/);
});

test('recovery shows drafts without uploads and only manually appends other vaults', () => {
  assert.match(page, /readOtherRecoveryWorkspaces\(account\.id\)/);
  assert.match(page, /openCursor\(\)/);
  assert.match(page, /storageKey !== userId/);
  assert.match(page, /!ready && drafts\.length === 0/);
  assert.match(page, /已恢复 \{drafts\.length\} 款设计稿/);
  assert.match(page, /onClick=\{\(\) => void appendOtherRecovery\(storageKey\)\}/);
  assert.match(page, /const merged = \[\.\.\.current, \.\.\.uniqueImported\]/);
  assert.match(page, /原保险箱记录均已保留/);
  assert.match(page, /await writeRecoveryWorkspace\(account\.id, workspace\)/);
});

test('finished views can regenerate selected derived angles without a repair prompt', () => {
  assert.match(page, /async function regenerateViews\(indices: number\[\] = picks\)/);
  assert.match(page, /index > 0/);
  assert.doesNotMatch(page, /index !== 1 \|\| d\.leftInnerMode === 'generated'/);
  assert.match(page, /const needsInnerFirst = requested\.some/);
  assert.match(page, /\.\.\.\(needsInnerFirst \? \[1\] : \[\]\)/);
  assert.match(page, /左内侧定格主稿仍在生成/);
  assert.match(page, /planDesignImages\('view', d\.originals, masterFile, undefined, target, \['pair_heels', 'pair_45', 'pair_top'\]\.includes\(target\) \? designedInnerFile : undefined\)/);
  assert.match(page, /designedInnerFile = await dataUrlToFile\(image/);
  assert.match(page, /regenerate-\$\{target\}-\$\{creativeNonce\(\)\}/);
  assert.match(page, /boundaryChecks: resetBoundaryChecks\(item\.boundaryChecks, index\)/);
  assert.match(page, /重新生成所选角度/);
  assert.match(page, /无需填写返修要求/);
  assert.match(page, /未选角度保持不变/);
  assert.match(page, /geometryCorrection: error\.correction/);
  assert.match(page, /正在按上传原图的角度和比例自动纠正一次/);
  assert.match(page, /自动比例纠正仍未通过/);
  assert.match(page, /不把改动鞋型的结果标记为完成/);
  assert.match(page, /轮廓重合 \$\{overlap\}%/);
});

test('changing either fixed side master invalidates every dependent view', () => {
  assert.match(page, /let outerMasterChanged = false/);
  assert.match(page, /let innerMasterChanged = false/);
  assert.match(page, /const firstDependent = outerMasterChanged \? 1 : 2/);
  assert.match(page, /views\[index\] = undefined/);
  assert.match(page, /左外侧主稿已原位更新；左内侧、后跟、45°和俯视图已清除/);
  assert.match(page, /左内侧定格主稿已原位更新；后跟、45°和俯视图已清除/);
});

test('master and derived generation keep every existing Logo visibly present', async () => {
  for (const target of ['left_outer', 'left_inner', 'pair_heels', 'pair_45', 'pair_top']) {
    for (const mode of ['view', 'modify', 'repair']) {
      const sent = await executeViewRequest({target, mode});
      assert.equal(sent.files.at(-1).name, 'detail-board.png');
      assert.equal(sent.roles.at(-1), 'TARGET_ORIGINAL_DETAIL_BOARD');
      assert.match(sent.prompt, /Inventory every original small mark, wordmark, seam and mesh-window boundary on EACH actual shoe independently/);
      assert.match(sent.prompt, /Keep the mark on its original physical carrier and at its original relative position/);
      assert.match(sent.prompt, /paint must not erase it or move a solid-panel mark into a mesh window/);
      assert.match(sent.prompt, /Preserve genuine differences between the two original shoes/);
      assert.match(sent.prompt, /Mirror only added design layers, NEVER original anatomy, Logo or readable text/);
      assert.match(sent.prompt, /Unreadable or occluded details must not be invented/);
      assert.match(sent.prompt, /never an output canvas or a design source/);
    }
  }
  const master = await executeViewRequest({target: 'left_outer', mode: 'master'});
  assert.match(master.prompt, /Keep the mark on its original physical carrier/);
  assert.match(master.prompt, /If suitability is unknown, keep that surface original/);
});

// Execute the current UI handlers with independent inputs; captions are not the behavior oracle.
const revisionAst = ts.createSourceFile('page.tsx', page, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const findNode = (predicate) => {
  let found;
  const visit = node => { if (!found && predicate(node)) found = node; if (!found) ts.forEachChild(node, visit); };
  visit(revisionAst);
  assert.ok(found, 'current page handler must be present');
  return found;
};
const evaluateNode = (node, context) => {
  const js = ts.transpileModule(`const result = (${node.getText(revisionAst)});`, {compilerOptions: {target: ts.ScriptTarget.ES2022}}).outputText;
  return compileFunction(js + '; return result;',Object.keys(context))(...Object.values(context));
};

test('current revision dialog submits only its selected existing angle and blocks empty or unavailable targets', () => {
  const handler = findNode(node => ts.isArrowFunction(node) && node.body.getText(revisionAst).trim().startsWith("{\n                  if (!revisionDialogPrompt.trim())"));
  for (const [prompt, available, expected] of [['恢复右鞋内侧原 Logo', true, 1], [' ', true, 0], ['恢复原 Logo', false, 0]]) {
    const calls = []; const targetDraft = {id: 'selected-draft'};
    const click = evaluateNode(handler, {revisionDialogPrompt: prompt, available, targetIndex: 3, targetView: {label: '45°'}, targetDraft,
      setMessage() {}, setRevisionDialogDraftId() {}, revise: (...args) => calls.push(args)});
    click();
    assert.equal(calls.length, expected);
    if (expected) assert.deepEqual(calls[0], [[3], prompt, targetDraft, 'card']);
  }
});

test('deleted derived slots can regenerate while master, unavailable angles and busy slots stay excluded', () => {
  const declaration = findNode(node => ts.isVariableDeclaration(node) && node.name.getText(revisionAst) === 'regenerativePicks');
  const d = {views: ['master', undefined, 'heel', undefined, undefined], viewStatus: ['complete', 'waiting', 'generating', 'failed', 'waiting']};
  assert.deepEqual(evaluateNode(declaration.initializer, {d, picks: [0, 1, 2, 3, 4], availableViewIndexes: [0, 1, 2, 3]}), [1, 3]);
  assert.deepEqual(evaluateNode(declaration.initializer, {d: undefined, picks: [1], availableViewIndexes: [1]}), []);
});
