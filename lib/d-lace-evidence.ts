const sourceMatrixData = {"version":0,"provenance":{"reviewedSources":0,"uniqueImages":0,"families":0,"indexedCorpus":0,"sourceScope":"","interpretationScope":""},"families":[],"sources":[]} as unknown as {"version":number;"provenance":{"reviewedSources":number;"uniqueImages":number;"families":number;"indexedCorpus":number;"sourceScope":string;"interpretationScope":string};"families":({"id":string;"label":string;"compatibleActions":(string)[];"routeConstraint":string;"targetCheck":string;"capabilityGaps":any[];"designUse":string;"notAutomatic":string;"explicitConflicts":{}})[];"sources":({"sourceId":string;"sha256":string;"familyIds":(string)[];"review":string;"visibleFacts":{"original_structure":string;"visible_anchors":string;"route":string;"original_system_preservation":string};"interpretation":{"status":string;"observed_space_and_mass":string;"possible_visual_role":string};"supportedActions":(string)[];"goalPreferences":{"open":(string)[];"preserve-air":(string)[];"add-forefoot-volume":any[];"connect-motion":(string)[];"shift-weight":(string)[];"rhythm-contrast":(string)[]};"actionEvidence":string;"unknown":string})[]};
import {validateLaceAttachmentContract,type LaceAttachmentContract,type LaceTreatment} from './lace-design.ts';
import type { StructureProfile, LaceSupportEvidence } from './structure-space-plan.ts';
import type { LaceOriginalSystem } from './lace-design.ts';

export type LaceMaterialContext = {policy:'fixed-support-v4153';support?:LaceSupportEvidence;originalSystem?:LaceOriginalSystem};
/** New drafts opt in explicitly. Saved pre-153 contracts retain their old material gate. */
export function fixedLaceMaterialContext(profile?:StructureProfile,originalSystem?:LaceOriginalSystem):LaceMaterialContext{
  return {policy:'fixed-support-v4153',...(profile?.laceSupport?{support:{...profile.laceSupport}}:{}),originalSystem};
}
export function confirmedLaceSupportMaterial(context?:LaceMaterialContext):'leather'|'synthetic'|undefined{
  const support=context?.support;
  return support?.evidence==='user-confirmed'&&(support.material==='leather'||support.material==='synthetic')?support.material:undefined;
}

// N133–N171 are the user's D folder in the 171-image pixel audit. This list
// names only cases whose visible lace relationship was separately reviewed.
const dCaseIds = new Set(['N133', 'N140', 'N142', 'N147', 'N149', 'N150', 'N153', 'N160', 'N161', 'N166', 'N167']);
const reviewedCases = sourceMatrixData.sources.filter(source => dCaseIds.has(source.sourceId));
const added = new Set<LaceTreatment>(['front-back', 'double-existing', 'new-eyelets', 'external-loops', 'external-hangers', 'forefoot-wrap']);

export function dLaceCaseFor(action: LaceTreatment, profile?: StructureProfile) {
  if (action === 'original' || action === 'automatic') return undefined;
  const candidates = reviewedCases.filter(source => (source.supportedActions as readonly string[]).includes(action));
  if (!candidates.length) return undefined;
  if (!profile?.familyIds.length) return candidates[0];
  return candidates.find(source => profile.familyIds.some(id => (source.familyIds as readonly string[]).includes(id))) ?? undefined;
}

/** New fixing/overlay structures need direct evidence. The user's confirmed
 * front/back method uses existing holes; it is not a claimed D photo case. */
export function dLaceAutomaticActionAllowed(action: LaceTreatment, profile?: StructureProfile, materials?: readonly string[], context?:LaceMaterialContext): boolean {
  // New automatic proposals use the confirmed drilled-loop or original-hole
  // methods. Legacy accessory cases remain available through explicit actions.
  if (['external-loops', 'external-hangers', 'forefoot-wrap'].includes(action)) return false;
  if (action === 'new-eyelets' && context) return Boolean(confirmedLaceSupportMaterial(context));
  if (action === 'new-eyelets' && materials && dNewEyeletMaterialAllowed(materials)) return true;
  if(action==='new-eyelets' && profile?.evidence==='user-confirmed' && profile.familyIds.includes('ordinary_with_outer_panel_stations'))return true;
  if (action === 'front-back') return true;
  if (action === 'double-existing') return false; // Historical/explicit only, not new automatic color pairs.
  if (!added.has(action)) return true;
  return profile?.evidence === 'user-confirmed' && Boolean(dLaceCaseFor(action, profile));
}

export function dLaceSourceIds(action: LaceTreatment, profile?: StructureProfile, blackCordFixing=false): string[] {
  if(action==='new-eyelets' && blackCordFixing)return ['N005','N073'];
  const direct = dLaceCaseFor(action, profile) ?? dLaceCaseFor(action);
  // The earlier D-folder classification records shared-hole double laces,
  // proposed reinforced holes and forefoot wrapping, but not verified routes.
  return direct ? [direct.sourceId] : ['double-existing', 'new-eyelets', 'forefoot-wrap'].includes(action)
    ? ['ref-v416-d-lace-architecture'] : [];
}

export function isDLaceSourceForAction(action: LaceTreatment, sourceIds: readonly string[]): boolean {
  if(action==='new-eyelets' && sourceIds.some(id=>['N005','N048','N095','N073'].includes(id)))return true;
  if (['double-existing', 'new-eyelets', 'forefoot-wrap'].includes(action)) return sourceIds.includes('ref-v416-d-lace-architecture');
  return reviewedCases.some(source => sourceIds.includes(source.sourceId) && (source.supportedActions as readonly string[]).includes(action));
}

export function dNewEyeletSymmetryIssues(contract?: LaceAttachmentContract): string[] {
  if (!contract || contract.treatment !== 'new-eyelets') return [];
  const issues: string[] = [];
  const pairs = new Map<string, typeof contract.anchors>();
  for (const anchor of contract.anchors) {
    if (!anchor.pairId) { issues.push('新增孔缺少内外侧配对编号'); continue; }
    pairs.set(anchor.pairId, [...(pairs.get(anchor.pairId) ?? []), anchor]);
  }
  for (const [pairId, anchors] of pairs) {
    const outer = anchors.find(anchor => anchor.side === 'lateral');
    const inner = anchors.find(anchor => anchor.side === 'medial');
    if (anchors.length !== 2 || !outer || !inner || outer.station !== inner.station)
      issues.push(`${pairId} 的内外侧新增孔未在同一前后站位成对`);
    if (!contract.holeBudget || !outer || !inner) continue;
    for (const shoe of ['left','right'] as const) {
      const count = (anchorId: string) => contract.holeBudget!.allocations
        .filter(item => item.shoe === shoe && item.anchorId === anchorId)
        .reduce((total,item) => total + item.holeIds.length + item.reservedNewHoles,0);
      if (count(outer.id) !== count(inner.id)) issues.push(`${shoe}鞋 ${pairId} 的内外侧新增穿透数不对称`);
    }
  }
  if (!contract.holeBudget) issues.push('新增孔缺少逐鞋逐侧预算，不能确认内外对称');
  return [...new Set(issues)];
}

/** Metal is a separately requested visual option, never inferred from a D photo or material label alone. */
export function dMetalEyeletEligible(intent: string, materials: readonly string[], profile?: StructureProfile): boolean {
  return /金属(?:眼扣|孔眼|扣眼|圆孔)/u.test(intent)
    && profile?.evidence === 'user-confirmed'
    && profile.familyIds.includes('ordinary_with_outer_panel_stations')
    && dNewEyeletMaterialAllowed(materials);
}

/** Material selection is permission, not proof of the material beneath a planned hole. */
export function dNewEyeletMaterialAllowed(materials: readonly string[], context?:LaceMaterialContext): boolean {
  if(context)return Boolean(confirmedLaceSupportMaterial(context));
  return !hasLaceTextileSelection(materials) && (materials.includes('leather') || materials.includes('synthetic'));
}

/** User material selections gate new proposals, not inferred anatomy. Bottom foam/rubber is not textile. */
export const LACE_TEXTILE_MATERIALS = ['mesh', 'woven', 'knit'] as const;
export const LACE_ADDITION_ACTIONS: readonly LaceTreatment[] = ['front-back','double-existing','new-eyelets','external-loops','external-hangers','forefoot-wrap'];
export const laceTreatmentLabels: Record<LaceTreatment,string> = {
  automatic:'按原鞋与材质自动安排',original:'保持原样',recolor:'同规格整条单色替换','replace-gauge':'原孔整条换粗细规格',
  'front-back':'前后分区双色鞋带（两根独立）','double-existing':'双鞋带共用原孔',
  'new-eyelets':'皮面固定孔＋独立细黑绳环＋完整外层带','external-loops':'保留原闭合＋小环外层带',
  'external-hangers':'保留原闭合＋独立挂环外层带','forefoot-wrap':'前掌绕带造型',
};
export function hasLaceTextileSelection(materials: readonly string[]): boolean {
  return LACE_TEXTILE_MATERIALS.some(id => materials.includes(id));
}
export function laceMaterialActionIssue(action: LaceTreatment, materials: readonly string[], context?:LaceMaterialContext): string | undefined {
  if(context){
    if(['front-back','double-existing','forefoot-wrap'].includes(action)&&context.originalSystem!=='ordinary')
      return '原孔双带须确认原鞋为普通可拆鞋带，并核对原孔空间；不能借用速开、旋钮或未知闭合系统，尚未调用生图。';
    if(['new-eyelets','external-loops','external-hangers'].includes(action)&&!confirmedLaceSupportMaterial(context))
      return '新增固定孔须单独确认原鞋眼邻近固定支撑为皮革或合成革；网面、布面、针织和未知支撑不能打孔，鞋身其他皮革选区不能替代此确认。尚未调用生图。';
    return undefined;
  }
  if (hasLaceTextileSelection(materials) && LACE_ADDITION_ACTIONS.includes(action))
    return '已选网面、布面或飞织：禁止打孔和增加鞋带，包括混合皮革鞋面；普通可拆鞋带仍可整根单色替换或沿原孔换规格。请调整鞋带动作；尚未调用生图。';
  if (action === 'new-eyelets' && !dNewEyeletMaterialAllowed(materials))
    return '打孔加带需选择皮革或合成革，且不能同时选择网面、布面、飞织；实际孔位仍须核对原鞋既有皮面支撑，尚未调用生图。';
}
export function laceMaterialPolicyLabel(materials: readonly string[],context?:LaceMaterialContext): string {
  if(context)return confirmedLaceSupportMaterial(context)
    ? '固定支撑已确认皮革／合成革；只在该合格皮片内安排新增孔，其他网面选区不取消此许可。'
    : '新增孔须单独确认固定支撑；原孔双带按普通原系统及孔容量判断，不受其他网面选区牵制。';
  return hasLaceTextileSelection(materials) ? '网面／布面／飞织已选：不打孔、不加鞋带；普通鞋带可整根换色。'
    : dNewEyeletMaterialAllowed(materials) ? '皮面条件允许打孔加带；只在原鞋已有合格支撑处安排，不是每款都必须打孔。'
      : '未确认皮面打孔条件；普通鞋带仍可整根换色，新增孔保持禁用。';
}

export const fixedLaceSupportRule = '新增穿透只在原鞋眼邻近、已单独确认材质的既有皮革或合成革补强片内安排；网面、布面、针织、裸纱线和未知支撑不打孔，鞋身其他皮革选区不能充当孔下材料证据。逐个固定点仍须对照目标原鞋真实支撑，避开原孔、接缝、原标、保护件与鞋底；缺合格支撑时新增孔、黑环与外层带整体取消，保留原闭合。其他网面表面设计不取消合格皮片的独立许可；无新孔双带只按普通原系统、原孔容量及已确认孔排执行。每鞋每侧新增穿透最多5，未测量支撑组不等于实测孔。';
export const laceSettingsHelp = '新增孔只按原鞋眼邻近固定支撑的实际材质判断，与鞋身配色选区分别设置。确认合格皮革或合成革后，原带与原孔保持，新增固定孔→独立细黑绳环→一根完整单色外层带；粗带只穿黑环，不直接穿新增孔。不默认金属孔眼，也不固定四站、前端回程或统一走线，按本鞋支撑与原始连接方法适配。网面、布面、针织和未知支撑不能打孔；选到其他网面不取消已确认皮片的许可。原孔双带不新增孔：共孔须有足够容量，前后分区须确认原孔总排数和分界，两根各自完整穿系收尾。普通鞋带可整根换色或换相容规格；每根从头到尾单色，不把同一根分段涂成双色。无鞋带不补造闭合，快速系统本体保持。每只鞋每侧新增穿透最多5个，原孔不计；实际支撑与强度仍须核对。';

/** A current repair may state the actual fixing support without rewriting its historical plan. */
export function resolveRevisionLaceSupportMaterial(instruction:string,storedSupport?:string):'leather'|'synthetic'|undefined{
  const stated=new Set<'leather'|'synthetic'>();let conflicting=false;
  for(const clause of instruction.split(/[，,。；;\n]/u)){
    const targeted=/(?:原鞋眼|原孔|鞋眼|系带片).{0,12}(?:邻近|附近|旁|周边).{0,16}(?:补强|支撑)|(?:新增孔|固定孔).{0,12}(?:固定支撑|支撑片|孔下|补强片)/u.test(clause);
    if(!targeted)continue;
    if(/不是|并非|未确认|不确定|可能|未知|不清楚|[?？]|网面|网布|布面|针织|飞织/u.test(clause)){conflicting=true;continue;}
    const synthetic=/合成革|人造革/u.test(clause),leather=/皮革|真皮/u.test(clause);
    if(synthetic&&leather){conflicting=true;continue;}
    if(synthetic)stated.add('synthetic');else if(leather)stated.add('leather');
  }
  if(conflicting||stated.size>1)return undefined;
  return [...stated][0]||(storedSupport==='leather'||storedSupport==='synthetic'?storedSupport:undefined);
}

/** Check only an explicitly requested new penetration. Existing holes and line-only repairs stay frozen. */
export function laceRevisionSupportIssue(instruction:string,supportMaterial?:string):string|undefined{
  const clauses=instruction.split(/[，,。；;\n]/u).filter(clause=>
    !/(?:不要|不能|不得|禁止|避免|无需|不再|不必|不|勿).{0,5}(?:新增|增加|新加|打孔|补孔|开孔|钻孔)/u.test(clause)
    &&!/(?:保留|保持|不动|沿用).{0,10}(?:已有|现有|原有|新增)?(?:孔|固定点)|(?:已有|现有|原有|新增)(?:孔|固定点).{0,10}(?:保留|保持|不动|不要动|不变)/u.test(clause));
  const newHole=/(?:新增|增加|新加|加装|补打|重新打|另打|打|钻|开|加).{0,8}(?:穿透孔|固定孔|孔眼|鞋孔|鞋眼|孔|眼扣)|(?:drill|add|new).{0,16}(?:holes|eyelets)/iu;
  const requests=clauses.filter(clause=>newHole.test(clause));
  if(!requests.length)return undefined;
  if(requests.some(clause=>/(?:网面|网布|布面|织物|针织|飞织|裸纱|mesh|knit|woven)/iu.test(clause)))
    return '网面、布面和针织不能新增穿透孔；本次返修尚未调用图片服务。';
  if(!['leather','synthetic'].includes(supportMaterial||''))
    return '本次返修要求新增孔，但没有与本鞋原图绑定的独立皮革／合成革固定支撑事实；可在返修框补充实际情况，例如“原鞋眼旁既有补强片是皮革，新增两孔”。网面、布面、针织仍不打孔；原有孔和只改走线可继续。尚未调用图片服务。';
}

export const dNewEyeletMaterialRule = '新增固定孔只可落在目标原鞋实际可见的既有皮革或合成革闭合补强裁片；绝不在网布、针织、裸纱线或其开口边打孔。先对齐原鞋孔排、承载片与接缝，再按本鞋实际内外支撑逐孔落位，不把参考鞋的等距点阵、屏幕坐标或另一侧结构复制过来；每个孔在整双及各视图保持同一身份。已选网面、布面或飞织的本批新稿不打孔、不增加鞋带，即使同时选择皮革；其余皮面鞋仍须逐孔确认孔下就是合格实体皮面。若相应站位没有合格皮面，撤回新增孔和第二根打孔拉绳，保留原闭合；可继续鞋身表面设计或另用不打孔且获准的原孔/独立固定方案。图片不能证明厚度、边距、内衬或承力，实物仍须核验。';

/** New designs use a narrow, repeatable eyelet-adjacent corridor, not arbitrary body points. */
export function dNewEyeletPlacementIssues(contract?: LaceAttachmentContract): string[] {
  if (!contract || contract.treatment !== 'new-eyelets') return [];
  if(contract.originalMethod?.layout==='conditional-support-groups'){
    const checked=validateLaceAttachmentContract(contract);
    return [...checked.issues,...(contract.anchors.some(a=>a.support!=='closed-panel'||a.position!=='reinforcement-edge-station')?['条件支撑范围仅限原鞋眼邻近既有闭合皮面']:[])];
  }
  const issues: string[] = [];
  if (contract.anchors.length > (contract.fixing?10:4)) issues.push('新增孔超过本连接方案允许的必要站位');
  const usedStations = new Set<string>();
  for (const anchor of contract.anchors) {
    if (!(contract.fixing?['front','mid-front','mid','mid-rear','rear']:['mid-front','mid-rear']).includes(anchor.station || '') || anchor.position !== 'reinforcement-edge-station' || anchor.support !== 'closed-panel')
      issues.push(`${anchor.id} 不在原鞋眼邻近的既有闭合补强边缘`);
    const key = `${anchor.side}:${anchor.station}`;
    if (usedStations.has(key)) issues.push(`${key} 重复打孔，未形成新的必要固定站位`);
    usedStations.add(key);
  }
  const pairs = new Map<string, typeof contract.anchors>();
  for (const anchor of contract.anchors) if (anchor.pairId) pairs.set(anchor.pairId,[...(pairs.get(anchor.pairId)??[]),anchor]);
  for (const [pairId,pair] of pairs) if (pair.length === 2 && pair[0].kind !== pair[1].kind) issues.push(`${pairId} 内外侧连接件类型不一致`);
  const counts = contract.holeBudget?.allocations.filter(item=>item.holeIds.length > 0) ?? [];
  if (counts.some(item=>item.holeIds.length !== 1 || item.reservedNewHoles !== 0)) issues.push('每个新增固定站位只能使用一个已列明孔位');
  return [...new Set(issues)];
}

export function dLaceMasterPrompt(action: LaceTreatment, sourceIds: readonly string[] = [], strictMaterial = false, blackCordFixing=false): string {
  if (action === 'original' || action === 'automatic' || action === 'front-back') return '';
  if(action==='new-eyelets' && blackCordFixing)return `A组用户确认的方法依据：废土风N005/N048/N095、涂鸦绑带N073；新增孔通过小黑绳环承接外层带，具体连接只执行BLACK_CORD_FIXING_V1。参考孔数和位置不能直接移植；每鞋每侧仍最多5个新增穿透。${strictMaterial?dNewEyeletMaterialRule:''}`;
  const direct = reviewedCases.find(source => sourceIds.includes(source.sourceId) && (source.supportedActions as readonly string[]).includes(action))
    ?? reviewedCases.find(source => (source.supportedActions as readonly string[]).includes(action));
  const observed = direct ? `D组逐图案例 ${direct.sourceId}：可见路线=${direct.visibleFacts.route}；可见承接=${Array.isArray(direct.visibleFacts.visible_anchors) ? direct.visibleFacts.visible_anchors.join('、') : direct.visibleFacts.visible_anchors}。` :
    `D组分类记录确认“${action === 'double-existing' ? '两根完整带复用原孔' : action === 'new-eyelets' ? '原带保留，另一整根带经明确新增孔承接' : action === 'forefoot-wrap' ? '前掌完整外绕带' : '前后两根完整带'}”，但未保存可核对的逐图路线。`;
  return `D 鞋带方法依据：${observed}只转译该方法，目标鞋的原孔与可见承接仍须逐一核对；不得照搬案例孔数、臆造背面固定或把照片当作承力证明。${action === 'new-eyelets' ? `本鞋新增孔须内外两侧逐站成对、数量相同；左右脚分别核算。${strictMaterial ? dNewEyeletMaterialRule : ''}` : ''}`;
}
