const DEFAULT_MODEL = 'gpt-image-2';

function getCompatibleConfig(overrides?: { baseUrl?: string; apiKey?: string; model?: string }) {
  const baseUrl = (overrides?.baseUrl || process.env.OPENAI_BASE_URL || '').trim().replace(/\/+$/, '');
  const apiKey = (overrides?.apiKey || process.env.OPENAI_API_KEY || '').trim();
  const model = (overrides?.model || process.env.OPENAI_IMAGE_MODEL || DEFAULT_MODEL).trim();
  const endpoint = /\/images\/edits$/i.test(baseUrl)
    ? baseUrl
    : /\/v1$/i.test(baseUrl)
      ? `${baseUrl}/images/edits`
      : `${baseUrl}/v1/images/edits`;
  return { baseUrl, apiKey, model, endpoint };
}

const hardRules = `
HARD PRODUCTION RULES — follow all of them:
- Preserve the exact shoe silhouette, sole, panels, seams, proportions and construction. Never redesign or deconstruct the shoe.
- Apply new colors, spray paint, drawings and symbols ONLY to the left and right OUTER side panels.
- The INNER side must retain the original shoe colors and appearance, except that a toe color visible from that view may continue naturally for design completeness. Do not place artwork, symbols, spray patterns or new panel colors on the inner side.
- The tongue and all shoe interior/lining colors must remain exactly identical to the uploaded original shoe. Never recolor, decorate or restyle them.
- Do not design, recolor or decorate the outsole. Preserve every protected area exactly.
- Left and right outer-side designs must be bilateral mirrored mappings of the same design state, but they are two different physical shoes with opposite handedness and viewing direction.
- Never output the left shoe again when a RIGHT OUTER view is requested. Use the uploaded right-outer reference as the authoritative shoe body, silhouette, handedness, orientation and logo reference.
- Do not create the right view by copying the left raster unchanged. Do not blindly flip the finished left image. Reconstruct the design on the actual right shoe so the design placement mirrors across the pair while logos, construction details and material behavior remain correct and recognizable.
- The toe may be recolored only when needed to make the overall outer-side design complete and coherent.
- Keep the logo recognizable. It may be recolored and enlarged moderately, without changing its identity.
- Respect every original material: textile shows fiber absorption and soft bleed; leather shows surface pigment and visible paint edges; TPU, rubber and foam each retain their own reflectance and texture.
- Design mainly through color regrouping, spray color, hand-drawn marks and original pop-culture-inspired symbols. Do not copy protected branded artwork or characters.
- Keep the original clean PURE WHITE background (#FFFFFF) in every image. Never recolor, tint, replace or decorate the background. No environment, gradient, props, people, extra shoes, captions, labels or watermark.
`;

function buildPrompt(mode: string, theme: string, dna: string, angle: string, instruction: string, nonce: string, avoid: string) {
  const identity = `Independent design theme: "${theme}". Design DNA: ${dna}. Creative randomness token: ${nonce || 'fresh-request'}. The token is not visible content and must never appear as text in the image.`;
  const exclusions = avoid ? `\nPrevious designs to avoid repeating: ${avoid}. Do not reuse their palette placement, composition, marks or overall visual solution.` : '';
  if (mode === 'master') return `${identity}${exclusions}\nFRESH IDEATION MANDATE: treat this as a completely new creative task even when the uploaded shoe is identical to an earlier request. Invent a new composition inside the supplied randomized DNA; do not fall back to a standard template, previous output, familiar color layout or repeated motif. High visual diversity is required, but every production rule remains mandatory.\nCreate one finished ${angle} product-design image using all five uploaded photos as references for the same original shoe. The FIRST input is the authoritative uploaded LEFT OUTER reference. Show that physical LEFT shoe with its OUTER side as the dominant large product view and preserve its original orientation. The result becomes the immutable Design Master for all later views. Make the outer-side theme visually distinctive and production-feasible while preserving protected areas.\n${hardRules}`;
  if (mode === 'view') return `${identity}\nThe FIRST input is the approved LEFT OUTER Design Master. The SECOND input is the uploaded original shoe photographed at the requested target angle and is authoritative for shoe identity and camera orientation. Create exactly the ${angle} view of the same approved design. For RIGHT OUTER, the result must visibly be the physical right shoe facing in the opposite direction from the left-outer master; rebuild the same design as a bilateral mirrored mapping on that right shoe, not as another left shoe and not as an unchanged duplicate. Transfer matching color boundaries, logo treatment, symbols, hand-drawn marks and material response while respecting the target shoe's handedness and keeping the logo correctly oriented and recognizable. This is an angle/handedness translation, not a new design.\n${hardRules}`;
  return `${identity}\nThe FIRST input is the current approved design at the ${angle} angle. Modify ONLY this selected-angle image according to the designer's request: ${instruction}. Keep the same pure white background. Keep every unrequested color, material, logo, boundary and design element unchanged. Do not add or remove design elements unless the instruction explicitly asks for it. Other angles and the overall design state must not change.\n${hardRules}`;
}

export async function GET() {
  const config = getCompatibleConfig();
  return Response.json({ configured: Boolean(config.baseUrl && config.apiKey), mode: 'openai-compatible', model: config.model });
}

export async function POST(request: Request) {
  try {
    const incoming = await request.formData();
    const config = getCompatibleConfig({ baseUrl: String(incoming.get('relayBaseUrl') || ''), apiKey: String(incoming.get('relayApiKey') || ''), model: String(incoming.get('relayModel') || '') });
    if (!config.baseUrl || !config.apiKey) return Response.json({ error: '请先打开网站顶部的“中转站设置”。' }, { status: 503 });
    if (!/^https:\/\//i.test(config.baseUrl)) return Response.json({ error: '线上中转站必须使用完整的 https 地址。' }, { status: 400 });
    const relayUrl = new URL(config.endpoint);
    if (relayUrl.username || relayUrl.password || /^(localhost|127\.|0\.|10\.|192\.168\.|169\.254\.|\[?::1\]?)/i.test(relayUrl.hostname)) return Response.json({ error: '该中转站地址不能从线上网站访问。' }, { status: 400 });
    const images = incoming.getAll('images').filter((value): value is File => value instanceof File);
    if (!images.length) return Response.json({ error: '没有收到参考图片。' }, { status: 400 });

    const mode = String(incoming.get('mode') || 'master');
    const theme = String(incoming.get('theme') || '未命名主题').slice(0, 80);
    const dna = String(incoming.get('dna') || '').slice(0, 1800);
    const angle = String(incoming.get('angle') || '右外侧').slice(0, 40);
    const instruction = String(incoming.get('instruction') || '').slice(0, 1200);
    const nonce = String(incoming.get('nonce') || '').slice(0, 160);
    const avoid = String(incoming.get('avoid') || '').slice(0, 1800);
    const outbound = new FormData();
    outbound.append('model', config.model);
    outbound.append('prompt', buildPrompt(mode, theme, dna, angle, instruction, nonce, avoid));
    outbound.append('quality', 'medium');
    outbound.append('size', '1536x1024');
    outbound.append('output_format', 'png');
    images.slice(0, 6).forEach((file) => outbound.append('image[]', file, file.name || 'reference.jpg'));

    const response = await fetch(config.endpoint, { method: 'POST', headers: { Authorization: `Bearer ${config.apiKey}` }, body: outbound });
    const result = await response.json() as { data?: Array<{ b64_json?: string; url?: string }>; error?: { message?: string } };
    if (!response.ok) return Response.json({ error: result.error?.message || 'OpenAI 图片生成失败。', requestId: response.headers.get('x-request-id') || undefined }, { status: response.status });
    const first = result.data?.[0];
    if (!first?.b64_json && !first?.url) return Response.json({ error: 'OpenAI 没有返回图片。' }, { status: 502 });
    return Response.json({ image: first.b64_json ? `data:image/png;base64,${first.b64_json}` : first.url, model: config.model, mode: 'openai-compatible' });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : '生成请求处理失败。' }, { status: 500 });
  }
}
