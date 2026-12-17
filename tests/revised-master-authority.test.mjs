import test from 'node:test';
import assert from 'node:assert/strict';
import { hasRevisedMaster, masterRevisionOf, revisionSurfaceState, viewMasterDesignFields, revisedMasterScopePrompt } from '../lib/revised-master-authority.ts';

test('revision marker accepts retained history and validates monotonic token values', () => {
  assert.equal(hasRevisedMaster({}), false);
  assert.equal(hasRevisedMaster({ revisionHistory: [{}] }), true);
  for (const value of [undefined, -1, 1.5, NaN, Infinity]) assert.equal(masterRevisionOf({ masterRevision: value }), 0);
  assert.equal(masterRevisionOf({ masterRevision: 3 }), 3);
});

test('unrevised view preserves the existing request fields', () => {
  const draft = { designSurfaceIds: ['toe'], logoTreatment: 'original', laceTreatment: 'front-back', laceAttachment: { old: 1 }, laceDesignNeed: { old: 2 }, laceEntityPlan: { old: 3 } };
  assert.deepEqual(viewMasterDesignFields(draft), { designSurfaceSelection: '["toe"]', logoTreatment: 'original', laceTreatment: 'front-back', laceAttachment: '{"old":1}', laceDesignNeed: '{"old":2}', laceEntityPlan: '{"old":3}' });
});

test('successive local scopes accumulate without opening unmentioned surfaces', () => {
  const first = revisionSurfaceState({ designSurfaceIds: ['midfoot'] }, '后跟增加一个原创符号，其他部位不改');
  assert.deepEqual(first.revisionDesignSurfaceIds, ['midfoot', 'heel']);
  assert.equal(first.revisionScopeStatus, 'recorded-edits');
  const second = revisionSurfaceState(first, '只把鞋头换成蓝色，后跟保持原样');
  assert.deepEqual(second.revisionDesignSurfaceIds, ['midfoot', 'heel', 'toe']);
  assert.equal(second.revisionScopeStatus, 'recorded-edits');
  const fields = viewMasterDesignFields({ ...second, masterRevision: 2, laceTreatment: 'new-eyelets', laceEntityPlan: { obsolete: true } });
  assert.equal(fields.designAuthority, 'current-master-image');
  assert.equal(fields.masterRevision, '2');
  assert.equal(fields.laceTreatment, undefined);
  assert.equal(fields.laceEntityPlan, undefined);
  assert.equal(fields.logoTreatment, undefined);
});

test('negated, protected and medial targets never widen the effective scope', () => {
  for (const instruction of ['不要改鞋头', '不添加鞋头图案', '后跟保持原样', '内侧鞋头改成红色', '后跟拉环改成红色', '鞋舌Logo改成红色', '鞋舌改成红色', '右鞋鞋头改成红色']) {
    const state = revisionSurfaceState({ designSurfaceIds: ['midfoot'] }, instruction);
    assert.deepEqual(state.revisionDesignSurfaceIds, ['midfoot'], instruction);
    assert.equal(state.revisionScopeStatus, 'legacy-review-required');
  }
  assert.deepEqual(revisionSurfaceState({ designSurfaceIds: ['midfoot'] }, '后跟改成蓝色但不要改鞋头').revisionDesignSurfaceIds, ['midfoot', 'heel']);
  assert.deepEqual(revisionSurfaceState({ designSurfaceIds: ['midfoot'] }, 'Logo改成红色').revisionDesignSurfaceIds, ['midfoot', 'logo']);
});

test('historical missing scope cannot be backfilled by a new request or original metadata', () => {
  const historical = { revisionHistory: [{}], designSurfaceIds: ['midfoot'], laceTreatment: 'front-back' };
  const state = revisionSurfaceState(historical, '后跟改成蓝色');
  assert.equal(state.revisionDesignSurfaceIds, undefined);
  assert.equal(state.revisionScopeStatus, 'legacy-review-required');
  const fields = viewMasterDesignFields({ ...historical, ...state });
  assert.equal(fields.designSurfaceSelection, undefined);
  assert.equal(fields.laceTreatment, undefined);
  assert.equal(fields.revisionScopeStatus, 'legacy-review-required');
});

test('unknown local wording retains baseline and cannot claim complete understanding', () => {
  const state = revisionSurfaceState({ designSurfaceIds: ['toe'] }, '把那一块调整得好看一点');
  assert.deepEqual(state.revisionDesignSurfaceIds, ['toe']);
  assert.equal(state.revisionScopeStatus, 'legacy-review-required');
  assert.equal(viewMasterDesignFields(state).designSurfaceSelection, undefined);
  assert.equal(viewMasterDesignFields(state).knownRevisionSurfaceSelection, '["toe"]');
});

test('recorded prompt describes cumulative current scope without replaying initial actions', () => {
  const prompt = revisedMasterScopePrompt('recorded-edits', ['midfoot', 'heel', 'logo', 'tongue']);
  assert.match(prompt, /当前累计有效范围=\[外侧中腰、独立外后跟、非金属Logo已批准外观\]/);
  assert.match(prompt, /不是初始选区的重放/);
  assert.match(prompt, /不得重放初始风格、配色、图案、Logo动作或鞋带动作／实体计划/);
  assert.match(prompt, /当前母版上已经存在且目标角度真实可见/);
  assert.match(prompt, /其余合法设计保持当前母版，不以旧方案替换/);
  assert.match(prompt, /冲突核对与放行由网页人工流程承担，不要求图片输出文字报告/);
});

test('legacy scope hints cannot become a restore mask or new design permission', () => {
  const prompt = revisedMasterScopePrompt('legacy-review-required', ['toe']);
  assert.match(prompt, /已知范围线索=\[鞋头获准表面\]/);
  assert.match(prompt, /记录不完整且仅供人工核对，不是完整遮罩/);
  assert.match(prompt, /不得因某处未记录而把当前母版已有设计强制还原/);
  assert.match(prompt, /不得把缺失记录当成新增扩区许可/);
  assert.match(prompt, /Logo本体形状、尺寸、位置与文字身份不变/);
  assert.match(prompt, /金属标识、鞋舌及舌标、鞋口领口及其小标识、拉环/);
  assert.match(prompt, /仅为概念效果图/);
});
