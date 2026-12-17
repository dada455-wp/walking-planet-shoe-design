import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_NEW_LACE_HOLES_PER_SHOE_SIDE, buildLaceAttachmentContract, countLaceNewHoles,
  laceHoleBudgetSummary, laceHoleBudgetPrompt, laceAttachmentPrompt, laceTreatmentPrompt,
  parseLaceAttachmentContract, validateLaceAttachmentContract,
} from '../lib/lace-design.ts';

const build = treatment => buildLaceAttachmentContract(treatment ?? 'external-loops', 'support', { originalSystem: 'quicklace' });
const valid = value => validateLaceAttachmentContract(value).valid;
const sides = ['left_outer', 'left_inner', 'right_outer', 'right_inner'];
const physical = (contract, count, shoe = 'left', side = 'lateral') => {
  const allocation = contract.holeBudget.allocations.find(item => item.shoe === shoe && item.side === side);
  // Replace the entire selected side's allowance, retaining its paired anchors and complete route.
  for (const item of contract.holeBudget.allocations.filter(item => item.shoe === shoe && item.side === side)) item.reservedNewHoles = 1;
  allocation.reservedNewHoles = 0;
  for (let index = 1; index < count; index++) {
    const id = `actual-${index}`;
    contract.holeBudget.holes.push({ id, shoe, side, origin: 'new', evidence: 'planned' });
    allocation.holeIds.push(id);
  }
  return contract;
};

test('each default loop is discrete and reserves an installation ceiling, never claims photographed holes', () => {
  const contract = build();
  assert.equal(MAX_NEW_LACE_HOLES_PER_SHOE_SIDE, 5);
  assert.equal(contract.anchors.length, 4);
  assert.ok(contract.anchors.every(anchor => anchor.scope === 'individual-visible-anchor' && anchor.evidence === 'target-check-required'));
  assert.equal(contract.holeBudget.holes.length, 0);
  assert.equal(contract.holeBudget.allocations.length, 8);
  for (const side of sides) assert.deepEqual(countLaceNewHoles(contract)[side], { newHoles: 0, reservedNewHoles: 4, maximumNewHoles: 4 });
  assert.equal(laceHoleBudgetSummary(contract).status, 'bounded');
  assert.equal(laceHoleBudgetSummary(contract).imageReview, 'required');
  assert.equal(validateLaceAttachmentContract(contract).productionReady, false);
  assert.match(laceHoleBudgetPrompt(contract), /预留不是照片事实/);
});

test('five is accepted and six is rejected independently on each of the four shoe sides', () => {
  for (const shoe of ['left', 'right']) for (const side of ['lateral', 'medial']) {
    const five = physical(build(), 5, shoe, side);
    const six = physical(build(), 6, shoe, side);
    assert.equal(valid(five), true, `${shoe}:${side}=5`);
    assert.equal(valid(six), false, `${shoe}:${side}=6`);
    assert.match(validateLaceAttachmentContract(six).issues.join(' '), /超过每鞋每侧最多5/);
    assert.equal(parseLaceAttachmentContract(six), undefined);
  }
});

test('a two-penetration loop counts both physical holes and original holes contribute zero', () => {
  const contract = build();
  const allocation = contract.holeBudget.allocations[0];
  allocation.reservedNewHoles = 0;
  for (const [id, origin] of [['entry', 'new'], ['exit', 'new'], ['original-1', 'original'], ['original-2', 'original']]) {
    contract.holeBudget.holes.push({ id, shoe: allocation.shoe, side: allocation.side, origin, evidence: origin === 'original' ? 'target-visible' : 'planned' });
    allocation.holeIds.push(id);
  }
  assert.equal(valid(contract), true);
  assert.deepEqual(countLaceNewHoles(contract).left_outer, { newHoles: 2, reservedNewHoles: 2, maximumNewHoles: 4 });
  contract.holeBudget.holes.find(item => item.origin === 'original').evidence = 'planned';
  assert.equal(valid(contract), false, 'a hypothetical original hole cannot bypass the budget');
});

test('the same physical hole and cross-view duplicate records count once; multiple anchors can share it', () => {
  const contract = build();
  const allocations = contract.holeBudget.allocations.filter(item => item.shoe === 'left' && item.side === 'lateral');
  const hole = { id: 'shared-left-outer', shoe: 'left', side: 'lateral', origin: 'new', evidence: 'planned' };
  contract.holeBudget.holes.push(hole, { ...hole });
  for (const item of allocations) { item.holeIds = [hole.id]; item.reservedNewHoles = 0; }
  assert.equal(valid(contract), true);
  assert.equal(countLaceNewHoles(contract).left_outer.maximumNewHoles, 1);
  assert.equal(countLaceNewHoles(contract).right_outer.maximumNewHoles, 4);
  contract.holeBudget.holes.push({ ...hole, origin: 'original', evidence: 'target-visible' });
  assert.equal(valid(contract), false, 'conflicting origin records are not deduplicated into acceptance');
});

test('unknown installation cannot be recorded as zero and a metal eyelet needs a physical new hole', () => {
  const unknown = build();
  unknown.holeBudget.allocations[0].reservedNewHoles = 0;
  assert.equal(valid(unknown), false);
  assert.match(validateLaceAttachmentContract(unknown).issues.join(' '), /未知不能记0/);
  const metal = build('new-eyelets');
  assert.equal(valid(metal), true);
  for (const side of sides) assert.equal(countLaceNewHoles(metal)[side].newHoles, 2);
  metal.holeBudget.allocations[0].holeIds = [];
  metal.holeBudget.allocations[0].reservedNewHoles = 1;
  assert.equal(valid(metal), false);
});

test('missing mirrored instances, mismatched sides, unused holes, malformed caps and group shortcuts are rejected', () => {
  for (const mutate of [
    c => c.holeBudget.allocations.pop(),
    c => c.holeBudget.allocations[0].side = 'medial',
    c => c.holeBudget.holes.push({ id: 'unused', shoe: 'left', side: 'lateral', origin: 'new', evidence: 'planned' }),
    c => c.holeBudget.maxPerShoeSide = 6,
    c => c.holeBudget.allocations[0].reservedNewHoles = -1,
    c => c.holeBudget.allocations[0].reservedNewHoles = 1.5,
    c => c.anchors[0].scope = 'visible-support-group',
    c => c.holeBudget.allocations.push({ ...c.holeBudget.allocations[0] }),
  ]) { const contract = build(); mutate(contract); assert.equal(valid(contract), false); }
});

test('same-shoe inner/outer pairing and alternating cross-tongue topology are independent of mirrored feet', () => {
  for (const mutate of [
    c => delete c.anchors[0].pairId,
    c => c.anchors[0].pairId = 'unpaired',
    c => c.anchors[1].station = 'mid',
    c => c.path.orderedAnchorIds = [c.anchors[0].id, c.anchors[2].id, c.anchors[1].id, c.anchors[3].id],
  ]) { const contract = build(); mutate(contract); assert.equal(valid(contract), false); }
  const contract = build();
  contract.path.visualShape = 'long-span-z';
  assert.match(laceAttachmentPrompt(contract), /长跨度折返Z形/);
  assert.match(laceAttachmentPrompt(contract), /同鞋配对=front-pair/);
});

test('legacy V1 without budget remains readable and idempotent but never becomes zero or verified', () => {
  const legacy = build();
  delete legacy.holeBudget;
  for (const anchor of legacy.anchors) { anchor.scope = 'visible-support-group'; delete anchor.pairId; delete anchor.station; }
  const before = JSON.stringify(legacy);
  const restored = parseLaceAttachmentContract(legacy);
  assert.deepEqual(restored, legacy);
  assert.equal(JSON.stringify(legacy), before);
  assert.equal(countLaceNewHoles(restored), undefined);
  assert.equal(laceHoleBudgetSummary(restored).status, 'uncounted');
  assert.equal(parseLaceAttachmentContract(restored).holeBudget, undefined);
  for (const context of ['master', 'view', 'revision', 'brief']) {
    const prompt = laceTreatmentPrompt('external-loops', context, restored);
    assert.match(prompt, /maxPerShoeSide=5/);
    assert.match(prompt, /uncounted/);
    assert.match(prompt, /不自动改写批准图/);
  }
});

test('all request contexts including absent attachment retain the ceiling and view requests conserve physical IDs', () => {
  const contract = build('new-eyelets');
  const original = JSON.stringify(contract);
  for (const context of ['master', 'view', 'revision', 'brief']) {
    assert.match(laceTreatmentPrompt('original', context), context === 'brief' ? /新增孔每鞋每侧≤5/ : /maxPerShoeSide=5/);
    const prompt = laceTreatmentPrompt('new-eyelets', context, contract);
    for (const hole of contract.holeBudget.holes) assert.ok(prompt.includes(`${hole.shoe}:${hole.side}:${hole.id}`));
    assert.match(prompt, /不重置预算/);
  }
  assert.equal(JSON.stringify(contract), original);
});

test('parse deep copies custom anchors, pairs, shapes, hole IDs and allocations without replanning', () => {
  const contract = build('new-eyelets');
  contract.path.visualShape = 'crossed-fan';
  const originalAnchorId = contract.anchors[0].id;
  contract.anchors[0].id = 'custom-front-outer';
  contract.path.orderedAnchorIds[0] = contract.anchors[0].id;
  for (const allocation of contract.holeBudget.allocations.filter(item => item.anchorId === originalAnchorId)) allocation.anchorId = contract.anchors[0].id;
  const restored = parseLaceAttachmentContract(JSON.parse(JSON.stringify(contract)));
  assert.deepEqual(restored, contract);
  assert.deepEqual(parseLaceAttachmentContract(restored), contract);
  restored.holeBudget.holes[0].id = 'changed';
  restored.holeBudget.allocations[0].holeIds[0] = 'changed';
  assert.notEqual(contract.holeBudget.holes[0].id, 'changed');
  assert.notEqual(contract.holeBudget.allocations[0].holeIds[0], 'changed');
});

test('malformed persisted budget summaries and prompts fail closed without throwing', () => {
  for (const value of [{ holeBudget: {} }, { holeBudget: build().holeBudget }, { ...build(), anchors: null }]) {
    assert.equal(laceHoleBudgetSummary(value).status, 'invalid');
    assert.match(laceHoleBudgetPrompt(value), /计数状态=invalid/);
    assert.match(laceAttachmentPrompt(value), /此连接方案不执行/);
  }
});

test('legacy individual metal eyelets expose a known lower bound even without a budget; unknown groups stay uncounted', () => {
  const legacy = build('new-eyelets');
  delete legacy.holeBudget;
  legacy.anchors = [];
  for (let index = 0; index < 6; index++) for (const side of ['lateral', 'medial']) legacy.anchors.push({
    id: `${side}-${index}`, kind: 'reinforced-metal-eyelet', support: 'closed-panel', position: 'panel-interior',
    side, evidence: 'target-check-required', scope: 'individual-visible-anchor',
  });
  legacy.path.orderedAnchorIds = legacy.anchors.map(anchor => anchor.id);
  assert.equal(valid(legacy), false);
  assert.equal(parseLaceAttachmentContract(legacy), undefined);
  assert.equal(laceHoleBudgetSummary(legacy).status, 'invalid');
  assert.match(validateLaceAttachmentContract(legacy).issues.join(' '), /至少需要6个新孔/);
  for (const anchor of legacy.anchors) anchor.scope = 'visible-support-group';
  assert.equal(valid(legacy), true);
  assert.deepEqual(parseLaceAttachmentContract(legacy), legacy);
  assert.equal(laceHoleBudgetSummary(legacy).status, 'uncounted');
});

test('global hole ceiling preserves ordinary whole-gauge replacement and an explicitly lace-led role', () => {
  const replacement = buildLaceAttachmentContract('replace-gauge', 'primary', { originalSystem: 'ordinary' });
  const prompt = laceTreatmentPrompt('replace-gauge', 'master', replacement);
  assert.equal(valid(replacement), true);
  assert.match(prompt, /原Quicklace／快速闭合系统A完整保留/);
  assert.match(prompt, /普通可拆鞋带仍可按明确选择整条换规格/);
  assert.match(prompt, /尊重用户明确选择鞋带主角/);
  assert.doesNotMatch(prompt, /原细闭合A完整保留。|先完成鞋身主设计/);
});
