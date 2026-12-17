import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import * as details from '../lib/original-detail-review.ts';
import * as views from '../lib/design-views.ts';
import * as masterAuthority from '../lib/revised-master-authority.ts';

const binding = { protocol: views.VIEW_CONTRACT_VERSION, target: 'pair_heels', originalHash: 'source-pixels', resultHash: 'result-pixels', authorityKey: 'master-inner-policy' };
const point = { x: .5, y: .5, zoom: 2 };
function matched(expected = binding) {
  return { ...expected, version: details.DETAIL_REVIEW_VERSION, reviewedAt: '2026-10-12T05:00:00Z', observations: Object.fromEntries(details.originalDetailChecklist(expected.target).map(item => [item.id, { verdict: 'matched', note: 'Human inspected corresponding detail', original: point, result: point }])) };
}
test('manual review never passes missing, partial, uncertain, blank, or stale evidence', () => {
  assert.equal(details.reviewDisposition(undefined, binding), 'pending');
  const record = matched();
  assert.equal(details.reviewDisposition(record, binding), 'matched');
  for (const key of ['originalHash', 'resultHash', 'authorityKey', 'protocol', 'target']) assert.equal(details.reviewDisposition({ ...record, [key]: 'changed' }, binding), 'pending');
  for (const verdict of ['failed', 'uncertain', 'pending']) assert.equal(details.reviewDisposition({ ...record, observations: { ...record.observations, identity: { ...record.observations.identity, verdict } } }, binding), verdict);
  const partial = { ...record, observations: { identity: record.observations.identity } };
  assert.equal(details.reviewBindingMatches(partial, binding), true);
  assert.equal(details.reviewDisposition(partial, binding), 'pending');
  assert.equal(details.reviewDisposition({ ...record, observations: { ...record.observations, identity: { ...record.observations.identity, note: '' } } }, binding), 'pending');
});
test('pair original details are inspected independently from added-design mirroring', () => {
  const checks = details.originalDetailChecklist('pair_heels');
  assert.ok(checks.some(item => item.id === 'original_marks_a'));
  assert.ok(checks.some(item => item.id === 'original_marks_b'));
  assert.ok(checks.some(item => item.id === 'design_mapping'));
  assert.equal(details.originalDetailChecklist('left_inner').some(item => item.id === 'original_marks_b'), false);
});
test('failed observations prefill only the chosen view repair, while uncertain observations do not', () => {
  const record = matched();
  record.observations.construction = { ...record.observations.construction, verdict: 'failed', note: '鞋头盖片接缝被抹平；请按本角度原鞋恢复该接缝。' };
  record.observations.identity = { ...record.observations.identity, verdict: 'uncertain', note: '右脚被遮挡' };
  const instruction = details.reviewRepairInstruction(record, '整双鞋45°');
  assert.match(instruction, /只返修整双鞋45°/);
  assert.match(instruction, /恢复该接缝/);
  assert.doesNotMatch(instruction, /右脚被遮挡/);
  record.observations.construction.verdict = 'uncertain';
  assert.equal(details.reviewRepairInstruction(record, '整双鞋45°'), '');
});
test('broad evidence regions cover original without assigning anatomical identity', () => {
  for (let y = 0; y <= 10; y++) for (let x = 0; x <= 10; x++) assert.ok(details.originalDetailCropRegions.some(r => x / 10 >= r.x && x / 10 <= r.x + r.width && y / 10 >= r.y && y / 10 <= r.y + r.height));
  const base = views.expectedImageRoles('view', 'pair_heels', views.originalViews.map(v => v.id), true);
  assert.match(views.validateViewRequest(views.VIEW_CONTRACT_VERSION, 'view', 'pair_heels', JSON.stringify([...base, details.ORIGINAL_DETAIL_BOARD_ROLE]), 6), /INPUT 6/);
  assert.throws(() => views.validateViewRequest(views.VIEW_CONTRACT_VERSION, 'view', 'pair_heels', JSON.stringify([details.ORIGINAL_DETAIL_BOARD_ROLE, ...base]), 6));
  assert.throws(() => views.validateViewRequest(views.VIEW_CONTRACT_VERSION, 'view', 'pair_heels', JSON.stringify([...base, details.ORIGINAL_DETAIL_BOARD_ROLE, details.ORIGINAL_DETAIL_BOARD_ROLE]), 7));
});

const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
assert.match(page, /verdict === 'failed' && captured\.index > 0 \? reviewRepairInstruction/);
assert.match(page, /void revise\(\[captured\.index\], repairInstruction, current, 'card'\)/);
const ast = ts.createSourceFile('page.tsx', page, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
function extract(name) { let result; function visit(node) { if (ts.isFunctionDeclaration(node) && node.name?.text === name) result = node.getText(ast); ts.forEachChild(node, visit); } visit(ast); assert.ok(result, name); return result; }
const names = ['draftInnerPolicy', 'invalidateOriginalDetailReviews', 'detailImageBlob', 'draftDetailReviewBinding', 'detailGateSnapshotCurrent', 'hasRecordedDetailReview', 'upstreamOriginalDetailGate', 'masterProtectionGate'];
const compiled = ts.transpileModule(names.map(extract).join('\n'), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
const imports = { ...details, ...views, ...masterAuthority };
// Repository-owned functions, executed against local in-memory byte fixtures.
// oxlint-disable-next-line typescript/no-implied-eval -- Execute only repository-owned function declarations with test fixtures.
const functions = new Function(...Object.keys(imports), `${compiled}\nreturn { ${names.join(',')} };`)(...Object.values(imports));
const data = text => `data:image/png;base64,${Buffer.from(text).toString('base64')}`;
function draft() { return { imageUrl: data('master'), views: [data('master'), data('inner')], originals: views.originalViews.map(v => ({ viewId: v.id, file: new File([`original:${v.id}`], `${v.id}.png`) })), viewVersion: views.VIEW_CONTRACT_VERSION, innerDesignMode: 'mirror_outer', viewStatus: Array(5).fill('ready'), boundaryChecks: Array(5).fill('pending'), originalDetailReviews: [] }; }
async function approve(d) { for (const index of [0, 1]) { d.originalDetailReviews[index] = matched(await functions.draftDetailReviewBinding(d, index)); d.boundaryChecks[index] = 'passed'; } return d; }

test('167 master entry requires current complete v4 review and fails closed during async binding', async () => {
  const d=draft(); d.clientBuild='V4.167';
  assert.match(await functions.masterProtectionGate(d,()=>d),/尚未逐项/);
  await approve(d); assert.equal(await functions.masterProtectionGate(d,()=>d),undefined);
  for(const status of ['failed','uncertain','pending']) {const copy=structuredClone(d);copy.originalDetailReviews[0].observations.tongue.verdict=status;assert.ok(await functions.masterProtectionGate(copy,()=>copy));}
  const legacy={...d,originalDetailReviews:[{...d.originalDetailReviews[0],version:'original-detail-review-v3'},d.originalDetailReviews[1]]};assert.ok(await functions.masterProtectionGate(legacy,()=>legacy));
  const v4={...d,originalDetailReviews:[{...d.originalDetailReviews[0],observations:{...d.originalDetailReviews[0].observations},version:'original-detail-review-v4'},d.originalDetailReviews[1]]};delete v4.originalDetailReviews[0].observations.subject_composition;assert.equal(await functions.masterProtectionGate(v4,()=>v4),undefined);
  const v168={...v4,clientBuild:'V4.168'};assert.ok(await functions.masterProtectionGate(v168,()=>v168));
  let current=d;const pending=functions.masterProtectionGate(d,()=>current);current={...d,views:[data('replacement'),d.views[1]]};assert.match(await pending,/已经变化/);
  for (const name of ['ensureViewsUnlocked','regenerateViewsUnlocked']) {const fn=extract(name);assert.match(fn,/await masterProtectionGate\(draft,/);}
});

test('old drafts and pending reviews can continue, but an explicit failure blocks downstream views', async () => {
  const d = draft();
  assert.equal(await functions.upstreamOriginalDetailGate(d), undefined);
  await approve(d); assert.equal(await functions.upstreamOriginalDetailGate(d), undefined);
  const changed = { ...d, views: [d.views[0], data('new-inner')] };
  assert.equal(await functions.upstreamOriginalDetailGate(changed), undefined);
  const replaced = { ...d, originals: d.originals.map(p => p.viewId === 'left_inner' ? { ...p, file: new File(['replacement'], 'inner.png') } : p) };
  assert.equal(await functions.upstreamOriginalDetailGate(replaced), undefined);
  d.boundaryChecks[1] = 'failed';
  assert.match(await functions.upstreamOriginalDetailGate(d), /已明确标记/);
});
test('known failures block, while uncertainty and missing review remain visibly unverified', async () => {
  const d = await approve(draft());
  d.views[1] = data('original:left_inner'); d.leftInnerMode = 'original'; d.boundaryChecks[1] = 'pending'; d.originalDetailReviews[1] = undefined;
  assert.equal(await functions.upstreamOriginalDetailGate(d), undefined);
  d.boundaryChecks[1] = 'failed'; assert.ok(await functions.upstreamOriginalDetailGate(d));
  d.boundaryChecks[1] = 'pending'; d.originalDetailReviews[1] = matched(await functions.draftDetailReviewBinding(d, 1)); d.originalDetailReviews[1].observations.identity.verdict = 'uncertain';
  assert.equal(await functions.upstreamOriginalDetailGate(d), undefined);
  d.originalDetailReviews[1] = undefined; d.views[1] = data('generated-lace-edited-medial');
  assert.equal(await functions.upstreamOriginalDetailGate(d), undefined);
});
test('review revocation while asynchronous hash is running fails closed', async () => {
  const original = await approve(draft());
  let latest = original;
  const check = functions.upstreamOriginalDetailGate(original, () => latest);
  latest = { ...original, originalDetailReviews: [] };
  assert.match(await check, /已经变化/);
});
test('changes, undo, protocol and original replacement clear relevant human records', async () => {
  const d = await approve(draft());
  for (const next of [ { ...d, imageUrl: data('changed') }, { ...d, innerDesignMode: 'end_wrap_only' }, { ...d, viewVersion: 'older' }, { ...d, originals: d.originals.map(p => ({ ...p, file: new File(['new'], p.file.name) })) } ]) {
    const invalid = functions.invalidateOriginalDetailReviews(d, next);
    assert.ok(invalid.originalDetailReviews.every(r => r === undefined));
    assert.ok(invalid.boundaryChecks.every(r => r === 'pending'));
  }
  const changed = functions.invalidateOriginalDetailReviews(d, { ...d, views: [d.views[0], data('new-inner')] });
  assert.equal(changed.originalDetailReviews[0], d.originalDetailReviews[0]);
  assert.equal(changed.originalDetailReviews[1], undefined);
  const undo = functions.invalidateOriginalDetailReviews(changed, { ...changed, views: d.views });
  assert.equal(undo.originalDetailReviews[1], undefined);
  assert.equal(functions.hasRecordedDetailReview({ ...d, viewVersion: 'target-canvas-v22' }, 0), false);
  assert.equal(functions.hasRecordedDetailReview({ ...d, originalDetailReviews: [] }, 0), false);
});
test('starting generation clears approval even if the service returns identical bytes', async () => {
  const d = await approve(draft());
  const running = functions.invalidateOriginalDetailReviews(d, { ...d, viewStatus: ['ready', 'generating', 'ready', 'ready', 'ready'] });
  assert.equal(running.originalDetailReviews[1], undefined);
  assert.equal(running.originalDetailReviews[0], d.originalDetailReviews[0]);
  const sameBytes = functions.invalidateOriginalDetailReviews(running, { ...running, viewStatus: Array(5).fill('ready') });
  assert.equal(sameBytes.originalDetailReviews[1], undefined);
  assert.equal(await functions.upstreamOriginalDetailGate(sameBytes), undefined);
});
test('actual user failure evidence stays failed; human findings are never promoted by bytes or crop metadata', () => {
  const evidence = JSON.parse(readFileSync(new URL('./fixtures/original-detail-failures.json', import.meta.url), 'utf8'));
  assert.equal(evidence.automaticImageRecognition, false);
  assert.match(evidence.registration, /NOT_REGISTERED/);
  for (const item of evidence.cases) {
    const source = evidence.images[item.source], result = evidence.images[item.result];
    assert.match(source.sha256, /^[a-f0-9]{64}$/); assert.match(result.sha256, /^[a-f0-9]{64}$/);
    const expected = { ...binding, target: item.target, originalHash: source.sha256, resultHash: result.sha256 };
    const record = matched(expected);
    record.observations.original_marks_a = { verdict: item.humanVerdict, note: item.observation, original: { x: item.sourceRoi[0] / source.width, y: item.sourceRoi[1] / source.height, zoom: 3 }, result: { x: item.resultRoi[0] / result.width, y: item.resultRoi[1] / result.height, zoom: 3 } };
    assert.equal(details.reviewDisposition(record, expected), 'failed');
    assert.equal(details.reviewDisposition(record, { ...expected, resultHash: 'another-result' }), 'pending');
  }
});

test('actual crop helper reads target original and appends one aspect-preserved evidence image', async () => {
  const evidenceModule = await import('../lib/original-detail-evidence.ts');
  const priorBitmap = globalThis.createImageBitmap, priorDocument = globalThis.document;
  try {
    let bitmapFile, closed = 0; const draws = [];
    globalThis.createImageBitmap = async file => { bitmapFile = file; return { width: 736, height: 572, close: () => closed++ }; };
    // oxlint-disable-next-line typescript/no-deprecated -- Minimal test-only Canvas API fixture.
    const canvas = { width: 0, height: 0, getContext: () => ({ fillRect() {}, fillText() {}, drawImage: (...args) => draws.push(args) }), toBlob: callback => callback(new Blob(['four-real-source-crops'])) };
    globalThis.document = { createElement: () => canvas };
    const original = new File(['original-target'], 'original.png');
    const current = new File(['current-target'], 'current.png');
    const fields = { mode: 'modify', targetView: 'pair_heels', imageRoles: JSON.stringify(['CURRENT_TARGET', 'ORIGINAL_PAIR_HEELS', 'DESIGN_MASTER']) };
    const result = await evidenceModule.prepareOriginalDetailEvidence(fields, [current, original, new File(['master'], 'master.png')]);
    assert.equal(bitmapFile, original); assert.equal(closed, 1); assert.equal(result.files.length, 4);
    assert.deepEqual(JSON.parse(result.fields.imageRoles), ['CURRENT_TARGET', 'ORIGINAL_PAIR_HEELS', 'DESIGN_MASTER', details.ORIGINAL_DETAIL_BOARD_ROLE]);
    assert.equal(draws.length, 4);
    assert.deepEqual([canvas.width, canvas.height], [2400, 1600]);
    for (const args of draws) assert.ok(Math.abs(args[3] / args[4] - args[7] / args[8]) < 1e-10, 'crop must preserve aspect, never stretch source marks');
    assert.equal(result.files[0], current); assert.equal(result.files[1], original);
    const retry = await evidenceModule.prepareOriginalDetailEvidence(result.fields, result.files);
    assert.equal(retry.files, result.files, 'retry must reuse the existing board rather than adding another');
    assert.equal(draws.length, 4);
  } finally { globalThis.createImageBitmap = priorBitmap; globalThis.document = priorDocument; }
});
test('review UI has explicit observation, independent accessible controls and close/reopen-safe state', () => {
  const component = readFileSync(new URL('../components/original-detail-review.tsx', import.meta.url), 'utf8');
  assert.match(component, /key=\{`\$\{input.draftId\}/);
  assert.match(component, /reviewBindingMatches\(input.previous, input.binding\)/);
  assert.match(component, /onLoad=/); assert.match(component, /onError=/);
  assert.match(component, /disposition === 'matched' && !imagesReady/);
  assert.match(component, /onPoint=\{setOriginalPoint\}/); assert.match(component, /onPoint=\{setResultPoint\}/);
  assert.match(component, /aria-label=\{`\$\{label\}横向位置`\}/);
  assert.match(component, /aria-label=\{`\$\{label\}纵向位置`\}/);
  assert.match(component, /if \(!open && !saving\) onClose/);
  assert.match(component, /无法判断/); assert.match(component, /textarea/);
  // Source-contract check only. Browser interaction is separately unverified.
});

