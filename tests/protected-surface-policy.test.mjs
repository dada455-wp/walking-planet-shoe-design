import {SNEAKER_PROTECTED_PARTS} from '../lib/sneaker-rulebook.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { protectedPartsPrompt, plasticRecolorPolicyPrompt, isExclusiveLogoRestore } from '../lib/protected-surface-policy.ts';

test('tongue Logo and independent pulltab protection survives every stage', () => {
  for (const stage of ['master', 'revision', 'view']) {
    const text = protectedPartsPrompt(stage);
    for(const part of SNEAKER_PROTECTED_PARTS) assert.ok(text.includes(part.name),part.key);
    assert.match(text, /完整鞋舌及其Logo、字标、织标/);
    assert.match(text, /不随鞋带颜色或主题色联动/);
    assert.match(text, /选择后跟只开放独立后跟实体片，不包括拉环/);
  }
  assert.match(protectedPartsPrompt('view'), /母版误改不属于可迁移设计/);
  assert.match(protectedPartsPrompt('revision'), /未点名设计保持 CURRENT_TARGET/);
});

test('solid overlays are paintable without an extra whole-plastic phrase while mesh stays limited', () => {
  for (const intent of ['', '全鞋改色', 'TPU', '网面局部薄喷，覆件整片渐变']) {
    const prompt = plasticRecolorPolicyPrompt(intent);
    assert.match(prompt, /包括贴合在网面上的条带、骨架和覆膜/);
    assert.match(prompt, /可按本稿设计整片改色、渐变或承载图案/);
    assert.match(prompt, /原底色、网孔与纤维保持主导/);
    assert.match(prompt, /禁止大范围统一换色/);
    assert.match(prompt, /明确要求保留的覆件仍原样/);
    assert.doesNotMatch(prompt, /默认尽量保留原色|才条件允许/);
  }
});

test('view and unrelated local revisions retain approved plastic treatment', () => {
  assert.match(plasticRecolorPolicyPrompt('', 'view'), /不撤销已批准处理/);
  assert.doesNotMatch(plasticRecolorPolicyPrompt('', 'view'), /默认尽量保留原色/);
  assert.match(plasticRecolorPolicyPrompt('', 'revision'), /不重置未点名或已批准/);
  assert.match(plasticRecolorPolicyPrompt(), /品牌、型号和材质选项都不是实际材质或工艺适配证明/);
});

test('exclusive Logo restore supports location qualifiers and preserved neighbours', () => {
  for (const intent of ['恢复Logo原色', '只恢复鞋舌上的Logo原色', '仅将后跟Logo恢复原样', '还原原标，鞋带保持不变', '只恢复Logo，其他都保持当前']) {
    assert.equal(isExclusiveLogoRestore(intent), true, intent);
  }
});

test('joint restores, unrelated edits, negation and questions are not Logo-only', () => {
  for (const intent of ['恢复鞋舌 Logo 和后跟提环原色', '恢复Logo与拉环', '恢复Logo，后跟提带也恢复', 'Logo保持原样，鞋带恢复原色', '恢复Logo并加深鞋带颜色', '不要恢复Logo', '不需要还原原标', '能否恢复Logo？', '改色Logo', '恢复鞋舌原色', '恢复Logo和鞋面底色', '后跟符号改蓝，Logo不变', '恢复Logo，背景换为白色', '恢复Logo，红色改蓝', '恢复Logo与符号', '恢复Logo并放大Logo']) {
    assert.equal(isExclusiveLogoRestore(intent), false, intent);
  }
});

test('known revision wrapper cannot manufacture Logo-only intent', () => {
  const wrap = requested => `返修验收要求（最高优先级）：设计师要求：${requested}。先锁定所选角度和点名部位；要求恢复时使用原鞋，鞋头轮廓与Logo不改变。`;
  assert.equal(isExclusiveLogoRestore(wrap('只恢复鞋舌Logo原色')), true);
  assert.equal(isExclusiveLogoRestore(wrap('恢复鞋舌Logo和后跟提环原色')), false);
  assert.equal(isExclusiveLogoRestore(wrap('后跟符号改蓝，Logo不变')), false);
});
