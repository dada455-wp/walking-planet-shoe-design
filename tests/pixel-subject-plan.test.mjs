import test from 'node:test';
import assert from 'node:assert/strict';
import { compilePixelSubjects, isSpecificPixelSubjectExclusion, pixelPlacementRelation } from '../lib/pixel-subject-plan.ts';

const pixel = (extra = {}) => ({ id: 'pixel', medium: 'surface', formKey: 'pixel-figure-grammar', role: 'primary', instruction: '保留本层独有形态与真实载体。', resourceIds: ['region:quarter'], dependsOn: ['original'], craftKey: 'precision-mask', conditional: true, ...extra });
const original = () => ({ id: 'original', medium: 'original', role: 'retained-anchor', instruction: '保留原材质。', resourceIds: ['original-anchor'], dependsOn: [], conditional: true });
const hypothesis = (intent = '', extra = {}) => ({ intent, layers: [original(), pixel()], palette: { colors: ['#285', '#fe7'] }, selected: { visualForm: 'pixel-figure-grammar', color: 'same' }, sources: [{ id: 'N004', observed: '参考中的小恐龙', relationship: '统一像素轮廓与负形', exclusions: '不复制参考恐龙' }], lace: { treatment: 'original', role: 'preserved' }, ...extra });
const compile = (intent = '', extra = {}, options = {}) => compilePixelSubjects([hypothesis(intent, extra)], { seed: 'fixed', ...options })[0];
const plan = result => result.layers.find(item => item.pixelSubject)?.pixelSubject;
const plans = (intent = '', count = 12, options = {}) => compilePixelSubjects(Array.from({ length: count }, () => hypothesis(intent)), { seed: 'batch', ...options }).map(plan);
const added = (before, after) => after.instruction.slice(before.instruction.length).trim();

test('nonpixel hypotheses and layers retain exact identity and content', () => {
  const nonPixel = hypothesis('像素马', { layers: [original(), pixel({ formKey: 'filled-color-field' }), pixel({ medium: 'physical-lace' })] });
  const missing = { intent: '像素羊', note: 'No layer graph' };
  const input = [nonPixel, missing];
  const before = structuredClone(input);
  const output = compilePixelSubjects(input, { seed: 'stable' });
  assert.equal(output[0], nonPixel); assert.equal(output[1], missing); assert.deepEqual(input, before);
});

test('only actual pixel surface layers are copied and original evidence is untouched', () => {
  const input = hypothesis('像素马', { layers: [original(), pixel(), pixel({ id: 'physical', medium: 'physical-lace' }), pixel({ id: 'color', formKey: 'filled-color-field' })] });
  const before = structuredClone(input), result = compilePixelSubjects([input], { seed: 'stable' })[0];
  assert.deepEqual(input, before); assert.notEqual(result, input); assert.notEqual(result.layers, input.layers);
  for (const index of [0,2,3]) assert.equal(result.layers[index], input.layers[index]);
  assert.equal(result.sources, input.sources); assert.equal(result.palette, input.palette); assert.equal(result.selected, input.selected); assert.equal(result.lace, input.lace);
  const { pixelSubject, instruction, ...after } = result.layers[1];
  const { instruction: prior, ...priorRest } = input.layers[1];
  assert.deepEqual(after, priorRest); assert.ok(instruction.startsWith(prior)); assert.equal(pixelSubject.motif, '马');
});

test('stable compilation uses no ambient randomness or time', () => {
  const input = Array.from({ length: 20 }, () => hypothesis());
  const expected = compilePixelSubjects(input, { seed: 'stable' });
  const previous = Math.random;
  Math.random = () => { throw new Error('Shared RNG must not be consumed'); };
  try { assert.deepEqual(compilePixelSubjects(input, { seed: 'stable' }), expected); }
  finally { Math.random = previous; }
  assert.notDeepEqual(compilePixelSubjects(input, { seed: 'different' }).map(plan), expected.map(plan));
});

test('all four automatic families are reachable with genuinely different base silhouettes', () => {
  const batch = plans('', 35);
  assert.deepEqual([...new Set(batch.map(item => item.family))].sort((a,b) => a.localeCompare(b)), ['animal','original-mascot','original-motif','symbol']);
  assert.equal(new Set(batch.map(item => item.silhouette.split('；')[0])).size, batch.length);
  assert.equal(new Set(batch.map(item => item.executionKey.split(':')[1])).size, batch.length);
  assert.ok(batch.some(item => item.motif === '马')); assert.ok(batch.some(item => item.motif === '羊'));
  assert.ok(batch.every(item => item.origin === 'automatic'));
});

test('automatic batch avoids repeated silhouettes beyond one catalogue cycle', () => {
  const batch = plans('', 70);
  assert.equal(new Set(batch.map(item => item.silhouette)).size, batch.length);
  assert.equal(new Set(batch.map(item => item.executionKey)).size, batch.length);
});

test('dinosaur remains available but neither the default nor a copied source template', () => {
  const first = plans('', 35);
  assert.equal(first.filter(item => item.motif === '恐龙').length, 1);
  const a = hypothesis(), b = hypothesis('', { sources: [{ id: 'other', observed: '陌生参考角色' }] });
  assert.deepEqual(plan(compilePixelSubjects([a], { seed: 'a' })[0]), plan(compilePixelSubjects([b], { seed: 'a' })[0]));
  assert.equal(plan(compile('用像素恐龙')).motif, '恐龙');
});

for (const [name, expected, anatomy] of [
  ['马','马',/四条分离细腿/], ['羊','羊',/绒团/], ['狐狸','狐狸',/蓬松尾/], ['鲸鱼','鲸鱼',/尾鳍/],
  ['鹦鹉','鹦鹉',/弯喙/], ['水母','水母',/伞盖/], ['水豚','水豚',/桶状/], ['海马','海马',/盘卷长尾/],
  ['斑马','斑马',/短直鬃/], ['纸鹤','纸鹤',/三角翼/],
]) test(`explicit ${name} binds the requested subject and its own body plan`, () => {
  const selected = plan(compile(`像素${name}作为主视觉`));
  assert.equal(selected.motif, expected); assert.equal(selected.origin, 'explicit'); assert.match(selected.silhouette, anatomy);
});

test('explicit subject is retained across every draft while its pose can vary', () => {
  const batch = plans('用像素马', 12, { themes: Array(12).fill('海洋森林梦幻') });
  assert.ok(batch.every(item => item.motif === '马' && item.origin === 'explicit'));
  assert.equal(new Set(batch.map(item => item.silhouette)).size, 3);
});

for (const name of ['羊驼','独角鲸','鸭嘴兽','海獭','纸飞机','独角兽','七瓣风轮']) test(`open subject ${name} keeps its complete name without invented anatomy`, () => {
  const selected = plan(compile(`像素图案，改成${name}`));
  assert.equal(selected.motif, name); assert.equal(selected.origin, 'explicit');
  assert.match(selected.construction, /未预设该题材专用骨架/); assert.ok(!selected.silhouette.includes('四条分离细腿'));
});

test('quoted original invented names are kept, without a closed whitelist', () => {
  assert.equal(plan(compile('像素主题，画一个“团团旅行者”')).motif, '团团旅行者');
});

test('placement evidence does not replace a requested subject or close open subjects', () => {
  for (const evidence of ['后跟原裁片边','原车缝线','覆片转折','原空隙负形','Logo外围留白']) {
    for (const name of ['马','羊驼','纸飞机']) {
      const selected = plans(`像素${name}作为主图，利用${evidence}组织姿态`, 3);
      assert.ok(selected.every(item => item.motif === name), `${name}: ${evidence}`);
    }
  }
});

test('subject-level negatives filter subjects without blocking positive replacements', () => {
  for (const intent of ['不要恐龙，用像素马','不要像素恐龙，像素马只作近看','不要马和羊，改成像素狐狸','像素马做近看细节但不要恐龙','色场是主角，像素马仅作近看细节','像素马仅作为近看细节']) {
    const selected = plan(compile(intent));
    assert.equal(selected.motif, intent.includes('狐狸') ? '狐狸' : '马'); assert.equal(selected.origin, 'explicit');
  }
  assert.ok(plans('像素图案，不要恐龙', 35).every(item => item.motif !== '恐龙'));
});

test('symbol-only request excludes all animals and mascots', () => {
  for (const intent of ['只用符号不要动物','不要动物，像素只用抽象符号','抽象像素符号','只用几何像素符号']) {
    assert.ok(plans(intent, 20).every(item => item.family === 'symbol'), intent);
  }
});

test('postfix subject negatives are not mistaken for positive subject choices', () => {
  for (const [intent,motif] of [['像素马不要，换成羊','羊'],['恐龙不要，像素换成马','马'],['像素绵羊不要，改成狐狸','狐狸'],['像素马不用，改成羊','羊'],['像素动物都不要，只用符号',null]]) {
    const batch = plans(intent,12,{seed:'audit'});
    assert.ok(batch.every(item => motif ? item.motif === motif : item.family === 'symbol'), intent);
  }
  assert.equal(isSpecificPixelSubjectExclusion('像素恐龙不要'),true);
  assert.equal(isSpecificPixelSubjectExclusion('像素图案不要'),false);
});

test('not limited to dinosaurs is open choice rather than an exclusion or a fixed subject', () => {
  for (const intent of ['像素不局限恐龙','不要只用像素恐龙','像素题材不止恐龙','像素题材比如恐龙','像素题材例如马羊等']) {
    const batch = plans(intent, 35);
    assert.ok(batch.every(item => item.origin === 'automatic'), intent);
    assert.ok(batch.some(item => item.motif === '恐龙'), intent);
    assert.ok(batch.some(item => item.motif !== '恐龙'), intent);
  }
});

test('generic grammar, role and colour language does not become a named subject', () => {
  for (const intent of ['像素海马主图','像素海马主形','像素海马主视觉']) assert.equal(plan(compile(intent)).motif,'海马',intent);
  for (const intent of ['像素仅作为近看细节','像素只作近看细节','像素风格，完整像素主形，只用蓝色','像素做主视觉，不要动物，不要符号']) {
    assert.equal(plan(compile(intent)).origin, 'automatic', intent);
  }
  assert.ok(plans('像素小动物', 12).every(item => item.family === 'animal'));
  assert.ok(plans('原创简单动漫形象', 12).every(item => item.family === 'original-mascot'));
});

test('specific subject exclusion helper leaves whole pixel-expression bans intact', () => {
  for (const text of ['不要像素恐龙','不要像素动物','不要像素纸鹤','不要像素羊驼','不要像素鸭嘴兽','不要只用像素恐龙']) assert.equal(isSpecificPixelSubjectExclusion(text), true, text);
  for (const text of ['不要恐龙','不要像素','不要像素图案','不要像素风格','不要像素效果','不要像素化','不要像素块','不要像素艺术','不要像素绘画','不要像素表达形式']) assert.equal(isSpecificPixelSubjectExclusion(text), false, text);
});

test('one complete subject instruction per hypothesis; remaining pixel layers only echo it', () => {
  const input = hypothesis('像素马', { layers: [original(),pixel({ id: 'discover', role: 'discovery' }),pixel(),pixel({ id: 'support', role: 'support' })] });
  const result = compilePixelSubjects([input], { seed: 'one' })[0];
  const pixels = result.layers.filter(item => item.pixelSubject);
  assert.ok(pixels.every(item => item.pixelSubject === pixels[0].pixelSubject));
  assert.equal(pixels.filter(item => item.instruction.includes('四条分离细腿')).length, 1);
  assert.ok(result.layers[2].instruction.includes('二维像素印绘题材=马'));
  assert.match(result.layers[1].instruction, /只取主体局部/); assert.match(result.layers[3].instruction, /不另起完整主角/);
  result.layers.forEach((layer,index) => { assert.equal(layer.role, input.layers[index].role); assert.equal(layer.resourceIds, input.layers[index].resourceIds); });
});

test('discovery-only pixel stays subordinate, with no forced hero scale or extra resource', () => {
  const body = pixel({ id: 'body', formKey: 'filled-color-field' });
  const detail = pixel({ id: 'detail', role: 'discovery', instruction: '只在近看小尺度体现。', resourceIds: ['region:heel'] });
  const result = compile('像素羊只作近看细节', { layers: [original(),body,detail] });
  assert.equal(result.layers[1], body); assert.equal(result.layers.length, 3);
  assert.equal(result.layers[2].role, 'discovery'); assert.equal(result.layers[2].resourceIds, detail.resourceIds);
  assert.match(result.layers[2].instruction, /只在近看小尺度体现/); assert.match(result.layers[2].instruction, /既定尺度和职责/);
  assert.doesNotMatch(added(detail,result.layers[2]), /大面积|远看|主视觉|放大|新增载体/);
});

test('each added instruction is complete and bounded rather than truncated', () => {
  const input = Array.from({ length: 70 }, () => hypothesis('', { layers: [pixel(),pixel({id:'support',role:'support'})] }));
  const output = compilePixelSubjects(input, { seed: 'length' });
  for (const [i,item] of output.entries()) for (const [j,layer] of item.layers.entries()) {
    const text = added(input[i].layers[j],layer);
    const subjectText = text.replace(`；${pixelPlacementRelation}`, '');
    assert.ok(subjectText.length <= 220, `${subjectText.length}: ${subjectText}`);
    assert.equal(text.includes(pixelPlacementRelation), j === 0);
    assert.ok(pixelPlacementRelation.length <= 160);
    assert.ok(text.endsWith('。')); assert.ok(!text.includes('…'));
  }
});

test('frozen compiled hypotheses are idempotent and retain their saved subject', () => {
  const first = compilePixelSubjects([hypothesis('像素马')], { seed: 'first' });
  const second = compilePixelSubjects(first, { seed: 'changed', themes: ['海洋'] });
  assert.equal(second[0], first[0]); assert.deepEqual(second, first);
});

test('automatic meaning never becomes explicit user subject provenance', () => {
  const automatic = compilePixelSubjects(Array.from({length:35}, () => hypothesis('自动意义为星星与月牙', {intentContract:{raw:''}})), {seed:'provenance'}).map(plan);
  assert.ok(automatic.every(item => item.origin === 'automatic'));
  assert.equal(new Set(automatic.map(item => item.executionKey.split(':')[1])).size, 35);
  const explicit = compile('自动生成马的意义', {intentContract:{raw:'像素鲸鱼'}});
  assert.equal(plan(explicit).motif, '鲸鱼'); assert.equal(plan(explicit).origin,'explicit');
});

test('themes bind to each hypothesis index and are not pooled across the batch', () => {
  const source = [hypothesis(),hypothesis('',{layers:[pixel({formKey:'filled-color-field'})]}),hypothesis()];
  for (let i = 0; i < 30; i++) {
    const a = compilePixelSubjects(source, { seed: `theme-${i}`, themes: ['海洋','森林','草原'] });
    const b = compilePixelSubjects(source, { seed: `theme-${i}`, themes: ['海洋','夜晚','太空'] });
    assert.deepEqual(plan(a[0]), plan(b[0]));
    const alone = compilePixelSubjects([source[0],source[2]], {seed:`theme-${i}`,themes:['海洋','草原']});
    assert.deepEqual(plan(a[2]),plan(alone[1]));
  }
});

test('theme affinity changes automatic choices meaningfully without a family quota', () => {
  let oceanMatches = 0, plainMatches = 0;
  const sea = new Set(['鲸鱼','乌龟','章鱼','水母','海马','波浪符号']);
  for (let i = 0; i < 100; i++) {
    oceanMatches += Number(sea.has(plan(compile('', {}, {seed:`theme-${i}`,themes:['海洋']})).motif));
    plainMatches += Number(sea.has(plan(compile('', {}, {seed:`theme-${i}`})).motif));
  }
  assert.ok(oceanMatches > plainMatches + 20, `${oceanMatches} vs ${plainMatches}`);
});

test('named existing characters are translated to independently constructed original mascots', () => {
  for (const name of ['皮卡丘','马里奥','哆啦A梦','Hello Kitty']) {
    const result = compile(`做像素${name}`), selected = plan(result);
    assert.equal(selected.family, 'original-mascot'); assert.equal(selected.motif, '原创几何伙伴');
    assert.match(selected.construction, /独立创作/); assert.match(result.layers[1].instruction, /不复刻现成角色/);
    assert.ok(!result.layers[1].instruction.includes(name));
  }
});
