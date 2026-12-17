import test from 'node:test';
import assert from 'node:assert/strict';
import { workflow } from './helpers/design-workflow-fixture.mjs';
import { readFileSync } from 'node:fs';
import { planBatchUploads, originalViews, snapshotOriginals } from '../lib/design-views.ts';
import {compileLockedLacingRules} from '../lib/sneaker-lacing-rules.ts';

const photos = names => names.map(name => ({ name }));
const named = ['左外侧.jpg', '左内侧.jpg', '双脚后跟.jpg', '整双鞋45度.jpg', '整双鞋俯视.jpg'];

test('batch reserves named angles regardless of file-list order', () => {
  const result = planBatchUploads(photos([named[4], named[1], named[3], named[0], named[2]]));
  assert.deepEqual(result.map(item => item.index), [4, 1, 3, 0, 2]);
  assert.ok(result.every(item => item.byName));
});

test('unknown file names use disclosed list order, not accidental timestamp matches', () => {
  const result = planBatchUploads(photos(['IMG_20264535.jpg', 'IMG2.jpg', 'IMG3.jpg', 'IMG4.jpg', 'IMG5.jpg']));
  assert.deepEqual(result.map(item => item.index), [0, 1, 2, 3, 4]);
  assert.ok(result.every(item => !item.byName));
});

test('mixed file names reserve known views before filling the remaining slots', () => {
  const result = planBatchUploads(photos(['IMG1.jpg', named[4], 'IMG2.jpg', named[0], 'IMG3.jpg']));
  assert.deepEqual(result.map(item => item.index), [1, 4, 2, 0, 3]);
  assert.deepEqual(result.map(item => item.byName), [false, true, false, true, false]);
});

test('four or five photos are accepted while invalid counts, duplicate views and inner shots are rejected', () => {
  const four = planBatchUploads(photos(named.slice(0, 4)));
  assert.equal(four.length, 4);
  assert.deepEqual(four.map(item => item.index), [0, 1, 2, 3]);
  assert.throws(() => planBatchUploads(photos(named.slice(0, 3))), /4 或 5 张/);
  assert.throws(() => planBatchUploads(photos([...named, 'extra.jpg'])), /4 或 5 张/);
  assert.throws(() => planBatchUploads(photos(named.slice(1))), /必须包含左外侧/);
  assert.throws(() => planBatchUploads(photos([named[0], ...named.slice(2)])), /必须包含左内侧/);
  assert.throws(() => planBatchUploads(photos([named[0], '左外侧2.jpg', ...named.slice(2)])), /多张照片/);
  assert.throws(() => planBatchUploads(photos(['左外侧_左内侧.jpg', ...named.slice(1)])), /多个角度/);
  for (const name of ['右外侧.jpg', '右内侧.jpg', 'right_inner.jpg']) {
    assert.throws(() => planBatchUploads(photos([name, ...named.slice(1)])), /不再需要右外侧|第二张必须是左内侧/);
  }
});

test('batch mapping does not mutate inputs or an existing draft reference snapshot', () => {
  const files = photos(named);
  const before = JSON.stringify(files);
  const uploads = files.map((file, index) => ({ file, viewId: originalViews[index].id }));
  const snapshot = snapshotOriginals(uploads);
  planBatchUploads(files);
  assert.equal(JSON.stringify(files), before);
  uploads[0] = { ...uploads[0], file: { name: 'replacement.jpg' } };
  assert.equal(snapshot[0].file.name, named[0]);
});

test('manual design-direction controls and recovered direction overrides are removed', () => {
  const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(page, /DesignDirectionControls|setDirection|saved\.direction/);
  assert.doesNotMatch(page, /款型方向=AI 根据上传原鞋/);
  assert.match(page, /原鞋证据：\$\{structureBrief\}/);
  assert.doesNotMatch(page, /证据不足时采用中性表达/);
});

test('automatic generation preserves per-shoe evidence and never promotes material choices to facts', async () => {
  const materials = ['mesh', 'film', 'foam'];
  const surfaces = ['forefoot', 'sidewall'];
  const result = await workflow({ count: 2, materials, surfaces, baseEvidence: 'fixture observed dark-blue target', baseTone: 'other' });
  assert.equal(result.calls.length, 2);
  for (const [index, draft] of result.drafts.entries()) {
    const hypothesis = draft.designHypothesis, call = result.calls[index];
    assert.equal(draft.status, 'ready');
    assert.equal(hypothesis.resources.find(resource => resource.id === 'base').description, 'fixture observed dark-blue target');
    assert.deepEqual(hypothesis.resources.filter(resource => resource.kind === 'material-permission').map(resource => resource.id), materials.map(id => `material:${id}`));
    assert.ok(hypothesis.resources.filter(resource => resource.kind === 'material-permission').every(resource => resource.evidence === 'permission-only'));
    assert.ok(hypothesis.resources.filter(resource => resource.kind === 'region').every(resource => resource.evidence === 'needs-image-confirmation'));
    assert.deepEqual(draft.designSurfaceIds, surfaces);
    assert.equal(hypothesis.selected.composition, draft.compositionKey);
    assert.equal(hypothesis.selected.visualForm, draft.visualFormKey);
    assert.equal(hypothesis.consistency.scope, 'plan-only');
    assert.equal(call.fields.styleDirective, draft.styleDirective);
    assert.equal(call.prompt, call.outboundPrompt);
    assert.ok(call.prompt.includes('fixture observed dark-blue target'));
    assert.match(call.prompt, /材料许可与位置许可取交集，按原图逐层核对/);
    assert.match(call.prompt, /材料选择不是识别、附着或耐折证明/);
    assert.equal(call.fields.laceTreatment, 'original');
    // The current original-action owner preserves every lace/closure system;
    // it no longer repeats an old enumeration of particular closure types.
    const originalLaces=JSON.parse(call.fields.laceEntityPlan);
    assert.ok(originalLaces);
    assert.ok(call.prompt.includes(compileLockedLacingRules({stage:'master',treatment:'original',plan:originalLaces})),'the complete canonical preserved-closure action must reach the actual request');
    assert.match(call.prompt,/原速开系统与原导向件/);
  }
  const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(page, /统一生成流程：1分析原始左外侧鞋型和材料/);
  assert.doesNotMatch(page, /materialCompatibleTechniques|directionPrompt\(direction\)|audienceCandidatesForDirection/);
});

test('compact upload styles remain after the obsolete direction workspace is deleted', () => {
  const css = readFileSync(new URL('../app/upload-direction.css', import.meta.url), 'utf8');
  const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
  assert.match(css, /\.sf4-upload \.sf-upload-slots article\{display:grid/);
  assert.match(css, /article>button\{position:static/);
  assert.doesNotMatch(css, /sf-direction-/);
  assert.doesNotMatch(page, /鞋款设计工作区/);
  assert.match(page, /补传其他角度或批量上传/);
  assert.match(page, /uploadAngles\.slice\(1\).*renderOriginalSlot\(angle,index\+1\)/);
  assert.match(page, /aria-label="设计工作流程"/);
  const removeBody = page.slice(page.indexOf('function remove(index:'), page.indexOf('async function loadLibrary'));
  assert.doesNotMatch(removeBody, /setWorkflowState|generationStarted\.current\s*=/);
});
