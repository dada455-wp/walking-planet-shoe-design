import test from 'node:test';
import assert from 'node:assert/strict';
import { executeViewRequest } from './helpers/view-request-fixture.mjs';
import { workflow } from './helpers/design-workflow-fixture.mjs';

// Exercise actual planning and final request assembly on both transports.
// Synthetic image bytes only; passing does not certify generated pixels.
for (const [mode, target] of [
  ['master', 'left_outer'], ['view', 'left_inner'], ['view', 'pair_45'],
  ['modify', 'left_outer'], ['repair', 'pair_heels'], ['redesign', 'left_outer'],
]) test(`${mode}/${target} sends original cord and complete outsole protection once without closing eligible midsole design`, async () => {
  const result = await executeViewRequest({ mode, target });
  assert.equal(result.prompt.split('PROTECTED_PARTS_V2').length - 1, 1);
  assert.match(result.prompt, /原装饰细绳、交叉缝绳、固定细带、彩色滚边、嵌条、对比色车线/);
  assert.match(result.prompt, /保留原色、分色、材质、纹理、几何、原标与细节/);
  assert.match(result.prompt, /完整接地外底、底纹、凸齿及属于外底的侧边圈、包边和上翻边/);
  assert.match(result.prompt, /非接地侧墙/);
  assert.match(result.prompt, /不随之改变鞋舌／原眼圈／原装饰绳/);
  assert.match(result.prompt, /装饰绳／交叉缝绳、彩色滚边/);
  if (mode === 'view') assert.match(result.prompt, /母版误改不属于可迁移设计/);
  if (mode === 'modify') {
    assert.match(result.prompt, /Outside the named mask, CURRENT_TARGET remains authoritative/);
    assert.match(result.prompt, /不借局部修改自动还原整鞋/);
  }
});

test('protected-area recovery restores original trim and outsole while preserving ordinary laces and other design', async () => {
  const { prompt } = await executeViewRequest({ mode: 'restore_protected', target: 'left_outer' });
  assert.match(prompt, /visible side rim, wrap and upturned edges/);
  assert.match(prompt, /decorative thin cords/);
  assert.match(prompt, /Ordinary removable laces are separate/);
  assert.match(prompt, /non-ground midsole sidewall/);
  assert.match(prompt, /never adopts generated shoe pieces/);
  assert.match(prompt, /Never move parts to INPUT 2/);
});

test('new pixel subjects reach the real image request as readable simple figures rather than fine mosaic fill', async () => {
  const result = await workflow({ intent: '像素狐狸，简单图形', count: 3, rngSeed: 23 });
  assert.equal(result.calls.length, 3, result.messages.join('; '));
  for (const call of result.calls) {
    assert.equal(call.prepareStatus, 200);
    assert.equal(call.relayStatus, 200);
    assert.equal(call.prompt, call.outboundPrompt);
    assert.match(call.prompt, /二维像素印绘题材=狐狸/);
    assert.match(call.prompt, /中粗阶梯外缘，内部2—4块连续色面与必要特征/);
    assert.match(call.prompt, /周围留白，不填细密马赛克/);
    assert.equal(call.prompt.split('二维像素印绘题材=').length - 1, 1);
  }
});
