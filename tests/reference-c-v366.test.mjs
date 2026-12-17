import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { workflow, modules } from './helpers/design-workflow-fixture.mjs';

test('all 43 C boards are represented by 12 complete reusable DNA records', () => {
  const db = new DatabaseSync(':memory:');
  for (const name of readdirSync(new URL('../drizzle/', import.meta.url)).filter(value => value.endsWith('.sql')).sort()) {
    db.exec(readFileSync(new URL('../drizzle/' + name, import.meta.url), 'utf8').replaceAll('--> statement-breakpoint', ''));
  }
  const rows = db.prepare("SELECT id, source_type, status, design_dna FROM design_library_entries WHERE source_type='user_curated_c_43' ORDER BY id").all();
  assert.equal(rows.length, 12);
  assert.ok(rows.every(row => row.status === 'active'));
  const dna = rows.map(row => JSON.parse(row.design_dna));
  assert.ok(dna.every(item => item.expression && item.logoStrategy && item.meaning));
  assert.ok(dna.every(item => item.regionStrategies.length === 3));
  assert.ok(dna.every(item => Math.abs(item.colors.reduce((sum, color) => sum + color.percent, 0) - 100) < .001));
  const coveredFiles = dna.flatMap(item => item.sourceNote.match(/机制覆盖：(.*?)。同构色稿/)?.[1].split('、') || []);
  assert.equal(coveredFiles.length, 43);
  assert.equal(new Set(coveredFiles).size, 43);
});

test('migrated A/B/C reference expressions causally reach actual generation requests', async (t) => {
  const db = new DatabaseSync(':memory:');
  for (const name of readdirSync(new URL('../drizzle/', import.meta.url)).filter(value => value.endsWith('.sql')).sort())
    db.exec(readFileSync(new URL('../drizzle/' + name, import.meta.url), 'utf8').replaceAll('--> statement-breakpoint', ''));
  const decode = row => ({ ...row, designDna: JSON.parse(row.design_dna), sourceType: row.source_type,
    emotion: JSON.parse(row.emotion), palette: JSON.parse(row.palette), techniques: JSON.parse(row.techniques) });
  const cLibrary = db.prepare("SELECT * FROM design_library_entries WHERE source_type='user_curated_c_43'").all().map(decode);
  // Eligibility and causality are separate claims. Preserve the valid C-pool
  // coverage assertion, but do not substitute it for consuming C in a request.
  let rng = 17;
  const randomIndex = length => { rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0; return Math.floor(rng / 4294967296 * length); };
  const selected = modules.buildBatchReferencePlan(cLibrary, 12, randomIndex, new Set(), []);
  assert.equal(selected.length, 12);
  assert.deepEqual(new Set(selected.map(item => item.id)), new Set(cLibrary.map(item => item.id)));
  const records = [
    ['C', 'ref-v366-c-material-density-burst'],
    ['B', 'ref-v336-b-border-patina'],
    ['A', 'ref-v248-dark-tech-iridescent'],
  ].map(([cohort, id]) => {
    const row = db.prepare('SELECT * FROM design_library_entries WHERE id=?').get(id);
    assert.ok(row, id); return { cohort, entry: decode(row) };
  });
  db.close();
  const expressions = [
    '原创有机网络：以连续分叉曲线、大小节点和开放负形组成有方向的网状主形，保留不规则分支与节点层级；禁止像素方块和阶梯边。',
    '原创像素图形：以离散方块、阶梯硬边和块面剪影建立集中主角，保留清楚像素单元与块面层级；禁止有机分叉曲线和网状节点。',
  ];
  // Ignore copied source prose, IDs, display names and provenance. A selected
  // source needs to change an executable decision, not merely its citation.
  const executable = draft => JSON.stringify({
    composition: draft.compositionKey, form: draft.visualFormKey,
    craft: draft.designHypothesis.selected.craft,
    layers: draft.designHypothesis.layers.filter(layer => layer.medium !== 'original').map(layer => ({
      role: layer.role, form: layer.formKey, craft: layer.craftKey,
      resources: layer.resourceIds, dependsOn: layer.dependsOn, instruction: layer.instruction,
    })),
  });
  const evidence = [];
  for (const isolated of [false, true]) for (const { cohort, entry } of records) for (let seed = 1; seed <= 12; seed++) {
    const runs = [];
    for (const expression of expressions) {
      // Same real migrated record ID, original palette, metadata and fixed RNG.
      // Only historical visual-relation fields change. The normal UI pool is
      // measured separately from a control that isolates this legacy route.
      const variant = { ...structuredClone(entry), composition: expression,
        designDna: { ...structuredClone(entry.designDna), expression } };
      const state = await workflow({ count: 1, seed, intent: '只用蓝色', library: [variant],
        ...(isolated ? {referencePrograms: [], sources: [], sourceVariants: [], programOnly: true} : {}) });
      assert.equal(state.calls.length, 1, `${cohort}/${seed}: ${state.messages.join(';')}`);
      const draft = state.drafts[0], call = state.calls[0];
      assert.equal(call.prompt, call.outboundPrompt);
      assert.equal(call.prepareStatus, 200);
      assert.equal(call.relayStatus, 200);
      assert.equal(draft.status, 'ready');
      assert.deepEqual(draft.designHypothesis.intentContract.globalColors.requiredColors, ['blue']);
      if (isolated || draft.designHypothesis.referenceProgram?.sourceKind === 'historical-library') {
        assert.equal(draft.designHypothesis.referenceProgram?.sourceKind, 'historical-library');
        assert.ok(draft.sourceDnaIds.includes(entry.id));
        assert.equal(draft.designHypothesis.sources.find(source => source.id === entry.id)?.evidence, 'historical-audit');
        assert.match(call.prompt, /历史设计库文字关系，本轮未复核原图/);
      }
      runs.push({ draft, call, referenceReads: state.referenceReads });
    }
    evidence.push({ cohort, isolated, sourceId: entry.id, seed,
      claimsSource: runs.every(run => run.draft.sourceDnaIds.includes(entry.id)),
      changedPrompt: runs[0].call.prompt !== runs[1].call.prompt,
      changedExecutable: executable(runs[0].draft) !== executable(runs[1].draft),
      noUnrelatedReferenceImage: runs.every(run => !run.draft.referenceImageKey && run.referenceReads.length === 0),
    });
  }
  const summary = [false, true].flatMap(isolated => records.map(({ cohort, entry }) => {
    const cases = evidence.filter(item => item.cohort === cohort && item.isolated === isolated);
    return { cohort, isolated, sourceId: entry.id, cases: cases.length,
      claimsSource: cases.filter(item => item.claimsSource).length,
      changedPrompt: cases.filter(item => item.changedPrompt).length,
      changedExecutable: cases.filter(item => item.changedExecutable).length,
      noUnrelatedReferenceImage: cases.filter(item => item.noUnrelatedReferenceImage).length };
  }));
  t.diagnostic('Legacy reference causal audit: ' + JSON.stringify(summary));
  // Unused historical rows must not acquire false provenance or an unrelated
  // reference image merely because the same library was available. Locked blue
  // also rules out legitimate attribution as a library-derived color source.
  const unchanged = evidence.filter(item => !item.changedPrompt && !item.changedExecutable);
  assert.ok(unchanged.every(item => !item.claimsSource && item.noUnrelatedReferenceImage),
    'Unused legacy records must not be claimed as a consumed source or image');
  assert.ok(evidence.filter(item => item.isolated).every(item => item.changedPrompt && item.changedExecutable),
    'Explicitly isolated legacy sources must change execution: ' + JSON.stringify(summary));
  for (const {cohort} of records) assert.ok(evidence.some(item => !item.isolated && item.cohort === cohort && item.changedPrompt && item.changedExecutable),
    'The normal open UI pool must actually reach each legacy cohort: ' + JSON.stringify(summary));
  // Normal UI inspiration is a pool, not a forced source: unrelated open routes
  // may legitimately remain unchanged. Do not force legacy rows to displace the
  // new source programs and established methods merely to change every seed.

});
