// Upload evidence and delivered images are different contracts. Never join by index.
export const VIEW_CONTRACT_VERSION = 'target-canvas-v3';
export const originalViews = [
  { id: 'left_outer', label: '左外侧' },
  { id: 'right_outer', label: '右外侧' },
  { id: 'pair_heels', label: '双脚后跟' },
  { id: 'pair_45', label: '整双鞋 45°' },
  { id: 'pair_top', label: '整双鞋俯视' },
] as const;
export const finishedViews = [
  { id: 'left_outer', label: '左外侧', originalId: 'left_outer' },
  { id: 'right_outer', label: '右外侧', originalId: 'right_outer' },
  { id: 'pair_heels', label: '双脚后跟', originalId: 'pair_heels' },
  { id: 'pair_45', label: '整双鞋 45°', originalId: 'pair_45' },
  { id: 'pair_top', label: '整双鞋俯视', originalId: 'pair_top' },
] as const;
export type OriginalViewId = typeof originalViews[number]['id'];
export type FinishedViewId = typeof finishedViews[number]['id'];
export type ImageMode = 'master' | 'view' | 'modify' | 'repair' | 'redesign';
export type OriginalPhoto<T> = { viewId: OriginalViewId; file: T };
export function planBatchUploads<T extends { name: string }>(files: T[]) {
  if (files.length !== 5) throw new Error('批量上传请一次选择 5 张照片；单张补传或替换请点击对应角度。');
  const assigned = new Set<number>();
  const pending: { file: T; index: number; byName: boolean }[] = [];
  const matchers = [
    /左(?:脚|鞋)?外(?:侧|测)|left[ _-]?(?:outer|outside|lateral)/i,
    /右(?:脚|鞋)?外(?:侧|测)|right[ _-]?(?:outer|outside|lateral)/i,
    /后跟|鞋跟|heel/i,
    /45\s*[°度]|(?:^|[ _-])45(?=[ _.-]|$)|pair[ _-]?45/i,
    /俯视|顶视|鸟瞰|overhead|(?:^|[ _-])(?:pair[ _-]?)?top(?=[ _.-]|$)/i,
  ];
  for (const file of files) {
    if (/[左右](?:脚|鞋)?内(?:侧|测)|(?:left|right)[ _-]?(?:inner|medial)/i.test(file.name)) throw new Error(`“${file.name}”标为内侧；本组原鞋需要左右外侧，请重新选择。`);
    const matches = matchers.flatMap((pattern, index) => pattern.test(file.name) ? [index] : []);
    if (matches.length > 1) throw new Error(`“${file.name}”含多个角度名称，请使用单一角度名称或逐张上传。`);
    const index = matches[0] ?? -1;
    if (assigned.has(index)) throw new Error(`多张照片都标为“${originalViews[index].label}”，请检查所选照片。`);
    if (index >= 0) assigned.add(index);
    pending.push({ file, index, byName: index >= 0 });
  }
  const empty = originalViews.map((_, index) => index).filter(index => !assigned.has(index));
  return pending.map(item => item.index >= 0 ? item : { ...item, index: empty.shift()! });
}
export const boundaryNotice = '每个成品角度使用对应原鞋基准。整片鞋舌、鞋舌标签与边缘、鞋口包边/滚边、靠近内里的上沿、鞋内/内里、鞋底与内侧主体必须保持原图；当前没有像素遮罩或自动视觉验收，所有成图待逐角度人工检查。';
export type BoundaryCheck = 'pending' | 'passed' | 'failed';
export function draftViewLabels(version?: string) { return version === VIEW_CONTRACT_VERSION ? finishedViews.map(v => v.label) : ['左外侧', '左内侧（旧稿）', '双脚后跟', '整双鞋 45°', '整双鞋俯视']; }
export function isCurrentDraft(version?: string) { return version === VIEW_CONTRACT_VERSION; }
export function resetBoundaryChecks(checks: BoundaryCheck[] | undefined, index: number): BoundaryCheck[] { const next: BoundaryCheck[] = index === 0 ? Array(5).fill('pending') : [...(checks || Array(5).fill('pending'))]; next[index] = 'pending'; return next; }
export function isDeliverable(images: Array<unknown>, checks?: BoundaryCheck[]) { return images.length === 5 && images.every(Boolean) && checks?.length === 5 && checks.every(c => c === 'passed'); }

const legacyIds = ['left_outer', 'left_inner', 'pair_heels', 'pair_45', 'pair_top'];
export function uploadedViewId(photo: { viewId?: string } | undefined, index: number) {
  return photo ? photo.viewId ?? legacyIds[index] : undefined;
}
export function validOriginalSet(photos: Array<{ viewId?: string } | undefined>) {
  return photos.length === 5 && originalViews.every((view, index) => uploadedViewId(photos[index], index) === view.id);
}
export function snapshotOriginals<T>(photos: Array<{ viewId?: string; file: T } | undefined>): OriginalPhoto<T>[] {
  if (!validOriginalSet(photos)) throw new Error('请按新版五个槽位上传原鞋；旧版第二张为左内侧，不能当作右外侧使用。照片和旧设计仍保留。');
  return originalViews.map((view, index) => ({ viewId: view.id, file: photos[index]!.file }));
}
export function expectedImageRoles(mode: ImageMode, target: FinishedViewId = 'left_outer'): string[] {
  const targetRole = `ORIGINAL_${target.toUpperCase()}`;
  const others = originalViews.filter(view => view.id !== target).map(view => `ORIGINAL_${view.id.toUpperCase()}`);
  return mode === 'master' ? [targetRole, ...others]
    : mode === 'view' ? [targetRole, 'DESIGN_MASTER', ...others]
    : mode === 'redesign' ? ['CURRENT_TARGET', targetRole, ...others]
    : ['CURRENT_TARGET', targetRole, 'DESIGN_MASTER', ...others];
}
export function planDesignImages<T>(mode: ImageMode, photos: OriginalPhoto<T>[], master?: T, current?: T, target: FinishedViewId = 'left_outer') {
  if (!validOriginalSet(photos)) throw new Error('该设计缺少已确认角度的原鞋照片，请新建一批；旧设计仍可查看下载。');
  if (!finishedViews.some(view => view.id === target) || ((mode === 'master' || mode === 'redesign') && target !== 'left_outer')) throw new Error('成品角度无效。');
  if ((mode === 'view' || mode === 'modify' || mode === 'repair') && master == null) throw new Error('缺少本款左外侧主设计。');
  if ((mode === 'modify' || mode === 'repair' || mode === 'redesign') && current == null) throw new Error('所选角度尚未生成，请先生成该角度再返修。');
  const filesByRole = new Map(photos.map(photo => [`ORIGINAL_${photo.viewId.toUpperCase()}`, photo.file]));
  if (master != null) filesByRole.set('DESIGN_MASTER', master);
  if (current != null) filesByRole.set('CURRENT_TARGET', current);
  const roles = expectedImageRoles(mode, target);
  return { files: roles.map(role => filesByRole.get(role)!), fields: { referenceVersion: VIEW_CONTRACT_VERSION, imageRoles: JSON.stringify(roles) } };
}
export function validateViewRequest(version: string, mode: string, target: string, rawRoles: string, imageCount: number) {
  if (version !== VIEW_CONTRACT_VERSION) throw new Error('此页面使用旧版角度协议，请先保存或下载当前成果，再刷新页面重新上传五张原鞋照片。');
  if (!['master', 'view', 'modify', 'repair', 'redesign'].includes(mode)) throw new Error('不支持的设计操作。');
  if (!finishedViews.some(view => view.id === target) || ((mode === 'master' || mode === 'redesign') && target !== 'left_outer')) throw new Error('成品角度无效；本组五个成品必须各有对应原鞋基准。');
  let roles: unknown;
  try { roles = JSON.parse(rawRoles); } catch { throw new Error('参考图片角度信息不完整。'); }
  const expected = expectedImageRoles(mode as ImageMode, target as FinishedViewId);
  if (!Array.isArray(roles) || imageCount !== expected.length || JSON.stringify(roles) !== JSON.stringify(expected)) throw new Error('参考图片与角度角色不匹配，已停止发送，避免错误画布或角度。');
  return expected.map((role, index) => `INPUT ${index + 1}: ${role}`).join('\n');
}

export function targetViewContract(target: FinishedViewId, mode: ImageMode) {
  const masterRule = mode === 'redesign' ? 'There is no separate DESIGN_MASTER input: CURRENT_TARGET is the existing generated master to revise.' : 'DESIGN_MASTER is only a design-state reference, NEVER the camera or canvas for a different angle.';
  const common = `FIRST INPUT IS THE EDIT CANVAS: ${mode === 'modify' || mode === 'repair' || mode === 'redesign' ? 'CURRENT_TARGET; retain its pose and edit in place' : 'the named TARGET ORIGINAL; preserve its exact layout'}. ${masterRule} HARD LOCK: copy the entire tongue including its label, trim and edges; the complete collar/foot-opening binding, piping and top rim nearest the lining; interior/lining; soles; and medial main panels unchanged from this target original. These locked areas are NOT outer-side design panels, even when visible beside an editable panel. No theme color, spray, drawing or symbol may touch, cross or tint them. No pixel mask or automated boundary inspection is supplied. Use named image roles from the manifest, never infer a side from its list index. LEFT/RIGHT identify the wearer's physical shoes; OUTER/LATERAL is the little-toe side, INNER/MEDIAL the arch side. A view does not authorize new artwork. Only show existing design on physically visible surfaces; occluded design stays occluded.\n`;
  const original = finishedViews.find(view => view.id === target)!.originalId!;
  const base = `TARGET ORIGINAL: ORIGINAL_${original.toUpperCase()}. Preserve this original's camera, crop, shoe count, exact pose, overlap, perspective, structure, seams, materials, lighting and white background. `;
  if (target === 'pair_45') return common + base + `Output exactly TWO shoes (one pair), not two left shoes or two pairs. Do NOT force a right-outer/left-inner arrangement, and do not rearrange shoes to expose more surfaces. If the uploaded pose shows LEFT OUTER, RIGHT INNER and a sliver of RIGHT OUTER, retain exactly those visible surfaces and occlusions. The left outer carries the master, every visible right outer portion carries its anatomical mirrored mapping, and both inner-side main panels retain the original appearance. Approved toe/heel color continuity may appear only where physically visible; no artwork leaks onto medial panels.`;
  if (target === 'pair_top') return common + base + `Output exactly TWO shoes in the original top arrangement. Keep BOTH medial-side main panels, tongues, lining and soles unchanged. Show the same outer design only at truly visible lateral surfaces and the same approved toe/heel continuity; never flatten or wrap an outer graphic over the whole upper. Keep the complete approved lace color consistent on both shoes.`;
  if (target === 'pair_heels') return common + base + `Output exactly TWO shoes in the original rear arrangement. Continue only the approved master palette/placement modestly across the exterior heel for continuity, identically across the pair; no new independent heel motif. Preserve heel shape, seams, sole, collar/lining and medial-side main panels.`;
  if (target === 'right_outer') return common + base + `Output exactly ONE physical RIGHT shoe OUTER/LATERAL view. Preserve ORIGINAL_RIGHT_OUTER handedness, camera, shoe geometry and recognizable logo. Map the same outer design anatomically across the pair, never flip a left image or replace the right shoe with the master. Keep all protected areas from this right original unchanged.`;
  return common + base + `Output exactly ONE physical LEFT shoe OUTER/LATERAL view. This is the design master. Use ORIGINAL_RIGHT_OUTER as evidence for the other shoe's construction, not as this target. Establish one shared outer-side design state, including explicit restrained toe/heel continuity if needed; never design the medial-side main panels.`;
}
