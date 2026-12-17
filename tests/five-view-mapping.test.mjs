import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import {modules,createRouteFixture} from './helpers/design-workflow-fixture.mjs';
import * as views from '../lib/design-views.ts';
import * as detailReview from '../lib/original-detail-review.ts';
import * as laceNeed from '../lib/lace-design-need.ts';
import * as laceEntities from '../lib/lace-entity-plan.ts';
import * as laceDesign from '../lib/lace-design.ts';
import * as rulePolicy from '../lib/design-rule-policy.ts';

const originals = () => views.originalViews.map(view => ({ viewId: view.id, file: new File([`original:${view.id}:own-seams-own-logo`], `${view.id}.png`) }));

for (const sourceDirection of ['toe-left', 'toe-right']) for (const targetDirection of ['toe-left', 'toe-right']) {
  test(`anatomy is independent of screen direction: ${sourceDirection} -> ${targetDirection}`, () => {
    const medial = views.surfaceTransferRoute('left_inner', 'L', 'medial', sourceDirection, targetDirection);
    assert.equal(medial.semanticFootMirror, false);
    assert.equal(medial.panelMapping, 'adapt_to_original_medial_panels');
    assert.equal(medial.structureRole, 'ORIGINAL_LEFT_INNER');
    const right = views.surfaceTransferRoute('pair_45', 'R', 'medial', sourceDirection, targetDirection);
    assert.equal(right.semanticFootMirror, true);
    assert.equal(right.designRole, 'DESIGN_LEFT_INNER');
    assert.equal(right.structureRole, 'ORIGINAL_PAIR_45');
    assert.equal(right.mirrorScope, 'authorized_design_layers_only');
    assert.equal(right.protectedAssets, 'target_original_logo_text_material_panels_seams_and_sole');
  });
}

test('pair routing uses each actually visible face and never its frame position', () => {
  const plan = views.viewMappingPlan('pair_45');
  assert.equal(plan.outerAuthority, 'DESIGN_MASTER');
  assert.equal(plan.innerAuthority, 'DESIGN_LEFT_INNER_locked_final');
  assert.equal('designAuthority' in plan, false);
  assert.equal(views.viewMappingPlan('left_inner').innerAuthority, 'derive_once_from_DESIGN_MASTER_on_ORIGINAL_LEFT_INNER');
  assert.deepEqual(plan.routes.map(route => [route.targetFoot, route.targetSurface, route.designRole]), [
    ['L', 'lateral', 'DESIGN_MASTER'], ['L', 'medial', 'DESIGN_LEFT_INNER'],
    ['R', 'lateral', 'DESIGN_MASTER'], ['R', 'medial', 'DESIGN_LEFT_INNER'],
  ]);
  assert.ok(plan.routes.every(route => route.visibility === 'target_original_visible_pixels_only'));
  assert.equal(plan.unknownSurfaceAction, 'preserve_target_original_and_mark_unverified');
  assert.equal(plan.deliveryGrade, 'concept');
  assert.equal(plan.visualReview, 'not_checked');
  assert.throws(() => views.surfaceTransferRoute('pair_45', 'unknown', 'medial'), /未确认/);
  assert.throws(() => views.surfaceTransferRoute('left_inner', 'R', 'medial'), /不匹配/);
});

test('failed, pending and mismatched-master inner states never become downstream evidence', () => {
  const key = views.innerSourceKey('master-a', 'end_wrap_only');
  assert.equal(views.readyInnerDesign({ image: 'fixed-medial', status: 'ready', sourceKey: key }, key), 'fixed-medial');
  for (const status of ['waiting', 'generating', 'error']) assert.equal(views.readyInnerDesign({ image: 'old-medial', status, sourceKey: key }, key), undefined);
  for (const sourceKey of [undefined, views.innerSourceKey('master-b', 'end_wrap_only'), views.innerSourceKey('master-a', 'mirror_outer')]) {
    assert.equal(views.readyInnerDesign({ image: 'old-medial', status: 'ready', sourceKey }, key), undefined);
  }
  assert.equal(views.isCurrentDraft('target-canvas-v20'), false);
  assert.equal(views.canUpgradeFiveViewDraft('target-canvas-v20', originals()), true);
});

test('source snapshot rejects master/inner changes and in-flight local master edits', () => {
  const expected = { master: 'master-a', policy: 'mirror_outer', inner: 'medial-a' };
  const current = { ...expected, masterStatus: 'ready', innerStatus: 'ready' };
  assert.equal(views.viewSourcesStillCurrent(expected, current), true);
  for (const changed of [{ master: 'master-b' }, { policy: 'end_wrap_only' }, { inner: 'medial-b' }, { innerStatus: 'error' }, { masterStatus: 'generating' }]) {
    assert.equal(views.viewSourcesStillCurrent(expected, { ...current, ...changed }), false);
  }
  assert.deepEqual(views.settleViewRun(['ready', 'generating', 'ready', 'generating', 'error'], new Set([3])), ['ready', 'generating', 'ready', 'waiting', 'error']);
});

// Execute actual frontend orchestration with fake image bytes and a fake relay.
// AST extraction keeps this test tied to the application functions, not a copied workflow.
const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
const ast = ts.createSourceFile('page.tsx', page, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
function extract(name) {
  let found;
  function visit(node) { if (ts.isFunctionDeclaration(node) && node.name?.text === name) found = node.getText(ast); ts.forEachChild(node, visit); }
  visit(ast); assert.ok(found, `Missing application function ${name}`); return found;
}
const appFunctions = ['draftInnerPolicy', 'ensureViews', 'ensureViewsUnlocked', 'regenerateViews', 'regenerateViewsUnlocked', 'revise', 'reviseUnlocked', 'restorePreviousMasterRevision'].map(extract).join('\n');
const compiledApp = ts.transpileModule(appFunctions, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
function workflow(policy = 'end_wrap_only', seed = {}, relay = async () => undefined, detailGate = async () => undefined) {
  const state = { current: [{ id: 'draft-1', imageUrl: 'master-a', status: 'ready', views: ['master-a'], viewStatus: ['ready', 'waiting', 'waiting', 'waiting', 'waiting'], originals: originals(), viewVersion: views.VIEW_CONTRACT_VERSION, innerDesignMode: policy === 'none' ? 'end_wrap_only' : policy, innerTreatment: policy, name: 'fixture', dna: '', nonce: 'nonce', ...seed }] };
  const calls = [], messages = [], picks = [];
  const update = (id, updater) => { state.current = state.current.map(item => item.id === id ? updater(item) : item); };
  const context = {
    ...modules, setViewTaskCount:()=>{}, generationStarted:{current:false}, pausedDraftIdsRef:{current:new Set()},setDraftPaused:()=>{}, runStateRef:{current:'idle'}, setWorkflowState:()=>{}, upstreamOriginalDetailGate: detailGate, setActiveId: () => {}, draftsRef: state, fiveViewRuns: { current: new Set() }, d: state.current[0], picks, prompt: '', serviceReady: true,
    RESTORE_TONGUE_COLLAR_PROMPT: 'restore-protected-fixture', draftStyleDirective: () => '', setPrompt: () => {}, setDraftRevisionPrompts: () => {},
    updateDraft: update, updateDraftDurably: async (id, updater) => update(id, updater), upgradeFiveViewDraft: async draft => draft,
    exactImageSignature: async image => image, creativeNonce: () => 'test', waitForDraft: async () => true,
    detailEvidenceHash: async file => modules.analysisSha256(await file.arrayBuffer()),
    dataUrlToFile: async (image, name) => new File([image], name), fileToDataUrl: async file => file.text(),
    setMessage: message => messages.push(message), setPicks: selection => picks.splice(0, picks.length, ...selection),
    localStorage: { getItem: () => '{}' },
    callDesignApiWithGeometry: async (fields, files) => {
      const call = { fields, files, bytes: await Promise.all(files.map(file => file.text())) };
      calls.push(call);
      return await relay(call, state, update) ?? (fields.targetView === 'left_inner' ? 'canonical-medial-a' : `result:${fields.targetView}`);
    },
  };
  const names = Object.keys(context).filter(name=>name!=='default');
  // oxlint-disable-next-line typescript/no-implied-eval -- Execute repository-owned AST extracts with test-only fixtures.
  const functions = new Function(...names, `${compiledApp}\nreturn { ensureViews, regenerateViews, revise, restorePreviousMasterRevision };`)(...names.map(name => context[name]));
  return { ...functions, state, calls, messages, draft: state.current[0] };
}

for (const policy of ['end_wrap_only', 'mirror_outer']) {
  test(`actual initial workflow passes canonical medial bytes to all pair views: ${policy}`, async () => {
    const app = workflow(policy);
    await app.ensureViews(app.draft);
    assert.equal(app.calls[0].fields.targetView, 'left_inner');
    assert.equal(app.calls.length, 4);
    for (const call of app.calls.slice(1)) {
      assert.equal(call.bytes[0], `original:${call.fields.targetView}:own-seams-own-logo`);
      assert.equal(call.bytes[3], 'original:left_inner:own-seams-own-logo');
      assert.equal(call.bytes[4], 'canonical-medial-a');
    }
    assert.deepEqual(app.state.current[0].viewStatus, Array(5).fill('ready'));
  });
  test(`actual regeneration uses the newly generated medial bytes: ${policy}`, async () => {
    const app = workflow(policy);
    await app.regenerateViews([3]);
    assert.deepEqual(app.calls.map(call => call.fields.targetView), ['left_inner', 'pair_45']);
    assert.equal(app.calls[1].bytes[4], 'canonical-medial-a');
  });
}

test('no-inner-design policy reuses exact original medial and never calls its renderer', async () => {
  const app = workflow('none');
  await app.ensureViews(app.draft);
  assert.equal(app.calls.length, 3);
  assert.ok(app.calls.every(call => call.fields.targetView !== 'left_inner' && call.bytes[4] === 'original:left_inner:own-seams-own-logo'));
  assert.equal(app.state.current[0].leftInnerMode, 'original');
});

test('continuing an old design reuses its completed left inner and fills only missing pair views', async () => {
  const key = views.innerSourceKey('master-a', 'mirror_outer');
  const app = workflow('mirror_outer', { views: ['master-a', 'saved-left-inner'], viewStatus: ['ready', 'ready', 'waiting', 'waiting', 'waiting'], innerDesignSourceKey: key, originalDetailReviews: [] });
  await app.ensureViews(app.draft);
  assert.deepEqual(app.calls.map(call => call.fields.targetView).sort(), ['pair_45', 'pair_heels', 'pair_top']);
  assert.ok(app.calls.every(call => call.bytes[4] === 'saved-left-inner'));
  assert.equal(app.state.current[0].views[1], 'saved-left-inner');
  await app.ensureViews(app.state.current[0]);
  assert.equal(app.calls.length, 3);
});

test('regenerating left inner continues dependent views in the same run without manual confirmation', async () => {
  const key = views.innerSourceKey('master-a', 'mirror_outer');
  const app = workflow('mirror_outer', { views: ['master-a', 'old-inner', 'old-heels', 'old-45', 'old-top'], viewStatus: Array(5).fill('ready'), innerDesignSourceKey: key, originalDetailReviews: [] });
  await app.regenerateViews([1]);
  assert.deepEqual(app.calls.map(call => call.fields.targetView), ['left_inner', 'pair_heels', 'pair_45', 'pair_top']);
  assert.ok(app.calls.slice(1).every(call => call.bytes[4] === 'canonical-medial-a'));
  assert.deepEqual(app.state.current[0].viewStatus, Array(5).fill('ready'));
  assert.equal(app.state.current[0].views[1], 'canonical-medial-a');
});

test('a failed angle keeps its specific cause for the user and can be retried alone', async () => {
  const key = views.innerSourceKey('master-a', 'mirror_outer');
  let fail = true;
  const app = workflow('mirror_outer', { views: ['master-a', 'saved-left-inner'], viewStatus: ['ready', 'ready', 'waiting', 'waiting', 'waiting'], innerDesignSourceKey: key }, async call => {
    if (call.fields.targetView === 'pair_45' && fail) throw new Error('测试：中转站返回 503');
  });
  await app.ensureViews(app.draft);
  assert.equal(app.state.current[0].viewFailureMessages[3], '测试：中转站返回 503');
  fail = false;
  await app.ensureViews(app.state.current[0]);
  assert.equal(app.state.current[0].viewStatus[3], 'ready');
  assert.equal(app.state.current[0].viewFailureMessages[3], undefined);
  assert.equal(app.calls.filter(call => call.fields.targetView === 'left_inner').length, 0);
});

test('failed inner regeneration cannot leak a retained old image into pair generation', async () => {
  const app = workflow('mirror_outer', { views: ['master-a', 'old-medial'], viewStatus: ['ready', 'error', 'waiting', 'waiting', 'waiting'], innerDesignSourceKey: views.innerSourceKey('old-master', 'mirror_outer') }, async call => { if (call.fields.targetView === 'left_inner') throw new Error('fixture inner failure'); });
  await app.ensureViews(app.draft);
  assert.deepEqual(app.calls.map(call => call.fields.targetView), ['left_inner']);
  assert.equal(app.state.current[0].viewStatus[1], 'error');
  assert.ok(app.state.current[0].viewStatus.slice(2).every(status => status === 'waiting'));
});

for (const operation of ['initial', 'regenerate']) {
  test(`stale ${operation} pair result is discarded and retryable after inner revision fails`, async () => {
    const key = views.innerSourceKey('master-a', 'mirror_outer');
    const app = workflow('mirror_outer', { views: ['master-a', 'canonical-medial-a'], viewStatus: ['ready', 'ready', 'waiting', 'waiting', 'waiting'], innerDesignSourceKey: key }, async (call, state, update) => {
      if (call.fields.targetView.startsWith('pair_')) update('draft-1', draft => ({ ...draft, viewStatus: draft.viewStatus.map((status, index) => index === 1 ? 'error' : status) }));
      return 'stale-pair-result';
    });
    if (operation === 'initial') await app.ensureViews(app.draft); else await app.regenerateViews([3, 4]);
    assert.ok(!app.state.current[0].views.includes('stale-pair-result'));
    assert.ok(!app.state.current[0].viewStatus.includes('generating'));
    assert.equal(app.state.current[0].viewStatus[1], 'error');
    assert.ok(app.state.current[0].viewStatus.slice(2).every(status => status === 'waiting'));
    if (operation === 'regenerate') assert.ok(app.messages.some(message => /已完成 0 张/.test(message)));
  });
}

test('initial run cleanup never cancels a later edit of its already-completed medial slot', async () => {
  const app = workflow('mirror_outer', {}, async (call, state, update) => {
    if (call.fields.targetView.startsWith('pair_')) update('draft-1', draft => ({ ...draft, viewStatus: draft.viewStatus.map((status, index) => index === 1 ? 'generating' : status) }));
  });
  await app.ensureViews(app.draft);
  assert.equal(app.state.current[0].viewStatus[1], 'generating');
  assert.ok(app.state.current[0].viewStatus.slice(2).every(status => status === 'waiting'));
});

test('duplicate start clicks use only one view run', async () => {
  let resolveInner;
  const app = workflow('mirror_outer', {}, async call => call.fields.targetView === 'left_inner' ? new Promise(resolve => { resolveInner = resolve; }) : undefined);
  const first = app.ensureViews(app.draft);
  for(let i=0;!resolveInner&&i<100;i++) await new Promise(resolve=>setTimeout(resolve,1));
  assert.ok(resolveInner,app.messages.join(';'));
  await app.ensureViews(app.draft);
  assert.equal(app.calls.length, 1);
  resolveInner('canonical-medial-a'); await first;
  assert.equal(app.calls.length, 4);
});

// Exercise both real API transport branches. No network or chargeable image calls.
const route=createRouteFixture();
function request(mode, target, policy, transport = 'prepare-direct') {
  const plan = views.planDesignImages(mode, originals(), new File(['master-a'], 'master.png'), new File(['current-a'], 'current.png'), target, ['pair_45','pair_top','pair_heels'].includes(target) ? new File(['canonical-medial-a'], 'inner.png') : undefined);
  const body = new FormData();
  Object.entries({ ...plan.fields, mode, targetView: target, transport, imageCount: String(plan.files.length), innerDesignMode: policy, relayBaseUrl: 'https://fixture.invalid/v1', relayApiKey: 'fixture' }).forEach(([key, value]) => body.append(key, value));
  plan.files.forEach(file => body.append('images', file));
  return new Request('https://site.test/api/design', { method: 'POST', body });
}
for (const target of ['pair_45', 'pair_top', 'pair_heels']) for (const policy of ['mirror_outer', 'end_wrap_only']) {
  test(`actual API canonical mapping and exact reference transport: ${target} ${policy}`, async () => {
    const direct = await route.POST(request('view', target, policy)); assert.equal(direct.status, 200);
    const prepared = await direct.json();
    assert.equal(prepared.deliveryGrade, 'concept'); assert.equal(prepared.visualReview, 'not_checked');
    assert.match(prepared.prompt, /CANONICAL SURFACE ROUTING/);
    assert.match(prepared.prompt, /"designRole":"DESIGN_LEFT_INNER"/);
    assert.doesNotMatch(prepared.prompt, /Both final images are equal design masters|sends ORIGINAL_LEFT_INNER again/);
    if (target === 'pair_heels') {
      assert.match(prepared.prompt, /without a matching visible endpoint in the locked INNER state/);
      assert.match(prepared.prompt, /A change that stops before every rear-visible portion.*is ABSENT/);
    }
    const response = await route.POST(request('view', target, policy, 'relay')); await response.text();
    const outbound=route.outbound.at(-1).body;
    assert.equal(outbound.get('prompt'), prepared.prompt);
    const bytes = await Promise.all(outbound.getAll('image[]').map(file => file.text()));
    assert.deepEqual(bytes, [`original:${target}:own-seams-own-logo`, 'original:left_outer:own-seams-own-logo', 'master-a', 'original:left_inner:own-seams-own-logo', 'canonical-medial-a']);

  });
}
for (const mode of ['modify', 'repair']) test(`local ${mode} binds actual medial evidence without reopening global transfer`, async () => {
  for (const target of ['pair_45', 'pair_top', 'pair_heels']) {
    const response = await route.POST(request(mode, target, 'mirror_outer'));
    assert.equal(response.status, 200);
    const result = await response.json();
    assert.doesNotMatch(result.prompt, /CANONICAL SURFACE ROUTING/);
    assert.match(result.prompt, /CURRENT_TARGET/);
    assert.match(result.prompt, /DESIGN_LEFT_INNER/);
    const body = await request(mode, target, 'mirror_outer').formData();
    assert.deepEqual(JSON.parse(body.get('imageRoles')), ['CURRENT_TARGET', 'ORIGINAL_' + target.toUpperCase(), 'ORIGINAL_LEFT_OUTER', 'DESIGN_MASTER', 'ORIGINAL_LEFT_INNER', 'DESIGN_LEFT_INNER']);
    assert.deepEqual(await Promise.all(body.getAll('images').map(file => file.text())), ['current-a', `original:${target}:own-seams-own-logo`, 'original:left_outer:own-seams-own-logo', 'master-a', 'original:left_inner:own-seams-own-logo', 'canonical-medial-a']);
  }
});


test('local-revision retries retain the current canvas instead of re-running transfer', async () => {
  const originalRequest = request('modify', 'pair_45', 'mirror_outer');
  const body = await originalRequest.formData();
  body.set('geometryCorrection', 'fixture pose correction');
  const response = await route.POST(new Request('https://site.test/api/design', { method: 'POST', body }));
  const { prompt } = await response.json();
  assert.match(prompt, /LOCAL REVISION RETRY/);
  assert.match(prompt, /Restart from INPUT 1 CURRENT_TARGET/);
  assert.doesNotMatch(prompt, /restart from the FIRST INPUT target original|completing every mandatory visible transfer/);
});


for (const source of ['master', 'inner']) test(`actual local pair revision rejects a changed ${source} before commit`, async () => {
  const seed = { views: ['master-a', 'canonical-medial-a', 'heel-a', 'pair-a', 'top-a'], viewStatus: Array(5).fill('ready'), innerDesignSourceKey: views.innerSourceKey('master-a', 'mirror_outer') };
  const app = workflow('mirror_outer', seed, async (call, state, update) => {
    assert.equal(call.fields.mode, 'modify');
    update('draft-1', draft => ({ ...draft,
      imageUrl: source === 'master' ? 'master-b' : draft.imageUrl,
      views: draft.views.map((image, index) => index === (source === 'master' ? 0 : 1) ? `${source}-b` : image),
    }));
    return 'stale-local-revision';
  });
  await app.revise([3], '只增加一处小色块', app.draft);
  assert.ok(!app.state.current[0].views.includes('stale-local-revision'));
  assert.equal(app.state.current[0].viewStatus[3], 'waiting');
  assert.ok(app.messages.some(message => /已完成 0 张返修/.test(message)));
});

test('local revision and view generation share one per-draft run lock', async () => {
  let finishRevision;
  const seed = { views: ['master-a', 'canonical-medial-a', 'heel-a', 'pair-a', 'top-a'], viewStatus: Array(5).fill('ready'), innerDesignSourceKey: views.innerSourceKey('master-a', 'mirror_outer') };
  const app = workflow('mirror_outer', seed, async () => new Promise(resolve => { finishRevision = resolve; }));
  const pending = app.revise([3], '只修改指定局部', app.draft);
  for(let i=0;!finishRevision&&i<100;i++) await new Promise(resolve=>setTimeout(resolve,1));
  assert.ok(finishRevision,app.messages.join(';'));
  await app.revise([0], '修改主稿', app.draft);
  await app.regenerateViews([1]);
  await app.ensureViews(app.draft);
  assert.equal(app.calls.length, 1);
  assert.ok(app.messages.some(message => /仍有生成或返修正在进行/.test(message)));
  finishRevision('fresh-local-revision'); await pending;
  assert.equal(app.state.current[0].views[3], 'fresh-local-revision');
  assert.equal(app.state.current[0].viewStatus[3], 'ready');
});


test('V4.18 none-medial policy still transfers approved laces without authorizing medial artwork', async () => {
  for (const laceTreatment of ['front-back', 'double-existing', 'new-eyelets']) {
    const app = workflow('none', { laceTreatment });
    await app.ensureViews(app.draft);
    assert.equal(app.calls[0].fields.targetView, 'left_inner');
    assert.equal(app.calls[0].fields.innerDesignMode, 'none');
    assert.ok(app.calls.slice(1).every(call => call.bytes[4] === 'canonical-medial-a'));
    assert.equal(app.state.current[0].leftInnerMode, 'generated');
  }
});

test('V4.18 named lace revision persists and undo restores the prior lace-transfer state', async () => {
  const app = workflow('none', { laceTreatment: 'original' });
  await app.revise([0], '增加前后两副鞋带，分别系结', app.draft);
  const revised = app.state.current[0];
  assert.equal(revised.laceEdited, true);
  assert.equal(revised.revisionHistory[0].laceEdited, undefined);
  await app.ensureViews(revised);
  assert.ok(app.calls.some(call => call.fields.targetView === 'left_inner' && call.fields.mode === 'view'));
  await app.restorePreviousMasterRevision(app.state.current[0]);
  assert.equal(app.state.current[0].imageUrl, 'master-a');
  assert.equal(app.state.current[0].laceEdited, undefined);
  assert.ok(app.state.current[0].views.slice(1).every(image => image === undefined));
});

test('V4.153 actual page revision sends bound facts and raw intent to the real route, including for a legacy draft',async()=>{
  for(const incompatible of [false,true]){
    const frozen=originals();
    const sourceHash=await modules.analysisSha256(await frozen[0].file.arrayBuffer());
    const route=createRouteFixture();
    const app=workflow('end_wrap_only',{originals:frozen,clientBuild:'V4.152',styleDirective:'OLD_CREATIVE_DO_NOT_REPLAY',...(incompatible?{originalPartMap:{version:2,sourceHash,parts:[{id:'p1',name:'前掌绒片',surface:'forefoot',material:'suede',kind:'surface',selected:true,confirmed:true,points:[]}]}}:{})},async call=>{
      const body=new FormData();Object.entries({...call.fields,transport:'prepare-direct',imageCount:String(call.files.length),relayBaseUrl:'https://fixture.invalid/v1',relayApiKey:'fixture'}).forEach(([k,v])=>body.append(k,v));call.files.forEach(f=>body.append('images',f));
      const response=await route.POST(new Request('https://site.test/api/design',{method:'POST',body}));const result=await response.json();
      if(!response.ok)throw Error(result.error);
      assert.match(result.prompt,/REVISION_MATERIAL_PERMISSIONS_V1/);assert.doesNotMatch(result.prompt,/OLD_CREATIVE_DO_NOT_REPLAY/);return 'current-target-revised';
    });
    const text=incompatible?'第1区整片改红':'后跟新增绿色小符号，其他设计保持';
    await app.revise([0],text,app.draft);
    assert.equal(app.calls.length,1);assert.equal(app.calls[0].fields.clientBuild,'V4.153');assert.equal(app.calls[0].fields.revisionIntent,text);
    const context=JSON.parse(app.calls[0].fields.revisionMaterialContext);assert.equal(context.sourceOriginalHash,sourceHash);assert.equal(context.targetOriginalHash,sourceHash);assert.equal(context.evidence,incompatible?'parts':'legacy');
    assert.equal(app.state.current[0].imageUrl,incompatible?'master-a':'current-target-revised');
    if(incompatible)assert.ok(app.messages.some(m=>/麂皮.*低覆盖/u.test(m)));assert.equal(route.outbound.length,0);
  }
});

test('V4.18 unrelated edits and protected restore do not authorize lace transfer', async () => {
  for (const instruction of ['增加后跟图案', '鞋带保持原样', 'restore-protected-fixture']) {
    const app = workflow('none', { laceTreatment: 'original' });
    await app.revise([0], instruction, app.draft);
    assert.equal(app.state.current[0].laceEdited, undefined);
  }
});

test('V4.18 regeneration renders lacing-only medial state when surface decoration is disabled', async () => {
  const app = workflow('none', { laceTreatment: 'original', laceEdited: true });
  await app.regenerateViews([4]);
  assert.equal(app.calls[0].fields.targetView, 'left_inner');
  assert.equal(app.calls[0].fields.innerDesignMode, 'none');
  assert.equal(app.calls[1].bytes[4], 'canonical-medial-a');
});

for (const transport of ['prepare-direct', 'relay']) test(`V4.18 physical lace contract reaches actual ${transport} master and named revision requests`, async () => {
  for (const mode of ['master', 'modify']) {
    const input = await request(mode, 'left_outer', 'end_wrap_only', transport).formData();
    input.set('laceTreatment', 'front-back');
    input.set('designSurfaceSelection', JSON.stringify(['laces']));
    input.set('instruction', '增加前后两副鞋带，分别系结');
    let outbound;
    const saved = globalThis.fetch;
    try {
      globalThis.fetch = async (_url, options) => { outbound = options.body; return Response.json({ data: [{ b64_json: 'fixture' }] }); };
      const response = await route.POST(new Request('https://site.test/api/design', { method: 'POST', body: input }));
      assert.equal(response.status, 200);
      const result = transport === 'prepare-direct' ? await response.json() : (await response.text(), undefined);
      const prompt = result?.prompt || route.outbound.at(-1).body.get('prompt');
      assert.match(prompt, /禁止把一根连续鞋带按横档、前后段或露出位置涂成不同颜色/);
      assert.match(prompt, /鞋舌、原鞋眼片／承载裁片的数量、轮廓、宽度/);
      assert.match(prompt, mode === 'master' ? /鞋带设计=前后两根独立单色带/ : /NAMED LACING REVISION/);
    } finally { globalThis.fetch = saved; }
  }
});

test('V4.18 view ignores stale original-lace metadata and no-inner policy prohibits medial artwork', async () => {
  const input = await request('view', 'left_inner', 'none').formData();
  input.set('laceTreatment', 'original');
  input.set('designSurfaceSelection', JSON.stringify(['midfoot']));
  const response = await route.POST(new Request('https://site.test/api/design', { method: 'POST', body: input }));
  const result = await response.json();
  assert.match(result.prompt, /LEFT-INNER NO SURFACE ART/);
  assert.match(result.prompt, /No medial decoration is authorized/);
  assert.match(result.prompt, /旧动作字段和未设计内侧原图不能/);
  assert.doesNotMatch(result.prompt, /unchanged=[^\n]*鞋带与固定孔/);
});

// V4.19: source review is an explicit manual gate. These are orchestration tests,
// not a visual classifier and not proof that a generated image preserved details.
test('V4.19 initial series pauses after medial candidate and resumes after source review', async () => {
  let reviewed = false;
  const app = workflow('mirror_outer', {}, async () => undefined, async () => reviewed ? undefined : '左内侧尚未核对原鞋细节');
  await app.ensureViews(app.draft);
  assert.deepEqual(app.calls.map(call => call.fields.targetView), ['left_inner']);
  assert.equal(app.state.current[0].viewStatus[1], 'ready');
  assert.ok(!app.state.current[0].viewStatus.includes('generating'));
  assert.ok(app.messages.some(message => /核对/.test(message)));
  reviewed = true;
  await app.ensureViews(app.state.current[0]);
  assert.equal(app.calls.length, 4);
  assert.deepEqual(app.state.current[0].viewStatus, Array(5).fill('ready'));
});
test('V4.19 regenerated medial pauses requested pair series without deadlocking slots', async () => {
  const app = workflow('mirror_outer', {}, async () => undefined, async () => '内侧待核对');
  await app.regenerateViews([3, 4]);
  assert.deepEqual(app.calls.map(call => call.fields.targetView), ['left_inner']);
  assert.ok(!app.state.current[0].viewStatus.includes('generating'));
  assert.ok(app.messages.at(-1).includes('核对'));
});
for (const operation of ['initial', 'regenerate']) test(`V4.19 ${operation} discards in-flight pair when source approval is revoked`, async () => {
  let revoked = false;
  const seed = { views: ['master-a', 'canonical-medial-a'], viewStatus: ['ready', 'ready', 'waiting', 'waiting', 'waiting'], innerDesignSourceKey: views.innerSourceKey('master-a', 'mirror_outer') };
  const app = workflow('mirror_outer', seed, async () => { revoked = true; return 'not-approved-result'; }, async () => revoked ? '核对已撤回' : undefined);
  if (operation === 'initial') await app.ensureViews(app.draft); else await app.regenerateViews([3, 4]);
  assert.ok(!app.state.current[0].views.includes('not-approved-result'));
  assert.ok(!app.state.current[0].viewStatus.includes('generating'));
});
test('V4.19 known failed master stops transfer but remains locally repairable', async () => {
  const app = workflow('mirror_outer', { boundaryChecks: ['failed'] }, async () => undefined, async () => '失败');
  await app.ensureViews(app.draft);
  assert.equal(app.calls.length, 0);
  await app.revise([0], '恢复原 Logo 细节', app.state.current[0]);
  assert.equal(app.calls.length, 1);
  assert.equal(app.calls[0].fields.mode, 'modify');
});
for (const transport of ['prepare-direct', 'relay']) test(`V4.19 original-detail board reaches actual ${transport} without changing original roles`, async () => {
  const input = await request('view', 'pair_heels', 'mirror_outer', transport).formData();
  const roles = JSON.parse(input.get('imageRoles')); roles.push(detailReview.ORIGINAL_DETAIL_BOARD_ROLE);
  input.set('imageRoles', JSON.stringify(roles)); input.set('imageCount', '6');
  input.append('images', new File(['target-original-four-crops'], 'details.png'));
  const saved = globalThis.fetch;
  try {
    let outbound;
    globalThis.fetch = async (_url, options) => { outbound = options.body; return Response.json({ data: [{ b64_json: 'fixture' }] }); };
    const response = await route.POST(new Request('https://site.test/api/design', { method: 'POST', body: input }));
    assert.equal(response.status, 200);
    const result = transport === 'prepare-direct' ? await response.json() : (await response.text(), undefined);
    outbound = transport === 'relay' ? route.outbound.at(-1).body : undefined;
    const prompt = result?.prompt || outbound.get('prompt');
    assert.match(prompt, /INPUT 6: TARGET_ORIGINAL_DETAIL_BOARD/);
    assert.match(prompt, /绝非左右脚或内外侧/);
    assert.match(prompt, /Each shoe's actual rear construction/);
    assert.doesNotMatch(prompt, /right shoe is the anatomical mirror of the left/);
    if (outbound) assert.deepEqual(await Promise.all(outbound.getAll('image[]').map(file => file.text())), ['original:pair_heels:own-seams-own-logo', 'original:left_outer:own-seams-own-logo', 'master-a', 'original:left_inner:own-seams-own-logo', 'canonical-medial-a', 'target-original-four-crops']);
  } finally { globalThis.fetch = saved; }
});
test('V4.19 regenerate also blocks a known-failed master before generating medial', async () => {
  const app = workflow('mirror_outer', { boundaryChecks: ['failed'] });
  await app.regenerateViews([1, 3]);
  assert.equal(app.calls.length, 0);
  assert.ok(!app.state.current[0].viewStatus.includes('generating'));
});
