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
- Do not design, recolor or decorate the tongue, shoe interior or outsole.
- Left and right outer-side designs must be symmetrical mappings of the same design state.
- The toe may be recolored.
- Keep the logo recognizable. It may be recolored and enlarged moderately, without changing its identity.
- Respect every original material: textile shows fiber absorption and soft bleed; leather shows surface pigment and visible paint edges; TPU, rubber and foam each retain their own reflectance and texture.
- Design mainly through color regrouping, spray color, hand-drawn marks and original pop-culture-inspired symbols. Do not copy protected branded artwork or characters.
- Photorealistic studio product visualization, neutral dark-gray background, no people, no extra shoes, no captions, no labels, no watermark.
`;

function buildPrompt(mode: string, theme: string, dna: string, angle: string, instruction: string) {
  const identity = `Independent design theme: "${theme}". Design DNA: ${dna}.`;
  if (mode === 'master') return `${identity}\nCreate one finished ${angle} product-design image using all five uploaded photos as references for the same original shoe. The output must clearly show the chosen outer side and become the immutable Design Master for all later views. Make the theme visually distinctive and production-feasible.\n${hardRules}`;
  if (mode === 'view') return `${identity}\nThe FIRST input is the approved Design Master. The SECOND input is the original shoe photographed from the requested target angle. Create exactly the ${angle} view of the same approved design. Transfer the identical color boundaries, logo treatment, symbols, hand-drawn marks and material response from the Design Master. This is a camera-angle translation, not a new design.\n${hardRules}`;
  return `${identity}\nThe FIRST input is the current approved design at the ${angle} angle. Modify only this image according to the designer's request: ${instruction}. Keep everything not explicitly requested unchanged.\n${hardRules}`;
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
    const dna = String(incoming.get('dna') || '').slice(0, 500);
    const angle = String(incoming.get('angle') || '右外侧').slice(0, 40);
    const instruction = String(incoming.get('instruction') || '').slice(0, 1200);
    const outbound = new FormData();
    outbound.append('model', config.model);
    outbound.append('prompt', buildPrompt(mode, theme, dna, angle, instruction));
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
