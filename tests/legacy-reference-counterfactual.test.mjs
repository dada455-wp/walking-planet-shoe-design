import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { compileLegacyReferencePrograms } from '../lib/legacy-reference-program.ts';
import { workflow, plan, modules } from './helpers/design-workflow-fixture.mjs';
const db = new DatabaseSync(':memory:');
for (const name of readdirSync(new URL('../drizzle/', import.meta.url))
  .filter((name) => name.endsWith('.sql'))
  .sort((a, b) => a.localeCompare(b)))
  db.exec(
    readFileSync(
      new URL('../drizzle/' + name, import.meta.url),
      'utf8',
    ).replaceAll('--> statement-breakpoint', ''),
  );
const cohorts = [
  'user_curated_style_set_v294',
  'user_curated_b_38',
  'user_curated_c_43',
];
const legacy = db
  .prepare("SELECT * FROM design_library_entries WHERE status='active'")
  .all()
  .filter((row) => cohorts.includes(row.source_type))
  .map((row) => ({
    ...row,
    designDna: JSON.parse(row.design_dna),
    sourceType: row.source_type,
    updatedAt: row.updated_at,
    trendScore: row.trend_score,
    imageKey: row.image_key,
    emotion: JSON.parse(row.emotion),
    palette: JSON.parse(row.palette),
    techniques: JSON.parse(row.techniques),
  }));
db.close();
const real = (id) => {
  const row = legacy.find((r) => r.id.includes(id));
  assert.ok(row, id);
  return structuredClone(row);
};
// Titles, IDs, source prose and copied user intent are excluded from capability comparisons.
const execution = (h) =>
  JSON.stringify({
    selection: {
      composition: h.selected.composition,
      form: h.selected.visualForm,
      craft: h.selected.craft,
      focus: h.selected.focus,
    },
    layers: h.layers
      .filter((l) => l.medium !== 'original')
      .map((l) => ({
        role: l.role,
        medium: l.medium,
        form: l.formKey,
        craft: l.craftKey,
        carriers: l.resourceIds,
        dependencies: l.dependsOn.map((d) => d.replace(/^program:/, '')),
      })),
  });
const grammar = (p) =>
  JSON.stringify({
    mechanisms: p.mechanismKeys,
    grammar: p.grammar,
    palette: p.palette,
    coverage: p.coverage,
    density: p.density,
    closure: p.closure,
  });
function variant(expression) {
  const r = real('c-material-density-burst');
  r.composition = expression;
  r.designDna.expression = expression;
  return r;
}
function isolated(entry) {
  const compiled = compileLegacyReferencePrograms([entry]);
  assert.ok(compiled.programs.length, JSON.stringify(compiled.gaps));
  return plan({
    referencePrograms: compiled.programs,
    sourceVariants: [],
    sources: [],
    count: 4,
    intent: '只用蓝色',
    includeEstablishedMethods: false,
  });
}

test('all actual historical ABC records are compiled or explicitly reported as gaps without upgraded photo evidence', () => {
  const result = compileLegacyReferencePrograms(legacy);
  assert.ok(result.programs.length);
  assert.ok(Array.isArray(result.gaps));
  for (const row of legacy)
    assert.ok(
      result.programs.some((p) => p.sourceIds.includes(row.id)) ||
        result.gaps.some((g) => g.sourceId === row.id && g.reason),
      row.id,
    );
  for (const p of result.programs)
    assert.equal(p.sourceKind, 'historical-library');
  for (const kind of [
    'user_curated_style_set_v294',
    'user_curated_b_38',
    'user_curated_c_43',
  ])
    assert.ok(
      result.programs.some((p) =>
        legacy.some((r) => r.sourceType === kind && p.sourceIds.includes(r.id)),
      ),
      kind,
    );
});

test('historical title and provenance-label edits cannot masquerade as changed execution grammar', () => {
  const a = real('c-localized-patina-map'),
    b = structuredClone(a);
  b.name = '全新标题不能改变形态';
  b.id = 'same-observation-renamed';
  assert.deepEqual(
    compileLegacyReferencePrograms([a]).programs.map(grammar),
    compileLegacyReferencePrograms([b]).programs.map(grammar),
  );
});

test('same-ID changes from branching to stepped-pixel grammar alter isolated executable plans', () => {
  const a = variant(
    '在获准实体中腰用稀疏有机分支网络形成主要阅读，沿已有结构疏密变化。',
  );
  const b = variant(
    '在获准实体中腰用离散方形阶梯像素主图形成主要阅读，保持硬边像素粒度。',
  );
  const left = isolated(a),
    right = isolated(b);
  assert.notDeepEqual(
    left.map((c) => execution(c.hypothesis)),
    right.map((c) => execution(c.hypothesis)),
  );
  assert.ok(
    left.some((c) =>
      c.hypothesis.layers.some((l) => l.formKey === 'organic-network-field'),
    ),
  );
  assert.ok(
    right.some((c) =>
      c.hypothesis.layers.some((l) => l.formKey === 'pixel-figure-grammar'),
    ),
  );
});

test('negative grammar and obsolete Logo or attachment instructions do not become positive capabilities', () => {
  const safe = variant('局部风化做旧在实体裁片形成有方向的肌理和干净对照区。');
  const negative = structuredClone(safe);
  negative.composition = '不要像素，不做有机网络。' + safe.composition;
  negative.designDna.expression = negative.composition;
  const polluted = structuredClone(safe);
  polluted.designDna.logoStrategy = '放大、复制、裁切品牌Logo并填入主图';
  polluted.designDna.transferability = '新增实体链条，转成二维图案假装完成';
  polluted.designDna.production = '全网面厚涂不做试样';
  assert.deepEqual(
    compileLegacyReferencePrograms([safe]).programs.map(grammar),
    compileLegacyReferencePrograms([polluted]).programs.map(grammar),
  );
  for (const p of compileLegacyReferencePrograms([negative]).programs)
    assert.ok(p.grammar.every((l) => !['pixel', 'organic'].includes(l.key)));
  const onlyUnsafe = variant(
    '只复制放大原Logo，新增实体链条和外挂绑带，没有其他表面设计关系。',
  );
  const blocked = compileLegacyReferencePrograms([onlyUnsafe]);
  assert.equal(blocked.programs.length, 0);
  assert.ok(blocked.gaps.some((g) => g.sourceId === onlyUnsafe.id && g.reason));
});

test('actual legacy-driven requests retain locked palette, narrow permission, and historical attribution', async () => {
  const a = variant(
    '在获准实体中腰用稀疏有机分支网络形成主要阅读，沿已有结构疏密变化。',
  );
  const compiled = compileLegacyReferencePrograms([a]);
  const result = await workflow({
    count: 1,
    referencePrograms: compiled.programs,
    sourceVariants: [],
    sources: [],
    library: [a],
    programOnly: true,
    materials: ['leather'],
    surfaces: ['midfoot'],
    intent: '只用蓝色',
  });
  assert.equal(result.calls.length, 1, result.messages.join(';'));
  const h = result.drafts[0].designHypothesis,
    call = result.calls[0];
  assert.equal(call.prompt, call.outboundPrompt);
  assert.deepEqual(result.drafts[0].designSurfaceIds, ['midfoot']);
  assert.deepEqual(h.intentContract.globalColors.requiredColors, ['blue']);
  assert.ok(h.layers.some((l) => l.formKey === 'organic-network-field'));
  const source = h.sources.find((s) => s.id === a.id);
  assert.ok(source);
  assert.notEqual(source.evidence, 'rechecked-image');
  for (const layer of h.layers.filter((l) => l.medium === 'surface'))
    assert.ok(layer.resourceIds.every((id) => id === 'region:midfoot'));
  assert.ok(
    call.prompt.includes('original outline') || call.prompt.includes('原轮廓'),
  );
  assert.ok(call.prompt.includes('Do not change the tongue'));
});

test('every compiled historical record reaches an actual old-only request and every unsupported record retains an explicit gap', async () => {
  for (const entry of legacy) {
    const c = compileLegacyReferencePrograms([entry]);
    const result = await workflow({
      count: 1,
      seed: 3,
      library: [entry],
      referencePrograms: [],
      sourceVariants: [],
      sources: [],
      includeEstablishedMethods: false,
      // Reachability includes historical outline routes only by explicit request.
      intent: '只用蓝色，骨架为主也可',
    });
    assert.equal(
      result.calls.length,
      1,
      entry.id + ': ' + result.messages.join(';'),
    );
    const draft = result.drafts[0],
      h = draft.designHypothesis;
    assert.equal(result.calls[0].prompt, result.calls[0].outboundPrompt);
    if (c.programs.length) {
      assert.ok(h.referenceProgram?.sourceIds.includes(entry.id), entry.id);
      assert.equal(h.referenceProgram.sourceKind, 'historical-library');
      assert.ok(
        h.sources.some(
          (s) => s.id === entry.id && s.evidence === 'historical-audit',
        ),
      );
      assert.ok(
        h.layers.some((l) => l.role === 'primary' && l.formKey && l.craftKey),
      );
      assert.ok(draft.styleDirective.length <= 5900);
    } else {
      assert.ok(
        h.libraryReferenceGaps.some((g) => g.sourceId === entry.id && g.reason),
        entry.id,
      );
      assert.ok(
        !draft.sourceDnaIds.includes(entry.id),
        entry.id + ' was falsely cited',
      );
      assert.equal(draft.referenceImageKey, undefined);
    }
  }
});

test('normal production pool preserves actual historical, new-source and all established expression routes', async () => {
  const methods = new Set(),
    modes = new Set(),
    cohortSources = new Set();
  for (let seed = 1; seed <= 360; seed++) {
    const state = await workflow({
      count: 1,
      seed,
      library: legacy,
      intent: '只用蓝色',
    });
    assert.equal(
      state.calls.length,
      1,
      `seed ${seed}: ${state.messages.join(';')}`,
    );
    const draft = state.drafts[0],
      p = draft.designHypothesis.referenceProgram;
    methods.add(draft.compositionKey);
    modes.add(
      p?.sourceKind === 'historical-library'
        ? 'historical'
        : p
          ? 'new-source'
          : 'established',
    );
    if (p?.sourceKind === 'historical-library')
      for (const id of p.sourceIds) {
        const record = legacy.find((r) => r.id === id);
        assert.ok(record, id);
        cohortSources.add(record.sourceType);
        assert.ok(draft.sourceDnaIds.includes(id));
      }
  }
  assert.deepEqual([...modes].sort((a, b) => a.localeCompare(b)), [
    'established',
    'historical',
    'new-source',
  ]);
  for (const c of cohorts) assert.ok(cohortSources.has(c), c);
  for (const method of modules.designCompositionIdentities)
    assert.ok(methods.has(method.key), method.key);
});

test('historical endpoint roles change real carrier layers and cannot claim a two-end relation with one endpoint unauthorized', async () => {
  for (const rearLeads of [false, true])
    for (const surfaces of [['forefoot', 'heel'], ['forefoot'], ['heel']]) {
      const entry = real('c-fore-rear-temperature');
      if (rearLeads)
        entry.composition = entry.designDna.expression =
          '前掌与后腰形成前后对话和面积不等的明暗呼应，后跟为主场，前端提供从属回应。';
      const state = await workflow({
        count: 1,
        seed: 3,
        library: [entry],
        referencePrograms: [],
        sourceVariants: [],
        sources: [],
        includeEstablishedMethods: false,
        intent: '只用蓝色',
        surfaces,
      });
      assert.equal(state.calls.length, 1, state.messages.join(';'));
      const draft = state.drafts[0], h = draft.designHypothesis;
      assert.equal(state.calls[0].prompt, state.calls[0].outboundPrompt);
      if (surfaces.length === 2) {
        assert.ok(h.referenceProgram.sourceIds.includes(entry.id));
        const main = h.layers.find(layer => layer.role === 'primary');
        const support = h.layers.find(layer => layer.role === 'support');
        assert.deepEqual(main.resourceIds, [rearLeads ? 'region:heel' : 'region:forefoot']);
        assert.deepEqual(support.resourceIds, [rearLeads ? 'region:forefoot' : 'region:heel']);
        assert.ok(support.dependsOn.includes(main.id));
      } else {
        assert.ok(!h.referenceProgram?.sourceIds.includes(entry.id));
        assert.ok(!draft.sourceDnaIds.includes(entry.id));
        for (const layer of h.layers)
          for (const id of layer.resourceIds.filter(id => id.startsWith('region:')))
            assert.ok(surfaces.includes(id.slice('region:'.length)), id);
      }
    }
});
