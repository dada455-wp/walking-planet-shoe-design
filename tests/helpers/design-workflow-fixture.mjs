// No test registration and no network. Run with node --experimental-strip-types.
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { compileFunction } from 'node:vm';
import ts from 'typescript';
import {fixturePartMask,fixtureOriginalPng} from './part-mask-fixture.mjs';
const root = fileURLToPath(new URL('../..', import.meta.url));
// Target geometry and image bytes are synthetic; source programs are actual reviewed records.
// These tests validate compiled capabilities and transport, never generated-image quality.
export const programData = JSON.parse(
  readFileSync(root + '/lib/reference-programs-v421.json'),
);
export const programs = programData.programs;
export const grammarCapabilities = programData.grammarCapabilities;
export const refs = JSON.parse(
  readFileSync(root + '/lib/reference-relationships-v420.json'),
).relationships;
export const modules = {};
for (const name of [
  'original-lace-method',
  'visual-reference-policy',
  'design-request-revision',
  'region-design-intent',
  'region-material-treatment',
  'sneaker-rulebook',
  'cooperative-work',
  'sneaker-lacing-rules',
  'protected-restore',
  'panel-color-accent',
  'structural-panel-color',
  'whole-shoe-design',
  'research-dna',
  'shoe-photo-analysis',
  'generation-failure',
  'automatic-design-mix',
  'design-reference-program',
  'reference-image-plan',
  'reference-transfer-plan',
  'design-body-plan',
  'structure-space-plan',
  'design-spatial-composition',
  'lace-body-route',
  'design-intent-contract',
  'design-hypothesis',
  'design-execution-plan',
  'design-expression-supply',
  'design-outcome-batch',
  'pixel-subject-plan',
  'surface-graphic-composition',
  'original-component-plan',
  'image-edit-fidelity',
  'comic-line-expression',
  'new-master-surface-policy',
  'material-design-contract',
  'protected-surface-policy',
  'manual-shoe-parts',
  'part-edit-mask',
  'mask-png',
  'drawn-selection',
  'surface-material-capability',
  'concrete-surface-execution',
  'position-design',
  'semantic-shoe-components',
  'selected-region-review',
  'revised-master-authority',
  'design-rule-policy',
  'design-asset-semantics',
  'color-dna',
  'original-color-context',
  'design-randomization',
  'shoe-design-opportunity',
  'visual-form-dna',
  'surface-craft-language',
  'design-style-themes',
  'design-genome',
  'design-visual-strategy',
  'design-image-review',
  'lace-design',
  'lace-design-need',
  'lace-entity-plan',
  'lace-method-guide',
  'lace-photo-reference',
  'original-lace-data',
  'original-lace-method',
  'd-lace-evidence',
  'lace-hole-intent',
  'shoe-logo-plan',
  'executed-method-dna',
  'design-naming',
  'design-name-history',
  'design-name-evidence',
  'design-views',
  'design-direction',
  'construction-craft',
  'original-detail-review',
])
  Object.assign(modules, await import(pathToFileURL(root + '/lib/' + name + '.ts').href));
// Execute the real crop adapter and page wrapper too. Canvas drawing and the
// final model result remain synthetic; image/role insertion must not be mocked.
const evidenceExports = {};
const evidenceCode = ts.transpileModule(readFileSync(root+'/lib/original-detail-evidence.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
compileFunction(evidenceCode,['exports','require','document','createImageBitmap'])(evidenceExports,()=>modules,
  {createElement:()=>({width:0,height:0,getContext:()=>({fillRect(){},fillText(){},drawImage(){}}),toBlob:done=>done(new Blob([fixtureOriginalPng('detail-board')],{type:'image/png'}))})},
  async()=>({width:40,height:30,close(){}}));
export const prepareFixtureOriginalDetailEvidence=evidenceExports.prepareOriginalDetailEvidence;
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
  'masterReferenceFile',
  'draftStyleDirective',
  'conciseTaskCard',
  'visualReferenceKey',
  'currentLiveRules',
  'compactLiveRuleText',
  'runtimeDesignDna',
  'generateBatch',
  'callDesignApiWithGeometry',
];
const compiled = ts.transpileModule(functionNames.map(extract).join('\n'), {
  compilerOptions: {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
  },
}).outputText;

// Read the real page catalogs rather than maintain a second copy of product defaults.
function extractVariable(name) {
  let found;
  const visit = (node) => {
    if (
      ts.isVariableDeclaration(node) &&
      ts.isIdentifier(node.name) &&
      node.name.text === name
    )
      found = `const ${node.getText(ast)};`;
    ts.forEachChild(node, visit);
  };
  visit(ast);
  if (!found) throw new Error('Missing actual variable ' + name);
  return found;
}
const catalogNames = [
  'materialSystems',
  'artisticNamesByStyle',
  'meshContinuationModes',
  'initialDesignSurfaceIds',
];
const catalogCode = ts.transpileModule(
  catalogNames.map(extractVariable).join('\n'),
  {
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.ESNext,
    },
  },
).outputText;
export const catalogs = compileFunction(
  catalogCode + `\nreturn {${catalogNames.join(',')}};`,
  ['suedeRule'],
)(modules.suedeRule);

// CommonJS injection keeps fetch/auth/env local to this route instance. It never
// replaces global fetch, so parallel behavior tests cannot leak into each other.
const compiledRoute = ts.transpileModule(
  readFileSync(root + '/app/api/design/route.ts', 'utf8'),
  {
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.CommonJS,
    },
  },
).outputText;
const routeImports = new Set([
  '@/lib/original-lace-method',
  '@/lib/visual-reference-policy',
  '@/lib/design-request-revision',
  '@/lib/position-design',
  '@/lib/concrete-surface-execution',
  '@/lib/sneaker-rulebook',
  '@/lib/sneaker-lacing-rules',
  '@/lib/protected-restore',
  '@/lib/shoe-logo-plan',
  '@/lib/shoe-photo-analysis',
  '@/lib/original-component-plan',
  '@/lib/image-edit-fidelity',
  '@/lib/new-master-surface-policy',
  '@/lib/generation-failure',
  '@/lib/original-detail-review',
  '@/lib/design-views',
  '@/lib/lace-design',
  '@/lib/lace-design-need',
  '@/lib/lace-entity-plan',
  '@/lib/lace-method-guide',
  '@/lib/lace-photo-reference',
  '@/lib/original-lace-method',
  '@/lib/original-lace-data',
  '@/lib/d-lace-evidence',
  '@/lib/lace-hole-intent',
  '@/lib/design-rule-policy',
  '@/lib/protected-surface-policy',
  '@/lib/manual-shoe-parts',
  '@/lib/part-edit-mask',
  '@/lib/mask-png',
  '@/lib/surface-material-capability',
  '@/lib/revised-master-authority',
  '@/lib/material-design-contract',
]);
export function createRouteFixture({ relayResults = [], authResponse } = {}) {
  const outbound = [],
    logs = [];
  const exports = {};
  const require = (name) => {
    if (name === '@/lib/internal-auth')
      return {
        requireInternalUser: async () =>
          authResponse ? { response: authResponse.clone() } : {},
      };
    if (routeImports.has(name)) return modules;
    throw new Error('Unexpected route dependency: ' + name);
  };
  const fetch = async (url, options) => {
    if (
      url !== 'https://fixture.invalid/v1/images/edits' ||
      options?.method !== 'POST' ||
      !(options.body instanceof FormData)
    )
      throw new Error('Unexpected non-fixture network request');
    const index = outbound.length;
    outbound.push({
      url,
      method: options.method,
      body: options.body,
      prompt: options.body.get('prompt'),
    });
    const result = relayResults[index];
    if (result instanceof Error) throw result;
    if (result instanceof Response) return result.clone();
    return Response.json(result ?? { data: [{ b64_json: 'fixture' }] });
  };
  compileFunction(compiledRoute, [
    'exports',
    'require',
    'fetch',
    'process',
    'console',
  ])(
    exports,
    require,
    fetch,
    { env: {} },
    { log: (...args) => logs.push(args), error: (...args) => logs.push(args) },
  );
  return { ...exports, outbound, logs };
}

export function makeOriginals(
  viewIds = modules.originalViews.map((view) => view.id),
) {
  return viewIds.map((viewId) => ({
    viewId,
    file: new File([fixtureOriginalPng(viewId)], viewId + '.png', {
      type: 'image/png',
    }),
  }));
}

export async function makeShoeAnalysis(originals=makeOriginals(),materials=['leather','foam'],options={}) {
 const photos=await Promise.all(originals.map(async p=>({viewId:p.viewId,sha256:await modules.analysisSha256(await p.file.arrayBuffer())})));
 const upper=materials.find(id=>['leather','synthetic','woven','film','rubber'].includes(id)) || (materials.includes('composite')?'film':materials.find(id=>['mesh','knit','suede'].includes(id)) || 'unknown');
 const panels=['toe','forefoot','midfoot','quarter','heel','sidewall'].map((region,i)=>({id:'p'+i,region,views:photos.map(p=>p.viewId),location:region+'真实载体',material:region==='sidewall'?(materials.find(id=>['foam','rubber'].includes(id)) || 'unknown'):region==='midfoot'?(options.mainMaterial || upper):upper,confidence:'clear',shape:options.layered?'segmented':'broad',boundary:'原缝与原件边缘',occludedBy:region==='midfoot'?['原品牌字标']:[]}));
 return modules.parseShoePhotoAnalysis({version:1,inputKey:await modules.shoeAnalysisInputKey(photos,materials),createdAt:'2026-10-19T00:00:00Z',model:'synthetic-vision',photos,materials,
 facts:{summary:'合成测试鞋观察，不能证明真实照片识别准确',structure:options.layered?'layered':'simple-panels',baseTone:options.baseTone || 'white',closure:options.closure || 'unknown',views:photos.map(p=>({viewId:p.viewId,usable:true,marksReviewed:true,note:''})),panels,
 marks:[{id:'m1',label:'原品牌字标',views:photos.map(p=>p.viewId),location:'中腰原标',appearance:'原有完整字形',metal:'no',protectedSmall:false},{id:'m2',label:'鞋舌小标',views:['left_outer'],location:'鞋舌上部',appearance:'原色小字标',metal:'no',protectedSmall:true}],details:[{views:photos.map(p=>p.viewId),location:'鞋眼圈与接地底',appearance:'原色原形'}],uncertainties:[]}
 });
}

function requestBody(fields, files, transport) {
  const body = new FormData();
  Object.entries({
    ...fields,
    transport,
    imageCount: String(files.length),
    relayBaseUrl: 'https://fixture.invalid/v1',
    relayApiKey: 'fixture',
    relayModel: 'fixture-model',
  }).forEach(([key, value]) => body.append(key, String(value)));
  files.forEach((file) => body.append('images', file));
  return body;
}

/**
 * Execute the actual page generateBatch -> draftSeed -> route.POST twice per
 * image attempt (prepare-direct and fake relay). No image model is called.
 * generatedImages supplies identities in request order; initialImageSignatures
 * and imageSignature let tests exercise the actual single duplicate-retry path.
 * relayResults accepts fake API JSON, Response, or Error entries in call order.
 */
export async function workflow({
  intent = '',
  count = 3,
  numberedRevision = 137,
  rngSeed = 52,
  seed = rngSeed,
  materials = ['leather', 'foam'],
  surfaces = ['toe', 'forefoot', 'midfoot', 'quarter', 'heel', 'sidewall'],
  designPriority = 'relationship-led',
  closureSystem = 'unknown',
  laceZones = {totalPairs:6,frontPairs:3,evidence:'user-confirmed'},
  structureProfile = {familyIds:[],evidence:'unknown'},
  spatialGoal = 'open',
  structureMatrix,
  requestedLaceTreatment = 'original',
  lace = requestedLaceTreatment,
  logoTreatment = 'original',
  logo = logoTreatment,
  innerTreatment = 'end_wrap_only',
  inner = innerTreatment,
  referencePrograms = programs,
  sourceVariants = programData.sourceMapping,
  relationshipSources = refs,
  sources = relationshipSources,
  programOnly = false,
  includeEstablishedMethods = numberedRevision>=139?undefined:!programOnly,
  signal,
  baseTone = 'white',
  baseEvidence = 'synthetic white test target',
  originalAccents = [],
  originals = makeOriginals(),
  library = [],
  initialDrafts = [],
  originalLogoPlan,
  originalPartMap,
  initialBatch = 0,
  generatedImages = [],
  thumbnailSignatures = {},
  initialImageSignatures = [],
  imageSignature = async (image) => image,
  relayResults = [],
  referenceBoardRead,
  generationKind = 'independent',
  uiDefaults = false,
  uiLaceTreatment = 'automatic',
  automaticDesignMix = true,
  serviceReady = true,
  classifyGenerationFailure = () => 'unknown',
  onPreparationStage,
  regionReviewResult,
} = {}) {
  const state = {
    drafts: [...initialDrafts],
    draftsRef: { current: [...initialDrafts] },
    nameHistoryAccountRef: { current: 'fixture-account' },
    designNameHistoryRef: { current: undefined }, nameReservationsRef: { current: new Set() }, recordDesignNames: () => {},
    calls: [],
    messages: [],
    progress: [],
    usage: [],
    workflowStates: [],
    networkRequests: [],
    referenceReads: [],
  };
  let rng = seed;
  const randomIndex = (n) => {
    rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0;
    return Math.floor((rng / 4294967296) * n);
  };
  const update = (id, fn) => {
    state.drafts = state.drafts.map((d) => (d.id === id ? fn(d) : d));
  };
  const signatures = new Set(initialImageSignatures);
  const context = {
    originalLogoPlan,
    originalPartMap,
    ...modules,
    // Exercise both the latest page protocol and frozen historical assembly.
    // Imported module constants must not force old fixtures onto the new path.
    DESIGN_REQUEST_REVISION: numberedRevision,
    generationEpoch:{current:0},
    reviewSelectedRegionImage:async (_original,_image,map)=>regionReviewResult||modules.uncertainRegionReview(map,'合成工作流不作真实像素验收'),
    withManualPartEvidence: (plan,map,original,_guide,_mask,execution) => modules.withManualPartEvidence(plan,map,original,async () => new File(['synthetic same-original part guide'], 'target-manual-parts.png',{type:'image/png'}),fixturePartMask,execution,async () => new File(['synthetic same-original numbered crop board'], 'target-numbered-part-crops.png',{type:'image/png'})),
    // Synthetic image bytes only. Browser rasterization is checked separately.
    prepareLaceMethodGuide: async draft => {
      if (!(Number(draft.clientBuild?.replace('V4.', '')) >= 113) || draft.laceTreatment !== 'new-eyelets') return undefined;
      if (Number(draft.clientBuild?.replace('V4.', '')) >= 114) {
        const read=async url => new Response(readFileSync(root + '/public' + url));
        const photo = draft.laceAttachment?.originalMethod?await modules.readOriginalLaceSource(draft.laceAttachment,read):await modules.readApprovedLacePhoto(read);
        return { file: new File([photo], 'fixture-approved-lace-photo.png', {type:'image/png'}), key: modules.approvedLacePhotoKey(draft.laceAttachment), version: modules.laceMethodPhotoVersion(draft.laceAttachment) };
      }
      const svg = modules.laceMethodGuideSvg(draft.laceAttachment);
      return { file: new File([svg], 'fixture-lace-guide.png', {type:'image/png'}), key: modules.laceMethodGuideKey(draft.laceAttachment) };
    },
    ...catalogs,
    researchDnaPrograms: programOnly ? [] : modules.researchDnaPrograms,
    // This switch is only an explicit counterfactual: the production planner
    // still performs all selection, compilation, capability and scope checks.
    buildCoherentDesignCandidates: (input) =>
      modules.buildCoherentDesignCandidates({
        ...input,
        ...(includeEstablishedMethods===undefined?{}:{includeEstablishedMethods}),
        structureMatrix,
      }),
    buildBatchColorPlanAsync: async(...args)=>{const out=await modules.buildBatchColorPlanAsync(...args);onPreparationStage?.('color',context);return out;},
    buildCoherentDesignCandidatesAsync: async input=>{const out=await modules.buildCoherentDesignCandidatesAsync({...input,...(includeEstablishedMethods===undefined?{}:{includeEstablishedMethods}),structureMatrix});onPreparationStage?.('plan',context);return out;},
    randomIndex,
    creativeNonce: () => String(randomIndex(1e8)),
    targetShoeStructureEvidence: () =>
      'synthetic geometry fixture, not photo evidence',
    uploads: originals,
    selectedMaterials: materials,
    selectedDesignSurfaces: surfaces,
    automaticDesignMix,
    logoTreatment: logo,
    laceTreatment: uiDefaults ? uiLaceTreatment : lace, designPriority, closureSystem, structureProfile, spatialGoal,
    innerTreatment: inner,
    serviceReady,
    batch: initialBatch,
    drafts: [...initialDrafts],
    draftsRef: { current: [...initialDrafts] },
    nameHistoryAccountRef: { current: 'fixture-account' },
    designNameHistoryRef: { current: undefined }, nameReservationsRef: { current: new Set() }, recordDesignNames: () => {},
    setBatch: (value) => {
      state.batch = value;
    },
    laceZones,
    loadLibrary: async () => library,
    setMessage: (text) => state.messages.push(text),
    setCenterTab: (tab) => {state.centerTab=tab;},
    setWorkflowState: (value) => state.workflowStates.push(value),
    analyzeTargetShoeStructure: async () => signal,
    analyzeShoeBaseColor: async () => ({
      originalAccents,
      tone: baseTone,
      evidence: baseEvidence,
    }),
    referenceRelationshipsV420: { relationships: sources },
    referenceProgramsData: {
      programs: referencePrograms,
      grammarCapabilities,
      sourceMapping: sourceVariants,
    },
    materialCatalog: catalogs.materialSystems,
    replaceDrafts: (fn) => {
      state.drafts = fn(state.drafts);
    },
    setActiveId: (id) => {
      state.activeId = id;
    },
    waitWhilePaused: async () => true,
    deletedDraftIds: { current: new Set() },
    pausedDraftIdsRef: { current: new Set() },
    updateDraft: update,
    updateDraftDurably: async (id, fn) => update(id, fn),
    imageSignatures: { current: signatures },
    exactImageSignature: imageSignature,
    thumbnailChangeSignature: async (_original, image) => thumbnailSignatures[image], // caller supplies synthetic pixels' signatures
    reportDesignProgress: (fields, message) =>
      state.progress.push({ fields, message }),
    runStateRef: { current: 'running' },
    recordDiversityUsage: async (records) => {
      state.usage.push(records);
    },
    generationStarted: { current: true },
    classifyGenerationFailure,
    noteRelayPressure: (status) => {
      state.relayPressure = [...(state.relayPressure || []), status];
    },
    libraryReferenceToFile: async (key, name) => {
      state.referenceReads.push({ key, name });
      return new File(['synthetic design reference ' + key], name, {
        type: 'image/jpeg',
      });
    },
    preparedReferenceFile: async (plan,name) => {
      state.referenceReads.push({plan:structuredClone(plan),name});
      return modules.preparedReferenceFile(plan,name,referenceBoardRead || (async url=>
        new Response(readFileSync(root+'/public'+url),{headers:{'content-type':'image/jpeg'}})));
    },
    // If the extracted page starts fetching directly, fail rather than silently
    // spending credits or reaching any network from this fixture.
    fetch: async () => {
      throw new Error('Unexpected page network request');
    },
    prepareOriginalDetailEvidence:prepareFixtureOriginalDetailEvidence,
    assertGeneratedGeometry:async()=>{}, // Model pixels are outside this offline fixture.
    reportDesignProgress:()=>{},
    GeometryMismatchError:class extends Error{},
    callDesignApi: async (fields, files) => {
      const call = { fields: { ...fields }, files: [...files] };
      const index = state.calls.length;
      state.calls.push(call);
      const route = createRouteFixture({ relayResults: [relayResults[index]] });
      call.routeLogs = route.logs;
      call.networkRequests = route.outbound;
      const response = await route.POST(
        new Request('https://site.invalid/api/design', {
          method: 'POST',
          body: requestBody(fields, files, 'prepare-direct'),
        }),
      );
      call.prepareStatus = response.status;
      call.prepared = await response.json();
      call.prompt = call.prepared.prompt;
      if (response.status !== 200)
        throw new Error(JSON.stringify(call.prepared));
      const outboundIndex = route.outbound.length;
      const relayed = await route.POST(
        new Request('https://site.invalid/api/design', {
          method: 'POST',
          body: requestBody(fields, files, 'relay'),
        }),
      );
      call.relayStatus = relayed.status;
      const raw = await relayed.text();
      call.relayRecords = raw
        .trim()
        .split('\n')
        .filter(Boolean)
        .map((line) => JSON.parse(line));
      call.outboundPrompt = route.outbound[outboundIndex]?.prompt;
      call.outbound = route.outbound[outboundIndex]?.body;
      const failure = call.relayRecords.find(
        (record) => record.type === 'error' || record.error,
      );
      if (relayed.status !== 200 || failure)
        throw new Error(failure?.error || raw);
      if (!call.relayRecords.some((record) => record.type === 'result'))
        throw new Error('Fixture relay did not return an image result');
      const image = generatedImages[index] ?? 'fixture-result-' + (index + 1);
      if (image instanceof Error) throw image;
      call.image = image;
      return image;
    },
  };
  const actual = compileFunction(
    (numberedRevision===135?compiled.replace(/compileConcreteSurfaceExecution\(hypothesis, sourceManualPartMap, Boolean\(sourceManualPartMap\?\.flow \|\| sourcePositionSelection\), sourcePositionSelection, DESIGN_REQUEST_REVISION(?:, [a-zA-Z_$][\w$]*)?\)/,'compileConcreteSurfaceExecution(hypothesis, sourceManualPartMap)').replaceAll("clientBuild: 'V4.137'","clientBuild: 'V4.135'"):compiled) +
      '\nreturn {generateBatch,draftSeed,draftStyleDirective,runtimeDesignDna,masterReferenceFile};',
    Object.keys(context),
  )(...Object.values(context));
  state.actual = actual;
  await actual.generateBatch(
    count,
    originals,
    materials,
    surfaces,
    intent,
    generationKind,
    ...(uiDefaults?[]:[logo,lace,inner]),
  );
  state.imageSignatures = [...signatures];
  state.networkRequests = state.calls.flatMap((call) => call.networkRequests);
  state.routeLogs = state.calls.flatMap((call) => call.routeLogs);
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
export function plan({
  planner=buildCoherentDesignCandidates,
  seed = 1,
  intent = '',
  sources = refs,
  referencePrograms = programs,
  sourceVariants = programData.sourceMapping,
  includeEstablishedMethods = false,
  designPriority = 'relationship-led',
  closureSystem = 'unknown',
  structureProfile = {familyIds:[],evidence:'unknown'},
  spatialGoal = 'open',
  structureMatrix,
  requestedLaceTreatment = 'original',
  count = 4,
  compositionPool = designCompositionIdentities,
  references = [],
  materials = ['leather', 'foam'],
  surfaces = ['toe', 'forefoot', 'midfoot', 'quarter', 'heel', 'sidewall'],
  signal,
  baseTone = 'white',
  baseEvidence = 'Synthetic target geometry fixture, not verified photo anatomy',
} = {}) {
  let state = seed;
  const randomIndex = (n) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return Math.floor((state / 4294967296) * n);
  };
  const brief = buildShoeDesignBrief({
    signal,
    baseTone,
    baseEvidence,
    selectedMaterials: materials,
    authorizedSurfaces: surfaces,
    intent,
    requestedLaceTreatment, designPriority, closureSystem, structureProfile, spatialGoal,
  });
  return planner({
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
    colors: buildBatchColorPlan(Math.max(count, 40), baseTone, randomIndex),
    references,
    relationshipSources: sources,
    referencePrograms,
    sourceVariants,
    grammarCapabilities,
    structureMatrix,
    includeEstablishedMethods,
    randomIndex,
  });
}
