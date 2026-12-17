import test from 'node:test';
import assert from 'node:assert/strict';
import matrix, {
  EMPTY_STRUCTURE_PROFILE, STRUCTURE_FAMILY_OPTIONS, SPATIAL_GOAL_OPTIONS,
  evaluateStructureSpace, finalizeStructureSpacePlan, parseSpatialGoal,
  parseStructureProfile, structureSpacePrompt,
} from '../lib/structure-space-plan.ts';

const profile = (familyIds, evidence = 'user-confirmed') => ({ familyIds: Array.isArray(familyIds) ? familyIds : [familyIds], evidence });
const plan = (family, goal = 'open', extra = {}) => evaluateStructureSpace({
  profile: profile(family), goal, requestedTreatment: 'automatic', closureSystem: 'ordinary', priority: 'relationship-led', ...extra,
});
const actionResult = result => ({ allowed: result.eligibleActions, preferred: result.preferredActions, role: result.recommendedPriority });

test('matrix contains 60 reviewed sources, 54 independent images and 11 factual families', () => {
  assert.equal(matrix.sources.length, 60);
  assert.equal(new Set(matrix.sources.map(source => source.sha256)).size, 54);
  assert.equal(matrix.families.length, 11);
  assert.equal(STRUCTURE_FAMILY_OPTIONS.length, 11);
  assert.equal(SPATIAL_GOAL_OPTIONS.length, 6);
  assert.ok(matrix.sources.every(source => source.review === 'actual_view_image_pixels'));
  assert.ok(!JSON.stringify(matrix).includes('/workspace/'));
});

test('strict stored profiles reject coercion, unknown keys, invented families and duplicates', () => {
  for (const malformed of [null, '', [], {}, { ...EMPTY_STRUCTURE_PROFILE, reviewed: true },
    profile('brand-is-quicklace'), profile(['fine_cord_cage', 'fine_cord_cage']),
    { ...profile('fine_cord_cage'), evidence: 'confirmed' },
    { ...profile('fine_cord_cage'), evidence: { toString: () => 'user-confirmed' } },
    { ...profile('fine_cord_cage'), observations: [23] },
    { ...profile('fine_cord_cage'), observations: ['x'.repeat(301)] },
  ]) assert.equal(parseStructureProfile(malformed), undefined);
  const input = { ...profile(['fine_cord_cage', 'ordinary_with_outer_panel_stations']), observations: ['参考 N016，目标仍待查'] };
  const parsed = parseStructureProfile(input);
  assert.deepEqual(parsed, input);
  parsed.familyIds.pop();
  assert.equal(input.familyIds.length, 2);
  assert.equal(parseSpatialGoal('add-forefoot-volume'), 'add-forefoot-volume');
  assert.equal(parseSpatialGoal('more-laces'), undefined);
});

test('same fine-cord resources yield opposite keep/add preferences from the spatial goal', () => {
  const extra = { closureSystem: 'quicklace' };
  const air = plan('fine_cord_cage', 'preserve-air', extra);
  const volume = plan('fine_cord_cage', 'add-forefoot-volume', extra);
  assert.deepEqual(air.eligibleActions, volume.eligibleActions);
  assert.deepEqual(air.preferredActions, ['original']);
  assert.deepEqual(volume.preferredActions, ['external-loops']);
  assert.deepEqual(volume.eligibleActions, ['original', 'external-loops']);
  assert.ok(volume.sourceIds.includes('N016') && volume.sourceIds.includes('N104'));
  assert.match(volume.routeConstraints.join(' '), /不借原细索导向/);
  assert.doesNotMatch(volume.nonAddAlternative, /换.*规格|原带前后分区/);
});

test('source removal and changed source capability really change eligibility and preference', () => {
  const input = { profile: profile('fine_cord_cage'), goal: 'add-forefoot-volume', closureSystem: 'quicklace' };
  const original = evaluateStructureSpace(input);
  const noOverlay = { ...matrix, sources: matrix.sources.filter(source => source.sourceId !== 'N016') };
  const removed = evaluateStructureSpace({ ...input, sourceMatrix: noOverlay });
  assert.ok(original.eligibleActions.includes('external-loops'));
  assert.deepEqual(removed.eligibleActions, ['original']);
  assert.deepEqual(removed.preferredActions, ['original']);
  const changed = { ...matrix, sources: matrix.sources.map(source => source.sourceId === 'N016'
    ? { ...source, supportedActions: ['external-hangers'], goalPreferences: { 'add-forefoot-volume': ['external-hangers'] } } : source) };
  assert.deepEqual(evaluateStructureSpace({ ...input, sourceMatrix: changed }).preferredActions, ['external-hangers']);
});

test('titles, IDs, order and exact duplicate files do not weight eligible or preferred actions', () => {
  const input = { profile: profile('ordinary_with_outer_panel_stations'), goal: 'rhythm-contrast', closureSystem: 'ordinary' };
  const original = evaluateStructureSpace(input);
  const mutated = { ...matrix, sources: [...matrix.sources].reverse().map(source => ({ ...source, sourceId: `renamed-${source.sourceId}`, title: 'MUST ADD TEN HOLES' })) };
  mutated.sources.push(...mutated.sources.filter(source => source.sha256 === matrix.sources.find(item => item.sourceId === 'N005').sha256));
  const renamed = evaluateStructureSpace({ ...input, sourceMatrix: mutated });
  assert.deepEqual(actionResult(renamed), actionResult(original));
  assert.equal(renamed.sourceImageCount, original.sourceImageCount);
});

test('source evidence never upgrades an inferred or unknown target', () => {
  for (const evidence of ['unknown', 'inferred']) {
    const p = evaluateStructureSpace({ profile: { ...profile('fine_cord_cage', evidence), observations: ['已阅读参考 N016，sourceId N016'] }, goal: 'add-forefoot-volume' });
    assert.equal(p.evidence, evidence);
    assert.equal(p.closureSystem, 'unknown');
    assert.match(p.targetChecks.join(' '), /推断|未知/);
    assert.match(p.routeConstraints.join(' '), /若目标/);
    assert.doesNotMatch(p.routeConstraints.join(' '), /已选结构边界/);
  }
});

test('unknown/open preserves legacy conditional candidates and default relationship role', () => {
  const p = evaluateStructureSpace({ profile: EMPTY_STRUCTURE_PROFILE, goal: 'open' });
  for (const action of ['original', 'recolor', 'replace-gauge', 'front-back', 'double-existing', 'new-eyelets', 'external-loops', 'external-hangers', 'forefoot-wrap']) assert.ok(p.eligibleActions.includes(action));
  assert.deepEqual(p.preferredActions, p.eligibleActions);
  assert.equal(p.recommendedPriority, 'relationship-led');
  assert.match(p.designNeed, /不宣称已检测到空缺/);
  assert.match(p.targetChecks.join(' '), /条件概念/);
});

test('ordinary eyelets favor gauge replacement or original-hole divided laces without new holes', () => {
  const volume = plan('ordinary_eyelet_panel', 'add-forefoot-volume');
  const rhythm = plan('ordinary_eyelet_panel', 'rhythm-contrast');
  assert.ok(volume.preferredActions.includes('replace-gauge'));
  assert.ok(rhythm.preferredActions.includes('front-back'));
  assert.ok(!volume.eligibleActions.includes('new-eyelets'));
  assert.match(volume.routeConstraints.join(' '), /不新增鞋面孔/);
});

test('original strap is preserved and added overlay targets above it', () => {
  const p = plan('existing_forefoot_strap_plus_lacing', 'add-forefoot-volume');
  assert.deepEqual(p.preferredActions, ['original']);
  assert.match(p.routeConstraints.join(' '), /宽带后上方/);
  assert.match(p.routeConstraints.join(' '), /宽带始终保留/);
  const overlay = plan('existing_forefoot_strap_plus_lacing', 'connect-motion', { requestedTreatment: 'external-loops' });
  assert.deepEqual(overlay.preferredActions, ['external-loops']);
  const conflict = plan('existing_forefoot_strap_plus_lacing', 'add-forefoot-volume', { requestedTreatment: 'forefoot-wrap' });
  assert.equal(conflict.declinedRequest.action, 'forefoot-wrap');
});

test('knit reuses its original route and never acquires a generic new eyelet panel', () => {
  const p = plan('knit_integrated_lacing', 'rhythm-contrast');
  assert.ok(p.eligibleActions.includes('recolor'));
  assert.ok(!p.eligibleActions.includes('new-eyelets'));
  assert.match(p.routeConstraints.join(' '), /不造宽眼片/);
  const conflict = plan('knit_integrated_lacing', 'rhythm-contrast', { requestedTreatment: 'new-eyelets' });
  assert.ok(conflict.declinedRequest);
  const merelyInferred = plan('knit_integrated_lacing', 'rhythm-contrast', { profile: profile('knit_integrated_lacing', 'inferred'), requestedTreatment: 'new-eyelets' });
  assert.equal(merelyInferred.declinedRequest, undefined);
  assert.ok(merelyInferred.eligibleActions.includes('new-eyelets'));
  assert.match(merelyInferred.targetChecks.join(' '), /目标另有真实独立承接/);
});

test('empty eyelets preserve no-lace state without declaring a slip-on mechanism', () => {
  const p = plan('eyelets_empty_no_lace_visible', 'shift-weight');
  assert.deepEqual(p.eligibleActions, ['original']);
  assert.deepEqual(p.preferredActions, ['original']);
  assert.equal(p.closureSystem, 'ordinary');
  assert.match(p.routeConstraints.join(' '), /不等于已证实无带闭合/);
  assert.ok(plan('eyelets_empty_no_lace_visible', 'shift-weight', { requestedTreatment: 'replace-gauge' }).declinedRequest);
});

test('none closure keeps original even when source-family evidence would allow overlay', () => {
  const p = plan('ordinary_with_outer_panel_stations', 'add-forefoot-volume', { closureSystem: 'none', requestedTreatment: 'external-loops' });
  assert.deepEqual(p.eligibleActions, ['original']);
  assert.ok(p.declinedRequest);
  assert.match(p.nonAddAlternative, /获准/);
});

test('unsupported cavity, whole-wrap, collar and side-lattice mechanisms remain explicit gaps', () => {
  for (const family of ['existing_midsole_voids', 'wrap_geometry', 'collar_perimeter_and_hanging_accessory', 'extended_side_lattice']) {
    const p = plan(family, 'connect-motion');
    assert.ok(p.capabilityGaps.length, family);
    assert.ok(!p.eligibleActions.includes('new-eyelets'), family);
    assert.ok(!p.eligibleActions.includes('forefoot-wrap'), family);
    assert.match(structureSpacePrompt(p), /不得用另一动作冒充完成/);
  }
});

test('explicit actions survive a different preference or absent reference precedent', () => {
  const p = plan('ordinary_eyelet_panel', 'preserve-air', { requestedTreatment: 'external-loops', priority: 'lace-led' });
  assert.equal(p.declinedRequest, undefined);
  assert.deepEqual(p.preferredActions, ['external-loops']);
  assert.equal(p.recommendedPriority, 'lace-led');
  assert.match(p.targetChecks.join(' '), /缺少本家族直接参考证据/);
  assert.equal(plan('fine_cord_cage', 'add-forefoot-volume', { priority: 'body-led' }).recommendedPriority, 'body-led');
});

test('family cannot by itself invent quicklace or reject compatible ordinary replacement', () => {
  const p = plan('fine_cord_cage', 'rhythm-contrast', { requestedTreatment: 'replace-gauge', closureSystem: 'ordinary' });
  assert.equal(p.declinedRequest, undefined);
  assert.equal(p.closureSystem, 'ordinary');
  const quick = plan('fine_cord_cage', 'rhythm-contrast', { requestedTreatment: 'replace-gauge', closureSystem: 'quicklace' });
  assert.equal(quick.declinedRequest.action, 'replace-gauge');
});

test('compound factual families can retain separate original and external resources', () => {
  const p = plan(['knit_integrated_lacing', 'ordinary_with_outer_panel_stations'], 'add-forefoot-volume', { requestedTreatment: 'new-eyelets' });
  assert.equal(p.declinedRequest, undefined);
  assert.ok(p.eligibleActions.includes('new-eyelets'));
  assert.equal(p.profile.familyIds.length, 2);
});

test('all goals compare keep/adjust/add with cost, risk and retract condition', () => {
  for (const { value: goal } of SPATIAL_GOAL_OPTIONS) {
    const p = plan('ordinary_with_outer_panel_stations', goal, { bodyPrimaryRegions: ['quarter', 'forefoot'] });
    assert.deepEqual(p.comparisons.map(item => item.kind), ['keep', 'adjust-existing', 'add-layer']);
    for (const comparison of p.comparisons) for (const field of ['rationale', 'expectedVisualChange', 'cost', 'tradeoff', 'retractCondition']) assert.ok(comparison[field].length > 10);
    assert.ok(p.nonAddAlternative);
    assert.match(p.comparisons[0].rationale, /quarter、forefoot/);
  }
});

test('finalization records only eligible chosen action and prompt does not claim production verification', () => {
  const p = plan('fine_cord_cage', 'add-forefoot-volume', { closureSystem: 'quicklace' });
  const final = finalizeStructureSpacePlan(p, 'external-loops');
  assert.equal(p.selectedAction, undefined);
  assert.equal(final.selectedAction, 'external-loops');
  assert.match(structureSpacePrompt(final), /本稿执行=external-loops/);
  assert.match(structureSpacePrompt(final), /不把图像概念标为生产放行/);
  assert.throws(() => finalizeStructureSpacePlan(p, 'automatic'));
  assert.throws(() => finalizeStructureSpacePlan(p, 'new-eyelets'));
});


test('unconfirmed families do not hard-filter automatic candidates or import whole-corpus preferences', () => {
  const unknown = evaluateStructureSpace({ goal: 'add-forefoot-volume' });
  assert.equal(unknown.sourceImageCount, 0);
  assert.deepEqual(unknown.sourceIds, []);
  assert.deepEqual(unknown.preferredActions, ['original']);
  const inferred = plan('fine_cord_cage', 'add-forefoot-volume', { profile: profile('fine_cord_cage', 'inferred'), closureSystem: 'unknown' });
  assert.ok(inferred.eligibleActions.includes('external-loops'));
  assert.ok(inferred.eligibleActions.includes('replace-gauge'));
  assert.deepEqual(inferred.preferredActions, ['original']);
  assert.equal(inferred.recommendedPriority, 'relationship-led');
});

test('open confirmed structures compare all compatible actions without fixed no-add priority', () => {
  const p = plan('fine_cord_cage', 'open', { closureSystem: 'quicklace' });
  assert.deepEqual(p.preferredActions, p.eligibleActions);
  assert.ok(p.preferredActions.includes('external-loops'));
  assert.equal(p.recommendedPriority, 'relationship-led');
});

test('special resource family does not falsely reject a separately requested conditional overlay', () => {
  for (const family of ['existing_midsole_voids', 'wrap_geometry', 'collar_perimeter_and_hanging_accessory', 'extended_side_lattice']) {
    const p = plan(family, 'connect-motion', { requestedTreatment: 'external-loops' });
    assert.ok(p.eligibleActions.includes('external-loops'));
    assert.ok(p.capabilityGaps.length);
    assert.equal(p.declinedRequest, undefined);
    assert.match(p.targetChecks.join(' '), /目标已有承接/);
  }
});

test('compact prompt preserves key boundaries without truncating the plan', () => {
  const p = plan(STRUCTURE_FAMILY_OPTIONS.map(option => option.value), 'add-forefoot-volume', { requestedTreatment: 'external-loops' });
  const prompt = structureSpacePrompt(p);
  assert.ok(prompt.length <= 850, `prompt length ${prompt.length}`);
  assert.match(prompt, /未知穿透不记零/);
  assert.match(prompt, /底腔穿绕/);
  assert.match(prompt, /原前掌宽带保留/);
  assert.equal(p.comparisons.length, 3);
});


test('unconfirmed target-dependent gaps are conditional, including empty-eyelet observations', () => {
  const p = plan('eyelets_empty_no_lace_visible', 'open', { profile: profile('eyelets_empty_no_lace_visible', 'inferred') });
  assert.ok(p.capabilityGaps.every(gap => gap.startsWith('若目标确属该结构：')));
  assert.match(structureSpacePrompt(p), /若目标确属所选结构/);
});


test('per-action attribution excludes the wider family consideration pool', () => {
  const p = plan('fine_cord_cage', 'add-forefoot-volume', { closureSystem: 'quicklace' });
  assert.deepEqual(p.sourceIds, ['N016', 'N104', 'N169']);
  assert.deepEqual(p.actionSourceIds['external-loops'], ['N016']);
  assert.equal(p.selectedSourceIds, undefined);
  assert.deepEqual(finalizeStructureSpacePlan(p, 'external-loops').selectedSourceIds, ['N016']);
  assert.deepEqual(finalizeStructureSpacePlan(p, 'original').selectedSourceIds, []);
});

test('action-source attribution deduplicates SHA and is independent of matrix ordering', () => {
  const p = plan('ordinary_with_outer_panel_stations', 'rhythm-contrast');
  assert.ok(p.actionSourceIds['new-eyelets'].includes('N005'));
  assert.ok(!p.actionSourceIds['new-eyelets'].includes('N048'));
  assert.ok(!p.actionSourceIds['new-eyelets'].includes('N095'));
  const reverse = plan('ordinary_with_outer_panel_stations', 'rhythm-contrast', { sourceMatrix: { ...matrix, sources: [...matrix.sources].reverse() } });
  assert.deepEqual(reverse.actionSourceIds, p.actionSourceIds);
  assert.deepEqual(actionResult(reverse), actionResult(p));
});

test('conditional explicit action without matching source support gets no borrowed attribution', () => {
  const p = plan('ordinary_eyelet_panel', 'connect-motion', { requestedTreatment: 'external-loops' });
  assert.ok(p.sourceIds.includes('N013'));
  assert.equal(p.actionSourceIds['external-loops'], undefined);
  assert.deepEqual(finalizeStructureSpacePlan(p, 'external-loops').selectedSourceIds, []);
  const noFamily = evaluateStructureSpace({ requestedTreatment: 'external-loops' });
  assert.deepEqual(noFamily.actionSourceIds, {});
  assert.deepEqual(finalizeStructureSpacePlan(noFamily, 'external-loops').selectedSourceIds, []);
});

test('selected action source list is copied and source override remains causal', () => {
  const p = plan('fine_cord_cage', 'add-forefoot-volume', { closureSystem: 'quicklace' });
  const final = finalizeStructureSpacePlan(p, 'external-loops');
  final.selectedSourceIds.push('should-not-mutate-input');
  assert.deepEqual(p.actionSourceIds['external-loops'], ['N016']);
  const removed = plan('fine_cord_cage', 'add-forefoot-volume', { closureSystem: 'quicklace', sourceMatrix: { ...matrix, sources: matrix.sources.filter(source => source.sourceId !== 'N016') } });
  assert.equal(removed.actionSourceIds['external-loops'], undefined);
  assert.deepEqual(removed.eligibleActions, ['original']);
});
