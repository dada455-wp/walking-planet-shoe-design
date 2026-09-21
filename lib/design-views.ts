// Upload evidence and delivered images are different contracts. Never join by index.
export const VIEW_CONTRACT_VERSION = 'target-canvas-v15';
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
  if (files.length < 4 || files.length > 5) throw new Error('批量上传请一次选择 4 或 5 张照片；左外侧必须提供，最多只缺少一个其他角度。');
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
  return result;
}
export const boundaryNotice = '只生成本款实际提供的原鞋角度，每个成品都使用对应原图作为画布，缺失角度不猜测、不补造。设计者所说的鞋帮特指鞋面下方、接地外底上方的中底外侧宽带／侧墙；整条宽带及其非金属压印 Logo 可以改色、渐变、喷绘或画图。只保护最底部真实接地外底和底纹。内侧主体、鞋舌、鞋口、鞋内，以及上边直接构成鞋口并包住填充物的整块领口皮片保持原图。主稿若设计了鞋头鞋面或与领口皮片分开的独立外后跟裁片，其他已提供角度只在真实可见的同一部位延续；未设计时保持对应原图。系统会辅助比对原图轮廓，但不拦截或隐藏任何已返回成图，最终由设计师逐角度人工判断。';
export type BoundaryCheck = 'pending' | 'passed' | 'failed';
export function draftViewLabels(version?: string) {
  if (version === VIEW_CONTRACT_VERSION || version === 'target-canvas-v14' || version === 'target-canvas-v12' || version === 'target-canvas-v11' || version === 'target-canvas-v10' || version === 'target-canvas-v9' || version === 'target-canvas-v8' || version === 'target-canvas-v7' || version === 'target-canvas-v6' || version === 'target-canvas-v5' || version === 'target-canvas-v4') return finishedViews.map(v => v.label);
  if (version === 'target-canvas-v3') return ['左外侧', '右外侧（旧稿）', '双脚后跟', '整双鞋 45°', '整双鞋俯视'];
  return ['左外侧', '左内侧（旧稿）', '双脚后跟', '整双鞋 45°', '整双鞋俯视'];
}
export function isCurrentDraft(version?: string) { return version === VIEW_CONTRACT_VERSION || version === 'target-canvas-v14' || version === 'target-canvas-v12' || version === 'target-canvas-v11' || version === 'target-canvas-v10' || version === 'target-canvas-v9' || version === 'target-canvas-v8' || version === 'target-canvas-v7' || version === 'target-canvas-v6' || version === 'target-canvas-v5' || version === 'target-canvas-v4'; }
export function resetBoundaryChecks(checks: BoundaryCheck[] | undefined, index: number): BoundaryCheck[] { const next: BoundaryCheck[] = index === 0 ? Array(5).fill('pending') : [...(checks || Array(5).fill('pending'))]; next[index] = 'pending'; return next; }
export function isDeliverable(images: Array<unknown>, checks?: BoundaryCheck[], providedViewIds: readonly string[] = finishedViews.map(view => view.id)) {
  const required = finishedViews.map((view, index) => ({ view, index })).filter(item => providedViewIds.includes(item.view.id));
  return required.length >= 4 && required.every(item => Boolean(images[item.index]) && checks?.[item.index] === 'passed');
}

export function leftInnerNeedsRendering(_dna: string) {
  // Only the returned master image proves whether toe or heel treatment exists.
  // Generate against the matching inner original, then let the strict transfer mask
  // preserve the full image when neither approved region changed.
  return true;
}

const legacyIds = ['left_outer', 'left_inner', 'pair_heels', 'pair_45', 'pair_top'];
export function uploadedViewId(photo: { viewId?: string } | undefined, index: number) {
  return photo ? photo.viewId ?? legacyIds[index] : undefined;
}
export function validOriginalSet(photos: Array<{ viewId?: string } | undefined>) {
  const present = photos.flatMap((photo, index) => photo ? [{ id: uploadedViewId(photo, index), index }] : []);
  if (present.length < 4 || present.length > 5 || !present.some(item => item.id === 'left_outer')) return false;
  if (new Set(present.map(item => item.id)).size !== present.length) return false;
  if (!present.every(item => originalViews.some(view => view.id === item.id))) return false;
  // Five-slot upload state remains position-locked. Compact four-photo snapshots are
  // identified by their explicit viewId after the missing slot is removed.
  return photos.length < 5 || present.every(item => originalViews[item.index]?.id === item.id);
}
export function snapshotOriginals<T>(photos: Array<{ viewId?: string; file: T } | undefined>): OriginalPhoto<T>[] {
  if (!validOriginalSet(photos)) throw new Error('请至少上传左外侧和另外三个有效角度；右外侧旧批次不能用于新任务。照片和旧设计仍保留。');
  const byId = new Map(photos.flatMap((photo, index) => photo ? [[uploadedViewId(photo, index), photo.file] as const] : []));
  return originalViews.flatMap(view => byId.has(view.id) ? [{ viewId: view.id, file: byId.get(view.id)! }] : []);
}
export function expectedImageRoles(mode: ImageMode, target: FinishedViewId = 'left_outer', availableOriginalIds: readonly string[] = originalViews.map(view => view.id)): string[] {
  const targetRole = `ORIGINAL_${target.toUpperCase()}`;
  void availableOriginalIds;
  // DESIGN_MASTER already contains the approved left-outer appearance. Sending the
  // original left-outer photo again makes the model outvote an inner or pair canvas.
  return mode === 'master' ? [targetRole]
    : mode === 'view' ? [targetRole, 'DESIGN_MASTER']
    : mode === 'redesign' ? ['CURRENT_TARGET', targetRole]
    : mode === 'restore_protected' ? ['CURRENT_TARGET', targetRole]
    : ['CURRENT_TARGET', targetRole, 'DESIGN_MASTER'];
}
export function planDesignImages<T>(mode: ImageMode, photos: OriginalPhoto<T>[], master?: T, current?: T, target: FinishedViewId = 'left_outer') {
  if (!validOriginalSet(photos)) throw new Error('该设计缺少左外侧或没有达到至少四个已确认角度；旧设计仍可查看下载。');
  if (!finishedViews.some(view => view.id === target) || ((mode === 'master' || mode === 'redesign') && target !== 'left_outer')) throw new Error('成品角度无效。');
  if (!photos.some(photo => photo.viewId === target)) throw new Error('本款没有提供这个角度的原鞋照片，系统不会补造该角度。');
  if ((mode === 'view' || mode === 'modify' || mode === 'repair') && master == null) throw new Error('缺少本款左外侧主设计。');
  if ((mode === 'modify' || mode === 'repair' || mode === 'redesign' || mode === 'restore_protected') && current == null) throw new Error('所选角度尚未生成，请先生成该角度再返修。');
  const filesByRole = new Map(photos.map(photo => [`ORIGINAL_${photo.viewId.toUpperCase()}`, photo.file]));
  if (master != null) filesByRole.set('DESIGN_MASTER', master);
  if (current != null) filesByRole.set('CURRENT_TARGET', current);
  const roles = expectedImageRoles(mode, target, photos.map(photo => photo.viewId));
  return { files: roles.map(role => filesByRole.get(role)!), fields: { referenceVersion: VIEW_CONTRACT_VERSION, imageRoles: JSON.stringify(roles) } };
}
export function validateViewRequest(version: string, mode: string, target: string, rawRoles: string, imageCount: number) {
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
  const expected = expectedImageRoles(mode as ImageMode, target as FinishedViewId, originalIds);
  if (!Array.isArray(roles) || imageCount !== expected.length || JSON.stringify(roles) !== JSON.stringify(expected)) throw new Error('参考图片与角度角色不匹配，已停止发送，避免错误画布或角度。');
  return expected.map((role, index) => `INPUT ${index + 1}: ${role}`).join('\n');
}

export const DERIVED_VIEW_CONTRACT_ID = 'locked-five-view-transfer-v2';

export function derivedViewContract(target: FinishedViewId, mode: Extract<ImageMode, 'view' | 'modify' | 'repair'>) {
  const canvas = mode === 'view'
    ? `INPUT 1 ORIGINAL_${target.toUpperCase()} is the immutable output canvas.`
    : `INPUT 1 CURRENT_TARGET is the immutable output canvas; ORIGINAL_${target.toUpperCase()} is geometry evidence only.`;
  const common = `
LOCKED FIVE-VIEW TRANSFER CONTRACT ${DERIVED_VIEW_CONTRACT_ID} — THIS BLOCK IS INDEPENDENT FROM MASTER DESIGN GENERATION AND OVERRIDES EVERY EARLIER SENTENCE:
- ${canvas} Return exactly this same camera, angle, physical shoe side, shoe count, toe direction, crop, pose, overlap, silhouette, seams, materials, lighting and shadow. Keep every shoe's left, top, right and bottom silhouette coordinates fixed; its width, height and occupied-canvas ratio may not increase or decrease. Never use any later evidence image as the canvas.
- DESIGN_MASTER is appearance evidence only. This request may transfer an already visible approved treatment onto the same physical surface; it may not choose a style, compose, redesign, enlarge coverage, add detail or make the result more expressive.
- Preserve the tongue, tongue label, collar and opening edge, the complete padded leather/synthetic collar-wrap panel whose upper edge forms the opening, lining, heel pull tab or top extension, quick-lace system, ground-contact outsole and tread exactly from the output canvas. Preserve open mesh except for a local low-coverage continuation already visible on the master at the same physical location.
- When a surface identity, side, wrap or visibility is uncertain, leave that area exactly as the output canvas. Never solve uncertainty by turning the camera, mirroring a shoe or copying the outer design into an inner middle.
`;
  if (target === 'left_inner') return common + `
LEFT-INNER IMMUTABLE SIDE CONTRACT — FINAL AND LAST INSTRUCTION:
- INPUT 1 ORIGINAL_LEFT_INNER is the sole source of shoe identity, camera and geometry. Output exactly this ONE physical LEFT shoe viewed from its INNER/MEDIAL side, with its arch-side construction, medial seams and medial Logo positions retained. DESIGN_MASTER supplies colors and marks only inside the two end masks below; it is never a replacement shoe. Never output a left-outer/lateral view and never mirror, flip, rotate or substitute the master.
- The only two optional change masks are the physical TOE-END WRAP and the physical HEEL-END WRAP. A mask exists only when the approved master treatment visibly reaches that exact end of the shoe. Stop each mask at the first original seam or transition toward the medial midfoot.
- Every pixel outside those two end masks remains the output canvas. The entire medial middle and quarter, arch-side panels, medial Logo and carrier, eyestays, laces, tongue, collar and inner-side sidewall middle receive NO design, NO recolor and NO transferred outer artwork.
- If neither verified end wrap exists, return ORIGINAL_LEFT_INNER unchanged. This is never an independent design image.
`;
  if (target === 'pair_45') return common + `
PAIR 45-DEGREE OUTER/INNER CONTRACT — FINAL AND LAST INSTRUCTION:
- Output exactly the same TWO physical shoes in the uploaded oblique 45-degree arrangement. Keep each shoe's original bounding box, occupied-canvas ratio, spacing and overlap; do not enlarge either shoe to make artwork easier to see. Never output an overhead, rear or side-profile replacement.
- Classify each visible face once from the target canvas as OUTER/LATERAL or INNER/MEDIAL; the masks are mutually exclusive. A physical outer face transfers the already approved master treatment on the corresponding visible outer surfaces, mirrored anatomically for the right shoe.
- A physical inner face is NOT a design canvas. It may differ from the output canvas only inside a verified TOE-END WRAP or HEEL-END WRAP, stopped at the first seam toward the medial midfoot. Its entire inner middle, quarter, arch-side panel, medial Logo and carrier, eyestays, laces, tongue, collar and sidewall middle remain exactly original.
- Never extend the outer palette, broad color field, Logo treatment, cage treatment, spray, gradient, motif, strap or supporting style into an inner middle. Do not erase a true outer-face design while protecting an inner face.
`;
  if (target === 'pair_heels') return common + `
PAIR-HEEL CONTRACT — FINAL AND LAST INSTRUCTION:
- Output the same straight rear view of exactly TWO heels. Copy each complete padded collar-wrap panel from the output canvas, including its original color, grain, stitching, wordmark and Logo.
- Transfer every approved master treatment that visibly reaches the physical exterior heel end below the protected collar-wrap panel: an independent lower-heel panel, an outer heel overlay, or the continuous rear portion of a designed midsole sidewall. Reproject the same color, boundary, finish and mark onto the matching rear-facing surface of BOTH shoes, mirrored anatomically, and stop at the first seam before the medial quarter.
- If no approved master treatment reaches a matching physical heel-end surface, keep that surface original. Never create a new rear motif or alter heel tabs, collar-wrap panels or tread.
`;
  if (target === 'pair_top') return common + `
PAIR-TOP CONTRACT — FINAL AND LAST INSTRUCTION:
- Output the same overhead view of exactly TWO complete shoes. Keep both shoes' original rotations, spacing, toe directions, openings and lace paths.
- Never recolor the complete padded collar-wrap panel whose upper edge forms the opening. Transfer only the already approved treatment visible on physical lateral top portions below that protected panel, plus a verified toe-end or independent lower-heel wrap. Both medial middles remain exactly original. Never invent a top-view composition or spread side artwork across unrelated panels.
`;
  return common + `
LEFT-OUTER CONTRACT — FINAL AND LAST INSTRUCTION:
- Output exactly ONE physical LEFT shoe viewed from its OUTER/LATERAL side with the target canvas orientation. Transfer the approved master state only; do not redesign it or change the camera.
`;
}

export function targetViewContract(target: FinishedViewId, mode: ImageMode) {
  if (mode === 'view' || mode === 'modify' || mode === 'repair') return derivedViewContract(target, mode);
  const remainingMode = mode as ImageMode;
  const masterRule = remainingMode === 'redesign' || remainingMode === 'restore_protected' ? 'There is no separate DESIGN_MASTER input: CURRENT_TARGET is the existing generated image to revise.' : 'DESIGN_MASTER is only a design-state reference, NEVER the camera or canvas for a different angle.';
  const editIntensity = remainingMode === 'master'
    ? 'STRUCTURE-REGISTRATION LOCK: first map every visible outer surface as eligible primary, material-limited support or protected, then build one coherent composition footprint. Except for an explicitly assigned MINIMAL-PRECISION design, require one substantial dominant field or complete long path plus the related supporting surfaces needed by the intervention; never reduce an expressive method to a tiny accent or cautious color touch. Open mesh may carry only a local low-coverage continuation of an adjacent design, never a broad recolor or primary artwork. Eligible surfaces outside the composition may remain original. Preserve geometry and material texture while making the approved intervention unmistakably visible inside its full composition footprint.'
    : remainingMode === 'view'
      ? 'REGISTERED DERIVED-VIEW TRANSFER: preserve the target camera and shoe geometry exactly, while completing every approved appearance transfer that is physically visible in this angle. Registration controls shape and placement; it does not authorize an unchanged result, a near-original result or omission of visible master design.'
    : 'PIXEL-REGISTRATION LOCK: perform a minimal in-place edit, not a product re-render.';
  const angleIdentity = target === 'left_outer'
    ? 'ANGLE IDENTITY LOCK: output the exact uploaded single LEFT OUTER/LATERAL view with the same toe direction and horizontal orientation. Never mirror it, turn it into a left-inner view or show a right shoe.'
    : target === 'left_inner'
      ? 'ANGLE IDENTITY LOCK: output the exact uploaded single LEFT INNER/MEDIAL view with the same toe direction and horizontal orientation. Never mirror it, turn it into a left-outer view or show a right shoe.'
      : target === 'pair_heels'
        ? 'ANGLE IDENTITY LOCK: output the exact uploaded rear view of TWO heels. No overhead camera, no 45-degree camera, no side profile and no visible toe boxes.'
        : target === 'pair_45'
          ? 'ANGLE IDENTITY LOCK: output the exact uploaded oblique 45-degree camera view of the pair. It must remain an eye-level three-quarter view with visible side walls; never output an overhead/top view, flat lay, rear view or side-profile replacement.'
          : 'ANGLE IDENTITY LOCK: output the exact uploaded overhead/top view of the pair. Never output a 45-degree, rear or side camera.';
  const common = `FIRST INPUT IS THE EDIT CANVAS: ${remainingMode === 'modify' || remainingMode === 'repair' || remainingMode === 'redesign' || remainingMode === 'restore_protected' ? 'CURRENT_TARGET; retain its pose and edit in place' : 'the named TARGET ORIGINAL; preserve its exact layout'}. ${angleIdentity} ${masterRule} ${editIntensity} The output shoe outline must overlay the target original exactly. Freeze each shoe's four silhouette bounds and occupied-canvas ratio: never zoom, enlarge or shrink the product to make the design more visible. Do not move, rotate, widen, narrow, lengthen, shorten, reshape, crop, add or remove any shoe. Preserve every silhouette edge, sole contour, toe direction, heel width, opening, lace path, eyelet, original panel seam, logo identity/direction, spacing, overlap, shadow and visible occlusion. If the master conflicts with the target pose or hides a region, preserve the target and omit the hidden design instead of changing geometry. EDITABLE MIDSOLE-SIDEWALL RULE: the long broad vertical cupsole/midsole side band below the upper and above the ground-contact outsole, plus a non-metal embossed Logo on it, may carry the approved design only when it belongs to the approved master mask; otherwise copy it from the target original. HARD LOCK: copy the entire tongue including its label, trim and edges; the complete collar/foot-opening binding, piping and top rim nearest the lining; the complete padded leather or synthetic collar-wrap panel whose upper edge directly forms the opening, bounded by its forward and rear seams and including its wordmark/Logo; every heel pull tab, rear loop and extension above the collar line; interior/lining; bottom ground-contact outsole and tread; and medial main panels unchanged from this target original. The protected collar-wrap panel remains locked even when it occupies the rear quarter; only a separate exterior-heel surface below it may transfer an approved heel-end design. These locked areas are NOT design panels. The system checks gross silhouette registration after generation; fine boundaries still require human review. Use named image roles from the manifest, never infer a side from its list index. LEFT/RIGHT identify the wearer's physical shoes; OUTER/LATERAL is the little-toe side, INNER/MEDIAL the arch side. A view does not authorize new artwork. Only show the approved design on physically visible surfaces; occluded design stays occluded.\n`;
  const original = finishedViews.find(view => view.id === target)!.originalId!;
  const base = `TARGET ORIGINAL: ORIGINAL_${original.toUpperCase()}. Preserve this original's camera, crop, shoe count, exact pose, overlap, perspective, structure, seams, materials, lighting and white background. `;
  if (target === 'pair_45') return common + base + `Output exactly TWO shoes (one physical left shoe and one physical right shoe), never two left shoes, two right shoes or two pairs. Start from ORIGINAL_PAIR_45 and keep every shoe in its uploaded position; never substitute the master image or rearrange the pair to expose artwork. Before transferring anything, classify each visible shoe face once as LEFT OUTER/LATERAL, LEFT INNER/MEDIAL, RIGHT OUTER/LATERAL or RIGHT INNER/MEDIAL using toe direction, arch, little-toe side, overlap and original construction. Outer and inner masks must never overlap. Compare DESIGN_MASTER with ORIGINAL_LEFT_OUTER and derive three separate approved masks: OUTER/LATERAL design, TOE-END WRAP and HEEL-END WRAP. Apply this per-shoe map: (A) every visible OUTER/LATERAL face of either physical shoe must retain and fully transfer the approved left-outer master design, mirrored anatomically for the right shoe; never restore a visible outer face to ORIGINAL_PAIR_45 and never leave it unchanged from the original; (B) every visible INNER/MEDIAL face may receive only an actual toe-end wrap and actual heel-end wrap, each stopped at the first seam toward the medial midfoot; (C) every other pixel on an inner face remains ORIGINAL_PAIR_45, including medial middle, quarter, sidewall middle, arch-side Logo and carrier, eyestays, laces, tongue and collar. A changed outer panel adjacent to an end does not authorize a wrap: the master change must visibly reach that physical toe or heel end. Do not add or continue a strap on any inner face. Occlusion remains exactly as uploaded. Before returning, verify separately that each visible outer face still carries the master design and each visible inner face differs from the original only at approved toe and heel ends.`;
  if (target === 'pair_top') {
    const overheadCanvas = remainingMode === 'view'
      ? 'Use ORIGINAL_PAIR_TOP as the immutable overhead camera canvas.'
      : 'Use CURRENT_TARGET as the immutable overhead edit canvas; use ORIGINAL_PAIR_TOP only to verify its original geometry, structure and protected regions.';
    return common + base + `Output exactly TWO complete shoes in one finished overhead image: one physical left shoe and one physical right shoe. ${overheadCanvas} Retain the chosen edit canvas's exact shoe lengths, widths, toe directions, rotations, left/right spacing, crop, openings, lace geometry, overlap and asymmetry. DESIGN_MASTER is the mandatory appearance source. Compare DESIGN_MASTER with ORIGINAL_LEFT_OUTER and derive separate OUTER/LATERAL, TOE-UPPER WRAP and INDEPENDENT-LOWER-HEEL WRAP masks from actual visible changes, not from the style text. For EACH shoe, use its lace centerline and little-toe side to locate the lateral half, mirrored anatomically between left and right. Transfer the outer mask onto every visible continuation of the same physical lateral panel below the protected collar-wrap panel: outer eyestay, outer vamp/quarter edge, outer-upper patch and visible midsole-sidewall edge. This lateral transfer is mandatory even when the detailed side-facing motif itself is occluded; in that case carry the approved color field, finish and boundary continuation of the same panel without inventing a new motif. Never recolor the complete padded collar-wrap panel whose upper edge forms the opening. Transfer the toe or independent lower heel mask only when DESIGN_MASTER visibly changed that exact region, and wrap it around the physical end only until the original seam or transition before either medial midfoot. Transfer complete laces only when the master actually changed ordinary removable laces; quick-lace systems remain original. The result MUST show clear master-derived design evidence on BOTH shoes and MUST NOT return the untouched or near-untouched ORIGINAL_PAIR_TOP. At the same time, the center medial midfoot, arch-side panels, medial Logos and their carrier panels on both shoes remain pixel-faithful to ORIGINAL_PAIR_TOP. Keep tongues, lining, complete collar-wrap panels, bottom ground-contact outsoles and tread unchanged. Never flatten or stretch artwork across unrelated surfaces. Before returning, compare each shoe with ORIGINAL_PAIR_TOP: confirm at least one physically visible lateral continuation carries the master on each shoe, confirm toe/independent-heel continuity when present, and confirm both medial-middle zones remain original.`;
  }
  if (target === 'pair_heels') return common + base + `Output exactly TWO shoes in the original rear arrangement: one physical left shoe and one physical right shoe. Preserve ORIGINAL_PAIR_HEELS as the immutable rear camera canvas. Compare DESIGN_MASTER with ORIGINAL_LEFT_OUTER before editing. First copy each complete padded collar-wrap panel whose upper edge forms the opening from ORIGINAL_PAIR_HEELS, including its original color, grain, stitching, wordmark and Logo. Derive an INDEPENDENT-LOWER-HEEL WRAP mask only from visible master changes on a separate exterior-heel panel below the protected collar wrap and divided from it by a clear seam, plus a separate MIDSOLE-SIDEWALL mask from any changed outer side band and its non-metal embossed Logo. If INDEPENDENT-LOWER-HEEL WRAP exists, transfer its exact approved color, finish, boundary and marks across the matching lower rear-facing panel of BOTH shoes, mirrored anatomically; continue only around the small inner heel edge that is the same physical panel, then stop at the first original seam before the medial quarter. If the master did not change that separate lower heel panel, keep the complete heel upper original. Transfer the sidewall mask only onto the physically continuous rear side-band portion, never onto the ground-contact outsole. Do not invent a new rear motif, do not copy side-only artwork onto unrelated back panels, and do not leave an actually designed independent lower heel unchanged. Preserve heel shape, heel tabs, seams, shoe count, spacing, complete collar wraps/lining, medial quarter, bottom outsole and tread. Before returning, verify the two rear heels match one approved design state and any inner-edge continuation stops before the medial middle.`;
  if (target === 'left_inner') return common + base + `Output exactly ONE physical LEFT shoe INNER/MEDIAL view. Preserve ORIGINAL_LEFT_INNER pixel-faithfully as the authoritative canvas. The complete permitted edit area is the union of only two optional end masks: TOE-END WRAP and HEEL-END WRAP. Compare DESIGN_MASTER with ORIGINAL_LEFT_OUTER. Create TOE-END WRAP only when the master visibly changed the physical toe and that change reaches the toe end; create HEEL-END WRAP only when the master visibly changed the physical exterior heel and that change reaches the heel end. Carry the same approved palette, boundary, finish and mark onto only the corresponding end portion visible here, then stop at the first original seam or transition toward the medial midfoot. An adjacent changed outer panel does not authorize a wrap. If an end was not visibly designed, that entire end stays original. Outside those two end masks, copy ORIGINAL_LEFT_INNER exactly with zero changes. This includes the complete medial middle and quarter, arch-side panels, medial Logo and carrier panel, all eyestays, all laces and lace hardware, tongue, collar, lining, inner-side midsole/cupsole sidewall middle, outsole, and every other inner-side surface. Do not add or continue a strap, outer-side artwork, palette, gradient, spray, symbol, Logo treatment, panel recoloring or new design anywhere outside the two end masks. When neither end mask exists, return the uploaded ORIGINAL_LEFT_INNER unchanged. This is continuity across the physical toe and heel ends only, never an independent inner-side design.`;
  return common + base + `Output exactly ONE physical LEFT shoe OUTER/LATERAL view. This is the only master design surface and the generated draft must remain this exact left-outer view. Use the full coherent composition footprint assigned by the design brief. Except for MINIMAL-PRECISION, include a substantial dominant field or complete long path and enough related supporting surfaces for an unmistakable overall design; do not return a nearly original shoe with only small cautious additions. A broad or thin midsole/cupsole side band called 鞋帮, original brand stripes, non-metal structural overlays, original model wordmarks and outer Logos are optional eligible surfaces; they participate when the composition uses them. Preserve leather grain, surface texture, stitch rows, edges, overlaps and exact stripe or lettering geometry. Preserve the bottom ground-contact outsole and tread. Never design medial-side main panels, tongue, the complete padded collar-wrap panel, collar-top or heel pull structures.`;
}
