import { libraryDb, libraryAssets, parseList } from '@/lib/library-db';
import { requireInternalAdmin } from '@/lib/internal-auth';
import { analysisConfig, analysisPrompt, requestDesignDNA } from '@/lib/design-dna';

const TIMEOUT_MS = 150_000;
type Intake = { entry_id: string; mode: 'paired' | 'design_only'; original_keys: string; design_keys: string; source_note: string; status: string };

export async function POST(request: Request) {
  const auth = await requireInternalAdmin(request);
  if (auth.response) return auth.response;
  let body: { entryId?: string; relayBaseUrl?: string; relayApiKey?: string; analysisModel?: string };
  try {
    const parsed = await request.json();
    if (!parsed || typeof parsed !== 'object' || Object.values(parsed).some((v) => typeof v !== 'string')) throw new Error('invalid');
    body = parsed;
  } catch { return Response.json({ error: '请求内容不完整。' }, { status: 400 }); }
  const entryId = String(body.entryId || '').slice(0, 120);
  const db = libraryDb();
  const intake = await db.prepare('SELECT * FROM design_reference_intakes WHERE entry_id = ?').bind(entryId).first<Intake>();
  if (!intake) return Response.json({ error: '未找到照片记录，请先上传照片。' }, { status: 404 });
  if (intake.status === 'completed') return Response.json({ ok: true, entryId, alreadyCompleted: true });
  const token = crypto.randomUUID(), now = new Date().toISOString();
  const staleBefore = new Date(Date.now() - TIMEOUT_MS - 30_000).toISOString();
  const claim = await db.prepare("UPDATE design_reference_intakes SET status='analyzing', analysis_token=?, analysis_error='', updated_at=? WHERE entry_id=? AND status!='completed' AND (status!='analyzing' OR updated_at<?)")
    .bind(token, now, entryId, staleBefore).run();
  if (!claim.meta.changes) return Response.json({ error: '这组照片正在解构，请稍后查看；超过 3 分钟未完成可重试。' }, { status: 409 });
  let config;
  try {
    config = analysisConfig({ baseUrl: body.relayBaseUrl, apiKey: body.relayApiKey, model: body.analysisModel }, {
      baseUrl: process.env.OPENAI_BASE_URL, apiKey: process.env.OPENAI_API_KEY, model: process.env.OPENAI_ANALYSIS_MODEL,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : '照片解构配置不完整。';
    await db.prepare("UPDATE design_reference_intakes SET status='failed', analysis_error=?, updated_at=? WHERE entry_id=? AND analysis_token=?").bind(message, now, entryId, token).run();
    return Response.json({ error: message }, { status: 400 });
  }
  // Keep the HTTP response alive while the relay processes images. No credentials are persisted.
  const abort = new AbortController();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let closed = false;
      const send = (event: unknown) => { if (!closed) { try { controller.enqueue(new TextEncoder().encode(JSON.stringify(event) + '\n')); } catch { closed = true; } } };
      const timeout = setTimeout(() => abort.abort(), TIMEOUT_MS);
      const heartbeat = setInterval(() => send({ stage: 'analyzing', message: '正在对比照片并提取设计 DNA…' }), 10_000);
      try {
        send({ stage: 'analyzing', message: '照片已保存，正在分析设计边界和可复用模式…' });
        const ruleRows = await db.prepare("SELECT name, summary FROM design_library_entries WHERE category='rule' AND status='active' ORDER BY updated_at DESC").all<{ name: string; summary: string }>();
        const content: unknown[] = [{ type: 'text', text: analysisPrompt(intake.mode, intake.source_note, ruleRows.results.map((r) => `${r.name}：${r.summary}`)) }];
        let total = 0;
        for (const [label, keys] of [['原鞋', parseList(intake.original_keys)], [intake.mode === 'paired' ? '设计成品' : '跨品类灵感', parseList(intake.design_keys)]] as const) {
          let index = 0;
          for (const key of keys) {
            if (abort.signal.aborted) throw new Error('analysis_timeout');
            const image = await libraryAssets().get(key);
            if (!image) throw new Error('部分参考照片已不存在，请重新上传这一组。');
            total += image.size;
            if (total > 18 * 1024 * 1024) throw new Error('这组历史照片过大，请重新上传，系统将自动压缩用于分析的照片。');
            const bytes = new Uint8Array(await image.arrayBuffer());
            let binary = '';
            for (let pos = 0; pos < bytes.length; pos += 8192) binary += String.fromCharCode(...bytes.subarray(pos, pos + 8192));
            content.push({ type: 'text', text: `${label}照片 ${++index}（序号不表示相同角度）` }, { type: 'image_url', image_url: { url: `data:${image.httpMetadata?.contentType || 'image/jpeg'};base64,${btoa(binary)}`, detail: 'high' } });
          }
        }
        const dna = await requestDesignDNA(config, content, intake.mode, abort.signal);
        const finished = new Date().toISOString();
        // Both the usable entry and its analysis record commit together; a newer retry wins.
        const results = await db.batch([
          db.prepare(`UPDATE design_library_entries SET status='active', summary=?, emotion=?, palette=?, composition=?, techniques=?, culture_elements=?, material_fit=?, design_dna=?, updated_at=? WHERE id=? AND EXISTS (SELECT 1 FROM design_reference_intakes WHERE entry_id=? AND analysis_token=? AND status='analyzing')`)
            .bind(dna.summary, JSON.stringify(dna.emotion), JSON.stringify(dna.designDna.colors.map(color => `${color.name} ${color.percent}%`)), dna.designDna.expression, JSON.stringify(dna.techniques), JSON.stringify(dna.cultureElements), JSON.stringify(dna.materialFit), JSON.stringify(dna.designDna), finished, entryId, entryId, token),
          db.prepare("UPDATE design_reference_intakes SET status='completed', analysis_json=?, analysis_error='', updated_at=? WHERE entry_id=? AND analysis_token=? AND status='analyzing'")
            .bind(JSON.stringify(dna), finished, entryId, token),
        ]);
        if (!results[0].meta.changes || !results[1].meta.changes) throw new Error('这组记录已被删除或由另一请求接管，请刷新设计库查看。');
        send({ ok: true, stage: 'completed', entryId, message: '自动解构完成，完整跨品类 DNA 已写入并启用。' });
      } catch (error) {
        const message = abort.signal.aborted ? '照片解构超过 150 秒或连接已中断，照片已保留，请点击重试解构。' : error instanceof Error ? error.message : '照片解构失败，请重试。';
        try { await db.prepare("UPDATE design_reference_intakes SET status='failed', analysis_error=?, updated_at=? WHERE entry_id=? AND analysis_token=? AND status='analyzing'")
          .bind(message, new Date().toISOString(), entryId, token).run(); } catch { /* retry remains available after the lease expires */ }
        send({ error: message, stage: 'failed', entryId });
      } finally {
        clearTimeout(timeout); clearInterval(heartbeat);
        if (!closed) { try { controller.close(); } catch { /* client disconnected */ } }
      }
    },
    cancel() { abort.abort(); },
  });
  return new Response(stream, { headers: { 'content-type': 'application/x-ndjson; charset=utf-8', 'cache-control': 'no-store', 'x-accel-buffering': 'no' } });
}
