import { paletteRepeatPenalty, type PaletteComparisonInput } from './color-dna.ts';
import type { PhotoGroupSignal } from './design-dna';
import type { ShoeBaseTone } from './color-dna';
import type { DesignHypothesis, DesignLayer } from './design-hypothesis';

export type CreativeFreedom = 'guided' | 'structure-led' | 'blank-canvas';
export type DesignGenomeCandidate = {
  index: number;
  primaryStyle: string;
  supportingStyles: string[];
  compositionKey: string;
  visualFormKey: string;
  surfaceKey: string;
  referenceKey: string;
  colorKey: string;
  paletteEvidence?: PaletteComparisonInput;
  recentPalettes?: readonly PaletteComparisonInput[];
  chromaticHueCount?: number;
  makingKey: string;
  symbolKey: string;
  logoRole: string;
  laceTreatment?: string;
  creationTrack: 'anchored' | 'open';
  allowsColorOnly: boolean;
  linkedSurfaceCount: number;
  coverageKey?: string;
  authorityKey?: string;
  compositionCompatible?: boolean;
  coherenceScore?: number;
  coherenceValid?: boolean;
  coherenceKey?: string;
  bodyExecutionKey?: string;
  /** Main design only; detail, color, source and spatial-goal labels do not make a new core. */
  primaryDesignCoreKey?: string;
  /** Coarse first-read family; different colors and minor organization do not split it. */
  primaryVisualFamilyKey?: string;
  /** Set on new manual-reference candidates whose palette is open to exploration. */
  primaryPaletteFamily?: string;
  /** Actual primary treatment, including cage recolors disguised as fields. */
  lineDominant?: boolean;
  structuralColor?:boolean;
  /** Actual qualified, compiled whole-shoe comic treatment, not a style label alone. */
  completeComic?: boolean;
  closurePathKey?: string;
  automaticDecisionKey?: string;
  explorationMode?: 'open' | 'same-color-mechanisms';
};


/** Preserve real secondary grammar in diversity; source names/IDs never create variety. */
export function surfaceLayerExecutionKey(layers: readonly {id:string;role:string;medium:string;formKey?:string;craftKey?:string;resourceIds:readonly string[];dependsOn:readonly string[]}[]): string {
  const surface=layers.filter(layer=>layer.medium==='surface');
  const descriptor=(layer:typeof surface[number])=>({role:layer.role,form:layer.formKey || '',craft:layer.craftKey || '',resources:[...layer.resourceIds].sort()});
  return JSON.stringify(surface.map(layer=>({...descriptor(layer),dependsOn:layer.dependsOn.flatMap(id=>{const parent=surface.find(item=>item.id===id);return parent?[descriptor(parent)]:[]}).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)))})).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b))));
}

type PrimaryDesignCoreInput = Partial<Pick<DesignHypothesis, 'layers' | 'bodyPlan'>>;
const canonicalStrings = (values: readonly string[]) => [...new Set(values)].sort();
const canonicalDescriptors = <T>(values: readonly T[]): T[] => [...new Map(values.map(value => [JSON.stringify(value), value])).entries()]
  .sort(([a], [b]) => a.localeCompare(b)).map(([, value]) => value);

function executionRecord(value: string | undefined): Record<string, unknown> | undefined {
  if (!value) return undefined;
  try {
    const parsed: unknown = JSON.parse(value);
    return parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed as Record<string, unknown> : undefined;
  } catch { return undefined; }
}

function primaryOrganization(body: PrimaryDesignCoreInput['bodyPlan']) {
  if (!body) return undefined;
  let record = executionRecord(body.executionKey);
  // Spatial refinements preserve this source. Reading it does not rewrite the
  // saved plan or mistake a different goal's prose for a different main design.
  const seen = new Set<string>();
  while (record && typeof record.source === 'string' && typeof record.spatialGoal === 'string') {
    if (seen.has(record.source)) return undefined;
    seen.add(record.source);
    const source = executionRecord(record.source);
    if (!source) return undefined;
    record = source;
  }
  const fields = ['grouping', 'scale', 'direction', 'density'] as const;
  const values = fields.map(field => [field, typeof record?.[field] === 'string' ? record[field] : body[field]] as const);
  return Object.fromEntries(values.filter(([, value]) => typeof value === 'string' && value.trim()).map(([field, value]) => [field, value!.trim()]));
}

function primaryShape(layer: DesignLayer): string | undefined {
  // Recognize only explicit main-shape mechanisms in the compiled action, not
  // arbitrary source grammar keys, labels or full prose. The broad form catalog
  // deliberately overlaps: a figure and a symbol field can share a form/craft.
  const action = (layer.instruction || '').split('；色型只用本稿')[0].split('；单源变体关系线索')[0];
  const form = layer.formKey || '';
  if (['logo-symbol-focal', 'pixel-figure-grammar', 'broad-brush-field', 'panel-collage'].includes(form)) {
    if (/建立原创主语|完整原创(?:主角|角色|形象)/u.test(action)) return 'original-hero-figure';
    if (/原创横向叙事|长幅叙事/u.test(action)) return 'horizontal-narrative-field';
  }
  if (['filled-color-field', 'broad-brush-field'].includes(form) && /连续基线|连通色带|连续主色带/u.test(action)) return 'connected-color-band';
  if (form === 'surface-texture-field' && /密度梯度本身建立主场/u.test(action)) return 'density-field';
  if (['tonal-shadow-pattern', 'logo-symbol-focal', 'surface-texture-field'].includes(form)
    && action.includes('纹样载体') && action.includes('重复单元')) return 'repeated-pattern-field';
  return layer.formKey;
}

function compiledPrimaryExpression(layer: DesignLayer): string | undefined {
  // This is a compiler contract, not the style name. A metadata-only tag or an
  // expression on a supporting layer cannot manufacture another main design.
  const keys = ['anime:contour', 'anime:pixel', 'anime:original-graphic', 'anime:flat-mass', 'anime:abstract-narrative', 'anime:pattern'];
  return layer.expressionKey && keys.includes(layer.expressionKey) && layer.instruction?.includes('二次元执行表达：') ? layer.expressionKey : undefined;
}

/** Identity of the executable primary relationship, never a visual/aesthetic score. */
export function primaryDesignCoreKey(hypothesis: PrimaryDesignCoreInput | undefined): string | undefined {
  const layers = hypothesis?.layers || [];
  const primaries = layers.filter(layer => layer.medium === 'surface' && layer.role === 'primary'
    && layer.formKey && layer.craftKey && layer.resourceIds.length);
  if (!primaries.length) return undefined; // No invented body identity for legacy or lace-only plans.
  const descriptor = (layer: DesignLayer) => ({ form: layer.formKey, shape: primaryShape(layer), expression: compiledPrimaryExpression(layer), craft: layer.craftKey, resources: canonicalStrings(layer.resourceIds) });
  const primaryIds = new Set(primaries.map(layer => layer.id));
  const ancestors = (layer: DesignLayer) => {
    const found: DesignLayer[] = [];
    const visited = new Set([layer.id]);
    const pending = [...layer.dependsOn];
    while (pending.length) {
      const id = pending.pop()!;
      if (visited.has(id)) continue;
      visited.add(id);
      const parent = layers.find(item => item.id === id);
      if (!parent || parent.role === 'discovery') continue;
      if (primaryIds.has(parent.id)) found.push(parent);
      pending.push(...parent.dependsOn);
    }
    return canonicalDescriptors(found.map(descriptor));
  };
  return JSON.stringify({ version: 1, organization: primaryOrganization(hypothesis?.bodyPlan),
    primary: canonicalDescriptors(primaries.map(layer => ({ ...descriptor(layer), dependsOn: ancestors(layer) }))) });
}

export function primaryVisualFamilyKey(hypothesis: PrimaryDesignCoreInput | undefined): string | undefined {
  const layers=hypothesis?.layers || [];
  if(['base-field','value-mass','highlight'].every(id=>layers.some(layer=>layer.id===`program:${id}` && layer.medium==='surface' && layer.resourceIds.length)) && layers.some(layer=>layer.id==='program:base-field' && layer.role==='primary')) return 'whole-color-comic';
  const forms = canonicalStrings((hypothesis?.layers || [])
    .filter(layer => layer.medium === 'surface' && layer.role === 'primary' && layer.resourceIds.length)
    .map(layer => {
      const shape=primaryShape(layer);
      if(shape==='broad-brush-field' || shape==='surface-texture-field' && layer.craftKey==='drybrush-patina') return 'surface-gesture';
      if(shape==='surface-texture-field' && layer.craftKey==='controlled-splatter') return 'grain-field';
      if(['filled-color-field','surface-texture-field'].includes(shape || '') && layer.craftKey==='transparent-airbrush') return 'gradient-field';
      return shape;
    }).filter((value): value is string => Boolean(value)));
  return forms.length ? forms.join('+') : undefined;
}

export function classifyCreativeFreedom(signal: PhotoGroupSignal | undefined, baseTone: ShoeBaseTone): CreativeFreedom {
  if (!signal) return 'structure-led';
  const edgeDensity = signal.silhouette?.edgeDensity ?? 0;
  const dominantShare = signal.colors?.[0]?.percent ?? 0;
  const neutralBase = baseTone === 'black' || baseTone === 'white' || signal.saturation <= .12;
  const visuallyPlain = signal.saturation <= .22 && signal.contrast <= .38 && dominantShare >= 48;
  if (neutralBase && visuallyPlain && edgeDensity <= .24) return 'blank-canvas';
  if (signal.saturation <= .26 || signal.contrast <= .42) return 'structure-led';
  return 'guided';
}

export function creativeFreedomPrompt(mode: CreativeFreedom) {
  if (mode === 'blank-canvas') return '创作自由度=开放画布：把本稿作为完整、可销售的新设计提案，优先探索不同主色、综合色关系、整片改色、大色块、渐变、图形、符号、肌理和跨已选表面的构图；原鞋原色可以保留、缩小或替换，不要求它充当最大留白或固定色锚。允许在已选且材质相容的完整实体裁片内大面积改色，不得因为覆盖面积大而回退成细线。只锁定鞋型、真实裁片与接缝、未选部位、材质不匹配面和明确保护区；不预设最小覆盖或保守方案。';
  if (mode === 'structure-led') return '创作自由度=结构开放：从真实裁片、体块、Logo承载面和鞋帮关系出发，探索不同色彩、完整色场、分区、渐变、图形、符号、肌理及跨已选表面的构图。原色保留与替换都是有效方案；只锁定鞋型、接缝、未选部位、材质不匹配面和明确保护区，不把结构分析转成小面积或线条优先。';
  return '创作自由度=开放引导：把原鞋结构作为设计画布，不把原配色设为必须保留的锚点；在已选且材质相容的表面探索完整裁片改色、大色块、渐变、图形、符号、肌理和多表面联动。只锁定鞋型、真实结构、未选部位、材质不匹配面和明确保护区。';
}

export function creativeCreationTrack(mode: CreativeFreedom, randomIndex: (length: number) => number): 'anchored' | 'open' {
  const openSlots = mode === 'blank-canvas' ? 5 : mode === 'structure-led' ? 4 : 3;
  return randomIndex(5) < openSlots ? 'open' : 'anchored';
}

function reusePenalty(candidate: DesignGenomeCandidate, selected: readonly DesignGenomeCandidate[]) {
  return selected.reduce((penalty, item) => penalty
    + (item.primaryStyle === candidate.primaryStyle ? 7 : 0)
    + (item.compositionKey === candidate.compositionKey ? 6 : 0)
    + (item.visualFormKey === candidate.visualFormKey ? 5 : 0)
    + (candidate.explorationMode !== 'same-color-mechanisms' && item.surfaceKey === candidate.surfaceKey ? 4 : 0)
    + (item.referenceKey === candidate.referenceKey ? 3 : 0)
    + (candidate.explorationMode !== 'same-color-mechanisms' && item.colorKey === candidate.colorKey ? 5 : 0)
    + (item.makingKey === candidate.makingKey ? 2 : 0)
    + (item.coverageKey && item.coverageKey === candidate.coverageKey ? 5 : 0)
    + (item.authorityKey && item.authorityKey === candidate.authorityKey ? 6 : 0)
    + (item.symbolKey === candidate.symbolKey ? 1 : 0)
    + (item.logoRole === candidate.logoRole ? 1 : 0)
    + (item.laceTreatment && item.laceTreatment === candidate.laceTreatment ? 3 : 0)
    + (candidate.closurePathKey && item.closurePathKey === candidate.closurePathKey ? 5 : 0)
    + (item.supportingStyles.join('+') === candidate.supportingStyles.join('+') ? 2 : 0), 0);
}

function fitness(candidate: DesignGenomeCandidate, _mode: CreativeFreedom) {
  // This is contract consistency, never an aesthetic/vision score. Neither more
  // hues, symbols, surfaces nor open exploration intrinsically makes a better shoe.
  return candidate.coherenceScore !== undefined ? candidate.coherenceScore * 2
    : (candidate.compositionCompatible ? 8 : 0) + (candidate.linkedSurfaceCount > 0 ? 2 : 0);
}

function rankCandidates(
  remaining: readonly DesignGenomeCandidate[],
  selected: readonly DesignGenomeCandidate[],
  mode: CreativeFreedom,
) {
  return remaining.map(candidate => ({
    candidate,
    score: fitness(candidate, mode) - Math.min(24, reusePenalty(candidate, selected))
      - (candidate.automaticDecisionKey ? Math.min(4,selected.filter(item=>item.automaticDecisionKey===candidate.automaticDecisionKey).length*1.2) : 0)
      - (candidate.explorationMode !== 'same-color-mechanisms' && candidate.paletteEvidence ? paletteRepeatPenalty(candidate.paletteEvidence, [...selected.flatMap(item => item.paletteEvidence ? [item.paletteEvidence] : []), ...(candidate.recentPalettes || [])], 12) : 0),
  })).sort((a, b) => b.score - a.score);
}

function selectNext(
  remaining: DesignGenomeCandidate[],
  selected: DesignGenomeCandidate[],
  randomIndex: (length: number) => number,
  mode: CreativeFreedom,
  predicate: (candidate: DesignGenomeCandidate) => boolean = () => true,
  recentBodyKeys: readonly string[] = [],
) {
  const allowed = remaining.filter(predicate);
  // Qualified color-only plans remain complete designs. Do not hide other
  // qualified methods behind a second 80% panel-only draw after route selection.
  const eligible = allowed;
  const executionIdentity = (item: DesignGenomeCandidate) => item.primaryDesignCoreKey || item.bodyExecutionKey || item.coherenceKey;
  const selectedIdentities = new Set(selected.map(executionIdentity).filter(Boolean));
  // A palette/style/lace change cannot stand in for a different executable body layout.
  // Prefer an available different coherent layout; reuse remains legal when inputs only allow one.
  const distinct = eligible.filter(item => executionIdentity(item) && !selectedIdentities.has(executionIdentity(item)));
  const varied = distinct.length ? distinct : eligible;
  // A different fine-grained plan can still read as the same thumbnail. Give
  // another executed main-form family first chance whenever one is feasible.
  const usedFamilies = new Set(selected.map(item => item.primaryVisualFamilyKey).filter(Boolean));
  const differentFamilies = varied.filter(item => item.primaryVisualFamilyKey && !usedFamilies.has(item.primaryVisualFamilyKey));
  const familyCount=(item:DesignGenomeCandidate)=>selected.filter(other=>item.primaryVisualFamilyKey && other.primaryVisualFamilyKey===item.primaryVisualFamilyKey).length;
  const minimumFamilyUse=Math.min(...varied.map(familyCount));
  const familyPool = differentFamilies.length ? differentFamilies : varied.filter(item=>familyCount(item)===minimumFamilyUse);
  // Alternate palettes and form together where possible. A single allowed palette
  // (including an explicit user color) leaves the body/form priorities in charge.
  const diversePalettes = varied.filter(item => item.primaryPaletteFamily && item.explorationMode !== 'same-color-mechanisms');
  const paletteUse = (item: DesignGenomeCandidate) => selected.filter(other => other.primaryPaletteFamily === item.primaryPaletteFamily).length;
  const minimumPaletteUse = Math.min(...diversePalettes.map(paletteUse));
  const preferredPalettes = diversePalettes.filter(item => paletteUse(item) === minimumPaletteUse);
  const jointPool = familyPool.filter(item => preferredPalettes.includes(item));
  const visualPool = jointPool.length ? jointPool : preferredPalettes.length ? preferredPalettes : familyPool;
  // This comparison happens before Draft construction, so a genuinely different
  // feasible body plan is selected rather than attaching a new nonce to the old
  // plan. User locks already filtered this pool; history never broadens them.
  const notRecent = visualPool.filter(item => ![item.primaryDesignCoreKey, item.bodyExecutionKey].some(key => key && recentBodyKeys.includes(key)));
  const historyPool = notRecent.length ? notRecent : visualPool;
  // Secondary execution and complete lace routes stay legitimate alternatives
  // after main-core/history preference; they never disguise a repeated primary.
  const usedExecutions = new Set(selected.map(item => item.bodyExecutionKey).filter(Boolean));
  const differentExecutions = historyPool.filter(item => item.bodyExecutionKey && !usedExecutions.has(item.bodyExecutionKey));
  const detailPool = differentExecutions.length ? differentExecutions : historyPool;
  const usedPaths = new Set(selected.map(item => `${executionIdentity(item)}:${item.closurePathKey || ''}`));
  const differentPaths = distinct.length || !selected.length ? [] : detailPool.filter(item => item.closurePathKey && !usedPaths.has(`${executionIdentity(item)}:${item.closurePathKey}`));
  const ranked = rankCandidates(differentPaths.length ? differentPaths : detailPool, selected, mode);
  if (!ranked.length) return false;
  const topScore = ranked[0].score;
  const topBand = ranked.filter(item => item.score >= topScore - 1.5).slice(0, 8);
  const pick = topBand[randomIndex(topBand.length)]?.candidate || ranked[0].candidate;
  selected.push(pick);
  remaining.splice(remaining.findIndex(item => item.index === pick.index), 1);
  return true;
}

export function selectDesignGenomeCandidates(
  candidates: readonly DesignGenomeCandidate[],
  count: number,
  mode: CreativeFreedom,
  randomIndex: (length: number) => number,
  recentBodyKeys: readonly string[] = [],
  options: { explicitLineMain?: boolean;/** Accepted for saved callers; no longer truncates the pool. */preferStructuralColor?:boolean } = {},
) {
  const remaining = candidates.filter(candidate => candidate.coherenceValid !== false);
  const selected: DesignGenomeCandidate[] = [];
  const targetCount = Math.max(0, Math.floor(count));
  // Automatic creation no longer reserves paid slots for cage/outline variants.
  // Qualified complete comic artwork joins ordinary diversity selection; other
  // line-only routes still require an explicit request. No reserved batch quota.
  const lineLimit = options.explicitLineMain ? targetCount : 0;
  while (selected.length < targetCount && remaining.length) {
    const remainingLineSlots = lineLimit - selected.filter(item => item.lineDominant).length;
    if (!selectNext(remaining, selected, randomIndex, mode, candidate => !candidate.lineDominant || candidate.completeComic === true || remainingLineSlots > 0, recentBodyKeys)) break;
  }
  return selected;
}
