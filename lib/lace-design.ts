import {isOriginalLaceMethod,type OriginalLaceMethod} from './original-lace-data.ts';
export type LaceTreatment = 'automatic' | 'original' | 'recolor' | 'replace-gauge' | 'front-back' | 'double-existing' | 'new-eyelets' | 'external-loops' | 'external-hangers' | 'forefoot-wrap';

const legacyAutomaticLaceTreatments = ['original', 'recolor', 'front-back', 'double-existing', 'new-eyelets', 'forefoot-wrap'] as const;
export const explicitLaceTreatments = [...legacyAutomaticLaceTreatments, 'replace-gauge', 'external-loops', 'external-hangers'] as const;

export type LaceVisualRole = 'preserved' | 'support' | 'primary';
export type LaceOriginalSystem = 'ordinary' | 'quicklace' | 'dial' | 'none' | 'unknown';
export type LaceAttachmentMode = 'existing-hole-replacement' | 'small-loop-overlay' | 'independent-hanger-overlay' | 'reinforced-eyelet-overlay';
export type LaceAnchorKind = 'existing-eyelet' | 'soft-loop' | 'small-hanger' | 'reinforced-cord-hole' | 'reinforced-metal-eyelet';
export type LaceAnchorSupport = 'original-eyelet' | 'solid-reinforcement' | 'closed-panel' | 'bare-mesh' | 'brand' | 'sole' | 'original-quick-guide';
export const MAX_NEW_LACE_HOLES_PER_SHOE_SIDE = 5 as const;
export type LaceShoeInstance = 'left' | 'right';
export type LaceAnatomicalSide = 'lateral' | 'medial';
export type LaceShoeSideKey = 'left_outer' | 'left_inner' | 'right_outer' | 'right_inner';
export type LacePhysicalHole = {
  id: string;
  shoe: LaceShoeInstance;
  side: LaceAnatomicalSide;
  origin: 'original' | 'new';
  evidence: 'planned' | 'target-visible';
};
export type LaceHoleAllocation = {
  anchorId: string;
  shoe: LaceShoeInstance;
  side: LaceAnatomicalSide;
  holeIds: string[];
  // An installation allowance, not an observed hole count or an instruction to drill it.
  reservedNewHoles: number;
};
export type LaceHoleBudget = {
  version: 1;
  maxPerShoeSide: typeof MAX_NEW_LACE_HOLES_PER_SHOE_SIDE;
  review: 'image-review-required';
  holes: LacePhysicalHole[];
  allocations: LaceHoleAllocation[];
};
export type LaceHoleCount = { newHoles: number|'unknown'; reservedNewHoles: number; maximumNewHoles: number };
export type LaceHoleBudgetSummary = {
  status: 'uncounted' | 'bounded' | 'conditional' | 'invalid';
  limit: typeof MAX_NEW_LACE_HOLES_PER_SHOE_SIDE;
  imageReview: 'required';
  perSide?: Record<LaceShoeSideKey, LaceHoleCount>;
  issues: string[];
};
export type LaceAnchorContract = {
  id: string;
  kind: LaceAnchorKind;
  support: LaceAnchorSupport;
  position: 'original-hole' | 'upper-outer-edge' | 'reinforcement-edge-station' | 'panel-interior' | 'low-cage-turn';
  side: 'lateral' | 'medial';
  evidence: 'target-visible' | 'target-check-required';
  // A group is a placement requirement, never an invented count or measured hole coordinate.
  scope: 'visible-support-group' | 'individual-visible-anchor';
  station?: 'front' | 'mid-front' | 'mid' | 'mid-rear' | 'rear';
  pairId?: string;
};
export type LacePathContract = {
  topology: 'original-eyelet-route' | 'cross-tongue-overlay' | 'independent-overlay-route' | 'same-side-cage-trace';
  orderedAnchorIds: string[];
  independentEntity: 'replacement-A' | 'overlay-B';
  colorContinuity: 'whole-single-color';
  gauge: 'same-spec' | 'changed-compatible-spec' | 'coarse-round-cord';
  hiddenRouting: 'unresolved-do-not-invent' | 'source-visible-only';
  termination: 'original-visible-only' | 'unresolved-do-not-invent' | 'independent-visible-only';
  visualShape?: 'open-diagonal' | 'crossed-fan' | 'long-span-z' | 'single-bridge' | 'continuous-return-arcs';
};
export type LaceAttachmentContract = {
  version: 1;
  originalMethod?:OriginalLaceMethod;
  treatment: 'replace-gauge' | 'external-loops' | 'external-hangers' | 'new-eyelets';
  mode: LaceAttachmentMode;
  role: LaceVisualRole;
  authorized: boolean;
  sourceIds: string[];
  originalSystem: LaceOriginalSystem;
  originalClosure: 'preserved' | 'ordinary-whole-replacement';
  anchors: LaceAnchorContract[];
  path: LacePathContract;
  newHoles: 'none' | 'not-specified-by-loop-appearance' | 'localized-reinforced-only';
  // Optional only for readable legacy V1 contracts. Absence never means zero new holes.
  holeBudget?: LaceHoleBudget;
  fixing?: {version:1;kind:'black-cord-loop';lacePassage:'loop-only';loops:{anchorId:string;loopId:string;color:'black'}[]};
  installation: { backsideFixation: 'user-to-resolve'; durability: 'unverified'; output: 'concept-only' };
};
export type LaceAttachmentOptions = {
  originalMethod?:OriginalLaceMethod;
  approvedPhotoRoute?: boolean;
  originalHoleRows?: number;
  blackCordFixing?:boolean;
  fixing?: LaceAttachmentContract['fixing'];
  originalSystem?: LaceOriginalSystem;
  sourceIds?: string[];
  anchors?: LaceAnchorContract[];
  path?: Partial<LacePathContract>;
  authorized?: boolean;
  holeBudget?: LaceHoleBudget;
  metalEyelets?: boolean;
};

const attachmentModes: Partial<Record<LaceTreatment, LaceAttachmentMode>> = {
  'replace-gauge': 'existing-hole-replacement',
  'external-loops': 'small-loop-overlay',
  'external-hangers': 'independent-hanger-overlay',
  'new-eyelets': 'reinforced-eyelet-overlay',
};
const attachmentKinds: Record<LaceAttachmentContract['treatment'], LaceAnchorKind> = {
  'replace-gauge': 'existing-eyelet', 'external-loops': 'soft-loop',
  'external-hangers': 'small-hanger', 'new-eyelets': 'reinforced-cord-hole',
};

const shoeSideLabels: Record<LaceShoeSideKey, string> = { left_outer: '左鞋外侧', left_inner: '左鞋内侧', right_outer: '右鞋外侧', right_inner: '右鞋内侧' };
const shoeSideKey = (shoe: LaceShoeInstance, side: LaceAnatomicalSide): LaceShoeSideKey => `${shoe}_${side === 'lateral' ? 'outer' : 'inner'}`;
const physicalHoleKey = (hole: Pick<LacePhysicalHole, 'shoe' | 'side' | 'id'>): string => `${hole.shoe}:${hole.side}:${hole.id}`;

function isLaceHoleBudget(value: unknown): value is LaceHoleBudget {
  if (!value || typeof value !== 'object') return false;
  const item = value as Record<string, unknown>;
  const id = (value: unknown) => typeof value === 'string' && /^[\w:.-]{1,100}$/.test(value);
  const location = (value: Record<string, unknown>) => ['left', 'right'].includes(String(value.shoe)) && ['lateral', 'medial'].includes(String(value.side));
  return item.version === 1 && item.maxPerShoeSide === MAX_NEW_LACE_HOLES_PER_SHOE_SIDE && item.review === 'image-review-required'
    && Array.isArray(item.holes) && item.holes.length <= 400 && item.holes.every(value => {
      if (!value || typeof value !== 'object') return false;
      const hole = value as Record<string, unknown>;
      return id(hole.id) && location(hole) && ['original', 'new'].includes(String(hole.origin)) && ['planned', 'target-visible'].includes(String(hole.evidence));
    })
    && Array.isArray(item.allocations) && item.allocations.length <= 200 && item.allocations.every(value => {
      if (!value || typeof value !== 'object') return false;
      const allocation = value as Record<string, unknown>;
      return id(allocation.anchorId) && location(allocation) && Array.isArray(allocation.holeIds) && allocation.holeIds.length <= 100 && allocation.holeIds.every(id)
        && Number.isSafeInteger(allocation.reservedNewHoles) && Number(allocation.reservedNewHoles) >= 0 && Number(allocation.reservedNewHoles) <= 100;
    });
}

/** Count the complete physical design, not a view. Original holes contribute zero. */
export function countLaceNewHoles(contract?: Pick<LaceAttachmentContract, 'holeBudget'|'originalMethod'>): Record<LaceShoeSideKey, LaceHoleCount> | undefined {
  if (!isLaceHoleBudget(contract?.holeBudget)) return undefined;
  const budget = contract.holeBudget;
  const counts: Record<LaceShoeSideKey, {newHoles:number;reservedNewHoles:number;maximumNewHoles:number}> = {
    left_outer: { newHoles: 0, reservedNewHoles: 0, maximumNewHoles: 0 }, left_inner: { newHoles: 0, reservedNewHoles: 0, maximumNewHoles: 0 },
    right_outer: { newHoles: 0, reservedNewHoles: 0, maximumNewHoles: 0 }, right_inner: { newHoles: 0, reservedNewHoles: 0, maximumNewHoles: 0 },
  };
  const seen = new Set<string>();
  for (const hole of budget.holes) {
    const key = physicalHoleKey(hole);
    if (hole.origin === 'new' && !seen.has(key)) { counts[shoeSideKey(hole.shoe, hole.side)].newHoles++; seen.add(key); }
  }
  for (const allocation of budget.allocations) counts[shoeSideKey(allocation.shoe, allocation.side)].reservedNewHoles += allocation.reservedNewHoles;
  for (const value of Object.values(counts)) value.maximumNewHoles = value.newHoles + value.reservedNewHoles;
  if(isOriginalLaceMethod(contract?.originalMethod)&&contract.originalMethod.layout==='conditional-support-groups')return Object.fromEntries(Object.entries(counts).map(([key,value])=>[key,{...value,newHoles:'unknown'}])) as Record<LaceShoeSideKey,LaceHoleCount>;
  return counts;
}

function laceHoleBudgetIssues(contract: LaceAttachmentContract): string[] {
  const conditional=isOriginalLaceMethod(contract.originalMethod)&&contract.originalMethod.layout==='conditional-support-groups';
  const budget = contract.holeBudget;
  if (!budget) {
    if (contract.treatment !== 'new-eyelets') return [];
    // Individual new metal eyelets each require a penetration. Uncounted groups
    // remain unknown: never manufacture a count of one from a legacy group.
    return (['lateral', 'medial'] as const).flatMap(side => {
      const minimum = new Set(contract.anchors.filter(anchor => anchor.side === side && anchor.scope === 'individual-visible-anchor' && ['reinforced-metal-eyelet','reinforced-cord-hole'].includes(anchor.kind)).map(anchor => anchor.id)).size;
      return minimum > MAX_NEW_LACE_HOLES_PER_SHOE_SIDE ? [`旧合同${side === 'lateral' ? '外侧' : '内侧'}已明确${minimum}个独立新增孔位，至少需要${minimum}个新孔，超过每鞋每侧最多5个的设计上限；不能以缺少预算字段免计。`] : [];
    });
  }
  if (!isLaceHoleBudget(budget)) return ['新增孔预算结构无效；每鞋每侧上限必须为5。'];
  const issues: string[] = [];
  const holes = new Map<string, LacePhysicalHole>();
  for (const hole of budget.holes) {
    const key = physicalHoleKey(hole);
    if (holes.has(key) && holes.get(key)?.origin !== hole.origin) issues.push('同一实体孔 ID 不能同时声明为原孔与新增孔。');
    if (hole.origin === 'original' && hole.evidence !== 'target-visible') issues.push('原孔必须有目标原图证据，不能把计划新增孔标成原孔来免计。');
    holes.set(key, hole);
  }
  const used = new Set<string>();
  const allocated = new Set<string>();
  const replacement = contract.mode === 'existing-hole-replacement';
  for (const allocation of budget.allocations) {
    const anchor = contract.anchors.find(item => item.id === allocation.anchorId);
    const instance = `${allocation.shoe}:${allocation.anchorId}`;
    if (allocated.has(instance)) issues.push('同一鞋的同一锚点只能分配一次安装预算，视图不能重复建账。');
    allocated.add(instance);
    if (!anchor || anchor.side !== allocation.side) issues.push('安装预算必须引用同一鞋侧的实际锚点。');
    for (const id of allocation.holeIds) {
      const key = physicalHoleKey({ ...allocation, id });
      if (!holes.has(key)) issues.push('锚点引用了不存在或属于其他鞋侧的实体孔。');
      used.add(key);
    }
    const newHoles = new Set(allocation.holeIds.filter(id => holes.get(physicalHoleKey({ ...allocation, id }))?.origin === 'new')).size;
    if (!replacement && newHoles + allocation.reservedNewHoles === 0) issues.push('新增连接锚点的穿透数未知不能记0；须逐孔记录或保留正数安装额度，且可见承接必须真实存在。');
    if (contract.treatment === 'new-eyelets' && newHoles < 1 && !conditional) issues.push('新增固定孔必须引用至少一个明确的新增实体孔。');
    if (replacement && (newHoles || allocation.reservedNewHoles)) issues.push('原孔换规格不允许新增孔或预留打孔额度。');
  }
  for (const anchor of contract.anchors) {
    if (!replacement && anchor.scope !== 'individual-visible-anchor' && !conditional) issues.push('有计数的外层设计必须逐个列明离散锚点，不能把无限锚点组当作一个孔。');
    for (const shoe of ['left', 'right']) if (!allocated.has(`${shoe}:${anchor.id}`)) issues.push('同源左右鞋必须分别列明每个锚点的预算，不能在镜像时重置或漏记。');
  }
  if (!replacement) {
    const pairs = new Map<string, LaceAnchorContract[]>();
    for (const anchor of contract.anchors) {
      if (!anchor.pairId) { issues.push('有预算的新外层锚点必须记录同一只鞋鞋舌两侧的配对ID。'); continue; }
      pairs.set(anchor.pairId, [...(pairs.get(anchor.pairId) ?? []), anchor]);
    }
    for (const pair of pairs.values()) if (pair.length !== 2 || new Set(pair.map(anchor => anchor.side)).size !== 2 || new Set(pair.map(anchor => anchor.station)).size !== 1) issues.push('同鞋每对锚点须有一个外侧与一个内侧、同一功能站位；不能用左右脚镜像冒充鞋舌两侧配对。');
  }
  if ([...holes.keys()].some(key => !used.has(key))) issues.push('每个实体孔必须服务已声明的连接锚点，不得增加闲置孔。');
  const counts = countLaceNewHoles(contract)!;
  for (const [key, count] of Object.entries(counts)) if (count.maximumNewHoles > MAX_NEW_LACE_HOLES_PER_SHOE_SIDE) issues.push(`${shoeSideLabels[key as LaceShoeSideKey]}新增孔计划与安装预留共${count.maximumNewHoles}个，超过每鞋每侧最多5个的设计上限。`);
  return [...new Set(issues)];
}

export function laceHoleBudgetSummary(contract?: LaceAttachmentContract): LaceHoleBudgetSummary {
  const common = { limit: MAX_NEW_LACE_HOLES_PER_SHOE_SIDE, imageReview: 'required' as const };
  if (!contract?.holeBudget) {
    const issues = contract && isLaceAttachmentContract(contract) ? laceHoleBudgetIssues(contract) : [];
    return { ...common, status: issues.length ? 'invalid' : 'uncounted', issues: issues.length ? issues : ['未保存逐孔预算；不能视为0孔或已核验合格。'] };
  }
  if (!isLaceAttachmentContract(contract)) return { ...common, status: 'invalid', perSide: countLaceNewHoles(contract), issues: ['连接合同或孔预算字段无效，不能据此通过计数。'] };
  const issues = laceHoleBudgetIssues(contract);
  return { ...common, status: issues.length ? 'invalid' : isOriginalLaceMethod(contract.originalMethod)&&contract.originalMethod.layout==='conditional-support-groups'?'conditional':'bounded', perSide: countLaceNewHoles(contract), issues };
}

export const laceHoleBudgetGlobalPrompt = `LACE_HOLE_BUDGET_V1 maxPerShoeSide=5：每只鞋的每个解剖侧面新增穿透孔最多5个，左外、左内、右外、右内分别累计；5是用户设计上限，不是必须打满的目标，也不是结构安全证明。所有新增鞋眼、小环、挂环与固定点合并计数；原有孔不计，同一实体孔在多个视图中仍用同一ID且只计一次；一个环若需两个新穿透孔必须计2，不能按环数计1。可见连接件不等于穿孔数；隐藏背面未知不得记0，可以保留明确的最大安装额度，但预留不是照片事实，不强迫打出预留的孔，实际需更多时减少站位或重做方案，不能突破5。先确定鞋身整体构成与主辅关系，尊重用户明确选择鞋带主角；再确定鞋带需要补足或呼应的空域、造型与连续路线，最后只设路线必需锚点，不能先排固定孔再拉带。仅对已选择的独立跨舌外层方案：每段外层绳必须有独立可见承接与连续归属，不能借原Quicklace导向件、悬空贴附或沿同侧骨架顶谷描M；在获准实体补强边缘逐站安排，每个所选补强臂一站，可前低后高形成单列，不把一臂上下折点成双串线。采用新增穿透支撑的跨舌外层，同一鞋鞋舌内外两侧按功能站位配对承接，每对均核对各自真实支撑，不硬复制不同内外侧坐标；此配对与左右脚镜像是两层独立关系。原孔整条换带、原孔前后双结、无新增穿透的包绕、挂饰或原无带状态不强套新增孔配对模板；各自按已选可执行合同处理，不因这段文字新增部件。原Quicklace／快速闭合系统A完整保留；普通可拆鞋带仍可按明确选择整条换规格。背面安装由用户实施，不阻止合理概念，但不能免除可见锚点。视图只引用已批准锚点与实体孔ID，不增加新额度、不重置预算；旧母版若已知超过5须先请求修正母版，不在派生图静默删孔或声称通过。生成图必须人工逐鞋逐侧核对实际新增孔、承接、原闭合和连续绳路；预算通过不等于图片通过或生产放行。`;

export function laceHoleBudgetPrompt(contract?: LaceAttachmentContract): string {
  const summary = laceHoleBudgetSummary(contract);
  if (summary.status === 'uncounted') return `${laceHoleBudgetGlobalPrompt}\n计数状态=uncounted：旧稿或此请求未保存逐孔预算，不推断已知孔数，不自动改写批准图。新增设计必须在上述总上限内先逐个落位并计数，不能把旧锚点组展开为无限孔；旧稿迁移仅保持真实可见状态，待人工核对，不能标为已核验。`;
  if (summary.status === 'invalid') return `${laceHoleBudgetGlobalPrompt}\n计数状态=invalid：${summary.issues.join(' ')} 不执行此超限或不完整连接方案。`;
  if(summary.status==='conditional')return `${laceHoleBudgetGlobalPrompt}\n计数状态=conditional / not-measured：实际新孔数量unknown，内外支撑组不是两个孔。每只鞋每侧只预留最多5个穿透额度，不要求打满；同鞋两侧依原支撑对应。成图逐孔核对，不能标为已验证安装。`;
  const counts = Object.entries(summary.perSide!).map(([key, value]) => `${shoeSideLabels[key as LaceShoeSideKey]}：计划／记录新增${value.newHoles}＋未定安装最多预留${value.reservedNewHoles}＝最多${value.maximumNewHoles}/5`).join('；');
  const holes = contract!.holeBudget!.holes.map(hole => `${hole.shoe}:${hole.side}:${hole.id}=${hole.origin === 'new' ? '新增' : '原孔'}(${hole.evidence === 'planned' ? '设计计划，非照片观测' : '目标可见记录，待人工复核'})`).join('；');
  const allocations = contract!.holeBudget!.allocations.map(item => `${item.shoe}:${item.side}:${item.anchorId}→[${item.holeIds.join(',')}]，安装预留最多${item.reservedNewHoles}`).join('；');
  return `${laceHoleBudgetGlobalPrompt}\n计数状态=bounded（仅计划额度受限，成图待核对）：${counts}。实体孔ID：${holes || '暂无明确新穿透孔；安装未知已计入预留'}。锚点分配：${allocations}。`;
}

function buildDefaultHoleBudget(treatment: LaceAttachmentContract['treatment'], anchors: LaceAnchorContract[]): LaceHoleBudget | undefined {
  const replacement = treatment === 'replace-gauge';
  if (!replacement && anchors.some(anchor => anchor.scope !== 'individual-visible-anchor')) return undefined;
  const holes: LacePhysicalHole[] = [];
  const allocations: LaceHoleAllocation[] = [];
  for (const shoe of ['left', 'right'] as const) for (const anchor of anchors) {
    const holeIds = treatment === 'new-eyelets' ? [`${anchor.id}-penetration-1`] : [];
    for (const id of holeIds) holes.push({ id, shoe, side: anchor.side, origin: 'new', evidence: 'planned' });
    allocations.push({ anchorId: anchor.id, shoe, side: anchor.side, holeIds, reservedNewHoles: replacement || treatment === 'new-eyelets' ? 0 : 2 });
  }
  return { version: 1, maxPerShoeSide: MAX_NEW_LACE_HOLES_PER_SHOE_SIDE, review: 'image-review-required', holes, allocations };
}

function isLaceAttachmentContract(value: unknown): value is LaceAttachmentContract {
  if (!value || typeof value !== 'object') return false;
  const item = value as Record<string, unknown>;
  const oneOf = (value: unknown, choices: string[]) => typeof value === 'string' && choices.includes(value);
  const identifier = (value: unknown) => typeof value === 'string' && /^[\w:.-]{1,100}$/.test(value);
  if (item.version !== 1 || !oneOf(item.treatment, Object.keys(attachmentKinds))
    || !oneOf(item.mode, Object.values(attachmentModes)) || !oneOf(item.role, ['preserved', 'support', 'primary'])
    || typeof item.authorized !== 'boolean' || !oneOf(item.originalSystem, ['ordinary', 'quicklace', 'dial', 'none', 'unknown'])
    || !oneOf(item.originalClosure, ['preserved', 'ordinary-whole-replacement'])
    || !oneOf(item.newHoles, ['none', 'not-specified-by-loop-appearance', 'localized-reinforced-only'])
    || !Array.isArray(item.sourceIds) || item.sourceIds.length > 30 || !item.sourceIds.every(identifier)
    || !Array.isArray(item.anchors) || item.anchors.length > 100
    || item.holeBudget !== undefined && !isLaceHoleBudget(item.holeBudget)
    || item.originalMethod!==undefined&&!isOriginalLaceMethod(item.originalMethod)) return false;
  if(item.fixing!==undefined){
    const fixing=item.fixing as LaceAttachmentContract['fixing'];
    if(!fixing || fixing.version!==1 || fixing.kind!=='black-cord-loop' || fixing.lacePassage!=='loop-only'
      || !Array.isArray(fixing.loops) || fixing.loops.length>100 || !fixing.loops.every(loop=>loop && identifier(loop.anchorId) && identifier(loop.loopId) && loop.color==='black'))return false;
  }
  if (!item.anchors.every(value => {
    if (!value || typeof value !== 'object') return false;
    const anchor = value as Record<string, unknown>;
    return identifier(anchor.id) && oneOf(anchor.kind, [...Object.values(attachmentKinds), 'reinforced-metal-eyelet'])
      && oneOf(anchor.support, ['original-eyelet', 'solid-reinforcement', 'closed-panel', 'bare-mesh', 'brand', 'sole', 'original-quick-guide'])
      && oneOf(anchor.position, ['original-hole', 'upper-outer-edge', 'reinforcement-edge-station', 'panel-interior', 'low-cage-turn'])
      && oneOf(anchor.side, ['lateral', 'medial']) && oneOf(anchor.evidence, ['target-visible', 'target-check-required'])
      && oneOf(anchor.scope, ['visible-support-group', 'individual-visible-anchor'])
      && (anchor.station === undefined || oneOf(anchor.station, ['front', 'mid-front', 'mid', 'mid-rear', 'rear']))
      && (anchor.pairId === undefined || identifier(anchor.pairId));
  })) return false;
  if (!item.path || typeof item.path !== 'object' || !item.installation || typeof item.installation !== 'object') return false;
  const path = item.path as Record<string, unknown>;
  const installation = item.installation as Record<string, unknown>;
  return oneOf(path.topology, ['original-eyelet-route', 'cross-tongue-overlay', 'independent-overlay-route', 'same-side-cage-trace'])
    && Array.isArray(path.orderedAnchorIds) && path.orderedAnchorIds.length <= 200 && path.orderedAnchorIds.every(identifier)
    && oneOf(path.independentEntity, ['replacement-A', 'overlay-B']) && path.colorContinuity === 'whole-single-color'
    && oneOf(path.gauge, ['same-spec', 'changed-compatible-spec', 'coarse-round-cord'])
    && oneOf(path.hiddenRouting, ['unresolved-do-not-invent', 'source-visible-only'])
    && oneOf(path.termination, ['original-visible-only', 'unresolved-do-not-invent', 'independent-visible-only'])
    && (path.visualShape === undefined || oneOf(path.visualShape, ['open-diagonal', 'crossed-fan', 'long-span-z', 'single-bridge', 'continuous-return-arcs']))
    && installation.backsideFixation === 'user-to-resolve' && installation.durability === 'unverified' && installation.output === 'concept-only';
}

/** Read persisted/API data without turning malformed or unapproved data into a new action. */
export function parseLaceAttachmentContract(value: unknown): LaceAttachmentContract | undefined {
  if (!isLaceAttachmentContract(value) || !validateLaceAttachmentContract(value).valid) return undefined;
  return buildLaceAttachmentContract(value.treatment, value.role, {
    originalSystem: value.originalSystem, sourceIds: value.sourceIds, anchors: value.anchors,
    path: value.path, authorized: value.authorized, holeBudget: value.holeBudget, fixing:value.fixing,originalMethod:value.originalMethod,
  });
}

/** Conditional placement from original-hole rows, never the amount of painted body surface. */
export function approvedOuterLaceStations(originalHoleRows?: number): NonNullable<LaceAnchorContract['station']>[] {
  if (Number.isInteger(originalHoleRows) && originalHoleRows! >= 4 && originalHoleRows! <= 5)
    return originalHoleRows === 4 ? ['front','rear'] : ['front','mid','rear'];
  // The approved photo supplies a four-station proposal when the count is unknown.
  // Each station still requires actual support in the target photograph.
  return ['front','mid-front','mid-rear','rear'];
}

/** Restore V4.29's two runs joined at the front, rather than a row-by-row zipper. */
export function frontReturnLaceRoute(anchors: readonly LaceAnchorContract[]): string[] {
  const stationOrder: NonNullable<LaceAnchorContract['station']>[] = ['front','mid-front','mid','mid-rear','rear'];
  const stations = stationOrder.filter(station => anchors.some(anchor => anchor.station === station));
  const visit = (station: LaceAnchorContract['station'], side: LaceAnatomicalSide) => {
    const anchor = anchors.find(item => item.station === station && item.side === side);
    if (!anchor) throw new Error('前端回弯路线缺少成对的新孔固定环。');
    return anchor.id;
  };
  return [...stations].reverse().map((station,index) => visit(station,index % 2 ? 'medial' : 'lateral'))
    .concat(stations.map((station,index) => visit(station,(stations.length - 1 - index) % 2 ? 'lateral' : 'medial')));
}

/** Selected treatment is the action authority; source IDs only document its visual evidence. */
export function buildLaceAttachmentContract(treatment: LaceTreatment, role: LaceVisualRole = 'support', options: LaceAttachmentOptions = {}): LaceAttachmentContract | undefined {
  const mode = attachmentModes[treatment];
  if (!mode) return undefined;
  const selected = treatment as LaceAttachmentContract['treatment'];
  const replacement = selected === 'replace-gauge';
  const anchors: LaceAnchorContract[] = options.anchors?.map(anchor => ({ ...anchor })) ?? (replacement ? (['lateral', 'medial'] as const).map(side => ({
    id: `${side}-visible-supports`, kind: attachmentKinds[selected], support: 'original-eyelet' as const,
    position: 'original-hole' as const, side, evidence: 'target-check-required' as const, scope: 'visible-support-group' as const,
  })) : (selected === 'new-eyelets' ? options.approvedPhotoRoute ? approvedOuterLaceStations(options.originalHoleRows) : options.path?.visualShape==='continuous-return-arcs'?['front','rear'] as const:options.blackCordFixing?['front','mid-front','mid-rear','rear'] as const:['mid-front','mid-rear'] as const : ['front', 'rear'] as const).flatMap(station => (['lateral', 'medial'] as const).map(side => ({
    id: `${side}-${station}-station`, kind: selected === 'new-eyelets' && options.metalEyelets ? 'reinforced-metal-eyelet' as const : attachmentKinds[selected],
    support: replacement ? 'original-eyelet' : selected === 'new-eyelets' ? 'closed-panel' : 'solid-reinforcement',
    position: 'reinforcement-edge-station' as const,
    side, station, pairId: `${station}-pair`, evidence: 'target-check-required', scope: 'individual-visible-anchor',
  }))));
  // parse passes an explicit undefined to retain old uncounted contracts unchanged.
  const budget = Object.prototype.hasOwnProperty.call(options, 'holeBudget') ? options.holeBudget : buildDefaultHoleBudget(selected, anchors);
  const fixing=Object.prototype.hasOwnProperty.call(options,'fixing')?options.fixing:selected==='new-eyelets' && options.blackCordFixing
    ? {version:1 as const,kind:'black-cord-loop' as const,lacePassage:'loop-only' as const,loops:anchors.map(anchor=>({anchorId:anchor.id,loopId:`${anchor.id}:black-loop`,color:'black' as const}))}:undefined;
  return {
    version: 1, treatment: selected, mode, role, authorized: options.authorized ?? true,
    ...(options.originalMethod?{originalMethod:{...options.originalMethod}}:{}),
    ...(fixing?{fixing:{...fixing,loops:fixing.loops.map(loop=>({...loop}))}}:{}),
    sourceIds: [...(options.sourceIds ?? [])], originalSystem: options.originalSystem ?? 'unknown',
    originalClosure: replacement ? 'ordinary-whole-replacement' : 'preserved', anchors,
    path: {
      topology: replacement ? 'original-eyelet-route' : 'cross-tongue-overlay',
      independentEntity: replacement ? 'replacement-A' : 'overlay-B', colorContinuity: 'whole-single-color',
      gauge: replacement ? 'changed-compatible-spec' : 'coarse-round-cord',
      hiddenRouting: 'unresolved-do-not-invent', termination: replacement ? 'original-visible-only' : 'unresolved-do-not-invent',
      ...options.path, orderedAnchorIds: [...(selected === 'new-eyelets' && options.approvedPhotoRoute
        ? frontReturnLaceRoute(anchors) : options.path?.orderedAnchorIds ?? anchors.map(anchor => anchor.id))],
    },
    newHoles: replacement ? 'none' : selected === 'new-eyelets' ? 'localized-reinforced-only' : 'not-specified-by-loop-appearance',
    ...(budget ? { holeBudget: { ...budget, holes: budget.holes.map(hole => ({ ...hole })), allocations: budget.allocations.map(item => ({ ...item, holeIds: [...item.holeIds] })) } } : {}),
    installation: { backsideFixation: 'user-to-resolve', durability: 'unverified', output: 'concept-only' },
  };
}

/** Validates the drawing contract, never physical strength or an image's actual compliance. */
export function validateLaceAttachmentContract(value: unknown): { valid: boolean; issues: string[]; unresolved: string[]; productionReady: false } {
  if (!isLaceAttachmentContract(value)) return { valid: false, issues: ['连接合同结构或字段无效，不能据此新增鞋带动作。'], unresolved: [], productionReady: false };
  const contract = value;
  const issues: string[] = [];
  if(contract.originalMethod){
    if(contract.treatment!=='new-eyelets'||!contract.fixing||contract.originalClosure!=='preserved')issues.push('最早固定细绳方法必须保留原闭合并用独立黑绳环承接新增B。');
    const conditional=contract.originalMethod.layout==='conditional-support-groups';
    if(contract.path.visualShape!==undefined||contract.path.hiddenRouting!=='source-visible-only')issues.push('原D方法不强制通用造型或隐藏回程。');
    if(contract.anchors.some(a=>a.kind!==(contract.originalMethod!.holeEdge==='cord-hole'?'reinforced-cord-hole':'reinforced-metal-eyelet')))issues.push('新增孔缘与明确选定方法不一致。');
    if(conditional&&(contract.anchors.length!==2||contract.anchors.some(a=>a.scope!=='visible-support-group'||a.evidence!=='target-check-required'||a.station!==undefined)||contract.holeBudget?.holes.length||contract.holeBudget?.allocations.some(a=>a.holeIds.length||a.reservedNewHoles!==5)))issues.push('条件支撑组须明确未测量、每侧最多5的预留，不得虚构孔数或混入实体孔。');
  }
  const unresolved = ['背面固定方法、孔径边距、内衬保护、承力和耐磨由用户实施并实物核验；不阻止合理概念设计。'];
  const replacement = contract.mode === 'existing-hole-replacement';
  if (contract.version !== 1 || attachmentModes[contract.treatment] !== contract.mode) issues.push('动作与连接件模式不一致。');
  if (!contract.authorized) issues.push('本稿尚未授权此鞋带动作；参考来源本身不能授权。');
  if(contract.fixing){
    const loops=contract.fixing.loops;
    if(contract.treatment!=='new-eyelets' || loops.length!==contract.anchors.length
      || new Set(loops.map(loop=>loop.loopId)).size!==loops.length
      || new Set(loops.map(loop=>loop.anchorId)).size!==loops.length
      || loops.some(loop=>!contract.anchors.some(anchor=>anchor.id===loop.anchorId)))issues.push('新增孔必须逐锚点绑定独立小黑绳固定环，粗带只穿环。');
  }
  if (contract.role === 'preserved') issues.push('保持原样角色不能附加换规格、环件或新孔动作。');
  if (replacement && !['ordinary', 'unknown'].includes(contract.originalSystem)) issues.push('原孔整条换规格仅限普通可拆鞋带，不能替换 Quicklace、旋钮或无鞋带系统。');
  if (replacement && contract.originalClosure !== 'ordinary-whole-replacement' || !replacement && contract.originalClosure !== 'preserved') issues.push('原闭合系统保留状态与动作不一致。');
  if (!replacement && contract.originalSystem === 'none') issues.push('无鞋带鞋不能凭此合同补造闭合系统。');
  if (contract.originalSystem === 'unknown') unresolved.push('目标原鞋闭合类型须在原图核对；未知不等于已确认普通鞋带。');
  if (contract.anchors.length < 2) issues.push('缺少可追踪的两侧锚点关系。');
  const ids = new Set<string>();
  for (const anchor of contract.anchors) {
    if (!anchor.id || ids.has(anchor.id)) issues.push('锚点 ID 缺失或重复。');
    ids.add(anchor.id);
    if (contract.treatment === 'new-eyelets' ? !['reinforced-cord-hole','reinforced-metal-eyelet'].includes(anchor.kind) : anchor.kind !== attachmentKinds[contract.treatment]) issues.push('连接件类型不能在拉绳孔、小软环、独立挂环和金属眼扣之间静默替换。');
    if (['bare-mesh', 'brand', 'sole', 'original-quick-guide'].includes(anchor.support)) issues.push('不可把裸网布、品牌、鞋底或原快速导向件作为新增承力锚点。');
    if (anchor.position === 'low-cage-turn') issues.push('不能把骨架同侧高低折点串成描边路线。');
    if (replacement && (anchor.support !== 'original-eyelet' || anchor.position !== 'original-hole')) issues.push('换规格整条替换只能复用原孔。');
    if (!replacement && !['solid-reinforcement', 'closed-panel'].includes(anchor.support)) issues.push('外层连接件必须落在原有实体补强或闭合裁片。');
    if (['external-loops', 'external-hangers'].includes(contract.treatment) && !['upper-outer-edge', 'reinforcement-edge-station'].includes(anchor.position)) issues.push('小环／挂环应承接实体补强边缘独立站位，可前低后高单列排列，不能扩散成同臂上下双点描边。');
    if (anchor.evidence === 'target-check-required') unresolved.push(`锚点 ${anchor.id} 是目标原图待核对的条件设计落位，不代表已确认孔数、安装方式或精确位置。`);
  }
  const route = contract.path.orderedAnchorIds;
  if (route.length < 2 || route.some(id => !ids.has(id))) issues.push('独立路径必须按顺序引用实际定义的锚点。');
  if (contract.anchors.some(anchor => !route.includes(anchor.id))) issues.push('每个新增锚点必须服务已选路径，不得增加闲置孔或环。');
  if (replacement && (contract.path.topology !== 'original-eyelet-route' || contract.path.independentEntity !== 'replacement-A')) issues.push('整条替换必须沿原鞋眼路径，不新增第二套绳。');
  if (!replacement) {
    const sides = route.map(id => contract.anchors.find(anchor => anchor.id === id)?.side);
    const smallAttachments = ['external-loops', 'external-hangers'].includes(contract.treatment);
    if (smallAttachments && (contract.path.topology !== 'cross-tongue-overlay' || !sides.some((side, index) => index > 0 && side && sides[index - 1] && side !== sides[index - 1]))) issues.push('本小环／挂环覆层带须有跨鞋舌的独立两侧路线，不能只做同侧骨架描边。');
    if (contract.holeBudget && contract.path.topology === 'cross-tongue-overlay' && sides.some((side, index) => index > 0 && side === sides[index - 1])) issues.push('有计数的跨鞋舌路线必须逐段在内外侧交替承接，不能先串完同侧站位再跨侧一次冒充配对路线。');
    if (!smallAttachments && !['cross-tongue-overlay', 'independent-overlay-route'].includes(contract.path.topology)) issues.push('加固孔覆层带须有独立完整路线，不能伪装成原带换色或同侧骨架描边。');
    if (contract.path.independentEntity !== 'overlay-B') issues.push('外层 B 必须与原闭合 A 分离，不能把原快速鞋带换成粗绳。');
  }
  if (contract.path.colorContinuity !== 'whole-single-color') issues.push('每条新带必须整条单色，不能按横档交替颜色。');
  if (replacement && contract.newHoles !== 'none' || contract.treatment === 'new-eyelets' && contract.newHoles !== 'localized-reinforced-only' || ['external-loops', 'external-hangers'].includes(contract.treatment) && contract.newHoles !== 'not-specified-by-loop-appearance') issues.push('原孔替换、小环固定和新增固定孔的打孔语义不能混同。');
  if (contract.path.hiddenRouting === 'unresolved-do-not-invent' || contract.path.termination === 'unresolved-do-not-invent') unresolved.push('遮挡绳路、端头及收尾待确认，不凭空补画蝴蝶结或前后双结。');
  if (contract.installation.backsideFixation !== 'user-to-resolve' || contract.installation.durability !== 'unverified' || contract.installation.output !== 'concept-only') issues.push('照片合同不能声称背面固定、耐用性或生产放行已验证。');
  issues.push(...laceHoleBudgetIssues(contract));
  if (!contract.holeBudget) unresolved.push('旧合同未保存逐孔预算，计数状态为uncounted；未知不能视为0孔，必须执行每鞋每侧新增孔最多5个并人工核对。');
  else unresolved.push('孔数与安装额度仅为设计计划，生成图实际孔数、可见承接和每鞋每侧累计数量仍须人工核对。');
  return { valid: issues.length === 0, issues: [...new Set(issues)], unresolved, productionReady: false };
}

/** Sole new-request connection language; the photograph supplies appearance, never target coordinates. */
export function originalLaceMethodPrompt(contract:LaceAttachmentContract):string{
 if(!isOriginalLaceMethod(contract.originalMethod)||!validateLaceAttachmentContract(contract).valid)throw Error('原始固定细绳方法合同无效');
 const m=contract.originalMethod;
 return `ORIGINAL_D_LACE_METHOD_V4139 source=${m.sourceId}/${m.sha256}：${m.supportMaterial?`固定孔支撑材质=${m.supportMaterial==='leather'?'皮革':'合成革'}（本鞋独立确认，不取鞋身材料并集）；只在原鞋眼邻近该材质补强片布点，其他网面许可不转给孔下材料。`:''}原带A和原孔原穿法完整保留；新增一根完整单色外层B，只通过另有的细黑绳固定环，粗带不直接穿新增孔。固定细绳不是第三根跨脚背鞋带。${m.holeEdge==='cord-hole'?'使用相容皮面上的局部加固拉绳孔，不默认添加金属孔眼或金属扣。':'仅本次明确采用适配的金属孔眼护边，它仍只承接独立黑绳环，不代替黑环。'}${m.layout==='conditional-support-groups'?'内外两条支撑带是not-measured候选范围，不是两个实体孔或固定站数；实际孔数unknown。参照原始照片的孔→细固定绳→完整B连接关系，在目标原鞋眼邻近既有合格皮片内选择对应固定点，整双每鞋每侧新增穿透最多5，预留不是打满目标。':'只用本稿逐点确认的锚点和原有序链，不改其位置、数量及连接顺序。'}本鞋两解剖侧对应，孔不靠鞋底、原标、原孔或任意侧面转角。B在原带上方连续穿过实际黑环并独立收尾；每个采用的固定点都承接B，不留空环或孤立短绳。造型随本鞋及原图可见方法适配，不强制四站、固定前端回程、统一来去两腿或另一套新模板；不把原鞋眼改形。隐藏走线、背面固定及不可见端头保持未确认，不为露全它们移动孔、翻镜头或改结构。可见皮面支撑不足时整套新增孔、黑环与B同时取消，原闭合保留。成图须核对实际孔数、配对、支撑及单根连续性，合同不是实物验收。`;
}
export function laceAttachmentPrompt(contract: LaceAttachmentContract): string {
  if(contract.originalMethod)return `LACE_ATTACHMENT_V1 ${originalLaceMethodPrompt(contract)}\n${laceHoleBudgetPrompt(contract)}`;
  const checked = validateLaceAttachmentContract(contract);
  if (!checked.valid) return `LACE_ATTACHMENT_V1: 此连接方案不执行，保持原闭合并继续其余设计。原因：${checked.issues.join(' ')}\n${laceHoleBudgetPrompt(contract)}`;
  if(contract.fixing)return `LACE_ATTACHMENT_V1 BLACK_CORD_FIXING_V1：原孔、原闭合A的颜色／花色、完整穿法独立原样保留，不与B拼接。${contract.path.visualShape==='continuous-return-arcs'?'APPROVED_OUTER_ROUTE_V1：适用于有合格皮革／合成革支撑片的各鞋型，不限Dunk。新增金属孔只承接细黑绳固定环；完整单色外层B经过黑环连续大弧线折返，保留前端完整跨接与回弯，不能简化成常规短X、断绳段或独立装饰短环。按本鞋真实支撑片调整站位数量、间距和弧线尺度，四锚点只是Dunk实例，不是所有鞋的固定模板；内外侧分别按原图落位，不机械镜像。':''}逐站连接链=${contract.fixing.loops.map(loop=>`${loop.anchorId}新增孔→${loop.loopId}小黑绳环→外层粗鞋带B`).join('；')}。每个小黑绳穿过其新增孔并形成露出的小环，B只从小黑绳环中通过，绝不直接穿孔、不把黑绳环画成粗带自身回折或金属环。黑绳环是独立固定件，不计为第三根跨脚背鞋带。孔位沿原鞋眼邻近既有皮革/合成革闭合补强边缘，单列由前向后排列，避开原孔、接缝、原标、网布及鞋底；必须读目标原图，不移植参考坐标。内外侧配对=${contract.anchors.map(anchor=>`${anchor.id}/${anchor.side}/${anchor.station}/pair=${anchor.pairId}`).join('；')}。B有序路线=${contract.path.orderedAnchorIds.join('→')}，逐段跨脚背连接对侧黑绳环，A不改色不挪孔；每只鞋B完整连续并独立收尾。孔的金属护边仅按明确授权，不代替小黑绳环。背面收尾与承力仍待制作者落实，不改变可见裁片或新造鞋眼片。\n${laceHoleBudgetPrompt(contract)}`;
  const kindLabels: Record<LaceAnchorKind, string> = { 'existing-eyelet': '原鞋眼', 'soft-loop': '小型软 U 环', 'small-hanger': '独立小挂环', 'reinforced-cord-hole': '拉绳穿过的局部加固孔', 'reinforced-metal-eyelet': '局部加固金属眼扣' };
  const supportLabels: Partial<Record<LaceAnchorSupport, string>> = { 'original-eyelet': '原孔', 'solid-reinforcement': '可见实体补强', 'closed-panel': '可见闭合原裁片' };
  const replacement = contract.mode === 'existing-hole-replacement';
  const metalEyeletSelected = contract.anchors.some(anchor => anchor.kind === 'reinforced-metal-eyelet');
  const stations = { front: '前掌', 'mid-front': '前中段', mid: '中段', 'mid-rear': '后中段', rear: '靠鞋口后段' };
  const shapes = { 'open-diagonal': '顺主设计方向形成开放斜跨，从一侧前站跨鞋舌到对侧较后站，保留主视觉前的空域', 'crossed-fan': '跨鞋舌的宽交叉扇形绳段，用前后站距变化回应主形，不沿同侧补强边缘描线', 'long-span-z': '前后站间形成长跨度折返Z形，转折只发生在独立连接站，留出完整鞋身主视觉', 'single-bridge': '仅在选定的一对内外侧站位形成单桥跨舌，避免多加无用锚点', 'continuous-return-arcs':'完整外层带经黑环形成连续大弧线与前端跨接回弯，不简化为常规短X' };
  const anchors = contract.anchors.map(anchor => `${anchor.id}=${anchor.side === 'lateral' ? '外侧' : '内侧'}${anchor.station ? stations[anchor.station] : ''}${supportLabels[anchor.support]}${anchor.position === 'upper-outer-edge' ? '上端／外缘' : anchor.position === 'reinforcement-edge-station' ? '边缘单列站位（前低后高依原结构，不是同臂顶谷成双）' : anchor.position === 'original-hole' ? '原孔位' : '合格内部位置'}的${kindLabels[anchor.kind]}（${anchor.evidence === 'target-visible' ? '目标可见证据' : '目标原图待核对的条件落位'}；${anchor.scope === 'visible-support-group' ? '旧锚点组，未计数，不能无限展开' : '独立设计锚点，可见承接须核对'}；同鞋配对=${anchor.pairId || '未保存，不声称已对齐'}）`).join('；');
  return `LACE_ATTACHMENT_V1 mode=${contract.mode}; role=${contract.role}; originalSystem=${contract.originalSystem}; sources=${contract.sourceIds.join(',') || '本稿动作'}。${replacement ? '整条换规格 A：沿原孔原路线更换完整可采购单色绳，允许相容的粗细／宽度改变；原孔容量待核对，不扩孔、不加孔、不加外层 B。Quicklace／旋钮／无鞋带系统不能套用此动作。' : '原闭合 A 完整保持原图颜色、粗细、导向点、交叉、端头和锁扣；独立外层 B 不替换、不重排、不染原 Quicklace，也不借用其导向件承接新增拉力。'}
锚点合同：${anchors}。只在目标原图实际存在且已授权的实体支撑上落位；参考鞋不能证明本鞋有同样环件。${contract.newHoles === 'localized-reinforced-only' ? `新增孔优先作为整根辅助拉绳的少量固定点；沿原鞋眼邻近的既有闭合补强边缘成对设置，不在侧面空白、裸网或任意转角另排孔。${metalEyeletSelected ? '本稿计划局部金属眼扣，但仍须核对本鞋材料、孔边距和加固是否适配；不把金属件扩散到别的站位。' : '本稿使用非金属拉绳固定孔，不添加金属眼扣。'}不新造承载片。` : contract.newHoles === 'none' ? '只复用原孔，不新增孔或环件。' : '可见小环形态不等于新增金属孔；不强行打孔，不自动变成整排金属鞋眼。背面怎么固定留给用户实施。'}
路径合同：${contract.path.independentEntity}；${contract.path.orderedAnchorIds.join(' → ')}；${replacement ? '原孔连续穿系' : contract.path.topology === 'independent-overlay-route' ? '独立完整覆层路线，每段可追溯至 B 及其锚点，不冒充原闭合 A' : '独立跨鞋舌的大跨度可见绳段，与原细闭合绳分层；不是同侧 M 形骨架高低折点串线或贴边描线'}。${contract.path.visualShape ? `造型=${contract.path.visualShape}：${shapes[contract.path.visualShape]}。` : ''}这是有序离散站位的设计关系，不是臆造隐藏穿线路径；按目标视角遮挡展示，不能为看清另一侧或结头改变镜头。每条新带整条单色；${contract.path.gauge === 'changed-compatible-spec' ? '规格可改变但须能穿原孔' : contract.path.gauge === 'coarse-round-cord' ? '外层采用独立粗圆绳体量' : '保持原规格'}。未看见的端头、结法与背面不补造，绝不自动增加蝴蝶结或前后双结。
概念与实施分开：${checked.unresolved.join(' ')} 仅为概念效果图，未验证耐用性、闭合操作或生产安全。
${laceHoleBudgetPrompt(contract)}`;
}

export function migrateLaceTreatment(value: unknown): LaceTreatment {
  // Missing legacy settings can use the new default; an explicit keep-original choice must survive reload.
  return value === 'automatic' || explicitLaceTreatments.includes(value as typeof explicitLaceTreatments[number]) ? value as LaceTreatment : 'automatic';
}

export function buildBatchLaceTreatmentPlan(count: number, requested: LaceTreatment, randomIndex: (length: number) => number): LaceTreatment[] {
  const length = Math.max(0, Math.floor(count));
  if (requested !== 'automatic') return Array.from({ length }, () => requested);
  // New attachment families require a structure-led choice, not a global every-shoe quota.
  const pool = [...legacyAutomaticLaceTreatments];
  for (let end = pool.length - 1; end > 0; end--) {
    const index = Math.max(0, Math.min(end, randomIndex(end + 1)));
    [pool[end], pool[index]] = [pool[index], pool[end]];
  }
  return Array.from({ length }, (_, index) => pool[index % pool.length]);
}

export const lacePhysicalContract = `鞋带实体合同：先识别原鞋是否有普通可拆鞋带。无鞋带鞋、快速鞋带、钢索、锁扣和旋钮系统保持原样，不为自动多样化补造鞋带。保持原快速闭合不等于禁止独立获准的外层绳：只有明确选择小环、独立挂环或加固孔覆层动作时，才在已授权的可见实体支撑上设置独立外层 B；不得替换、重染或重排原 Quicklace A，不把外层拉力附加到原导向点。普通鞋带逐条编号 A／B；新增或替换的每条都是一根完整、可穿用的单色实体；偶尔可在材料适配并经色牢度试样后整根均匀染成一种颜色，不能分段染色；未被点名更换的原带 A 保持来源图已有颜色或现成花色，不把原有花色误判为假分段而重染。逐条锁定颜色、材质、粗细／宽度、长度、穿入穿出顺序和独立收尾。每根从第一物理端沿连续路径到第二端；交叉只表示上下遮挡，不是分叉或粘接。原孔共享仅适用于明确选择的双带共孔动作；前后分区不共享孔排，不能把投影交点误算分叉。允许两条颜色不同，但新增／替换的同一条从鞋眼交叉段到端头／结头必须连续同色；整根替换时横档、斜交、回折、入孔露出、结头和尾端全部替换为该根同一颜色，不能残留原白色交叉段后改称双带；白鞋眼／白小环不是白鞋带。禁止把一根连续鞋带按横档、前后段或露出位置涂成不同颜色，禁止渐变分段、断绳、悬空碎段、无出处端头和凭空消失的穿孔路径。前后分区必须是两条独立鞋带、各穿各的原孔并分别系结，不能伪装成一条分段变色的鞋带。
鞋舌、原鞋眼片／承载裁片的数量、轮廓、宽度、接缝和原孔位置锁定；不能延长、翻折或缝上新鞋眼片来容纳鞋带。不生成长条缝制织带承载层、新鞋面缝线或包覆裁片；不把原品牌条纹延长、抽出、翻折或缝成穿带环。获准独立小 U 环／挂环须视觉上是分离小件，不能与原鞋结构融合；隐藏安装由用户实施不等于允许改变可见原鞋结构。新增孔只在本稿明确选择新增孔动作、原图可核对的原有闭合裁片上按完整第二带路线定位，保留足够边距并避开接缝、Logo、保护部件、开放网布、薄软织物和接地底；局部加固或金属圆孔眼只服务该孔；独立小环／挂环按单列实体补强边缘站位、同鞋内外侧配对，只服务已选外层路线，不把小环统一画成金属孔，不借此增加新承载片或锁定系统。照片不能证明厚度、承力与内衬间隙，必须标为实物试样待确认，不能声称已可生产。
用户拒绝的组合：原白鞋带外下侧凭空繁生两排小圆孔／金属环、青橙细带形成无完整实体归属的小间距碎段交叉，不得复现。此限制针对该孔位与碎段组合；不一刀切禁止双鞋带、第二排孔或金属孔眼。允许保留原鞋带＋一条完整覆层鞋带，经原裁片上的明确加固孔穿行。每一段需能追溯至 A 或 B、对应孔位及独立端头；遮挡处标为待确认，不因侧图看不到结头就判定错误，也不得为展示结头而改变镜头或鞋舌。无法确认的隐藏路径、材料承力与固定位置只标为待确认，不编造。`;

export function laceTreatmentPrompt(treatment: LaceTreatment, context: 'master' | 'view' | 'revision' | 'brief' = 'master', attachmentContract?: LaceAttachmentContract): string {
  const preservedAttachment = parseLaceAttachmentContract(attachmentContract);
  const transferIdentity = preservedAttachment ? ` 已存连接状态=${preservedAttachment.mode}；连接件=${preservedAttachment.anchors.map(anchor => anchor.kind).join('／')}；路径=${preservedAttachment.path.topology}；既有站位=${preservedAttachment.anchors.map(anchor => `${anchor.id}:${anchor.side}:${anchor.station || '未存站位'}:pair=${anchor.pairId || '未存配对'}`).join('／')}；既有有序路径=${preservedAttachment.path.orderedAnchorIds.join('→')}；既有形态=${preservedAttachment.path.visualShape || '按已批准画面'}。这些字段只核对已批准画面，不授权新建、补孔或补出不可见绳路。` : '';
  if (context === 'view') return `LACE STATE TRANSFER: ${preservedAttachment?.path.visualShape==='continuous-return-arcs'?'保留当前母版可见的连续大弧线、前端跨接与回弯，不重排成常规短X；按目标原鞋可见内外侧支撑适配，不镜像原鞋结构。':''}${preservedAttachment?.fixing?'已存连接为新增孔→小黑绳环→外层带B；迁移母版实际可见的孔与黑环身份，B仍穿黑环，不改成直接穿孔，也不因遮挡补环。':''}鞋带是贯穿视角的独立实体，不等于内侧表面图案。只迁移已批准主图中真实可见的鞋带状态，保持 A／B 数量、整条颜色、材质、宽度、前后分区／覆层方式、孔位、交叉顺序和各自结头；按目标视角遮挡裁切，不能重新抽取动作、重新配色或增加新孔。主图修改或撤销后以当前主图为准；旧动作字段和未设计内侧原图不能把已确认的普通鞋带退回旧颜色／旧穿法。不存在或无法确认的变化不补造；不能因隐藏结头或路径不明而改色、换带或重排已批准状态。小软环、独立挂环、金属孔眼与原闭合保持各自身份，不可互换。${transferIdentity}连续实体核对：每根新增／替换带体完整连续、整根单色、恰有两个物理端，交叉是遮挡而非分叉；未更换原带保留原有花色。已批准的每鞋实体数量与身份不变，不把横档当独立鞋带，不为无带鞋或快速闭合另造普通鞋带。原快速闭合保持原样，已有获准独立外层与其分开。保留原裁片、品牌条、鞋眼承载片和孔；只映射母版已有且目标可见的固定方式，隐藏路径、结头及背面安装不猜造。概念图不证明实物承力或可生产。\n${laceHoleBudgetPrompt(attachmentContract)}`;
  if (context === 'revision') return `NAMED LACING REVISION: 只在本次要求明确点名修改鞋带、穿法、鞋眼或外层固定环时，按该要求调整当前稿对应局部；未点名的鞋带与全部其他设计保持 CURRENT_TARGET。不因这里列出可用模式就新增鞋带或打孔，新增孔必须被本次指令明确要求。保存的旧动作不能覆盖当前点名修改；若新请求与可见支撑或路径关系冲突，保留当前稿并标为待确认，不改未点名鞋带；仅背面固定或隐藏收尾未知不否决已点名的合理概念。${transferIdentity}${lacePhysicalContract}\n${laceHoleBudgetPrompt(attachmentContract)}\n本次只改新增带走线、孔位已获确认时，按CURRENT_TARGET保留全部已确认孔、孔眼、黑绳环的位置及数量，只重接同一根完整B。已有五个可见认可孔就保留五个，不按初始四站提案删孔或改位，不另加孔或减少固定点。中段若误接同侧相邻孔，重新接回跨脚背路线；末端若只剩孤立小环，接回同一根B的回程，不能另补一段短绳。新增B仍恰好一根、两个物理端，中途不新起绳头，不增减鞋带根数。原A、其他已认可走线及鞋身设计保持当前稿。此条仅约束已明确认可孔位的走线返修，不作为所有鞋通用五孔模板。`;
  const prompts: Record<Exclude<LaceTreatment, 'automatic'>, string> = {
    original: '鞋带设计=保持原样。普通鞋带的颜色、数量、粗细、穿孔路径和鞋眼全部保持原图，不主动替换原本已有的花色鞋带。',
    recolor: '鞋带设计=整条单色替换。仅将普通可拆织物鞋带换成同规格整色鞋带；偶尔可将适配的整根原带均匀染成一种颜色，但须另验色牢度。不分段染色，不改变数量、孔位和路线。',
    'replace-gauge': '鞋带设计=原孔整条换规格。仅普通可拆鞋带可换成能穿入原孔的完整单色现货粗绳或不同宽度鞋带；沿原孔原路线，不新增孔、不加第二带，不替换原 Quicklace。',
    'external-loops': '鞋带设计=原闭合保留＋小软环独立外层绳。先依据鞋身整体构成和本稿主辅关系确定外层绳的呼应路线，再在原有实体补强边缘选必要的独立小型软 U 环站位，承接跨鞋舌的完整粗圆绳 B；原 Quicklace A 保留，小环背面固定由用户实施，不自动画成新增金属孔。',
    'external-hangers': '鞋带设计=原闭合保留＋独立小挂环外层绳。先依据鞋身整体构成和本稿主辅关系确定外层绳的呼应路线，再在原有实体补强边缘选必要的独立小挂环站位，承接跨鞋舌的完整粗圆绳 B；与软 U 环、金属圆孔眼分别处理，不借原快速导向点固定。',
    'front-back': '鞋带设计=前后两根独立单色带，分别穿系收尾；只用互不重叠的原孔区段，详见实体计划。不把一根分段换色，不新增孔。',
    'double-existing': '鞋带设计=双鞋带共用原鞋孔。A／B 两条完整单色鞋带可分别选色，共用有足够容纳空间的原孔，各有独立路径、端头和结头；只使用原孔，不打新孔，不加金属件，不能用横档交替换色冒充两条鞋带。原孔无法容纳时回退整条替换。',
    'new-eyelets': '鞋带设计=原带 A 保留，另一根完整单色拉绳 B 穿过少量新增固定孔形成跨舌路线。孔位和孔缘形式只按本稿连接合同执行，不自行补孔、拼接短绳或添加金属件；无法找到目标鞋合格承接时保留原闭合，继续鞋身设计。',
    'forefoot-wrap': '鞋带设计=前掌完整覆层绕带。在鞋头之后的前掌上方，以第二条完整单色鞋带形成贴合的交叉／环绕；只用可确认且有空间的原鞋眼作为锚点，不打新孔。每段属于同一实体并有独立收尾，不悬空、不穿入鞋底，不新增独立硬质绑带、扣具或附件。无普通鞋带、快速系统、原孔不足或无法说明完整路径时取消该动作，保持原样，不要因此中断整稿。',
  };
  const contract = attachmentContract ?? buildLaceAttachmentContract(treatment);
  const mismatch = contract && contract.treatment !== treatment;
  const rejected = contract && !validateLaceAttachmentContract(contract).valid;
  const action = mismatch ? '鞋带动作与连接合同不一致，保持原闭合并继续其余设计。' : rejected ? '此连接方案不执行，保持原闭合并继续其余设计。' : contract?.fixing ? '鞋带设计=原带保留＋新增孔/小黑绳固定环/完整外层鞋带。粗带不直接穿孔。' : prompts[treatment === 'automatic' ? 'original' : treatment];
  const attachment = contract && !mismatch ? laceAttachmentPrompt(contract) : '';
  if (context === 'brief') return `${action}\n${attachment || '新增孔每鞋每侧≤5；原孔不计，多穿透逐孔计；同孔跨视图不重复计，未知不计0，成图待核对。'}`;
  const physical=contract?.fixing?lacePhysicalContract.replace('经原裁片上的明确加固孔穿行','经原裁片新增孔中的小黑绳环承接，粗带不直接穿孔'):lacePhysicalContract;
  return `${action}\n${treatment === 'original' || treatment === 'automatic' ? '原样动作优先：实体合同只用于核对，不授权修改原图已有鞋带。' : ''}${physical}${attachment ? `\n${attachment}` : `\n${laceHoleBudgetPrompt(contract)}`} 新主稿只取消确无合格可见支撑、触碰保护区或路径关系冲突的动作并继续其余设计；背面安装工程、隐藏端头或耐久未验证只标待实施，不因此删除合理概念。`;
}

export function laceTreatmentChangesSurface(treatment: LaceTreatment): boolean {
  return treatment !== 'original' && treatment !== 'automatic';
}

export function hasLaceTransfer(draft: { laceTreatment?: LaceTreatment; laceEdited?: boolean }): boolean {
  return Boolean(draft.laceEdited || laceTreatmentChangesSurface(draft.laceTreatment || 'original'));
}

export function instructionChangesLacing(instruction: string): boolean {
  const lacingContext = /鞋带|绑带|系带|穿带|鞋眼|粗绳|外层绳|lace/i.test(instruction);
  return instruction.split(/[，。；;\n]|并且|并|但|然后|同时/).some(clause => {
    if (/不要|不改|不动|无需|禁止|不增加|不调整|保持|保留|unchanged|preserve|keep/i.test(clause)) return false;
    const laceSubject = /鞋带|绑带|系带|穿带|鞋眼|粗绳|外层绳|lace/i.test(clause)
      || lacingContext && /小环|挂环|外层|第二条|两副|两条|前后分区/.test(clause);
    return laceSubject && /增加|新增|加一|加两|加第|换|改|重穿|重新|两副|双鞋带|前后|打孔|穿孔|恢复|还原|删除|减少|add|replac|recolor|remove/i.test(clause);
  });
}
