import {assertExecutedLayer} from './helpers/assert-executed-layers.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseDesignDna} from '../lib/library-dna.ts';
import {workflow, modules} from './helpers/design-workflow-fixture.mjs';

// Actual read-only Sites254 records. The 84 truncated DNA fields are NOT fabricated
// or presented as complete; these tests cover 114 complete records and 19 full rules.
const snapshot = JSON.parse(readFileSync(new URL('./fixtures/live-asset-integration-v428.json', import.meta.url)));
const list = value => Array.isArray(value) ? value : JSON.parse(value || '[]');
const library = snapshot.completeRows.map(row => ({...row,
  sourceType: row.source_type, sourceUrl: row.source_url, updatedAt: row.updated_at, createdAt: row.created_at,
  emotion: list(row.emotion), palette: list(row.palette), techniques: list(row.techniques),
  cultureElements: list(row.culture_elements), materialFit: list(row.material_fit),
  creativeRisk: row.creative_risk, trendScore: row.trend_score,
  designDna: parseDesignDna(row.design_dna),
}));
const activeText = library.filter(row => row.status === 'active' && !row.design_dna && !['rule','material'].includes(row.category));
const obsolete = ['rule-v347-no-added-straps', 'rule-v357-surface-family-continuity'];
const protectedRules = ['aa40dbf9-2e45-4d34-afd1-7149c2effd3f', 'e7d27263-4899-43fb-84d4-2b89b325237f'];
const forbiddenOld = /任何鞋型都不得生成、增加或延续原鞋不存在的绑带|每稿只完成一个连续主表面家族和一个从属家族|绳索感和带状节奏只能转译/;
function sent(state, count) {
  assert.equal(state.calls.length, count, state.messages.join('\n'));
  for (const call of state.calls) {
    assert.equal(call.prepareStatus, 200, JSON.stringify(call.prepared));
    assert.equal(call.relayStatus, 200);
    assert.equal(call.prompt, call.outboundPrompt);
    assert.ok(call.networkRequests.length === 1);
  }
  return state;
}
function colors(state) { return state.drafts.map(draft => draft.paletteContract || draft.designHypothesis?.palette); }

test('real snapshot provenance and incompleteness remain explicit', () => {
  assert.equal(snapshot.siteVersion, 254);
  assert.equal(snapshot.sourceCommit, 'f4d333bfb72518318f76624dc8fec5d6a4f8e0f6');
  assert.equal(snapshot.rules.length, 19);
  assert.equal(snapshot.completeRows.length, 114);
  assert.equal(snapshot.incompleteDnaIds.length, 84);
  assert.equal(activeText.length, 28);
  assert.ok(snapshot.incompleteDnaIds.every(id => !library.some(row => row.id === id)));
});

test('exact reviewed obsolete rules retire while real material and Logo restrictions remain', () => {
  const policy = modules.resolveDesignRulePolicy(snapshot.rules, 'generate');
  assert.deepEqual(policy.replaced.map(row => row.id).sort(), [...obsolete].sort());
  for (const id of protectedRules) assert.ok(policy.selected.some(row => row.id === id));
  assert.doesNotMatch(policy.prompt, forbiddenOld);
  const renamed = modules.resolveDesignRulePolicy(snapshot.rules.map(row => ({...row, name: 'renamed '+row.id})), 'generate');
  assert.deepEqual(renamed.replaced.map(row => row.id).sort(), [...obsolete].sort());
  const unknown = {id:'new-user-restriction',name:'V999 temporary restriction',status:'active',category:'rule',sourceType:'live_rule',summary:'只允许蓝白两色，禁止红色'};
  const next = modules.resolveDesignRulePolicy([...snapshot.rules,unknown], 'generate');
  assert.ok(next.selected.some(row => row.id === unknown.id));
  assert.match(next.prompt, /只允许蓝白两色，禁止红色/);
  assert.ok(next.gaps.some(row => row.ruleId === unknown.id));
});

test('ordinary empty-intent UI with the real library sends consistent physical and material contracts in both transports', async () => {
  const state = sent(await workflow({library, generationKind:'batch', intent:'', count:3, seed:71,
    lace:'external-loops', closureSystem:'quicklace', designPriority:'body-led',
    structureProfile:{familyIds:['fine-cord-quick-closure'],evidence:'user-confirmed'}}), 3);
  for (const draft of state.drafts) {
    assert.equal(draft.laceTreatment, 'external-loops');
    assert.ok(draft.laceAttachment);
    assert.equal(modules.laceHoleBudgetSummary(draft.laceAttachment).status, 'bounded');
    assert.doesNotMatch(JSON.stringify(draft.productionPlan), forbiddenOld);
    assert.doesNotMatch(JSON.stringify(draft.productionPlan), /绑带只服从 V2\.37 四条件准入|实体绑带仍须严格通过高帮|同批前二十八款|最多自动重试三次/);
  }
  for (const call of state.calls) {
    assert.doesNotMatch(call.prompt, forbiddenOld);
    assert.match(call.prompt, /Logo|LOGO/);
    assert.match(call.prompt, /网布|网面/);
    assert.match(call.prompt, /LACE_HOLE_BUDGET_V1/);
  }
});

test('saved historical live-rule suffix is resolved again without changing its approved design action', async () => {
  const state = sent(await workflow({library, count:1, seed:71, lace:'external-loops', closureSystem:'quicklace'}), 1);
  const draft = state.drafts[0]; const before = JSON.stringify(draft.laceAttachment);
  const stale = draft.dna + '；补充例外：' + snapshot.rules.filter(row => obsolete.includes(row.id)).map(row => row.summary).join('\n');
  const current = state.actual.runtimeDesignDna(stale, library);
  assert.doesNotMatch(current, forbiddenOld);
  assert.equal(JSON.stringify(draft.laceAttachment), before);
});

test('all 28 real no-DNA semantic entries are used as bounded cues or expose an explicit gap', () => {
  const result = modules.compileDesignAssetSemantics(activeText);
  const covered = new Set([...result.cues.map(cue => cue.source.id), ...result.gaps.map(gap => gap.sourceId)]);
  for (const row of activeText) assert.ok(covered.has(row.id), row.id);
  assert.ok(result.cues.length > 0);
  for (const cue of result.cues) {
    assert.equal(cue.support.structure, false); assert.equal(cue.support.material, false);
    assert.equal(cue.support.formalProgram, false);
    assert.ok(cue.evidence.every(item => typeof item.text === 'string'));
  }
  const changedTitles = modules.compileDesignAssetSemantics(activeText.map(row => ({...row,name:'PLACEBO TITLE'})));
  assert.deepEqual(changedTitles.cues.map(cue => cue.contentKey), result.cues.map(cue => cue.contentKey));
  const incomplete = modules.compileDesignAssetSemantics([{...activeText[0],design_dna:'{truncated'}]);
  assert.equal(incomplete.cues.length, 0); assert.equal(incomplete.gaps.length, 1);
});

test('palette identity follows visible swatches and proportions, never ID or relation labels', () => {
  const a = {colors:'银色＋钴蓝＋亮橙',ratio:'银色 60% / 钴蓝 25% / 亮橙 15%',relationKey:'neutral-with-accent'};
  const renamed = {...a, name:'黑白极简', sourceKey:'different-id',relationKey:'achromatic'};
  assert.equal(modules.paletteFingerprint(a).key, modules.paletteFingerprint(renamed).key);
  assert.equal(modules.paletteSimilarity(a, renamed), 1);
  assert.ok(modules.paletteRepeatPenalty(a, [renamed]) > 0);
  assert.ok(!modules.compatibleColorRelations(a).includes('achromatic-value'));
  assert.ok(!modules.compatibleColorRelations(a).includes('near-white-technical'));
});

test('negated same-palette intent does not lock a whole actual batch', async () => {
  for (const intent of ['', '每款采用不同配色', '不要锁定配色', '不使用同配色']) {
    const state = sent(await workflow({library:snapshot.rules, generationKind:'batch', intent, count:5, seed:71}), 5);
    assert.ok(new Set(colors(state).map(color => modules.paletteFingerprint(color).key)).size > 1, intent || 'empty ordinary UI');
    assert.ok(state.drafts.every(draft => draft.designHypothesis.explorationMode !== 'same-color-mechanisms'));
  }
});


test('real theme contents alter execution while a title-only placebo leaves selected layers unchanged', async () => {
  const theme = activeText.find(row => row.id === 'theme-value-belonging-renewal');
  const actual = sent(await workflow({library:[theme], count:5, seed:71}),5);
  const renamed = sent(await workflow({library:[{...theme,name:'unrelated placebo title'}], count:5, seed:71}),5);
  const changed = sent(await workflow({library:[{...theme,summary:'以轻盈呼吸与留白表达平衡',composition:'细长弧线与大面积负形形成对照',techniques:['细长弧线','负形留白'],emotion:['平衡','轻盈'],cultureElements:[]}],count:5,seed:71}),5);
  const layers = state => state.drafts.map(draft => draft.designHypothesis.layers);
  assert.deepEqual(layers(actual), layers(renamed));
  assert.notDeepEqual(actual.drafts.map(d=>d.designHypothesis.selected), changed.drafts.map(d=>d.designHypothesis.selected));
  let used=0;
  for (let index=0;index<actual.drafts.length;index++) {
    const hypothesis=actual.drafts[index].designHypothesis;
    if (!hypothesis.semanticCues.some(cue=>cue.source.id===theme.id)) continue;
    used++;
    const execution = hypothesis.layers.filter(layer=>layer.medium==='surface' && layer.instruction.includes('人与社群的连接'));
    assert.ok(execution.length, 'applied theme must have a real surface instruction');
    for (const layer of execution) {
      assertExecutedLayer(actual.calls[index].prompt,layer,'complete theme execution');
      const semanticClause=layer.instruction.split('；').find(clause=>clause.includes('人与社群的连接'));
      assert.ok(semanticClause);
      // Keeping the source/case citation elsewhere must not compensate for a lost execution clause.
      assert.throws(()=>assertExecutedLayer(actual.calls[index].prompt.replace(semanticClause,''),layer));
    }
  }
  assert.ok(used>0);
});

test('same-shoe completed history changes palette selection while unrelated shoes do not', async () => {
  const first = sent(await workflow({library:snapshot.rules,count:5,seed:71,generationKind:'batch'}),5);
  const immutable = JSON.stringify(first.drafts);
  const next = sent(await workflow({library:snapshot.rules,count:5,seed:71,generationKind:'batch',initialDrafts:first.drafts}),5);
  const foreign = first.drafts.map(draft=>({...draft,id:'foreign-'+draft.id,targetOriginalHash:'different-original-evidence', originals:draft.originals.map(photo=>photo.viewId==='left_outer'?{...photo,file:new File(['different shoe evidence'],'different.png',{type:'image/png'})}:photo)}));
  const unrelated = sent(await workflow({library:snapshot.rules,count:5,seed:71,generationKind:'batch',initialDrafts:foreign}),5);
  const keys = state=>colors(state).slice(0,5).map(color=>modules.paletteFingerprint(color).key);
  assert.notDeepEqual(keys(first),keys(next));
  assert.deepEqual(keys(first),keys(unrelated));
  assert.equal(JSON.stringify(first.drafts),immutable,'a new batch must not rewrite old palettes');
  const historical = Array.from({length:65},(_,index)=>({...foreign[index%foreign.length],id:'old-foreign-'+index}));
  const longHistory=sent(await workflow({library:snapshot.rules,count:5,seed:71,generationKind:'batch',initialDrafts:[...first.drafts,...historical]}),5);
  assert.deepEqual(keys(longHistory),keys(next),'newest same-shoe palettes must not disappear behind 60 older unrelated drafts');
});

test('full-recolor actual plans can cross original-base pools and keep all authorized resources', async () => {
  for (const baseTone of ['black','white']) {
    const state=sent(await workflow({library:snapshot.rules,count:10,seed:71,baseTone,intent:'全部获准区域改色，替换原色',generationKind:'batch'}),10);
    assert.ok(colors(state).some(color=>color.base!==baseTone));
    for (let i=0;i<state.drafts.length;i++) {
      const draft=state.drafts[i]; const hypothesis=draft.designHypothesis;
      assert.equal(hypothesis.intentContract.originalColorRole,'replace-selected');
      const resources=new Set(hypothesis.layers.filter(layer=>layer.medium==='surface').flatMap(layer=>layer.resourceIds));
      for (const region of ['toe','forefoot','midfoot','quarter','heel','sidewall']) assert.ok(resources.has('region:'+region),region);
      assert.match(state.calls[i].prompt,/替换原底色|替换原色|新的底色/);
      assert.doesNotMatch(state.calls[i].fields.styleDirective,/必须保留原鞋主色|原色至少|保留原鞋主色作为全鞋底层/);
    }
  }
});

test('explicit same-color and monochrome requests override soft history diversity without adding a color quota', async () => {
  const initial=sent(await workflow({library:snapshot.rules,count:3,seed:71,intent:'只用黑色，使用同配色比较不同设计方法'}),3);
  const second=sent(await workflow({library:snapshot.rules,count:3,seed:71,intent:'只用黑色，使用同配色比较不同设计方法',initialDrafts:initial.drafts}),3);
  for (const color of [...colors(initial),...colors(second).slice(0,3)]) {
    assert.equal(modules.colorChromaticFamilyCount(color),0);
    assert.ok(modules.compatibleColorRelations(color).includes('achromatic-value'));
  }
  assert.equal(new Set(colors(second).slice(0,3).map(color=>modules.paletteFingerprint(color).key)).size,1);
  assert.ok(second.drafts.slice(0,3).every(draft=>draft.designHypothesis.explorationMode==='same-color-mechanisms'));
});

test('each real no-DNA asset reaches an executable surface cue or an explicit per-draft gap', async () => {
  for (const row of activeText) {
    const state=sent(await workflow({library:[...snapshot.rules,row],count:1,seed:71,generationKind:'batch'}),1);
    const hypothesis=state.drafts[0].designHypothesis;
    const applied=hypothesis.semanticCues?.find(cue=>cue.source.id===row.id);
    const gap=hypothesis.semanticGaps?.find(item=>item.sourceId===row.id);
    assert.ok(applied || gap, row.id+' must be executed or explicitly remain a gap');
    if (!applied) continue;
    assert.ok(hypothesis.sources.some(source=>source.id===row.id));
    const contributing=hypothesis.layers.filter(layer=>layer.medium==='surface' && [...applied.meaning,...applied.formHints,...applied.symbolHints].some(value=>value.length>=2 && layer.instruction.includes(value)));
    assert.ok(contributing.length,row.id+' applied metadata needs an actual layer');
    for(const layer of contributing) assertExecutedLayer(state.calls[0].prompt,layer,row.id);
  }
});

test('complete live DNA palettes keep their actual source swatches through ordinary UI and both transports', async () => {
  const state=sent(await workflow({library,count:10,seed:71,generationKind:'batch'}),10);
  let used=0;
  for(const [index,draft] of state.drafts.entries()) {
    const color=draft.paletteContract;
    if(color.sourceKind!=='library') continue;
    used++;
    const original=library.find(row=>row.id===color.sourceId);
    assert.ok(original?.designDna?.colors?.length,'selected source must be completely readable');
    assert.deepEqual(color.structuredColors,original.designDna.colors);
    assert.ok(modules.compatibleColorRelations(color).includes(color.relationKey));
    assert.equal(draft.designHypothesis.consistency.score,90,'a compatible actual palette cannot lose score to an unrelated old mechanism color list');
    for(const swatch of color.structuredColors) assert.ok(state.calls[index].prompt.includes(swatch.hex),swatch.hex+' source color must reach the request');
  }
  assert.ok(used>0,'real enabled library colors must be reachable alongside the curated pool');
});
