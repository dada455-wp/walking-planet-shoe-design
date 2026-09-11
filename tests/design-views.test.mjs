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

test('all originals are retained in master, derived views, repairs and master redesigns', () => {
  for (const mode of ['master', 'view', 'modify', 'repair', 'redesign']) {
    const plan = views.planDesignImages(mode, originals(), 'master', 'current');
    assert.deepEqual(plan.files.filter(f => f.startsWith('file:')).sort(), originals().map(v => v.file).sort());
    const roles = JSON.parse(plan.fields.imageRoles);
    assert.equal(roles.length, plan.files.length);
    assert.equal(plan.files.length, mode === 'master' ? 5 : mode === 'view' || mode === 'redesign' ? 6 : 7);
    assert.match(views.validateViewRequest(plan.fields.referenceVersion, mode, 'left_outer', plan.fields.imageRoles, plan.files.length), /ORIGINAL_LEFT_INNER/);
  }
});

test('one optional angle may be absent and only supplied target canvases are generated', () => {
  const supplied = fourOriginals('left_inner');
  assert.equal(views.validOriginalSet(supplied), true);
  assert.equal(views.snapshotOriginals(supplied).length, 4);
  const master = views.planDesignImages('master', supplied);
  assert.equal(master.files.length, 4);
  assert.doesNotMatch(master.fields.imageRoles, /ORIGINAL_LEFT_INNER/);
  assert.match(views.validateViewRequest(master.fields.referenceVersion, 'master', 'left_outer', master.fields.imageRoles, master.files.length), /ORIGINAL_PAIR_TOP/);
  const top = views.planDesignImages('view', supplied, 'master', undefined, 'pair_top');
  assert.equal(top.files.length, 5);
  assert.throws(() => views.planDesignImages('view', supplied, 'master', undefined, 'left_inner'), /不会补造/);
});

test('missing current image cannot be replaced by an outer master during repair', () => {
  assert.throws(() => views.planDesignImages('modify', originals(), 'master'), /尚未生成/);
  assert.throws(() => views.planDesignImages('redesign', originals()), /尚未生成/);
  assert.throws(() => views.planDesignImages('view', originals()), /缺少本款/);
});

test('old clients, stale master-first ordering and invalid targets fail closed', () => {
  const plan = views.planDesignImages('view', originals(), 'master', undefined, 'left_inner');
  assert.throws(() => views.validateViewRequest('target-canvas-v3', 'view', 'left_inner', plan.fields.imageRoles, 6), /旧版角度协议/);
  assert.throws(() => views.validateViewRequest(plan.fields.referenceVersion, 'view', 'right_outer', plan.fields.imageRoles, 6), /角度无效/);
  assert.throws(() => views.validateViewRequest(plan.fields.referenceVersion, 'view', 'left_inner', plan.fields.imageRoles, 5), /不匹配/);
  assert.throws(() => views.validateViewRequest(plan.fields.referenceVersion, 'master', 'pair_45', plan.fields.imageRoles, 6), /角度无效/);
  const stale = ['DESIGN_MASTER', ...views.originalViews.map(v => `ORIGINAL_${v.id.toUpperCase()}`)];
  assert.throws(() => views.validateViewRequest(plan.fields.referenceVersion, 'view', 'left_inner', JSON.stringify(stale), 6), /不匹配/);
});

test('legacy draft labels remain inner and all current views lock protected regions to original', () => {
  assert.equal(views.draftViewLabels()[1], '左内侧（旧稿）');
  assert.equal(views.draftViewLabels('target-canvas-v3')[1], '右外侧（旧稿）');
  assert.equal(views.draftViewLabels(views.VIEW_CONTRACT_VERSION)[1], '左内侧');
  assert.equal(views.isCurrentDraft(), false);
  assert.equal(views.isCurrentDraft('target-canvas-v4'), true);
  for (const view of views.finishedViews) for (const mode of ['view', 'modify', 'repair', 'redesign']) {
    const prompt = views.targetViewContract(view.id, mode);
    assert.match(prompt, /HARD LOCK/);
    assert.match(prompt, /entire tongue including its label, trim and edges/);
    assert.match(prompt, /complete collar\/foot-opening binding, piping and top rim nearest the lining/);
    assert.ok(prompt.includes(`ORIGINAL_${view.id.toUpperCase()}`));
    assert.match(prompt, /PIXEL-REGISTRATION LOCK/);
    assert.match(prompt, /Do not move, rotate, widen, narrow, lengthen, shorten, reshape, crop, add or remove/);
  }
});

test('master keeps structure registered without asking for a minimal visual change', () => {
  const prompt = views.targetViewContract('left_outer', 'master');
  assert.match(prompt, /STRUCTURE-REGISTRATION LOCK/);
  assert.match(prompt, /clearly visible and substantial surface redesign/);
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
  assert.match(pair, /identify each visible patch as LEFT\/RIGHT plus OUTER\/LATERAL or INNER\/MEDIAL/);
  assert.match(pair, /EVERY truly visible OUTER\/LATERAL patch/);
  assert.match(pair, /Preserve EVERY visible INNER\/MEDIAL main panel/);
  assert.match(pair, /occluded design stays occluded/);
  const top = views.targetViewContract('pair_top', 'view');
  assert.match(top, /ORIGINAL_PAIR_TOP/);
  assert.match(top, /immutable overhead camera canvas/);
  assert.match(top, /EVERY visible lateral rim, lateral vamp\/quarter edge, outer eyestay and outer-upper patch/);
  assert.match(top, /DESIGN_MASTER is the mandatory appearance source/);
  assert.match(top, /MUST visibly differ from ORIGINAL_PAIR_TOP/);
  assert.match(top, /same physical panel rather than demanding identical image coordinates/);
  assert.match(top, /toe upper, exterior heel or complete laces/);
  assert.match(top, /Keep BOTH medial-side main panels, tongues, lining, collar edges and soles unchanged/);
  assert.match(top, /Never flatten, stretch or wrap an outer-side graphic/);
  assert.match(top, /exact shoe lengths, widths, toe directions, rotations, left\/right spacing, crop, openings, lace geometry, overlap and asymmetry/);
  const topRevision = views.targetViewContract('pair_top', 'modify');
  assert.match(topRevision, /CURRENT_TARGET as the immutable overhead edit canvas/);
  assert.match(topRevision, /ORIGINAL_PAIR_TOP only to verify its original geometry/);
});

test('left-inner stays on its matching original and permits only approved toe, heel or strap continuity', () => {
  const inner = views.targetViewContract('left_inner', 'view');
  assert.match(inner, /ORIGINAL_LEFT_INNER/);
  assert.match(inner, /Do NOT transfer the outer-side palette, artwork, spray, symbols or panel recoloring/);
  assert.match(inner, /左内侧可见延续/);
  assert.match(inner, /toe upper and\/or exterior heel/);
  assert.match(inner, /view continuity, not medial-panel design/);
  assert.match(inner, /fully qualified whole-forefoot strap/);
  assert.match(inner, /neither approved toe\/heel continuity nor a qualified strap exists/);
  assert.match(inner, /protected reference view/);
  assert.equal(views.leftInnerNeedsRendering('本款不增加绑带；左内侧可见延续：无需生成；鞋头策略：鞋头鞋面保留原色作为整体留白'), false);
  assert.equal(views.leftInnerNeedsRendering('本款不增加绑带；左内侧可见延续：需要生成；只延续主稿已经设计的鞋头鞋面'), true);
  assert.equal(views.leftInnerNeedsRendering('增加绑带；包绕鞋整体前半部分'), true);
  assert.equal(views.leftInnerNeedsRendering('本款不增加绑带；左内侧可见延续：无需生成；整体鞋帮设计骨架：外侧后腰到前掌连续'), false);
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
    const request = makeRequest('view', 'pair_top', { transport: 'prepare-direct', imageCount: '6' });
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
    transport: 'prepare-direct', imageCount: '5',
    styleDirective: '整片改色执行级别：主模式。中腰主片整色。',
    dna: '整片改色执行级别：主模式。选择皮革、TPU和橡胶完整裁片。',
  });
  const response = await route.POST(request);
  assert.equal(response.status, 200);
  const result = await response.json();
  assert.match(result.prompt, /FULL-PANEL SURFACE RECOLOR — PRODUCTION BOUNDARY AFTER STYLE AND VIEW LOCKS/);
  assert.match(result.prompt, /Let the main style and visual reference choose one to three eligible panels/);
  assert.match(result.prompt, /OPEN MESH, ENGINEERED MESH, FLYKNIT AND OPEN KNIT are never full-panel candidates/);
  assert.match(result.prompt, /must never replace that style with a generic panel-color template/);
  assert.match(result.prompt, /separate color reference supplies only palette and area ratios/);
});

test('derived-view geometry retry returns an explicit original-canvas correction prompt', async () => {
  const request = makeRequest('view', 'pair_45', {
    transport: 'prepare-direct', imageCount: '6',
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
    transport: 'prepare-direct', imageCount: '7', instruction: '只恢复右内侧原鞋颜色',
  });
  const response = await route.POST(request);
  assert.equal(response.status, 200);
  const result = await response.json();
  assert.match(result.prompt, /IN-PLACE SELECTED-IMAGE REVISION — HIGHEST PRIORITY/);
  assert.match(result.prompt, /return exactly one replacement image for that same selected slot/);
  assert.match(result.prompt, /只恢复右内侧原鞋颜色/);
  assert.doesNotMatch(result.prompt, /INDEPENDENT STYLE IDENTITY/);
  assert.doesNotMatch(result.prompt, /CREATE A NEW MASTER DRAFT/);
});

test('logo restoration uses the original only as a tight logo donor and freezes the current design elsewhere', async () => {
  const request = makeRequest('modify', 'left_outer', {
    transport: 'prepare-direct', imageCount: '7', instruction: 'Logo部分还原成原鞋，其他不变',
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

test('actual route forwards every original with explicit roles for all output views and repairs', async () => {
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
        assert.equal(files.length, mode === 'view' ? 6 : 7);
        assert.deepEqual(files.filter(f => !['master.png','current.png'].includes(f.name)).map(f => f.name).sort(), views.originalViews.map(v => v.id + '.png').sort());
        assert.equal(files[0].name, mode === 'view' ? target + '.png' : 'current.png');
        assert.equal(files[mode === 'view' ? 1 : 2].name, 'master.png');
        if (mode !== 'view') assert.equal(files[1].name, target + '.png');
        assert.match(outbound.get('prompt'), /IMAGE ROLE MANIFEST/);
        assert.match(outbound.get('prompt'), /Production is a prerequisite/);
        assert.match(outbound.get('prompt'), /pending physical samples/);
        assert.match(outbound.get('prompt'), /not proof of manufacturability/);
        assert.match(outbound.get('prompt'), /BOTH INNER\/MEDIAL main side panels/);
        assert.match(outbound.get('prompt'), /NEVER recolor the entire suede region/);
        assert.match(outbound.get('prompt'), /nap recovery are ALL pending physical samples/);
        assert.match(outbound.get('prompt'), /HARD LOCK TO THE TARGET ORIGINAL/);
        assert.match(outbound.get('prompt'), /controlled, pixel-registered edit/);
        assert.match(outbound.get('prompt'), /Never move, rotate, widen, narrow, lengthen, shorten, reshape, crop, add or remove/);
        assert.match(outbound.get('prompt'), /editable OUTER UPPER/);
        assert.match(outbound.get('prompt'), /WHOLE-DESIGN COHERENCE IS MANDATORY/);
        assert.match(outbound.get('prompt'), /one dominant outer-upper visual idea/);
        assert.match(outbound.get('prompt'), /may focus on ONE complete toe, midfoot, outer-upper, rear-quarter or exterior-heel panel/);
        assert.match(outbound.get('prompt'), /A single high-contrast full-panel color or full-panel gradient can be the finished design/);
        assert.match(outbound.get('prompt'), /never force secondary echoes/);
        assert.match(outbound.get('prompt'), /Do not force linework, spray, drawing, symbols, distressing or extra visual effects/);
        assert.match(outbound.get('prompt'), /STRAP MULTI-CONDITION GATE/);
        assert.match(outbound.get('prompt'), /high-top.*sole is thick enough.*large\/deep tread.*continuous recessed groove or channel/);
        assert.match(outbound.get('prompt'), /If any condition is absent, ambiguous, hidden or merely inferred, OMIT THE STRAP/);
        assert.match(outbound.get('prompt'), /wrap around the WHOLE FRONT HALF/);
        assert.match(outbound.get('prompt'), /never hang below or rub on the ground-contact surface/);
        assert.match(outbound.get('prompt'), /LOGO GEOMETRY AND BRAND IDENTITY ARE ABSOLUTE/);
        assert.match(outbound.get('prompt'), /large non-metal Logo may be the design's primary HERO FEATURE/);
        assert.match(outbound.get('prompt'), /different original letters may use different colors/);
        assert.match(outbound.get('prompt'), /Metal Logo hardware is the only automatic no-recolor exception/);
        assert.match(outbound.get('prompt'), /uniformly enlarge the original Logo from its original shape/);
        assert.match(outbound.get('prompt'), /naturally occlude a limited portion/);
        assert.match(outbound.get('prompt'), /front toe bumper is a high-wear protection zone/);
        assert.match(outbound.get('prompt'), /TOE UPPER \/ vamp.*independent large graphic/);
        if (mode === 'modify') assert.match(outbound.get('prompt'), /CURRENT_TARGET is the one selected/);
      }
    }
    assert.equal((await route.POST(makeRequest('master', 'left_outer'))).status, 200);
    assert.equal(sent.at(-1).getAll('image[]').length, 5);
    assert.equal((await route.POST(makeRequest('redesign', 'left_outer', { instruction: '减少外侧线条，锁定鞋舌与鞋口包边' }))).status, 200);
    const redesign = sent.at(-1);
    assert.equal(redesign.getAll('image[]').length, 6);
    assert.equal(redesign.getAll('image[]')[0].name, 'current.png');
    assert.equal(redesign.getAll('image[]')[1].name, 'left_outer.png');
    assert.equal(redesign.getAll('image[]').some(file => file.name === 'master.png'), false);
    assert.match(redesign.get('prompt'), /CREATE A NEW MASTER DRAFT FROM CURRENT_TARGET/);
    assert.match(redesign.get('prompt'), /ENTIRE tongue/);
    assert.match(redesign.get('prompt'), /collar\/foot-opening binding, piping, top rim/);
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
