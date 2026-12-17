import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import * as views from '../lib/design-views.ts';
import * as laceDesign from '../lib/lace-design.ts';
import { executeViewRequest } from './helpers/view-request-fixture.mjs';
import { workflow } from './helpers/design-workflow-fixture.mjs';

const originals = () => views.originalViews.map(view => ({ viewId: view.id, file: `file:${view.id}` }));
const fourOriginals = (missing = 'pair_top') => originals().filter(photo => photo.viewId !== missing);

test('five outputs match five actual originals one to one', () => {
  assert.deepEqual(views.originalViews.map(v => v.id), ['left_outer', 'left_inner', 'pair_heels', 'pair_45', 'pair_top']);
  assert.deepEqual(views.finishedViews.map(v => v.id), ['left_outer', 'left_inner', 'pair_heels', 'pair_45', 'pair_top']);
  assert.equal(views.finishedViews[1].originalId, 'left_inner');
  assert.equal(views.finishedViews[3].originalId, 'pair_45');
  assert.equal(views.finishedViews[4].originalId, 'pair_top');
});

test('legacy right-outer upload is preserved, not relabeled left-inner or accepted', () => {
  const legacy = originals().map(({ file, viewId }) => ({ file, viewId }));
  legacy[1] = { file: 'file:right_outer', viewId: 'right_outer' };
  const before = JSON.stringify(legacy);
  assert.equal(views.uploadedViewId(legacy[1], 1), 'right_outer');
  assert.equal(views.validOriginalSet(legacy), false);
  assert.throws(() => views.snapshotOriginals(legacy), /右外侧旧批次不能用于新任务/);
  assert.equal(JSON.stringify(legacy), before);
  legacy[1] = originals()[1];
  assert.equal(views.validOriginalSet(legacy), true);
});

test('swapped top and 45-degree input roles are rejected before generation', () => {
  const swapped = originals();
  [swapped[3], swapped[4]] = [swapped[4], swapped[3]];
  assert.equal(views.validOriginalSet(swapped), false);
  assert.throws(() => views.snapshotOriginals(swapped));
});

test('each draft snapshot survives later upload replacement/removal', () => {
  const uploaded = originals();
  const snapshot = views.snapshotOriginals(uploaded);
  uploaded[0].file = 'different-shoe';
  uploaded[1] = undefined;
  assert.equal(snapshot[0].file, 'file:left_outer');
  assert.equal(snapshot[1].file, 'file:left_inner');
  assert.equal(views.validOriginalSet(snapshot), true);
});

test('each generation receives only its target canvas and minimum comparison evidence', () => {
  const master = views.planDesignImages('master', originals(), 'master', 'current');
  assert.deepEqual(master.files, ['file:left_outer']);
  assert.deepEqual(JSON.parse(master.fields.imageRoles), ['ORIGINAL_LEFT_OUTER']);

  const referencedMaster = views.planDesignImages('master', originals(), undefined, undefined, 'left_outer', undefined, 'file:design-reference');
  assert.deepEqual(referencedMaster.files, ['file:left_outer', 'file:design-reference']);
  assert.deepEqual(JSON.parse(referencedMaster.fields.imageRoles), ['ORIGINAL_LEFT_OUTER', 'DESIGN_REFERENCE']);
  assert.match(views.validateViewRequest(referencedMaster.fields.referenceVersion, 'master', 'left_outer', referencedMaster.fields.imageRoles, referencedMaster.files.length), /INPUT 2: DESIGN_REFERENCE/);
  assert.throws(() => views.validateViewRequest(referencedMaster.fields.referenceVersion, 'view', 'left_outer', referencedMaster.fields.imageRoles, referencedMaster.files.length), /只允许用于左外侧主稿/);

  for (const target of ['pair_heels', 'pair_45', 'pair_top']) {
    assert.throws(() => views.planDesignImages('view', originals(), 'master', undefined, target));
    assert.throws(() => views.planDesignImages('view', originals(), undefined, undefined, target, 'designed-inner'));
  }

  const inheritedInner = views.planDesignImages('view', originals(), 'master', undefined, 'pair_45', 'designed-inner');
  assert.deepEqual(inheritedInner.files, ['file:pair_45', 'file:left_outer', 'master', 'file:left_inner', 'designed-inner']);
  assert.deepEqual(JSON.parse(inheritedInner.fields.imageRoles), ['ORIGINAL_PAIR_45', 'ORIGINAL_LEFT_OUTER', 'DESIGN_MASTER', 'ORIGINAL_LEFT_INNER', 'DESIGN_LEFT_INNER']);
  assert.match(views.validateViewRequest(inheritedInner.fields.referenceVersion, 'view', 'pair_45', inheritedInner.fields.imageRoles, inheritedInner.files.length), /INPUT 5: DESIGN_LEFT_INNER/);

  const heels = views.planDesignImages('view', originals(), 'master', undefined, 'pair_heels', 'designed-inner');
  assert.deepEqual(heels.files, ['file:pair_heels', 'file:left_outer', 'master', 'file:left_inner', 'designed-inner']);
  assert.deepEqual(JSON.parse(heels.fields.imageRoles), ['ORIGINAL_PAIR_HEELS', 'ORIGINAL_LEFT_OUTER', 'DESIGN_MASTER', 'ORIGINAL_LEFT_INNER', 'DESIGN_LEFT_INNER']);

  const leftInner = views.planDesignImages('view', originals(), 'master', undefined, 'left_inner');
  assert.deepEqual(leftInner.files, ['file:left_inner', 'file:left_outer', 'master', 'file:pair_heels', 'file:pair_45', 'file:pair_top']);
  assert.deepEqual(JSON.parse(leftInner.fields.imageRoles), ['ORIGINAL_LEFT_INNER', 'ORIGINAL_LEFT_OUTER', 'DESIGN_MASTER', 'ORIGINAL_PAIR_HEELS', 'ORIGINAL_PAIR_45', 'ORIGINAL_PAIR_TOP']);

  for (const mode of ['modify', 'repair']) {
    assert.throws(() => views.planDesignImages(mode, originals(), 'master', 'current', 'pair_45'), /左内侧/);
    const plan = views.planDesignImages(mode, originals(), 'master', 'current', 'pair_45', 'designed-inner');
    assert.deepEqual(plan.files, ['current', 'file:pair_45', 'file:left_outer', 'master', 'file:left_inner', 'designed-inner']);
    assert.deepEqual(JSON.parse(plan.fields.imageRoles), ['CURRENT_TARGET', 'ORIGINAL_PAIR_45', 'ORIGINAL_LEFT_OUTER', 'DESIGN_MASTER', 'ORIGINAL_LEFT_INNER', 'DESIGN_LEFT_INNER']);
  }

  const redesign = views.planDesignImages('redesign', originals(), 'master', 'current');
  assert.deepEqual(redesign.files, ['current', 'file:left_outer']);
  assert.deepEqual(JSON.parse(redesign.fields.imageRoles), ['CURRENT_TARGET', 'ORIGINAL_LEFT_OUTER']);
});

test('protected-area restore sends only the current canvas and matching original donor', () => {
  const plan = views.planDesignImages('restore_protected', originals(), undefined, 'current', 'left_outer');
  assert.deepEqual(JSON.parse(plan.fields.imageRoles), ['CURRENT_TARGET', 'ORIGINAL_LEFT_OUTER']);
  assert.deepEqual(plan.files, ['current', 'file:left_outer']);
  assert.match(views.validateViewRequest(plan.fields.referenceVersion, 'restore_protected', 'left_outer', plan.fields.imageRoles, 2), /INPUT 1: CURRENT_TARGET/);
});

test('one optional angle may be absent and only supplied target canvases are generated', () => {
  const supplied = fourOriginals('pair_top');
  assert.equal(views.validOriginalSet(supplied), true);
  assert.equal(views.snapshotOriginals(supplied).length, 4);
  const master = views.planDesignImages('master', supplied);
  assert.equal(master.files.length, 1);
  assert.doesNotMatch(master.fields.imageRoles, /ORIGINAL_PAIR_TOP/);
  assert.equal(views.validateViewRequest(master.fields.referenceVersion, 'master', 'left_outer', master.fields.imageRoles, master.files.length), 'INPUT 1: ORIGINAL_LEFT_OUTER');
  const heels = views.planDesignImages('view', supplied, 'master', undefined, 'pair_heels', 'designed-inner');
  assert.equal(heels.files.length, 5);
  assert.throws(() => views.planDesignImages('view', supplied, 'master', undefined, 'pair_top', 'designed-inner'), /不会补造/);
});

test('missing current image cannot be replaced by an outer master during repair', () => {
  assert.throws(() => views.planDesignImages('modify', originals(), 'master'), /尚未生成/);
  assert.throws(() => views.planDesignImages('redesign', originals()), /尚未生成/);
  assert.throws(() => views.planDesignImages('view', originals()), /缺少本款/);
});

test('old clients, stale master-first ordering and invalid targets fail closed', () => {
  const plan = views.planDesignImages('view', originals(), 'master', undefined, 'left_inner');
  assert.throws(() => views.validateViewRequest('target-canvas-v3', 'view', 'left_inner', plan.fields.imageRoles, plan.files.length), /旧版角度协议/);
  assert.throws(() => views.validateViewRequest(plan.fields.referenceVersion, 'view', 'right_outer', plan.fields.imageRoles, plan.files.length), /角度无效/);
  assert.throws(() => views.validateViewRequest(plan.fields.referenceVersion, 'view', 'left_inner', plan.fields.imageRoles, plan.files.length + 1), /不匹配/);
  assert.throws(() => views.validateViewRequest(plan.fields.referenceVersion, 'master', 'pair_45', plan.fields.imageRoles, plan.files.length), /角度无效/);
  const stale = ['DESIGN_MASTER', ...views.originalViews.map(v => `ORIGINAL_${v.id.toUpperCase()}`)];
  assert.throws(() => views.validateViewRequest(plan.fields.referenceVersion, 'view', 'left_inner', JSON.stringify(stale), 6), /不匹配/);
});

test('legacy draft labels remain inner and derived views use the isolated locked contract', () => {
  assert.equal(views.draftViewLabels()[1], '左内侧（旧稿）');
  assert.equal(views.draftViewLabels('target-canvas-v3')[1], '右外侧（旧稿）');
  assert.equal(views.draftViewLabels(views.VIEW_CONTRACT_VERSION)[1], '左内侧');
  assert.equal(views.isCurrentDraft(), false);
  assert.equal(views.isCurrentDraft('target-canvas-v4'), false);
  assert.equal(views.isCurrentDraft('target-canvas-v5'), false);
  assert.equal(views.isCurrentDraft('target-canvas-v7'), false);
  assert.equal(views.isCurrentDraft(views.VIEW_CONTRACT_VERSION), true);
  assert.equal(views.canUpgradeFiveViewDraft('target-canvas-v19', originals()), true);
  assert.equal(views.canUpgradeFiveViewDraft('target-canvas-v4', originals()), true);
  assert.equal(views.canUpgradeFiveViewDraft('target-canvas-v3', originals()), false);
  assert.equal(views.canUpgradeFiveViewDraft(undefined, originals()), true);
  assert.equal(views.canUpgradeFiveViewDraft(undefined, originals().map(({ file }) => ({ file }))), false);
  for (const view of views.finishedViews) for (const mode of ['view', 'modify', 'repair']) {
    const prompt = views.targetViewContract(view.id, mode);
    assert.match(prompt, /FIVE-VIEW TRANSFER CONTRACT locked-five-view-transfer-v7/);
    assert.equal(prompt.includes('MASTER DESIGN EXECUTION'), false);
    assert.match(prompt, mode === 'view' ? /CANONICAL SURFACE ROUTING/ : /No cross-view transfer route runs during local revision/);
    assert.match(prompt, /Preserve the tongue, tongue label, collar and opening edge/);
    assert.ok(prompt.includes(`ORIGINAL_${view.id.toUpperCase()}`));
    assert.match(prompt, /Never use any later evidence image as the canvas/);
    assert.match(prompt, /Internally track a FEATURE LEDGER/);
    assert.doesNotMatch(prompt, /composition footprint|substantial dominant field|LIBRARY-GROUNDED DESIGN BRIEF/i);
  }
  assert.match(views.targetViewContract('left_inner', 'view'), /Never output a left-outer\/lateral view/);
  assert.match(views.targetViewContract('pair_heels', 'view'), /straight rear view of exactly TWO heels/);
  assert.match(views.targetViewContract('pair_heels', 'view'), /rear target's side shoulder/);
  assert.match(views.targetViewContract('pair_45', 'view'), /uploaded oblique 45-degree arrangement/);
  const routing = JSON.parse(views.targetViewContract('pair_45', 'view').split('CANONICAL SURFACE ROUTING (machine-selected, not a new design): ')[1].split('. Resolve')[0]);
  assert.deepEqual(routing.routes.map(route => [route.targetFoot, route.targetSurface, route.semanticFootMirror]), [
    ['L', 'lateral', false], ['L', 'medial', false], ['R', 'lateral', true], ['R', 'medial', true],
  ]);
  assert.ok(routing.routes.every(route => route.mirrorScope === 'authorized_design_layers_only'));
  assert.equal(routing.unknownSurfaceAction, 'preserve_target_original_and_mark_unverified');
  assert.equal(routing.visualReview, 'not_checked');
  assert.match(views.targetViewContract('pair_top', 'view'), /same overhead view of exactly TWO complete shoes/);
});

test('master keeps structure registered without asking for a minimal visual change', () => {
  const prompt = views.targetViewContract('left_outer', 'master');
  assert.match(prompt, /LEFT-OUTER MASTER REGISTRATION CONTRACT/);
  assert.match(prompt, /ORIGINAL_LEFT_OUTER is the sole canvas/);
  assert.match(prompt, /There is no DESIGN_MASTER input/);
  assert.match(prompt, /Build one coherent composition/);
  assert.match(prompt, /one substantial field, complete path, strong negative shape, Logo relationship or material hierarchy/);
  assert.doesNotMatch(prompt, /perform a minimal in-place edit/);
  assert.throws(() => views.targetViewContract('pair_45', 'master'), /主设计只能生成左外侧主稿/);
});

test('delivery requires every manual approval; missing or failed checks cannot pass', () => {
  const images = Array(5).fill('image');
  assert.equal(views.isDeliverable(images, Array(5).fill('passed')), true);
  for (const state of ['failed','pending']) assert.equal(views.isDeliverable(images, ['passed', state, 'passed','passed','passed']), false);
  assert.equal(views.isDeliverable(images), false);
  const approved = Array(5).fill('passed');
  assert.deepEqual(views.resetBoundaryChecks(approved, 2), ['passed','passed','pending','passed','passed']);
  assert.deepEqual(views.resetBoundaryChecks(approved, 0), Array(5).fill('pending'));
  assert.deepEqual(approved, Array(5).fill('passed'));
  assert.equal(views.isDeliverable(images, views.resetBoundaryChecks(approved, 1)), false);
  assert.equal(views.isDeliverable(['image'], ['passed']), false);
  const fourIds = ['left_outer', 'pair_heels', 'pair_45', 'pair_top'];
  assert.equal(views.isDeliverable(['outer', undefined, 'heels', '45', 'top'], ['passed', 'pending', 'passed', 'passed', 'passed'], fourIds), true);
});

test('45 degree and top respect occlusion, original pair arrangement and visible outer mapping', () => {
  const pair = views.targetViewContract('pair_45', 'view');
  assert.match(pair, /ORIGINAL_PAIR_45/);
  assert.match(pair, /same TWO physical shoes/);
  assert.match(pair, /INPUT 2 ORIGINAL_LEFT_OUTER and INPUT 3 DESIGN_MASTER form a before\/after pair/);
  assert.match(pair, /INPUT 5 DESIGN_LEFT_INNER is the locked final medial state/);
  assert.match(pair, /Reuse both locked side states/);
  assert.match(pair, /exact OUTER DELTA only to visible outer faces/);
  assert.match(pair, /exact INNER DELTA only to visible inner faces/);
  assert.match(pair, /Final four-zone audit/);
  const top = views.targetViewContract('pair_top', 'view');
  assert.match(top, /ORIGINAL_PAIR_TOP/);
  assert.match(top, /same overhead view of exactly TWO complete shoes/);
  assert.match(top, /INPUT 2 ORIGINAL_LEFT_OUTER and INPUT 3 DESIGN_MASTER form a before\/after pair/);
  assert.match(top, /exact OUTER DELTA to lateral-top continuations/);
  assert.match(top, /exact INNER DELTA to medial-top continuations/);
  assert.match(top, /never invent a top-view composition/i);
  assert.match(top, /45-degree and overhead outputs must reproduce the same two locked side states/);
  const topRevision = views.targetViewContract('pair_top', 'modify');
  assert.match(topRevision, /INPUT 1 CURRENT_TARGET is the immutable output canvas/);
  assert.match(topRevision, /ORIGINAL_PAIR_TOP is geometry evidence only/);
});

test('rear view transfers only verified per-layer terminal state and stops at rear center', () => {
  const heels = views.targetViewContract('pair_heels', 'view');
  assert.match(heels, /INPUT 1 ORIGINAL_PAIR_HEELS is the immutable output canvas/);
  assert.match(heels, /INPUT 2 ORIGINAL_LEFT_OUTER and INPUT 3 DESIGN_MASTER form a before\/after pair/);
  assert.match(heels, /INPUT 5 DESIGN_LEFT_INNER is the locked final medial state/);
  assert.match(heels, /three independent layer decisions/i);
  assert.match(heels, /separate lower-heel upper\/overlay/i);
  assert.match(heels, /non-ground midsole\/cupsole sidewall \(鞋帮\)/i);
  assert.match(heels, /ground-contact outsole\/tread/i);
  assert.match(heels, /reaches any portion of that same layer that is physically visible in the rear target/i);
  assert.match(heels, /stops before every rear-visible portion.*is ABSENT/i);
  assert.match(heels, /terminal state visible exactly where that layer exits its corresponding OUTER or INNER final side/i);
  assert.match(heels, /never mirror by page coordinates/i);
  assert.match(heels, /Do not widen a terminal stripe into a field/i);
  assert.match(heels, /Preserve every ABSENT layer exactly from the output canvas/i);
  assert.match(heels, /terminal fragment remains visible on the rear target's side shoulder/i);
  assert.match(heels, /complete padded collar-wrap panel/);
  assert.match(heels, /ground-contact outsole/);
});

test('page generates left-inner before dependent pair views and passes its final image forward', () => {
  const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
  const innerStep = page.indexOf('await generateView(1)');
  const dependentQueue = page.indexOf('const viewQueue = missing.filter');
  assert.ok(innerStep >= 0 && dependentQueue > innerStep);
  assert.match(page, /const designedInnerFile = innerImage/);
  assert.match(page, /\['pair_heels', 'pair_45', 'pair_top'\]\.includes\(target\) \? designedInnerFile : undefined/);
  assert.match(page, /已暂停后跟、45°[与和]俯视图/);
});

test('left-inner adapts outer toe and heel continuity to supplied multi-view construction', () => {
  const inner = views.targetViewContract('left_inner', 'view');
  assert.match(inner, /ORIGINAL_LEFT_INNER/);
  assert.match(inner, /Never output a left-outer\/lateral view/);
  assert.match(inner, /INPUT 2 ORIGINAL_LEFT_OUTER with INPUT 3 DESIGN_MASTER/);
  assert.match(inner, /ORIGINAL_PAIR_HEELS, ORIGINAL_PAIR_45 and ORIGINAL_PAIR_TOP inputs are construction evidence only/);
  assert.match(inner, /Carry the complete physically connected portion/);
  assert.match(inner, /If the outer design stops before the turn or no connection is evidenced, add nothing/);
  assert.match(inner, /inner midfoot, quarter, medial Logo and unrelated panels remain original/);
  assert.doesNotMatch(views.derivedViewContract('left_inner', 'view', 'mirror_outer'), /MIRROR IS OFF/);
  assert.match(views.derivedViewContract('left_inner', 'view', 'none'), /No medial decoration is authorized/);
  assert.match(inner, /Fit each continuation to INPUT 1 ORIGINAL_LEFT_INNER/);
  assert.match(inner, /receiving toe or heel panel may differ/);
  assert.match(inner, /Do not invent a new motif/);
  assert.match(inner, /continue that SAME design/);
  assert.equal(views.leftInnerNeedsRendering('本款不增加绑带；左内侧可见延续：无需生成；鞋头策略：鞋头鞋面保留原色作为整体留白'), true);
  assert.equal(views.leftInnerNeedsRendering('本款不增加绑带；左内侧可见延续：需要生成；只延续主稿已经设计的鞋头鞋面'), true);
  assert.equal(views.leftInnerNeedsRendering('增加绑带；包绕鞋整体前半部分'), true);
  assert.equal(views.leftInnerNeedsRendering('本款不增加绑带；左内侧可见延续：无需生成；整体鞋帮设计骨架：外侧后腰到前掌连续'), true);
  assert.equal(views.leftInnerNeedsRendering('旧稿；鞋头策略：鞋头鞋面延续主设计的新图案'), true);
  assert.equal(views.leftInnerNeedsRendering('旧稿；整体鞋帮设计骨架：外侧后腰到前掌连续'), true);
});

test('optional mirrored inner design mirrors appearance without flipping the inner canvas direction', () => {
  const inner = views.derivedViewContract('left_inner', 'view', 'mirror_outer');
  assert.match(inner, /LEFT-INNER MIRRORED-DESIGN CONTRACT/);
  assert.match(inner, /INPUT 1 ORIGINAL_LEFT_INNER is the immutable canvas and direction authority/);
  assert.match(inner, /never flip the canvas horizontally/);
  assert.match(inner, /This is L lateral to L medial surface adaptation, NOT an L-to-R foot mirror/);
  assert.match(inner, /Every medial color region, line, symbol and finish must have one identifiable counterpart/);
  assert.match(inner, /never invent a replacement shape, new cap, balancing accent or alternative composition/);
  assert.match(inner, /surface appearance only/);
  assert.match(inner, /INPUT 1 and output must overlay in pose and toe direction/);
  assert.doesNotMatch(inner, /only two optional change masks/);
});

// Actual route transport with a fake relay: no production API calls or image fees.
globalThis.__shoeOriginalDetails = await import('../lib/original-detail-review.ts');
globalThis.__shoeViews = views;
globalThis.__shoeLaceDesign = laceDesign;
globalThis.__shoeHoleIntent = await import('../lib/lace-hole-intent.ts');
globalThis.__shoeRulePolicy = await import('../lib/design-rule-policy.ts');
globalThis.__shoeLaceNeed = await import('../lib/lace-design-need.ts');
globalThis.__shoeLaceEntity = await import('../lib/lace-entity-plan.ts');
let source = readFileSync(new URL('../app/api/design/route.ts', import.meta.url), 'utf8');
source = source.replace(/import \{([^}]+)\} from '@\/lib\/design-rule-policy';/u, 'const {$1} = globalThis.__shoeRulePolicy;');
source = source.replace(/import \{([^}]+)\} from '@\/lib\/lace-design-need';/u, 'const {$1} = globalThis.__shoeLaceNeed;');
source = source.replace(/import \{([^}]+)\} from '@\/lib\/lace-entity-plan';/u, 'const {$1} = globalThis.__shoeLaceEntity;');
source = source.replace("import { findLaceHoleLimitConflict } from '@/lib/lace-hole-intent';", 'const {findLaceHoleLimitConflict} = globalThis.__shoeHoleIntent;');
source = source.replace("import { ORIGINAL_DETAIL_BOARD_ROLE, originalDetailEvidenceInstruction } from '@/lib/original-detail-review';", 'const {ORIGINAL_DETAIL_BOARD_ROLE,originalDetailEvidenceInstruction} = globalThis.__shoeOriginalDetails;');
source = source.replace("import { requireInternalUser } from '@/lib/internal-auth';", 'const requireInternalUser = async () => globalThis.__shoeAuthDenied ? {response: Response.json({error:"denied"},{status:403})} : {};');
source = source.replace("import { derivedViewContract, validateViewRequest, type FinishedViewId, type ImageMode, type InnerDesignMode } from '@/lib/design-views';", 'const {derivedViewContract,validateViewRequest} = globalThis.__shoeViews;');
source = source.replace(/import \{[^}]+\} from '@\/lib\/lace-design';/u, "const {parseLaceAttachmentContract,validateLaceAttachmentContract,explicitLaceTreatments,laceTreatmentChangesSurface,laceTreatmentPrompt} = globalThis.__shoeLaceDesign; type LaceTreatment = 'automatic'|'original'|'recolor'|'double-existing'|'new-eyelets'|'forefoot-wrap';");
// Resolve every remaining direct domain import. The old hand-maintained list
// missed newer mask/position dependencies and failed during top-level loading,
// before any of these transport tests could run.
for (const name of new Set([...source.matchAll(/from ['"]@\/lib\/([^'"]+)['"]/gu)].map(match=>match[1]))) {
  globalThis['__v458_'+name] = await import('../lib/'+name+'.ts');
  source = source.replace(new RegExp("import\\s*[{]([^}]+)[}]\\s*from ['\"]@/lib/"+name+"['\"];",'u'), (_,names)=>'const {'+names.split(',').map(s=>s.trim()).filter(s=>!s.startsWith('type ')).join(',')+'} = globalThis["__v458_'+name+'"];');
}
assert.doesNotMatch(source,/from ['"]@\/lib\//u,'Every runtime domain import must be mapped before creating a data: module');
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
const route = await import('data:text/javascript;base64,' + Buffer.from(compiled).toString('base64'));

test('relay request allows fifteen minutes before returning a retryable timeout', () => {
  assert.match(source, /RELAY_TIMEOUT_MS = 15 \* 60 \* 1000/);
  assert.match(source, /等待中转站超过 15 分钟/);
  assert.match(source, /application\/x-ndjson/);
  assert.match(source, /STREAM_HEARTBEAT_MS = 15 \* 1000/);
});
const makeRequest = (mode, target, override = {}) => {
  const photoFiles = views.originalViews.map(v => ({ viewId: v.id, file: new File([v.id], v.id + '.png', { type: 'image/png' }) }));
  const validTarget = views.finishedViews.some(v => v.id === target) ? target : 'left_outer';
  const designedInner = ['view', 'modify', 'repair'].includes(mode) && ['pair_heels', 'pair_45', 'pair_top'].includes(validTarget) ? new File(['designed-inner'], 'designed-inner.png') : undefined;
  const plan = views.planDesignImages(mode, photoFiles, new File(['master'], 'master.png'), new File(['current'], 'current.png'), validTarget, designedInner);
  const body = new FormData();
  Object.entries({ ...plan.fields, mode, targetView: target, angle: views.finishedViews.find(v => v.id === target)?.label || target, theme: '测试主题', dna: '保持主稿', designSurfaceSelection: JSON.stringify(['midfoot']), logoTreatment: 'original', laceTreatment: 'original', relayBaseUrl: 'https://relay.example/v1', relayApiKey: 'test-only', ...override }).forEach(([k,v]) => body.append(k, v));
  plan.files.forEach(file => body.append('images', file));
  return new Request('https://site.test/api/design', { method: 'POST', body });
};

test('route flushes an accepted event before a slow image relay finishes', async () => {
  const saved = globalThis.fetch;
  let finishRelay;
  globalThis.fetch = async () => new Promise(resolve => { finishRelay = resolve; });
  try {
    const response = await route.POST(makeRequest('master', 'left_outer'));
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type'), /application\/x-ndjson/);
    const reader = response.body.getReader();
    const first = await reader.read();
    const accepted = JSON.parse(new TextDecoder().decode(first.value).trim());
    assert.equal(accepted.type, 'accepted');
    assert.ok(accepted.padding.length >= 2048);
    finishRelay(Response.json({ data: [{ b64_json: 'slow-fixture' }] }));
    let remainder = '';
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      remainder += new TextDecoder().decode(chunk.value);
    }
    assert.match(remainder, /"type":"result"/);
    assert.match(remainder, /slow-fixture/);
  } finally { globalThis.fetch = saved; }
});

test('route prepares a browser-direct request without starting the image relay', async () => {
  const saved = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async () => { calls++; throw new Error('must not relay during preparation'); };
  try {
    const request = makeRequest('view', 'pair_top', { transport: 'prepare-direct', imageCount: '5' });
    const response = await route.POST(request);
    assert.equal(response.status, 200);
    const result = await response.json();
    assert.equal(result.endpoint, 'https://relay.example/v1/images/edits');
    assert.equal(result.model, 'gpt-image-2');
    assert.match(result.prompt, /ORIGINAL_PAIR_TOP/);
    assert.match(result.prompt, /FIVE-VIEW TRANSFER/);
    assert.match(result.prompt, /FIVE-VIEW TRANSFER CONTRACT locked-five-view-transfer-v7/);
    assert.match(result.prompt, /Never invent a top-view composition/);
    assert.doesNotMatch(result.prompt, /INDEPENDENT STYLE IDENTITY/);
    assert.doesNotMatch(result.prompt, /LIBRARY-GROUNDED DESIGN BRIEF|composition footprint|substantial dominant field/i);
    assert.equal(calls, 0);
  } finally { globalThis.fetch = saved; }
});

test('master prompt makes new lace holes an explicit, narrow exception with a non-blocking fallback', async () => {
  const response = await route.POST(makeRequest('master', 'left_outer', {
    transport: 'prepare-direct', imageCount: '1', laceTreatment: 'new-eyelets',
  }));
  const result = await response.json();
  assert.equal(response.status, 200);
  assert.match(result.prompt, /LACING ACTION:/);
  assert.match(result.prompt, /另一根完整单色拉绳 B/);
  assert.match(result.prompt, /LACING ACTION只按独立实体合同换普通鞋带或添加指定小环／挂环／局部加固孔/);
  assert.match(result.prompt, /三种连接不能互换/);
  assert.match(result.prompt, /继续鞋身设计/);
});

test('rear view requires explicit heel-area authorization before transferring any lower-heel endpoint', async () => {
  const unselected = await route.POST(makeRequest('view', 'pair_heels', {
    transport: 'prepare-direct', imageCount: '5', designSurfaceSelection: JSON.stringify(['midfoot']),
  }));
  const selected = await route.POST(makeRequest('view', 'pair_heels', {
    transport: 'prepare-direct', imageCount: '5', designSurfaceSelection: JSON.stringify(['midfoot', 'heel']),
  }));
  assert.equal(unselected.status, 200);
  assert.equal(selected.status, 200);
  const unselectedPrompt = (await unselected.json()).prompt;
  const selectedPrompt = (await selected.json()).prompt;
  assert.match(unselectedPrompt, /independent lower heel panel is unselected and stays original/i);
  assert.match(unselectedPrompt, /neighboring stripe or color endpoint cannot authorize heel design/i);
  assert.match(selectedPrompt, /independent lower heel panel may receive only a visible, matching master delta/i);
});

test('full-panel master prompt permits one independent focus or several complete recolored surfaces', async () => {
  const sent = await workflow({count: 1, materials: ['foam'], surfaces: ['sidewall'], intent: '全部改色，不保留原色，只用蓝色'});
  assert.equal(sent.calls.length, 1);
  const {prompt, outboundPrompt} = sent.calls[0];
  assert.equal(prompt, outboundPrompt);
  assert.match(prompt, /MASTER DESIGN EXECUTION/);
  assert.match(prompt, /各许可同样适用于已选鞋头的真实相容层/);
  assert.match(prompt, /EVA／PU泡棉：仅已选且确认的非接地中底侧墙/);
  assert.match(prompt, /材料许可与位置许可取交集，按原图逐层核对/);
  assert.match(prompt, /材料选择不是识别、附着或耐折证明/);
  assert.match(prompt, /未知、未选、不相容.*保留原样/);
  assert.doesNotMatch(prompt, /(?:^|\. )Broad recoloring is allowed only/);
  const painted = sent.drafts[0].designHypothesis.layers.filter(layer => layer.resourceIds.some(id => id.startsWith('region:')));
  assert.ok(painted.length);
  assert.ok(painted.every(layer => layer.resourceIds.every(id => !id.startsWith('region:') || id === 'region:sidewall')));
});


test('tongue and collar recovery uses paired exact parts with measured source colors, never generated shoe pixels', async () => {
  const response = await route.POST(makeRequest('restore_protected', 'left_outer', {
    transport: 'prepare-direct', imageCount: '2', clientBuild:'V4.103', protectedRestoreFormat:'local-original-color-photo-v3', instruction: 'restore locked parts',
  }));
  assert.equal(response.status, 200);
  const result = await response.json();
  for(const token of ['LOCAL ORIGINAL-COLOR RESTORE','CURRENT_TARGET','normal photographic image','complete shoe tongue','whole original collar-wrap','textile, mesh, knit, leather or synthetic','ground-contact outsole','Ordinary removable laces','never adopts generated shoe pieces'])assert.ok(result.prompt.includes(token),token);
  assert.doesNotMatch(result.prompt, /LIBRARY-GROUNDED DESIGN BRIEF|reserved key color|MASTER DESIGN TASK/);
});

test('derived views protect the collar wrap and transfer only verified heel endpoint states', async () => {
  const top = await route.POST(makeRequest('view', 'pair_top', { transport: 'prepare-direct', imageCount: '5' }));
  const heels = await route.POST(makeRequest('view', 'pair_heels', { transport: 'prepare-direct', imageCount: '5' }));
  assert.equal(top.status, 200);
  assert.equal(heels.status, 200);
  const topPrompt = (await top.json()).prompt;
  const heelPrompt = (await heels.json()).prompt;
  assert.match(topPrompt, /Never recolor the complete padded collar-wrap panel/);
  assert.match(heelPrompt, /reaches any portion of that same layer that is physically visible in the rear target/i);
  assert.match(heelPrompt, /Preserve every ABSENT layer exactly from the output canvas/i);
  assert.match(heelPrompt, /copy each complete padded collar-wrap panel/i);
});

test('derived-view geometry retry returns an explicit original-canvas correction prompt', async () => {
  const request = makeRequest('view', 'pair_45', {
    transport: 'prepare-direct', imageCount: '5',
    geometryCorrection: 'Previous pair moved and changed scale.',
  });
  const response = await route.POST(request);
  assert.equal(response.status, 200);
  const result = await response.json();
  assert.match(result.prompt, /GEOMETRY OR DESIGN-TRANSFER CORRECTION AFTER A REJECTED ATTEMPT/);
  assert.match(result.prompt, /Previous pair moved and changed scale/);
  assert.match(result.prompt, /restart from the FIRST INPUT target original/);
});

test('selected-angle modification is an in-place replacement without independent redesign', async () => {
  const request = makeRequest('modify', 'pair_45', {
    transport: 'prepare-direct', imageCount: '6', instruction: '只恢复右内侧原鞋颜色',
  });
  const response = await route.POST(request);
  assert.equal(response.status, 200);
  const result = await response.json();
  assert.match(result.prompt, /IN-PLACE SELECTED-IMAGE REVISION — HIGHEST PRIORITY/);
  assert.match(result.prompt, /return exactly one replacement image for that same selected slot/);
  assert.match(result.prompt, /只恢复右内侧原鞋颜色/);
  assert.doesNotMatch(result.prompt, /INDEPENDENT STYLE IDENTITY/);
  assert.doesNotMatch(result.prompt, /CREATE A NEW MASTER DRAFT/);
  assert.match(result.prompt, /DERIVED-IMAGE LOCAL REVISION CONTRACT/);
  assert.match(result.prompt, /CURRENT_TARGET already contains the approved state for this angle/);
  assert.match(result.prompt, /Never replace CURRENT_TARGET, recompose the shoe or make an unrelated style correction/);
  const sent = await executeViewRequest({mode: 'modify', target: 'pair_45'});
  assert.equal(sent.files[0].name, 'current.png');
  assert.deepEqual(sent.roles, ['CURRENT_TARGET', 'ORIGINAL_PAIR_45', 'ORIGINAL_LEFT_OUTER', 'DESIGN_MASTER', 'ORIGINAL_LEFT_INNER', 'DESIGN_LEFT_INNER', 'TARGET_ORIGINAL_DETAIL_BOARD']);
  assert.match(sent.prompt, /No cross-view transfer route runs during local revision/);
  assert.match(result.prompt, /INPUT 5: ORIGINAL_LEFT_INNER/);
  assert.match(result.prompt, /INPUT 6: DESIGN_LEFT_INNER/);
  assert.match(result.prompt, /Do not infer from screen direction or mirror original logos, readable text, seams, materials or the whole shoe/);
  assert.doesNotMatch(result.prompt, /MASTER DESIGN EXECUTION|CANONICAL SURFACE ROUTING/);
});

test('45-degree generation ends with a mutually exclusive outer and inner face map', async () => {
  const response = await route.POST(makeRequest('view', 'pair_45', { transport: 'prepare-direct', imageCount: '5' }));
  assert.equal(response.status, 200);
  const result = await response.json();
  assert.match(result.prompt, /PAIR 45-DEGREE TWO-MASTER CONTRACT/);
  assert.match(result.prompt, /Reuse both locked side states/);
  assert.match(result.prompt, /exact OUTER DELTA only to visible outer faces/);
  assert.match(result.prompt, /exact INNER DELTA only to visible inner faces/);
  assert.doesNotMatch(result.prompt, /LIBRARY-GROUNDED DESIGN BRIEF|composition footprint|substantial dominant field/i);
});

test('left-inner generation ends with a multi-view structure-adapted continuation contract', async () => {
  const response = await route.POST(makeRequest('view', 'left_inner', { transport: 'prepare-direct', imageCount: '6' }));
  assert.equal(response.status, 200);
  const result = await response.json();
  assert.match(result.prompt, /LEFT-INNER STRUCTURE-ADAPTED CONTINUATION CONTRACT/);
  assert.match(result.prompt, /Never output a left-outer\/lateral view/);
  assert.match(result.prompt, /INPUT 4: ORIGINAL_PAIR_HEELS/);
  assert.match(result.prompt, /INPUT 5: ORIGINAL_PAIR_45/);
  assert.match(result.prompt, /INPUT 6: ORIGINAL_PAIR_TOP/);
  assert.match(result.prompt, /Carry the complete physically connected portion/);
  assert.match(result.prompt, /If the outer design stops before the turn or no connection is evidenced, add nothing/);
  for (const inner of ['none', 'end_wrap_only', 'mirror_outer']) {
    const sent = await executeViewRequest({target: 'left_inner', inner});
    assert.equal(sent.files[0].name, 'left_inner.png');
    assert.equal(sent.files.at(-1).name, 'detail-board.png');
    assert.match(sent.prompt, inner === 'none' ? /No medial decoration is authorized/ : inner === 'mirror_outer' ? /Every medial color region, line, symbol and finish must have one identifiable counterpart/ : /If the outer design stops before the turn or no connection is evidenced, add nothing/);
  }
  assert.match(result.prompt, /Do not invent a new motif/);
  assert.doesNotMatch(result.prompt, /LIBRARY-GROUNDED DESIGN BRIEF|composition footprint|substantial dominant field/i);
});

test('left-inner mirror option reaches the route as an explicit policy', async () => {
  const response = await route.POST(makeRequest('view', 'left_inner', {
    transport: 'prepare-direct', imageCount: '6', innerDesignMode: 'mirror_outer',
  }));
  assert.equal(response.status, 200);
  const result = await response.json();
  assert.match(result.prompt, /LEFT-INNER POLICY=mirror_outer/);
  assert.match(result.prompt, /LEFT-INNER MIRRORED-DESIGN CONTRACT/);
  assert.match(result.prompt, /never flip the canvas horizontally/);
});

test('rear and overhead prompts end with mandatory master-transfer audits', async () => {
  const heelsResponse = await route.POST(makeRequest('view', 'pair_heels', { transport: 'prepare-direct', imageCount: '5' }));
  assert.equal(heelsResponse.status, 200);
  const heels = await heelsResponse.json();
  assert.match(heels.prompt, /PAIR-HEEL ENDPOINT CONTRACT/);
  assert.match(heels.prompt, /three independent layer decisions/i);
  assert.match(heels.prompt, /every changed rear layer must match its visible source endpoint/i);
  const sent = await executeViewRequest({target: 'pair_heels'});
  assert.deepEqual(sent.roles.slice(0, 5), ['ORIGINAL_PAIR_HEELS', 'ORIGINAL_LEFT_OUTER', 'DESIGN_MASTER', 'ORIGINAL_LEFT_INNER', 'DESIGN_LEFT_INNER']);
  assert.match(sent.prompt, /Layer C is always ABSENT and remains original/);
  assert.match(sent.prompt, /Preserve every ABSENT layer exactly from the output canvas/);

  const topResponse = await route.POST(makeRequest('view', 'pair_top', { transport: 'prepare-direct', imageCount: '5' }));
  assert.equal(topResponse.status, 200);
  const top = await topResponse.json();
  assert.match(top.prompt, /PAIR-TOP TWO-MASTER CONTRACT/);
  assert.match(top.prompt, /exact OUTER DELTA to lateral-top continuations/);
  assert.match(top.prompt, /exact INNER DELTA to medial-top continuations/);
  assert.match(top.prompt, /never invent a top-view composition/i);
});

test('logo restoration uses the original only as a tight logo donor and freezes the current design elsewhere', async () => {
  const request = makeRequest('modify', 'left_outer', {
    transport: 'prepare-direct', imageCount: '3', instruction: 'Logo部分还原成原鞋，其他不变',
  });
  const response = await route.POST(request);
  assert.equal(response.status, 200);
  const result = await response.json();
  assert.match(result.prompt, /LOGO-ONLY ORIGINAL RESTORE — FINAL EDIT MASK/);
  assert.match(result.prompt, /Use the matching TARGET ORIGINAL only as a donor reference/);
  assert.match(result.prompt, /Outside this tight Logo mask/);
  assert.match(result.prompt, /Do not restore the whole shoe/);
  assert.match(result.prompt, /“还原”.*only to the named Logo region/);
});

test('actual route isolates each target canvas from unrelated original angles', async () => {
  for (const target of views.finishedViews.map(v => v.id)) for (const mode of ['view', 'modify', 'repair']) {
    const sent = await executeViewRequest({target, mode});
    const targetRole = 'ORIGINAL_' + target.toUpperCase();
    const expectedRoles = mode !== 'view' ? (target.startsWith('pair_')
      ? ['CURRENT_TARGET', targetRole, 'ORIGINAL_LEFT_OUTER', 'DESIGN_MASTER', 'ORIGINAL_LEFT_INNER', 'DESIGN_LEFT_INNER']
      : ['CURRENT_TARGET', targetRole, 'DESIGN_MASTER'])
      : target === 'left_outer' ? ['ORIGINAL_LEFT_OUTER', 'DESIGN_MASTER']
      : target === 'left_inner' ? ['ORIGINAL_LEFT_INNER', 'ORIGINAL_LEFT_OUTER', 'DESIGN_MASTER', 'ORIGINAL_PAIR_HEELS', 'ORIGINAL_PAIR_45', 'ORIGINAL_PAIR_TOP']
      : [targetRole, 'ORIGINAL_LEFT_OUTER', 'DESIGN_MASTER', 'ORIGINAL_LEFT_INNER', 'DESIGN_LEFT_INNER'];
    expectedRoles.push('TARGET_ORIGINAL_DETAIL_BOARD');
    const fileForRole = role => role === 'CURRENT_TARGET' ? 'current.png' : role === 'DESIGN_MASTER' ? 'master.png'
      : role === 'DESIGN_LEFT_INNER' ? 'designed-inner.png' : role === 'TARGET_ORIGINAL_DETAIL_BOARD' ? 'detail-board.png'
      : role.slice('ORIGINAL_'.length).toLowerCase() + '.png';
    assert.deepEqual(sent.roles, expectedRoles, mode + ':' + target);
    assert.equal(sent.files.length, expectedRoles.length, mode + ':' + target);
    assert.deepEqual(sent.files.map(file => file.name), expectedRoles.map(fileForRole), mode + ':' + target);
    assert.equal(sent.files[0].name, mode === 'view' ? target + '.png' : 'current.png');
    assert.equal(sent.files.at(-1).name, 'detail-board.png');
    assert.equal(sent.roles.at(-1), 'TARGET_ORIGINAL_DETAIL_BOARD');
    assert.match(sent.prompt, /Never use any later evidence image as the canvas/);
    assert.match(sent.prompt, /When a surface identity, side, wrap or visibility is uncertain, leave that area exactly as the output canvas/);
    assert.doesNotMatch(sent.prompt, /MASTER DESIGN EXECUTION|LIBRARY-GROUNDED DESIGN BRIEF|composition footprint|substantial dominant field/i);
    if (mode !== 'view') {
      assert.equal(sent.roles[0], 'CURRENT_TARGET');
      assert.equal(sent.roles[1], 'ORIGINAL_' + target.toUpperCase());
      assert.ok(sent.roles.includes('DESIGN_MASTER'));
      if (target.startsWith('pair_')) {
        assert.match(sent.prompt, /DESIGN_LEFT_INNER is the current approved left-medial final state/);
        assert.match(sent.prompt, /Unknown or unmatched panels stay original/);
      }
      assert.match(sent.prompt, /No cross-view transfer route runs during local revision/);
      assert.match(sent.prompt, /Never replace CURRENT_TARGET, recompose the shoe or make an unrelated style correction/);
    } else if (['pair_heels', 'pair_45', 'pair_top'].includes(target)) {
      assert.deepEqual(sent.roles.slice(1, 5), ['ORIGINAL_LEFT_OUTER', 'DESIGN_MASTER', 'ORIGINAL_LEFT_INNER', 'DESIGN_LEFT_INNER']);
      assert.match(sent.prompt, /Never mirror a whole reference photograph or its protected original details/);
    }
  }
  const master = await executeViewRequest({mode: 'master', target: 'left_outer'});
  assert.deepEqual(master.roles, ['ORIGINAL_LEFT_OUTER', 'TARGET_ORIGINAL_DETAIL_BOARD']);
  const redesign = await executeViewRequest({mode: 'redesign', target: 'left_outer'});
  assert.deepEqual(redesign.roles, ['CURRENT_TARGET', 'ORIGINAL_LEFT_OUTER', 'TARGET_ORIGINAL_DETAIL_BOARD']);
  assert.match(redesign.prompt, /CREATE A NEW MASTER DRAFT FROM CURRENT_TARGET/);
  assert.match(redesign.prompt, /This is a separate draft/);
});

test('view left_outer uses its actual original/master pair without referencing an unsent current target', async () => {
  const sent = await executeViewRequest({mode: 'view', target: 'left_outer'});
  assert.deepEqual(sent.roles, ['ORIGINAL_LEFT_OUTER', 'DESIGN_MASTER', 'TARGET_ORIGINAL_DETAIL_BOARD']);
  assert.match(sent.prompt, /INPUT 1 ORIGINAL_LEFT_OUTER and INPUT 2 DESIGN_MASTER form the same-side before\/after pair/);
  assert.match(sent.prompt, /Transfer only the approved master differences at the same physical locations onto INPUT 1/);
  assert.match(sent.prompt, /sole geometry and camera authority/);
  assert.match(sent.prompt, /never infer a new style, redesign it or change the camera/);
  assert.doesNotMatch(sent.prompt, /CURRENT_TARGET/);
  for (const mode of ['modify', 'repair']) {
    const revised = await executeViewRequest({mode, target: 'left_outer'});
    assert.deepEqual(revised.roles, ['CURRENT_TARGET', 'ORIGINAL_LEFT_OUTER', 'DESIGN_MASTER', 'TARGET_ORIGINAL_DETAIL_BOARD']);
    assert.match(revised.prompt, /CURRENT_TARGET remains authoritative everywhere else/);
    assert.match(revised.prompt, /A protected-part restoration requires that part to be explicitly named/);
    assert.doesNotMatch(revised.prompt, /if CURRENT_TARGET has changed them accidentally/);
    assert.doesNotMatch(revised.prompt, /form the same-side before\/after pair/);
  }
});


test('route rejects stale/unlabeled clients before contacting the image relay and retains auth', async () => {
  const saved = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async () => { calls++; throw new Error('must not call'); };
  try {
    assert.equal((await route.POST(makeRequest('view', 'left_inner', { referenceVersion: '' }))).status, 409);
    assert.equal((await route.POST(makeRequest('view', 'left_inner', { imageRoles: '[]' }))).status, 409);
    assert.equal((await route.POST(makeRequest('view', 'right_outer', { referenceVersion: 'outer-pair-v2' }))).status, 409);
    assert.equal((await route.POST(makeRequest('redesign', 'left_outer', { instruction: '' }))).status, 400);
    globalThis.__shoeAuthDenied = true;
    assert.equal((await route.POST(makeRequest('view', 'left_inner'))).status, 403);
    assert.equal(calls, 0);
  } finally { globalThis.fetch = saved; globalThis.__shoeAuthDenied = false; }
});

test('browser transport names every evidence image by its locked role and sends no design brief to derived views', () => {
  const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
  assert.match(page, /const roleNamedFiles = files\.map/);
  assert.match(page, /input-\$\{index \+ 1\}-\$\{role\.toLowerCase\(\)\.replaceAll\('_', '-'\)\}/);
  assert.match(page, /roleNamedFiles\.forEach\(\(file\) => outbound\.append\('image\[\]'/);
  assert.match(page, /roleNamedFiles\.forEach\(\(file\) => form\.append\('images'/);
  const parsed=ts.createSourceFile('page.tsx',page,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX),viewRequests=[];
  const visit=node=>{
    if(ts.isCallExpression(node)&&node.expression.getText(parsed)==='callDesignApiWithGeometry'&&node.arguments[0]&&ts.isObjectLiteralExpression(node.arguments[0])){
      const properties=new Map(node.arguments[0].properties.filter(ts.isPropertyAssignment).map(p=>[p.name.getText(parsed),p.initializer]));
      if(ts.isStringLiteral(properties.get('mode'))&&properties.get('mode').text==='view')viewRequests.push(properties);
    }
    ts.forEachChild(node,visit);
  };
  visit(parsed);assert.ok(viewRequests.length>=2);
  for(const request of viewRequests)for(const field of ['styleDirective','dna'])assert.ok(ts.isStringLiteral(request.get(field))&&request.get(field).text==='',field+' must remain empty in every derived-view call');
});
