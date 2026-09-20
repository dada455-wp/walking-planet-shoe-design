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

test('legacy draft labels remain inner and derived views use the isolated locked contract', () => {
  assert.equal(views.draftViewLabels()[1], '左内侧（旧稿）');
  assert.equal(views.draftViewLabels('target-canvas-v3')[1], '右外侧（旧稿）');
  assert.equal(views.draftViewLabels(views.VIEW_CONTRACT_VERSION)[1], '左内侧');
  assert.equal(views.isCurrentDraft(), false);
  assert.equal(views.isCurrentDraft('target-canvas-v4'), true);
  assert.equal(views.isCurrentDraft('target-canvas-v5'), true);
  assert.equal(views.isCurrentDraft('target-canvas-v7'), true);
  for (const view of views.finishedViews) for (const mode of ['view', 'modify', 'repair']) {
    const prompt = views.targetViewContract(view.id, mode);
    assert.match(prompt, /LOCKED FIVE-VIEW TRANSFER CONTRACT locked-five-view-transfer-v1/);
    assert.match(prompt, /independent from master design generation/i);
    assert.match(prompt, /Preserve the tongue, tongue label, collar and opening edge/);
    assert.ok(prompt.includes(`ORIGINAL_${view.id.toUpperCase()}`));
    assert.match(prompt, /Never use any later evidence image as the canvas/);
    assert.doesNotMatch(prompt, /composition footprint|substantial dominant field|LIBRARY-GROUNDED DESIGN BRIEF/i);
  }
  assert.match(views.targetViewContract('left_inner', 'view'), /Never output a left-outer\/lateral view/);
  assert.match(views.targetViewContract('pair_heels', 'view'), /straight rear view of exactly TWO heels/);
  assert.match(views.targetViewContract('pair_45', 'view'), /uploaded oblique 45-degree arrangement/);
  assert.match(views.targetViewContract('pair_top', 'view'), /same overhead view of exactly TWO complete shoes/);
});

test('master keeps structure registered without asking for a minimal visual change', () => {
  const prompt = views.targetViewContract('left_outer', 'master');
  assert.match(prompt, /STRUCTURE-REGISTRATION LOCK/);
  assert.match(prompt, /first map every visible outer surface as eligible primary, material-limited support or protected/);
  assert.match(prompt, /build one coherent composition footprint/);
  assert.match(prompt, /one substantial dominant field or complete long path/);
  assert.match(prompt, /never reduce an expressive method to a tiny accent or cautious color touch/);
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
  assert.match(pair, /same TWO physical shoes/);
  assert.match(pair, /Classify each visible face once.*OUTER\/LATERAL or INNER\/MEDIAL/);
  assert.match(pair, /masks are mutually exclusive/);
  assert.match(pair, /physical outer face transfers the already approved master treatment/);
  assert.match(pair, /physical inner face is NOT a design canvas/);
  assert.match(pair, /only inside a verified TOE-END WRAP or HEEL-END WRAP/);
  assert.match(pair, /entire inner middle.*remain exactly original/);
  assert.match(pair, /Never extend the outer palette.*into an inner middle/);
  const top = views.targetViewContract('pair_top', 'view');
  assert.match(top, /ORIGINAL_PAIR_TOP/);
  assert.match(top, /same overhead view of exactly TWO complete shoes/);
  assert.match(top, /physical lateral top portions/);
  assert.match(top, /Both medial middles remain exactly original/);
  assert.match(top, /Never invent a top-view composition/);
  const topRevision = views.targetViewContract('pair_top', 'modify');
  assert.match(topRevision, /INPUT 1 CURRENT_TARGET is the immutable output canvas/);
  assert.match(topRevision, /ORIGINAL_PAIR_TOP is geometry evidence only/);
});

test('rear view mirrors an actual heel design and stops before medial quarter', () => {
  const heels = views.targetViewContract('pair_heels', 'view');
  assert.match(heels, /INPUT 1 ORIGINAL_PAIR_HEELS is the immutable output canvas/);
  assert.match(heels, /approved INDEPENDENT-LOWER-HEEL WRAP/);
  assert.match(heels, /complete padded collar-wrap panel/);
  assert.match(heels, /mirrored anatomically onto both shoes and stopped before the medial quarter/);
  assert.match(heels, /If the master did not visibly change that separate lower heel panel, keep both heel uppers original/);
  assert.match(heels, /ground-contact outsole/);
});

test('left-inner stays on its matching original and permits only approved toe or heel continuity', () => {
  const inner = views.targetViewContract('left_inner', 'view');
  assert.match(inner, /ORIGINAL_LEFT_INNER/);
  assert.match(inner, /Never output a left-outer\/lateral view/);
  assert.match(inner, /only two optional change masks are the physical TOE-END WRAP and the physical HEEL-END WRAP/);
  assert.match(inner, /Stop each mask at the first original seam or transition toward the medial midfoot/);
  assert.match(inner, /Every pixel outside those two end masks remains the output canvas/);
  assert.match(inner, /entire medial middle and quarter.*receive NO design, NO recolor and NO transferred outer artwork/);
  assert.match(inner, /never an independent design image/);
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
source = source.replace("import { derivedViewContract, targetViewContract, validateViewRequest, type FinishedViewId, type ImageMode } from '@/lib/design-views';", 'const {derivedViewContract,targetViewContract,validateViewRequest} = globalThis.__shoeViews;');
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
    assert.match(result.prompt, /FIVE-VIEW ANGLE TRANSFER ONLY/);
    assert.match(result.prompt, /LOCKED FIVE-VIEW TRANSFER CONTRACT locked-five-view-transfer-v1/);
    assert.match(result.prompt, /Never invent a top-view composition/);
    assert.doesNotMatch(result.prompt, /INDEPENDENT STYLE IDENTITY/);
    assert.doesNotMatch(result.prompt, /LIBRARY-GROUNDED DESIGN BRIEF|composition footprint|substantial dominant field/i);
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
  assert.match(result.prompt, /Closed perforated backing remains eligible/);
  assert.match(result.prompt, /Split every mark at holes and gaps without filling or bridging voids/);
  assert.match(result.prompt, /MASTER CREATIVE TASK CARD/);
  assert.match(result.prompt, /COMPOSITION FREEDOM/);
  assert.match(result.prompt, /derive one memorable design idea from that meaning/);
  assert.match(result.prompt, /A making effect is never the design highlight/);
  assert.match(result.prompt, /FINAL NEGATIVE MASK — ZERO DESIGN IS ALLOWED HERE/);
  assert.match(result.prompt, /COMPLETE PADDED COLLAR-WRAP PANEL/);
  assert.match(result.prompt, /Its location at the rear quarter does not make it an exterior-heel design surface/);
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
  assert.match(result.prompt, /complete padded leather or synthetic collar-wrap panel/);
  assert.match(result.prompt, /whole collar-wrap panel as one tight seam-bounded donor mask/);
  assert.match(result.prompt, /Outside that composite mask, preserve INPUT 1 nearly pixel-for-pixel/);
  assert.match(result.prompt, /Do not use INPUT 2 as a whole-shoe replacement/);
  assert.doesNotMatch(result.prompt, /LIBRARY-GROUNDED DESIGN BRIEF/);
});

test('derived views protect the full padded collar wrap and transfer only a separate lower heel panel', async () => {
  const top = await route.POST(makeRequest('view', 'pair_top', { transport: 'prepare-direct', imageCount: '3' }));
  const heels = await route.POST(makeRequest('view', 'pair_heels', { transport: 'prepare-direct', imageCount: '3' }));
  assert.equal(top.status, 200);
  assert.equal(heels.status, 200);
  const topPrompt = (await top.json()).prompt;
  const heelPrompt = (await heels.json()).prompt;
  assert.match(topPrompt, /Never recolor the complete padded collar-wrap panel/);
  assert.match(heelPrompt, /INDEPENDENT-LOWER-HEEL WRAP/);
  assert.match(heelPrompt, /copy each complete padded collar-wrap panel/i);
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
  assert.match(result.prompt, /PAIR 45-DEGREE OUTER\/INNER CONTRACT — FINAL AND LAST INSTRUCTION/);
  assert.match(result.prompt, /physical inner face is NOT a design canvas/);
  assert.match(result.prompt, /independent from master design generation/i);
});

test('45-degree generation ends with a mutually exclusive outer and inner face map', async () => {
  const response = await route.POST(makeRequest('view', 'pair_45', { transport: 'prepare-direct', imageCount: '3' }));
  assert.equal(response.status, 200);
  const result = await response.json();
  assert.match(result.prompt, /PAIR 45-DEGREE OUTER\/INNER CONTRACT — FINAL AND LAST INSTRUCTION/);
  assert.match(result.prompt, /masks are mutually exclusive/);
  assert.match(result.prompt, /physical outer face transfers the already approved master treatment/);
  assert.match(result.prompt, /physical inner face is NOT a design canvas/);
  assert.match(result.prompt, /only inside a verified TOE-END WRAP or HEEL-END WRAP/);
  assert.doesNotMatch(result.prompt, /LIBRARY-GROUNDED DESIGN BRIEF|composition footprint|substantial dominant field/i);
});

test('left-inner generation ends with an immutable two-end-only edit mask', async () => {
  const response = await route.POST(makeRequest('view', 'left_inner', { transport: 'prepare-direct', imageCount: '3' }));
  assert.equal(response.status, 200);
  const result = await response.json();
  assert.match(result.prompt, /LEFT-INNER IMMUTABLE SIDE CONTRACT — FINAL AND LAST INSTRUCTION/);
  assert.match(result.prompt, /Never output a left-outer\/lateral view/);
  assert.match(result.prompt, /only two optional change masks are the physical TOE-END WRAP and the physical HEEL-END WRAP/);
  assert.match(result.prompt, /Every pixel outside those two end masks remains the output canvas/);
  assert.match(result.prompt, /entire medial middle and quarter.*receive NO design, NO recolor and NO transferred outer artwork/);
  assert.doesNotMatch(result.prompt, /LIBRARY-GROUNDED DESIGN BRIEF|composition footprint|substantial dominant field/i);
});

test('rear and overhead prompts end with mandatory master-transfer audits', async () => {
  const heelsResponse = await route.POST(makeRequest('view', 'pair_heels', { transport: 'prepare-direct', imageCount: '3' }));
  assert.equal(heelsResponse.status, 200);
  const heels = await heelsResponse.json();
  assert.match(heels.prompt, /PAIR-HEEL CONTRACT — FINAL AND LAST INSTRUCTION/);
  assert.match(heels.prompt, /INDEPENDENT-LOWER-HEEL WRAP/);
  assert.match(heels.prompt, /If the master did not visibly change that separate lower heel panel, keep both heel uppers original/);

  const topResponse = await route.POST(makeRequest('view', 'pair_top', { transport: 'prepare-direct', imageCount: '3' }));
  assert.equal(topResponse.status, 200);
  const top = await topResponse.json();
  assert.match(top.prompt, /PAIR-TOP CONTRACT — FINAL AND LAST INSTRUCTION/);
  assert.match(top.prompt, /physical lateral top portions/);
  assert.match(top.prompt, /Both medial middles remain exactly original/);
  assert.match(top.prompt, /Never invent a top-view composition/);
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
        assert.match(outbound.get('prompt'), /LOCKED FIVE-VIEW TRANSFER CONTRACT locked-five-view-transfer-v1/);
        assert.match(outbound.get('prompt'), /immutable output canvas/);
        assert.match(outbound.get('prompt'), /Never use any later evidence image as the canvas/);
        assert.match(outbound.get('prompt'), /may not choose a style, compose, redesign, enlarge coverage, add detail or make the result more expressive/);
        assert.match(outbound.get('prompt'), /When a surface identity, side, wrap or visibility is uncertain, leave that area exactly as the output canvas/);
        assert.doesNotMatch(outbound.get('prompt'), /ORIGINAL_LEFT_OUTER is the only master input and the only master canvas/);
        assert.doesNotMatch(outbound.get('prompt'), /CORE IMAGE BOUNDARIES/);
        assert.doesNotMatch(outbound.get('prompt'), /LIBRARY-GROUNDED DESIGN BRIEF|composition footprint|substantial dominant field/i);
        if (mode === 'modify') assert.match(outbound.get('prompt'), /INPUT 1 CURRENT_TARGET is the immutable output canvas/);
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

test('browser transport names every evidence image by its locked role and sends no design brief to derived views', () => {
  const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
  assert.match(page, /const roleNamedFiles = files\.map/);
  assert.match(page, /input-\$\{index \+ 1\}-\$\{role\.toLowerCase\(\)\.replaceAll\('_', '-'\)\}/);
  assert.match(page, /roleNamedFiles\.forEach\(\(file\) => outbound\.append\('image\[\]'/);
  assert.match(page, /roleNamedFiles\.forEach\(\(file\) => form\.append\('images'/);
  assert.ok((page.match(/mode: 'view',[\s\S]{0,180}styleDirective: '',[\s\S]{0,80}dna: ''/g) || []).length >= 2);
});
