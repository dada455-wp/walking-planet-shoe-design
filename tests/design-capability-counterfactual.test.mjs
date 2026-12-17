import {assertExecutedLayer} from './helpers/assert-executed-layers.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { compileFunction } from 'node:vm';
import ts from 'typescript';
const root = fileURLToPath(new URL('..', import.meta.url));
// Target geometry and image bytes are synthetic; source programs are actual reviewed records.
// These tests validate compiled capabilities and transport, never generated-image quality.
const programData = JSON.parse(
  readFileSync(root + '/lib/reference-programs-v421.json'),
);
const programs = programData.programs;
const grammarCapabilities = programData.grammarCapabilities;
const refs = JSON.parse(
  readFileSync(root + '/lib/reference-relationships-v420.json'),
).relationships;
const modules = {};
for (const name of [
  'automatic-design-mix',
  'design-reference-program',
  'structure-space-plan',
  'design-intent-contract',
  'design-hypothesis',
  'design-rule-policy',
  'design-asset-semantics',
  'color-dna',
  'design-randomization',
  'shoe-design-opportunity',
  'visual-form-dna',
  'surface-craft-language',
  'design-style-themes',
  'design-genome',
  'lace-design',
  'lace-hole-intent',
  'lace-design-need',
  'lace-entity-plan',
  'design-naming',
  'design-views',
  'design-direction',
  'construction-craft',
  'original-detail-review',
])
  Object.assign(modules, await import(root + '/lib/' + name + '.ts'));
const page = readFileSync(root + '/app/page.tsx', 'utf8');
const ast = ts.createSourceFile(
  'page.tsx',
  page,
  ts.ScriptTarget.Latest,
  true,
  ts.ScriptKind.TSX,
);
const extract = (name) => {
  let out;
  const walk = (n) => {
    if (ts.isFunctionDeclaration(n) && n.name?.text === name)
      out = n.getText(ast);
    ts.forEachChild(n, walk);
  };
  walk(ast);
  if (!out) throw Error('Missing actual function ' + name);
  return out;
};
const functionNames = [
  'draftSeed',
  'draftStyleDirective',
  'conciseTaskCard',
  'visualReferenceKey',
  'currentLiveRules',
  'compactLiveRuleText',
  'runtimeDesignDna',
  'generateBatch',
];
const compiled = ts.transpileModule(functionNames.map(extract).join('\n'), {
  compilerOptions: {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
  },
}).outputText;
const routeSource = readFileSync(root + '/app/api/design/route.ts', 'utf8')
  .replace(
    "import { requireInternalUser } from '@/lib/internal-auth';",
    'const requireInternalUser=async()=>({});',
  )
  .replace(
    /^import .*? from '@\/lib\/(?:original-detail-review|design-views|lace-design|lace-hole-intent|lace-design-need|lace-entity-plan|design-rule-policy)';/gm,
    (match) => {
      const names = match
        .match(/\{(.*?)\}/)[1]
        .split(',')
        .map((s) => s.trim())
        .filter((s) => !s.startsWith('type '));
      return 'const {' + names.join(',') + '}=globalThis.__capabilityModules;';
    },
  );
globalThis.__capabilityModules = modules;
const compiledRoute = ts.transpileModule(routeSource, {
  compilerOptions: {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
  },
}).outputText;
const route = await import(
  'data:text/javascript;base64,' + Buffer.from(compiledRoute).toString('base64')
);
async function workflow({
  intent = '',
  count = 3,
  rngSeed = 52,
  referencePrograms = programs,
  sourceVariants = programData.sourceMapping,
  requestedLaceTreatment = 'original',
  designPriority = 'relationship-led',
  closureSystem = 'unknown',
  structureProfile = {familyIds:[],evidence:'unknown'},
  spatialGoal = 'open',
  programOnly = false,
  relationshipSources = JSON.parse(
    readFileSync(root + '/lib/reference-relationships-v420.json'),
  ).relationships,
} = {}) {
  const state = { drafts: [], calls: [], messages: [] };
  let seed = rngSeed;
  const randomIndex = (n) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor((seed / 4294967296) * n);
  };
  const originals = modules.originalViews.map((v) => ({
    viewId: v.id,
    file: new File(['fixture bytes ' + v.id], v.id + '.png'),
  }));
  const update = (id, fn) => {
    state.drafts = state.drafts.map((d) => (d.id === id ? fn(d) : d));
  };
  const context = {
    ...modules,
    buildCoherentDesignCandidates: (input) =>
      modules.buildCoherentDesignCandidates({
        ...input,
        includeEstablishedMethods: programOnly
          ? false
          : input.includeEstablishedMethods,
      }),
    randomIndex,
    creativeNonce: () => String(randomIndex(1e8)),
    artisticNamesByStyle: {},
    meshContinuationModes: ['fixture'],
    targetShoeStructureEvidence: () =>
      'synthetic geometry fixture, not photo evidence',
    uploads: originals,
    selectedMaterials: ['leather', 'foam'],
    selectedDesignSurfaces: [
      'toe',
      'forefoot',
      'midfoot',
      'quarter',
      'heel',
      'sidewall',
    ],
    logoTreatment: 'original',
    laceTreatment: requestedLaceTreatment,
    designPriority, closureSystem, structureProfile, spatialGoal, automaticDesignMix: true,
    innerTreatment: 'end_wrap_only',
    serviceReady: true,
    batch: 0,
    drafts: [],
    setBatch: () => {},
    loadLibrary: async () => [],
    setMessage: (t) => state.messages.push(t),
    setWorkflowState: () => {},
    analyzeTargetShoeStructure: async () => undefined,
    analyzeShoeBaseColor: async () => ({
      tone: 'white',
      evidence: 'synthetic white test target',
    }),
    referenceRelationshipsV420: { relationships: relationshipSources },
    referenceProgramsData: {
      programs: referencePrograms,
      grammarCapabilities,
      sourceMapping: sourceVariants,
    },
    materialCatalog: [
      { id: 'leather', name: '天然皮革' },
      { id: 'foam', name: '泡棉' },
    ],
    initialDesignSurfaceIds: [
      'toe',
      'forefoot',
      'midfoot',
      'quarter',
      'heel',
      'sidewall',
    ],
    replaceDrafts: (fn) => {
      state.drafts = fn(state.drafts);
    },
    setActiveId: () => {},
    waitWhilePaused: async () => true,
    deletedDraftIds: { current: new Set() },
    pausedDraftIdsRef: { current: new Set() },
    updateDraft: update,
    updateDraftDurably: async (id, fn) => update(id, fn),
    imageSignatures: { current: new Set() },
    exactImageSignature: async (i) => i,
    reportDesignProgress: () => {},
    runStateRef: { current: 'running' },
    recordDiversityUsage: async () => {},
    generationStarted: { current: true },
    classifyGenerationFailure: () => 'unknown',
    noteRelayPressure: () => {},
    callDesignApiWithGeometry: async (fields, files) => {
      const body = new FormData();
      Object.entries({
        ...fields,
        transport: 'prepare-direct',
        imageCount: String(files.length),
        relayBaseUrl: 'https://fixture.invalid/v1',
        relayApiKey: 'fixture',
      }).forEach(([k, v]) => body.append(k, v));
      files.forEach((f) => body.append('images', f));
      const response = await route.POST(
        new Request('https://site.invalid/api/design', {
          method: 'POST',
          body,
        }),
      );
      const result = await response.json();
      if (response.status !== 200) throw Error(JSON.stringify(result));
      const relayBody = new FormData();
      Object.entries({
        ...fields,
        transport: 'relay',
        imageCount: String(files.length),
        relayBaseUrl: 'https://fixture.invalid/v1',
        relayApiKey: 'fixture',
      }).forEach(([k, v]) => relayBody.append(k, v));
      files.forEach((f) => relayBody.append('images', f));
      let outbound;
      const priorFetch = globalThis.fetch;
      try {
        globalThis.fetch = async (url, options) => {
          if (
            typeof url !== 'string' ||
            !url.startsWith('https://fixture.invalid/')
          )
            throw Error('Unexpected non-fixture network request');
          outbound = options.body;
          return Response.json({ data: [{ b64_json: 'fixture' }] });
        };
        const relayed = await route.POST(
          new Request('https://site.invalid/api/design', {
            method: 'POST',
            body: relayBody,
          }),
        );
        await relayed.text();
      } finally {
        globalThis.fetch = priorFetch;
      }
      state.calls.push({
        fields,
        files,
        prompt: result.prompt,
        outboundPrompt: outbound.get('prompt'),
      });
      return 'fixture-result-' + state.calls.length;
    },
  };
  const real = compileFunction(
    compiled + '\nreturn {generateBatch,draftSeed,draftStyleDirective};',
    Object.keys(context),
  )(...Object.values(context));
  await real.generateBatch(
    count,
    originals,
    context.selectedMaterials,
    context.selectedDesignSurfaces,
    intent,
    'independent',
    'original',
    requestedLaceTreatment,
    'end_wrap_only',
  );
  return state;
}

const {
  buildShoeDesignBrief,
  buildCoherentDesignCandidates,
  buildBatchStylePlan,
  designStyleThemes,
  styleExpressionDna,
  buildBatchColorPlan,
  designCompositionIdentities,
  styleMeaningCompositionKeys,
  buildBatchShoeOpportunityPlan,
  visualFormDnaLibrary,
  surfaceCraftLanguages,
} = modules;
function plan({
  seed = 1,
  intent = '',
  sources = refs,
  referencePrograms = programs,
  sourceVariants = programData.sourceMapping,
  includeEstablishedMethods = false,
  requestedLaceTreatment = 'original',
  count = 4,
  compositionPool = designCompositionIdentities,
  materials = ['leather', 'foam'],
  surfaces = ['toe', 'forefoot', 'midfoot', 'quarter', 'heel', 'sidewall'],
  signal,
} = {}) {
  let state = seed;
  const randomIndex = (n) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return Math.floor((state / 4294967296) * n);
  };
  const brief = buildShoeDesignBrief({
    signal,
    baseTone: 'white',
    baseEvidence:
      'Synthetic target geometry fixture, not verified photo anatomy',
    selectedMaterials: materials,
    authorizedSurfaces: surfaces,
    intent,
    requestedLaceTreatment,
  });
  return buildCoherentDesignCandidates({
    brief,
    styles: buildBatchStylePlan(count, randomIndex),
    styleOptions: designStyleThemes,
    supportingStyles: [],
    styleMeaning: (n) => styleExpressionDna(n)?.meaning || '',
    preferredCompositions: styleMeaningCompositionKeys,
    compositions: compositionPool,
    opportunities: buildBatchShoeOpportunityPlan(
      count,
      signal,
      materials,
      [],
      'structure-led',
      surfaces,
    ),
    forms: visualFormDnaLibrary,
    crafts: surfaceCraftLanguages,
    colors: buildBatchColorPlan(Math.max(count, 40), 'white', randomIndex),
    references: [],
    relationshipSources: sources,
    referencePrograms,
    sourceVariants,
    grammarCapabilities,
    includeEstablishedMethods,
    randomIndex,
  });
}
// Deliberately excludes source IDs, source prose, title and copied intent/rationale.
const executable = (c) => ({
  composition: c.composition.key,
  compositionInstruction: c.composition.instruction.replace(
    /按关系程序[^的]+的/u,
    '按关系程序的',
  ),
  form: c.visualForm.key,
  formInstruction: c.visualForm.instruction,
  craft: c.surfaceCraft.key,
  craftInstruction: c.surfaceCraft.instruction,
  color: c.color.colors,
  colorRelation: c.color.colorRelation,
  layers: c.hypothesis.layers
    .filter((layer) => layer.medium !== 'original')
    .map((layer) => ({
      role: layer.role,
      form: layer.formKey,
      craft: layer.craftKey,
      resources: layer.resourceIds,
      instruction: layer.instruction,
    })),
  coverage: c.opportunity.coverageMode,
  main: c.opportunity.mainSurfaceId,
  continuation: c.opportunity.continuationSurfaceIds,
  echoes: c.opportunity.echoSurfaceIds,
  lace: c.laceTreatment,
});

const chosen = (id) => {
  const value = programs.find((item) => item.id === id);
  assert.ok(value, `Reviewed program missing: ${id}`);
  return value;
};
const core = (candidates) => candidates.map(executable);

test('reference ablation changes executable plan, not just citations or copied intent', () => {
  let changed = 0;
  for (let seed = 1; seed <= 12; seed++) {
    const sourced = core(plan({ seed, count: 8 }));
    const empty = core(
      plan({ seed, count: 8, referencePrograms: [], sources: [] }),
    );
    if (JSON.stringify(sourced) !== JSON.stringify(empty)) changed++;
  }
  assert.ok(
    changed > 0,
    'Removing all reference relationships never changed an executable decision',
  );
});

test('same cage mechanism can compile opposite figure-ground relationships from real cases', () => {
  const compositionPool = designCompositionIdentities.filter(
    (c) => c.key === 'structural-cage-lead',
  );
  const bright = plan({
    referencePrograms: [chosen('cage-bright')],
    sources: [],
    compositionPool,
    count: 4,
  });
  const dark = plan({
    referencePrograms: [chosen('cage-dark')],
    sources: [],
    compositionPool,
    count: 4,
  });
  assert.notDeepEqual(core(bright), core(dark));
  for (const item of bright)
    assert.ok(
      item.hypothesis.layers.some(
        (layer) =>
          layer.id === 'program:frame' &&
          layer.instruction.includes('窗口保持暗'),
      ),
    );
  for (const item of dark)
    assert.ok(
      item.hypothesis.layers.some(
        (layer) =>
          layer.id === 'program:window' &&
          layer.instruction.includes('图底反转'),
      ),
    );
});

test('source renaming and duplicate aliases cannot masquerade as new capability', () => {
  const p = chosen('cage-bright');
  const renamed = {
    ...structuredClone(p),
    id: 'renamed-provenance-only',
    sourceIds: ['alias'],
    evidence: { ...p.evidence, observed: 'filename-only placebo' },
  };
  assert.deepEqual(
    core(
      plan({
        count: 10,
        referencePrograms: [p],
        sources: [],
        sourceVariants: [],
      }),
    ),
    core(
      plan({
        count: 10,
        referencePrograms: [renamed],
        sources: [],
        sourceVariants: [],
      }),
    ),
  );
  const b = chosen('cage-dark');
  assert.deepEqual(
    core(
      plan({
        count: 10,
        referencePrograms: [p, b],
        sources: [],
        sourceVariants: [],
      }),
    ),
    core(
      plan({
        count: 10,
        referencePrograms: [p, b, renamed],
        sources: [],
        sourceVariants: [],
      }),
    ),
  );
});

test('all ten initial real programs are reachable without a random empty craft intersection', () => {
  for (const id of [
    'preserved-anchor',
    'cage-bright',
    'cage-dark',
    'panel-volume-unify',
    'comic-volume-render',
    'pixel-context-story',
    'pixel-edge-discovery',
    'sparse-branch-network',
    'local-contrast-inversion',
    'grain-field-primary',
  ]) {
    const result = plan({
      referencePrograms: [chosen(id)],
      sources: [],
      count: 20,
    });
    assert.equal(result.length, 20, id);
    for (const item of result)
      assert.equal(item.hypothesis.referenceProgram?.id, id);
  }
});

test('full recolor and local work change executable coverage and original-color roles', () => {
  const full = plan({ intent: '全部改色，不保留原色', count: 20 });
  const local = plan({ intent: '只做局部，少量覆盖', count: 20 });
  assert.notDeepEqual(core(full), core(local));
  assert.ok(full.every((c) => c.opportunity.coverageMode === 'panoramic'));
  assert.ok(
    local.every((c) =>
      ['pinpoint', 'focused', 'sectional'].includes(c.opportunity.coverageMode),
    ),
  );
  for (const item of full) {
    assert.doesNotMatch(
      item.hypothesis.originalBaseRole,
      /原底色承担纸面|必须露原色/,
    );
    const included = new Set([
      item.opportunity.mainSurfaceId,
      ...item.opportunity.continuationSurfaceIds,
      ...item.opportunity.echoSurfaceIds,
    ]);
    for (const region of [
      'toe',
      'forefoot',
      'midfoot',
      'quarter',
      'heel',
      'sidewall',
    ])
      assert.ok(included.has(region), region);
  }
});

test('explicit comic volume compiles contour, shadow mass and highlight as actual dependent layers', () => {
  for (const item of plan({
    intent: '漫画立体光影，高光、阴影和轮廓',
    count: 20,
  })) {
    const layers = item.hypothesis.layers;
    for (const id of ['contour', 'value-mass', 'highlight']) {
      const layer = layers.find((layer) => layer.id === `program:${id}`);
      assert.ok(layer, `Missing executable comic ${id}`);
      assert.ok(layer.formKey && layer.craftKey, `Unimplemented comic ${id}`);
    }
    assert.ok(
      layers
        .find((layer) => layer.id === 'program:highlight')
        .dependsOn.includes('program:value-mass'),
    );
  }
});

test('pixel-primary and pixel-discovery references keep their different hierarchy', () => {
  const hero = plan({
    referencePrograms: [chosen('pixel-context-story')],
    sources: [],
    count: 12,
  });
  const detail = plan({
    referencePrograms: [chosen('pixel-edge-discovery')],
    sources: [],
    count: 12,
  });
  assert.ok(hero.every((c) => c.visualForm.key === 'pixel-figure-grammar'));
  assert.ok(
    hero.every((c) =>
      c.hypothesis.layers.some(
        (l) => l.id === 'program:pixel-hero' && l.role === 'primary',
      ),
    ),
  );
  assert.ok(
    detail.every((c) =>
      c.hypothesis.layers.some(
        (l) => l.id === 'program:pixel-events' && l.role === 'discovery',
      ),
    ),
  );
  assert.ok(
    detail.every((c) =>
      c.hypothesis.layers.some(
        (l) => l.id === 'program:movement' && l.role === 'primary',
      ),
    ),
  );
  for (const c of plan({
    intent: '像素，离散方形阶梯色块，不要笔刷',
    count: 20,
  }))
    assert.equal(c.visualForm.key, 'pixel-figure-grammar');
});

test('organic network is reachable and retains branching grammar rather than broad brush fill', () => {
  for (const c of plan({ intent: '有机网络', count: 20 })) {
    assert.equal(c.visualForm.key, 'organic-network-field');
    assert.ok(
      c.hypothesis.layers.some(
        (l) =>
          l.id === 'program:branch' &&
          l.role === 'primary' &&
          l.craftKey === 'line-illustration',
      ),
    );
  }
});

test('upper and sidewall layers bind distinct authorized material resources', () => {
  for (const c of plan({
    referencePrograms: [chosen('panel-volume-unify')],
    sources: [],
    count: 12,
  })) {
    const upper = c.hypothesis.layers.find(
      (l) => l.id === 'program:upper-mass',
    );
    const lower = c.hypothesis.layers.find(
      (l) => l.id === 'program:lower-mass',
    );
    assert.ok(upper && lower);
    assert.ok(lower.resourceIds.includes('region:sidewall'));
    assert.ok(!upper.resourceIds.includes('region:sidewall'));
    assert.ok(
      !lower.resourceIds.some((id) =>
        /region:(toe|forefoot|midfoot|quarter|heel)$/.test(id),
      ),
    );
  }
});

test('reference grammar never turns unsupported attached fabric into executed paint or physical attachment', () => {
  const source = chosen('pixel-context-story');
  assert.ok(
    source.grammar.some(
      (l) => l.medium === 'physical' && l.supported === false,
    ),
  );
  for (const c of plan({
    referencePrograms: [source],
    sources: [],
    count: 12,
  })) {
    assert.ok(
      !c.hypothesis.layers.some((l) => l.id === 'program:physical-patch'),
    );
    assert.ok(c.hypothesis.assumptions.some((s) => /实体|贴布|固定/.test(s)));
  }
});

test('actual batch and both API transports preserve compiled layers and explicit regional colors', async () => {
  const state = await workflow({
    count: 1,
    intent: '鞋头红色，中腰蓝色，后跟白色',
  });
  assert.equal(state.calls.length, 1, state.messages.join(';'));
  const [call] = state.calls;
  assert.equal(call.prompt, call.outboundPrompt);
  const d = state.drafts[0];
  assert.equal(call.fields.styleDirective, d.styleDirective);
  assert.ok(d.styleDirective.length <= 6000);
  for (const [region, color] of [
    ['toe', '红'],
    ['midfoot', '蓝'],
    ['heel', '白'],
  ]) {
    const assignment = d.designHypothesis.intentContract.scopedDirectives.find(
      (x) => x.scope.regions.includes(region),
    );
    assert.ok(
      assignment?.colors.requestedTokens.some((token) => token.includes(color)),
    );
  }
  for (const text of ['鞋头', '红色', '中腰', '蓝色', '后跟', '白色'])
    assert.ok(call.prompt.includes(text));
});


test('actual request carries full comic grammar while keeping a locked blue palette', async () => {
  const state = await workflow({
    count: 1,
    intent: '只用蓝色，漫画体积，轮廓、阴影与高光',
  });
  assert.equal(state.calls.length, 1, state.messages.join(';'));
  const [call] = state.calls;
  assert.equal(call.prompt, call.outboundPrompt);
  const d = state.drafts[0];
  assert.ok(d.styleDirective.length <= 6000);
  for (const id of ['contour', 'value-mass', 'highlight']) {
    const layer = d.designHypothesis.layers.find(
      (l) => l.id === `program:${id}`,
    );
    assert.ok(layer);
    assertExecutedLayer(call.prompt, layer, id);
    assert.doesNotMatch(layer.instruction, /黑块|白微高光|白色高光/);
  }
  assert.ok(call.prompt.includes('蓝色'));
});

test('unsupported independent medial color stops before transport rather than blackening the outer design', async () => {
  const state = await workflow({
    count: 1,
    intent: '外侧做彩色像素，内侧全黑',
  });
  assert.equal(state.calls.length, 0);
  assert.ok(state.messages.some((m) => /内侧.*(?:独立|单独|母版)/.test(m)));
});

test('real open-pool option retains all 27 established methods instead of reference whitelisting', () => {
  const seen = new Set(),
    sourceModes = new Set();
  for (let seed = 1; seed <= 60; seed++)
    for (const c of plan({
      seed,
      count: 32,
      includeEstablishedMethods: true,
    })) {
      seen.add(c.composition.key);
      sourceModes.add(
        c.hypothesis.referenceProgram
          ? 'reference-program'
          : 'established-exploration',
      );
    }
  // A sparse material fallback belongs to actually restricted materials, not
  // every default broad leather canvas. Keep every established method reachable
  // under its real eligibility rather than requiring an unsafe universal pool.
  for(const c of plan({seed:71,count:32,materials:['composite'],surfaces:['forefoot','midfoot','quarter'],includeEstablishedMethods:true})) seen.add(c.composition.key);
  for (const method of designCompositionIdentities)
    assert.ok(
      seen.has(method.key),
      `Unreachable established method: ${method.key}`,
    );
  assert.equal(sourceModes.size, 2);
});

test('coverage, richness and fixed palettes remain independently explorable', () => {
  for (const [intent, mode] of [
    ['大面积，克制', 'linked'],
    ['局部，丰富', 'focused'],
  ]) {
    const result = plan({ intent, count: 60, includeEstablishedMethods: true });
    assert.ok(result.every((c) => c.opportunity.coverageMode === mode));
    assert.ok(new Set(result.map((c) => c.composition.key)).size >= 3);
  }
  for (let seed = 1; seed <= 12; seed++) {
    const result = plan({
      seed,
      intent: '保持同一配色比较不同设计方法',
      count: 24,
      includeEstablishedMethods: true,
    });
    assert.equal(new Set(result.map((c) => c.color.colors)).size, 1);
    assert.ok(new Set(result.map((c) => c.composition.key)).size >= 3);
  }
});

test('actual batch still executes compatible exploration when no reference program is supplied', async () => {
  const state = await workflow({
    count: 1,
    referencePrograms: [],
    relationshipSources: [],
    intent: '原有材料上设计，保留鞋型和原Logo',
  });
  assert.equal(state.calls.length, 1, state.messages.join(';'));
  assert.equal(state.drafts[0].designHypothesis.referenceProgram, undefined);
  assert.ok(state.drafts[0].designHypothesis.layers.length > 0);
  assert.equal(state.calls[0].prompt, state.calls[0].outboundPrompt);
});

test('all 38 supported reference programs survive actual Draft construction and both request transports', async () => {
  const excluded = new Set([
    'handmade-carrier-story',
    'soft-hard-transparency',
    'paired-role-exchange',
  ]);
  const supported = programs.filter(
    (p) => p.selectable !== false && !excluded.has(p.id),
  );
  assert.equal(supported.length, 38);
  for (const p of supported) {
    const state = await workflow({
      count: 1,
      referencePrograms: [p],
      requestedLaceTreatment: 'automatic',
      programOnly: true,
    });
    assert.equal(state.calls.length, 1, p.id + ': ' + state.messages.join(';'));
    const draft = state.drafts[0],
      call = state.calls[0];
    assert.equal(draft.designHypothesis.referenceProgram?.id, p.id);
    assert.ok(draft.styleDirective.length <= 5900, p.id);
    assert.equal(call.prompt, call.outboundPrompt, p.id);
    for (const layer of draft.designHypothesis.layers.filter(
      (l) => l.medium !== 'original',
    ))
      assertExecutedLayer(call.prompt, layer, p.id + ': ' + layer.id);
    assert.equal(
      draft.designHypothesis.layers.filter((l) => l.role === 'primary').length,
      1,
      p.id,
    );
    assert.ok(
      draft.designHypothesis.layers.every((l) => l.medium !== 'physical'),
      p.id,
    );
  }
});

test('same-mechanism source variants change actual surface and closure roles before request construction', async () => {
  const states = [];
  for (const id of ['N001', 'N020', 'N013', 'N034']) {
    const variant = programData.sourceMapping.find((v) => v.sourceId === id);
    assert.ok(variant);
    const state = await workflow({
      count: 1,
      referencePrograms: [chosen('same-color-cross-media-link')],
      sourceVariants: [variant],
      programOnly: true,
      requestedLaceTreatment: 'automatic',
      intent: '保持同一配色比较不同设计方法',
    });
    assert.equal(state.calls.length, 1, id + ': ' + state.messages.join(';'));
    assert.equal(
      state.drafts[0].designHypothesis.referenceVariant.sourceId,
      id,
    );
    assert.equal(state.calls[0].prompt, state.calls[0].outboundPrompt);
    states.push(state);
  }
  const primary = states.map((s) =>
    s.drafts[0].designHypothesis.layers.find((l) => l.role === 'primary'),
  );
  assert.deepEqual(
    primary.map((l) => l.medium),
    ['surface', 'surface', 'physical-lace', 'physical-lace'],
  );
  // Inspect the bound executable grammar, not appended source descriptions.
  const grammar = states.map(
    (s) => s.drafts[0].designHypothesis.referenceProgram.grammar,
  );
  assert.notEqual(
    grammar[0].find((l) => l.role === 'primary').key,
    grammar[1].find((l) => l.role === 'primary').key,
  );
  assert.notEqual(
    grammar[2].find((l) => l.role === 'primary').instruction,
    grammar[3].find((l) => l.role === 'primary').instruction,
  );
  for (const state of states.slice(2))
    assert.notEqual(
      state.drafts[0].laceTreatment,
      'recolor',
      'New physical volume/route cannot be implemented by the same-spec same-route recolor contract without target evidence',
    );
});

test('multiple explicit grammars preserve their requested hierarchy or stop before a paid request', async () => {
  for (const intent of [
    '像素主图，有机网络作为背景',
    '漫画立体光影，高光和阴影，像素作为近看细节',
  ]) {
    const state = await workflow({ count: 1, intent });
    if (!state.calls.length) {
      assert.ok(
        state.messages.some((m) => /语法|组合|同时|关系|层/.test(m)),
        state.messages.join(';'),
      );
      continue;
    }
    const layers = state.drafts[0].designHypothesis.layers;
    if (intent.startsWith('像素主图')) {
      assert.ok(
        layers.some(
          (l) => l.formKey === 'pixel-figure-grammar' && l.role === 'primary',
        ),
      );
      assert.ok(
        layers.some(
          (l) => l.formKey === 'organic-network-field' && l.role !== 'primary',
        ),
      );
    } else {
      for (const id of ['contour', 'value-mass', 'highlight'])
        assert.ok(
          layers.some((l) => l.id.endsWith(id)),
          `Comic ${id} was silently lost`,
        );
      assert.ok(
        layers.some(
          (l) => l.formKey === 'pixel-figure-grammar' && l.role === 'discovery',
        ),
      );
      assert.ok(
        layers.every(
          (l) => l.role !== 'primary' || l.formKey !== 'pixel-figure-grammar',
        ),
      );
    }
  }
});

test('parsed regional color actions cannot override protected surfaces or an original-only lace menu', async () => {
  for (const intent of [
    '鞋舌用红色，鞋面用蓝色',
    '鞋底用黑色，其余保持原样',
    '鞋带用蓝色，鞋面用红色',
  ]) {
    const state = await workflow({
      count: 1,
      intent,
      requestedLaceTreatment: 'original',
    });
    assert.equal(
      state.calls.length,
      0,
      intent + ': conflicting regional instruction reached the actual request',
    );
    assert.ok(
      state.messages.some((m) =>
        /授权|保护|支持|鞋带|鞋舌|鞋底|区域|位置/.test(m),
      ),
    );
  }
});

test('unsupported inner and independent right-foot actions stop even without explicit color or asymmetry keywords', async () => {
  for (const intent of [
    '外侧保留原样，内侧画像素主图',
    '左鞋用蓝色，右鞋用红色',
    '右鞋画漫画，左鞋保持原样',
  ]) {
    const state = await workflow({ count: 1, intent });
    assert.equal(
      state.calls.length,
      0,
      intent + ': independent view requirement reached the left-outer request',
    );
    assert.ok(
      state.messages.some((m) =>
        /母版|内侧|右脚|右鞋|分侧|两只|左右|独立/.test(m),
      ),
    );
  }
});

test('a feasible hand-painted-only request is not randomly rejected by an empty reference form-craft intersection', async () => {
  for (let rngSeed = 1; rngSeed <= 8; rngSeed++) {
    const state = await workflow({
      count: 1,
      rngSeed,
      intent: '只用手绘，不要喷绘',
    });
    assert.equal(
      state.calls.length,
      1,
      `seed ${rngSeed}: ${state.messages.join(';')}`,
    );
    for (const layer of state.drafts[0].designHypothesis.layers.filter(
      (l) => l.craftKey,
    ))
      assert.ok(
        [
          'line-illustration',
          'opaque-brush-field',
          'drybrush-patina',
          'sparse-surface-trace',
        ].includes(layer.craftKey),
        layer.craftKey,
      );
  }
});
