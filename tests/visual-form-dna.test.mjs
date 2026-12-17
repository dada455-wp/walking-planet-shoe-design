import test from 'node:test';
import assert from 'node:assert/strict';
import { buildBatchVisualFormPlan, visualFormDnaLibrary, visualFormPrompt } from '../lib/visual-form-dna.ts';

test('visual form library keeps broad A/B/C mechanisms available', () => {
  const keys = new Set(visualFormDnaLibrary.map(item => item.key));
  assert.ok(keys.has('filled-color-field'));
  assert.ok(keys.has('broad-brush-field'));
  assert.ok(keys.has('surface-texture-field'));
  assert.ok(keys.has('tonal-shadow-pattern'));
  assert.ok(keys.has('logo-symbol-focal'));
  assert.ok(keys.has('panel-collage'));
  assert.ok(keys.has('end-to-end-dialogue'));
});

test('tonal pattern is low contrast and keeps the main color field in charge', () => {
  const form = visualFormDnaLibrary.find(item => item.key === 'tonal-shadow-pattern');
  assert.ok(form);
  assert.match(form.instruction, /同色系深浅/);
  assert.match(form.instruction, /综合色主形主导/);
  assert.match(form.forbiddenFallback, /强制添加符号/);
});

test('visual form prompt binds the selected surfaces and rejects line collapse', () => {
  const form = visualFormDnaLibrary.find(item => item.key === 'broad-brush-field');
  assert.ok(form);
  const prompt = visualFormPrompt(form, ['主要鞋面', '鞋头'], ['合成革']);
  assert.match(prompt, /主要鞋面/);
  assert.match(prompt, /合成革/);
  assert.match(prompt, /细线/);
});

test('visual form batches rotate instead of repeating one form', () => {
  const forms = buildBatchVisualFormPlan(visualFormDnaLibrary.length, length => length - 1);
  assert.equal(new Set(forms.map(item => item.key)).size, visualFormDnaLibrary.length);
});
