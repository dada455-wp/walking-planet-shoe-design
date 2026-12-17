import test from 'node:test';
import assert from 'node:assert/strict';
import { buildBatchLaceTreatmentPlan, laceTreatmentChangesSurface, laceTreatmentPrompt, migrateLaceTreatment, instructionChangesLacing } from '../lib/lace-design.ts';

test('automatic batch planning distributes distinct lace actions without blocking the batch', () => {
  const plan = buildBatchLaceTreatmentPlan(6, 'automatic', () => 0);
  assert.equal(new Set(plan).size, 6);
  assert.deepEqual(new Set(plan), new Set(['original', 'recolor', 'front-back', 'double-existing', 'new-eyelets', 'forefoot-wrap']));
  assert.equal(buildBatchLaceTreatmentPlan(0, 'automatic', () => 0).length, 0);
});

test('explicit lace actions remain stable for every design in a batch', () => {
  for (const treatment of ['original', 'recolor', 'front-back', 'double-existing', 'new-eyelets', 'forefoot-wrap']) {
    assert.deepEqual(buildBatchLaceTreatmentPlan(3, treatment, () => 0), [treatment, treatment, treatment]);
    assert.equal(laceTreatmentChangesSurface(treatment), treatment !== 'original');
    assert.ok(laceTreatmentPrompt(treatment).length > 20);
  }
});

test('older default lace preferences migrate to batch diversification while explicit choices survive', () => {
  assert.equal(migrateLaceTreatment(undefined), 'automatic');
  assert.equal(migrateLaceTreatment('original'), 'original');
  assert.equal(migrateLaceTreatment('recolor'), 'recolor');
  assert.equal(migrateLaceTreatment('new-eyelets'), 'new-eyelets');
});

test('double laces use existing holes and new holes have material and quick-lace safeguards', () => {
  const double = laceTreatmentPrompt('double-existing');
  assert.match(double, /只使用原孔/);
  assert.match(double, /不打新孔/);
  const eyelets = laceTreatmentPrompt('new-eyelets');
  assert.match(eyelets, /闭合/);
  assert.match(eyelets, /快速鞋带/);
  assert.match(eyelets, /继续鞋身设计/);
  const wrap = laceTreatmentPrompt('forefoot-wrap');
  assert.match(wrap, /不穿入鞋底/);
  assert.match(wrap, /不要因此中断整稿/);
});

test('each changed lace is a continuous single-color object with independent ends', () => {
  for (const treatment of ['recolor', 'front-back', 'double-existing', 'new-eyelets', 'forefoot-wrap']) {
    const text = laceTreatmentPrompt(treatment);
    assert.match(text, /A／B/);
    assert.match(text, /禁止把一根连续鞋带按横档、前后段或露出位置涂成不同颜色/);
    assert.match(text, /各穿各的原孔并分别系结/);
    assert.match(text, /每一段需能追溯/);
  }
});

test('added holes use a complete cord by default and reserve metal fittings for suitable explicit designs', () => {
  const text = laceTreatmentPrompt('new-eyelets');
  assert.match(text, /完整单色拉绳/);
  assert.match(text, /不自行补孔、拼接短绳或添加金属件/);
  assert.match(text, /不能延长、翻折或缝上新鞋眼片/);
  assert.match(text, /此限制针对该孔位与碎段组合/);
  assert.match(text, /不一刀切禁止双鞋带、第二排孔或金属孔眼/);
  assert.match(text, /照片不能证明厚度、承力与内衬间隙/);
});

test('no-lace and quick-lace originals never acquire a new lacing system', () => {
  for (const treatment of ['original', 'front-back', 'double-existing', 'new-eyelets', 'forefoot-wrap']) {
    assert.match(laceTreatmentPrompt(treatment), /无鞋带鞋、快速鞋带、钢索、锁扣和旋钮系统保持原样/);
  }
  assert.match(laceTreatmentPrompt('original'), /不主动替换原本已有的花色鞋带/);
});

test('brief action stays compact and view/revision contexts never choose a new design action', () => {
  assert.ok(laceTreatmentPrompt('front-back', 'brief').length < 200);
  const view = laceTreatmentPrompt('new-eyelets', 'view');
  assert.match(view, /只迁移已批准主图中真实可见/);
  assert.match(view, /旧动作字段和未设计内侧原图不能/);
  assert.doesNotMatch(view, /鞋带设计=原带/);
  assert.match(laceTreatmentPrompt('original', 'revision'), /新增孔必须被本次指令明确要求/);
});


test('keeping the original lace while adding an overlay is a positive lace edit', () => {
  assert.equal(instructionChangesLacing('保留原鞋带并增加第二条完整红色鞋带'), true);
  assert.equal(instructionChangesLacing('保留原鞋带，再加一条酒红色外层粗绳'), true);
  assert.equal(instructionChangesLacing('鞋带保持原样，不要增加第二条'), false);
  assert.equal(instructionChangesLacing('保留原鞋带，鞋身增加原创符号'), false);
});
