import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { planBatchUploads, originalViews, snapshotOriginals } from '../lib/design-views.ts';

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
  assert.match(page, /款型方向=AI 根据上传原鞋/);
  assert.match(page, /证据不足时采用中性表达/);
});

test('generation follows one automatic decision chain and material only defines surface boundaries', () => {
  const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
  assert.match(page, /hasEligibleWholePanelSurface/);
  assert.match(page, /唯一执行顺序：1锁定原始左外侧图并逐块建立完整表面地图，区分可设计实体、限制表达材质与保护区/);
  assert.match(page, /2给每块有明显面积的可设计实体安排主视觉、辅助、连续衔接或有意支撑留白，鞋型高低与鞋帮厚薄只调整主次、不改变可设计资格/);
  assert.match(page, /3读取原鞋主色系=.*4判断男款／女款／中性方向；5确定唯一主风格=.*6依据原鞋主色选择能突出该风格及其意义的配色=.*7按表面地图完成从鞋头到后跟、从上部到侧墙的一体化构图；8最后选择喷涂、手绘、做旧、喷墨等表达方式；9做完整性复查/s);
  assert.match(page, /消除因漏识别产生的原色孤岛和半成品断点/);
  assert.match(page, /材质只决定颜色与图形如何落在真实表面，不得反向选择或否决主风格、颜色和构图/);
  assert.doesNotMatch(page, /materialCompatibleTechniques|directionPrompt\(direction\)|audienceCandidatesForDirection/);
  assert.match(page, /任何品牌的快速鞋带、细绳锁扣、弹性速系与旋钮钢索系统都保持上传原样/);
});

test('compact upload styles remain after the obsolete direction workspace is deleted', () => {
  const css = readFileSync(new URL('../app/upload-direction.css', import.meta.url), 'utf8');
  const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
  assert.match(css, /\.sf4-upload \.sf-upload-slots article\{display:grid/);
  assert.match(css, /article>button\{position:static/);
  assert.doesNotMatch(css, /sf-direction-/);
  assert.doesNotMatch(page, /鞋款设计工作区/);
  assert.match(page, /AI 自动设计/);
  const removeBody = page.slice(page.indexOf('function remove(index:'), page.indexOf('async function loadLibrary'));
  assert.doesNotMatch(removeBody, /setWorkflowState|generationStarted\.current\s*=/);
});
