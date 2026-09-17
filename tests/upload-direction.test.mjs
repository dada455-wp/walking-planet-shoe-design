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
  assert.match(page, /统一生成流程：1分析原始左外侧鞋型和材料，逐块建立互斥表面地图/);
  assert.match(page, /底色锁定的开放网面、必须参与的实体骨架／非金属Logo/);
  assert.match(page, /2确定主风格、消费者个性主张和需要表达的核心情绪/);
  assert.match(page, /3读取原鞋主色，按主风格先确定一个核心主色系/);
  assert.match(page, /4按鞋型、实体制作边界和完整配色确定唯一构图/);
  assert.match(page, /5随机确定本稿总风格数为三至四种/);
  assert.match(page, /加入二至三个彼此相容且与主风格相容的辅助风格/);
  assert.match(page, /增加相容的辅助色、强调色或缓冲色/);
  assert.match(page, /7最后从喷、画、涂、撒中选择一种主颜料方法/);
  assert.match(page, /开放网面不能承担整体色场/);
  assert.match(page, /8从鞋头到后跟、鞋面到侧墙检查：保护区是否变化、开放网面是否整体偏色、骨架或Logo是否漏设计/);
  assert.match(page, /发生冲突时依次保留保护区与网面底色锁定、原鞋结构、骨架与Logo参与/);
  assert.match(page, /材质只划定真实表面和物理空隙，不选择风格、配色、主题或构图/);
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
