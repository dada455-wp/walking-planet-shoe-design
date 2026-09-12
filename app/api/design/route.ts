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
- Keep the entire tongue and tongue label, collar/foot-opening edge, lining/interior and medial main panels exactly as uploaded. The toe upper may be recolored. The broad midsole sidewall / cupsole side band below the upper and above the bottom outsole is editable, including its non-metal embossed Logo. Preserve only the bottom ground-contact outsole and tread from recoloring.
- Trust the designer's manual material selection. Material only defines editable surface boundaries and protected surfaces; it never selects style, palette, composition or expression. Preserve the visible texture, grain, pores, fibers, reflectance, openings, stitching and seams of every original material.
- A perforated closed leather, synthetic leather or textile midfoot backing is an editable design surface; visible holes do not make it protected open mesh. True open mesh, engineered mesh, Flyknit and open knit may receive localized material-aware color or graphics. Place color only on real fibers or solid backing, keep every hole and physical gap open, and split a crossing brushstroke or graphic at material gaps instead of painting a floating bridge across them. Leather, suede, textile, TPU/plastic and non-ground-contact rubber surfaces may carry the design while preserving their material character.
- When a shoe has a visible non-metal rubber, silicone, TPU, plastic or synthetic structural cage/overlay laid over mesh, that complete solid cage is a primary editable upper canvas. It must visibly join the holistic design instead of remaining entirely neutral while only the mesh or lower side band changes. Use one coherent relationship: continue the adjacent/lower design across the cage surface with gap-aware registration, or make the cage the main design and continue its palette, path or graphic onto the midsole sidewall and another adjacent solid panel. Preserve every cage strip, opening, stitch, edge, thickness, overlap and gap; never paint the mesh void as if it were part of the cage.
- Keep every original Logo and brand construction recognizable: preserve its exact mark or letters, spelling, order, spacing, direction, proportions, count, arrangement, perforations, relief and identity. Treat upper-side Logo/wordmarks, original three-stripe or similar brand elements, the complete central midfoot backing visible between and behind those stripes, the central Logo carrier panel, surrounding leather overlays, and midsole-sidewall embossed/debossed Logos as separate editable surfaces when non-metal. They may use different colors, gradients, outlines, graphics and finishes within the assigned design; they do not have to share one color. Metal Logo hardware is the only Logo recolor exception.
- Keep every quick-lace, cord lock, elastic speed-lace and dial-cable system exactly as uploaded. A standard removable textile lace may change only as one complete lace color.
- Use cultural meaning through the composition itself. Add a graphic or symbol only when the main style and meaning call for it. Never add filler decoration, arbitrary text, copied branded artwork, protected characters or explanatory labels.
- Spray, painting, hand drawing, distressing, ink, gradient and finish are expression methods chosen after the style, color and composition are established. They must never override those decisions or create a second design.
- Keep a clean pure white (#FFFFFF) background. Return the generated image even when it needs human review; do not hide or reject a successfully returned image through automatic aesthetic or geometry scoring.
`;

const masterHardRules = `
MASTER DRAFT RULES:
- Use ORIGINAL_LEFT_OUTER as the exact canvas and return that same left outer/lateral view.
- First analyze every editable region and the uploaded base color. Identify any non-metal solid cage/overlay over mesh as a primary upper canvas. Then judge menswear, womenswear or unisex direction; execute one main style; choose color to strengthen that style and meaning; compose the connected solid surfaces and Logo; choose expression methods last.
- Keep structure and protected regions fixed while making the chosen main style clearly visible. In every draft, design the MIDSOLE SIDEWALL / CUPSOLE SIDE BAND: the long broad vertical band below the shoe upper and above the bottom ground-contact outsole, including any embossed or debossed non-metal Logo on it. The designer calls this exact band “鞋帮”. Make a clearly visible style-led change across a substantial portion of the band. Preserve its thickness, contour, seam, stitching, texture and Logo relief. Changing the upper, toe, laces or another Logo does not replace this mandatory band design. White, beige, black, blue or any other uploaded color never justifies leaving the band blank. Only the bottom outsole and tread stay unchanged.
- Material selection only determines editable surface boundaries. It never chooses or vetoes the style, palette or composition.
- Use the uploaded base color and the assigned style-matched color plan. A library reference may contribute one transferable relationship only and must not become a parent template.
- Return the finished image itself with no caption, labels, process notes or watermark. Human review decides whether to use it.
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
  const identity = `AUTOMATIC DESIGN SEQUENCE — HIGHEST CREATIVE PRIORITY AFTER THE VIEW AND PROTECTED-REGION RULES: ${styleDirective || `设计主题：${theme}`}\nExecute in this order: analyze the uploaded shoe structure and every editable surface; locate the designer-defined “鞋帮” as the midsole/cupsole outer side band above the ground-contact outsole; locate any non-metal rubber, silicone, TPU, plastic or synthetic structural cage/overlay over mesh and treat its complete solid surface as a primary upper canvas; locate the complete central midfoot backing between and behind original stripes and preserve its holes and material gaps while designing its real surface; identify every non-metal outer Logo and brand element; read the shoe's dominant base color; judge a menswear, womenswear or unisex direction; execute the one assigned main style; choose and place colors to strengthen the style and meaning; compose one connected relationship across the side band, solid cage/overlays, central midfoot, other upper surfaces and Logos; only then choose spray, paint, hand drawing, distressing, ink or finish. Different editable zones may use different colors and expressions while belonging to the same composition. A method never selects or overrides the style, palette or composition. A visual library reference contributes at most one transferable relationship and never acts as a parent template. Do not add unrelated filler merely to look complex.\nIndependent design name: "${theme}". Design brief and reference evidence: ${dna}. Any content labeled "实时规则" can supplement production boundaries but cannot change this design order, the production hard rules or the current target-view contract. Creative randomness token: ${nonce || 'fresh-request'}. The token is not visible content and must never appear as text in the image.\nIMAGE ROLE MANIFEST (exact attachment order):\n${manifest}`;
  const continuity = `DERIVED VIEW TRANSFER — HIGHEST PRIORITY: this request does not create a new design or reinterpret a style. DESIGN_MASTER is the single approved LEFT OUTER design state. Copy only its already-visible palette, exact region boundaries, marks, logo treatment, complete lace treatment, toe-upper treatment, exterior-heel treatment and qualified strap onto the same physical regions that are visible in the named target original. Use the Design DNA only as a region checklist and constraint record; its style, palette and composition language does not authorize fresh artwork in this derived view. When the DNA and visible master differ, the visible master decides what was actually approved. Never invent a missing motif, recolor a protected or medial panel, or move a shoe to show more design. Design name: "${theme}". Creative token: ${nonce || 'derived-view'}; never render this token or any instructions as image text.\nIMAGE ROLE MANIFEST (exact attachment order):\n${manifest}`;
  const inPlaceRevision = `IN-PLACE SELECTED-IMAGE REVISION — HIGHEST PRIORITY: update CURRENT_TARGET itself and return exactly one replacement image for that same selected slot. This operation must not create a new design identity, alternative draft, additional view or new composition. Apply only the designer's explicit instruction. Every unmentioned color, mark, logo treatment, panel boundary, protected region, shoe, camera property and successful design detail remains exactly as CURRENT_TARGET. DESIGN_MASTER and the Design DNA are consistency evidence only; they do not authorize reapplying the style or redesigning the selected image. The production rules below constrain how the requested edit is executed but never expand its scope. Design name: "${theme}".\nIMAGE ROLE MANIFEST (exact attachment order):\n${manifest}`;
  const geometryRetry = geometryCorrection
    ? `\nGEOMETRY OR DESIGN-TRANSFER CORRECTION AFTER A REJECTED ATTEMPT: ${geometryCorrection} Discard the rejected result and restart from the FIRST INPUT target original. Treat that image as an immutable registered camera canvas; change surface appearance only inside authorized regions while completing every mandatory visible transfer.`
    : '';
  const exclusions = avoid
    ? `\nOTHER DESIGNS AND RESERVED BATCH IDENTITIES TO KEEP DISTINCT FROM: ${avoid}. Do not reuse their dominant composition family, changed-region layout, coverage pattern, edge language, craft rhythm, marks or overall visual solution. Changing only the colors is a failed distinction.`
    : '';
  const surfaceRecolorPriority = mode === 'master' && /材质边界/.test(`${styleDirective}\n${dna}`)
    ? `\nMATERIAL IS AN EDITABLE-SURFACE BOUNDARY ONLY: trust the designer's manual material selection. Segment the existing LEFT OUTER shoe by its real panel and material boundaries. Material determines how the already-decided design is rendered on each surface; it never chooses the style, palette, composition or expression. Preserve grain, pores, perforations, stitching, reflectance, seams and geometry. Any non-metal rubber, silicone, TPU, plastic or synthetic structural cage/overlay over mesh is a primary editable solid surface and must visibly connect with the overall design; never leave the entire cage neutral while designing only the mesh or lower band. The complete central midfoot backing visible between and behind original stripes is editable; perforated closed leather, synthetic leather or textile is not protected open mesh merely because holes are visible. On true open mesh, engineered mesh, Flyknit or open knit, place localized treatment on real fibers or solid backing and keep openings transparent. Split every crossing color field, brushstroke or graphic at physical gaps, then continue it in registration on the next material surface; never fill a void or bridge pigment across a gap. Leather, suede, textile and other non-metal surfaces may be recolored. The broad midsole sidewall / cupsole side band and its non-metal embossed Logo are explicitly editable. Do not recolor metal Logo hardware, the bottom ground-contact outsole or tread, tongue, collar edge, lining or medial main panels.`
    : '';
  const noGraphicPriority = mode === 'master' && /图形数量=0/.test(`${styleDirective}\n${dna}`)
    ? `\nZERO-GRAPHIC LOCK — FINAL CREATIVE PRIORITY: use no flowers, text, letters, numbers, symbols, stickers, speckles, splashes, graffiti, illustration or hand-drawn motifs. Complete the design only through the assigned color fields, exact panel boundaries, negative space, material finish, one structural path or one gradient flow. Do not add decorative marks to make the result look more designed.`
    : '';
  const batchSurfaceFocus = mode === 'master'
    ? `\nCONNECTED SOLID-SURFACE CANVAS — FINAL LOCATION PRIORITY: design the long broad midsole/cupsole side band below the upper and above the bottom ground-contact outsole; the designer calls this exact band “鞋帮”. Apply a clearly visible color field, gradient, painted graphic or surface expression across a substantial portion of it. If a non-metal rubber, silicone, TPU, plastic or synthetic structural cage/overlay sits over mesh, its complete solid surface is also a required primary canvas. Join the cage and lower side band through one composition: either continue the adjacent/lower design onto the cage, or make the cage the main design and continue its palette, path or graphic onto the side band and another solid panel. Do not leave the whole cage beige, white, black or otherwise neutral while surrounding surfaces carry the design. Also recognize upper-side Logo/wordmarks, original stripe brand elements, the complete central midfoot backing visible between and behind them, surrounding overlays and outer forefoot/rear-quarter panels as separate editable surfaces. The central backing may join the design on its real material while holes and physical gaps remain open. Zones may deliberately use different colors and expressions while still reading as one shoe-wide design. Preserve every cage strip, opening, shape, word, stripe count, arrangement, perforation, seam, stitch, overlap and Logo relief. Metal Logo hardware is the only Logo recolor exception. Keep only the bottom ground-contact outsole and tread unchanged.`
    : '';
  const upperLogoRequired = mode === 'master'
    ? `\nCONNECTED SIDE BAND, SOLID CAGE AND OUTER BRANDING REQUIRED — FIRST VISIBLE ACTION: the single supplied image ORIGINAL_LEFT_OUTER is the immutable physical LEFT OUTER canvas; never mirror it and never substitute a right-side view. First locate and visibly design the long midsole/cupsole side band directly below the upper and above the bottom ground-contact outsole; the designer calls this “鞋帮”. Then locate any non-metal rubber, silicone, TPU, plastic or synthetic structural cage/overlay over mesh. If present, the complete cage must visibly participate as a primary canvas and connect to the side band or an adjacent solid panel; changing only the mesh, side band or tiny cage accents is incomplete. Continue one registered design across its real solid surfaces, or let it lead and extend the same palette/path/graphic downward. Then locate every non-metal outer Logo, wordmark, stripe element and the complete central backing between/behind structural elements. Each region may receive its own color or expression while belonging to one holistic composition. Preserve exact lettering, cage geometry, strip count, openings, overlaps, perforations, proportions, direction and relief. Keep holes and material gaps open and split/continue graphics across them without painting the void. Metal Logo hardware is the only Logo recolor exception. Preserve only the bottom ground-contact outsole and tread color.`
    : '';
  const topViewTransferPriority = mode === 'view' && target === 'pair_top'
    ? `\nTOP-VIEW DESIGN TRANSFER — NON-EMPTY RESULT REQUIRED: “minimal in-place edit” applies to geometry and protected regions only; it does NOT permit leaving every editable top-visible outer surface unchanged. ORIGINAL_PAIR_TOP supplies the exact camera, pose and shoe structure. DESIGN_MASTER supplies the mandatory approved appearance. On each physical shoe, identify and edit every visible continuation of the approved outer-upper design, including the lateral top rim, lateral vamp/quarter edge, outer eyestay, approved toe upper, approved exterior heel, visible midsole-sidewall edge and complete laces. Reproject the same physical design state under the overhead perspective and mirror it anatomically onto the right shoe. If a detailed side motif is fully occluded, keep that motif hidden but transfer its approved color field, finish or boundary continuation onto the visible portion of the same physical panel. The output must contain clear, visible design evidence on BOTH shoes and must not look like the untouched overhead original. Keep medial main panels, tongues, collar edges, lining, bottom ground-contact outsoles and tread unchanged.`
    : '';
  if (mode === 'master')
    return `${upperLogoRequired}${batchSurfaceFocus}\n${identity}${exclusions}\nFRESH IDEATION MANDATE: create one new holistic outer-side design by following the automatic design sequence exactly once. Preserve the uploaded structure and protected areas. The palette must come from the uploaded shoe's base color and strengthen the assigned style and meaning. Use the selected expression method only after the design is decided. Do not normalize the result into a small set of parent DNA templates. Create exactly one LEFT OUTER master image by editing the single supplied ORIGINAL_LEFT_OUTER canvas. The returned draft must remain that exact uploaded left-outer camera view. Inner main panels and the bottom ground-contact outsole/tread remain original.\n${targetViewContract(target, mode)}\n${masterHardRules}${surfaceRecolorPriority}${noGraphicPriority}`;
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
