import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import * as views from '../lib/design-views.ts';

const originals = () => views.originalViews.map(view => ({ viewId: view.id, file: `file:${view.id}` }));
const fourOriginals = (missing = 'left_inner') => originals().filter(photo => photo.viewId !== missing);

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

  const derived = views.planDesignImages('view', originals(), 'master', undefined, 'pair_45');
  assert.deepEqual(derived.files, ['file:pair_45', 'master', 'file:left_outer']);
  assert.deepEqual(JSON.parse(derived.fields.imageRoles), ['ORIGINAL_PAIR_45', 'DESIGN_MASTER', 'ORIGINAL_LEFT_OUTER']);

  for (const mode of ['modify', 'repair']) {
    const plan = views.planDesignImages(mode, originals(), 'master', 'current', 'pair_45');
    assert.deepEqual(plan.files, ['current', 'file:pair_45', 'master', 'file:left_outer']);
    assert.deepEqual(JSON.parse(plan.fields.imageRoles), ['CURRENT_TARGET', 'ORIGINAL_PAIR_45', 'DESIGN_MASTER', 'ORIGINAL_LEFT_OUTER']);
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
  const supplied = fourOriginals('left_inner');
  assert.equal(views.validOriginalSet(supplied), true);
  assert.equal(views.snapshotOriginals(supplied).length, 4);
  const master = views.planDesignImages('master', supplied);
  assert.equal(master.files.length, 1);
  assert.doesNotMatch(master.fields.imageRoles, /ORIGINAL_LEFT_INNER/);
  assert.equal(views.validateViewRequest(master.fields.referenceVersion, 'master', 'left_outer', master.fields.imageRoles, master.files.length), 'INPUT 1: ORIGINAL_LEFT_OUTER');
  const top = views.planDesignImages('view', supplied, 'master', undefined, 'pair_top');
  assert.equal(top.files.length, 3);
  assert.throws(() => views.planDesignImages('view', supplied, 'master', undefined, 'left_inner'), /不会补造/);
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

test('legacy draft labels remain inner and all current views lock protected regions to original', () => {
  assert.equal(views.draftViewLabels()[1], '左内侧（旧稿）');
  assert.equal(views.draftViewLabels('target-canvas-v3')[1], '右外侧（旧稿）');
  assert.equal(views.draftViewLabels(views.VIEW_CONTRACT_VERSION)[1], '左内侧');
  assert.equal(views.isCurrentDraft(), false);
  assert.equal(views.isCurrentDraft('target-canvas-v4'), true);
  assert.equal(views.isCurrentDraft('target-canvas-v5'), true);
  assert.equal(views.isCurrentDraft('target-canvas-v7'), true);
  for (const view of views.finishedViews) for (const mode of ['view', 'modify', 'repair', 'redesign']) {
    const prompt = views.targetViewContract(view.id, mode);
    assert.match(prompt, /HARD LOCK/);
    assert.match(prompt, /entire tongue including its label, trim and edges/);
    assert.match(prompt, /complete collar\/foot-opening binding, piping and top rim nearest the lining/);
    assert.ok(prompt.includes(`ORIGINAL_${view.id.toUpperCase()}`));
    assert.match(prompt, mode === 'view' ? /REGISTERED DERIVED-VIEW TRANSFER/ : /PIXEL-REGISTRATION LOCK/);
    assert.match(prompt, /Do not move, rotate, widen, narrow, lengthen, shorten, reshape, crop, add or remove/);
    assert.match(prompt, /ANGLE IDENTITY LOCK/);
  }
  assert.match(views.targetViewContract('left_outer', 'view'), /same toe direction.*Never mirror/);
  assert.match(views.targetViewContract('left_inner', 'view'), /same toe direction.*Never mirror/);
  assert.match(views.targetViewContract('pair_heels', 'view'), /rear view of TWO heels.*No overhead camera/);
  assert.match(views.targetViewContract('pair_45', 'view'), /oblique 45-degree.*never output an overhead\/top view/);
  assert.match(views.targetViewContract('pair_top', 'view'), /overhead\/top view.*Never output a 45-degree/);
});

test('master keeps structure registered without asking for a minimal visual change', () => {
  const prompt = views.targetViewContract('left_outer', 'master');
  assert.match(prompt, /STRUCTURE-REGISTRATION LOCK/);
  assert.match(prompt, /first map every visible outer surface as editable solid, material-limited or protected/);
  assert.match(prompt, /Shoe height and side-band thickness change emphasis only, never editable eligibility/);
  assert.match(prompt, /Assign every significant editable solid region a role as primary, secondary, connected continuation or intentional supporting neutral/);
  assert.match(prompt, /Do not leave an obvious editable island untouched by omission/);
  assert.doesNotMatch(prompt, /perform a minimal in-place edit/);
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
  assert.match(pair, /one physical left shoe and one physical right shoe/);
  assert.match(pair, /classify each visible shoe face once as LEFT OUTER\/LATERAL, LEFT INNER\/MEDIAL, RIGHT OUTER\/LATERAL or RIGHT INNER\/MEDIAL/);
  assert.match(pair, /Outer and inner masks must never overlap/);
  assert.match(pair, /every visible OUTER\/LATERAL face.*must retain and fully transfer the approved left-outer master design/);
  assert.match(pair, /never restore a visible outer face to ORIGINAL_PAIR_45/);
  assert.match(pair, /every visible INNER\/MEDIAL face may receive only an actual toe-end wrap and actual heel-end wrap/);
  assert.match(pair, /every other pixel on an inner face remains ORIGINAL_PAIR_45/);
  assert.match(pair, /OUTER\/LATERAL design, TOE-END WRAP and HEEL-END WRAP/);
  assert.match(pair, /Do not add or continue a strap on any inner face/);
  assert.match(pair, /occluded design stays occluded/);
  const top = views.targetViewContract('pair_top', 'view');
  assert.match(top, /ORIGINAL_PAIR_TOP/);
  assert.match(top, /immutable overhead camera canvas/);
  assert.match(top, /lace centerline and little-toe side/);
  assert.match(top, /lateral top rim, outer eyestay, outer vamp\/quarter edge, outer-upper patch and visible midsole-sidewall edge/);
  assert.match(top, /DESIGN_MASTER is the mandatory appearance source/);
  assert.match(top, /MUST show clear master-derived design evidence on BOTH shoes/);
  assert.match(top, /mirrored anatomically between left and right/);
  assert.match(top, /Transfer the toe or heel mask only when DESIGN_MASTER visibly changed that exact region/);
  assert.match(top, /Transfer complete laces only when the master actually changed ordinary removable laces/);
  assert.match(top, /OUTER\/LATERAL, TOE-UPPER WRAP and EXTERIOR-HEEL WRAP masks/);
  assert.match(top, /center medial midfoot, arch-side panels, medial Logos and their carrier panels/);
  assert.match(top, /Never flatten or stretch artwork across unrelated surfaces/);
  assert.match(top, /exact shoe lengths, widths, toe directions, rotations, left\/right spacing, crop, openings, lace geometry, overlap and asymmetry/);
  assert.match(top, /MUST NOT return the untouched or near-untouched ORIGINAL_PAIR_TOP/);
  const topRevision = views.targetViewContract('pair_top', 'modify');
  assert.match(topRevision, /CURRENT_TARGET as the immutable overhead edit canvas/);
  assert.match(topRevision, /ORIGINAL_PAIR_TOP only to verify its original geometry/);
});

test('rear view mirrors an actual heel design and stops before medial quarter', () => {
  const heels = views.targetViewContract('pair_heels', 'view');
  assert.match(heels, /ORIGINAL_PAIR_HEELS as the immutable rear camera canvas/);
  assert.match(heels, /EXTERIOR-HEEL WRAP mask only from visible master changes/);
  assert.match(heels, /rear-facing heel panel of BOTH shoes, mirrored anatomically/);
  assert.match(heels, /stop at the first original seam before the medial quarter/);
  assert.match(heels, /do not leave an actually designed master heel unchanged/);
  assert.match(heels, /ground-contact outsole/);
});

test('left-inner stays on its matching original and permits only approved toe or heel continuity', () => {
  const inner = views.targetViewContract('left_inner', 'view');
  assert.match(inner, /ORIGINAL_LEFT_INNER/);
  assert.match(inner, /Do not add or continue a strap, outer-side artwork, palette, gradient, spray, symbol, Logo treatment, panel recoloring or new design/);
  assert.match(inner, /Create TOE-END WRAP only when.*create HEEL-END WRAP only when/);
  assert.match(inner, /stop at the first original seam or transition toward the medial midfoot/);
  assert.match(inner, /medial Logo and carrier panel/);
  assert.match(inner, /union of only two optional end masks: TOE-END WRAP and HEEL-END WRAP/);
  assert.match(inner, /Outside those two end masks, copy ORIGINAL_LEFT_INNER exactly with zero changes/);
  assert.match(inner, /Do not add or continue a strap/);
  assert.match(inner, /physical toe and heel ends only, never an independent inner-side design/);
  assert.equal(views.leftInnerNeedsRendering('本款不增加绑带；左内侧可见延续：无需生成；鞋头策略：鞋头鞋面保留原色作为整体留白'), true);
  assert.equal(views.leftInnerNeedsRendering('本款不增加绑带；左内侧可见延续：需要生成；只延续主稿已经设计的鞋头鞋面'), true);
  assert.equal(views.leftInnerNeedsRendering('增加绑带；包绕鞋整体前半部分'), true);
  assert.equal(views.leftInnerNeedsRendering('本款不增加绑带；左内侧可见延续：无需生成；整体鞋帮设计骨架：外侧后腰到前掌连续'), true);
  assert.equal(views.leftInnerNeedsRendering('旧稿；鞋头策略：鞋头鞋面延续主设计的新图案'), true);
  assert.equal(views.leftInnerNeedsRendering('旧稿；整体鞋帮设计骨架：外侧后腰到前掌连续'), true);
});

// Actual route transport with a fake relay: no production API calls or image fees.
globalThis.__shoeViews = views;
let source = readFileSync(new URL('../app/api/design/route.ts', import.meta.url), 'utf8');
source = source.replace("import { requireInternalUser } from '@/lib/internal-auth';", 'const requireInternalUser = async () => globalThis.__shoeAuthDenied ? {response: Response.json({error:"denied"},{status:403})} : {};');
source = source.replace("import { targetViewContract, validateViewRequest, type FinishedViewId, type ImageMode } from '@/lib/design-views';", 'const {targetViewContract,validateViewRequest} = globalThis.__shoeViews;');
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
  const plan = views.planDesignImages(mode, photoFiles, new File(['master'], 'master.png'), new File(['current'], 'current.png'), views.finishedViews.some(v => v.id === target) ? target : 'left_outer');
  const body = new FormData();
  Object.entries({ ...plan.fields, mode, targetView: target, angle: views.finishedViews.find(v => v.id === target)?.label || target, theme: '测试主题', dna: '保持主稿', relayBaseUrl: 'https://relay.example/v1', relayApiKey: 'test-only', ...override }).forEach(([k,v]) => body.append(k, v));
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
    const request = makeRequest('view', 'pair_top', { transport: 'prepare-direct', imageCount: '3' });
    const response = await route.POST(request);
    assert.equal(response.status, 200);
    const result = await response.json();
    assert.equal(result.endpoint, 'https://relay.example/v1/images/edits');
    assert.equal(result.model, 'gpt-image-2');
    assert.match(result.prompt, /ORIGINAL_PAIR_TOP/);
  assert.match(result.prompt, /DERIVED VIEW TRANSFER — HIGHEST PRIORITY/);
  assert.match(result.prompt, /TOP-VIEW DESIGN TRANSFER — NON-EMPTY RESULT REQUIRED/);
  assert.match(result.prompt, /clear, visible design evidence on BOTH shoes/);
    assert.doesNotMatch(result.prompt, /INDEPENDENT STYLE IDENTITY/);
    assert.equal(calls, 0);
  } finally { globalThis.fetch = saved; }
});

test('full-panel master prompt permits one independent focus or several complete recolored surfaces', async () => {
  const request = makeRequest('master', 'left_outer', {
    transport: 'prepare-direct', imageCount: '1',
    styleDirective: '创作模式=LIBRARY-RECOMBINATION。认证风格=撞色。配色资料=冷暖关系。',
    dna: '单一生成流程：分析左外侧后生成整体构图。材质证据：天然皮革。',
  });
  const response = await route.POST(request);
  assert.equal(response.status, 200);
  const result = await response.json();
  assert.match(result.prompt, /MASTER PRODUCTION BOUNDARY/);
  assert.match(result.prompt, /must not choose the design/);
  assert.match(result.prompt, /original brand stripes and their central\/surrounding carrier panels/);
  assert.match(result.prompt, /Closed perforated backing remains editable/);
  assert.match(result.prompt, /Split any permitted mark at gaps without filling or bridging voids/);
  assert.match(result.prompt, /transfer the reference's change logic, scale, region role, edge language, Logo role and near\/far hierarchy/);
  assert.match(result.prompt, /FINAL NEGATIVE MASK — ZERO DESIGN IS ALLOWED HERE/);
  assert.match(result.prompt, /This negative mask outranks the palette, style, theme, composition and surface-completion instructions/);
});

test('tongue and collar recovery uses the original only as a tight protected-area donor', async () => {
  const response = await route.POST(makeRequest('restore_protected', 'left_outer', {
    transport: 'prepare-direct', imageCount: '2', instruction: '恢复鞋舌与鞋口边缘',
  }));
  assert.equal(response.status, 200);
  const result = await response.json();
  assert.match(result.prompt, /PROTECTED-AREA DONOR RESTORE — HIGHEST AND FINAL PRIORITY/);
  assert.match(result.prompt, /INPUT 1 CURRENT_TARGET is the only output canvas/);
  assert.match(result.prompt, /INPUT 2 ORIGINAL_LEFT_OUTER is a donor for ONLY/);
  assert.match(result.prompt, /Outside that composite mask, preserve INPUT 1 nearly pixel-for-pixel/);
  assert.match(result.prompt, /Do not use INPUT 2 as a whole-shoe replacement/);
  assert.doesNotMatch(result.prompt, /LIBRARY-GROUNDED DESIGN BRIEF/);
});

test('derived-view geometry retry returns an explicit original-canvas correction prompt', async () => {
  const request = makeRequest('view', 'pair_45', {
    transport: 'prepare-direct', imageCount: '3',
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
    transport: 'prepare-direct', imageCount: '4', instruction: '只恢复右内侧原鞋颜色',
  });
  const response = await route.POST(request);
  assert.equal(response.status, 200);
  const result = await response.json();
  assert.match(result.prompt, /IN-PLACE SELECTED-IMAGE REVISION — HIGHEST PRIORITY/);
  assert.match(result.prompt, /return exactly one replacement image for that same selected slot/);
  assert.match(result.prompt, /只恢复右内侧原鞋颜色/);
  assert.doesNotMatch(result.prompt, /INDEPENDENT STYLE IDENTITY/);
  assert.doesNotMatch(result.prompt, /CREATE A NEW MASTER DRAFT/);
  assert.match(result.prompt, /PAIR OUTER\/INNER FACE MAP — HIGHEST AND FINAL PRIORITY/);
  assert.match(result.prompt, /every visible OUTER\/LATERAL face must retain and visibly carry/);
  assert.match(result.prompt, /overrides every earlier instruction about visible surfaces/);
});

test('45-degree generation ends with a mutually exclusive outer and inner face map', async () => {
  const response = await route.POST(makeRequest('view', 'pair_45', { transport: 'prepare-direct', imageCount: '3' }));
  assert.equal(response.status, 200);
  const result = await response.json();
  assert.match(result.prompt, /PAIR OUTER\/INNER FACE MAP — HIGHEST AND FINAL PRIORITY/);
  assert.ok(result.prompt.lastIndexOf('PAIR OUTER/INNER FACE MAP') > result.prompt.lastIndexOf('DERIVED-VIEW PRODUCTION BOUNDARY'));
  assert.match(result.prompt, /outer and inner masks are mutually exclusive and may never overlap/);
  assert.match(result.prompt, /Never copy ORIGINAL_PAIR_45 appearance back over a visible outer face/);
  assert.match(result.prompt, /INNER LIMIT: every visible INNER\/MEDIAL face may change only inside two optional masks/);
  assert.match(result.prompt, /FINAL 45-DEGREE OUTPUT AUDIT — LAST INSTRUCTION WINS/);
});

test('left-inner generation ends with an immutable two-end-only edit mask', async () => {
  const response = await route.POST(makeRequest('view', 'left_inner', { transport: 'prepare-direct', imageCount: '3' }));
  assert.equal(response.status, 200);
  const result = await response.json();
  assert.match(result.prompt, /LEFT-INNER TWO-END EDIT MASK — HIGHEST AND FINAL PRIORITY/);
  assert.ok(result.prompt.lastIndexOf('LEFT-INNER TWO-END EDIT MASK') > result.prompt.lastIndexOf('DERIVED-VIEW PRODUCTION BOUNDARY'));
  assert.match(result.prompt, /only pixels that may change are inside two independently verified optional masks/);
  assert.match(result.prompt, /Outside the union of those two masks, copy ORIGINAL_LEFT_INNER exactly and make zero changes/);
  assert.match(result.prompt, /Do not continue or add any strap on this view/);
  assert.match(result.prompt, /FINAL LEFT-INNER OUTPUT AUDIT — LAST INSTRUCTION WINS/);
  assert.match(result.prompt, /toe must remain on the same side of the frame as ORIGINAL_LEFT_INNER/);
  assert.match(result.prompt, /never horizontally flip, mirror, rotate, or substitute DESIGN_MASTER/);
  assert.ok(result.prompt.lastIndexOf('FINAL LEFT-INNER OUTPUT AUDIT') > result.prompt.lastIndexOf('LEFT-INNER TWO-END EDIT MASK'));
});

test('rear and overhead prompts end with mandatory master-transfer audits', async () => {
  const heelsResponse = await route.POST(makeRequest('view', 'pair_heels', { transport: 'prepare-direct', imageCount: '3' }));
  assert.equal(heelsResponse.status, 200);
  const heels = await heelsResponse.json();
  assert.match(heels.prompt, /FINAL REAR-HEEL OUTPUT AUDIT — LAST INSTRUCTION WINS/);
  assert.match(heels.prompt, /BOTH rear-facing heel panels must visibly carry that approved color/);
  assert.match(heels.prompt, /returning either affected heel unchanged from ORIGINAL_PAIR_HEELS is an incomplete transfer/);

  const topResponse = await route.POST(makeRequest('view', 'pair_top', { transport: 'prepare-direct', imageCount: '3' }));
  assert.equal(topResponse.status, 200);
  const top = await topResponse.json();
  assert.match(top.prompt, /FINAL OVERHEAD OUTPUT AUDIT — LAST INSTRUCTION WINS/);
  assert.match(top.prompt, /little-toe\/lateral half relative to its own lace centerline/);
  assert.match(top.prompt, /BOTH shoes must show clear corresponding design evidence/);
  assert.match(top.prompt, /returning ORIGINAL_PAIR_TOP or a near-unchanged copy is an incomplete transfer/);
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
  const saved = globalThis.fetch;
  const sent = [];
  globalThis.fetch = async (_url, init) => {
    sent.push(init.body);
    return Response.json({ data: [{ b64_json: 'fixture' }] });
  };
  try {
    for (const target of views.finishedViews.map(v => v.id)) {
      for (const mode of ['view', 'modify', 'repair']) {
        const response = await route.POST(makeRequest(mode, target));
        assert.equal(response.status, 200, await response.clone().text());
        const outbound = sent.at(-1);
        const files = outbound.getAll('image[]');
        const expectedOriginals = target === 'left_outer' ? [target + '.png'] : [target + '.png', 'left_outer.png'];
        assert.equal(files.length, mode === 'view' ? (target === 'left_outer' ? 2 : 3) : (target === 'left_outer' ? 3 : 4));
        assert.deepEqual(files.filter(f => !['master.png','current.png'].includes(f.name)).map(f => f.name).sort(), expectedOriginals.sort());
        assert.equal(files[0].name, mode === 'view' ? target + '.png' : 'current.png');
        assert.equal(files[mode === 'view' ? 1 : 2].name, 'master.png');
        if (mode !== 'view') assert.equal(files[1].name, target + '.png');
        assert.match(outbound.get('prompt'), /IMAGE ROLE MANIFEST/);
        assert.match(outbound.get('prompt'), /DERIVED-VIEW PRODUCTION BOUNDARY — TRANSFER ONLY/);
        assert.match(outbound.get('prompt'), /first input named by the manifest is the sole output canvas/);
        assert.match(outbound.get('prompt'), /ORIGINAL_LEFT_OUTER and DESIGN_MASTER are evidence only and can never become the output canvas/);
        assert.match(outbound.get('prompt'), /Never mirror, rotate, swap, reconstruct or substitute a shoe/);
        assert.match(outbound.get('prompt'), /Reproject those changes onto the same physical surfaces visible in the target angle/);
        assert.match(outbound.get('prompt'), /Medial middle surfaces stay target-original/);
        assert.match(outbound.get('prompt'), /Transfer cage, solid-overlay, non-metal Logo and eligible sidewall treatment only where the same physical designed surface is visible/);
        assert.doesNotMatch(outbound.get('prompt'), /ORIGINAL_LEFT_OUTER is the only master input and the only master canvas/);
        assert.doesNotMatch(outbound.get('prompt'), /CORE IMAGE BOUNDARIES/);
        assert.match(outbound.get('prompt'), /OPEN-MESH BASE-COLOR LOCK — FINAL MATERIAL PRIORITY/);
        assert.match(outbound.get('prompt'), /preserve the target original's base hue, lightness, saturation, tonal variation/);
        assert.match(outbound.get('prompt'), /never restores or erases the designed cage/);
        if (mode === 'modify') assert.match(outbound.get('prompt'), /CURRENT_TARGET is the one selected/);
      }
    }
    assert.equal((await route.POST(makeRequest('master', 'left_outer'))).status, 200);
    assert.equal(sent.at(-1).getAll('image[]').length, 1);
    assert.equal(sent.at(-1).getAll('image[]')[0].name, 'left_outer.png');
    assert.equal((await route.POST(makeRequest('redesign', 'left_outer', { instruction: '减少外侧线条，锁定鞋舌与鞋口包边' }))).status, 200);
    const redesign = sent.at(-1);
    assert.equal(redesign.getAll('image[]').length, 2);
    assert.equal(redesign.getAll('image[]')[0].name, 'current.png');
    assert.equal(redesign.getAll('image[]')[1].name, 'left_outer.png');
    assert.equal(redesign.getAll('image[]').some(file => file.name === 'master.png'), false);
    assert.match(redesign.get('prompt'), /CREATE A NEW MASTER DRAFT FROM CURRENT_TARGET/);
    assert.match(redesign.get('prompt'), /entire tongue and tongue label/);
    assert.match(redesign.get('prompt'), /collar\/foot-opening edge/);
    assert.match(redesign.get('prompt'), /separate new draft, not an overwrite/);
  } finally { globalThis.fetch = saved; }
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
