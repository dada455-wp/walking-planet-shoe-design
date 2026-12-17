import test from 'node:test';
import assert from 'node:assert/strict';
import { AUTOMATIC_MIX_WEIGHTS, buildAutomaticDesignMix, createAutomaticMixPicker, pickAutomaticLaceAction } from '../lib/automatic-design-mix.ts';
import { assessLaceDesignNeed, filterLaceActionsByNeed } from '../lib/lace-design-need.ts';

const allSurfaces = ['toe', 'forefoot', 'midfoot', 'quarter', 'heel', 'sidewall', 'logo'];
const defaults = { authorizedSurfaces: allSurfaces, hasInnerOriginal: true, structureProfile: { familyIds: [], evidence: 'unknown' }, closureSystem: 'unknown' };
const random = seed => { let state = seed >>> 0; return length => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return Math.floor(state / 4294967296 * length); }; };
const constant = fraction => length => Math.min(length - 1, Math.floor(length * fraction));
const values = result => { const { provenance: _provenance, origins: _origins, ...rest } = result; return rest; };
const draw = (extra = {}, fraction = 0) => buildAutomaticDesignMix({ ...defaults, ...extra, randomIndex: constant(fraction) });
const frozen = value => { if (value && typeof value === 'object') { Object.values(value).forEach(frozen); Object.freeze(value); } return value; };

test('initial weights are named soft design priors, with no automatic lace-led option', () => {
  assert.deepEqual(AUTOMATIC_MIX_WEIGHTS.designPriority, { 'relationship-led': 70, 'body-led': 30 });
  assert.equal(AUTOMATIC_MIX_WEIGHTS.spatialGoal.open, 35);
  assert.equal(AUTOMATIC_MIX_WEIGHTS.laceTreatment.original, 35);
  for (const field of Object.values(AUTOMATIC_MIX_WEIGHTS)) assert.equal(Object.values(field).reduce((a, b) => a + b, 0), 100);
});

test('one candidate has actual selected decisions with automatic provenance, never randomized facts', () => {
  const result = draw();
  assert.deepEqual(values(result), { spatialGoal: 'open', designPriority: 'relationship-led', logoTreatment: 'recolor', innerTreatment: 'none', laceTreatment: 'automatic' });
  assert.deepEqual(result.origins, result.provenance);
  assert.ok(Object.values(result.origins).every(value => value === 'auto'));
  assert.equal('structureProfile' in result, false);
  assert.equal('closureSystem' in result, false);
});

test('unknown and inferred structural profiles are not promoted, mutated, or used as confirmed anatomy', () => {
  const unknown = frozen({ ...defaults, structureProfile: { familyIds: [], evidence: 'unknown', observations: ['材质和固定点待核对'] } });
  const inferred = frozen({ ...defaults, structureProfile: { familyIds: ['existing_forefoot_strap_plus_lacing'], evidence: 'inferred', observations: ['仅推断'] } });
  const before = JSON.stringify([unknown, inferred]);
  for (let index = 0; index < 100; index++) {
    const r = index / 100;
    assert.deepEqual(draw(unknown, r), draw(inferred, r));
  }
  assert.equal(JSON.stringify([unknown, inferred]), before);
});

test('confirmed existing front volume only softly lowers the redundant front-volume goal', () => {
  const unknown = draw({}, .97);
  const confirmed = draw({ structureProfile: { familyIds: ['existing_forefoot_strap_plus_lacing'], evidence: 'user-confirmed' } }, .97);
  assert.equal(unknown.spatialGoal, 'add-forefoot-volume');
  assert.notEqual(confirmed.spatialGoal, 'add-forefoot-volume');
  assert.equal(draw({ structureProfile: { familyIds: ['existing_forefoot_strap_plus_lacing'], evidence: 'user-confirmed' } }, .99999).spatialGoal, 'add-forefoot-volume');
});

test('new candidates vary across actual decisions and a new seed changes the batch', () => {
  const run = seed => { const picker = createAutomaticMixPicker({ randomIndex: random(seed) }); return Array.from({ length: 300 }, () => picker.next(defaults)); };
  const first = run(734);
  assert.deepEqual(first, run(734));
  assert.notDeepEqual(first, run(735));
  for (const [field, count] of [['spatialGoal', 6], ['designPriority', 2], ['logoTreatment', 3], ['innerTreatment', 3]]) assert.equal(new Set(first.map(item => item[field])).size, count, field);
  assert.ok(first.every(item => item.designPriority !== 'lace-led' && item.laceTreatment === 'automatic'));
});

test('sampling uses RNG at each open decision, not a fixed schedule or minimum quota', () => {
  const picker = createAutomaticMixPicker({ randomIndex: () => 0 });
  const batch = Array.from({ length: 40 }, () => picker.next(defaults));
  assert.equal(new Set(batch.map(item => JSON.stringify(values(item)))).size, 1);
  assert.ok(batch.every(item => item.spatialGoal === 'open' && item.logoTreatment === 'recolor'));
});

test('recent repetition changes weights but leaves the repeated option reachable', () => {
  const recent = Array.from({ length: 16 }, () => ({ spatialGoal: 'open', logoTreatment: 'original' }));
  assert.equal(draw({}, .30).spatialGoal, 'open');
  assert.notEqual(draw({ recent }, .30).spatialGoal, 'open');
  assert.equal(draw({ recent }, 0).spatialGoal, 'open');
  assert.equal(draw({ recent }, 0).logoTreatment, 'recolor');
});

test('recent history is bounded and copied without modifying saved decisions', () => {
  const recent = frozen(Array.from({ length: 25 }, (_, index) => ({ spatialGoal: index < 9 ? 'open' : 'shift-weight', logoTreatment: 'original' })));
  const before = JSON.stringify(recent);
  assert.deepEqual(draw({ recent }, .7), draw({ recent: recent.slice(-16) }, .7));
  assert.equal(JSON.stringify(recent), before);
});

test('spatial draws require appropriate authorized body regions without reopening scope', () => {
  for (const authorizedSurfaces of [[], ['logo'], ['laces'], ['midfoot'], ['heel']]) {
    const picker = createAutomaticMixPicker({ randomIndex: random(321) });
    const batch = Array.from({ length: 150 }, () => picker.next({ ...defaults, authorizedSurfaces }));
    assert.ok(batch.every(item => item.spatialGoal !== 'connect-motion' && item.spatialGoal !== 'add-forefoot-volume'));
    if (authorizedSurfaces.every(value => value === 'logo' || value === 'laces')) assert.ok(batch.every(item => item.spatialGoal === 'open'));
  }
});

test('unselected Logo cannot be unlocked even by an intent or configuration lock', () => {
  const result = draw({ authorizedSurfaces: ['midfoot'], logoPreference: 'recolor', intent: 'Logo 改色', intentLocks: { logoTreatment: 'echo' } }, .999);
  assert.equal(result.logoTreatment, 'original');
  assert.equal(result.origins.logoTreatment, 'config');
});

test('Logo-only automatic designs cannot become empty no-op or unauthorized surrounding artwork', () => {
  for (let index = 0; index < 20; index++) assert.equal(draw({ authorizedSurfaces: ['logo'] }, index / 20).logoTreatment, 'recolor');
  assert.equal(draw({ authorizedSurfaces: ['logo'], logoPreference: 'original' }).logoTreatment, 'original');
});

test('missing inner original never invents a medial design target', () => {
  for (let index = 0; index < 20; index++) assert.equal(draw({ hasInnerOriginal: false }, index / 20).innerTreatment, 'none');
  assert.equal(draw({ hasInnerOriginal: false, innerPreference: 'mirror_outer' }).innerTreatment, 'none');
});

test('nondefault settings and optional explicit override values remain fixed across randomness', () => {
  for (let index = 0; index < 20; index++) {
    const result = draw({ spatialGoal: 'rhythm-contrast', designPriority: 'lace-led', logoPreference: 'echo', innerPreference: 'mirror_outer', overrides: { laceTreatment: 'external-loops' } }, index / 20);
    assert.deepEqual(values(result), { spatialGoal: 'rhythm-contrast', designPriority: 'lace-led', logoTreatment: 'echo', innerTreatment: 'mirror_outer', laceTreatment: 'external-loops' });
    assert.ok(Object.values(result.origins).every(value => value === 'config'));
  }
  const explicitOpen = draw({ overrides: { spatialGoal: 'open', designPriority: 'relationship-led' } }, .99);
  assert.equal(explicitOpen.spatialGoal, 'open');
  assert.equal(explicitOpen.designPriority, 'relationship-led');
  assert.equal(explicitOpen.origins.spatialGoal, 'config');
});

test('known intent locks outrank manual choices and are never softened by reuse', () => {
  const intentLocks = { spatialGoal: 'preserve-air', designPriority: 'body-led', logoTreatment: 'original', innerTreatment: 'none', laceTreatment: 'original' };
  const result = draw({ intentLocks, overrides: { spatialGoal: 'rhythm-contrast', designPriority: 'lace-led', logoTreatment: 'recolor', innerTreatment: 'mirror_outer', laceTreatment: 'external-loops' }, recent: Array(30).fill(intentLocks) }, .99);
  assert.deepEqual(values(result), intentLocks);
  assert.ok(Object.values(result.origins).every(value => value === 'user'));
});

for (const [intent, goal] of [['保留轻透与留白', 'preserve-air'], ['增加前掌视觉量感', 'add-forefoot-volume'], ['连接前后动势', 'connect-motion'], ['调整视觉重心', 'shift-weight'], ['拉开疏密节奏', 'rhythm-contrast']]) {
  test(`explicit spatial phrase locks the goal: ${intent}`, () => {
    const result = draw({ intent }, .01);
    assert.equal(result.spatialGoal, goal);
    assert.equal(result.origins.spatialGoal, 'user');
  });
}

test('negative, ambiguous, and multi-goal wording does not become invented positive intent', () => {
  for (const intent of ['不要增加前掌量感', '有些空间关系可以再看看', '保留轻透，同时连接前后动势', '别保留 Logo']) {
    const result = draw({ intent });
    assert.equal(result.origins.spatialGoal, 'auto');
    assert.notEqual(result.origins.logoTreatment, 'user');
  }
});

test('explicit body-led and lace-led intent uses existing role parser and outranks config', () => {
  assert.equal(draw({ intent: '鞋带为主角', designPriority: 'body-led' }).designPriority, 'lace-led');
  assert.equal(draw({ intent: '鞋带为主角' }).origins.designPriority, 'user');
  assert.equal(draw({ intent: '鞋身主设计', designPriority: 'lace-led' }).designPriority, 'body-led');
});

for (const [intent, expected] of [['左内侧不设计', 'none'], ['不要设计内侧', 'none'], ['左内侧保持原样', 'none'], ['左内侧只延续鞋头和后跟', 'end_wrap_only'], ['左内侧适配左外侧同源设计', 'mirror_outer'], ['内侧镜像外侧', 'mirror_outer']]) {
  test(`clear inner inheritance wording resolves only its existing strategy: ${intent}`, () => {
    const result = draw({ intent, innerPreference: expected === 'none' ? 'mirror_outer' : 'none' });
    assert.equal(result.innerTreatment, expected);
    assert.equal(result.origins.innerTreatment, 'user');
  });
}

test('independent or contradictory medial requests are not silently relabeled as supported inheritance', () => {
  for (const intent of ['内侧独立设计', '内侧用另一套新配色', '内侧适配外侧同源设计但使用新配色', '内侧不是不设计', '内侧不设计，内侧镜像外侧']) {
    const result = draw({ intent, innerPreference: 'end_wrap_only' });
    assert.equal(result.innerTreatment, 'end_wrap_only');
    assert.equal(result.origins.innerTreatment, 'config');
  }
});

test('clear Logo instructions retain identity permissions and outrank preferences', () => {
  assert.equal(draw({ intent: 'Logo 保持原样', logoPreference: 'recolor' }).logoTreatment, 'original');
  assert.equal(draw({ intent: '不要改 Logo', logoPreference: 'recolor' }).logoTreatment, 'original');
  assert.equal(draw({ intent: 'Logo 改色', logoPreference: 'original' }).logoTreatment, 'recolor');
  assert.equal(draw({ intent: '保留 Logo 轮廓，Logo 改色', logoPreference: 'original' }).logoTreatment, 'recolor');
  assert.equal(draw({ intent: '用周围反差突出 Logo' }).logoTreatment, 'promote');
  assert.equal(draw({ intent: 'Logo 周围色彩呼应' }).logoTreatment, 'echo');
});

test('eligible lace actions are genuinely weighted, varied, and never taken from a fixed schedule', () => {
  const picker = createAutomaticMixPicker({ randomIndex: random(1122) });
  const eligible = Object.keys(AUTOMATIC_MIX_WEIGHTS.laceTreatment);
  const batch = Array.from({ length: 2000 }, () => picker.pickLace(eligible));
  assert.deepEqual([...new Set(batch)].sort(), eligible.filter(action=>AUTOMATIC_MIX_WEIGHTS.laceTreatment[action]>0).sort());
  const noChange = createAutomaticMixPicker({ randomIndex: () => 0 });
  assert.ok(Array.from({ length: 40 }, () => noChange.pickLace(eligible)).every(value => value === 'original'));
});

test('lace draw only weights upstream eligibility and cannot erase a required physical layer', () => {
  for (let index = 0; index < 30; index++) {
    assert.equal(pickAutomaticLaceAction({ eligibleActions: [], randomIndex: constant(index / 30) }), 'original');
    const selected = pickAutomaticLaceAction({ eligibleActions: ['recolor'], preferredActions: ['external-loops'], randomIndex: constant(index / 30) });
    assert.equal(selected, 'recolor');
  }
  assert.equal(pickAutomaticLaceAction({ eligibleActions: ['external-loops'], randomIndex: () => 0 }), 'external-loops');
  assert.equal(pickAutomaticLaceAction({ eligibleActions: ['original', 'external-loops'], randomIndex: () => 0 }), 'original');
});

test('actual no-addition need removes all added entities before weighted drawing', () => {
  const need = assessLaceDesignNeed({ requestedTreatment: 'automatic', spatialGoal: 'open', bodyFocus: '中腰', bodyRelationship: '完整主形' });
  const eligible = Object.keys(AUTOMATIC_MIX_WEIGHTS.laceTreatment);
  const legal = filterLaceActionsByNeed(eligible, need);
  const picker = createAutomaticMixPicker({ randomIndex: random(445) });
  const samples = Array.from({ length: 200 }, () => picker.pickLace(eligible, { need }));
  assert.deepEqual([...new Set(samples)].sort(), ['original', 'recolor', 'replace-gauge'].sort());
  assert.ok(samples.every(value => legal.includes(value)));
});

test('known none/quicklace/dial systems do not become ordinary laces through randomness', () => {
  const eligible = Object.keys(AUTOMATIC_MIX_WEIGHTS.laceTreatment);
  for (const closureSystem of ['none', 'quicklace', 'dial']) {
    const picker = createAutomaticMixPicker({ randomIndex: random(23) });
    const batch = Array.from({ length: 200 }, () => picker.pickLace(eligible, { closureSystem }));
    if (closureSystem === 'none') assert.ok(batch.every(value => value === 'original'));
    else assert.ok(batch.every(value => ['original', 'external-loops', 'external-hangers', 'new-eyelets'].includes(value)));
  }
});

test('lace recent penalty is soft, bounded, and does not change an empty legal pool', () => {
  const eligibleActions = ['original', 'recolor'];
  assert.equal(pickAutomaticLaceAction({ eligibleActions, randomIndex: constant(.4) }), 'original');
  assert.equal(pickAutomaticLaceAction({ eligibleActions, recent: Array(50).fill('original'), randomIndex: constant(.4) }), 'recolor');
  assert.equal(pickAutomaticLaceAction({ eligibleActions, recent: Array(50).fill('original'), randomIndex: () => 0 }), 'original');
});

test('invalid random source fails visibly instead of quietly selecting an arbitrary design', () => {
  for (const value of [-1, Number.NaN, Number.POSITIVE_INFINITY, 1000000]) assert.throws(() => buildAutomaticDesignMix({ ...defaults, randomIndex: () => value }), /随机源/);
});

test('common reordered same-source inner wording locks the existing mirror adaptation strategy',()=>{
 const picker=createAutomaticMixPicker({randomIndex:()=>0});
 const result=picker.next({authorizedSurfaces:['midfoot'],intent:'内侧同源适配外侧'});
 assert.equal(result.innerTreatment,'mirror_outer');
 assert.equal(result.provenance.innerTreatment,'user');
});
