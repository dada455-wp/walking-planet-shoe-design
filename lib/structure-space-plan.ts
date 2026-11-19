const sourceMatrixData = {"version":0,"provenance":{"reviewedSources":0,"uniqueImages":0,"families":0,"indexedCorpus":0,"sourceScope":"","interpretationScope":""},"families":[],"sources":[]} as unknown as {"version":number;"provenance":{"reviewedSources":number;"uniqueImages":number;"families":number;"indexedCorpus":number;"sourceScope":string;"interpretationScope":string};"families":({"id":string;"label":string;"compatibleActions":(string)[];"routeConstraint":string;"targetCheck":string;"capabilityGaps":any[];"designUse":string;"notAutomatic":string;"explicitConflicts":{}})[];"sources":({"sourceId":string;"sha256":string;"familyIds":(string)[];"review":string;"visibleFacts":{"original_structure":string;"visible_anchors":string;"route":string;"original_system_preservation":string};"interpretation":{"status":string;"observed_space_and_mass":string;"possible_visual_role":string};"supportedActions":(string)[];"goalPreferences":{"open":(string)[];"preserve-air":(string)[];"add-forefoot-volume":any[];"connect-motion":(string)[];"shift-weight":(string)[];"rhythm-contrast":(string)[]};"actionEvidence":string;"unknown":string})[]};
import { explicitLaceTreatments, type LaceOriginalSystem, type LaceTreatment } from './lace-design.ts';
import type { DesignPriority } from './design-body-plan.ts';

export type StructureFamilyId =
  | 'ordinary_eyelet_panel' | 'ordinary_with_outer_panel_stations'
  | 'mesh_with_discrete_overlays_or_guides' | 'fine_cord_cage'
  | 'knit_integrated_lacing' | 'existing_forefoot_strap_plus_lacing'
  | 'existing_midsole_voids' | 'wrap_geometry'
  | 'collar_perimeter_and_hanging_accessory' | 'eyelets_empty_no_lace_visible'
  | 'extended_side_lattice';
export type StructureEvidence = 'user-confirmed' | 'inferred' | 'unknown';
export type SpatialGoal = 'open' | 'preserve-air' | 'add-forefoot-volume' | 'connect-motion' | 'shift-weight' | 'rhythm-contrast';
export type ExplicitLaceTreatment = Exclude<LaceTreatment, 'automatic'>;
export type LaceSupportMaterial = 'unknown' | 'leather' | 'synthetic' | 'mesh' | 'woven' | 'knit';
export type LaceSupportEvidence = { material: LaceSupportMaterial; evidence: 'unknown' | 'user-confirmed' };
export type StructureProfile = { familyIds: StructureFamilyId[]; evidence: StructureEvidence; observations?: string[]; laceSupport?: LaceSupportEvidence };
export type StructureSpaceSource = {
  sourceId: string; sha256: string; familyIds: readonly StructureFamilyId[];
  review: 'actual_view_image_pixels'; visibleFacts: unknown; interpretation: unknown;
  supportedActions: readonly ExplicitLaceTreatment[];
  goalPreferences: Partial<Record<SpatialGoal, readonly ExplicitLaceTreatment[]>>;
  actionEvidence: string; unknown: string;
};
export type StructureSpaceFamily = {
  id: StructureFamilyId; label: string; compatibleActions: readonly ExplicitLaceTreatment[];
  routeConstraint: string; targetCheck: string; capabilityGaps: readonly string[];
  designUse: string; notAutomatic: string;
  explicitConflicts: Partial<Record<ExplicitLaceTreatment, string>>;
};
export type StructureSpaceMatrix = {
  version: 1;
  provenance: { reviewedSources: number; uniqueImages: number; families: number; indexedCorpus: number; sourceScope: string; interpretationScope: string };
  families: readonly StructureSpaceFamily[]; sources: readonly StructureSpaceSource[];
};
export const STRUCTURE_SPACE_MATRIX = sourceMatrixData as StructureSpaceMatrix;
export const sourceMatrix = STRUCTURE_SPACE_MATRIX;
export default STRUCTURE_SPACE_MATRIX;

export const EMPTY_STRUCTURE_PROFILE: StructureProfile = { familyIds: [], evidence: 'unknown' };
export const STRUCTURE_FAMILY_OPTIONS = STRUCTURE_SPACE_MATRIX.families.map(family => ({
  value: family.id, label: family.label, description: family.targetCheck,
}));
export const SPATIAL_GOAL_OPTIONS: { value: SpatialGoal; label: string; description: string }[] = [
  { value: 'open', label: '先比较，再判断', description: '未指定空间问题；不把留白自动当成空缺。' },
  { value: 'preserve-air', label: '保留轻透与留白', description: '保留材质可读性、长向轮廓和安静区域。' },
  { value: 'add-forefoot-volume', label: '补前掌量感', description: '比较色面、原带规格和离面层次，避免重复填满已有体积。' },
  { value: 'connect-motion', label: '连接前后动势', description: '让方向和视觉节奏衔接，不要求每处都有新件。' },
  { value: 'shift-weight', label: '调整视觉重心', description: '用面积、明暗或立体层次重新安排主次，非物理重心。' },
  { value: 'rhythm-contrast', label: '拉开疏密节奏', description: '组织大与小、软与硬、密集与停顿，不按固定数量排满。' },
];

const goals = new Set<string>(SPATIAL_GOAL_OPTIONS.map(option => option.value));
const familyIds = new Set<string>(STRUCTURE_FAMILY_OPTIONS.map(option => option.value));
const actions = new Set<string>(explicitLaceTreatments);
const addedActions = new Set<ExplicitLaceTreatment>(['double-existing', 'new-eyelets', 'external-loops', 'external-hangers', 'forefoot-wrap']);
const independentActions = new Set<ExplicitLaceTreatment>(['new-eyelets', 'external-loops', 'external-hangers']);
const originalRouteActions = new Set<ExplicitLaceTreatment>(['recolor', 'replace-gauge', 'front-back', 'double-existing', 'forefoot-wrap']);
const isRecord = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const unique = <T>(values: readonly T[]): T[] => [...new Set(values)];
const orderedActions = (values: readonly ExplicitLaceTreatment[]): ExplicitLaceTreatment[] => explicitLaceTreatments.filter(action => values.includes(action));

/** Strict storage boundary: no coercion, silent partial profiles, or source-to-target upgrades. */
export function parseStructureProfile(value: unknown): StructureProfile | undefined {
  if (!isRecord(value) || Object.keys(value).some(key => !['familyIds', 'evidence', 'observations', 'laceSupport'].includes(key))) return undefined;
  if (!Array.isArray(value.familyIds) || value.familyIds.length > familyIds.size
    || !value.familyIds.every(id => typeof id === 'string' && familyIds.has(id))
    || new Set(value.familyIds).size !== value.familyIds.length
    || typeof value.evidence !== 'string' || !['user-confirmed', 'inferred', 'unknown'].includes(value.evidence)) return undefined;
  if (value.observations !== undefined && (!Array.isArray(value.observations) || value.observations.length > 12
    || !value.observations.every(item => typeof item === 'string' && item.length > 0 && item.length <= 300))) return undefined;
  if (value.laceSupport !== undefined && (!isRecord(value.laceSupport)
    || Object.keys(value.laceSupport).some(key=>!['material','evidence'].includes(key))
    || !['unknown','leather','synthetic','mesh','woven','knit'].includes(String(value.laceSupport.material))
    || value.laceSupport.evidence !== (value.laceSupport.material === 'unknown' ? 'unknown' : 'user-confirmed'))) return undefined;
  return { familyIds: [...value.familyIds] as StructureFamilyId[], evidence: value.evidence as StructureEvidence,
    ...(value.observations === undefined ? {} : { observations: [...value.observations] as string[] }),
    ...(value.laceSupport === undefined ? {} : {laceSupport:{...value.laceSupport} as LaceSupportEvidence}) };
}
export function parseSpatialGoal(value: unknown): SpatialGoal | undefined {
  return typeof value === 'string' && goals.has(value) ? value as SpatialGoal : undefined;
}

export type StructureSpaceComparison = {
  kind: 'keep' | 'adjust-existing' | 'add-layer'; actions: ExplicitLaceTreatment[];
  rationale: string; expectedVisualChange: string; cost: string; tradeoff: string; retractCondition: string;
};
export type StructureSpacePlan = {
  version: 1; profile: StructureProfile; goal: SpatialGoal; evidence: StructureEvidence;
  requestedTreatment: LaceTreatment; closureSystem: LaceOriginalSystem; priority: DesignPriority;
  eligibleActions: ExplicitLaceTreatment[]; allowedActions: ExplicitLaceTreatment[];
  preferredActions: ExplicitLaceTreatment[]; selectedAction?: ExplicitLaceTreatment;
  comparisons: StructureSpaceComparison[]; nonAddAlternative: string;
  recommendedPriority: DesignPriority; roleRationale: string;
  targetChecks: string[]; capabilityGaps: string[]; routeConstraints: string[];
  structureAllows: string; designNeed: string;
  sourceIds: string[]; sourceImageCount: number;
  actionSourceIds: Partial<Record<ExplicitLaceTreatment, string[]>>; selectedSourceIds?: string[];
  declinedRequest?: { action: ExplicitLaceTreatment; reason: string };
};
export type EvaluateStructureSpaceInput = {
  profile?: StructureProfile; goal?: SpatialGoal; requestedTreatment?: LaceTreatment;
  closureSystem?: LaceOriginalSystem; priority?: DesignPriority;
  bodyPrimaryRegions?: readonly string[]; sourceMatrix?: StructureSpaceMatrix;
};

const goalIntent: Record<SpatialGoal, string> = {
  open: '空间问题尚未指定；比较轮廓、前后量感、材料露出与留白，不宣称已检测到空缺。',
  'preserve-air': '目标是保留轻透、长向轮廓和安静空间；空处可以是完整设计的一部分。',
  'add-forefoot-volume': '目标是增加前掌视觉量感；先区分前掌实体、前喉口和鞋舌上部，路线必须真的到达需要改变之处。',
  'connect-motion': '目标是让前后方向与视觉节奏衔接；相容色面、原带分区或独立路线均可，不强制绕全鞋。',
  'shift-weight': '目标是重排第一焦点与次级回应；面积、明暗、材质反差和离面体积共同影响视觉重量，不等于实测物理重心。',
  'rhythm-contrast': '目标是拉开疏密、尺度或软硬节拍；原结构已经有的节奏可保留，不把每个转折填满。',
};
const noAdd: Record<SpatialGoal, string> = {
  open: '保留原闭合，在获准鞋身面用完整主形、面积分组与材质/色彩关系完成设计；先比较是否确有增加部件的收益。',
  'preserve-air': '不新增绳层；用获准鞋身的主形、明暗与留白组织焦点，让原网窗、针织和轮廓保持可读。',
  'add-forefoot-volume': '在获准前掌/相邻实体面重组色面与明暗重量，并保持原闭合；这只改变视觉量感，不冒称新增真实鞋头体积。',
  'connect-motion': '用获准前后区域的同源形态、方向和明暗接续，保留原闭合；不必增加侧锚或绕后跟。',
  'shift-weight': '先降低争焦区域的对比或重组获准鞋身色面，把第一焦点移到目标区域；无需用第二个大配件抵消第一个焦点。',
  'rhythm-contrast': '在已有结构和获准表面组织宽窄、聚散和停顿，保留原带；不把固定环数当节奏公式。',
};

function comparisonsFor(goal: SpatialGoal, eligible: ExplicitLaceTreatment[], body: readonly string[]): StructureSpaceComparison[] {
  const scope = body.length ? `本稿鞋身主区 ${body.join('、')}` : '已授权且材质相容的鞋身区域';
  return [
    { kind: 'keep', actions: ['original'], rationale: `原闭合可直接保留；结构允许新增并不等于设计需要。${scope}仍须完成完整构成。`,
      expectedVisualChange: noAdd[goal], cost: '没有新增带件或安装工序；鞋身表面设计的工时另计，不等于总成本为零。',
      tradeoff: '不会凭空增加离面体积；若目标确实依赖三维包覆，只靠表面关系未必足够。',
      retractCondition: '若在同角度与缩略图比较中，既有量感/方向仍与本稿目标冲突，再比较调整原件。' },
    { kind: 'adjust-existing', actions: eligible.filter(action => ['recolor', 'replace-gauge', 'front-back'].includes(action)),
      rationale: '先利用原孔、既有带体和鞋身分区；原路径复用与原带本体保留是两件事。',
      expectedVisualChange: goal === 'add-forefoot-volume' ? '相容规格或前部结增加原带区的厚度感；未覆盖最前鞋头时不能声称已填满鞋头。' : '通过原带的整条颜色、相容规格或前后结分区调整中轴节奏，与鞋身同一主次相接。',
      cost: '需要可采购完整带体与重穿工时；不新增孔的方案无需安装新锚点，实际用量待选规格后核算。',
      tradeoff: '受原孔容量、路径和原带区覆盖范围限制；不应为了换粗扩大原孔或增加假眼片。',
      retractCondition: '若孔口不容纳、完整带体无法辨认，或原区调整不能触及目标空间，则换相容规格或退回保留。' },
    { kind: 'add-layer', actions: eligible.filter(action => addedActions.has(action)),
      rationale: '仅当新的空间层次对本稿目标有可辨收益，并与真实可见资源相容时才增加；不是靠新增数量证明完成度。',
      expectedVisualChange: goal === 'preserve-air' ? '新增会占用原留白；必须证明它仍保留所需轻透，否则不用。' : '完整独立带体可改变上方体积、前后方向或软硬节拍；只描述实际路线覆盖的区域。',
      cost: '新增完整带体/连接件及定位工时；安装与试样成本未测，不能从可见小环数直接计算穿透数。',
      tradeoff: '可能遮挡主图、网纹或原闭合，压短轮廓，增加勾挂与压脚风险；视觉成立不等于实物验证。',
      retractCondition: '若遮掉主要识别、争抢主焦点、量感过满或不能维持所需形态，则删减新增层并回到不加方案。' },
  ];
}

/** One evidence-aware decision shared by planner/UI/API. It proposes; it does not inspect pixels. */
export function evaluateStructureSpace(input: EvaluateStructureSpaceInput): StructureSpacePlan {
  const profile = parseStructureProfile(input.profile) ?? { ...EMPTY_STRUCTURE_PROFILE, familyIds: [] };
  const goal = parseSpatialGoal(input.goal) ?? 'open';
  const requestedTreatment = input.requestedTreatment ?? 'automatic';
  const closureSystem = input.closureSystem ?? 'unknown';
  const priority = input.priority ?? 'relationship-led';
  const matrix = input.sourceMatrix ?? STRUCTURE_SPACE_MATRIX;
  const families = matrix.families.filter(family => profile.familyIds.includes(family.id));
  const confirmed = profile.evidence === 'user-confirmed';
  // A SHA contributes a relationship once. Duplicate filenames, IDs and titles add no votes.
  const sourceGroups = new Map<string, StructureSpaceSource[]>();
  for (const source of matrix.sources) {
    if (source.review !== 'actual_view_image_pixels' || !/^[a-f0-9]{64}$/i.test(source.sha256)) continue;
    if (!families.length || !source.familyIds.some(id => profile.familyIds.includes(id))) continue;
    const sha = source.sha256.toLowerCase();
    sourceGroups.set(sha, [...(sourceGroups.get(sha) ?? []), source]);
  }
  const sources = [...sourceGroups.values()].flat();
  const sourceActions = unique(sources.flatMap(source => source.supportedActions.filter(action => actions.has(action))));
  // Attribution only: one representative per image supporting this exact action.
  // Neither the representative ID nor the number of references changes preference.
  const actionSourceIds: StructureSpacePlan['actionSourceIds'] = {};
  for (const action of explicitLaceTreatments) {
    const ids = [...sourceGroups.values()].flatMap(group => {
      const supporting = group.filter(source => source.supportedActions.includes(action)).map(source => source.sourceId).sort();
      return supporting.length ? [supporting[0]] : [];
    }).sort();
    if (ids.length) actionSourceIds[action] = ids;
  }
  const compatible = families.length ? unique(families.flatMap(family => family.compatibleActions)) : [...explicitLaceTreatments];
  let eligible = confirmed && families.length ? sourceActions.filter(action => compatible.includes(action)) : [...explicitLaceTreatments];
  // User-confirmed front/back color zoning needs no new fixture or D-photo precedent.
  eligible = orderedActions(['original', ...eligible, ...(compatible.includes('front-back') ? ['front-back' as const] : [])]);
  const targetChecks = [
    profile.evidence === 'user-confirmed' ? '结构家族为用户确认；未等于逐锚点像素核验或已通过实物测试。'
      : profile.evidence === 'inferred' ? '结构家族仅为推断；生成前对照本鞋原图，不能把参考的锚点、材质或闭合当目标事实。'
        : '目标结构未知；候选只是条件概念，先对照本鞋原图确认已有资源，不自动声称有空缺或新锚点。',
    ...families.map(family => family.targetCheck),
    '隐藏安装由用户落实，不因背面未见阻断概念；可见路线必须成立，未知穿透数不记零，生产强度/磨耗/舒适未验证。',
  ];
  const routeConstraints = families.map(family => `${confirmed ? '已选结构边界' : '若目标确属该结构'}：${family.routeConstraint}`);
  const capabilityGaps = unique(families.flatMap(family => family.capabilityGaps)).map(gap => confirmed ? gap : `若目标确属该结构：${gap}`);
  const conflictFor = (action: ExplicitLaceTreatment): string | undefined => {
    if (action === 'original') return undefined;
    if (closureSystem === 'none') return '用户已声明无鞋带闭合；现有鞋带动作没有可复用的原系统，继续完整鞋身设计。';
    if ((closureSystem === 'quicklace' || closureSystem === 'dial') && originalRouteActions.has(action))
      return '已确认的快速/旋钮原闭合必须保留；该动作会替换或复用受保护的原路线。可另比较独立外层。';
    if (!confirmed) return undefined;
    for (const family of families) {
      // Extra independently confirmed overlay resources may coexist with knit/void/wrap resources.
      const conflict = family.explicitConflicts[action];
      if (!conflict) continue;
      const independentResource = families.some(other => other !== family && ['ordinary_with_outer_panel_stations', 'mesh_with_discrete_overlays_or_guides', 'fine_cord_cage'].includes(other.id));
      if (independentResource && independentActions.has(action) && family.id !== 'eyelets_empty_no_lace_visible') continue;
      return conflict;
    }
    return undefined;
  };
  eligible = eligible.filter(action => !conflictFor(action));
  let declinedRequest: StructureSpacePlan['declinedRequest'];
  if (requestedTreatment !== 'automatic' && actions.has(requestedTreatment)) {
    const reason = conflictFor(requestedTreatment);
    if (reason) declinedRequest = { action: requestedTreatment, reason };
    else if (!eligible.includes(requestedTreatment)) {
      // Lack of a reference precedent is not proof of physical impossibility.
      eligible = orderedActions([...eligible, requestedTreatment]);
      targetChecks.push('用户指定动作缺少本家族直接参考证据，按条件概念保留；必须核对目标已有承接与完整路线，不编造实体支持或隐蔽安装。');
    }
  }
  if (families.some(family => family.id === 'knit_integrated_lacing') && eligible.some(action => independentActions.has(action)))
    targetChecks.push('针织上新增外层只在目标另有真实独立承接时成立；未见承接不得生成新眼片，仍可继续无新增方案。');
  if (closureSystem === 'unknown') targetChecks.push('原闭合类型未知；不得从品牌、骨架家族、文件名或参考编号推定为普通、Quicklace 或旋钮。');
  const preferredBySource = confirmed ? unique(sources.flatMap(source => source.goalPreferences[goal] ?? [])) : [];
  let preferred = orderedActions(preferredBySource.filter(action => eligible.includes(action)));
  if (!confirmed || !families.length) {
    // A requested spatial aim is usable; an unconfirmed family is not target anatomy.
    const originalRoutePreference: Partial<Record<SpatialGoal, ExplicitLaceTreatment[]>> = {
      'add-forefoot-volume': ['original', 'replace-gauge', 'front-back'],
      'connect-motion': ['original', 'recolor', 'front-back'],
      'shift-weight': ['original', 'recolor', 'replace-gauge'],
      'rhythm-contrast': ['original', 'recolor', 'front-back'],
    };
    preferred = closureSystem === 'ordinary' ? (originalRoutePreference[goal] ?? ['original']).filter(action => eligible.includes(action)) : ['original'];
  }
  if (goal === 'open') preferred = [...eligible];
  if (goal === 'preserve-air') preferred = ['original'];
  if (confirmed && families.some(family => family.id === 'existing_forefoot_strap_plus_lacing') && goal === 'add-forefoot-volume') {
    preferred = ['original'];
    targetChecks.push(`${confirmed ? '原前掌已有宽带' : '若原前掌已有宽带'}，先判断真正空区是否在宽带后上方；不得把上部叠层说成补最前掌。`);
  }
  if (!preferred.length) preferred = ['original'];
  if (requestedTreatment !== 'automatic' && !declinedRequest && eligible.includes(requestedTreatment)) preferred = [requestedTreatment];
  const recommendedPriority: DesignPriority = priority !== 'relationship-led' ? priority
    : goal === 'preserve-air' || closureSystem === 'none' || (confirmed && families.length > 0 && goal !== 'open' && preferred.every(action => action === 'original')) ? 'body-led' : 'relationship-led';
  const body = input.bodyPrimaryRegions ?? [];
  return {
    version: 1, profile, goal, evidence: profile.evidence, requestedTreatment, closureSystem, priority,
    eligibleActions: eligible, allowedActions: [...eligible], preferredActions: preferred,
    comparisons: comparisonsFor(goal, eligible, body), nonAddAlternative: noAdd[goal],
    recommendedPriority, roleRationale: priority === 'lace-led' ? '本稿明确鞋带主角；有相容可执行动作时保留该角色，鞋身围绕它形成完整主次。'
      : priority === 'body-led' ? '本稿明确鞋身主角；鞋带只在支持鞋身空间关系时介入。'
        : '主次由本稿目标与实际采用动作共同决定，不把某一参考的鞋身主导固化为所有鞋的规则。',
    targetChecks: unique(targetChecks), capabilityGaps, routeConstraints,
    structureAllows: `结构资源只决定候选资格；${confirmed ? '用户确认家族' : '未确认目标家族'}不提供孔数、固定方式或实物承力证明。`,
    designNeed: goalIntent[goal], sourceIds: unique(sources.map(source => source.sourceId)), sourceImageCount: sourceGroups.size, actionSourceIds,
    ...(declinedRequest ? { declinedRequest } : {}),
  };
}

/** Record the actual planner choice, rather than claiming every comparison is executed. */
export function finalizeStructureSpacePlan(plan: StructureSpacePlan, selectedAction: LaceTreatment): StructureSpacePlan {
  if (selectedAction === 'automatic' || !plan.eligibleActions.includes(selectedAction)) throw new Error(`结构空间计划不允许动作：${selectedAction}`);
  return { ...plan, selectedAction, selectedSourceIds: [...(plan.actionSourceIds?.[selectedAction] ?? [])], comparisons: plan.comparisons.map(comparison => ({ ...comparison, actions: [...comparison.actions] })) };
}

export function structureSpacePrompt(plan: StructureSpacePlan): string {
  const familySet = new Set(plan.profile.familyIds);
  const familyRules: string[] = [];
  if (familySet.has('fine_cord_cage')) familyRules.push('独立外层不借原细索导向；骨架家族不证明锁扣。');
  if (familySet.has('knit_integrated_lacing')) familyRules.push('针织只复用真实原穿带区，不造新眼片；额外承接须另有目标证据。');
  if (familySet.has('existing_forefoot_strap_plus_lacing')) familyRules.push('原前掌宽带保留；新增层只在宽带后上方；替换普通主带与保留主带分开。');
  if (familySet.has('eyelets_empty_no_lace_visible')) familyRules.push('保留空眼状态，不自动补带或猜内部松紧。');
  if (familySet.has('mesh_with_discrete_overlays_or_guides')) familyRules.push('裸网、覆片与承接分开，不假造实体支持。');
  const unavailable = [
    ['existing_midsole_voids', '底腔穿绕'], ['wrap_geometry', '完整外绕'],
    ['collar_perimeter_and_hanging_accessory', '领口/饰件'], ['extended_side_lattice', '大侧面绳架'],
  ].filter(([family]) => familySet.has(family as StructureFamilyId)).map(([, name]) => name);
  const goalLabel = SPATIAL_GOAL_OPTIONS.find(option => option.value === plan.goal)?.label ?? plan.goal;
  if (['original','recolor','front-back','double-existing'].includes(plan.selectedAction || '')) return `[STRUCTURE_SPACE_V427] 证据=${plan.evidence}；目标=${goalLabel}；本稿执行=${plan.selectedAction}；主次=${plan.recommendedPriority}。${plan.designNeed}
原闭合=${plan.closureSystem}；家族确认非逐孔核验，未知/推断仅作条件概念。换色／双带仅用适配原孔，不扩孔、加承载；复用孔不等于保留原带，逐根按实体合同。容量不足、争焦、过满或不稳时撤回双带。不加方案=${plan.nonAddAlternative}
${familyRules.join('')}${unavailable.length ? `未支持=${unavailable.join('、')}，不以本动作冒充。` : ''}不复制参考颜色、品牌、孔数或坐标；隐藏安装不补造，不把图像概念标为生产放行。${plan.declinedRequest ? `冲突动作${plan.declinedRequest.action}不执行。` : ''}`;
  return `[STRUCTURE_SPACE_V427] 证据=${plan.evidence}；目标=${goalLabel}；本稿执行=${plan.selectedAction ?? '待定'}；主次=${plan.recommendedPriority}。${plan.designNeed}\n`
    + `比较保留/调整已有/新增层：结构允许仅是资格，不等于需要；原孔换规格/分区仅适配普通闭合且不新增孔；独立外层保留原主系统且须完整可辨。代价为带件与定位工时、遮挡/压短/勾挂风险；争焦、过满或不能稳形即撤回。\n`
    + `不加方案=${plan.nonAddAlternative}\n`
    + (familyRules.length ? `${plan.evidence === 'user-confirmed' ? '所选结构' : '若目标确属所选结构'}：${familyRules.join('')}\n` : '')
    + (unavailable.length ? `未支持=${unavailable.join('、')}；不得用另一动作冒充完成，显式其他动作也须独立核对承接。\n` : '')
    + `目标核对：${plan.evidence === 'user-confirmed' ? '用户确认家族不等于逐锚点核验' : '未知/推断只作条件概念，不证明目标资源'}；原闭合=${plan.closureSystem}。原孔复用不等于原带保留；不复制参考颜色/品牌/环数/坐标。隐藏安装由用户落实，不因背面未见阻断概念，未知穿透不记零；有新增穿透按每鞋每侧上限核算。`
    + (plan.declinedRequest ? `明确冲突动作${plan.declinedRequest.action}不执行，继续相容鞋身方案。` : '')
    + '不把图像概念标为生产放行。';
}
