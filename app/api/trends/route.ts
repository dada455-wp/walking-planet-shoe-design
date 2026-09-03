import { libraryDb, parseList } from '@/lib/library-db';

const sources = [
  { name: 'Pinterest Predicts / Newsroom', url: 'https://newsroom.pinterest.com/en-gb/news/pinterest-predicts-nonconformity-self-preservation-and-escapism-drive-21-trends-for-2026/' },
  { name: 'Pinterest monthly trends', url: 'https://create.pinterest.com/en-us/creators/trends/' },
  { name: 'Pantone trend reports', url: 'https://www.pantone.com/articles' },
  { name: 'Google Trending Now RSS', url: 'https://trends.google.com/trending/rss?geo=US' },
] as const;

function textEndpoint(baseUrl: string) {
  const clean = baseUrl.trim().replace(/\/+$/, '').replace(/\/images\/edits$/i, '').replace(/\/v1$/i, '');
  return `${clean}/v1/chat/completions`;
}
function cleanSource(raw: string) {
  return raw.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ').replace(/\s+/g, ' ').trim().slice(0, 7000);
}
function extractJson(content: string) {
  const fenced = content.match(/```(?:json)?\s*([\s\S]*?)```/i)?.[1] || content;
  const start = fenced.indexOf('['), end = fenced.lastIndexOf(']');
  if (start < 0 || end <= start) throw new Error('趋势模型没有返回可解析的数据。');
  return JSON.parse(fenced.slice(start, end + 1)) as Array<Record<string, unknown>>;
}

export async function GET() {
  const row = await libraryDb().prepare('SELECT value, updated_at FROM library_meta WHERE key = ?').bind('last_daily_trend_refresh').first<{ value: string; updated_at: string }>();
  return Response.json({ lastRefresh: row?.value || null, updatedAt: row?.updated_at || null, sources });
}

export async function POST(request: Request) {
  try {
    const body = await request.json() as { baseUrl?: string; apiKey?: string; textModel?: string; force?: boolean };
    const baseUrl = String(body.baseUrl || '').trim(), apiKey = String(body.apiKey || '').trim(), textModel = String(body.textModel || 'gpt-4.1-mini').trim();
    if (!baseUrl || !apiKey) return Response.json({ error: '请先配置中转站后再更新趋势。' }, { status: 400 });
    if (!/^https:\/\//i.test(baseUrl)) return Response.json({ error: '趋势更新需要 https 中转站地址。' }, { status: 400 });
    const relayUrl = new URL(textEndpoint(baseUrl));
    if (relayUrl.username || relayUrl.password || /^(localhost|127\.|0\.|10\.|192\.168\.|169\.254\.|\[?::1\]?)/i.test(relayUrl.hostname)) return Response.json({ error: '该中转站地址不能从线上网站访问。' }, { status: 400 });
    const today = new Date().toISOString().slice(0, 10), db = libraryDb();
    const previous = await db.prepare('SELECT value FROM library_meta WHERE key = ?').bind('last_daily_trend_refresh').first<{ value: string }>();
    if (!body.force && previous?.value === today) return Response.json({ updated: false, reason: 'today-complete', date: today });

    const gathered = await Promise.all(sources.map(async (source) => {
      try { const response = await fetch(source.url, { headers: { 'user-agent': 'WalkingPlanetTrendLibrary/1.0' } }); return response.ok ? `${source.name}\n${cleanSource(await response.text())}` : ''; }
      catch { return ''; }
    }));
    const evidence = gathered.filter(Boolean).join('\n\n--- SOURCE ---\n\n');
    if (!evidence) return Response.json({ error: '当前未能读取趋势来源，请稍后重试。' }, { status: 502 });
    const prompt = `你是鞋类定制设计趋势研究员。今天是 ${today}。只依据下面附带的来源文本，提取 4-8 个适合手工鞋面定制的最新趋势信号。不要复制品牌成品、受版权保护角色、商标或具体艺术作品；文化趋势必须转译为原创的色彩关系、抽象符号、情绪、构图和可制作工艺。返回严格 JSON 数组，不要 Markdown。每项字段：name（中文短名称）、category（只能 trend 或 culture）、summary、emotion（字符串数组）、palette（字符串数组）、composition、techniques（字符串数组，只能以喷绘/手绘/遮罩分色等可执行方式为主）、cultureElements（字符串数组）、materialFit（字符串数组）、creativeRisk（0-1）、trendScore（0-10）、sourceUrl（必须选自来源 URL）。\n\n来源：\n${evidence}`;
    const response = await fetch(relayUrl, { method: 'POST', headers: { Authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' }, body: JSON.stringify({ model: textModel, temperature: 0.9, messages: [{ role: 'system', content: '输出可追溯、可制作、非侵权的鞋类趋势结构化数据。' }, { role: 'user', content: prompt }] }) });
    const result = await response.json() as { choices?: Array<{ message?: { content?: string } }>; error?: { message?: string } };
    if (!response.ok) return Response.json({ error: result.error?.message || '趋势分析模型调用失败。' }, { status: response.status });
    const parsed = extractJson(result.choices?.[0]?.message?.content || '').slice(0, 8), now = new Date().toISOString();
    const sql = `INSERT INTO design_library_entries (id,name,category,source_type,status,summary,emotion,palette,composition,techniques,culture_elements,material_fit,creative_risk,trend_score,source_url,image_key,observed_at,created_at,updated_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
      ON CONFLICT(id) DO UPDATE SET name=excluded.name,summary=excluded.summary,emotion=excluded.emotion,palette=excluded.palette,composition=excluded.composition,techniques=excluded.techniques,culture_elements=excluded.culture_elements,material_fit=excluded.material_fit,creative_risk=excluded.creative_risk,trend_score=excluded.trend_score,source_url=excluded.source_url,observed_at=excluded.observed_at,updated_at=excluded.updated_at`;
    const inserts = parsed.map((item, index) => {
      const id = `daily-${today}-${index + 1}-${String(item.name || 'trend').replace(/\s+/g, '-').slice(0, 30)}`;
      return db.prepare(sql).bind(id, String(item.name || `趋势 ${index + 1}`).slice(0, 100), item.category === 'culture' ? 'culture' : 'trend', 'daily_research', 'draft', String(item.summary || '').slice(0, 1000), JSON.stringify(parseList(item.emotion)), JSON.stringify(parseList(item.palette)), String(item.composition || '').slice(0, 500), JSON.stringify(parseList(item.techniques)), JSON.stringify(parseList(item.cultureElements)), JSON.stringify(parseList(item.materialFit)), Math.max(0, Math.min(1, Number(item.creativeRisk || 0.5))), Math.max(0, Math.min(10, Number(item.trendScore || 0))), sources.some((source) => source.url === item.sourceUrl) ? String(item.sourceUrl) : sources[0].url, null, today, now, now);
    });
    const meta = db.prepare(`INSERT INTO library_meta (key,value,updated_at) VALUES (?,?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_at=excluded.updated_at`).bind('last_daily_trend_refresh', today, now);
    await db.batch([...inserts, meta]);
    return Response.json({ updated: true, date: today, count: inserts.length });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : '每日趋势更新失败。' }, { status: 500 });
  }
}
