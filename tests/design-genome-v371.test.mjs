import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { classifyCreativeFreedom, creativeCreationTrack, creativeFreedomPrompt, selectDesignGenomeCandidates } from '../lib/design-genome.ts';

const signal = (overrides = {}) => ({
  colors: [{ hex: '#EEEEEE', percent: 82 }],
  brightness: .8,
  saturation: .08,
  contrast: .2,
  silhouette: { aspectRatio: 2.4, upperCoverage: .5, edgeDensity: .12, candidate: 'low_profile' },
  ...overrides,
});

test('plain monochrome shoes become blank canvases while vivid identity stays guided', () => {
  assert.equal(classifyCreativeFreedom(signal(), 'white'), 'blank-canvas');
  assert.equal(classifyCreativeFreedom(signal({ saturation: .7, contrast: .65 }), 'other'), 'guided');
  assert.match(creativeFreedomPrompt('blank-canvas'), /开放画布.*大面积改色/);
  assert.doesNotMatch(creativeFreedomPrompt('blank-canvas'), /禁止.*大范围换色/);
});

test('creative track odds respond to the current shoe instead of fixed batch positions', () => {
  assert.equal(creativeCreationTrack('blank-canvas', () => 2), 'open');
  assert.equal(creativeCreationTrack('blank-canvas', () => 4), 'open');
  assert.equal(creativeCreationTrack('guided', () => 1), 'open');
  assert.equal(creativeCreationTrack('guided', () => 4), 'anchored');
});

test('complete genomes are selected jointly without favoring open or high-coverage style by default', () => {
  const candidates = [
    { index: 0, primaryStyle: '极简', supportingStyles: [], compositionKey: 'minimal', surfaceKey: 'mid', referenceKey: 'a', colorKey: 'mono', makingKey: 'mask', symbolKey: 'none', logoRole: 'follow', creationTrack: 'anchored', allowsColorOnly: true, linkedSurfaceCount: 2 },
    { index: 1, primaryStyle: '涂鸦', supportingStyles: ['街头'], compositionKey: 'gesture', surfaceKey: 'mid+heel', referenceKey: 'b', colorKey: 'contrast', makingKey: 'brush', symbolKey: 'optional', logoRole: 'accent', creationTrack: 'open', allowsColorOnly: false, linkedSurfaceCount: 5 },
    { index: 2, primaryStyle: '机能', supportingStyles: ['未来'], compositionKey: 'cage', surfaceKey: 'cage+sidewall', referenceKey: 'c', colorKey: 'metal', makingKey: 'layer', symbolKey: 'none', logoRole: 'primary', creationTrack: 'open', allowsColorOnly: false, linkedSurfaceCount: 4 },
    { index: 3, primaryStyle: '复古', supportingStyles: ['做旧'], compositionKey: 'patina', surfaceKey: 'quarter+toe', referenceKey: 'd', colorKey: 'earth', makingKey: 'patina', symbolKey: 'optional', logoRole: 'follow', creationTrack: 'anchored', allowsColorOnly: false, linkedSurfaceCount: 4 },
  ];
  const selected = selectDesignGenomeCandidates(candidates, 2, 'blank-canvas', () => 0);
  assert.equal(selected.length, 2);
  assert.equal(selected[0].index, 0); // A coherent restrained method is not excluded on a plain shoe.
  assert.equal(new Set(selected.map(item => item.compositionKey)).size, 2);
});

test('normal batches keep symbol and non-symbol alternatives available without a quota', () => {
  const candidates = Array.from({ length: 12 }, (_, index) => ({
    index,
    primaryStyle: `风格${index}`,
    supportingStyles: [],
    compositionKey: `构图${index}`,
    surfaceKey: `表面${index}`,
    referenceKey: `参考${index}`,
    colorKey: `颜色${index}`,
    makingKey: `工艺${index}`,
    symbolKey: index < 4 ? 'required' : index < 8 ? 'optional' : 'none',
    logoRole: 'follow',
    creationTrack: 'anchored',
    allowsColorOnly: index >= 8,
    linkedSurfaceCount: index < 4 ? 2 : 5,
  }));
  const five = selectDesignGenomeCandidates(candidates, 5, 'guided', () => 0);
  assert.equal(five.length, 5);
  assert.ok(five.filter(item => item.symbolKey === 'required').length < five.length);
  const ten = selectDesignGenomeCandidates(candidates, 10, 'guided', () => 0);
  assert.equal(ten.length, 10);
  assert.ok(ten.filter(item => item.symbolKey === 'required').length < ten.length / 2);
  const one = selectDesignGenomeCandidates(candidates, 1, 'guided', () => 0);
  assert.equal(one.length, 1);
});

test('explicit line-led batches can still use coherent line hypotheses without forcing symbols', () => {
  const candidates = Array.from({ length: 24 }, (_, index) => {
    const required = index % 4 === 0;
    const lineLed = index % 3 === 0;
    return {
      index,
      primaryStyle: `主题${index}`,
      supportingStyles: [],
      compositionKey: lineLed ? 'directional-gradient::variant' : `hero-graphic-canvas::${index}`,
      visualFormKey: `form-${index % 6}`,
      surfaceKey: `表面${index}`,
      referenceKey: `参考${index}`,
      colorKey: `颜色${index}`,
      makingKey: `工艺${index}`,
      symbolKey: required ? 'required' : 'optional',
      logoRole: 'follow',
      creationTrack: 'open',
      allowsColorOnly: false,
      linkedSurfaceCount: 3,
      lineDominant: lineLed,
    };
  });
  const selected = selectDesignGenomeCandidates(candidates, 10, 'guided', () => 0, [], { explicitLineMain: true });
  assert.equal(selected.length, 10);
  assert.ok(selected.some(item => item.compositionKey.startsWith('directional-gradient')));
  const noSymbols = candidates.map(item => ({...item,symbolKey:'none',coherenceValid:true,coherenceScore:90}));
  assert.equal(selectDesignGenomeCandidates(noSymbols, 10, 'guided', () => 0).length, 10);
});

test('plan coherence outranks hue count and novelty, with no forced multicolor allocation', () => {
  const candidates = Array.from({ length: 40 }, (_, index) => ({
    index,
    primaryStyle: `风格${index}`,
    supportingStyles: [],
    compositionKey: index % 4 === 0 ? 'hero-graphic-canvas::ribbon' : `hero-graphic-canvas::monument`,
    visualFormKey: `form-${index}`,
    surfaceKey: `表面${index}`,
    referenceKey: `参考${index}`,
    colorKey: `颜色${index}`,
    chromaticHueCount: index < 30 ? 2 + index % 2 : 1,
    makingKey: `工艺${index}`,
    symbolKey: index % 3 === 0 ? 'required' : 'optional',
    logoRole: 'follow',
    creationTrack: 'open',
    allowsColorOnly: false,
    linkedSurfaceCount: 3,
  }));
  const selected = selectDesignGenomeCandidates(candidates, 10, 'guided', () => 0);
  assert.equal(selected.length, 10);
  const coherentMono = candidates.map((item,index) => ({...item,coherenceValid:index>=30,coherenceScore:90,chromaticHueCount:0}));
  const mono = selectDesignGenomeCandidates(coherentMono,10,'guided',()=>0);
  assert.equal(mono.length,10);
  assert.ok(mono.every(item=>item.index>=30 && item.chromaticHueCount===0));
});

test('style meaning steers selection toward its compatible visual grammar', () => {
  const shared = {
    supportingStyles: [], surfaceKey: 'panel', referenceKey: 'ref', colorKey: 'color', makingKey: 'paint',
    symbolKey: 'required', logoRole: 'follow', creationTrack: 'open', allowsColorOnly: false, linkedSurfaceCount: 2,
  };
  const candidates = [
    { ...shared, index: 0, primaryStyle: '涂鸦', compositionKey: 'structural-cage-lead', compositionCompatible: false, visualFormKey: 'line' },
    { ...shared, index: 1, primaryStyle: '涂鸦', compositionKey: 'gesture-spray', compositionCompatible: true, visualFormKey: 'brush' },
  ];
  const [selected] = selectDesignGenomeCandidates(candidates, 1, 'guided', () => 0);
  assert.equal(selected.compositionKey, 'gesture-spray');
});

test('active generation prefers new body executions without image mutation or global history bans', () => {
  const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
  assert.match(page, /const genomeCandidates: DesignGenomeCandidate\[\]/);
  assert.match(page, /selectDesignGenomeCandidates\(genomeCandidates, count, creativeFreedom, randomIndex, recentBodyKeys, \{ explicitLineMain[, }].*\}\)/);
  assert.match(page, /candidateCount = Math\.min\(120, Math\.max\(16, count \* 4\)\)/);
  assert.doesNotMatch(page, /recentlyUsedColor|previousAvoid|completedBatchAvoid|DIVERSITY RETRY/);
  assert.doesNotMatch(page, /loadDiversityUsage\(\)|changeMaskSimilarity\(existing|colorDistributionSimilarity\(existing/);
});

test('new master task uses one shoe hypothesis while legacy drafts retain their stored prompt', () => {
  const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
  assert.match(page, /styleDirective = assignedHypothesis/);
  assert.match(page, /designHypothesisPrompt\(assignedHypothesis\)/);
  assert.match(page, /形态执行（从属本稿命题）/);
  assert.match(page, /return draft.styleDirective/);
});
