function chatEndpoint(baseUrl: string) {
  const clean = baseUrl
    .trim()
    .replace(/\/+$/, '')
    .replace(/\/images\/edits$/i, '')
    .replace(/\/v1$/i, '');
  return `${clean}/v1/chat/completions`;
}

function bytesToBase64(bytes: Uint8Array) {
  let binary = '';
  for (let offset = 0; offset < bytes.length; offset += 0x8000)
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
  return btoa(binary);
}

async function imagePart(file: File) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  return {
    type: 'image_url',
    image_url: {
      url: `data:${file.type || 'image/png'};base64,${bytesToBase64(bytes)}`,
      detail: 'high',
    },
  };
}

function parseReview(content: string) {
  const fenced = content.match(/```(?:json)?\s*([\s\S]*?)```/i)?.[1] || content;
  const start = fenced.indexOf('{'),
    end = fenced.lastIndexOf('}');
  if (start < 0 || end <= start)
    throw new Error('审稿模型没有返回可解析结果。');
  const data = JSON.parse(fenced.slice(start, end + 1)) as {
    passed?: boolean;
    score?: number;
    issues?: unknown;
    summary?: unknown;
  };
  return {
    passed: data.passed === true,
    score: Math.max(0, Math.min(100, Number(data.score || 0))),
    issues: Array.isArray(data.issues)
      ? data.issues.map(String).slice(0, 8)
      : [],
    summary: String(data.summary || '').slice(0, 300),
  };
}

export async function POST(request: Request) {
  try {
    const incoming = await request.formData();
    const baseUrl = String(incoming.get('relayBaseUrl') || '').trim();
    const apiKey = String(incoming.get('relayApiKey') || '').trim();
    const model = String(
      incoming.get('relayReviewModel') ||
        incoming.get('relayTextModel') ||
        'gpt-4.1-mini',
    ).trim();
    const angle = String(incoming.get('angle') || '').slice(0, 40);
    if (!baseUrl || !apiKey)
      return Response.json(
        { error: '请先配置视觉审稿模型。' },
        { status: 400 },
      );
    if (!/^https:\/\//i.test(baseUrl))
      return Response.json(
        { error: '视觉审稿需要 https 中转站地址。' },
        { status: 400 },
      );
    const endpoint = new URL(chatEndpoint(baseUrl));
    if (
      endpoint.username ||
      endpoint.password ||
      /^(localhost|127\.|0\.|10\.|192\.168\.|169\.254\.|\[?::1\]?)/i.test(
        endpoint.hostname,
      )
    )
      return Response.json(
        { error: '该中转站地址不能从线上网站访问。' },
        { status: 400 },
      );
    const images = incoming
      .getAll('images')
      .filter((value): value is File => value instanceof File)
      .slice(0, 4);
    if (images.length < 2)
      return Response.json(
        { error: '审稿至少需要设计图和对应原鞋图。' },
        { status: 400 },
      );
    const criteria = `Review a footwear customization image against its references. Input 1 is the generated candidate. Input 2 is the authoritative original photo for target view "${angle}". Later inputs are approved sibling design views.
Fail the image if ANY condition is violated:
1. It must reproduce the target original's shoe count, handedness, lateral/medial side, camera, pose, crop, silhouette, sole, panels, seams, materials and pure white background.
2. New design is allowed only on OUTER/LATERAL side panels; tongue, lining/interior, outsole and inner/medial side stay original. Toe color may continue only for coherence.
3. Right outer means the physical RIGHT shoe's little-toe/lateral side, never the medial arch side and never another left shoe.
4. Left/right outer designs must be the exact same bilateral design state: same palette ratios, boundaries, marks, symbols, logo treatment and material response, mirrored onto the real opposite shoe.
5. For 45°, there must be exactly two individual shoes: designed right outer visible plus protected left inner visible, matching the uploaded pair pose.
6. No material substitution, shoe redesign, colored background, text, watermark, extra object or extra shoe.
Return strict JSON only: {"passed":boolean,"score":0-100,"issues":["specific correction instructions"],"summary":"short Chinese review"}. passed may be true only at score 90 or above with no hard-rule issue.`;
    const parts: Array<Record<string, unknown>> = [
      { type: 'text', text: criteria },
    ];
    for (const image of images) parts.push(await imagePart(image));
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model,
        temperature: 0.1,
        messages: [{ role: 'user', content: parts }],
      }),
    });
    const result = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
      error?: { message?: string };
    };
    if (!response.ok)
      return Response.json(
        { error: result.error?.message || '视觉审稿调用失败。' },
        { status: response.status },
      );
    return Response.json(
      parseReview(result.choices?.[0]?.message?.content || ''),
    );
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : '视觉审稿处理失败。' },
      { status: 500 },
    );
  }
}
