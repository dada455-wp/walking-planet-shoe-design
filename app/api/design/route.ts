import { requireInternalUser } from '@/lib/internal-auth';
import { targetViewContract, validateViewRequest, type FinishedViewId, type ImageMode } from '@/lib/design-views';

const DEFAULT_MODEL = 'gpt-image-2';
const RELAY_TIMEOUT_MS = 15 * 60 * 1000;
const STREAM_HEARTBEAT_MS = 15 * 1000;

function getCompatibleConfig(overrides?: {
  baseUrl?: string;
  apiKey?: string;
  model?: string;
}) {
  const baseUrl = (overrides?.baseUrl || process.env.OPENAI_BASE_URL || '')
    .trim()
    .replace(/\/+$/, '');
  const apiKey = (overrides?.apiKey || process.env.OPENAI_API_KEY || '').trim();
  const model = (
    overrides?.model ||
    process.env.OPENAI_IMAGE_MODEL ||
    DEFAULT_MODEL
  ).trim();
  const endpoint = /\/images\/edits$/i.test(baseUrl)
    ? baseUrl
    : /\/v1$/i.test(baseUrl)
      ? `${baseUrl}/images/edits`
      : `${baseUrl}/v1/images/edits`;
  return { baseUrl, apiKey, model, endpoint };
}

const hardRules = `
CORE IMAGE BOUNDARIES — concise and mandatory:
- Preserve the uploaded shoe's exact physical structure: silhouette, last, proportions, panel shapes, seams, perforations, openings, lace route, sole, camera, crop, pose, light and shadow. Do not add, remove, reshape or replace any shoe component.
- ORIGINAL_LEFT_OUTER is the only master input and the only master canvas. Preserve its exact toe direction, heel direction, Logo reading direction and visible little-toe/lateral construction. Never mirror it, reinterpret it as a right shoe, or select another view. Apply the design to editable OUTER side surfaces. The toe upper and exterior heel may also participate in the same composition. Medial main panels remain original.
- In paired views, transfer the approved design anatomically and symmetrically to visible left and right OUTER surfaces while preserving handedness and Logo reading direction. Never invent a separate right-side design.
- Keep the entire tongue and tongue label, collar/foot-opening edge, lining/interior and medial main panels exactly as uploaded. The toe upper may be recolored. The midsole sidewall / cupsole side band below the upper and above the bottom outsole remains editable at any visible height or thickness, including its non-metal embossed Logo; size changes emphasis only. Preserve only the bottom ground-contact outsole and tread from recoloring.
- Trust the designer's manual material selection. Material only defines editable surface boundaries and protected surfaces; it never selects style, palette, composition or expression. Preserve the visible texture, grain, pores, fibers, reflectance, openings, stitching and seams of every original material.
- A perforated closed leather, synthetic leather or textile midfoot backing is an editable design surface; visible holes do not make it protected open mesh. True open mesh, engineered mesh, Flyknit and open knit are MATERIAL-LIMITED surfaces whose uploaded base hue, lightness, saturation and overall color distribution must remain original. Never apply a whole-zone tint, replacement base color, global color grading, darkening, lightening, desaturation, gradient or palette harmonization to open mesh. A small isolated low-coverage translucent spray or sparse hand-painted accent is allowed only when the design brief explicitly assigns that exact local mark to mesh; otherwise copy the mesh appearance from the target original. Place any permitted pigment only on real fibers or solid backing, keep every hole and physical gap open, and split a crossing mark at material gaps instead of painting a floating bridge across them. Leather, suede, closed textile, TPU/plastic and non-ground-contact rubber surfaces may carry broad design fields while preserving their material character.
- When a shoe has a visible non-metal rubber, silicone, TPU, plastic, leather or synthetic structural cage, exoskeleton, support strip or overlay laid over mesh, treat all connected strips as ONE editable surface family. This whole cage family must visibly join the holistic design; it may never be classified as protected, omitted, or left as an untouched neutral/negative-space island while the mesh, lower side band or adjacent panels change. The assigned composition's one-or-two-surface limit counts the complete cage family as one surface, so it does not excuse skipping individual strips. Carry a coherent visible treatment across every major strip through coordinated recolor, gradient, alternating palette roles, edge treatment, finish contrast or a gap-aware continuation of the adjacent design. Preserve every strip, opening, stitch, edge, thickness, overlap and gap; never paint the mesh void as if it were part of the cage.
- Keep every original Logo and brand construction recognizable: preserve its exact mark or letters, spelling, order, spacing, direction, proportions, count, arrangement, perforations, relief, stitching, overlaps and identity. Treat sewn, raised, embossed, debossed, embroidered, printed or overlay upper-side Logos/wordmarks, original three-stripe or similar brand elements, the complete central midfoot backing visible between and behind those stripes, the central Logo carrier panel, surrounding leather overlays, and midsole-sidewall embossed/debossed Logos as separate editable surfaces when non-metal. A prominent non-metal Logo must visibly participate through complete recolor, per-stripe or per-letter color, controlled gradient, finish contrast or a complete contrast outline; it is never a protected blank or untouched original-color island after the surrounding upper is broadly recolored. Metal Logo hardware is the only Logo recolor exception.
- Keep every quick-lace, cord lock, elastic speed-lace and dial-cable system exactly as uploaded. A standard removable textile lace may change only as one complete lace color.
- Use cultural meaning through the composition itself. Add a graphic or symbol only when the main style and meaning call for it. Never add filler decoration, arbitrary text, copied branded artwork, protected characters or explanatory labels.
- Treat every style name as a color-system and mood direction first, never as an instruction to draw the noun literally. Mountain/outdoor styles do not mean mountains, contour maps or terrain; forest styles do not mean leaves or trees; Chinese styles do not mean landscape or calligraphy; romantic/floral styles do not automatically mean flowers or hearts. Establish the core color family and coordinated supporting colors before composition. Symbols are optional and, when explicitly enabled, limited to one simple abstract detail family.
- Spray, painting, hand drawing, distressing, ink, gradient and finish are expression methods chosen after the style, color and composition are established. They must never override those decisions or create a second design.
- Gold, silver, pearlescent, plated-looking, gradient, distressed and ink appearances are surface finishes, never material substitutions. EVA or PU midsole foam may be designed only on the non-ground-contact sidewall with a flexible-coating appearance while preserving pores, relief, flex grooves and cushioning geometry; never coat the bottom contact outsole, tread or high-wear flex edge.
- Keep a clean pure white (#FFFFFF) background. Return the generated image even when it needs human review; do not hide or reject a successfully returned image through automatic aesthetic or geometry scoring.
`;

const masterHardRules = `
MASTER PRODUCTION BOUNDARY — this block controls physical truth only and must not choose the design:
- ORIGINAL_LEFT_OUTER is the exact canvas. Return the same left outer/lateral view with its silhouette, proportions, panels, seams, perforations, lace route, camera, crop, pose, lighting and shadow unchanged. Never mirror it or substitute a right-side view.
- Protect the tongue and tongue label, collar/foot-opening edge, lining/interior, medial main panels, metal Logo hardware, bottom ground-contact outsole and tread. Standard removable textile laces may change only as one complete lace color; quick-lace systems remain original.
- Before composing, classify every visible surface once as editable solid, material-limited or protected. Editable surfaces include suitable leather, suede, textile and synthetic panels; non-ground-contact rubber; the midsole/cupsole side band called “鞋帮”; its non-metal embossed Logo; upper-side non-metal Logos; original brand stripes and their central/surrounding carrier panels; and complete non-metal rubber, silicone, TPU or plastic cages and overlays. Shoe height and side-band thickness change emphasis only, never editable eligibility.
- A broad/tall side band must visibly participate; a thin/shallow band may act only as a connection while emphasis moves upward. A non-metal cage, exoskeleton or connected support-overlay system over mesh counts as one complete editable surface family. Every major strip must receive a coherent visible design role and connect with an adjacent editable solid surface. The cage family is never eligible for the intentionally-integrated-neutral exception and cannot be left in its original color merely to create negative space. Preserve every Logo's identity, spelling, proportions, direction and relief.
- Material controls rendering only. Preserve grain, fibers, reflectance, stitching, edges, overlaps, holes and physical gaps. Closed perforated backing remains editable. True open mesh and open knit keep the uploaded base hue, lightness, saturation and overall color distribution across every continuous mesh zone; they can never receive a broad color field, gradient, overall tint or palette-wide color shift. Only an explicitly assigned small local low-coverage translucent accent may touch real fibers; without that explicit local assignment, copy the open-mesh appearance from ORIGINAL_LEFT_OUTER. Split any permitted mark at gaps without filling or bridging voids.
- Resolve every significant editable solid as primary, secondary, connected continuation or intentionally integrated neutral. “Intentionally integrated neutral” cannot be used for a prominent non-metal Logo or for a connected structural cage/exoskeleton family; both must receive a visible treatment while preserving their exact construction. Recolor only the one or two surface families named by the assigned composition and their necessary response; a connected cage with many strips counts as one family, never many unrelated surfaces. Never wash the entire upper or every leather panel into one replacement base color. Finish with one toe-to-heel and upper-to-sidewall check so no editable island is missed and the result does not read as half-finished.
- Return the image only on pure white, with no caption, labels, process notes or watermark.
`;

const finalProtectedAreaLock = `
FINAL NEGATIVE MASK — ZERO DESIGN IS ALLOWED HERE:
- Copy the entire tongue, tongue label, tongue trim and tongue stitching exactly from ORIGINAL_LEFT_OUTER.
- Copy the complete collar / foot-opening binding, piping, top rim nearest the lining and visible interior exactly from ORIGINAL_LEFT_OUTER.
- These pixels may not inherit the palette, gradient, artwork, surface effect or accent color from any neighboring editable panel. Keep their original colors even when the design crosses nearby.
- This negative mask outranks the palette, style, theme, composition and surface-completion instructions.
`;

const finalOpenMeshLock = `
OPEN-MESH BASE-COLOR LOCK — FINAL MATERIAL PRIORITY:
- First distinguish true open mesh / engineered mesh / Flyknit / open knit from every solid cage, overlay, closed perforated panel and backing. Never merge those masks.
- Across every continuous true-open-mesh zone, preserve the target original's base hue, lightness, saturation, tonal variation, visible fibers and overall color distribution. Do not recolor, color-grade, harmonize, darken, lighten, desaturate or place a broad gradient over that zone merely to match the palette or an adjacent cage.
- A local mesh mark is allowed only when the current approved master or explicit designer instruction already assigns a small isolated low-coverage translucent spray or sparse hand-painted accent to that exact physical mesh area. Otherwise copy the mesh appearance from the matching original. Even when a local mark is allowed, the original mesh color remains visibly dominant across each large mesh zone.
- The solid cage/exoskeleton above mesh remains a separate editable family and must still receive its required design treatment. This lock protects only the mesh fibers and holes beneath/between it; it never restores or erases the designed cage.
`;

const derivedViewProductionBoundary = `
DERIVED-VIEW PRODUCTION BOUNDARY — TRANSFER ONLY:
- The first input named by the manifest is the sole output canvas. For a new derived view it is the matching TARGET ORIGINAL; for an in-place revision it is CURRENT_TARGET. ORIGINAL_LEFT_OUTER and DESIGN_MASTER are evidence only and can never become the output canvas.
- Preserve the target canvas's exact camera, crop, shoe count, physical left/right shoes, toe and heel positions, handed construction, Logo reading direction, silhouette, panels, seams, lace path, spacing, overlap, lighting and shadow. Never mirror, rotate, swap, reconstruct or substitute a shoe.
- Compare DESIGN_MASTER against ORIGINAL_LEFT_OUTER only to identify actual approved appearance changes. Reproject those changes onto the same physical surfaces visible in the target angle. Do not execute the style brief again, invent a new motif or return a different camera merely to expose more design.
- Preserve tongue, tongue label, collar edge, lining, quick-lace systems, bottom ground-contact outsole and tread. Medial middle surfaces stay target-original; only an actual master-designed toe end or heel end may wrap into an inner view and must stop at the first seam toward the medial midfoot.
- Keep open mesh base color locked to the matching target original. Transfer cage, solid-overlay, non-metal Logo and eligible sidewall treatment only where the same physical designed surface is visible in the target angle.
`;

function buildPrompt(
  mode: ImageMode,
  theme: string,
  styleDirective: string,
  dna: string,
  angle: string,
  instruction: string,
  nonce: string,
  avoid: string,
  target: FinishedViewId,
  manifest: string,
  geometryCorrection: string,
) {
  const revisionScopeGuard = mode === 'modify'
    ? /(?:logo|标志|商标|品牌标识)/i.test(instruction) && /(?:还原|恢复|改回|原鞋|原样|原色)/i.test(instruction)
      ? `\nLOGO-ONLY ORIGINAL RESTORE — FINAL EDIT MASK: The designer asked to restore only the Logo. CURRENT_TARGET remains the authoritative image for the entire shoe. Use the matching TARGET ORIGINAL only as a donor reference for the original Logo's exact shape, proportions, direction, lettering, color and edge detail. Transfer only that Logo appearance into a tight mask around the existing Logo location on CURRENT_TARGET. Outside this tight Logo mask, the output must match CURRENT_TARGET nearly pixel-for-pixel. Do not replace the surrounding panel with the original panel. Do not restore the whole shoe or remove, weaken, recolor or reinterpret any current spray, gradient, pattern, panel treatment, laces, toe treatment, heel treatment or other design. Words such as “还原”, “恢复” and “原鞋” apply only to the named Logo region.`
      : `\nLOCAL REVISION — FINAL EDIT MASK: Treat every named part in the designer instruction as the complete edit mask. Any word meaning restore or original applies only to those named parts. Outside those named parts, CURRENT_TARGET is authoritative and must remain nearly pixel-for-pixel unchanged. Never use an original reference as a replacement for the whole shoe.`
    : '';
  const identity = `LIBRARY-GROUNDED DESIGN BRIEF — use the supplied approved palette, style, theme and reference evidence as independent creative seeds: ${styleDirective || `认证设计主题：${theme}`}\nFollow the declared creation mode and the single generation flow exactly once. LIBRARY-RECOMBINATION means anchor the palette in the original shoe's dominant color first, then recombine the approved palette, style, theme and reference evidence for this shoe without treating them as one fixed template. GRADUAL-LIBRARY-EXTENSION means keep that library lineage and change only the one named axis. A draft uses three to four compatible styles, but it always has exactly one primary style and one composition. Supporting styles may contribute only their assigned secondary role; they never receive equal visual weight, separate compositions or separate palettes. If an assigned supporting clue conflicts with the whole design or a production boundary, omit that clue rather than stacking it. Do not combine several unrelated styles. Interpret the primary style first as a core color family, color weight, saturation, contrast and mood. Build one coordinated palette by anchoring that color system in the original shoe color and then adding approved supporting, accent or buffer colors. Style names never authorize literal illustrations. All active styles share this one palette system; the number of styles does not determine the number of colors. A complete design may be resolved through color-area proportion, exact boundaries, negative space, finish and Logo relationship without any symbol. Add a symbol only when the brief explicitly enables it, use at most one simple abstract family. Do not add unrelated filler merely to look complex. The result still needs a clear primary field, a secondary response, an integrated Logo or sidewall relationship and close-view hierarchy. Keep the batch distinct in palette source, number of active colors, color relationship, composition family and surface distribution. Expression methods are selected only after the design exists. Every visible design effect must be executable with paint through spray, hand drawing, coating/block painting or controlled sprinkling. Use exactly one primary paint method and at most one different supporting paint method; both execute the same approved composition and palette, preserve the original material, and never create a second design. Independent design name: "${theme}". Structural evidence and process record: ${dna}. Live rules may supplement physical production boundaries only. Creative randomness token: ${nonce || 'fresh-request'}; never render this token as text.\nIMAGE ROLE MANIFEST (exact attachment order):\n${manifest}`;
  const continuity = `DERIVED VIEW TRANSFER — HIGHEST PRIORITY: this request does not create a new design or reinterpret a style. DESIGN_MASTER is the single approved LEFT OUTER design state. Compare it with ORIGINAL_LEFT_OUTER and derive the approved change masks from actual visible differences. Keep OUTER/LATERAL, TOE-UPPER WRAP and EXTERIOR-HEEL WRAP as separate physical masks. Copy only the master-visible palette, exact region boundaries, marks, Logo treatment, eligible complete-lace treatment and qualified strap onto the same physical regions visible in the named target original. A toe or heel treatment may wrap around the shared physical end of the shoe, but it must stop at the original seam or transition before the medial midfoot. The medial middle, arch-side panels, medial Logo and carrier panel always remain the target original. Use the Design DNA only as a region checklist and constraint record; its style, palette and composition language does not authorize fresh artwork in this derived view. When the DNA and visible master differ, the visible master decides what was actually approved. Never invent a missing motif, recolor a protected or medial-middle panel, expand a wrap beyond its master-visible boundary, or move a shoe to show more design. Design name: "${theme}". Creative token: ${nonce || 'derived-view'}; never render this token or any instructions as image text.\nIMAGE ROLE MANIFEST (exact attachment order):\n${manifest}`;
  const inPlaceRevision = `IN-PLACE SELECTED-IMAGE REVISION — HIGHEST PRIORITY: update CURRENT_TARGET itself and return exactly one replacement image for that same selected slot. This operation must not create a new design identity, alternative draft, additional view or new composition. Apply only the designer's explicit instruction. Every unmentioned color, mark, logo treatment, panel boundary, protected region, shoe, camera property and successful design detail remains exactly as CURRENT_TARGET. DESIGN_MASTER and the Design DNA are consistency evidence only; they do not authorize reapplying the style or redesigning the selected image. The production rules below constrain how the requested edit is executed but never expand its scope. Design name: "${theme}".\nIMAGE ROLE MANIFEST (exact attachment order):\n${manifest}`;
  const geometryRetry = geometryCorrection
    ? `\nGEOMETRY OR DESIGN-TRANSFER CORRECTION AFTER A REJECTED ATTEMPT: ${geometryCorrection} Discard the rejected result and restart from the FIRST INPUT target original. Treat that image as an immutable registered camera canvas; change surface appearance only inside authorized regions while completing every mandatory visible transfer.`
    : '';
  const exclusions = avoid
    ? `\nOTHER DESIGNS AND RESERVED BATCH IDENTITIES TO KEEP DISTINCT FROM: ${avoid}. Do not reuse their dominant composition family, changed-region layout, coverage pattern, edge language, craft rhythm, marks or overall visual solution. Changing only the colors is a failed distinction.`
    : '';
  const noGraphicPriority = mode === 'master' && /图形数量=0/.test(`${styleDirective}\n${dna}`)
    ? `\nZERO-GRAPHIC LOCK — FINAL CREATIVE PRIORITY: use no flowers, text, letters, numbers, symbols, stickers, speckles, splashes, graffiti, illustration or hand-drawn motifs. Complete the design only through the assigned color fields, exact panel boundaries, negative space, material finish, one structural path or one gradient flow. Do not add decorative marks to make the result look more designed.`
    : '';
  const topViewTransferPriority = mode === 'view' && target === 'pair_top'
    ? `\nTOP-VIEW DESIGN TRANSFER — NON-EMPTY RESULT REQUIRED: registration applies to geometry and protected regions only; it does NOT permit leaving every editable top-visible outer surface unchanged. ORIGINAL_PAIR_TOP supplies the exact camera, pose and shoe structure. DESIGN_MASTER supplies the mandatory approved appearance. On each physical shoe, identify and edit every visible continuation of the approved outer-upper design, including the lateral top rim, lateral vamp/quarter edge, outer eyestay, approved toe upper, approved exterior heel and visible midsole-sidewall edge. Transfer ordinary removable laces only when DESIGN_MASTER actually changed them; every quick-lace system remains original. Reproject the same physical design state under the overhead perspective and mirror it anatomically onto the right shoe. If a detailed side motif is fully occluded, keep that motif hidden but transfer its approved color field, finish or boundary continuation onto the visible portion of the same physical panel. The output must contain clear, visible design evidence on BOTH shoes and must not look like the untouched overhead original. Keep medial main panels, tongues, collar edges, lining, bottom ground-contact outsoles and tread unchanged.`
    : '';
  const pairAngleTransferPriority = mode === 'view' && target === 'pair_45'
    ? `\n45-DEGREE PER-SHOE SIDE MAP: inspect the two physical shoes separately. Every visible left or right outer face must carry the approved left-outer master design. Every visible left or right inner face follows the LEFT INNER two-end rule: only a real master-designed toe end or heel end may continue, while the complete inner middle stays original. Never erase an outer design while protecting an inner face, and never copy the outer palette across an inner midfoot.`
    : mode === 'view' && target === 'pair_heels'
      ? `\nREAR-HEEL CONTINUITY — NON-EMPTY WHEN THE MASTER HEEL CHANGED: compare DESIGN_MASTER with ORIGINAL_LEFT_OUTER. When the exterior heel/rear-quarter changed, BOTH rear heels must visibly carry that same approved treatment across the matching rear panel and small physical inner-edge wrap, mirrored left/right and stopped before the medial quarter. When it did not change, preserve the heel upper. Rear sidewall continuation follows only an actually changed master sidewall.`
      : '';
  const medialFinalLock = target === 'pair_45'
    ? `\nPAIR OUTER/INNER FACE MAP — HIGHEST AND FINAL PRIORITY: On the immutable ORIGINAL_PAIR_45 camera canvas, classify every visible shoe face exactly once as LEFT OUTER/LATERAL, LEFT INNER/MEDIAL, RIGHT OUTER/LATERAL or RIGHT INNER/MEDIAL using toe direction, arch, little-toe side, overlap and construction. The outer and inner masks are mutually exclusive and may never overlap. OUTER OBLIGATION: every visible OUTER/LATERAL face must retain and visibly carry the approved DESIGN_MASTER-versus-ORIGINAL_LEFT_OUTER outer design; mirror it anatomically onto the physical right shoe. Never copy ORIGINAL_PAIR_45 appearance back over a visible outer face, never erase the left-outer design and never return an outer face unchanged from the original. INNER LIMIT: every visible INNER/MEDIAL face may change only inside two optional masks, TOE-END WRAP and HEEL-END WRAP, and only when the actual master difference visibly reaches that physical end. Stop each end mask at the first original seam toward the medial midfoot. Outside those two end masks, copy ORIGINAL_PAIR_45 exactly across the whole inner face, including the medial middle and quarter, sidewall middle and Logo, arch panels, medial Logo and carrier, eyestays, laces, tongue and collar. Do not add or continue a strap on an inner face. A nearby outer change does not authorize an inner wrap. This final face map overrides every earlier instruction about visible surfaces, sidewalls, holistic continuity, straps, design transfer and editable Logos. Keep the camera, shoe positions and occlusion unchanged.`
    : target === 'left_inner'
      ? `\nLEFT-INNER TWO-END EDIT MASK — HIGHEST AND FINAL PRIORITY: ORIGINAL_LEFT_INNER is the immutable output canvas. The only pixels that may change are inside two independently verified optional masks: (1) TOE-END WRAP, only when the actual DESIGN_MASTER-versus-ORIGINAL_LEFT_OUTER difference visibly reaches the physical toe end; and (2) HEEL-END WRAP, only when that difference visibly reaches the physical exterior heel end. Each permitted mask stops at the first original seam or transition toward the medial midfoot. Outside the union of those two masks, copy ORIGINAL_LEFT_INNER exactly and make zero changes. The protected area includes the entire medial middle and quarter, arch panels, medial Logo and carrier, every eyestay, every lace and lace component, tongue, collar, lining, all center inner-side midsole/cupsole sidewall surfaces and Logos, outsole, and every other inner-side surface. Do not continue or add any strap on this view. An adjacent outer-side change does not authorize a wrap. If neither end mask exists, return ORIGINAL_LEFT_INNER unchanged. This two-end edit mask overrides every earlier instruction about visible surfaces, sidewalls, holistic continuity, straps, design transfer and editable Logos.`
      : '';
  const finalDerivedViewAudit = target === 'left_inner'
    ? `\nFINAL LEFT-INNER OUTPUT AUDIT — LAST INSTRUCTION WINS: Use the first input's exact pixel-coordinate orientation. The toe must remain on the same side of the frame as ORIGINAL_LEFT_INNER and the heel on its original opposite side; never horizontally flip, mirror, rotate, or substitute DESIGN_MASTER. The output must still be one physical LEFT shoe viewed from its INNER/MEDIAL side. Compare the result against ORIGINAL_LEFT_INNER: only verified toe-end and heel-end wrap masks may differ; the entire medial middle must remain original.`
    : target === 'pair_heels'
      ? `\nFINAL REAR-HEEL OUTPUT AUDIT — LAST INSTRUCTION WINS: The output remains the first input's exact straight rear view of the same TWO heels, with the same left/right positions, spacing, crop, heel tabs and outsole geometry. If DESIGN_MASTER differs from ORIGINAL_LEFT_OUTER on the exterior heel or rear-quarter, BOTH rear-facing heel panels must visibly carry that approved color, finish, boundary and mark, mirrored anatomically; returning either affected heel unchanged from ORIGINAL_PAIR_HEELS is an incomplete transfer. If the master heel is unchanged, keep both heel uppers original. Never output a side, 45-degree or overhead camera.`
      : target === 'pair_top'
        ? `\nFINAL OVERHEAD OUTPUT AUDIT — LAST INSTRUCTION WINS: The output remains the first input's exact overhead image of the same TWO physical shoes. Keep their original toe directions, rotations, lengths, widths, spacing, openings, lace paths and asymmetry. For each shoe separately, locate the little-toe/lateral half relative to its own lace centerline and transfer every visible continuation of the approved outer design; mirror the surface mapping anatomically between left and right shoes without mirroring the canvas or Logos. When the master contains a top-visible outer, toe or heel change, BOTH shoes must show clear corresponding design evidence; returning ORIGINAL_PAIR_TOP or a near-unchanged copy is an incomplete transfer. Keep both medial middles original.`
        : target === 'pair_45'
          ? `\nFINAL 45-DEGREE OUTPUT AUDIT — LAST INSTRUCTION WINS: Keep the first input's exact two-shoe 45-degree camera and arrangement. Classify each visible face from its own physical construction. Every visible OUTER face must carry the approved master design; every visible INNER face may differ only at a verified toe-end or heel-end wrap and otherwise remains original. Never erase an outer design to protect an inner surface, never copy an outer design across an inner middle, and never turn this view into an overhead image.`
          : '';
  if (mode === 'restore_protected')
    return `PROTECTED-AREA DONOR RESTORE — HIGHEST AND FINAL PRIORITY:
INPUT 1 CURRENT_TARGET is the only output canvas and the authoritative source for the entire existing design.
INPUT 2 ORIGINAL_LEFT_OUTER is a donor for ONLY these tightly bounded regions: the complete tongue, tongue label, tongue trim and stitching; the complete collar / foot-opening binding, piping and top rim nearest the lining; and visible interior / lining.
Replace pixels only inside those named regions with the matching original appearance from INPUT 2. Outside that composite mask, preserve INPUT 1 nearly pixel-for-pixel, including every designed upper panel, midsole sidewall / 鞋帮, non-metal Logo treatment, color, gradient, artwork, texture, lace treatment, toe, heel, shadow, crop and background.
Do not use INPUT 2 as a whole-shoe replacement. Do not restore any surrounding eyestay, quarter, vamp, heel panel, sidewall or outsole region. Do not redesign, simplify, recolor or regenerate the shoe. Return exactly one image in the exact pose and dimensions of INPUT 1.
IMAGE ROLE MANIFEST:
${manifest}`;
  if (mode === 'master')
    return `${identity}${exclusions}\nCreate exactly one resolved LEFT OUTER master image on the supplied ORIGINAL_LEFT_OUTER canvas. The result must visibly express the assigned approved design identity through composition, form, rhythm, color relationship and detail, while the production boundary below controls only structure, editable surfaces and protected regions.\n${targetViewContract(target, mode)}\n${masterHardRules}${noGraphicPriority}${finalOpenMeshLock}${finalProtectedAreaLock}`;
  if (mode === 'view')
    return `${continuity}${topViewTransferPriority}${pairAngleTransferPriority}${geometryRetry}\nREFERENCE ISOLATION — FINAL CAMERA PRIORITY: only the matching TARGET ORIGINAL is supplied as the camera canvas. ORIGINAL_LEFT_OUTER, when separately supplied, is comparison evidence for detecting master changes and must never become the output angle. DESIGN_MASTER is appearance evidence only and can never replace the target camera canvas. A missing angle is intentionally absent and must never be inferred, recreated or returned. Complete a silent region-by-region transfer check before returning the image; never independently redesign, wrap artwork onto inner-middle panels or change the original pose to expose artwork.\n${targetViewContract(target, mode)}\n${derivedViewProductionBoundary}${finalOpenMeshLock}${medialFinalLock}${finalDerivedViewAudit}`;
  if (mode === 'redesign')
    return `${identity}\nCREATE A NEW MASTER DRAFT FROM CURRENT_TARGET according to this designer feedback: ${instruction}. CURRENT_TARGET is the generated LEFT OUTER draft to revise; ORIGINAL_LEFT_OUTER provides authoritative construction, material and protected-area evidence. Keep the exact current photo pose, shoe silhouette, pure white background and every unmentioned successful design feature. Change only what the feedback requests. This result is a separate new draft, not an overwrite of the old draft.\n${targetViewContract(target, mode)}\n${hardRules}${finalOpenMeshLock}`;
  const repairLead =
    mode === 'repair'
      ? 'This is a requested boundary correction. Correct the listed defects; no automatic visual review is implied.'
      : 'This is an in-place designer revision.';
  return `${inPlaceRevision}${geometryRetry}\n${repairLead} CURRENT_TARGET is the one selected ${angle} image to revise and replace in its existing position. The matching TARGET ORIGINAL fixes this angle's camera and construction. DESIGN_MASTER fixes unchanged design features. ORIGINAL_LEFT_OUTER, when separately supplied, is comparison evidence only and must never replace CURRENT_TARGET. A missing angle is intentionally absent and must never be inferred, recreated or returned. Modify ONLY CURRENT_TARGET according to: ${instruction}. Keep unrequested elements unchanged; do not redesign or output any other angle. Correct side assignment from the matching target original. Never replace the target layout with another original or the design master.\n${targetViewContract(target, mode)}\n${derivedViewProductionBoundary}${revisionScopeGuard}${finalOpenMeshLock}${medialFinalLock}${finalDerivedViewAudit}`;
}

export async function GET(request: Request) {
  const auth = await requireInternalUser(request);
  if (auth.response) return auth.response;
  const config = getCompatibleConfig();
  return Response.json({
    configured: Boolean(config.baseUrl && config.apiKey),
    mode: 'openai-compatible',
    model: config.model,
  });
}

export async function POST(request: Request) {
  const auth = await requireInternalUser(request);
  if (auth.response) return auth.response;
  let requestTag = 'unknown';
  const startedAt = Date.now();
  try {
    const incoming = await request.formData();
    const config = getCompatibleConfig({
      baseUrl: String(incoming.get('relayBaseUrl') || ''),
      apiKey: String(incoming.get('relayApiKey') || ''),
      model: String(incoming.get('relayModel') || ''),
    });
    if (!config.baseUrl || !config.apiKey)
      return Response.json(
        { error: '请先打开网站顶部的“中转站设置”。' },
        { status: 503 },
      );
    if (!/^https:\/\//i.test(config.baseUrl))
      return Response.json(
        { error: '线上中转站必须使用完整的 https 地址。' },
        { status: 400 },
      );
    const relayUrl = new URL(config.endpoint);
    if (
      relayUrl.username ||
      relayUrl.password ||
      /^(localhost|127\.|0\.|10\.|192\.168\.|169\.254\.|\[?::1\]?)/i.test(
        relayUrl.hostname,
      )
    )
      return Response.json(
        { error: '该中转站地址不能从线上网站访问。' },
        { status: 400 },
      );
    const transport = String(incoming.get('transport') || 'relay');
    const images = incoming
      .getAll('images')
      .filter((value): value is File => value instanceof File);
    const imageCount = transport === 'prepare-direct'
      ? Number(incoming.get('imageCount') || 0)
      : images.length;
    if (!Number.isInteger(imageCount) || imageCount < 1)
      return Response.json({ error: '没有收到参考图片。' }, { status: 400 });

    const mode = String(incoming.get('mode') || 'master');
    requestTag = String(incoming.get('requestTag') || crypto.randomUUID())
      .replace(/[^a-zA-Z0-9_-]/g, '')
      .slice(0, 80);
    const theme = String(incoming.get('theme') || '未命名主题').slice(0, 80);
    const rawStyleDirective = incoming.get('styleDirective');
    const styleDirective = (typeof rawStyleDirective === 'string' ? rawStyleDirective : '').slice(0, 4000);
    const dna = String(incoming.get('dna') || '');
    if (dna.length > 48000) return Response.json({ error: '当前启用的设计规则过多，请合并重复规则后重新设计。' }, { status: 400 });
    const angle = String(incoming.get('angle') || '左外侧').slice(0, 40);
    const target = String(incoming.get('targetView') || '');
    let manifest: string;
    try {
      manifest = validateViewRequest(String(incoming.get('referenceVersion') || ''), mode, target, String(incoming.get('imageRoles') || ''), imageCount);
    } catch (error) {
      return Response.json({ error: error instanceof Error ? error.message : '角度协议不完整。', requestTag }, { status: 409 });
    }
    const instruction = String(incoming.get('instruction') || '').slice(
      0,
      1200,
    );
    if (mode === 'redesign' && !instruction.trim())
      return Response.json({ error: '请先填写设计稿修改意见。', requestTag }, { status: 400 });
    const nonce = String(incoming.get('nonce') || '').slice(0, 160);
    const avoid = String(incoming.get('avoid') || '').slice(0, 6000);
    const rawGeometryCorrection = incoming.get('geometryCorrection');
    const geometryCorrection = (typeof rawGeometryCorrection === 'string' ? rawGeometryCorrection : '').slice(0, 800);
    const prompt = buildPrompt(mode as ImageMode, theme, styleDirective, dna, angle, instruction, nonce, avoid, target as FinishedViewId, manifest, geometryCorrection);
    if (transport === 'prepare-direct')
      return Response.json({
        endpoint: config.endpoint,
        model: config.model,
        prompt,
        requestTag,
      });
    const outbound = new FormData();
    outbound.append('model', config.model);
    outbound.append(
      'prompt',
      prompt,
    );
    outbound.append('quality', 'medium');
    outbound.append('size', '1536x1024');
    outbound.append('output_format', 'png');
    images.forEach((file) =>
        outbound.append('image[]', file, file.name || 'reference.jpg'),
      );

    const encoder = new TextEncoder();
    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        let closed = false;
        const send = (record: Record<string, unknown>) => {
          if (!closed) controller.enqueue(encoder.encode(`${JSON.stringify(record)}\n`));
        };
        // Send headers and a first body chunk immediately. Sites' front proxy otherwise
        // treats a valid 2–3 minute image edit as an idle request and cuts it off near 125s.
        send({ type: 'accepted', requestTag, padding: ' '.repeat(2048) });
        const heartbeat = setInterval(
          () => send({ type: 'heartbeat', requestTag, elapsedMs: Date.now() - startedAt }),
          STREAM_HEARTBEAT_MS,
        );
        console.log(JSON.stringify({ event: 'design_request_started', requestTag, mode, angle, imageCount: images.length }));
        const relayController = new AbortController();
        const relayTimeout = setTimeout(() => relayController.abort('relay_timeout'), RELAY_TIMEOUT_MS);
        try {
          const response = await fetch(config.endpoint, {
            method: 'POST',
            headers: { Authorization: `Bearer ${config.apiKey}` },
            body: outbound,
            signal: relayController.signal,
          });
          const raw = await response.text();
          let result: { data?: Array<{ b64_json?: string; url?: string }>; error?: { message?: string } } = {};
          try { result = JSON.parse(raw) as typeof result; } catch { /* handled below */ }
          if (!response.ok) {
            const elapsedMs = Date.now() - startedAt;
            const retryable = response.status === 408 || response.status === 425 || response.status === 429 || response.status >= 500 || (response.status === 400 && elapsedMs > 30_000);
            console.error(JSON.stringify({ event: 'design_relay_failed', requestTag, mode, angle, status: response.status, elapsedMs, retryable }));
            send({
              type: 'error',
              error: result.error?.message || `中转站返回了非标准响应（HTTP ${response.status}）。`,
              requestId: response.headers.get('x-request-id') || undefined,
              requestTag,
              status: response.status,
              retryable,
            });
            return;
          }
          const first = result.data?.[0];
          if (!first?.b64_json && !first?.url) {
            send({ type: 'error', error: 'OpenAI 没有返回图片。', requestTag, status: 502, retryable: true });
            return;
          }
          console.log(JSON.stringify({ event: 'design_request_completed', requestTag, mode, angle, elapsedMs: Date.now() - startedAt }));
          send({
            type: 'result',
            image: first.b64_json ? `data:image/png;base64,${first.b64_json}` : first.url,
            model: config.model,
            mode: 'openai-compatible',
            requestTag,
          });
        } catch (error) {
          const timedOut = error instanceof Error && (error.name === 'AbortError' || /relay_timeout|aborted/i.test(error.message));
          console.error(JSON.stringify({ event: timedOut ? 'design_request_timeout' : 'design_request_failed', requestTag, mode, angle, elapsedMs: Date.now() - startedAt, error: error instanceof Error ? error.message : 'unknown' }));
          send({
            type: 'error',
            error: timedOut
              ? `任务 ${requestTag} 等待中转站超过 15 分钟，已停止等待；系统会保留该设计，可重新续跑。`
              : error instanceof Error ? error.message : '生成请求处理失败。',
            requestTag,
            status: timedOut ? 504 : 500,
            retryable: true,
          });
        } finally {
          clearTimeout(relayTimeout);
          clearInterval(heartbeat);
          closed = true;
          controller.close();
        }
      },
    });
    return new Response(stream, {
      status: 200,
      headers: {
        'Content-Type': 'application/x-ndjson; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        'X-Accel-Buffering': 'no',
      },
    });
  } catch (error) {
    const timedOut =
      error instanceof Error &&
      (error.name === 'AbortError' || /relay_timeout|aborted/i.test(error.message));
    console.error(
      JSON.stringify({
        event: timedOut ? 'design_request_timeout' : 'design_request_failed',
        requestTag,
        elapsedMs: Date.now() - startedAt,
        error: error instanceof Error ? error.message : 'unknown',
      }),
    );
    return Response.json(
      {
        error: timedOut
          ? `任务 ${requestTag} 等待中转站超过 15 分钟，已停止等待；请点击对应设计的“重试”或“生成／继续”。`
          : error instanceof Error
            ? error.message
            : '生成请求处理失败。',
        requestTag,
      },
      { status: timedOut ? 504 : 500 },
    );
  }
}
