// Upload evidence and delivered images are different contracts. Never join by index.
export const VIEW_CONTRACT_VERSION = 'outer-pair-v2';
export const originalViews = [
  { id: 'left_outer', label: '左外侧' },
  { id: 'right_outer', label: '右外侧' },
  { id: 'pair_heels', label: '双脚后跟' },
  { id: 'pair_45', label: '整双鞋 45°' },
  { id: 'pair_top', label: '整双鞋俯视' },
] as const;
export const finishedViews = [
  { id: 'left_outer', label: '左外侧', originalId: 'left_outer' },
  { id: 'left_inner', label: '左内侧', originalId: null },
  { id: 'pair_heels', label: '双脚后跟', originalId: 'pair_heels' },
  { id: 'pair_45', label: '整双鞋 45°', originalId: 'pair_45' },
  { id: 'pair_top', label: '整双鞋俯视', originalId: 'pair_top' },
] as const;
export type OriginalViewId = typeof originalViews[number]['id'];
export type FinishedViewId = typeof finishedViews[number]['id'];
export type ImageMode = 'master' | 'view' | 'modify' | 'repair';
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
export const innerViewNotice = '左内侧为推导视图：五张原图没有左内侧直拍，需参考 45°、俯视和后跟可见细节；被遮挡区域无法保证准确还原，请人工检查。';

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
export function expectedImageRoles(mode: ImageMode): string[] {
  return [
    ...(mode === 'modify' || mode === 'repair' ? ['CURRENT_TARGET', 'DESIGN_MASTER'] : mode === 'view' ? ['DESIGN_MASTER'] : []),
    ...originalViews.map(view => `ORIGINAL_${view.id.toUpperCase()}`),
  ];
}
export function planDesignImages<T>(mode: ImageMode, photos: OriginalPhoto<T>[], master?: T, current?: T) {
  if (!validOriginalSet(photos)) throw new Error('该设计缺少已确认角度的原鞋照片，请新建一批；旧设计仍可查看下载。');
  if (mode !== 'master' && master == null) throw new Error('缺少本款左外侧主设计。');
  if ((mode === 'modify' || mode === 'repair') && current == null) throw new Error('所选角度尚未生成，请先生成该角度再返修。');
  return {
    files: [
      ...(mode === 'modify' || mode === 'repair' ? [current!, master!] : mode === 'view' ? [master!] : []),
      ...photos.map(photo => photo.file),
    ],
    fields: { referenceVersion: VIEW_CONTRACT_VERSION, imageRoles: JSON.stringify(expectedImageRoles(mode)) },
  };
}
export function validateViewRequest(version: string, mode: string, target: string, rawRoles: string, imageCount: number) {
  if (version !== VIEW_CONTRACT_VERSION) throw new Error('此页面使用旧版角度协议，请先保存或下载当前成果，再刷新页面重新上传五张原鞋照片。');
  if (!['master', 'view', 'modify', 'repair'].includes(mode)) throw new Error('不支持的设计操作。');
  if (!finishedViews.some(view => view.id === target) || (mode === 'master' && target !== 'left_outer')) throw new Error('成品角度无效；右外侧是原鞋依据，不是本组的左内侧成品。');
  let roles: unknown;
  try { roles = JSON.parse(rawRoles); } catch { throw new Error('参考图片角度信息不完整。'); }
  const expected = expectedImageRoles(mode as ImageMode);
  if (!Array.isArray(roles) || imageCount !== expected.length || JSON.stringify(roles) !== JSON.stringify(expected)) throw new Error('参考图片与角度角色不匹配，已停止发送，避免把外侧原图误当内侧。');
  return expected.map((role, index) => `INPUT ${index + 1}: ${role}`).join('\n');
}

export function targetViewContract(target: FinishedViewId, mode: ImageMode) {
  const common = `Use named image roles from the manifest, never infer a side from its list index. LEFT/RIGHT identify the wearer's physical shoes; OUTER/LATERAL is the little-toe side, INNER/MEDIAL the arch side. A view does not authorize new artwork. Only show existing design on physically visible surfaces; occluded design stays occluded.\n`;
  if (target === 'left_inner') return common + `TARGET: LEFT INNER / LEFT MEDIAL, exactly ONE physical left shoe. There is NO direct ORIGINAL_LEFT_INNER photo in this five-photo set. ORIGINAL_RIGHT_OUTER is the RIGHT shoe OUTSIDE, NEVER a left-inner base image and must never be flipped or relabeled to impersonate it. Infer only evidenced left-inner construction from ORIGINAL_PAIR_45, ORIGINAL_PAIR_TOP and ORIGINAL_PAIR_HEELS; do not treat the outer master as inner-panel artwork or invent special panels, logos or materials on unseen areas. Preserve original medial-side panel colors and appearance. Only naturally visible approved toe/heel continuity and the complete approved lace color may extend into this view. ${mode === 'modify' || mode === 'repair' ? 'Preserve CURRENT_TARGET framing, pose and camera during revision; originals supply construction evidence, not a replacement pair layout.' : 'Derive a coherent left-medial product view without changing the physical shoe design; hidden details are inferred, not photographically verified.'}`;
  const original = finishedViews.find(view => view.id === target)!.originalId!;
  const base = `TARGET ORIGINAL: ORIGINAL_${original.toUpperCase()}. Preserve this original's camera, crop, shoe count, exact pose, overlap, perspective, structure, seams, materials, lighting and white background. `;
  if (target === 'pair_45') return common + base + `Output exactly TWO shoes (one pair), not two left shoes or two pairs. Do NOT force a right-outer/left-inner arrangement, and do not rearrange shoes to expose more surfaces. If the uploaded pose shows LEFT OUTER, RIGHT INNER and a sliver of RIGHT OUTER, retain exactly those visible surfaces and occlusions. The left outer carries the master, every visible right outer portion carries its anatomical mirrored mapping, and both inner-side main panels retain the original appearance. Approved toe/heel color continuity may appear only where physically visible; no artwork leaks onto medial panels.`;
  if (target === 'pair_top') return common + base + `Output exactly TWO shoes in the original top arrangement. Keep BOTH medial-side main panels, tongues, lining and soles unchanged. Show the same outer design only at truly visible lateral surfaces and the same approved toe/heel continuity; never flatten or wrap an outer graphic over the whole upper. Keep the complete approved lace color consistent on both shoes.`;
  if (target === 'pair_heels') return common + base + `Output exactly TWO shoes in the original rear arrangement. Continue only the approved master palette/placement modestly across the exterior heel for continuity, identically across the pair; no new independent heel motif. Preserve heel shape, seams, sole, collar/lining and medial-side main panels.`;
  return common + base + `Output exactly ONE physical LEFT shoe OUTER/LATERAL view. This is the design master. Use ORIGINAL_RIGHT_OUTER as evidence for the other shoe's construction, not as this target. Establish one shared outer-side design state, including explicit restrained toe/heel continuity if needed; never design the medial-side main panels.`;
}
