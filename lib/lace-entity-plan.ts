import { lacePairBinding } from './lace-pair-binding.ts';
import {
  explicitLaceTreatments, parseLaceAttachmentContract, validateLaceAttachmentContract,
  type LaceAttachmentContract, type LaceOriginalSystem, type LaceTreatment, type LaceVisualRole,
} from './lace-design.ts';

export type LaceEntityId = 'A' | 'B';
export type LaceZonePlan={totalPairs:number;frontPairs:number;evidence:'user-confirmed'};
export function validLaceZones(value:unknown):value is LaceZonePlan {
  if(!value || typeof value!=='object')return false;
  const v=value as LaceZonePlan;
  return v.evidence==='user-confirmed' && Number.isInteger(v.totalPairs) && v.totalPairs>=4 && v.totalPairs<=12
    && Number.isInteger(v.frontPairs) && v.frontPairs>=2 && v.frontPairs<=v.totalPairs-2;
}
export type LaceEntityAction = 'preserve' | 'whole-replace' | 'add';
export type LaceEntityVisit = { visitId: string; anchorId: string; viaLoopId?:string; pairId?: string; side: 'lateral' | 'medial' };
export type LaceEntitySegment = { segmentId: string; from: string; to: string };
export type LaceEntityRoute = {
  mode: 'source-unchanged' | 'original-route-only' | 'front-original-hole-zone' | 'rear-original-hole-zone'
    | 'shared-original-eyelets' | 'forefoot-original-eyelets' | 'attachment-ordered-route' | 'unresolved-overlay-route';
  evidence: 'source-only-check-required' | 'attachment-plan-not-photo-evidence';
  visits: LaceEntityVisit[];
  segments: LaceEntitySegment[];
  crossings: 'projection-only-not-junctions';
  originalRows?:number[];
};
export type LaceEntity = {
  laceId: LaceEntityId;
  kind: 'preserved-source-system' | 'single-lace';
  action: LaceEntityAction;
  color: { mode: 'source-unchanged' | 'whole-single-color'; binding: string; selectedColor?: string };
  // Preserving a rapid/dial/unknown system does not invent its internal cord count or ends.
  physicalEndCount: 2 | 'source-unchanged';
  ends: { endId: string; visibility: 'unknown-do-not-invent' }[];
  route: LaceEntityRoute;
};
export type LaceEntityPlan = {
  version: 1;
  treatment: LaceTreatment;
  originalSystem: LaceOriginalSystem;
  role: LaceVisualRole;
  entities: LaceEntity[];
  attachment?: LaceAttachmentContract;
  preserveOriginalA?: boolean;
  // Ordinal proposal, never a claim that the uploaded photo has six or seven rows.
  partition?: 'toe-first-three-then-remainder'|'confirmed-original-hole-zones';
  zones?: LaceZonePlan;
  structure: 'original-panels-seams-brand-and-eyelet-carriers-locked';
  output: 'concept-only';
};
export type LaceEntityPlanOptions = {
  zones?:LaceZonePlan;
  originalSystem?: LaceOriginalSystem;
  attachment?: LaceAttachmentContract;
  selectedColor?: string | Partial<Record<LaceEntityId, string>>;
  role?: LaceVisualRole;
  preserveOriginalA?: boolean;
};
export type LaceEntityValidationContext = {
  treatment?: LaceTreatment;
  originalSystem?: LaceOriginalSystem;
  attachment?: LaceAttachmentContract;
};
const overlays = new Set<LaceTreatment>(['external-loops', 'external-hangers', 'new-eyelets']);
const originalChanges = new Set<LaceTreatment>(['recolor', 'replace-gauge', 'front-back', 'double-existing', 'forefoot-wrap']);
const modes = ['source-unchanged', 'original-route-only', 'front-original-hole-zone', 'rear-original-hole-zone', 'shared-original-eyelets', 'forefoot-original-eyelets', 'attachment-ordered-route', 'unresolved-overlay-route'];
const systems = ['ordinary', 'quicklace', 'dial', 'none', 'unknown'];
// Finite vocabulary: a color label is data, never a free-form design instruction.
// Other shades can use an exact RGB HEX value instead of weakening this boundary.
const singleColorNames = new Set([
  'black', 'white', 'gray', 'grey', 'silver', 'gold', 'red', 'orange', 'yellow',
  'green', 'blue', 'purple', 'pink', 'brown', 'beige', 'ivory', 'cream', 'navy',
  'teal', 'cyan', 'aqua', 'turquoise', 'lime', 'olive', 'maroon', 'burgundy',
  'violet', 'indigo', 'magenta', 'fuchsia', 'coral', 'salmon', 'lavender',
  'khaki', 'tan', 'chocolate', 'crimson', 'scarlet', 'mint', 'peach', 'plum',
  'darkblue', 'lightblue', 'royalblue', 'skyblue', 'steelblue', 'midnightblue',
  'darkgreen', 'lightgreen', 'forestgreen', 'seagreen', 'darkred', 'lightpink',
  'hotpink', 'deeppink', 'darkorange', 'darkviolet', 'darkgray', 'lightgray',
  'darkgrey', 'lightgrey', 'whitesmoke', 'snow', 'sienna', 'ochre', 'rust',
  '海军蓝', '藏蓝', '宝蓝', '天蓝', '湖蓝', '冰蓝', '钴蓝', '靛蓝', '蒂芙尼蓝',
  '墨绿', '草绿', '军绿', '橄榄绿', '薄荷绿', '松石绿', '绿松石', '青色',
  '酒红', '砖红', '朱红', '朱砂红', '玫红', '洋红', '樱粉', '珊瑚色',
  '紫罗兰', '薰衣草紫', '米白', '奶白', '奶油白', '象牙白', '米色', '卡其色',
  '驼色', '咖啡色', '巧克力色', '古铜色', '铜色', '香槟金', '玫瑰金',
  '蓝灰', '蓝灰色', '银灰', '银灰色', '银灰金属色', '金属银灰', '金属银灰色',
  '米白色', '奶油白色', '金属银', '金属银色', '金属金', '金属金色',
  'bluegray', 'bluegrey', 'silvergray', 'silvergrey', 'metallic silver', 'metallic silver-gray',
]);
export function isSingleLaceColor(value: unknown): value is string {
  if (typeof value !== 'string' || !value || value.length > 24 || value !== value.trim() || /[\r\n\t]/u.test(value)) return false;
  return /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/iu.test(value)
    || singleColorNames.has(value.toLowerCase()) || singleColorNames.has(value.toLowerCase().replace(/[ -]/g,''))
    || /^(?:深|浅|亮|暗|暖|冷|荧光|电光)?(?:红|橙|黄|绿|蓝|紫|粉|棕|灰|黑|白|青|银|金)(?:色)?$/u.test(value);
}
const isRecord = (value: unknown): value is Record<string, unknown> => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const id = (value: unknown): value is string => typeof value === 'string' && /^[\w:.-]{1,100}$/.test(value);
const oneOf = (value: unknown, choices: readonly string[]) => typeof value === 'string' && choices.includes(value);
const keys = (value: Record<string, unknown>, allowed: readonly string[]) => Object.keys(value).every(key => allowed.includes(key));
const stable = (value: unknown): string => Array.isArray(value) ? `[${value.map(stable).join(',')}]` : isRecord(value) ? `{${Object.keys(value).sort().map(key => `${JSON.stringify(key)}:${stable(value[key])}`).join(',')}}` : JSON.stringify(value) ?? 'undefined';

function entity(laceId: LaceEntityId, action: LaceEntityAction, mode: LaceEntityRoute['mode'], options: LaceEntityPlanOptions): LaceEntity {
  const preserve = action === 'preserve';
  const selected = typeof options.selectedColor === 'string' ? options.selectedColor : options.selectedColor?.[laceId];
  const attachment = options.attachment;
  const bound = !preserve && attachment && (attachment.path.independentEntity === 'replacement-A' ? laceId === 'A' : laceId === 'B');
  // Existing-hole groups are not individual holes. Keep original geometry as the authority.
  const routeMode = bound && attachment.mode !== 'existing-hole-replacement' ? 'attachment-ordered-route' : mode;
  const visits: LaceEntityVisit[] = routeMode === 'attachment-ordered-route' && attachment ? attachment.path.orderedAnchorIds.map((anchorId, index) => {
    const anchor = attachment.anchors.find(item => item.id === anchorId)!;
    const loop=attachment.fixing?.loops.find(loop=>loop.anchorId===anchorId);
    return { visitId: `${laceId}:visit:${index + 1}`, anchorId, ...(loop?{viaLoopId:loop.loopId}:{}), side: anchor.side, ...(anchor.pairId ? { pairId: anchor.pairId } : {}) };
  }) : [];
  const ends: LaceEntity['ends'] = preserve ? [] : [1, 2].map(index => ({ endId: `${laceId}:end:${index}`, visibility: 'unknown-do-not-invent' }));
  const nodes = ends.length ? [ends[0].endId, ...visits.map(visit => visit.visitId), ends[1].endId] : [];
  // These are material-continuity edges, not invented visible curves or hidden coordinates.
  const segments = visits.length ? nodes.slice(1).map((to, index) => ({ segmentId: `${laceId}:segment:${index + 1}`, from: nodes[index], to })) : [];
  return {
    laceId, kind: preserve ? 'preserved-source-system' : 'single-lace', action,
    color: { mode: preserve ? 'source-unchanged' : 'whole-single-color', binding: `${preserve ? 'source' : 'design'}-${laceId}`, ...(!preserve && selected ? { selectedColor: selected } : {}) },
    physicalEndCount: preserve ? 'source-unchanged' : 2, ends,
    route: { mode: routeMode, evidence: routeMode === 'attachment-ordered-route' ? 'attachment-plan-not-photo-evidence' : 'source-only-check-required', visits, segments, crossings: 'projection-only-not-junctions',
      ...(validLaceZones(options.zones) && ['front-original-hole-zone','rear-original-hole-zone'].includes(routeMode)
        ?{originalRows:Array.from({length:routeMode==='front-original-hole-zone'?options.zones.frontPairs:options.zones.totalPairs-options.zones.frontPairs},(_,i)=>i+1+(routeMode==='front-original-hole-zone'?0:options.zones!.frontPairs))}:{}) },
  };
}

/** Compile entity identity without inventing original eyelets, hidden routes, knots, or material strength. */
export function buildLaceEntityPlan(treatment: LaceTreatment, options: LaceEntityPlanOptions = {}): LaceEntityPlan {
  const originalSystem = options.originalSystem ?? options.attachment?.originalSystem ?? 'unknown';
  if (options.preserveOriginalA && treatment !== 'double-existing') throw new Error('保留原带A选项仅适用于明确保留原带的双带共原孔动作，不能规避整根替换。');
  const colors = typeof options.selectedColor === 'string' ? [options.selectedColor] : options.selectedColor ? Object.values(options.selectedColor) : [];
  if (colors.some(color => color !== undefined && !isSingleLaceColor(color))) throw new Error('每根鞋带颜色只能是一个合法单色名或RGB HEX，不能包含分段、混色、渐变或附加指令。');
  if (options.attachment && (!validateLaceAttachmentContract(options.attachment).valid || options.attachment.treatment !== treatment || options.attachment.originalSystem !== originalSystem)) throw new Error('鞋带实体与连接合同不一致，不能编造替代路线。');
  const plan: LaceEntityPlan = {
    version: 1, treatment, originalSystem, ...(options.preserveOriginalA ? { preserveOriginalA: true } : {}), role: options.role ?? options.attachment?.role ?? (treatment === 'original' || treatment === 'automatic' ? 'preserved' : 'support'), entities: [],
    ...(options.attachment ? { attachment: parseLaceAttachmentContract(options.attachment)! } : {}),
    structure: 'original-panels-seams-brand-and-eyelet-carriers-locked', output: 'concept-only',
  };
  if (treatment === 'original' || treatment === 'automatic') {
    if (originalSystem !== 'none') plan.entities = [entity('A', 'preserve', 'source-unchanged', options)];
  } else if (treatment === 'recolor' || treatment === 'replace-gauge') {
    plan.entities = [entity('A', 'whole-replace', 'original-route-only', options)];
  } else if (treatment === 'front-back') {
    if(options.zones && !validLaceZones(options.zones))throw new Error('前后双鞋带的原孔总排数或分界无效；每段至少2排原孔。');
    plan.partition = options.zones?'confirmed-original-hole-zones':'toe-first-three-then-remainder';
    if(options.zones)plan.zones={...options.zones};
    plan.entities = [entity('A', 'whole-replace', 'front-original-hole-zone', options), entity('B', 'add', 'rear-original-hole-zone', options)];
  } else if (treatment === 'double-existing') {
    plan.entities = [entity('A', options.preserveOriginalA ? 'preserve' : 'whole-replace', options.preserveOriginalA ? 'source-unchanged' : 'shared-original-eyelets', options), entity('B', 'add', 'shared-original-eyelets', options)];
  } else if (treatment === 'forefoot-wrap') {
    plan.entities = [entity('A', 'preserve', 'source-unchanged', options), entity('B', 'add', 'forefoot-original-eyelets', options)];
  } else if (overlays.has(treatment)) {
    plan.entities = [entity('A', 'preserve', 'source-unchanged', options), entity('B', 'add', 'unresolved-overlay-route', options)];
  }
  const checked = validateLaceEntityPlan(plan);
  if (!checked.valid) throw new Error(checked.issues.join('；'));
  return plan;
}

function shape(value: unknown): value is LaceEntityPlan {
  if (!isRecord(value) || !keys(value, ['version', 'treatment', 'originalSystem', 'role', 'entities', 'attachment', 'preserveOriginalA', 'partition', 'zones', 'structure', 'output'])
    || value.version !== 1 || !oneOf(value.treatment, ['automatic', ...explicitLaceTreatments]) || !oneOf(value.originalSystem, systems)
    || !oneOf(value.role, ['preserved', 'support', 'primary']) || value.structure !== 'original-panels-seams-brand-and-eyelet-carriers-locked' || value.output !== 'concept-only'
    || value.preserveOriginalA !== undefined && typeof value.preserveOriginalA !== 'boolean'
    || value.partition !== undefined && (!['toe-first-three-then-remainder','confirmed-original-hole-zones'].includes(String(value.partition)) || value.treatment !== 'front-back')
    || value.zones!==undefined && !validLaceZones(value.zones)
    || !Array.isArray(value.entities) || value.entities.length > 2) return false;
  return value.entities.every(item => {
    if (!isRecord(item) || !keys(item, ['laceId', 'kind', 'action', 'color', 'physicalEndCount', 'ends', 'route']) || !oneOf(item.laceId, ['A', 'B'])
      || !oneOf(item.kind, ['preserved-source-system', 'single-lace']) || !oneOf(item.action, ['preserve', 'whole-replace', 'add'])
      || !isRecord(item.color) || !keys(item.color, ['mode', 'binding', 'selectedColor']) || !oneOf(item.color.mode, ['source-unchanged', 'whole-single-color']) || !id(item.color.binding)
      || item.color.selectedColor !== undefined && !isSingleLaceColor(item.color.selectedColor)
      || item.physicalEndCount !== 2 && item.physicalEndCount !== 'source-unchanged'
      || !Array.isArray(item.ends) || item.ends.length > 2 || !item.ends.every(end => isRecord(end) && keys(end, ['endId', 'visibility']) && id(end.endId) && end.visibility === 'unknown-do-not-invent')
      || !isRecord(item.route) || !keys(item.route, ['mode', 'evidence', 'visits', 'segments', 'crossings','originalRows']) || !oneOf(item.route.mode, modes)
      || item.route.originalRows!==undefined && (!Array.isArray(item.route.originalRows) || item.route.originalRows.some(row=>!Number.isInteger(row) || Number(row)<1 || Number(row)>12))
      || !oneOf(item.route.evidence, ['source-only-check-required', 'attachment-plan-not-photo-evidence']) || item.route.crossings !== 'projection-only-not-junctions'
      || !Array.isArray(item.route.visits) || item.route.visits.length > 200 || !Array.isArray(item.route.segments) || item.route.segments.length > 201) return false;
    return item.route.visits.every(visit => isRecord(visit) && keys(visit, ['visitId', 'anchorId', 'viaLoopId','pairId', 'side']) && id(visit.visitId) && id(visit.anchorId) && (visit.viaLoopId===undefined || id(visit.viaLoopId)) && oneOf(visit.side, ['lateral', 'medial']) && (visit.pairId === undefined || id(visit.pairId)))
      && item.route.segments.every(segment => isRecord(segment) && keys(segment, ['segmentId', 'from', 'to']) && id(segment.segmentId) && id(segment.from) && id(segment.to));
  });
}

function expectedEntities(plan: LaceEntityPlan): [LaceEntityId, LaceEntityAction, LaceEntityRoute['mode']][] {
  if (plan.treatment === 'original' || plan.treatment === 'automatic') return plan.originalSystem === 'none' ? [] : [['A', 'preserve', 'source-unchanged']];
  if (plan.treatment === 'recolor' || plan.treatment === 'replace-gauge') return [['A', 'whole-replace', 'original-route-only']];
  if (plan.treatment === 'front-back') return [['A', 'whole-replace', 'front-original-hole-zone'], ['B', 'add', 'rear-original-hole-zone']];
  if (plan.treatment === 'double-existing') return [[ 'A', plan.preserveOriginalA ? 'preserve' : 'whole-replace', plan.preserveOriginalA ? 'source-unchanged' : 'shared-original-eyelets' ], ['B', 'add', 'shared-original-eyelets']];
  return [['A', 'preserve', 'source-unchanged'], ['B', 'add', plan.treatment === 'forefoot-wrap' ? 'forefoot-original-eyelets' : plan.attachment ? 'attachment-ordered-route' : 'unresolved-overlay-route']];
}

/** Validates entity topology and authorized action, never image pixels or real-world production safety. */
export function validateLaceEntityPlan(value: unknown, context: LaceEntityValidationContext = {}): { valid: boolean; issues: string[]; productionReady: false } {
  if (!shape(value)) return { valid: false, issues: ['鞋带实体合同字段无效；不能以碎段、第三端或新增结构替代完整鞋带。'], productionReady: false };
  const plan = value, issues: string[] = [];
  if(plan.partition==='confirmed-original-hole-zones'){
    if(!validLaceZones(plan.zones))issues.push('前后双带缺少人工确认原孔总排数和分界。');
    else for(const item of plan.entities){
      const expected=Array.from({length:item.laceId==='A'?plan.zones.frontPairs:plan.zones.totalPairs-plan.zones.frontPairs},(_,i)=>i+1+(item.laceId==='A'?0:plan.zones!.frontPairs));
      if(JSON.stringify(item.route.originalRows)!==JSON.stringify(expected))issues.push('A/B原孔区段必须完整连续、不重叠，不能交替占孔或漏排。');
    }
  } else if(plan.zones || plan.entities.some(item=>item.route.originalRows))issues.push('原孔排清单只能用于已确认的前后双带分区。');
  if (plan.preserveOriginalA && plan.treatment !== 'double-existing') issues.push('保留原带A选项仅适用于双带共原孔，不能跳过整根替换或前后分区。');
  if (context.treatment !== undefined && context.treatment !== plan.treatment) issues.push('鞋带实体动作与本次动作不一致。');
  if (context.originalSystem !== undefined && context.originalSystem !== plan.originalSystem) issues.push('鞋带实体的原闭合类型不一致。');
  if (context.attachment !== undefined && stable(context.attachment) !== stable(plan.attachment)) issues.push('鞋带实体未绑定本次实际连接合同。');
  if (originalChanges.has(plan.treatment) && !['ordinary', 'unknown'].includes(plan.originalSystem)) issues.push('换带或复用原孔动作只能用于普通可拆鞋带；无带、快速系统和旋钮不能套用。');
  if (overlays.has(plan.treatment) && plan.originalSystem === 'none') issues.push('无鞋带鞋不能新增闭合系统。');
  if (plan.role === 'preserved' && plan.entities.some(item => item.action !== 'preserve')) issues.push('保持原样角色不能授权新增或替换鞋带。');
  let attachment: LaceAttachmentContract | undefined;
  if (plan.attachment !== undefined) {
    if (!validateLaceAttachmentContract(plan.attachment).valid) issues.push('实体引用了无效的连接合同。');
    else attachment = parseLaceAttachmentContract(plan.attachment);
    if (attachment && (attachment.treatment !== plan.treatment || attachment.originalSystem !== plan.originalSystem || attachment.role !== plan.role)) issues.push('实体与连接合同的动作、主辅角色或原系统冲突。');
  }
  const expected = expectedEntities(plan);
  if (JSON.stringify(plan.entities.map(item => [item.laceId, item.action, item.route.mode])) !== JSON.stringify(expected)) issues.push('实体数量、整条替换／保留关系或原孔区段与所选动作冲突。');
  const globalIds = new Set<string>();
  for (const item of plan.entities) {
    const preserve = item.action === 'preserve';
    if (preserve) {
      if (item.kind !== 'preserved-source-system' || item.color.mode !== 'source-unchanged' || item.color.binding !== `source-${item.laceId}` || item.color.selectedColor !== undefined
        || item.physicalEndCount !== 'source-unchanged' || item.ends.length || item.route.visits.length || item.route.segments.length || item.route.evidence !== 'source-only-check-required') issues.push('保留原系统必须完整沿用来源，不能暗改原色、假造端数或重排路线。');
    } else {
      if (item.kind !== 'single-lace' || item.color.mode !== 'whole-single-color' || item.color.binding !== `design-${item.laceId}` || item.physicalEndCount !== 2 || item.ends.length !== 2) issues.push('每根新增／替换鞋带必须是一根连续单色实体，恰好两个物理端点。');
      const localNodes = [...item.ends.map(end => end.endId), ...item.route.visits.map(visit => visit.visitId)];
      const localIds = [...localNodes, ...item.route.segments.map(segment => segment.segmentId)];
      for (const nodeId of localIds) { if (!nodeId.startsWith(`${item.laceId}:`)) issues.push('每个端点、访问与绳段必须属于自己的laceId，不得冒用另一根身份。'); if (globalIds.has(nodeId)) issues.push('实体、访问和段必须有唯一ID；同孔回访使用不同visitId。'); globalIds.add(nodeId); }
      if (item.route.mode === 'attachment-ordered-route') {
        if (!attachment || item.laceId !== 'B' || attachment.path.independentEntity !== 'overlay-B') issues.push('外层实体必须绑定独立B及实际连接合同。');
        else {
          const expectedVisits = attachment.path.orderedAnchorIds.map(anchorId => { const anchor = attachment!.anchors.find(a => a.id === anchorId)!; return [anchorId, anchor.side, anchor.pairId,attachment!.fixing?.loops.find(loop=>loop.anchorId===anchorId)?.loopId]; });
          if (JSON.stringify(item.route.visits.map(visit => [visit.anchorId, visit.side, visit.pairId,visit.viaLoopId])) !== JSON.stringify(expectedVisits)) issues.push('外层访问顺序、黑绳固定环、内外侧或配对身份与连接合同不一致。');
        }
        if (!item.route.visits.length || item.route.evidence !== 'attachment-plan-not-photo-evidence') issues.push('外层路线必须有实际合同访问，不能冒充已确认原图证据。');
        const nodes = [item.ends[0]?.endId, ...item.route.visits.map(visit => visit.visitId), item.ends[1]?.endId];
        if (item.route.segments.length !== nodes.length - 1 || item.route.segments.some((segment, index) => segment.from !== nodes[index] || segment.to !== nodes[index + 1])) issues.push('实体必须从第一端沿有序访问连续到第二端；禁止分叉、断段、跨实体连接或把投影交叉当连接点。');
      } else if (item.route.visits.length || item.route.segments.length || item.route.evidence !== 'source-only-check-required') issues.push('未记录具体原孔时仅沿原路线核对，不能编造坐标、孔清单或隐藏穿法。');
    }
  }
  return { valid: !issues.length, issues: [...new Set(issues)], productionReady: false };
}

/** Missing old plans stay missing. Malformed saved/API plans never silently become new permissions. */
export function parseLaceEntityPlan(value: unknown): LaceEntityPlan | undefined {
  return validateLaceEntityPlan(value).valid ? structuredClone(value as LaceEntityPlan) : undefined;
}

export function laceEntityPlanPrompt(plan: LaceEntityPlan, context: 'master' | 'view' | 'revision' = 'master', strictSingleOverlay = false): string {
  const checked = validateLaceEntityPlan(plan);
  if (!checked.valid) return `LACE_ENTITY_PLAN_V1 无效，不执行此鞋带实体方案：${checked.issues.join('；')}。`;
  if (context !== 'master') return `LACE_ENTITY_PLAN_V1 ${plan.zones?`已存原孔分区核对线索：总${plan.zones.totalPairs}排，A前${plan.zones.frontPairs}排，B后${plan.zones.totalPairs-plan.zones.frontPairs}排；不据此覆盖当前修改后的母版。`:''}${context === 'view' ? 'APPROVED IMAGE TRANSFER' : 'NAMED ENTITY REVISION'}：已保存实体=${plan.entities.map(item => `${item.laceId}/${item.action}`).join('、') || '原无带状态'}，仅作为身份核对线索。当前已批准主图／本次明确点名修正是设计状态权威；旧计划、旧动作或原鞋旧颜色不得覆盖修改后画面，不能据此新增实体、补孔、复原已撤销设计或补造隐藏端头。${context === 'view' ? '逐根迁移已批准图真实可见的颜色、规格、连续路径和遮挡；保留实体与锚点身份，不重新选色或穿法。' : '只执行本次明确点名的实体及动作，整根换色同步其全部可见段；未点名的鞋带与鞋身保持CURRENT_TARGET。'}${lacePairBinding}每根新增或替换带体连续且恰有2个物理端，隐藏端不强求可见；交叉为上下遮挡而非分叉，断绳／凭空端头不可当设计变化。原裁片、品牌条、鞋眼承载片、车线和鞋型仍锁定，不为露出端头改变镜头。每鞋每侧新增穿透≤5，跨视图不新增额度。仅核对概念，不宣称图像或生产已通过。`;
  const lines = plan.entities.map(item => {
    if (item.action === 'preserve') return `${item.laceId}=保留来源闭合系统，原颜色／花色、粗细、可见路径及端头不变；不推测被遮挡结构或内部绳数。`;
    const color = item.color.selectedColor || `本稿统一色组中为${item.laceId}选定一种颜色，整根只选一次`;
    const path = item.route.mode === 'attachment-ordered-route'
      ? item.route.visits.map(visit => `${visit.visitId}→${visit.viaLoopId || visit.anchorId}(${visit.side};pair=${visit.pairId || '未记录'})`).join(' → ')
      : item.route.mode;
    const action = item.action === 'whole-replace'
      ? plan.partition ? '原单带整体移除，A只接替前区，后区由B独立接替，不残留第三根旧带'
        : '整根替换原带，原白色等旧色碎段全部随这根更换，不得把漏改旧段改称另一根原带'
      : '新增一根完整带体';
    return `${item.laceId}=${action}；颜色身份=${item.color.binding}/${color}；一根连续可采购单绳、恰好2个物理端点。路线=${path}；端点${item.ends.map(end => end.endId).join('、')}位置待原图核对，未露出时允许遮挡，不补造结头。`;
  });
  const legacyPartition = plan.partition ? '前后孔位分配：从鞋头往鞋口按原有左右成对孔排计数，A只穿前3排，B只穿之后连续的余下排；6排为A=1–3/B=4–6，7排为A=1–3/B=4–7。这是分区方案，不宣称已识别孔数。其他孔数按实鞋分成两个连续、不重叠区段；不足以各自穿系则用A整根单色替换原带并取消B，绝不添孔。每区内部可正常同色交叉；A/B不交替占排、不共用同排、不越过分界互穿。两根各有独立收尾和2端，结头可被遮挡，不伪造端头。' : '';
  const partition=plan.zones ? `CONFIRMED_LACE_ZONES_V1：每只鞋按鞋头向鞋口数原孔，共${plan.zones.totalPairs}排；一排=内外侧各1个原孔。A仅用第1–${plan.zones.frontPairs}排，每侧${plan.zones.frontPairs}孔、每鞋${plan.zones.frontPairs*2}孔；B仅用第${plan.zones.frontPairs+1}–${plan.zones.totalPairs}排，每侧${plan.zones.totalPairs-plan.zones.frontPairs}孔、每鞋${(plan.zones.totalPairs-plan.zones.frontPairs)*2}孔。两区连续不共排，各自交叉、各自结头与2个端点；一双鞋是左右脚各A+B，两副鞋带共4根，不是一根前后涂成双色。没有新增孔，若原图与人工计数不符，不添孔补足。` : legacyPartition;
  const overlay = strictSingleOverlay && plan.treatment === 'new-eyelets' ? plan.entities.find(item => item.laceId === 'B' && item.action === 'add') : undefined;
  const singleOverlay = overlay ? `\nONE_ADDED_LACE_V4116：获准且承接成立时，每只鞋新增的粗带只有一根B，原带A另行完整保留。端到端追踪=${[overlay.ends[0].endId,...overlay.route.visits.map(visit=>visit.viaLoopId || visit.anchorId),overlay.ends[1].endId].join(' → ')}。这是一条从唯一首端到唯一尾端的连续链，不是每个黑环各接一小段。每个中间回弯都有同一根B的来、去两腿；只允许首尾两个物理端，中间不得凭空穿插出第三个绳头、分叉、粘接或生出短绳。全部可见弧段、回程、交叉遮挡和端头都属于同一个B，规格与颜色一致；不能把B增成两根、补几段短绳，也不能减成装饰短环或取消B。黑色固定小绳环只是固定件，不能冒充新增跨脚背鞋带。被遮挡的B可以暂时不可见，但再出现时必须能接回同一根B，遮挡不授权重新起头。` : '';
  return `LACE_ENTITY_PLAN_V1 treatment=${plan.treatment}; originalSystem=${plan.originalSystem}; role=${plan.role}。${lines.join('\n')}
${lacePairBinding}${singleOverlay}
同一根鞋带所有可见段、回折、穿孔露出、端头与结头共享唯一颜色、材质和规格。交叉只是上／下遮挡，不是绳体分叉、粘接或新端点。原孔无完整清单时沿对应原图核对，不伪造坐标、隐藏路径或可制作证明。${partition || '同孔回访须用不同visitId；仅明确共孔动作允许两根带共享原孔，各自连续独立。'}保留A加B不能把A的露出段冒充B；仅选中整根替换时该实体所有可见旧色段同步替换，未授权更换的原系统仍保持。
原鞋眼承载片、品牌条、裁片轮廓、宽度、接缝、车线、鞋舌及鞋型锁定；不能为容纳带体新造／加宽／翻折承载片、增长织带袢、鞋体新长缝线或延长品牌衍生承载条；独立小环的局部背面固定仍由制作者落实，不等于允许改造鞋体裁片。外层只能使用已绑定且原图适配的锚点；背面固定未知仍可作为概念，但可见路线不成立、无合格支撑或撞保护区时撤回该动作。孔预算继续执行每只鞋每一侧新增穿透≤5；仅新增穿透支撑的跨舌外层执行同鞋内外配对，原孔整条替换、前后双带及无新增穿透包绕不强套该配对模板。实体数、访问次数和多视图都不重置预算。此图仅为概念，连续合同不是已看图合格或实物生产放行。`;
}
