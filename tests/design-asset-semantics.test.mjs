import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { compileDesignAssetSemantics, compileStyleSemantics, scoreSemanticAffinity, selectSemanticCue, semanticLayerExpression } from '../lib/design-asset-semantics.ts';
import { designStyleThemes, styleExpressionDna } from '../lib/design-style-themes.ts';

// Real production projection: Sites 254, 198 enumerated rows; 84 incomplete DNA
// cells are explicitly absent rather than reconstructed from titles or migrations.
const fixture = JSON.parse(readFileSync(new URL('./fixtures/live-asset-integration-v428.json', import.meta.url), 'utf8'));
const fromRow = row => ({ ...row, sourceType: row.source_type, sourceUrl: row.source_url,
  emotion: JSON.parse(row.emotion || '[]'), techniques: JSON.parse(row.techniques || '[]'), cultureElements: JSON.parse(row.culture_elements || '[]') });
const rows = fixture.completeRows.map(fromRow);
const textRows = rows.filter(row => row.status === 'active' && !row.design_dna && !['rule', 'material'].includes(row.category));
const compiled = compileDesignAssetSemantics(textRows);
const cue = id => { const result = compiled.cues.find(item => item.source.id === id); assert.ok(result, id); return result; };
const target = (compositionKey, formKey, craftKey) => ({ compositionKey, formKey, craftKey, medium: 'surface', symbolMode: 'none' });
const brush = target('gesture-spray', 'broad-brush-field', 'opaque-brush-field');
const modules = target('interlocking-modules', 'filled-color-field', 'precision-mask');

test('all 28 real active non-DNA rows retain bounded semantics and original evidence', () => {
  assert.equal(textRows.length, 28);
  assert.equal(compiled.cues.length, 28);
  assert.deepEqual(compiled.gaps, []);
  for (const item of compiled.cues) {
    assert.equal(item.support.structure, false);
    assert.equal(item.support.material, false);
    assert.equal(item.support.formalProgram, false);
    assert.ok(item.meaning.length || item.formHints.length);
    assert.ok(item.gaps.some(gap => gap.includes('文字语义')));
    assert.equal(item.evidence.find(e => e.field === 'summary').text, textRows.find(row => row.id === item.source.id).summary);
  }
});

test('real graffiti and industrial content rank different existing viable methods before selection', () => {
  const graffiti = cue('style-v262-graffiti');
  const industrial = cue('style-v262-industrial');
  assert.ok(scoreSemanticAffinity(graffiti, brush) > scoreSemanticAffinity(graffiti, modules));
  assert.ok(scoreSemanticAffinity(industrial, modules) > scoreSemanticAffinity(industrial, brush));
  assert.equal(selectSemanticCue([industrial, graffiti], brush)?.source.id, graffiti.source.id);
  assert.equal(selectSemanticCue([industrial, graffiti], modules)?.source.id, industrial.source.id);
  const chooseViable = source => [brush, modules].sort((a,b) => scoreSemanticAffinity(source,b) - scoreSemanticAffinity(source,a))[0].compositionKey;
  assert.notEqual(chooseViable(graffiti), chooseViable(industrial));
});

test('titles, IDs, metadata, palettes and supposed material fit cannot cause positive grammar', () => {
  const real = textRows.find(row => row.id === 'style-v262-graffiti');
  const renamed = { ...real, id: 'industrial-pixel-physical-strap', name: '金属哥特外挂链条', sourceType: 'claimed-photo-proof', palette: ['purple'], materialFit: ['confirmed leather'], trendScore: 9999 };
  const renamedCue = compileDesignAssetSemantics([renamed]).cues[0];
  assert.equal(renamedCue.contentKey, cue(real.id).contentKey);
  assert.deepEqual(renamedCue.features, cue(real.id).features);
  assert.equal(semanticLayerExpression(renamedCue, brush), semanticLayerExpression(cue(real.id), brush));
  const titleOnly = { ...renamed, summary: '', composition: '', techniques: [], cultureElements: [], emotion: [] };
  assert.equal(compileDesignAssetSemantics([titleOnly]).cues.length, 0);
});

test('28 real content bodies, not Gothic legacy IDs, decide motif evidence', () => {
  const dots = cue('gothic-v305-dark-flora');
  const lines = cue('gothic-v305-vine-thorn');
  const dotPrompt = semanticLayerExpression(dots, target('density-matrix', 'surface-texture-field', 'controlled-splatter'));
  const linePrompt = semanticLayerExpression(lines, target('structural-contour', 'structural-contour-reading', 'line-illustration'));
  assert.match(dotPrompt, /圆点|点阵|颗粒/u);
  assert.match(linePrompt, /短杠|断续线|错位线/u);
  assert.doesNotMatch(dotPrompt, /花叶|藤蔓|荆棘|flora/u);
  assert.doesNotMatch(linePrompt, /藤蔓|荆棘|vine/u);
  assert.notEqual(dotPrompt, linePrompt);
});

test('40 styles preserve meaning and fixed-form evidence without restoring an independent-side workflow', () => {
  assert.equal(designStyleThemes.length, 40);
  for (const style of designStyleThemes) {
    const expression = styleExpressionDna(style.name);
    const result = compileStyleSemantics(style, expression);
    assert.ok(result, style.name);
    assert.ok(result.evidence.some(item => item.field === 'fixedForms' && item.text === expression.fixedForms), style.name);
    assert.ok(result.evidence.some(item => item.field === 'symbolRule' && item.text === expression.symbolRule), style.name);
    assert.equal(result.support.formalProgram, false);
  }
  const style = designStyleThemes.find(item => item.name === '涂鸦');
  const prompt = semanticLayerExpression(compileStyleSemantics(style, styleExpressionDna(style.name)), brush);
  assert.match(prompt, /原创书写手势/u);
  assert.match(prompt, /城市中的个人署名/u);
  assert.match(prompt, /禁止.*艺术家/u);
  assert.doesNotMatch(prompt, /箭头|星芒/u); // Symbols were not enabled.
});

test('unsafe high-street Logo expansion stays only in review evidence, never layer expression', () => {
  const style = designStyleThemes.find(item => item.name === '高街');
  const result = compileStyleSemantics(style, styleExpressionDna('高街'));
  assert.ok(result.evidence.some(item => /Logo同构放大/u.test(item.text)));
  assert.ok(result.gaps.some(item => /越界/u.test(item)));
  const prompt = semanticLayerExpression(result, { ...modules, symbolMode: 'required' });
  assert.doesNotMatch(prompt, /Logo同构放大|Logo.*复制|原非金属Logo同构/u);
});

test('symbol choice remains opt-in and no new stock motifs are invented', () => {
  const source = { ...textRows[0], id: 'literal', name: 'not used', summary: '原创云形轮廓形成轻柔表达。', composition: '柔软曲线与留白', techniques: ['透明叠层'], cultureElements: ['原创云形'], emotion: ['轻盈'] };
  const result = compileDesignAssetSemantics([source]).cues[0];
  const none = semanticLayerExpression(result, { ...modules, symbolMode: 'optional' });
  const enabled = semanticLayerExpression(result, { ...modules, symbolsEnabled: true, symbolMode: 'optional' });
  assert.doesNotMatch(none, /已选符号层可借用/u);
  assert.match(enabled, /已选符号层可借用：原创云形/u);
  assert.doesNotMatch(enabled, /爱心|蝴蝶|星星|花朵/u);
  assert.equal(semanticLayerExpression(result, { ...modules, medium: 'original' }), '');
  assert.equal(semanticLayerExpression(result, { ...modules, medium: 'physical-lace' }), '');
});

test('themes express genuine meaning but never fabricate target geometry or permission', () => {
  const growth = cue('theme-value-growth-exploration');
  const balance = cue('theme-value-confidence-balance');
  assert.notEqual(growth.meaning.join(''), balance.meaning.join(''));
  assert.match(semanticLayerExpression(growth, brush), /成长|探索/u);
  assert.match(semanticLayerExpression(balance, modules), /自信|安定/u);
  assert.equal(growth.support.structure, false);
  assert.equal(balance.support.material, false);
  assert.doesNotMatch(JSON.stringify(growth.formHints), /皮革|孔位|承力|已确认/u);
});

test('inactive, draft, rule, material, DNA, malformed and truncated records cannot enter', () => {
  const base = textRows[0];
  const variants = [
    { status: 'draft' }, { status: 'inactive' }, { status: 'archived' }, { category: 'rule' }, { category: 'material' },
    { designDna: {} }, { design_dna: '{malformed' }, { summary: '[truncated: omitted cells]' },
    { summary: 123 }, { emotion: {} }, { techniques: '[invalid JSON' }, { cultureElements: [null] },
  ].map((change, index) => ({ ...base, id: `bad-${index}`, ...change }));
  const result = compileDesignAssetSemantics(variants);
  assert.equal(result.cues.length, 0);
  assert.equal(result.gaps.length, variants.length);
  assert.equal(fixture.incompleteDnaIds.length, 84);
});

test('negative mentions do not create affinity; stale quotas and placements do not govern a layer', () => {
  const base = { ...textRows[0], summary: '禁止点阵、干刷、拼贴、透明叠层和几何。', composition: '', techniques: [], cultureElements: [], emotion: ['安静'] };
  const result = compileDesignAssetSemantics([base]).cues[0];
  assert.deepEqual(result.features, []);
  assert.equal(scoreSemanticAffinity(result, modules), 0);
  assert.equal(selectSemanticCue([result], modules), undefined);
  const stale = compileDesignAssetSemantics([{ ...base, summary: '每款必须鞋头和后跟同时设计。至少三个图层。', composition: '清晰几何色块' }]).cues[0];
  const prompt = semanticLayerExpression(stale, modules);
  assert.doesNotMatch(prompt, /每款|至少三个|鞋头|后跟/u);
});

test('equivalent content is deduplicated and empty/unsupported targets do not acquire capability', () => {
  const base = textRows[0];
  const result = compileDesignAssetSemantics([base, { ...base, id: 'copy', name: 'copy' }]);
  assert.equal(result.cues.length, 1);
  assert.equal(result.gaps.length, 1);
  assert.equal(scoreSemanticAffinity(result.cues[0], { compositionKey: 'unknown-new-physical-system' }), 0);
  assert.equal(selectSemanticCue(result.cues, { compositionKey: 'unknown-new-physical-system' }), undefined);
});

test('intrinsic form survives source-specific placement without moving the chosen layer', () => {
  const source = { ...textRows[0], summary: '', emotion: ['稳定'], composition: '宽幅大块主场沿鞋身前进，鞋头缩成圆角回声', techniques: [], cultureElements: [] };
  const result = compileDesignAssetSemantics([source]).cues[0];
  assert.ok(result.formHints.includes('宽幅大块主场'));
  assert.ok(result.formHints.includes('圆角回声'));
  const prompt = semanticLayerExpression(result, { ...modules, formKey: 'filled-color-field' });
  assert.match(prompt, /宽幅大块主场/u);
  assert.doesNotMatch(prompt, /沿鞋身|鞋头/u);
});

test('compact output omits complete clauses instead of cutting instructions', () => {
  const source = cue('style-v262-graffiti');
  const prompt = semanticLayerExpression(source, { ...brush, maxChars: 160 });
  assert.ok(prompt.length <= 160);
  assert.match(prompt, /许可不变。$/u);
  assert.ok(source.formHints.some(hint => prompt.includes(hint)));
  const long = { ...source, meaning: ['说明'.repeat(150)], formHints: ['原创书写手势'], forbidden: ['禁止'.repeat(200)] };
  const compact = semanticLayerExpression(long, { ...brush, maxChars: 120 });
  assert.ok(compact.length <= 120);
  assert.match(compact, /原创书写手势/u);
  assert.doesNotMatch(compact, /说明|禁止/u);
});

test('the chosen style prohibition blocks a live optional motif', () => {
  const source = { ...textRows[0], summary: '柔软曲线', composition: '柔软曲线', emotion: ['温柔'], techniques: [], cultureElements: ['原创月牙'] };
  const result = compileDesignAssetSemantics([source]).cues[0];
  const prompt = semanticLayerExpression(result, { ...brush, symbolsEnabled: true, symbolMode: 'optional', forbidden: ['禁止月牙'] });
  assert.doesNotMatch(prompt, /原创月牙/u);
});

test('locked pixel grammar does not inherit brush, drip or smooth-line execution from compatible broad style words', () => {
  const graffiti=cue('style-v262-graffiti');
  const pixel={compositionKey:'hero-graphic-canvas',formKey:'pixel-figure-grammar',craftKey:'precision-mask',medium:'surface',symbolMode:'optional',symbolsEnabled:true};
  const prompt=semanticLayerExpression(graffiti,pixel);
  assert.doesNotMatch(prompt,/形态：[^；。]*(?:书写|笔触|滴落|泼墨|曲线|流线)/u);
  assert.match(semanticLayerExpression(graffiti,{...pixel,formKey:'broad-brush-field',craftKey:'opaque-brush-field'}),/书写|笔触|涂写/u);
  const mixed={...graffiti,formHints:['阶梯模块形成方向节奏','受控滴落形成密度'],symbolHints:['原创曲线箭头']};
  const kept=semanticLayerExpression(mixed,pixel);
  assert.match(kept,/阶梯模块形成方向节奏/u);
  assert.doesNotMatch(kept,/受控滴落|原创曲线箭头/u);
});
