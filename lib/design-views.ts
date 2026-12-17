import {PROTECTED_RESTORE_MASK_ROLE} from './protected-restore.ts';
import { LACE_METHOD_GUIDE_ROLE, LACE_METHOD_GUIDE_VERSION } from './lace-method-guide.ts';
// Kept local so this pure protocol module runs in Node's strip-types tests.
const ORIGINAL_DETAIL_BOARD_ROLE = 'TARGET_ORIGINAL_DETAIL_BOARD';
const MANUAL_PART_MAP_ROLE='TARGET_PART_MAP';

// Upload evidence and delivered images are different contracts. Never join by index.
export const VIEW_CONTRACT_VERSION = 'target-canvas-v25';
const LEFT_INNER_PROTOCOL_VERSIONS = new Set([
  'target-canvas-v4', 'target-canvas-v5', 'target-canvas-v6', 'target-canvas-v7',
  'target-canvas-v8', 'target-canvas-v9', 'target-canvas-v10', 'target-canvas-v11',
  'target-canvas-v12', 'target-canvas-v13', 'target-canvas-v14', 'target-canvas-v15',
  'target-canvas-v16', 'target-canvas-v17', 'target-canvas-v18', 'target-canvas-v19',
  'target-canvas-v20', 'target-canvas-v21', 'target-canvas-v22', 'target-canvas-v23', 'target-canvas-v24', VIEW_CONTRACT_VERSION,
]);
export const originalViews = [
  { id: 'left_outer', label: '左外侧' },
  { id: 'left_inner', label: '左内侧' },
  { id: 'pair_heels', label: '双脚后跟' },
  { id: 'pair_45', label: '整双鞋 45°' },
  { id: 'pair_top', label: '整双鞋俯视' },
] as const;
export const finishedViews = [
  { id: 'left_outer', label: '左外侧', originalId: 'left_outer' },
  { id: 'left_inner', label: '左内侧', originalId: 'left_inner' },
  { id: 'pair_heels', label: '双脚后跟', originalId: 'pair_heels' },
  { id: 'pair_45', label: '整双鞋 45°', originalId: 'pair_45' },
  { id: 'pair_top', label: '整双鞋俯视', originalId: 'pair_top' },
] as const;
export type OriginalViewId = typeof originalViews[number]['id'];
export type FinishedViewId = typeof finishedViews[number]['id'];
export type ImageMode = 'master' | 'view' | 'modify' | 'repair' | 'redesign' | 'restore_protected';
export type OriginalPhoto<T> = { viewId: OriginalViewId; file: T };
export function planBatchUploads<T extends { name: string }>(files: T[]) {
  if (files.length < 4 || files.length > 5) throw new Error('批量上传请一次选择 4 或 5 张照片；左外侧与左内侧必须提供，后跟、45°和俯视最多缺少一个。');
  const assigned = new Set<number>();
  const pending: { file: T; index: number; byName: boolean }[] = [];
  const matchers = [
    /左(?:脚|鞋)?外(?:侧|测)|left[ _-]?(?:outer|outside|lateral)/i,
    /左(?:脚|鞋)?内(?:侧|测)|left[ _-]?(?:inner|inside|medial)/i,
    /后跟|鞋跟|heel/i,
    /45\s*[°度]|(?:^|[ _-])45(?=[ _.-]|$)|pair[ _-]?45/i,
    /俯视|顶视|鸟瞰|overhead|(?:^|[ _-])(?:pair[ _-]?)?top(?=[ _.-]|$)/i,
  ];
  for (const file of files) {
    if (/右(?:脚|鞋)?外(?:侧|测)|right[ _-]?(?:outer|outside|lateral)/i.test(file.name)) throw new Error(`“${file.name}”标为右外侧；新版五视角不再需要右外侧，请上传左内侧。`);
    if (/右(?:脚|鞋)?内(?:侧|测)|right[ _-]?(?:inner|inside|medial)/i.test(file.name)) throw new Error(`“${file.name}”标为右内侧；第二张必须是左内侧，请重新选择。`);
    const matches = matchers.flatMap((pattern, index) => pattern.test(file.name) ? [index] : []);
    if (matches.length > 1) throw new Error(`“${file.name}”含多个角度名称，请使用单一角度名称或逐张上传。`);
    const index = matches[0] ?? -1;
    if (assigned.has(index)) throw new Error(`多张照片都标为“${originalViews[index].label}”，请检查所选照片。`);
    if (index >= 0) assigned.add(index);
    pending.push({ file, index, byName: index >= 0 });
  }
  const empty = originalViews.map((_, index) => index).filter(index => !assigned.has(index));
  const result = pending.map(item => item.index >= 0 ? item : { ...item, index: empty.shift()! });
  if (!result.some(item => item.index === 0)) throw new Error('左外侧是主设计画布，四张或五张上传中必须包含左外侧。');
  if (!result.some(item => item.index === 1)) throw new Error('左内侧是第二张定格主稿，四张或五张上传中必须包含左内侧。');
  return result;
}
export const boundaryNotice = '左外侧是主画布，左内侧是第二画布。未勾选适配时，左内侧主体保持原鞋，只在左外侧已设计且真实相连的鞋头、鞋跟表面延续；勾选时按左内侧原鞋结构适配左外侧设计。后跟、45°和俯视分别以上传的对应原图为画布，统一读取两侧定稿；右内侧只镜像左内侧已批准的设计层。左外侧、左内侧必须上传；后跟、45°、俯视最多缺一张，缺少的角度不生成。左内侧生成完成后，系统核对当前主图与内侧来源并自动接续后续角度；重新生成左内侧时，依赖它的角度在同一轮更新。生成后可逐张人工核对原鞋细节，发现错误可带入对应角度返修；核对不作为生成前的手动确认。这仍是概念效果图，不代表自动像素验收或生产放行。';
export type BoundaryCheck = 'pending' | 'passed' | 'failed';
export function draftViewLabels(version?: string) {
  if (version && LEFT_INNER_PROTOCOL_VERSIONS.has(version)) return finishedViews.map(v => v.label);
  if (version === 'target-canvas-v3') return ['左外侧', '右外侧（旧稿）', '双脚后跟', '整双鞋 45°', '整双鞋俯视'];
  return ['左外侧', '左内侧（旧稿）', '双脚后跟', '整双鞋 45°', '整双鞋俯视'];
}
export function isCurrentDraft(version?: string) { return version === VIEW_CONTRACT_VERSION; }
export function canUpgradeFiveViewDraft(version: string | undefined, photos: Array<{ viewId?: string } | undefined> | undefined) {
  if (!photos || !validOriginalSet(photos) || version === 'target-canvas-v3') return false;
  return Boolean(version && LEFT_INNER_PROTOCOL_VERSIONS.has(version))
    || photos.some(photo => photo?.viewId === 'left_inner');
}
export function resetBoundaryChecks(checks: BoundaryCheck[] | undefined, index: number): BoundaryCheck[] { const next: BoundaryCheck[] = index === 0 ? Array(5).fill('pending') : [...(checks || Array(5).fill('pending'))]; next[index] = 'pending'; return next; }
export function isDeliverable(images: Array<unknown>, checks?: BoundaryCheck[], providedViewIds: readonly string[] = finishedViews.map(view => view.id)) {
  const required = finishedViews.map((view, index) => ({ view, index })).filter(item => providedViewIds.includes(item.view.id));
  return required.length >= 4 && required.every(item => Boolean(images[item.index]) && checks?.[item.index] === 'passed');
}

export function leftInnerNeedsRendering(_dna: string) {
  // A designed inner state is derived once on its own structure and reused by all
  // dependent cameras. The page bypasses rendering only for explicit none policy.
  return true;
}

const legacyIds = ['left_outer', 'left_inner', 'pair_heels', 'pair_45', 'pair_top'];
export function uploadedViewId(photo: { viewId?: string } | undefined, index: number) {
  return photo ? photo.viewId ?? legacyIds[index] : undefined;
}
export function validOriginalSet(photos: Array<{ viewId?: string } | undefined>) {
  const present = photos.flatMap((photo, index) => photo ? [{ id: uploadedViewId(photo, index), index }] : []);
  if (present.length < 4 || present.length > 5 || !present.some(item => item.id === 'left_outer') || !present.some(item => item.id === 'left_inner')) return false;
  if (new Set(present.map(item => item.id)).size !== present.length) return false;
  if (!present.every(item => originalViews.some(view => view.id === item.id))) return false;
  // Five-slot upload state remains position-locked. Compact four-photo snapshots are
  // identified by their explicit viewId after the missing slot is removed.
  return photos.length < 5 || present.every(item => originalViews[item.index]?.id === item.id);
}
/** Master concepts need one actual outer canvas; incomplete views never authorize invented cameras. */
export function validMasterOriginalSet(photos:Array<{viewId?:string}|undefined>){
 const present=photos.flatMap((photo,index)=>photo?[{id:uploadedViewId(photo,index),index}]:[]);
 if(present.length<1||present.length>5||!present.some(item=>item.id==='left_outer'))return false;
 if(new Set(present.map(item=>item.id)).size!==present.length||!present.every(item=>originalViews.some(view=>view.id===item.id)))return false;
 return photos.length<5||present.every(item=>originalViews[item.index]?.id===item.id);
}
export function snapshotMasterOriginals<T>(photos:Array<{viewId?:string;file:T}|undefined>):OriginalPhoto<T>[] {
 if(!validMasterOriginalSet(photos))throw Error('主设计至少需要一张正确的左外侧原鞋照片；其他角度可选稿后再补，旧右外侧不能冒充左内侧。');
 const byId=new Map(photos.flatMap((photo,index)=>photo?[[uploadedViewId(photo,index),photo.file] as const]:[]));
 return originalViews.flatMap(view=>byId.has(view.id)?[{viewId:view.id,file:byId.get(view.id)!}]:[]);
}
export function fiveViewOriginalsNotice(photos:Array<{viewId?:string}|undefined>){
 if(validOriginalSet(photos))return '';
 const ids=new Set(photos.flatMap((p,i)=>p?[uploadedViewId(p,i)]:[]));
 if(!validMasterOriginalSet(photos))return '请核对本款左外侧及其他原图的角度对应，不能用旧右外侧代替左内侧。';
 const inner=ids.has('left_inner')?'':'左内侧';
 const extra=Math.max(0,2-['pair_heels','pair_45','pair_top'].filter(id=>ids.has(id)).length);
 return `本款主图可以保留；生成五视图还需补充${inner}${inner&&extra?'，并补充':''}${extra?`后跟、45°、俯视中${extra}个角度`:''}原图。缺少的角度不会补造。`;
}
/** Explicit per-draft supplementation, guarded by the exact frozen outer-image digest. */
export function supplementMasterOriginals<T>(frozen:OriginalPhoto<T>[],uploaded:Array<{viewId?:string;file:T}|undefined>,frozenDigest:string,uploadedDigest:string):OriginalPhoto<T>[] {
 if(!/^[a-f0-9]{64}$/.test(frozenDigest)||frozenDigest!==uploadedDigest)throw Error('当前左外侧与本款冻结原鞋不一致，未补入任何角度；请先恢复这款鞋的原图。');
 const original=snapshotMasterOriginals(frozen),current=snapshotMasterOriginals(uploaded),byId=new Map(original.map(p=>[p.viewId,p]));
 for(const photo of current)if(!byId.has(photo.viewId))byId.set(photo.viewId,photo);
 return originalViews.flatMap(view=>byId.has(view.id)?[byId.get(view.id)!]:[]);
}
export function snapshotOriginals<T>(photos: Array<{ viewId?: string; file: T } | undefined>): OriginalPhoto<T>[] {
  if (!validOriginalSet(photos)) throw new Error('请至少上传左外侧、左内侧和另外两个有效角度；右外侧旧批次不能用于新任务。照片和旧设计仍保留。');
  const byId = new Map(photos.flatMap((photo, index) => photo ? [[uploadedViewId(photo, index), photo.file] as const] : []));
  return originalViews.flatMap(view => byId.has(view.id) ? [{ viewId: view.id, file: byId.get(view.id)! }] : []);
}
export function buildRevisionInstruction(rawInstruction: string) {
  const requested = rawInstruction.trim().replace(/\s+/g, ' ').slice(0, 1200);
  if (!requested) return '';
  return `返修验收要求（最高优先级）：设计师明确指出的问题必须在本次替换图中实际修正并清楚可见；不要只记录、解释或保留被指出的错误。设计师要求：${requested}。先锁定所选角度和点名部位；该区域若与要求冲突，必须按要求纠正。要求恢复／还原时，只用该角度对应的 ORIGINAL 图作为被点名细节的结构与外观依据；要求延续／镜像时，只用已批准的设计定稿，并贴合目标角度真实裁片与可见面。鞋头轮廓、鞋头盖片接缝、孔位、缝线、网面、鞋带起点和材质边界以目标角度原鞋为准，不得因设计转移而重画或简化。点名区域外保留 CURRENT_TARGET，不扩大返修范围；若原图细节无法辨认，不得猜造。`;
}
export function expectedImageRoles(mode: ImageMode, target: FinishedViewId = 'left_outer', availableOriginalIds: readonly string[] = originalViews.map(view => view.id), includeInnerState = false, includeDesignReference = false, includeRestoreMask=false): string[] {
  const targetRole = `ORIGINAL_${target.toUpperCase()}`;
  const hasInnerOriginal = availableOriginalIds.includes('left_inner');
  const innerStructureRoles = ['pair_heels', 'pair_45', 'pair_top']
    .filter(id => availableOriginalIds.includes(id))
    .map(id => `ORIGINAL_${id.toUpperCase()}`);
  // Before/after pairs isolate design changes from original product details.
  // Reference order is semantic and must never be inferred from toe direction.
  const roles=mode === 'master' ? [targetRole, ...(includeDesignReference ? ['DESIGN_REFERENCE'] : [])]
    : mode === 'view' && ['pair_heels', 'pair_45', 'pair_top'].includes(target) && includeInnerState && hasInnerOriginal
      ? [targetRole, 'ORIGINAL_LEFT_OUTER', 'DESIGN_MASTER', 'ORIGINAL_LEFT_INNER', 'DESIGN_LEFT_INNER']
    : (mode === 'modify' || mode === 'repair') && ['pair_heels', 'pair_45', 'pair_top'].includes(target) && includeInnerState && hasInnerOriginal
      ? ['CURRENT_TARGET', targetRole, 'ORIGINAL_LEFT_OUTER', 'DESIGN_MASTER', 'ORIGINAL_LEFT_INNER', 'DESIGN_LEFT_INNER']
    : mode === 'view' && target === 'left_inner'
      ? [targetRole, 'ORIGINAL_LEFT_OUTER', 'DESIGN_MASTER', ...innerStructureRoles]
    : mode === 'view' && target !== 'left_outer' ? [targetRole, 'ORIGINAL_LEFT_OUTER', 'DESIGN_MASTER']
    : mode === 'view' ? [targetRole, 'DESIGN_MASTER']
    : mode === 'redesign' ? ['CURRENT_TARGET', targetRole]
    : mode === 'restore_protected' ? ['CURRENT_TARGET', targetRole]
    : ['CURRENT_TARGET', targetRole, 'DESIGN_MASTER'];
  return [...roles,...includeRestoreMask?[PROTECTED_RESTORE_MASK_ROLE]:[]];
}
export function planDesignImages<T>(mode: ImageMode, photos: OriginalPhoto<T>[], master?: T, current?: T, target: FinishedViewId = 'left_outer', designedInner?: T, designReference?: T, restoreMask?:T, laceMethodGuide?: { file: T; key: string; version?: string }) {
  if (laceMethodGuide != null && mode !== 'master') throw new Error('鞋带连接示意图只用于新主稿。');
  if(restoreMask!=null&&mode!=='restore_protected'||mode==='restore_protected'&&target!=='left_outer')throw new Error('锁定区恢复只用于当前左外侧，恢复范围不能用于其他操作。');
  const outerLocalRevision=(mode==='modify'||mode==='repair')&&target==='left_outer';
  if((mode==='master'||outerLocalRevision)&&!validMasterOriginalSet(photos))throw Error('左外侧主设计或局部修改需要正确绑定的左外侧原鞋；其他角度可稍后补充。');
  if(mode!=='master'&&!outerLocalRevision&&mode!=='restore_protected'&&!validOriginalSet(photos))throw Error(fiveViewOriginalsNotice(photos)||'该设计没有达到至少四个已确认角度；旧设计仍可查看下载。');
  if (!finishedViews.some(view => view.id === target) || ((mode === 'master' || mode === 'redesign') && target !== 'left_outer')) throw new Error('成品角度无效。');
  if (!photos.some(photo => photo.viewId === target)) throw new Error('本款没有提供这个角度的原鞋照片，系统不会补造该角度。');
  if ((mode === 'view' || mode === 'modify' || mode === 'repair') && master == null) throw new Error('缺少本款左外侧主设计。');
  if ((mode === 'view' || mode === 'modify' || mode === 'repair') && ['pair_heels', 'pair_45', 'pair_top'].includes(target) && designedInner == null) throw new Error('后跟、45°和俯视图缺少当前左内侧定稿；先生成或恢复本款左内侧图。');
  if ((mode === 'modify' || mode === 'repair' || mode === 'redesign' || mode === 'restore_protected') && current == null) throw new Error('所选角度尚未生成，请先生成该角度再返修。');
  const filesByRole = new Map(photos.map(photo => [`ORIGINAL_${photo.viewId.toUpperCase()}`, photo.file]));
  if (master != null) filesByRole.set('DESIGN_MASTER', master);
  if (current != null) filesByRole.set('CURRENT_TARGET', current);
  if (designedInner != null) filesByRole.set('DESIGN_LEFT_INNER', designedInner);
  if (designReference != null) filesByRole.set('DESIGN_REFERENCE', designReference);
  if(restoreMask!=null)filesByRole.set(PROTECTED_RESTORE_MASK_ROLE,restoreMask);
  if (laceMethodGuide != null) filesByRole.set(LACE_METHOD_GUIDE_ROLE, laceMethodGuide.file);
  const roles = expectedImageRoles(mode, target, photos.map(photo => photo.viewId), designedInner != null, designReference != null,restoreMask!=null);
  if (laceMethodGuide != null) roles.push(LACE_METHOD_GUIDE_ROLE);
  return { files: roles.map(role => filesByRole.get(role)!), fields: { referenceVersion: VIEW_CONTRACT_VERSION, imageRoles: JSON.stringify(roles), ...(laceMethodGuide != null ? { laceMethodGuideVersion: laceMethodGuide.version || LACE_METHOD_GUIDE_VERSION, laceMethodGuideKey: laceMethodGuide.key } : {}) } };
}
export function validateViewRequest(version: string, mode: string, target: string, rawRoles: string, imageCount: number) {
  if(mode==='restore_protected'&&target!=='left_outer')throw new Error('锁定区恢复只用于当前左外侧。');
  if (version !== VIEW_CONTRACT_VERSION) throw new Error('此页面使用旧版角度协议，请先保存或下载当前成果，再刷新页面重新上传四张或五张原鞋照片。');
  if (!['master', 'view', 'modify', 'repair', 'redesign', 'restore_protected'].includes(mode)) throw new Error('不支持的设计操作。');
  if (!finishedViews.some(view => view.id === target) || ((mode === 'master' || mode === 'redesign') && target !== 'left_outer')) throw new Error('成品角度无效；每个成品必须有对应的已上传原鞋基准。');
  let roles: unknown;
  try { roles = JSON.parse(rawRoles); } catch { throw new Error('参考图片角度信息不完整。'); }
  if (!Array.isArray(roles) || !roles.every(role => typeof role === 'string')) throw new Error('参考图片与角度角色不匹配，已停止发送，避免错误画布或角度。');
  const originalIds = roles
    .filter(role => role.startsWith('ORIGINAL_'))
    .map(role => role.slice('ORIGINAL_'.length).toLowerCase());
  if (new Set(originalIds).size !== originalIds.length || !originalIds.every(id => originalViews.some(view => view.id === id)))
    throw new Error('参考图片与角度角色不匹配，已停止发送，避免错误画布或角度。');
  const includeInnerState = roles.includes('DESIGN_LEFT_INNER');
  const includeDesignReference = roles.includes('DESIGN_REFERENCE');
  const includeRestoreMask=roles.includes(PROTECTED_RESTORE_MASK_ROLE);
  if (roles.includes(LACE_METHOD_GUIDE_ROLE) && mode !== 'master') throw new Error('鞋带连接示意图只用于新主稿。');
  if(roles.includes(MANUAL_PART_MAP_ROLE)&&mode!=='master')throw new Error('人工部件分区图只用于对应左外侧新主稿，不能套到其他角度。');
  if(includeRestoreMask&&mode!=='restore_protected')throw new Error('恢复范围不能用于其他操作。');
  if (includeDesignReference && mode !== 'master')
    throw new Error('设计参考图只允许用于左外侧主稿，不能进入五视图迁移或返修。');
  if ((mode === 'view' || mode === 'modify' || mode === 'repair') && ['pair_heels', 'pair_45', 'pair_top'].includes(target) && !includeInnerState)
    throw new Error('后跟、45°和俯视图缺少当前左内侧定格主稿，已停止生成或返修。');
  if (includeInnerState && (!['view', 'modify', 'repair'].includes(mode) || !['pair_heels', 'pair_45', 'pair_top'].includes(target) || !originalIds.includes('left_inner')))
    throw new Error('左内侧最终状态只能用于后跟、整双鞋45°或俯视图，并且必须同时包含左内侧原图。');
  const expected = [...expectedImageRoles(mode as ImageMode, target as FinishedViewId, originalIds, includeInnerState, includeDesignReference,includeRestoreMask), ...(roles.includes(LACE_METHOD_GUIDE_ROLE) ? [LACE_METHOD_GUIDE_ROLE] : []), ...(roles.includes(ORIGINAL_DETAIL_BOARD_ROLE) ? [ORIGINAL_DETAIL_BOARD_ROLE] : []),...(roles.includes(MANUAL_PART_MAP_ROLE)?[MANUAL_PART_MAP_ROLE]:[])];
  if (!Array.isArray(roles) || imageCount !== expected.length || JSON.stringify(roles) !== JSON.stringify(expected)) throw new Error('参考图片与角度角色不匹配，已停止发送，避免错误画布或角度。');
  return expected.map((role, index) => `INPUT ${index + 1}: ${role}`).join('\n');
}

/** Image roles, not reference prominence, decide which physical shoe is edited. */
export function masterReferenceIdentityPrompt(roles: readonly string[], targetOnly = false, approvedLacePhoto = false, preservePanelBoundaries = false): string {
  if (targetOnly) {
    if (roles[0] !== 'ORIGINAL_LEFT_OUTER' || roles.includes('DESIGN_REFERENCE')) throw new Error('新主图只允许当前原鞋及其细节证据，不接收其他鞋款图片。');
    return `TARGET_SHOE_IDENTITY_V1 — TARGET-ONLY EDIT INPUT:
INPUT 1 ORIGINAL_LEFT_OUTER是唯一待定制实鞋。${roles.includes(LACE_METHOD_GUIDE_ROLE) ? approvedLacePhoto ? 'LACE_METHOD_GUIDE仅为用户认可鞋带施工照片的局部裁切，只借鉴孔眼、黑绳环和粗带回弯，不能复制其中鞋面、鞋型、颜色或标识；其余证据图片是INPUT 1的局部裁切。' : 'LACE_METHOD_GUIDE仅为无品牌、无鞋型的连接示意图；其他证据图片是同一原鞋的局部裁切。' : '其余图片只能是同一原鞋的局部证据。'}完整参考鞋不作为输出对象；任务卡的来源描述仅是表面设计关系，不是另一款待输出鞋。
保留原鞋楦、鞋头轮廓、鞋帮高度、鞋口、后跟、鞋底厚度及缓震支撑、真实裁片和Logo位置大小；不为参考效果加帮、换底、补皮片或改变网面材质。${preservePanelBoundaries ? '裁片边界、接缝、网窗轮廓和底墙线沿INPUT 1。参考中的斜线与格构可转为表面色块或图案；不得新增实体交叉骨架、接缝、裁片或凸起。' : ''}主辅形态、尺度、对比、肌理和疏密适配已有获准面，不退成细描边。来源描述中的品牌、勾形、箭头徽记、字标、签名、型号与编号都不是新增图稿；不得复制、改写或以相似标识替代。是否为本鞋原标只看INPUT 1，不凭来源、风格或用户选择Logo区域推断。原Logo外观权限仍按独立合同，禁止添加原鞋不存在的品牌标识。只输出这只原鞋的表面定制结果，原姿态画幅不变。`;
  }
  if (!roles.includes('DESIGN_REFERENCE')) return '';
  const original = roles.indexOf('ORIGINAL_LEFT_OUTER');
  const reference = roles.indexOf('DESIGN_REFERENCE');
  if (original !== 0 || reference !== 1) throw new Error('主图原鞋与设计参考顺序不正确，已停止生成。');
  return `TARGET_SHOE_IDENTITY_V1 — PRIORITY OVER ALL REFERENCE RELATIONSHIPS:
INPUT ${original + 1} ORIGINAL_LEFT_OUTER是唯一待定制实鞋；INPUT ${reference + 1} DESIGN_REFERENCE仅提供表面设计关系，不是待输出鞋款。原鞋细节板只是INPUT 1的局部证据。
原鞋身份优先于参考相似度：锁定INPUT 1的鞋楦、鞋头轮廓、鞋帮高度、鞋口剪影、后跟形状、鞋底厚度与轮廓、缓震腔、支撑件、裁片拓扑及原Logo大小位置。低帮保持低帮，网面篮球鞋不能变为参考高帮皮鞋或低帮板鞋；不移入参考气垫窗口、杯底、勾形、接缝或裁片。已授权表面改色、光泽及独立鞋带动作仍执行，不得借此替换结构。
参考主辅形态、尺度、对比与疏密必须重新映射到INPUT 1已经存在且获准的真实表面；参考鞋头／后跟／Logo只是相对构图关系，不是坐标或解剖模板。缺少或不适配的载体，改用现有获准相容面或舍弃该不适配部分，不能补造裁片、把网面改皮面、加高鞋帮或换底来追求相似。保持设计可读规模，不退成细描边。渲染前对照INPUT 1的剪影与结构锚点纠正换鞋倾向；只输出该原鞋的定制结果，原姿态和画幅不变。`;
}

export const DERIVED_VIEW_CONTRACT_ID = 'locked-five-view-transfer-v7';

export type InnerDesignMode = 'none' | 'mirror_outer' | 'end_wrap_only';
export type PhysicalFoot = 'L' | 'R';
export type ShoeSurface = 'lateral' | 'medial';
export type ImageDirection = 'toe-left' | 'toe-right' | 'unknown';

// Anatomy chooses the design source. Screen direction is camera metadata only.
// This is a routing contract, not a claim that the image model is a geometric renderer.
export function surfaceTransferRoute(target: FinishedViewId, foot: PhysicalFoot, surface: ShoeSurface, sourceDirection: ImageDirection = 'unknown', targetDirection: ImageDirection = 'unknown') {
  if (!['L', 'R'].includes(foot) || !['lateral', 'medial'].includes(surface)) throw new Error('脚别或内外侧未确认，不能选择设计来源。');
  if (target === 'left_outer' && (foot !== 'L' || surface !== 'lateral') || target === 'left_inner' && (foot !== 'L' || surface !== 'medial')) throw new Error('单侧目标与真实脚别／内外侧不匹配。');
  const deriveMedial = target === 'left_inner';
  const sourceSurface = deriveMedial ? 'lateral' : surface;
  return {
    sourceFoot: 'L' as const, sourceSurface, targetFoot: foot, targetSurface: surface,
    designRole: sourceSurface === 'lateral' ? 'DESIGN_MASTER' : 'DESIGN_LEFT_INNER',
    originalDesignRole: sourceSurface === 'lateral' ? 'ORIGINAL_LEFT_OUTER' : 'ORIGINAL_LEFT_INNER',
    structureRole: `ORIGINAL_${target.toUpperCase()}`,
    panelMapping: deriveMedial ? 'adapt_to_original_medial_panels' : 'same_surface_visible_panels',
    semanticFootMirror: foot === 'R',
    sourceDirection, targetDirection,
    mirrorScope: 'authorized_design_layers_only',
    protectedAssets: 'target_original_logo_text_material_panels_seams_and_sole',
    visibility: 'target_original_visible_pixels_only',
  };
}

export function viewMappingPlan(target: FinishedViewId) {
  const routes = target === 'left_inner' ? [surfaceTransferRoute(target, 'L', 'medial')]
    : target === 'left_outer' ? [surfaceTransferRoute(target, 'L', 'lateral')]
    : (['L', 'R'] as const).flatMap(foot => (['lateral', 'medial'] as const).map(surface => surfaceTransferRoute(target, foot, surface)));
  return {
    version: DERIVED_VIEW_CONTRACT_ID, target,
    outerAuthority: 'DESIGN_MASTER',
    innerAuthority: target === 'left_inner' ? 'derive_once_from_DESIGN_MASTER_on_ORIGINAL_LEFT_INNER' : target === 'left_outer' ? null : 'DESIGN_LEFT_INNER_locked_final',
    sceneAssignment: 'identify_actual_foot_and_visible_surface_in_target_original; never_infer_from_screen_direction_or_position',
    routes, unknownSurfaceAction: 'preserve_target_original_and_mark_unverified',
    deliveryGrade: 'concept', visualReview: 'not_checked',
  };
}

export function innerSourceKey(masterSignature: string, policy: string, revision = 0) {
  return `${VIEW_CONTRACT_VERSION}:current-master-v1:r${revision}:${masterSignature}:${policy}`;
}

export function innerAuthorityRevisionCurrent(key: string | undefined, revision = 0): boolean {
  return Boolean(key?.startsWith(`${VIEW_CONTRACT_VERSION}:current-master-v1:r${revision}:`));
}

export function readyInnerDesign<T>(state: { image?: T; status?: string; sourceKey?: string }, expectedSourceKey: string): T | undefined {
  return state.status === 'ready' && state.sourceKey === expectedSourceKey ? state.image : undefined;
}

export function viewSourcesStillCurrent(expected: { master?: string; policy: string; inner?: string; revision?: number }, actual: { master?: string; policy: string; inner?: string; innerStatus?: string; masterStatus?: string; revision?: number }) {
  return Boolean(expected.master && expected.master === actual.master && expected.policy === actual.policy
    && (expected.revision ?? 0) === (actual.revision ?? 0)
    && actual.masterStatus === 'ready'
    && (expected.inner === undefined || expected.inner === actual.inner && actual.innerStatus === 'ready'));
}

// A per-draft run lock prevents another view run from owning these slots. Local
// revision also refuses a generating slot, so only unfinished owned work resets.
export function settleViewRun<T extends string>(statuses: T[], owned: ReadonlySet<number>): Array<T | 'waiting'> {
  return statuses.map((status, index) => owned.has(index) && status === 'generating' ? 'waiting' : status);
}

export function revisionSourcesStillCurrent(index: number,
  expected: { master?: string; inner?: string; target?: string; policy: string; revision?: number },
  actual: { master?: string; inner?: string; target?: string; policy: string; masterStatus?: string; innerStatus?: string; revision?: number }) {
  return Boolean(expected.target && actual.target === expected.target && expected.master === actual.master
    && (expected.revision ?? 0) === (actual.revision ?? 0)
    && expected.policy === actual.policy
    && (index === 0 || actual.masterStatus === 'ready')
    && (index < 2 || expected.inner === actual.inner && (!expected.inner || actual.innerStatus === 'ready')));
}

export function derivedViewContract(target: FinishedViewId, mode: Extract<ImageMode, 'view' | 'modify' | 'repair'>, innerDesignMode: InnerDesignMode = 'end_wrap_only') {
  const canvas = mode === 'view'
    ? `INPUT 1 ORIGINAL_${target.toUpperCase()} is the immutable output canvas.`
    : `INPUT 1 CURRENT_TARGET is the immutable output canvas; ORIGINAL_${target.toUpperCase()} is geometry evidence only.`;
  const deltaEvidence = mode === 'view' && target === 'left_outer'
    ? `INPUT 1 ORIGINAL_LEFT_OUTER and INPUT 2 DESIGN_MASTER form the same-side before/after pair. Transfer only the approved master differences at the same physical locations onto INPUT 1, which remains the sole geometry and camera authority. Original Logos, marks, materials and construction are protected product evidence, not new design to copy or mirror. DESIGN_MASTER is the approved appearance authority only; never infer a new style, redesign it or change the camera.`
    : mode === 'view'
    ? `INPUT 2 ORIGINAL_LEFT_OUTER and INPUT 3 DESIGN_MASTER form a before/after pair. MASTER DELTA includes only authorized surface color, artwork, finish or approved ordinary-lace changes at corresponding physical locations. A visible difference alone is not authorization: exclude erased/replaced Logos, rebuilt panels, altered original eyelets, seams and protected parts. Existing original marks, lines, colors, textures and graphics are product evidence, not new design to copy. Never infer a new style or alternative pattern.`
    : `For an in-place correction, transfer no new design beyond the designer's named edit; CURRENT_TARGET remains authoritative everywhere else.`;
  const meshAuthority = mode === 'view'
    ? `Preserve open mesh except for a local low-coverage continuation already visible on the master at the same physical location.`
    : `Preserve open mesh exactly from CURRENT_TARGET outside the designer's named local edit.`;
  const pairInnerPolicy = mode === 'view' && ['pair_heels', 'pair_45', 'pair_top'].includes(target)
    ? innerDesignMode === 'mirror_outer'
      ? `LEFT-INNER POLICY=mirror_outer. INPUT 5 DESIGN_LEFT_INNER is the locked derived medial state, adapted from the sole INPUT 3 design authority onto INPUT 4 ORIGINAL_LEFT_INNER construction. Compare INPUT 4/5 to isolate its approved design layers. Do not derive the medial design again from the outer master. Only those design layers may be mirrored once from L medial to R medial, then placed on the right shoe's own original medial panels in INPUT 1. Never mirror the source shoe, Logo, readable brand text, seams or materials.`
      : `LEFT-INNER POLICY=${innerDesignMode}. INPUT 5 DESIGN_LEFT_INNER is the locked final medial state. For end_wrap_only it contains only the actual approved toe/heel surface continuations and ordinary-lace state; for none it contains no medial artwork. INPUT 4 ORIGINAL_LEFT_INNER is its structural comparison. Reuse INPUT 5 exactly; never derive medial artwork again from the outer master. Unchanged medial areas stay original. Mirror only its added design layers once onto the right shoe's own visible medial construction.`
    : '';
  const common = `
FIVE-VIEW TRANSFER CONTRACT ${DERIVED_VIEW_CONTRACT_ID}:
- ${canvas} Return exactly this same camera, angle, physical shoe side, shoe count, toe direction, crop, pose, overlap, silhouette, seams, materials, lighting and shadow. Keep every shoe's left, top, right and bottom silhouette coordinates fixed; its width, height and occupied-canvas ratio may not increase or decrease. Never use any later evidence image as the canvas.
- ${deltaEvidence}
- ${pairInnerPolicy}
- ${mode === 'view' ? `CANONICAL SURFACE ROUTING (machine-selected, not a new design): ${JSON.stringify(viewMappingPlan(target))}. Resolve each actually visible shoe's foot and surface from the target original before using a route. The four pair routes are conditional, not an instruction to expose hidden faces. Unknown identity stays original. Photo direction, camera rotation, image position and anatomical foot are independent. Normalize source display coordinates, adapt to target panel anchors, apply L-to-R design mirroring exactly once when semanticFootMirror=true, then target camera/curve and visibility clipping. Never mirror a whole reference photograph or its protected original details. Missing anchors/layers mean concept preview only; no production or automatic visual-pass claim.` : 'No cross-view transfer route runs during local revision.'}
- Internally track a FEATURE LEDGER before rendering; do not print it. Register every approved changed feature separately: broad color field, narrow piping or outline, tapered stripe, sidewall line, small Logo or wordmark, material finish, toe/heel endpoint and each whole ordinary lace A/B with its color, route, original/additional hole identity, separate ends and knot. For each feature retain its physical carrier, color order, width-to-shoe ratio, start, end and direction. A thin or low-area feature has equal transfer priority to a large color field; never omit it merely because it is visually small in the full reference.
- Keep approved main graphics and surrounding painted marks registered to their same real carriers, with target curvature, texture and occlusion. Preserve each original mesh window, raised overlay, gap and motif interruption; never connect a figure across different layers or reveal its hidden parts to make it complete in a new view. Never extrude a painted motif into a patch, floating cutout or thick pixel blocks. Transfer only visible approved marks; do not invent surrounding artwork during view generation.
- ${mode === 'view' ? `Ordinary lacing is separate from medial surface-art permissions. Use the current approved master lace state in every visible angle; never reset it from an unchanged medial original or legacy action metadata. Preserve lace count, each whole-lace color, routing, front/back split, overlay order and independent tie-offs. Preserve original eyestay panel geometry and all original holes; only approved added attachment holes visible at the same physical location may transfer. Never invent hidden knots or holes, extra support panels or new paths. Unclear hidden structure remains unverified.` : 'LACING LOCAL EDIT: CURRENT_TARGET remains the sole lace-state authority outside an explicitly named lacing correction. Do not reset its laces from DESIGN_MASTER, transfer a new arrangement or invent attachment holes during an unrelated repair. Preserve original eyestay and tongue geometry.'}
- Preserve the tongue, tongue label, collar and opening edge, the complete padded leather/synthetic collar-wrap panel whose upper edge forms the opening, lining, heel pull tab or top extension, quick-lace system, ground-contact outsole and tread exactly from the output canvas. ${meshAuthority}
${mode !== 'view' ? `- A protected-part restoration requires that part to be explicitly named. Use its matching original only as the local donor; do not automatically restore unrelated parts during another edit. Protected parts cannot receive new decoration.` : ''}
- When a surface identity, side, wrap or visibility is uncertain, leave that area exactly as the output canvas. Never solve uncertainty by turning the camera, mirroring a shoe or copying the outer design into an inner middle.
`;
  if (mode !== 'view') return common + `
DERIVED-IMAGE LOCAL REVISION CONTRACT:
- CURRENT_TARGET already contains the approved state for this angle. Apply the named correction visibly as the acceptance criterion inside the smallest matching region. If it conflicts with CURRENT_TARGET, correct the named defect; do not preserve a rejected error. Every unmentioned pixel, outer/inner assignment, Logo, protected part and successful design detail remains authoritative.
- ORIGINAL_${target.toUpperCase()} is the exact geometry and original-detail donor for this angle. Preserve its toe outline, toe-cap/vamp seam, perforation layout, stitch paths, overlays, mesh texture, lace start and material boundary unless the designer explicitly names that detail for a surface-appearance change. Never redraw or simplify these construction details.
- DESIGN_MASTER is consistency evidence, not permission to reapply the whole style. Use a named design continuation only when the correction requests it and the corresponding final design source is supplied. Never replace CURRENT_TARGET, recompose the shoe or make an unrelated style correction.
${['pair_heels', 'pair_45', 'pair_top'].includes(target) ? `- PAIR-ANGLE CORRECTION: DESIGN_LEFT_INNER is the current approved left-medial final state; ORIGINAL_LEFT_INNER is its structural comparison. For an explicitly requested medial correction, use only the approved inner design layers and map them to matching, visible medial panels in CURRENT_TARGET. The right shoe medial appearance is the anatomical L-medial to R-medial mirror of those approved design layers, placed on the right shoe's own ORIGINAL_${target.toUpperCase()} construction. Do not infer from screen direction or mirror original logos, readable text, seams, materials or the whole shoe. Unknown or unmatched panels stay original.` : ''}
`;
  if (target === 'left_inner' && innerDesignMode === 'none') return common + `\nLEFT-INNER NO SURFACE ART: Preserve every medial panel, Logo, original color, toe and heel surface exactly from INPUT 1. Transfer only the approved ordinary-lace state physically visible in this angle from DESIGN_MASTER; do not add artwork or infer unseen attachment holes. No medial decoration is authorized.\n`;
  if (target === 'left_inner' && innerDesignMode === 'mirror_outer') return common + `
LEFT-INNER MIRRORED-DESIGN CONTRACT:
- INPUT 1 ORIGINAL_LEFT_INNER is the immutable canvas and direction authority. Output exactly this ONE physical LEFT shoe viewed from its INNER/MEDIAL side. Keep its toe on the exact same side of the frame as INPUT 1, keep every medial seam and medial Logo position, and never flip the canvas horizontally. INPUT 3 DESIGN_MASTER may have the opposite toe direction because it is an outer-side evidence image; never copy that camera or direction.
- Compare INPUT 2 ORIGINAL_LEFT_OUTER with INPUT 3 DESIGN_MASTER and compute the exact MASTER DELTA. Adapt those same design layers onto the actual left-medial panels of INPUT 1. This is L lateral to L medial surface adaptation, NOT an L-to-R foot mirror. The two photos may point in the SAME direction or opposite directions; neither case changes their foot or surface identity. Every medial color region, line, symbol and finish must have one identifiable counterpart in the outer delta, with the same toe-to-heel order, relative scale, line width, density and edge language. Adapt only to real medial seams and material boundaries; never invent a replacement shape, new cap, balancing accent or alternative composition.
- Mirroring applies to surface appearance only. Preserve INPUT 1 silhouette, inner-side construction, panel count, seams, mesh limits, Logo identity and location, original eyestay geometry, quick-lace system, tongue, collar, lining, pull tab, ground outsole and tread. Never turn the inner view into an outer view, never reuse the master image silhouette and never move an outer Logo onto the inner side.
- The mirrored medial design and verified toe/heel wraps together define the final left-inner state. Do not add any mark absent from the MASTER DELTA. Internal counterpart audit: each changed medial region must have an exact outer-delta source; if no one-to-one source exists, restore that region from INPUT 1. Final direction audit: INPUT 1 and output must overlay in pose and toe direction; only authorized surface appearance may differ.
- Any later ORIGINAL_PAIR_HEELS, ORIGINAL_PAIR_45 or ORIGINAL_PAIR_TOP inputs are construction evidence only. Use them to understand real seam connections, end curvature, occlusion and which inner panel corresponds to an outer panel; never copy their original colors over either final side state and never use them as an output canvas.
`;
  if (target === 'left_inner') return common + `
LEFT-INNER STRUCTURE-ADAPTED CONTINUATION CONTRACT:
- INPUT 1 ORIGINAL_LEFT_INNER is the sole source of shoe identity, camera, geometry and direction. Output exactly this ONE physical LEFT shoe viewed from its INNER/MEDIAL side, with its arch-side construction, medial seams and medial Logo positions retained. Keep the toe on the exact same side of the frame as INPUT 1 and never flip the canvas horizontally. DESIGN_MASTER supplies the design language only for the toe and heel continuation zones below; it is never a replacement shoe. Never output a left-outer/lateral view and never mirror, flip, rotate or substitute the master.
- INPUT 2 ORIGINAL_LEFT_OUTER and INPUT 3 DESIGN_MASTER define the approved outer design delta and its visual identity. Any later ORIGINAL_PAIR_HEELS, ORIGINAL_PAIR_45 and ORIGINAL_PAIR_TOP inputs are construction evidence only: use them together with INPUT 1 to understand how toe and heel surfaces turn, which seams physically connect, and where outer and inner panels differ. Never use a later input as the canvas or as a new design source.
- MIRROR IS OFF in end_wrap_only. Compare INPUT 2 ORIGINAL_LEFT_OUTER with INPUT 3 DESIGN_MASTER. If approved artwork, color or finish actually reaches the shoe's toe or heel and the uploaded originals show that surface continuing around to the inner side, continue that SAME design across the corresponding visible inner toe or heel surface. Carry the complete physically connected portion needed for visual continuity, not merely a narrow seam fragment. If the outer design stops before the turn or no connection is evidenced, add nothing there. Never copy outer midfoot artwork onto inner midfoot.
- Fit each continuation to INPUT 1 ORIGINAL_LEFT_INNER: follow its actual toe cap, heel overlay, seams, materials and proportions. The receiving toe or heel panel may differ in outline and size from the outer panel. Keep the source color order, direction, line weight, density and finish while clipping at the real panel boundary. Do not invent a new motif, palette color, cap, heel block, Logo treatment or focal point.
- The inner midfoot, quarter, medial Logo and unrelated panels remain original. The checkbox alone authorizes full left-inner adaptation. Preserve original eyelets and holes, quick-lace parts, tongue, collar, lining, ground outsole and every unrelated inner detail; approved ordinary lacing remains a separate whole-shoe state.
- Final continuity audit: mentally assemble all supplied original angles with the two final side views. The toe and heel must meet without a color-order break, reversed direction, duplicated motif or missing continuation, while every inner-specific construction detail remains faithful to INPUT 1. If a proposed change cannot satisfy both design continuity and structural evidence, simplify that continuation rather than inventing a solution.
`;
  if (target === 'pair_45') return common + `
PAIR 45-DEGREE TWO-MASTER CONTRACT:
- Output exactly the same TWO physical shoes in the uploaded oblique 45-degree arrangement. Keep each shoe's original bounding box, occupied-canvas ratio, spacing and overlap; do not enlarge either shoe to make artwork easier to see. Never output an overhead, rear or side-profile replacement.
- Reuse both locked side states; neither target view may reinterpret or complete them.
- Classify every visible shoe face once as OUTER/LATERAL or INNER/MEDIAL. Transfer the exact OUTER DELTA only to visible outer faces and the exact INNER DELTA only to visible inner faces, mirrored anatomically for the right shoe. A region unchanged in its own final side master remains unchanged here.
- At toe and heel turn-edges, join only terminal states that are already visible in the two locked side masters. Preserve their colors, boundary order, direction, scale, density and finish. Never invent a transition, new toe accent, alternative stripe, broader field or missing artwork to make the pair look balanced.
- Final four-zone audit: left-shoe outer, left-shoe inner, right-shoe outer and right-shoe inner must each match the corresponding locked side state. Never copy a page-coordinate direction, swap inner and outer, remove a true side design or add a mark absent from both final masters.
`;
  if (target === 'pair_heels') return common + `
PAIR-HEEL ENDPOINT CONTRACT:
- Output the same straight rear view of exactly TWO heels. Copy each complete padded collar-wrap panel from the output canvas, including its original color, grain, stitching, wordmark and Logo.
- The rear view is only the physical meeting of the two locked side states; neither side may be redesigned, averaged, recolored or replaced by the other.
- Compare each original/final pair. Make three independent layer decisions before painting anything: A) separate lower-heel upper/overlay below the protected collar wrap; B) non-ground midsole/cupsole sidewall (鞋帮); C) ground-contact outsole/tread. Never merge evidence between these layers.
- For layer A and layer B separately, mark continuation PRESENT when an actual master change reaches any portion of that same layer that is physically visible in the rear target, including a narrow outer or inner shoulder at the side of the heel. A change that stops before every rear-visible portion, belongs to an adjacent layer, or is uncertain is ABSENT. Layer C is always ABSENT and remains original.
- When PRESENT, transfer only the terminal state visible exactly where that layer exits its corresponding OUTER or INNER final side: the same terminal colors, count of color regions, boundary order, finish, stroke direction and density. Join the two terminal states only across the same continuous rear part and stop at its real center seam or layer boundary. Only the ADDED DESIGN on the right shoe is anatomically mirrored. Each shoe's actual rear construction, original marks, text and asymmetric details come independently from its OWN pixels in INPUT 1. Never mirror by page coordinates. Never mirror original anatomy, clone either original shoe, swap inner/outer, or average the two rear compositions.
- Endpoint continuation is not permission to replay, enlarge or complete the side artwork. Do not widen a terminal stripe into a field, repeat a side motif across the heel, introduce a color absent at that layer's endpoint, move an upper color onto the sidewall, move a sidewall color onto the upper, or paint any medial region without a matching visible endpoint in the locked INNER state. Preserve every ABSENT layer exactly from the output canvas.
- If a narrow line tapers or ends before rear center but its terminal fragment remains visible on the rear target's side shoulder, reproduce only that short visible fragment at matching width and stop point. Do not erase it, and do not extend it across the rear center.
- Final audit, layer by layer and shoe by shoe: every changed rear layer must match its visible source endpoint; unchanged or uncertain layers remain original. Never create a new rear motif.
`;
  if (target === 'pair_top') return common + `
PAIR-TOP TWO-MASTER CONTRACT:
- Output the same overhead view of exactly TWO complete shoes. Keep both shoes' original rotations, spacing, toe directions, openings and original eyestay geometry; ordinary lace paths follow the locked master state.
- Reuse the two locked side states defined above.
- Use each shoe's lace centerline and real construction to separate its LATERAL and MEDIAL visible surfaces. Transfer only the exact OUTER DELTA to lateral-top continuations and only the exact INNER DELTA to medial-top continuations, mirrored anatomically for the right shoe. If a surface is unchanged in its own final side master, keep that surface unchanged here.
- Join the two master states at toe and heel only where their visible terminal changes physically reach the same end surface. Preserve exact color, boundary order, direction, scale, density and finish. Never invent a top-view composition, symmetrize artwork, fill a blank area or spread a side design across an unrelated panel.
- Never recolor the complete padded collar-wrap panel whose upper edge forms the opening. Final audit each shoe's lateral half against the OUTER pair and medial half against the INNER pair. The 45-degree and overhead outputs must reproduce the same two locked side states without making separate design decisions.
`;
  return common + `
LEFT-OUTER CONTRACT:
- Output exactly ONE physical LEFT shoe viewed from its OUTER/LATERAL side with the target canvas orientation. Transfer the approved master state only; do not redesign it or change the camera.
`;
}

export function targetViewContract(target: FinishedViewId, mode: ImageMode, innerDesignMode: InnerDesignMode = 'end_wrap_only') {
  if (mode === 'view' || mode === 'modify' || mode === 'repair') return derivedViewContract(target, mode, innerDesignMode);
  if (target !== 'left_outer') throw new Error('主设计只能生成左外侧主稿；其他角度必须使用五视图迁移流程。');
  if (mode === 'master') return `LEFT-OUTER MASTER REGISTRATION CONTRACT:
- ORIGINAL_LEFT_OUTER is the sole canvas. Keep its exact camera, silhouette, panel construction, seams, material identity, lighting, shadow and Logo positions. There is no DESIGN_MASTER input in this request.
- First classify visible surfaces as primary, supporting, material-limited or protected. Build one coherent composition from the task card's anchor, continuation and echo surfaces; do not treat front, middle, rear and sidewall as separate mini-designs.
- Except for an explicitly minimal design, make the assigned intervention readable through one substantial field, complete path, strong negative shape, Logo relationship or material hierarchy. Repeated recoloring alone is not a composition.
- Preserve at least one meaningful original-color area as intentional contrast. Open mesh accepts only low-coverage continuation; a selected broad non-ground foam sidewall participates at its real scale. Preserve all geometry, texture and protected regions defined by the route's single surface map.`;
  if (mode === 'redesign') return `LEFT-OUTER REDESIGN CONTRACT:
- CURRENT_TARGET is the sole canvas. Keep its exact pose, geometry, materials and every successful feature outside the designer's named redesign scope.
- ORIGINAL_LEFT_OUTER is structure and protected-region evidence only. It may not replace CURRENT_TARGET or restore the whole shoe.
- Recompose only the requested design relationship at readable scale while preserving the route's single surface map, Logo identity and all unmentioned details.`;
  return `PROTECTED-AREA RESTORE CONTRACT:
- CURRENT_TARGET is the sole canvas. ORIGINAL_LEFT_OUTER is a donor only for the specifically named protected region.
- Replace only that seam-bounded region with its original appearance; preserve every pixel outside it as closely as possible. Never restore or redesign the whole shoe.`;
}
