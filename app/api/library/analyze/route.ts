import { libraryDb } from '@/lib/library-db';
import { requireInternalAdmin } from '@/lib/internal-auth';
import { projectDesignDNA, type PhotoSignals } from '@/lib/design-dna';

type Intake = { entry_id: string; name: string; mode: 'paired' | 'design_only'; source_note: string; status: string; analysis_json: string };

function validPhotoSignals(value: unknown): value is PhotoSignals {
  if (!value || typeof value !== 'object') return false;
  const signals = value as Partial<PhotoSignals>;
  const validGroup = (group: unknown) => {
    if (!group || typeof group !== 'object') return false;
    const typed = group as PhotoSignals['design'];
    return Array.isArray(typed.colors) && typed.colors.length > 0
      && typed.colors.every((color) => color && typeof color.hex === 'string' && Number.isFinite(color.percent))
      && Number.isFinite(typed.brightness) && Number.isFinite(typed.saturation) && Number.isFinite(typed.contrast)
      && Array.isArray(typed.regions) && typed.regions.length === 6
      && typed.regions.every((region) => region && typeof region.region === 'string' && Array.isArray(region.colors) && Number.isFinite(region.coverage) && Number.isFinite(region.edgeDensity)
        && region.technique && [region.technique.gradient, region.technique.hardMask, region.technique.distress, region.technique.speckle, region.technique.brush].every(score => Number.isFinite(score) && score >= 0 && score <= 1)
        && ['horizontal', 'vertical', 'mixed'].includes(region.technique.direction))
      && Boolean(typed.silhouette && typeof typed.silhouette.candidate === 'string' && Number.isFinite(typed.silhouette.aspectRatio));
  };
  return validGroup(signals.design) && (signals.original === undefined || validGroup(signals.original));
}

export async function POST(request: Request) {
  const auth = await requireInternalAdmin(request);
  if (auth.response) return auth.response;
  let body: { entryId: string; photoSignals: PhotoSignals };
  try {
    const parsed = await request.json() as Record<string, unknown> | null;
    if (!parsed || typeof parsed.entryId !== 'string' || !validPhotoSignals(parsed.photoSignals)) throw new Error('invalid');
    body = { entryId: parsed.entryId, photoSignals: parsed.photoSignals };
  } catch {
    return Response.json({ error: '请刷新网站后重试解构；项目需要先读取已保存照片的颜色结构。照片已保留。' }, { status: 400 });
  }
  const entryId = body.entryId.slice(0, 120);
  const db = libraryDb();
  const intake = await db.prepare('SELECT * FROM design_reference_intakes WHERE entry_id = ?').bind(entryId).first<Intake>();
  if (!intake) return Response.json({ error: '未找到照片记录，请先上传照片。' }, { status: 404 });
  let existingVersion = 0;
  try { existingVersion = JSON.parse(intake.analysis_json || '{}').version || 0; } catch { /* upgrade malformed legacy analysis */ }
  if (intake.status === 'completed' && existingVersion >= 3) return Response.json({ ok: true, entryId, alreadyCompleted: true });

  const token = crypto.randomUUID(), now = new Date().toISOString();
  const staleBefore = new Date(Date.now() - 180_000).toISOString();
  const claim = await db.prepare("UPDATE design_reference_intakes SET status='analyzing', analysis_token=?, analysis_error='', updated_at=? WHERE entry_id=? AND (status!='analyzing' OR updated_at<?)")
    .bind(token, now, entryId, staleBefore).run();
  if (!claim.meta.changes) return Response.json({ error: '这组照片正在解构，请稍后查看；超过 3 分钟未完成可重试。' }, { status: 409 });

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let closed = false;
      const send = (event: unknown) => { if (!closed) { try { controller.enqueue(new TextEncoder().encode(JSON.stringify(event) + '\n')); } catch { closed = true; } } };
      try {
        send({ stage: 'analyzing', message: '照片已保存，正在提炼渐变、做旧、喷点、笔触、遮罩和部位工艺 DNA…' });
        const ruleRows = await db.prepare("SELECT name, summary FROM design_library_entries WHERE category='rule' AND status='active' ORDER BY updated_at DESC").all<{ name: string; summary: string }>();
        const dna = projectDesignDNA({
          mode: intake.mode,
          name: intake.name,
          note: intake.source_note,
          rules: ruleRows.results.map((row) => `${row.name}：${row.summary}`),
          signals: body.photoSignals,
        });
        const finished = new Date().toISOString();
        const results = await db.batch([
          db.prepare(`UPDATE design_library_entries SET status='active', summary=?, emotion=?, palette=?, composition=?, techniques=?, culture_elements=?, material_fit=?, design_dna=?, updated_at=? WHERE id=? AND EXISTS (SELECT 1 FROM design_reference_intakes WHERE entry_id=? AND analysis_token=? AND status='analyzing')`)
            .bind(dna.summary, JSON.stringify(dna.emotion), JSON.stringify(dna.designDna.colors.map((color) => `${color.name} ${color.percent}%`)), dna.designDna.expression, JSON.stringify(dna.techniques), JSON.stringify(dna.cultureElements), JSON.stringify(dna.materialFit), JSON.stringify(dna.designDna), finished, entryId, entryId, token),
          db.prepare("UPDATE design_reference_intakes SET status='completed', analysis_json=?, analysis_error='', updated_at=? WHERE entry_id=? AND analysis_token=? AND status='analyzing'")
            .bind(JSON.stringify(dna), finished, entryId, token),
        ]);
        if (!results[0].meta.changes || !results[1].meta.changes) throw new Error('这组记录已被删除或由另一请求接管，请刷新设计库查看。');
        send({ ok: true, stage: 'completed', entryId, message: '项目内解构完成，DNA 已写入鞋类设计趋势参考库并启用。' });
      } catch (error) {
        const message = error instanceof Error ? error.message : '照片解构失败，请重试。';
        try {
          await db.prepare("UPDATE design_reference_intakes SET status='failed', analysis_error=?, updated_at=? WHERE entry_id=? AND analysis_token=? AND status='analyzing'")
            .bind(message, new Date().toISOString(), entryId, token).run();
        } catch { /* retry remains available */ }
        send({ error: message, stage: 'failed', entryId });
      } finally {
        if (!closed) { try { controller.close(); } catch { /* client disconnected */ } }
      }
    },
  });
  return new Response(stream, { headers: { 'content-type': 'application/x-ndjson; charset=utf-8', 'cache-control': 'no-store', 'x-accel-buffering': 'no' } });
}
