import test from 'node:test';
import assert from 'node:assert/strict';
import { compileComicLineExpression as compile, isComicLineExpressionRequested as recognizes, comicLineExpressionInstruction } from '../lib/comic-line-expression.ts';

const layer = (overrides = {}) => ({ id: 'surface-primary', role: 'primary', medium: 'surface', dependsOn: ['original'], resourceIds: ['region:midfoot'], formKey: 'structural-contour-reading', craftKey: 'line-illustration', instruction: '按真实裁片组织原有线画', conditional: true, ...overrides });
const options = (overrides = {}) => ({ authorizedSurfaces: ['toe', 'forefoot', 'midfoot', 'quarter', 'heel', 'sidewall', 'logo', 'laces'], selectedMaterials: ['leather'], coverage: 'open', originalColorRole: 'open', baseRole: 'flexible', explicitRequested: true, ...overrides });

test('explicit comic line and 2D hand-drawn intent are recognized without forcing volume', () => {
  for (const text of ['漫画线描', '二维手绘感', '2D 手绘效果', '二次元线稿', 'comic line art', '不要体积高光，漫画线描']) assert.equal(recognizes(text), true, text);
  for (const text of ['普通手绘', '赛璐璐体积光影', '不要漫画线描', '禁止二维手绘感', '像素图形']) assert.equal(recognizes(text), false, text);
});

test('a selected contour primary gains coherent front-middle-rear conditional carriers', () => {
  const [result] = compile([layer()], options());
  assert.deepEqual(result.resourceIds, ['region:toe', 'region:forefoot', 'region:midfoot', 'region:quarter', 'region:heel']);
  assert.equal(result.conditional, true);
  assert.match(result.instruction, /前段起笔、中段主线、后段收口/);
  assert.match(result.instruction, /粗细或同线宽下的疏密分层/);
  assert.match(result.instruction, /断笔.*排线.*负形留白/);
  assert.match(result.instruction, /线画本身可独立成为完整主视觉/);
});

test('local scope never expands even when every surface and recoloring are authorized', () => {
  const [result] = compile([layer()], options({ coverage: 'local', originalColorRole: 'replace-selected' }));
  assert.deepEqual(result.resourceIds, ['region:midfoot']);
  assert.match(result.instruction, /仅在本层局部载体成立，不扩为全鞋/);
  assert.match(result.instruction, /在本稿范围内建立统一新底场/);
});

test('unauthorized endpoints and protected logo or laces never become carriers', () => {
  const [result] = compile([layer()], options({ authorizedSurfaces: ['midfoot', 'heel', 'logo', 'laces'] }));
  assert.deepEqual(result.resourceIds, ['region:midfoot', 'region:heel']);
  for (const id of ['logo', 'laces']) {
    const original = layer({ resourceIds: [`region:${id}`] });
    assert.equal(compile([original], options())[0], original);
  }
});

test('sidewall has a separate material gate', () => {
  const [result] = compile([layer()], options({ selectedMaterials: ['leather', 'foam'] }));
  assert.ok(result.resourceIds.includes('region:sidewall'));
  const side = layer({ resourceIds: ['region:sidewall'] });
  assert.deepEqual(compile([side], options({ selectedMaterials: ['foam'] }))[0].resourceIds, ['region:sidewall']);
});

test('mesh, unknown and composite permissions do not assert closed carriers', () => {
  for (const material of ['mesh', 'knit', 'unknown', 'composite', 'suede']) {
    const original = layer();
    assert.equal(compile([original], options({ selectedMaterials: [material] }))[0], original);
  }
  assert.match(compile([layer()], options())[0].instruction, /逐片确认授权且材质相容才执行，未知／网面／保护区保持/);
});

test('support, original, physical lace and unrelated primaries are untouched', () => {
  for (const change of [{ role: 'support' }, { medium: 'original' }, { medium: 'physical-lace' }, { formKey: 'filled-color-field' }, { formKey: 'organic-network-field' }]) {
    const original = layer(change);
    assert.equal(compile([original], options())[0], original);
  }
});

test('retained or replaced base follows approval rather than forcing white', () => {
  assert.match(comicLineExpressionInstruction(options({ originalColorRole: 'preserve', baseRole: 'replace' })), /保留原底色承担线画底场/);
  assert.match(comicLineExpressionInstruction(options({ originalColorRole: 'replace-selected', baseRole: 'preserve' })), /建立统一新底场/);
  assert.match(comicLineExpressionInstruction(options()), /原底或获准新底均可/);
});

test('immutable compilation neither adds layers nor changes color, craft or dependencies', () => {
  const original = layer();
  Object.freeze(original.resourceIds); Object.freeze(original.dependsOn); Object.freeze(original);
  const input = Object.freeze([original]);
  const [result] = compile(input, options());
  assert.notEqual(result, original);
  assert.deepEqual(original.resourceIds, ['region:midfoot']);
  assert.deepEqual(result.dependsOn, original.dependsOn);
  assert.equal(result.craftKey, original.craftKey);
  assert.equal(compile(input, options()).length, 1);
  assert.doesNotMatch(result.instruction, /\d\s*(?:mm|毫米)/iu);
});

test('repeat compilation keeps a compact instruction and preserves explicit source instructions', () => {
  const first = compile([layer()], options());
  const second = compile(first, options());
  assert.deepEqual(second, first);
  assert.match(second[0].instruction, /^按真实裁片组织原有线画/);
  assert.ok(comicLineExpressionInstruction(options()).length < 500);
});
