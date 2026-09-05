import { requireInternalUser } from '@/lib/internal-auth';

const DEFAULT_MODEL = 'gpt-image-2';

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
- This is a controlled paint-over of the uploaded original product photos, not a new shoe render. Preserve the exact shoe silhouette, camera angle, crop, perspective, shoe count, sole, panels, seams, proportions, construction, material texture and lighting from the authoritative target photo.
- Apply new colors, spray paint, drawings and symbols ONLY to the left and right OUTER side panels. The shoelaces are the only separate exception described below.
- Numbers, letters, dates, model codes and typographic marks are not default decoration. Use them only when the Design DNA explicitly selects the “图形编码” symbol family. For every other symbol family, create non-numeric cultural abstractions and never add arbitrary text or numbers.
- Symbols are optional, not a mandatory ingredient. When the Design DNA says “本款不使用任何符号”, create a complete design using only color relationships, material boundaries, spray treatment, composition and negative space; add no icons, marks, numbers, letters, text or totems.
- When the Design DNA does select a symbol, its cultural source, visual style and stated meaning must form one coherent concept. Use only the minimum symbol treatment needed to support that story; never paste a decorative motif onto an unrelated colorway.
- Express the stated meaning value through the whole composition, not through explanatory text printed on the shoe. Audience profiles guide color intensity, detail density, refinement and wearing context only; never print demographic labels and never rely on gender stereotypes.
- The INNER side must retain the original shoe colors and appearance, including the inner-side toe edge. Do not place artwork, symbols, spray patterns or new panel colors on the inner side.
- The tongue and all shoe interior/lining colors must remain exactly identical to the uploaded original shoe. Never recolor, decorate or restyle them.
- Do not design, recolor or decorate the outsole. Preserve every protected area exactly.
- Left and right outer-side designs must be bilateral mirrored mappings of the same design state, but they are two different physical shoes with opposite handedness and viewing direction.
- Never output the left shoe again when a RIGHT OUTER view is requested. Use the uploaded right-outer reference as the authoritative shoe body, silhouette, handedness, orientation and logo reference.
- Do not create the right view by copying the left raster unchanged. Do not blindly flip the finished left image. Reconstruct the design on the actual right shoe so the design placement mirrors across the pair while logos, construction details and material behavior remain correct and recognizable.
- The FRONT-FACING toe, front bumper and central/top toe box are protected wear zones and must keep the uploaded original color. They are frequently scuffed in use and must never be recolored, sprayed, drawn on or covered.
- Only a narrow LATERAL edge of the toe panel visible from an outer-side view may receive color when required to complete the side composition. That color must stop before the front-facing and central/top toe areas; never wrap the design across the front of the shoe.
- Shoelaces may be recolored to support the design, but every visible part of the same lace must use one continuous, complete and consistent treatment from the first eyelet through all crossings to both lace ends. Never recolor only some lace segments. Preserve the original lace construction, weave, thickness and routing, and use the same approved lace color in every view.
- Keep the logo recognizable. It may be recolored and enlarged moderately, without changing its identity.
- Respect every original material: textile shows fiber absorption and soft bleed; leather shows surface pigment and visible paint edges; TPU, rubber and foam each retain their own reflectance and texture.
- Mesh and flyknit areas are protected base material: keep their overall original color. Never spray-recolor, flood-fill or cover an entire mesh panel because it is difficult to paint cleanly in production. Build the main color composition on paintable leather, synthetic leather and TPU panels instead.
- Design mainly through color regrouping, spray color, hand-drawn marks and original pop-culture-inspired symbols. Do not copy protected branded artwork or characters.
- Keep the original clean PURE WHITE background (#FFFFFF) in every image. Never recolor, tint, replace or decorate the background. No environment, gradient, props, people, extra shoes, captions, labels or watermark.
`;

function angleContract(angle: string) {
  if (/左内侧/.test(angle))
    return `TARGET VIEW CONTRACT — LEFT INNER / LEFT MEDIAL:
- Output exactly the physical LEFT shoe inner/medial view shown in the SECOND input, preserving direction, crop, structure, materials and lighting.
- Do NOT transfer outer-side panels, artwork, symbols, spray patterns or new side-panel colors onto this inner side. The inner side must remain the uploaded original shoe.
- Only the globally approved full-shoelace color may change. If a narrow already-approved outer lateral toe edge is genuinely visible, preserve only that natural edge; never invent an inner-side design.`;
  if (/右外侧/.test(angle))
    return `TARGET VIEW CONTRACT — RIGHT OUTER / RIGHT LATERAL:
- Output exactly the physical RIGHT shoe shown in the SECOND input, at the same direction, camera angle, crop and scale.
- The visible dominant side must be the RIGHT shoe's OUTER/LATERAL side (the little-toe side), never its inner/medial arch side. Do not label or reinterpret an inner-side view as outer-side.
- Transfer the LEFT master design as an exact bilateral mirror mapping: identical palette, color percentages, panel boundaries, mark count, symbol scale, logo treatment and material-specific finish. It must be the same design state, not a variation.
- Preserve the right shoe's real handed construction and correctly oriented recognizable logo. Never output another left shoe and never change leather into textile, textile into leather, or alter any material.`;
  if (/45/.test(angle))
    return `TARGET VIEW CONTRACT — TWO-SHOE 45-DEGREE PAIR:
- Output exactly TWO individual shoes forming one pair, arranged at the same 45-degree pose, overlap, crop and scale as the SECOND input. Never output one shoe, four shoes, or two pairs.
- The composition must clearly show the designed OUTER/LATERAL side of the RIGHT shoe and the protected INNER/MEDIAL side of the LEFT shoe.
- The visible right outer side carries the exact approved mirrored design. The visible left inner side, including its toe edge, remains identical to the uploaded original. No artwork or new side-panel color may appear on the left inner side.
- Preserve both shoes' handedness, materials, tongue, lining, sole, construction, lighting and pure white background from the pair reference. Apply the approved shoelace color completely and consistently to both shoes.`;
  if (/俯视/.test(angle))
    return `TARGET VIEW CONTRACT — TWO-SHOE TOP VIEW:
- Reproduce exactly TWO shoes in the uploaded top-view arrangement, direction, crop and perspective of the SECOND input.
- Tongues, all visible lining/interior, inner-side panels, the central/top toe box and the front-facing toe must remain pixel-faithful in color and material. Only narrow lateral edges of the approved outer-side design may naturally appear from above.
- Apply the approved shoelace color to the complete visible length of both shoes' laces; never leave alternating original-color segments.`;
  if (/后跟/.test(angle))
    return `TARGET VIEW CONTRACT — TWO-SHOE HEEL VIEW:
- Reproduce exactly TWO shoes in the uploaded heel-view arrangement, shoe count, direction, crop and perspective of the SECOND input.
- Preserve both heel constructions, seams, soles, materials and branding exactly. Show only a natural narrow edge of the approved outer-side design when it is genuinely visible; do not invent a heel graphic or recolor the heel center.`;
  return `TARGET VIEW CONTRACT — LEFT OUTER MASTER:
- Output exactly the physical LEFT shoe shown in the FIRST input, preserving its direction, camera, crop, structure and materials.
- The visible dominant side is the LEFT shoe's OUTER/LATERAL side (little-toe side). This is the single authoritative design master.`;
}

function buildPrompt(
  mode: string,
  theme: string,
  dna: string,
  angle: string,
  instruction: string,
  nonce: string,
  avoid: string,
) {
  const identity = `Independent design theme: "${theme}". Design DNA: ${dna}. Any content labeled "实时规则" inside the Design DNA is mandatory for this generation and overrides optional style choices, but never overrides the production hard rules below. Creative randomness token: ${nonce || 'fresh-request'}. The token is not visible content and must never appear as text in the image.`;
  const exclusions = avoid
    ? `\nPrevious designs to avoid repeating: ${avoid}. Do not reuse their palette placement, composition, marks or overall visual solution.`
    : '';
  if (mode === 'master')
    return `${identity}${exclusions}\nFRESH IDEATION MANDATE: treat this as a completely new creative task even when the uploaded shoe is identical to an earlier request. The requested style system must control composition language, mark behavior, density, rhythm and visual emotion—not merely palette. A different colorway alone is NOT a different style. Invent a new composition inside the supplied randomized DNA; do not fall back to a standard template, previous output, familiar color layout or repeated motif. High visual diversity is required, but every production rule remains mandatory.\nCreate one finished ${angle} product-design image using all five uploaded photos as references for the same original shoe. The FIRST input is the authoritative uploaded LEFT OUTER reference. The other four inputs are identity and material references only. Make the outer-side theme visually distinctive and production-feasible while preserving protected areas. Before returning, self-check handedness, lateral side, materials, protected areas and white background.\n${angleContract(angle)}\n${hardRules}`;
  if (mode === 'view')
    return `${identity}\nThe FIRST input is the approved LEFT OUTER Design Master. The SECOND input is the uploaded ORIGINAL photo at the requested target angle and is authoritative for the entire base image: shoe identity, shoe count, handedness, materials, camera, pose, crop, lighting and white background. Inputs after the second are approved sibling design views used only to enforce cross-view consistency. Paint the same immutable design state onto this target view; never independently redesign it. Before returning, compare against every reference and self-check the target-view contract.\n${angleContract(angle)}\n${hardRules}`;
  const repairLead =
    mode === 'repair'
      ? 'This is an automatic hard-rule correction after visual review. Correct every listed defect.'
      : 'This is an in-place designer revision.';
  return `${identity}\n${repairLead} The FIRST input is the current image at the ${angle} angle. The SECOND input is the uploaded ORIGINAL target-angle photo and must control shoe shape, material, handedness, camera, layout and background. Remaining inputs are approved sibling views and must control the unchanged design state. Modify ONLY the selected-angle image according to: ${instruction}. Keep every unrequested element unchanged. Do not create a new design or change other angles. Before returning, compare the result against all references.\n${angleContract(angle)}\n${hardRules}`;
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
    const images = incoming
      .getAll('images')
      .filter((value): value is File => value instanceof File);
    if (!images.length)
      return Response.json({ error: '没有收到参考图片。' }, { status: 400 });

    const mode = String(incoming.get('mode') || 'master');
    requestTag = String(incoming.get('requestTag') || crypto.randomUUID())
      .replace(/[^a-zA-Z0-9_-]/g, '')
      .slice(0, 80);
    const theme = String(incoming.get('theme') || '未命名主题').slice(0, 80);
    const dna = String(incoming.get('dna') || '');
    if (dna.length > 48000) return Response.json({ error: '当前启用的设计规则过多，请合并重复规则后重新设计。' }, { status: 400 });
    const angle = String(incoming.get('angle') || '右外侧').slice(0, 40);
    const instruction = String(incoming.get('instruction') || '').slice(
      0,
      1200,
    );
    const nonce = String(incoming.get('nonce') || '').slice(0, 160);
    const avoid = String(incoming.get('avoid') || '').slice(0, 1800);
    const outbound = new FormData();
    outbound.append('model', config.model);
    outbound.append(
      'prompt',
      buildPrompt(mode, theme, dna, angle, instruction, nonce, avoid),
    );
    outbound.append('quality', 'medium');
    outbound.append('size', '1536x1024');
    outbound.append('output_format', 'png');
    images
      .slice(0, 6)
      .forEach((file) =>
        outbound.append('image[]', file, file.name || 'reference.jpg'),
      );

    console.log(
      JSON.stringify({
        event: 'design_request_started',
        requestTag,
        mode,
        angle,
        imageCount: Math.min(images.length, 6),
      }),
    );
    const relayController = new AbortController();
    const relayTimeout = setTimeout(
      () => relayController.abort('relay_timeout'),
      8 * 60 * 1000,
    );
    let response: Response;
    try {
      response = await fetch(config.endpoint, {
        method: 'POST',
        headers: { Authorization: `Bearer ${config.apiKey}` },
        body: outbound,
        signal: relayController.signal,
      });
    } finally {
      clearTimeout(relayTimeout);
    }
    const raw = await response.text();
    let result: {
      data?: Array<{ b64_json?: string; url?: string }>;
      error?: { message?: string };
    } = {};
    try {
      result = JSON.parse(raw) as typeof result;
    } catch {
      if (!response.ok)
        return Response.json(
          {
            error: `中转站返回了非标准响应（HTTP ${response.status}）。`,
            requestTag,
          },
          { status: response.status },
        );
    }
    if (!response.ok)
      return Response.json(
        {
          error: result.error?.message || 'OpenAI 图片生成失败。',
          requestId: response.headers.get('x-request-id') || undefined,
          requestTag,
        },
        { status: response.status },
      );
    const first = result.data?.[0];
    if (!first?.b64_json && !first?.url)
      return Response.json(
        { error: 'OpenAI 没有返回图片。', requestTag },
        { status: 502 },
      );
    console.log(
      JSON.stringify({
        event: 'design_request_completed',
        requestTag,
        mode,
        angle,
        elapsedMs: Date.now() - startedAt,
      }),
    );
    return Response.json({
      image: first.b64_json
        ? `data:image/png;base64,${first.b64_json}`
        : first.url,
      model: config.model,
      mode: 'openai-compatible',
      requestTag,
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
          ? `任务 ${requestTag} 等待中转站超过 8 分钟，已停止等待；请点击对应设计的“重试”或“生成／继续”。`
          : error instanceof Error
            ? error.message
            : '生成请求处理失败。',
        requestTag,
      },
      { status: timedOut ? 504 : 500 },
    );
  }
}
