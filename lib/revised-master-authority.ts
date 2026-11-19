import { parseDesignIntentContract } from './design-intent-contract.ts';
import type {ManualPartMap} from './manual-shoe-parts';
import type {PositionSelection} from './position-design';
import type {RevisionMaterialFact} from './material-design-contract';

export type RevisionScopeStatus = 'recorded-edits' | 'legacy-review-required';
export type RevisedMasterSource = {
  shoeAnalysis?: unknown;
  revised?: boolean;
  revisionHistory?: readonly unknown[];
  masterRevision?: number;
  designSurfaceIds?: readonly string[];
  revisionDesignSurfaceIds?: readonly string[];
  revisionScopeStatus?: RevisionScopeStatus;
  logoTreatment?: string;
  laceTreatment?: string;
  laceAttachment?: unknown;
  laceDesignNeed?: unknown;
  laceEntityPlan?: unknown;
};

// These are surface identities, never material, medial-policy or structure permissions.
const editableSurfaces = new Set(['toe', 'forefoot', 'midfoot', 'quarter', 'heel', 'sidewall', 'laces', 'logo']);
const protectedRegions = new Set(['tongue', 'collar', 'lining', 'pull-tab', 'sole']);
const uniqueSurfaces = (values: readonly string[]) => [...new Set(values.filter(value => editableSurfaces.has(value)))];

export function hasRevisedMaster(draft: Pick<RevisedMasterSource, 'revised' | 'revisionHistory'>): boolean {
  return draft.revised === true || Boolean(draft.revisionHistory?.length);
}

export function masterRevisionOf(draft: Pick<RevisedMasterSource, 'masterRevision'>): number {
  return Number.isSafeInteger(draft.masterRevision) && draft.masterRevision! >= 0 ? draft.masterRevision! : 0;
}

/** Record only bounded positive location evidence; the raw instruction stays in revision history. */
export function revisionSurfaceState(draft: RevisedMasterSource, raw: string): {
  revised: true;
  revisionDesignSurfaceIds?: string[];
  revisionScopeStatus: RevisionScopeStatus;
} {
  const revised = hasRevisedMaster(draft);
  const saved = draft.revisionDesignSurfaceIds;
  const baseline = Array.isArray(saved) ? uniqueSurfaces(saved)
    : !revised && Array.isArray(draft.designSurfaceIds) ? uniqueSurfaces(draft.designSurfaceIds) : undefined;
  const reliableBaseline = baseline !== undefined && (!revised || draft.revisionScopeStatus === 'recorded-edits');
  const added: string[] = [];
  let unresolvedEdit = false;
  let recognizedEdit = false;
  for (const fragment of raw.split(/[，,。；;！!？?\n]+|但是|并且|同时|然后/u)) {
    const parsed = parseDesignIntentContract(fragment.trim());
    for (const directive of parsed.scopedDirectives) {
      const positive = directive.colors.positiveText;
      const namedAction = /增加|新增|加上|添加|改成|改为|改色|换成|换为|换色|更换|替换|调整|加粗|缩小|放大|删除|移除|去掉|恢复|还原|喷|画|涂|补色|补上|变成|改蓝|改红|改绿|改黑|改白/iu.test(positive);
      const directColor = directive.colors.requestedTokens.length > 0 && !/保留|保持|维持|原样|不变|不动/iu.test(positive);
      if (!namedAction && !directColor) continue;
      // Mixed preserve/change wording is deliberately not promoted to wider permission.
      if (/保留|保持|维持|原样|不变|不动|keep|preserve|不要|不用|不必|无需|禁止|避免|不得|不能|不准|不需要|不添加|不增加|不调整|不涂|不喷|不画|别改|别加/iu.test(positive)
        || directive.scope.side === 'inner' || directive.scope.side === 'both'
        || directive.scope.foot === 'right' || directive.scope.foot === 'both'
        || directive.scope.regions.some(region => protectedRegions.has(region))) {
        unresolvedEdit = true;
        continue;
      }
      // Reparse positive text so a location mentioned only in a negative clause cannot leak in.
      const positiveScopes = parseDesignIntentContract(positive).scopedDirectives;
      const regions = positiveScopes.flatMap(item => item.scope.regions.flatMap(region => region === 'upper' ? ['forefoot', 'midfoot', 'quarter'] : [region]));
      const accepted = uniqueSurfaces(regions);
      if (accepted.length && !parsed.conflicts.length) {
        recognizedEdit = true;
        added.push(...accepted);
      } else unresolvedEdit = true;
    }
    if (parsed.globalPositiveText && /增加|新增|添加|改|换|调整|删除|移除|去掉|喷|画|涂|补/iu.test(parsed.globalPositiveText)) unresolvedEdit = true;
  }
  // An old image with missing scope records never acquires a fabricated complete scope.
  return {
    revised: true,
    revisionDesignSurfaceIds: baseline === undefined ? undefined : uniqueSurfaces([...baseline, ...added]),
    revisionScopeStatus: reliableBaseline && recognizedEdit && !unresolvedEdit ? 'recorded-edits' : 'legacy-review-required',
  };
}

/** Do not replay the initial creation plan when transferring a locally revised image. */
export function viewMasterDesignFields(draft: RevisedMasterSource): Record<string, string> {
  if (!hasRevisedMaster(draft)) return {
    ...(draft.shoeAnalysis ? {shoeAnalysis:JSON.stringify(draft.shoeAnalysis)} : {}),
    designSurfaceSelection: JSON.stringify(draft.designSurfaceIds || []),
    logoTreatment: draft.logoTreatment || 'original',
    laceTreatment: draft.laceTreatment || 'original',
    laceAttachment: JSON.stringify(draft.laceAttachment || null),
    laceDesignNeed: JSON.stringify(draft.laceDesignNeed || null),
    laceEntityPlan: JSON.stringify(draft.laceEntityPlan || null),
  };
  const known = Array.isArray(draft.revisionDesignSurfaceIds);
  const recorded = known && draft.revisionScopeStatus === 'recorded-edits';
  return {
    ...(draft.shoeAnalysis ? {shoeAnalysis:JSON.stringify(draft.shoeAnalysis)} : {}),
    designAuthority: 'current-master-image',
    masterRevision: String(masterRevisionOf(draft)),
    revisionScopeStatus: recorded ? 'recorded-edits' : 'legacy-review-required',
    ...(recorded ? { designSurfaceSelection: JSON.stringify(uniqueSurfaces(draft.revisionDesignSurfaceIds!)) }
      : known ? { knownRevisionSurfaceSelection: JSON.stringify(uniqueSurfaces(draft.revisionDesignSurfaceIds!)) } : {}),
  };
}

/** Scope provenance only: never a second creative brief or a protected-area override. */
export function revisedMasterScopePrompt(status: RevisionScopeStatus, surfaces: string[] = []): string {
  const labels: Record<string, string> = {
    toe: '鞋头获准表面', forefoot: '前掌实体面', midfoot: '外侧中腰', quarter: '外侧后腰',
    heel: '独立外后跟', sidewall: '非接地中底侧墙', laces: '普通鞋带已批准状态', logo: '非金属Logo已批准外观',
  };
  const known = uniqueSurfaces(surfaces).map(surface => labels[surface]).join('、') || '无已记录范围';
  const scope = status === 'recorded-edits'
    ? `范围状态=recorded-edits。当前累计有效范围=[${known}]，包含初始有效范围及逐次明确局部修改，不是初始选区的重放。范围表示可核对的设计载体，不要求填满、增加或完成任何图案；只迁移当前母版上已经存在且目标角度真实可见的变化。`
    : `范围状态=legacy-review-required。已知范围线索=[${known}]，记录不完整且仅供人工核对，不是完整遮罩。不得因某处未记录而把当前母版已有设计强制还原成初始设计或原色；也不得把缺失记录当成新增扩区许可。只迁移当前母版已经存在、在目标对应实体上可确认的设计，范围仍待人工核对。`;
  return `CURRENT REVISED MASTER AUTHORITY: DESIGN_MASTER 当前图像是唯一外侧设计状态权威，包含历次已采用修改；不得重放初始风格、配色、图案、Logo动作或鞋带动作／实体计划，已撤销的旧设计不能复活。${scope}
对应目标原鞋仍是结构与材质权威：鞋型、真实裁片、接缝、孔位、原材质身份与纹理保持；Logo本体形状、尺寸、位置与文字身份不变，非金属Logo只迁移当前母版已批准外观，不恢复成旧颜色。金属标识、鞋舌及舌标、鞋口领口及其小标识、拉环、内里、快速闭合和接地外底继续执行独立硬保护。普通鞋带只迁移当前已批准图中真实可见的实体状态，不重新穿法、补孔或新增实体。内侧仍服从既定内侧策略及有效内侧定稿，不获得独立设计权限。
母版误改的硬保护件不是可迁移设计，使用对应目标原鞋保护件；其余合法设计保持当前母版，不以旧方案替换。冲突核对与放行由网页人工流程承担，不要求图片输出文字报告。未知或被遮挡部分不猜造。输出仅为概念效果图，范围记录不是自动视觉通过或生产放行。`;
}

export const REVISION_MATERIAL_CONTEXT_VERSION='revision-material-v4153';
export type RevisionMaterialContext={version:typeof REVISION_MATERIAL_CONTEXT_VERSION;targetView:string;targetOriginalHash:string;sourceOriginalHash:string;evidence:'parts'|'positions'|'legacy';facts:RevisionMaterialFact[];legacyMaterials:string[];laceSupportMaterial?:'leather'|'synthetic'};
const revisionViews=new Set(['left_outer','left_inner','pair_heels','pair_45','pair_top']);
const revisionMaterials=new Set(['unknown','mesh','knit','woven','synthetic','leather','suede','film','rubber','foam','composite']);
const revisionSurfaces=new Set(['upper','toe','forefoot','midfoot','quarter','heel','sidewall','unconfirmed']);
const revisionKinds=new Set(['surface','tongue','collar','pull','speed','hardware','trim','outsole','logo']);
const revisionHash=(v:unknown):v is string=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const safeFactText=(v:unknown,max:number):v is string=>typeof v==='string'&&v.length>0&&v.length<=max&&!/[\u0000-\u001f\u007f<>]/u.test(v);

/** Saved factual carriers only: no old palette, layer tasks, masks or reference artwork. */
export function revisionMaterialRequestFields(draft:{originalPartMap?:ManualPartMap;positionSelection?:PositionSelection;laceMaterialSelections?:readonly string[];laceAttachment?:{originalMethod?:{supportMaterial?:'leather'|'synthetic';targetOriginalHash:string}}},targetView:string,targetOriginalHash:string,sourceOriginalHash:string):Record<string,string>{
  const map=draft.originalPartMap,positions=draft.positionSelection;
  if(map&&map.sourceHash!==sourceOriginalHash||positions?.sourceHash&&positions.sourceHash!==sourceOriginalHash)throw Error('本稿返修材质记录与冻结原鞋不一致，未调用图片服务。');
  const facts:RevisionMaterialFact[]=map?map.parts.flatMap((p,i)=>p.candidate?[]:[{id:p.id,label:p.regionLabel||String(i+1),name:p.name,surface:p.surface,material:p.confirmed===false?'unknown':p.material,selected:p.selected,kind:p.kind}]):positions?positions.rows.map((p,i)=>({id:p.position,label:String(i+1),name:({upper:'主要鞋面',toe:'鞋头',heel:'独立后跟',sidewall:'非接地中底侧面'})[p.position],surface:p.position,material:p.material,selected:true,kind:'surface'})):[];
  const method=draft.laceAttachment?.originalMethod;
  const context:RevisionMaterialContext={version:REVISION_MATERIAL_CONTEXT_VERSION,targetView,targetOriginalHash,sourceOriginalHash,evidence:map?'parts':positions?'positions':'legacy',facts,legacyMaterials:[...new Set((draft.laceMaterialSelections||[]).filter(m=>revisionMaterials.has(m)&&m!=='unknown'))],...(method?.targetOriginalHash===sourceOriginalHash&&method.supportMaterial?{laceSupportMaterial:method.supportMaterial}:{})};
  parseRevisionMaterialContext(context,targetView);
  return {revisionMaterialContext:JSON.stringify(context)};
}

export function parseRevisionMaterialContext(value:unknown,targetView:string):RevisionMaterialContext{
  const fail=()=>{throw Error('本次返修材质事实缺失或损坏，请刷新后重试；旧设计图片保持，尚未调用图片服务。');};
  if(!value||typeof value!=='object'||Array.isArray(value))return fail();
  const context=value as RevisionMaterialContext;
  if(Object.keys(context).sort().join()!==['evidence','facts','legacyMaterials','sourceOriginalHash','targetOriginalHash','targetView','version',...(context.laceSupportMaterial===undefined?[]:['laceSupportMaterial'])].sort().join()||context.version!==REVISION_MATERIAL_CONTEXT_VERSION||!revisionViews.has(targetView)||context.targetView!==targetView||!revisionHash(context.targetOriginalHash)||!revisionHash(context.sourceOriginalHash)||!['parts','positions','legacy'].includes(context.evidence)||!Array.isArray(context.facts)||context.facts.length>60||!Array.isArray(context.legacyMaterials)||context.legacyMaterials.length>10||new Set(context.legacyMaterials).size!==context.legacyMaterials.length||context.legacyMaterials.some(m=>!revisionMaterials.has(m)||m==='unknown')||context.laceSupportMaterial!==undefined&&!['leather','synthetic'].includes(context.laceSupportMaterial))return fail();
  const ids=new Set<string>();
  for(const f of context.facts){
    if(!f||Object.keys(f).sort().join()!=='id,kind,label,material,name,selected,surface'||!safeFactText(f.id,64)||ids.has(f.id)||!safeFactText(f.label,8)||!safeFactText(f.name,40)||!revisionSurfaces.has(f.surface)||!revisionMaterials.has(f.material)||!revisionKinds.has(f.kind)||typeof f.selected!=='boolean'||f.kind!=='surface'&&f.selected)return fail();
    ids.add(f.id);
  }
  if(context.evidence==='legacy'&&context.facts.length||context.evidence==='positions'&&context.facts.some(f=>f.kind!=='surface'||!f.selected))return fail();
  return context;
}

export function revisionMaterialContextPrompt(context:RevisionMaterialContext):string{
  const facts=context.facts.map(f=>`${f.label}/${f.name}/${f.surface}/${f.material}/${f.kind}/${f.selected?'原选中':'原未选'}`).join('；');
  return `REVISION_FACTS_V1：本次画布=${context.targetView}；历史左外侧材质事实=${facts||'无逐部件记录'}。${context.legacyMaterials.length?`旧整鞋材料线索=${context.legacyMaterials.join('/')}，不能作为每块材料证明。`:''}
这些记录仅定位和核实材料，不是重新执行旧选区、旧配色、主形、工艺或填满任务，也不是编辑遮罩；左外侧坐标不套其他角度。${context.targetView==='left_outer'?'编号只指原鞋对应真实部件。':'其他角度只按本次对应原鞋的真实材料与裁片核实，不直接套用左外侧的编号或材料。'}
本次明确点名的新范围可以超出初始选区，但只在该部位原鞋实际相容材料与固定保护边界内执行；不凭历史未选状态撤销当前已认可设计，也不凭一句扩区改变材质身份或解锁保护件。材料未知或无法在原图确认时不猜造。CURRENT_TARGET 的所有未点名成功设计保持，只对本次点名的新修改应用材料限制。`;
}
