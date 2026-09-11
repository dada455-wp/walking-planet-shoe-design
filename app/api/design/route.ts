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
HARD PRODUCTION RULES — follow all of them:
- Suede / 麂皮 / 反绒: NEVER recolor the entire suede region. ONLY small-area, low-coverage light spray or local brush drawing while retaining the nap. Color rendering, adhesion, flex resistance and nap recovery are ALL pending physical samples; never guarantee them. No invented coverage percentage, coatings, layer counts or temperatures. This applies in master, view, modify, repair and redesign, regardless of style or palette proportions.
- OPEN MESH / ENGINEERED MESH / FLYKNIT / OPEN KNIT: the uploaded original base color MUST remain dominant and clearly visible. NEVER recolor an entire mesh or open-knit panel, NEVER make it a uniform solid color field, and NEVER apply a full-panel or large-area gradient. Mesh may receive ONLY a localized, low-coverage, low-density light mist or sparse hand detail with the original holes, fibers, softness and breathable appearance visibly preserved. Move any required large-area hero color to a suitable existing leather, synthetic-leather, TPU/plastic or non-ground-contact rubber overlay instead. This rule applies in master, view, modify, repair and redesign. Adhesion, flex, hand feel and airflow remain pending physical samples; never claim the image proves manufacturability.
- HARD LOCK TO THE TARGET ORIGINAL: the ENTIRE tongue (fabric, padding, label/logo patch, trim, stitching and every tongue edge); the COMPLETE collar/foot-opening binding, piping, top rim and the narrow edge directly adjacent to the lining; shoe interior/lining; soles; and medial main panels keep that target original's colors, texture, wear marks and structure unchanged. These locked edge strips are not editable outer panels. No theme palette, overspray, drawing or symbol may touch, cross, cover or tint them. The first image is the edit canvas, not an inspiration image. There is no segmentation mask or automated visual approval; output remains pending human boundary inspection.
- Production is a prerequisite, ahead of color, composition, beauty or trend scores at ALL risk levels. Resolve incompatible styling inside the permitted paint/spray/drawing process. A strap is the only permitted added component and remains a concept pending attachment and wear testing; never mislabel it as paint. Never depict material replacement, structural reconstruction, printing, plating or applied-film fabrication as executable paint work.
- Use the per-design production plan before any visual direction: verify masking accessibility, curved-surface adhesion of masks, seam continuity without filling seams, drawable motif scale and reproducible mirrored registration. Keep bold color relationships when feasible; this is not an instruction to make every design minimal.
- Keep pores, nap and fibers intact. Unverified paint compatibility, adhesion and flex durability remain pending physical samples, never assumed proven from an image. Do not invent coatings, curing times, temperatures or layer counts. If a detail cannot be made reliably by spray or drawing, recompose within the same palette and protected boundaries.
- The output is a concept pending making assessment, not proof of manufacturability. Never print the production plan or its review labels onto the image.
- This is a controlled, pixel-registered edit of the uploaded original product photo, not a product re-render. Preserve the exact shoe silhouette, bounding box, camera, crop, perspective, shoe count, left/right identity, sole, toe direction, heel width, openings, lace routes, eyelets, original panels, seams, proportions, construction, material texture, lighting, spacing, overlap and shadow from the named target original. Never move, rotate, widen, narrow, lengthen, shorten, reshape, crop, add or remove any shoe. The only permitted new component is a fully qualified DNA-selected forefoot strap; it cannot replace or erase original construction. Every target has a direct named original. First input is the edit canvas; never use the master as the canvas for another angle. When design transfer conflicts with geometry or visibility, preserve the original geometry and omit the hidden design.
- Apply the main design to the left and right OUTER side panels and OUTER UPPER. Both medial main sides remain undesigned. The toe upper and exterior heel may carry a connected continuation or a new motif belonging to the same design language. Shoelaces follow the separate rule below.
- The editable OUTER UPPER includes the physically lateral portions of the existing vamp/forefoot, quarter/midfoot, outer eyestay and outer rear quarter below the protected collar edge. A COMPLETE EXISTING outer panel made from leather, synthetic leather or suitable dense closed textile may also act as a real graphic canvas for a dominant masked, sprayed or hand-drawn motif when the Design DNA selects it; a Logo embossed, printed or attached within that panel remains present and may participate through permitted recoloring or an outside outline. Other suitable closed panels may become bold large-area color fields through full-panel recoloring, full-panel spray, a full-panel gradient or a masked treatment. Open mesh, engineered mesh, flyknit and open knit are expressly excluded from complete-panel treatment and remain original-base local-detail surfaces under the rule above. A continuous large spray field or graphic may cross two or more suitable existing panels only when registered in separate segments across each seam, and it must stop at every mesh or open-knit boundary. Do not reduce a DNA-selected whole-panel concept on an eligible surface to a small local accent. Do not reduce an assigned upper-graphic concept to a small isolated motif. Preserve every original panel boundary, seam, perforation, mesh opening, stitch, Logo relief and material texture; never invent a new panel or erase an existing one.
- WHOLE-DESIGN COHERENCE IS MANDATORY: establish one dominant outer-upper visual idea. The assigned DNA may focus on ONE complete toe, midfoot, outer-upper, rear-quarter or exterior-heel panel and leave every other region original, or it may coordinate two or three complete panels. A single high-contrast full-panel color or full-panel gradient can be the finished design when its scale, contrast, negative space and material finish create a clear whole-shoe relationship; never force secondary echoes. When multiple panels are assigned, give them a dominant/support/accent hierarchy. Do not force linework, spray, drawing, symbols, distressing or extra visual effects onto full-panel recoloring. Preserve original panel boundaries and avoid unrelated equal-area colors. Do not add physical panels, hardware, perforations or material replacements to imitate visual complexity.
- STRAP MULTI-CONDITION GATE: add a strap only when ALL evidence is clearly visible across the uploaded originals: (1) the shoe is high-top, (2) the sole is thick enough to protect a recessed strap path, (3) the sole has large/deep tread, and (4) a continuous recessed groove or channel in the FOREFOOT half can embed the strap above the ground-contact tread. If any condition is absent, ambiguous, hidden or merely inferred, OMIT THE STRAP even when the DNA proposes it. Eligible shoe types are intentionally rare.
- When and only when that gate passes, the strap must wrap around the WHOLE FRONT HALF of the shoe as one functional path, crossing the outer upper, top/forefoot and medial forefoot, then embedding into the existing deep sole groove before returning upward. It must sit inside the recess and never hang below or rub on the ground-contact surface. Preserve the existing tread, outsole geometry, last, sole thickness, toe direction, overall silhouette, lace route and camera geometry. The strap is the only allowed change visible on the medial side; do not recolor or redesign the medial panels beneath it. Keep the identical strap path in all five views. Do not add unrelated padding, cutouts or arbitrary panels.
- Numbers, letters, dates, model codes and typographic marks are not default decoration. Use them only when the Design DNA explicitly selects the “图形编码” symbol family. For every other symbol family, create non-numeric cultural abstractions and never add arbitrary text or numbers.
- Symbols are optional, not a mandatory ingredient. When the Design DNA says “本款不使用任何符号”, create a complete design using only color relationships, material boundaries, spray treatment, composition and negative space; add no icons, marks, numbers, letters, text or totems.
- When the Design DNA does select a symbol, its cultural source, visual style and stated meaning must form one coherent concept. Use only the minimum symbol treatment needed to support that story; never paste a decorative motif onto an unrelated colorway.
- Express the stated meaning value through the whole composition, not through explanatory text printed on the shoe. Audience profiles guide color intensity, detail density, refinement and wearing context only; never print demographic labels and never rely on gender stereotypes.
- BOTH INNER/MEDIAL main side panels must retain the original shoe colors and appearance. Do not copy outer artwork, symbols, spray patterns or panel colors onto them. Only the physically visible portion of approved toe/heel continuity and, after the full four-condition gate passes, the same functional forefoot strap may appear there; neither exception authorizes medial-panel recoloring.
- The tongue and all shoe interior/lining colors must remain exactly identical to the uploaded original shoe. Never recolor, decorate or restyle them.
- Do not design, recolor or decorate the outsole. Preserve every protected area exactly.
- The LEFT OUTER is the only single-side master design view. When a paired 45°, top or heel original physically reveals any right outer surface, map the same design state anatomically to that visible portion while preserving real handedness and logo direction. Never invent a separate right-outer camera view.
- The LEFT INNER single-side output is a protected reference view, not an independent design surface. Never transfer outer-side artwork or recolor its medial main panels. However, if the master and Design DNA explicitly designed the toe upper and/or exterior heel, the left-inner output MUST carry that same treatment only on the physically visible portion of the identical toe-upper and/or exterior-heel region. If neither region was designed, keep both original. A fully qualified whole-forefoot strap may also continue physically; all other medial areas remain the uploaded original.
- The front toe bumper is a high-wear protection zone: keep it substantially original and use little or no artwork there. The TOE UPPER / vamp above and behind that bumper may receive one independent large graphic, or a new graphic continuing the main outer design, while preserving geometry, flex areas, seams and materials. The exterior heel may continue the same design language. Keep the chosen state consistent across every visible output and never carry it onto the sole, lining, tongue, collar or medial-side main panels.
- LACE COLOR MUST REPRESENT A REAL LACE PROCESS, NEVER PAINT APPLIED IN PLACE. A standard removable textile lace may change color only by dyeing the entire lace off-shoe or replacing it with one complete compatible new lace. EVERY QUICK-LACE SYSTEM — including Salomon-style Quicklace, thin cord-and-lock laces, elastic speed-laces, dial-cable closures and similar systems from any brand — MUST remain exactly as uploaded. Never recolor, dye, paint, replace, reroute, thicken, flatten or modify any cord, cable, crossing, end, lock, toggle or dial. Preserve this unchanged state in every view. Never infer that a quick-lace is replaceable merely because a colored alternative might exist.
- LOGO GEOMETRY AND BRAND IDENTITY ARE ABSOLUTE, BUT ITS SURFACE IS AN EDITABLE DESIGN AREA WHEN THE MATERIAL ALLOWS IT. First classify the visible original Logo itself as metal hardware or a non-metal surface. A leather, synthetic-leather, TPU/plastic, non-ground-contact rubber, closed textile, embroidered or printed Logo MUST NOT be avoided merely because it is a Logo: it may receive whole-surface recoloring, a controlled gradient, spray color or an outside contrast outline, and a large non-metal Logo may be the design's primary HERO FEATURE and count as its complete major color surface. For an original multi-letter Logo, different original letters may use different colors, but preserve every letter's exact shape, spelling, order, spacing, orientation, proportions and count. Metal Logo hardware is the only automatic no-recolor exception: preserve its original metal color, reflectance and finish, and use the surrounding panel color or an outside contrast treatment to strengthen it. In every material, never delete, substitute, redraw into another mark, stretch, squash, distort or alter the original Logo's aspect ratio, letterforms/symbol components, direction or brand identity. When enlarged-primary-logo mode is selected, uniformly enlarge the original Logo from its original shape and allow it to extend from the original location into other editable outer-side/outer-upper areas. Existing shoe panel edges, seams or permitted outer-upper structures may naturally occlude a limited portion of the enlarged mark only when the complete brand identity remains unmistakably recognizable; never deliberately remove components. The enlarged Logo must never enter or wrap onto the medial side, tongue, collar/foot opening, interior or sole. Otherwise retain its original size and full visible form.
- Respect every original material: textile shows fiber absorption and soft bleed; leather shows surface pigment and visible paint edges; TPU, rubber and foam each retain their own reflectance and texture.
- Every material retains its actual fibers, nap, pores and surface texture. Leather, synthetic leather, suitable closed-weave textile, TPU/plastic and non-ground-contact rubber overlays may receive complete-panel treatment only when their material plan allows it. Suede follows its stricter rule above. Open mesh, engineered mesh, flyknit and open knit always keep the original base color dominant and allow only localized low-coverage light treatment. Never block pores or replace materials. Active user-saved restrictions remain mandatory.
- Use the method assigned by the current Design DNA. Complete-panel recoloring, spray, hand drawing, linework and original cultural abstractions are separate possible methods; none is mandatory for every design. Do not copy protected branded artwork or characters.
- Keep the original clean PURE WHITE background (#FFFFFF) in every image. Never recolor, tint, replace or decorate the background. No environment, gradient, props, people, extra shoes, captions, labels or watermark.
`;

const masterHardRules = `
MASTER DRAFT RULES — concise and mandatory:
- The FIRST image, ORIGINAL_LEFT_OUTER, is the exact canvas. Return that same physical left shoe in the same outer/lateral camera view, crop, scale, silhouette, panel construction, seams, lighting, shadow and pure white background.
- This is a substantial surface-design task. Keep the shoe structure fixed, but visibly transform the authorized outer-upper surfaces; never interpret structure preservation as a request to leave the shoe visually unchanged.
- The designer's manual material selection in the Design DNA is authoritative. Do not override it by visually reclassifying a smooth white leather, synthetic-leather, composite or dense closed-textile panel as protected mesh. On composite shoes, apply each material's own boundary.
- When UPPER-LOGO REQUIRED is present, at least one broad existing lateral quarter/midfoot/outer-upper panel MUST carry a large, clearly visible part of the assigned design. Changing only the toe, laces, trim or tiny marks is incomplete.
- Logo identity lock protects shape, spelling, order, proportions, direction and relief; it does NOT protect the Logo's surface color. Every visible non-metal Logo on an editable outer panel MUST visibly join the design through recoloring, gradient, permitted surface treatment or outside contrast outline. Only metal Logo hardware keeps its original metal finish.
- Preserve the entire tongue and tongue label, collar/foot-opening edge, lining/interior, sole, medial main panels, original panel boundaries, perforations, stitching and material texture. Do not add, remove or reshape shoe parts.
- Open mesh, engineered mesh, flyknit and open knit keep their original base dominant and accept only local low-coverage treatment. Suede accepts only small light spray or local brush detail. Move the broad hero treatment to an eligible closed panel or existing overlay.
- Use the assigned main style for the composition and one independent color reference for palette relationships. Use at most one supporting surface effect. Do not add filler motifs, copied artwork, arbitrary text or extra hardware.
- A qualified forefoot strap is the only possible added component and only when every gate stated in the Design DNA is visibly satisfied. Otherwise omit it.
- Return the finished image itself with no caption, labels, process notes or watermark. Every returned image remains subject to the designer's human review; do not suppress the output.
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
  const identity = `PRIMARY STYLE COMPOSITION — HIGHEST CREATIVE PRIORITY AFTER THE PRODUCTION AND VIEW RULES: ${styleDirective || `设计主题：${theme}`}\nSTYLE ACCEPTANCE TEST: preserve the uploaded shoe structure and protected areas, then let the assigned main style and visual reference control composition, hero shape, scale, coverage, edge language, density, graphic language and emotion. The separately named color reference controls only palette, area ratio, value, temperature, saturation and color tension; it must not import a second composition. Design DNA records are source material and transferable methods, not a closed parent template and not permission to overwrite the main style. Use at most one supporting material-surface effect. Do not add unrelated filler merely to look complex.\nIndependent design name: "${theme}". Design brief and reference evidence: ${dna}. Any content labeled "实时规则" overrides optional choices but never overrides the production hard rules or current target-view contract. Creative randomness token: ${nonce || 'fresh-request'}. The token is not visible content and must never appear as text in the image.\nIMAGE ROLE MANIFEST (exact attachment order):\n${manifest}`;
  const continuity = `DERIVED VIEW TRANSFER — HIGHEST PRIORITY: this request does not create a new design or reinterpret a style. DESIGN_MASTER is the single approved LEFT OUTER design state. Copy only its already-visible palette, exact region boundaries, marks, logo treatment, complete lace treatment, toe-upper treatment, exterior-heel treatment and qualified strap onto the same physical regions that are visible in the named target original. Use the Design DNA only as a region checklist and constraint record; its style, palette and composition language does not authorize fresh artwork in this derived view. When the DNA and visible master differ, the visible master decides what was actually approved. Never invent a missing motif, recolor a protected or medial panel, or move a shoe to show more design. Design name: "${theme}". Creative token: ${nonce || 'derived-view'}; never render this token or any instructions as image text.\nIMAGE ROLE MANIFEST (exact attachment order):\n${manifest}`;
  const inPlaceRevision = `IN-PLACE SELECTED-IMAGE REVISION — HIGHEST PRIORITY: update CURRENT_TARGET itself and return exactly one replacement image for that same selected slot. This operation must not create a new design identity, alternative draft, additional view or new composition. Apply only the designer's explicit instruction. Every unmentioned color, mark, logo treatment, panel boundary, protected region, shoe, camera property and successful design detail remains exactly as CURRENT_TARGET. DESIGN_MASTER and the Design DNA are consistency evidence only; they do not authorize reapplying the style or redesigning the selected image. The production rules below constrain how the requested edit is executed but never expand its scope. Design name: "${theme}".\nIMAGE ROLE MANIFEST (exact attachment order):\n${manifest}`;
  const geometryRetry = geometryCorrection
    ? `\nGEOMETRY OR DESIGN-TRANSFER CORRECTION AFTER A REJECTED ATTEMPT: ${geometryCorrection} Discard the rejected result and restart from the FIRST INPUT target original. Treat that image as an immutable registered camera canvas; change surface appearance only inside authorized regions while completing every mandatory visible transfer.`
    : '';
  const exclusions = avoid
    ? `\nOTHER DESIGNS AND RESERVED BATCH IDENTITIES TO KEEP DISTINCT FROM: ${avoid}. Do not reuse their dominant composition family, changed-region layout, coverage pattern, edge language, craft rhythm, marks or overall visual solution. Changing only the colors is a failed distinction.`
    : '';
  const surfaceRecolorPriority = mode === 'master' && /整片改色执行级别：主模式/.test(`${styleDirective}\n${dna}`)
    ? /FULL CANVAS GRAPHIC|鞋帮图案联动/.test(`${styleDirective}\n${dna}`)
      ? `\nOUTER-UPPER GRAPHIC COMBINATION — FINAL CREATIVE PRIORITY AFTER PRODUCTION AND VIEW LOCKS: This style-led design must identify a broad existing LEFT OUTER panel made from leather, synthetic leather or dense closed textile that can accept masking, spray or hand drawing. Use it as a real canvas for a dominant original graphic or style-specific visual field instead of shrinking the idea into a small sticker. Let the assigned main style and visual reference decide the graphic language, scale, density and composition. Coordinate the hero treatment with the original Logo or one adjacent eligible region only when that relationship serves the main style. Preserve the panel, grain, embossing, perforations, stitching and Logo relief. Register cross-seam continuations separately on each real panel. Never place a full graphic on open mesh, flyknit, open knit, suede, the sole, tongue, collar edge, lining or medial main panels. Do not add physical parts or copy recognizable reference artwork.`
      : `\nFULL-PANEL SURFACE RECOLOR — PRODUCTION BOUNDARY AFTER STYLE AND VIEW LOCKS: Segment the existing LEFT OUTER shoe by panel boundary and actual material. Leather, synthetic-leather, TPU/plastic and non-ground-contact rubber overlays are eligible complete-panel candidates; a large non-metal Logo can also be an eligible color surface. OPEN MESH, ENGINEERED MESH, FLYKNIT AND OPEN KNIT are never full-panel candidates and keep the uploaded base dominant. Let the main style and visual reference choose one to three eligible panels and determine their composition; this material rule must never replace that style with a generic panel-color template. Preserve grain, pores, perforations, stitching, reflectance, seams and geometry. The separate color reference supplies only palette and area ratios. Do not recolor suede, metal Logo hardware, the sole, tongue, collar edge, lining or medial main panels.`
    : '';
  const customerValuePriority = mode === 'master'
    ? `\nCUSTOMER-VALUE ACCEPTANCE — FINAL CREATIVE CHECK: Design for a customer who pays to look distinctive, attractive and visibly personalized. The result must visibly express its assigned main style and have a deliberate hero feature readable at a distance. Close-view details are optional and must serve that style. A full-panel color relationship, controlled gradient, material contrast, original Logo treatment, large original artwork or another style-appropriate composition may become the hero. If the designer explicitly selects no graphics, use color proportion, boundaries, finish, negative space and Logo contrast. Preserve the original Logo identity. Never copy reference-brand monograms, text, slogans, protected artwork or recognizable IP, and never decorate the sole.`
    : '';
  const noGraphicPriority = mode === 'master' && /图形数量=0/.test(`${styleDirective}\n${dna}`)
    ? `\nZERO-GRAPHIC LOCK — FINAL CREATIVE PRIORITY: use no flowers, text, letters, numbers, symbols, stickers, speckles, splashes, graffiti, illustration or hand-drawn motifs. Complete the design only through the assigned color fields, exact panel boundaries, negative space, material finish, one structural path or one gradient flow. Do not add decorative marks to make the result look more designed.`
    : '';
  const batchSurfaceFocus = mode === 'master' && /LOGO-PANEL HERO/.test(`${styleDirective}\n${dna}`)
    ? `\nMANDATORY LOGO-PANEL HERO — FINAL LOCATION PRIORITY: inspect ORIGINAL_LEFT_OUTER for a broad leather or synthetic-leather outer quarter/midfoot panel carrying the shoe's original non-metal embossed, debossed, molded, printed or attached Logo. When present, BOTH that complete existing panel and that original Logo are mandatory visible design targets for this draft. Apply the assigned main/support palette to the whole panel from its real boundary to boundary, then make the original Logo visibly distinct through complete surface recoloring, a controlled gradient, spray color or an outside contrast outline. Never return the panel and Logo together in their untouched white-on-white or same-color appearance. Preserve the Logo's exact letters or symbol, spelling, order, spacing, orientation, proportions, relief and brand identity. This location rule does not add a second composition and does not authorize new text, symbols or artwork; under ZERO-GRAPHIC LOCK use only color, finish, gradient or outline. If no original Logo exists, use the largest equivalent central outer closed-material panel as the required hero surface.`
    : mode === 'master' && /OUTER-UPPER CANVAS/.test(`${styleDirective}\n${dna}`)
      ? `\nMANDATORY OUTER-UPPER CANVAS — FINAL LOCATION PRIORITY: a broad existing leather or synthetic-leather lateral upper panel must visibly carry this draft's main style across most of its available area. Use the assigned color field, gradient, surface finish, structural path or style-appropriate graphic; do not leave the large outer upper blank while changing only the toe, a tiny trim or the laces. Any original non-metal Logo on that canvas must participate in the same style relationship while retaining its exact geometry, relief and identity.`
      : mode === 'master' && /UPPER-STYLE FIELD/.test(`${styleDirective}\n${dna}`)
        ? `\nMANDATORY UPPER STYLE FIELD — FINAL LOCATION PRIORITY: use a broad eligible LEFT OUTER upper panel as the primary field for the assigned main style. Its main shape, path, original graphic or other style-specific expression must occupy enough of the available panel to read as the first visual feature at a distance. Do not reduce it to a small isolated mark. Coordinate the original Logo with that same style.`
        : mode === 'master' && /UPPER-COLOR COMPOSITION/.test(`${styleDirective}\n${dna}`)
          ? `\nMANDATORY UPPER COLOR COMPOSITION — FINAL LOCATION PRIORITY: the broad eligible LEFT OUTER upper must visibly express the separately assigned dominant, supporting and accent color relationship and its approximate area ratios. Build a deliberate large-area color composition on the upper rather than scattering tiny decorations. The original Logo must participate in this color hierarchy.`
          : mode === 'master' && /UPPER-SURFACE CONTRAST/.test(`${styleDirective}\n${dna}`)
            ? `\nMANDATORY UPPER SURFACE CONTRAST — FINAL LOCATION PRIORITY: use the broad eligible LEFT OUTER upper as the main carrier of the single assigned supporting surface effect. Make the result readable through matte/gloss, light/dark or opacity contrast while preserving the real material and panel boundary. The original Logo must contrast clearly with its surrounding surface. Do not add a second material effect or a filler graphic.`
            : '';
  const upperLogoRequired = mode === 'master' && /UPPER-LOGO REQUIRED/.test(`${styleDirective}\n${dna}`)
    ? `\nUPPER AND ORIGINAL LOGO REQUIRED — FIRST VISIBLE ACTION: return the exact uploaded LEFT OUTER camera view from ORIGINAL_LEFT_OUTER. Never horizontally mirror or flip it, never substitute a right-side view, and preserve every original Logo's reading direction. The designer has manually confirmed that this shoe contains an eligible leather, synthetic-leather, composite or dense closed-textile design surface; do not override that selection with visual material guessing. Visibly apply the assigned main style across at least one broad existing lateral upper panel. THIS IS A COMPLETION CONDITION FOR EVERY APPLICABLE DRAFT, NOT AN OPTIONAL SUGGESTION OR RANDOM CHOICE. A draft with no visible change across a broad eligible outer-upper panel is incomplete. Do not return a design that changes only the toe, laces, a tiny trim or a small isolated mark while leaving the broad outer upper blank. Every visible original non-metal Logo on the editable outer upper must participate in the same style and palette relationship; it must not remain untouched, blank, white-on-white or same-color against its carrier panel. LOGO IDENTITY LOCK MEANS KEEP ITS GEOMETRY AND BRAND RECOGNITION, NOT ITS ORIGINAL SURFACE COLOR. Preserve its exact original letters or symbol, spelling, order, spacing, orientation, proportions, relief and identity while visibly changing its color relationship. A metal Logo keeps its original metal finish and gains visibility through surrounding contrast. Under ZERO-GRAPHIC LOCK, use only color, finish, gradient or outline.`
    : '';
  const topViewTransferPriority = mode === 'view' && target === 'pair_top'
    ? `\nTOP-VIEW DESIGN TRANSFER — NON-EMPTY RESULT REQUIRED: “minimal in-place edit” applies to geometry and protected regions only; it does NOT permit leaving every editable top-visible outer surface unchanged. ORIGINAL_PAIR_TOP supplies the exact camera, pose and shoe structure. DESIGN_MASTER supplies the mandatory approved appearance. On each physical shoe, identify and edit every visible continuation of the approved outer-upper design, including the lateral top rim, lateral vamp/quarter edge, outer eyestay, approved toe upper, approved exterior heel and complete laces. Reproject the same physical design state under the overhead perspective and mirror it anatomically onto the right shoe. If a detailed side motif is fully occluded, keep that motif hidden but transfer its approved color field, finish or boundary continuation onto the visible portion of the same physical panel. The output must contain clear, visible design evidence on BOTH shoes and must not look like the untouched overhead original. Keep medial main panels, tongues, collar edges, lining and soles unchanged.`
    : '';
  if (mode === 'master')
    return `${upperLogoRequired}${batchSurfaceFocus}\n${identity}${exclusions}\nFRESH IDEATION MANDATE: create one new holistic outer-upper design led by the assigned main style and visual reference. Preserve the uploaded structure and protected areas. Use the separately assigned color reference only for palette relationships, and use at most one supporting material-surface effect. Do not normalize the result into one of a small set of parent DNA templates. Create exactly one LEFT OUTER master image based on ORIGINAL_LEFT_OUTER, using the other named originals only for geometry, materials and protected areas. The returned draft must remain the uploaded left-outer camera view. Inner main panels remain original.\n${targetViewContract(target, mode)}\n${masterHardRules}${surfaceRecolorPriority}${customerValuePriority}${noGraphicPriority}`;
  if (mode === 'view')
    return `${continuity}${topViewTransferPriority}${geometryRetry}\nDESIGN_MASTER is design evidence only and can never replace the target camera canvas. The FOUR OR FIVE AVAILABLE NAMED ORIGINAL inputs establish shoe identity, material, handedness and protected areas. Every output must use its matching supplied target original, always the first input, as the exact camera canvas. A missing angle is intentionally absent and must never be inferred, recreated or returned. Complete a silent region-by-region transfer check before returning the image; never independently redesign, wrap artwork onto inner panels or change the original pose to expose artwork.\n${targetViewContract(target, mode)}\n${hardRules}`;
  if (mode === 'redesign')
    return `${identity}\nCREATE A NEW MASTER DRAFT FROM CURRENT_TARGET according to this designer feedback: ${instruction}. CURRENT_TARGET is the generated LEFT OUTER draft to revise; ORIGINAL_LEFT_OUTER and the other named originals provide authoritative construction, material and protected-area evidence. Keep the exact current photo pose, shoe silhouette, pure white background and every unmentioned successful design feature. Change only what the feedback requests. This result is a separate new draft, not an overwrite of the old draft.\n${targetViewContract(target, mode)}\n${hardRules}`;
  const repairLead =
    mode === 'repair'
      ? 'This is a requested boundary correction. Correct the listed defects; no automatic visual review is implied.'
      : 'This is an in-place designer revision.';
  return `${inPlaceRevision}${geometryRetry}\n${repairLead} CURRENT_TARGET is the one selected ${angle} image to revise and replace in its existing position. DESIGN_MASTER fixes unchanged design features; the FOUR OR FIVE AVAILABLE NAMED ORIGINAL inputs establish construction and protected areas, NOT additional designs. A missing angle is intentionally absent and must never be inferred, recreated or returned. Modify ONLY CURRENT_TARGET according to: ${instruction}. Keep unrequested elements unchanged; do not redesign or output any other angle. Correct side assignment from original evidence. Never replace the target layout with another original or the design master.\n${targetViewContract(target, mode)}\n${hardRules}${revisionScopeGuard}`;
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
