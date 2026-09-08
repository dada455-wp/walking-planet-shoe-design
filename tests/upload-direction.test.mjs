import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { planBatchUploads, originalViews, snapshotOriginals } from '../lib/design-views.ts';
import { directionOptions, directionLabel, defaultDirection, directionPrompt } from '../lib/design-direction.ts';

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

test('invalid counts, duplicate views, ambiguous views and inner shots are rejected', () => {
  assert.throws(() => planBatchUploads(photos(named.slice(0, 4))), /一次选择 5 张/);
  assert.throws(() => planBatchUploads(photos([...named, 'extra.jpg'])), /一次选择 5 张/);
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

test('all direction choices display Chinese while persisted model values remain compatible', () => {
  for (const options of Object.values(directionOptions)) {
    for (const option of options) assert.doesNotMatch(directionLabel(option), /[A-Za-z]/);
  }
  assert.equal(defaultDirection.risk, 'Fresh');
  assert.ok(directionOptions.composition.includes('Block'));
  assert.equal(directionLabel('Block'), '色块分区');
  assert.match(directionPrompt({ ...defaultDirection, composition: 'Block' }), /Block/);
});

test('menu portal and compact upload styles enforce opacity, anchoring and mobile layout', () => {
  const css = readFileSync(new URL('../app/upload-direction.css', import.meta.url), 'utf8');
  const component = readFileSync(new URL('../components/design-direction.tsx', import.meta.url), 'utf8');
  const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
  assert.match(css, /\.sf-direction-menu\[data-slot=select-content\]\{background:#fff!important/);
  assert.match(css, /max-height:min\(320px,var\(--available-height,320px\)\)/);
  assert.match(css, /\.sf4-upload \.sf-upload-slots article\{display:grid/);
  assert.match(css, /article>button\{position:static/);
  assert.equal((component.match(/alignItemWithTrigger=\{false\}/g) || []).length, 2);
  assert.equal((component.match(/align="start"/g) || []).length, 2);
  assert.doesNotMatch(component, /Logo策略/);
  const removeBody = page.slice(page.indexOf('function remove(index:'), page.indexOf('async function loadLibrary'));
  assert.doesNotMatch(removeBody, /setWorkflowState|generationStarted\.current\s*=/);
});
