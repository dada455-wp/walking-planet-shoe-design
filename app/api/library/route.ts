import {lockedLibraryRuleMutation,LOCKED_RULE_MUTATION_MESSAGE} from '@/lib/sneaker-rulebook';
import {
  libraryAssets,
  libraryDb,
  parseList,
  rowToEntry,
  type LibraryEntry,
} from '@/lib/library-db';
import { requireInternalAdmin, requireInternalUser } from '@/lib/internal-auth';
import { parseDesignDna } from '@/lib/library-dna';
import { designRuleSupersedence, SUPERSEDED_DESIGN_RULE_IDS } from '@/lib/design-rule-policy';

const categories = new Set([
  'theme',
  'trend',
  'culture',
  'material',
  'historical',
  'style',
  'rule',
]);
const statuses = new Set(['active', 'draft', 'archived']);
const insertSql = `INSERT INTO design_library_entries (id,name,category,source_type,status,summary,emotion,palette,composition,techniques,culture_elements,material_fit,creative_risk,trend_score,source_url,image_key,observed_at,created_at,updated_at,design_dna)
VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
ON CONFLICT(id) DO UPDATE SET name=excluded.name,category=excluded.category,source_type=excluded.source_type,status=excluded.status,summary=excluded.summary,emotion=excluded.emotion,palette=excluded.palette,composition=excluded.composition,techniques=excluded.techniques,culture_elements=excluded.culture_elements,material_fit=excluded.material_fit,creative_risk=excluded.creative_risk,trend_score=excluded.trend_score,source_url=excluded.source_url,image_key=excluded.image_key,observed_at=excluded.observed_at,updated_at=excluded.updated_at,design_dna=COALESCE(excluded.design_dna,design_library_entries.design_dna)`;

function boundInsert(
  entry: Partial<LibraryEntry> & { id: string; name: string },
  now: string,
  sql = insertSql,
) {
  const db = libraryDb();
  const category = categories.has(String(entry.category))
    ? String(entry.category)
    : 'theme';
  const status = statuses.has(String(entry.status))
    ? String(entry.status)
    : 'active';
  return db
    .prepare(sql)
    .bind(
      entry.id,
      entry.name.slice(0, 100),
      category,
      String(entry.sourceType || 'manual').slice(0, 40),
      status,
      String(entry.summary || '').slice(0, 1000),
      JSON.stringify(parseList(entry.emotion)),
      JSON.stringify(parseList(entry.palette)),
      String(entry.composition || '').slice(0, 500),
      JSON.stringify(parseList(entry.techniques)),
      JSON.stringify(parseList(entry.cultureElements)),
      JSON.stringify(parseList(entry.materialFit)),
      Math.max(0, Math.min(1, Number(entry.creativeRisk ?? 0.5))),
      Math.max(0, Math.min(10, Number(entry.trendScore ?? 0))),
      entry.sourceUrl ? String(entry.sourceUrl).slice(0, 800) : null,
      entry.imageKey ? String(entry.imageKey).slice(0, 500) : null,
      entry.observedAt || now.slice(0, 10),
      entry.createdAt || now,
      now,
      entry.designDna ? JSON.stringify(entry.designDna) : null,
    );
}

async function seedIfEmpty() { /* Portable export has no reference seeds. */ }

const ruleLifecycleKey = (id: string) => `design-rule-lifecycle:v1:${id}`;
type RuleLifecycleRecord = {
  version: 1;
  id: string;
  state: 'archived' | 'restored';
  originalRow: Record<string, unknown>;
  archivedAt: string;
  archivedBy: string;
  replacedBy: string;
  reason: string;
  restoredAt?: string;
  restoredBy?: string;
};
const isLifecycleId = (id: string) => (SUPERSEDED_DESIGN_RULE_IDS as readonly string[]).includes(id);
// Keys come from SELECT *, never caller SQL. IS compares nulls as well as values.
function rowEquality(row: Record<string, unknown>) {
  const keys = Object.keys(row);
  if (!keys.length || keys.some(key => !/^[a-z_][a-z0-9_]*$/.test(key))) throw new Error('Unexpected library schema.');
  return { sql: keys.map(key => `"${key}" IS ?`).join(' AND '), values: keys.map(key => row[key]) };
}

/** Authorized narrow lifecycle repair. No deletion, asset mutation or broad rule sweep. */
async function reconcileSupersededRules(adminId: string) {
  const db = libraryDb();
  const rows = await db.prepare('SELECT * FROM design_library_entries WHERE id IN (?, ?)')
    .bind(...SUPERSEDED_DESIGN_RULE_IDS).all<Record<string, unknown>>();
  const changes: D1PreparedStatement[] = [];
  for (const row of rows.results) {
    if (row.status !== 'active') continue;
    const replacement = designRuleSupersedence({ id: String(row.id), category: String(row.category), sourceType: String(row.source_type), summary: String(row.summary) });
    if (!replacement) continue;
    const key = ruleLifecycleKey(String(row.id));
    // Restored records are deliberate and never automatically re-archived.
    if (await db.prepare('SELECT key FROM library_meta WHERE key = ?').bind(key).first()) continue;
    const now = new Date().toISOString();
    const record: RuleLifecycleRecord = { version: 1, id: String(row.id), state: 'archived', originalRow: row, archivedAt: now, archivedBy: adminId, ...replacement };
    const serialized = JSON.stringify(record), match = rowEquality(row);
    // D1 batch is transactional. A concurrent edit makes BOTH statements no-ops.
    changes.push(
      db.prepare(`INSERT INTO library_meta (key, value, updated_at) SELECT ?, ?, ? WHERE EXISTS (SELECT 1 FROM design_library_entries WHERE ${match.sql}) ON CONFLICT(key) DO NOTHING`)
        .bind(key, serialized, now, ...match.values),
      db.prepare(`UPDATE design_library_entries SET status = 'archived', updated_at = ? WHERE ${match.sql} AND EXISTS (SELECT 1 FROM library_meta WHERE key = ? AND value = ?)`)
        .bind(now, ...match.values, key, serialized),
    );
  }
  if (changes.length) await db.batch(changes);
}

async function restoreSupersededRule(id: string, adminId: string) {
  const db = libraryDb(), key = ruleLifecycleKey(id);
  const stored = await db.prepare('SELECT value FROM library_meta WHERE key = ?').bind(key).first<{ value: string }>();
  if (!stored) return Response.json({ error: '这条规则没有可恢复的完整备份。' }, { status: 404 });
  let record: RuleLifecycleRecord;
  try { record = JSON.parse(stored.value); } catch { return Response.json({ error: '规则备份无法解析，未执行任何恢复。' }, { status: 409 }); }
  if (record.version !== 1 || record.id !== id || record.originalRow?.id !== id) return Response.json({ error: '规则备份身份不一致，未执行恢复。' }, { status: 409 });
  if (record.state === 'restored') return Response.json({ ok: true, id, restored: true, alreadyRestored: true, effectivePolicyUnchanged: true });
  const expected = { ...record.originalRow, status: 'archived', updated_at: record.archivedAt };
  const match = rowEquality(expected);
  if (!await db.prepare(`SELECT id FROM design_library_entries WHERE ${match.sql}`).bind(...match.values).first()) return Response.json({ error: '归档后规则已变化，停止恢复以保留后续编辑。' }, { status: 409 });
  const restoredMatch = rowEquality(record.originalRow), keys = Object.keys(record.originalRow), now = new Date().toISOString();
  const restored = JSON.stringify({ ...record, state: 'restored', restoredAt: now, restoredBy: adminId });
  await db.batch([
    db.prepare(`UPDATE design_library_entries SET ${keys.map(key => `"${key}" = ?`).join(', ')} WHERE ${match.sql} AND EXISTS (SELECT 1 FROM library_meta WHERE key = ? AND value = ?)`)
      .bind(...keys.map(key => record.originalRow[key]), ...match.values, key, stored.value),
    db.prepare(`UPDATE library_meta SET value = ?, updated_at = ? WHERE key = ? AND value = ? AND EXISTS (SELECT 1 FROM design_library_entries WHERE ${restoredMatch.sql})`)
      .bind(restored, now, key, stored.value, ...restoredMatch.values),
  ]);
  const current = await db.prepare('SELECT value FROM library_meta WHERE key = ?').bind(key).first<{ value: string }>();
  if (current?.value !== restored) return Response.json({ error: '规则在恢复时发生并发变化，未覆盖后续编辑。' }, { status: 409 });
  return Response.json({ ok: true, id, restored: true, effectivePolicyUnchanged: true });
}

function libraryFailureReason(error: unknown) {
  const text = [error, (error as { cause?: unknown } | null)?.cause]
    .map(value => value instanceof Error ? value.message : typeof value === 'string' ? value : '').join(' ');
  if (/daily row write limit/i.test(text)) return 'write-limit';
  if (/daily row read limit/i.test(text)) return 'read-limit';
  if (/storage limit|maximum db size/i.test(text)) return 'storage-limit';
  if (/overloaded|too many requests|timeout|network|reset|disconnected/i.test(text)) return 'temporarily-unavailable';
  return 'unavailable';
}

export async function GET(request: Request) {
  const requestId = crypto.randomUUID();
  let phase = 'authentication';
  try {
    const auth = await requireInternalUser(request);
    if (auth.response) return auth.response;
    const url = new URL(request.url),
      status = url.searchParams.get('status');
    if (url.searchParams.get('export') === 'raw-library') {
      if (auth.user.role !== 'admin') return Response.json({ error: '完整资料导出需要管理员权限。' }, { status: 403 });
      phase = 'raw-export';
      // Full rows retain DNA and every current column. No archive on this export path.
      const [entries, intakes, lifecycle] = await Promise.all([
        libraryDb().prepare('SELECT * FROM design_library_entries ORDER BY id').all<Record<string, unknown>>(),
        libraryDb().prepare('SELECT id, entry_id, name, mode, status, original_keys, design_keys, source_note, analysis_json, analysis_error, created_at, updated_at FROM design_reference_intakes ORDER BY id').all<Record<string, unknown>>(),
        libraryDb().prepare('SELECT * FROM library_meta WHERE key IN (?, ?) ORDER BY key').bind(...SUPERSEDED_DESIGN_RULE_IDS.map(ruleLifecycleKey)).all<Record<string, unknown>>(),
      ]);
      return Response.json({ schema: 'design-library-raw-v1', entries: entries.results, referenceIntakes: intakes.results, ruleLifecycle: lifecycle.results }, { headers: { 'cache-control': 'no-store' } });
    }
    let warning: string | undefined;
    phase = 'initialization';
    try { await seedIfEmpty(); } catch (error) {
      // Initialization writes are maintenance, not evidence that a live SELECT
      // failed. Read the actual current rows below; never substitute [] or a cache.
      warning = '系统参考资料补齐暂未完成；本次使用已从设计库实时读取的现有资料。';
      console.warn('LIBRARY_INITIALIZATION_FAILED', { requestId, reason: libraryFailureReason(error) });
    }
    phase = 'rule-lifecycle';
    // R1: reading the library no longer changes rule lifecycle state.
    phase = 'entries';
    const query =
      status && statuses.has(status)
        ? libraryDb()
            .prepare(
              'SELECT * FROM design_library_entries WHERE status = ? ORDER BY trend_score DESC, updated_at DESC',
            )
            .bind(status)
        : libraryDb().prepare(
            "SELECT * FROM design_library_entries ORDER BY CASE status WHEN 'active' THEN 0 WHEN 'draft' THEN 1 ELSE 2 END, trend_score DESC, updated_at DESC",
          );
    const result = await query.all<Record<string, unknown>>();
    if (!Array.isArray(result.results)) throw new Error('Library rows unavailable');
    if (warning && !result.results.length && !await libraryDb().prepare('SELECT id FROM design_library_entries LIMIT 1').first()) throw new Error('Library rows unavailable');
    phase = 'reference-intakes';
    const intakes = await libraryDb().prepare('SELECT entry_id, status, analysis_json, analysis_error, original_keys, design_keys, updated_at FROM design_reference_intakes').all<Record<string, unknown>>();
    const intakeById = new Map(intakes.results.map((row) => [String(row.entry_id), row]));
    const entries = result.results.map((row) => {
      const entry = rowToEntry(row), intake = intakeById.get(entry.id);
      if (intake) {
        let dna;
        try { const parsed = JSON.parse(typeof intake.analysis_json === 'string' ? intake.analysis_json : '{}'); if ([1, 2, 3, 4, 5].includes(parsed.version)) dna = parsed; } catch { /* old entry without analysis */ }
        const stale = intake.status === 'analyzing' && Date.now() - Date.parse(String(intake.updated_at)) > 180_000;
        entry.analysis = { status: stale ? 'interrupted' : String(intake.status), error: stale ? '上次解构连接已中断，可点击重试解构。' : (typeof intake.analysis_error === 'string' ? intake.analysis_error : ''), updatedAt: String(intake.updated_at), originalKeys: parseList(intake.original_keys), designKeys: parseList(intake.design_keys), dna };
      }
      return entry;
    });
    const body=JSON.stringify({entries,...(warning?{warning}:{})});
    const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(body));
    const etag='"'+Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,'0')).join('')+'"';
    const headers={'cache-control':'private, no-cache',etag,vary:'Cookie'};
    if(request.headers.get('if-none-match')===etag)return new Response(null,{status:304,headers});
    return new Response(body,{headers:{...headers,'content-type':'application/json; charset=utf-8'}});
  } catch (error) {
    const reason = libraryFailureReason(error);
    // Do not leak queries, bound values, cookies or driver error payloads.
    console.error('LIBRARY_READ_FAILED', { requestId, phase, reason });
    return Response.json({ error: reason === 'read-limit' ? '设计库读取额度暂不可用，尚未开始生图。请稍后重试。' : '设计库暂时读取失败，尚未开始生图。请稍后重试。', code: 'LIBRARY_READ_FAILED', requestId }, { status: 503, headers: { 'cache-control': 'no-store' } });
  }
}

export async function POST(request: Request) {
  const auth = await requireInternalAdmin(request);
  if (auth.response) return auth.response;
  const body = (await request.json()) as Partial<LibraryEntry> & { action?: string };
  const existingRuleCategory=body.id?await libraryDb().prepare('SELECT category FROM design_library_entries WHERE id = ?').bind(body.id).first<{category:string}>():null;
  if(lockedLibraryRuleMutation(body.category,existingRuleCategory?.category,body.action))return Response.json({error:LOCKED_RULE_MUTATION_MESSAGE,code:'DESIGN_RULE_LOCKED'},{status:409});
  if (body.action === 'restore-superseded-rule') {
    if (!body.id || !isLifecycleId(body.id)) return Response.json({ error: '只能恢复本次明确归档的两条规则。' }, { status: 400 });
    return restoreSupersededRule(body.id, auth.user.id);
  }
  if (body.action) return Response.json({ error: '不支持的设计库操作。' }, { status: 400 });
  if (body.designDna !== undefined) {
    const dna = parseDesignDna(body.designDna);
    if (!dna) return Response.json({ error: 'DNA 信息不完整：配色比例须合计 100%，色值须为六位 HEX，张力须为 1–5。' }, { status: 400 });
    body.designDna = dna;
    body.palette = dna.colors.map(c => `${c.name} ${c.percent}%`);
    body.composition = dna.expression;
  }
  const name = String(body.name || '').trim();
  if (!name)
    return Response.json({ error: '请填写设计库名称。' }, { status: 400 });
  if (body.id) {
    const intake = await libraryDb().prepare('SELECT status FROM design_reference_intakes WHERE entry_id=?').bind(body.id).first<{ status: string }>();
    if (intake && intake.status !== 'completed') return Response.json({ error: '请先完成照片自动解构，再编辑或启用这条 DNA。' }, { status: 409 });
  }
  const now = new Date().toISOString(),
    id = String(body.id || crypto.randomUUID());
  await boundInsert({ ...body, id, name }, now).run();
  const row = await libraryDb()
    .prepare('SELECT * FROM design_library_entries WHERE id = ?')
    .bind(id)
    .first<Record<string, unknown>>();
  return Response.json({ entry: row ? rowToEntry(row) : null });
}

export async function PATCH(request: Request) {
  const auth = await requireInternalAdmin(request);
  if (auth.response) return auth.response;
  const body = (await request.json()) as { id?: string; status?: string };
  if (!body.id || !body.status || !statuses.has(body.status))
    return Response.json({ error: '状态更新参数不完整。' }, { status: 400 });
  const existingRuleCategory=await libraryDb().prepare('SELECT category FROM design_library_entries WHERE id = ?').bind(body.id).first<{category:string}>();
  if(lockedLibraryRuleMutation(undefined,existingRuleCategory?.category))return Response.json({error:LOCKED_RULE_MUTATION_MESSAGE,code:'DESIGN_RULE_LOCKED'},{status:409});
  const intake = await libraryDb().prepare('SELECT status FROM design_reference_intakes WHERE entry_id=?').bind(body.id).first<{ status: string }>();
  if (intake && intake.status !== 'completed') return Response.json({ error: '照片尚未完成解构，暂不能启用。请先自动解构或重试。' }, { status: 409 });
  await libraryDb()
    .prepare(
      'UPDATE design_library_entries SET status = ?, updated_at = ? WHERE id = ?',
    )
    .bind(body.status, new Date().toISOString(), body.id)
    .run();
  return Response.json({ ok: true });
}

export async function DELETE(request: Request) {
  const auth = await requireInternalAdmin(request);
  if (auth.response) return auth.response;
  const id = new URL(request.url).searchParams.get('id');
  if (!id)
    return Response.json({ error: '缺少设计库条目 ID。' }, { status: 400 });
  const existingRuleCategory=await libraryDb().prepare('SELECT category FROM design_library_entries WHERE id = ?').bind(id).first<{category:string}>();
  if(lockedLibraryRuleMutation(undefined,existingRuleCategory?.category))return Response.json({error:LOCKED_RULE_MUTATION_MESSAGE,code:'DESIGN_RULE_LOCKED'},{status:409});
  const row = await libraryDb()
    .prepare('SELECT image_key FROM design_library_entries WHERE id = ?')
    .bind(id)
    .first<{ image_key?: string }>();
  const intake = await libraryDb()
    .prepare(
      'SELECT original_keys, design_keys FROM design_reference_intakes WHERE entry_id = ?',
    )
    .bind(id)
    .first<{ original_keys?: string; design_keys?: string }>();
  await libraryDb()
    .prepare('DELETE FROM design_library_entries WHERE id = ?')
    .bind(id)
    .run();
  if (intake) {
    await libraryDb()
      .prepare('DELETE FROM design_reference_intakes WHERE entry_id = ?')
      .bind(id)
      .run();
    const keys = [intake.original_keys, intake.design_keys].flatMap((value) => {
      try {
        return JSON.parse(value || '[]') as string[];
      } catch {
        return [];
      }
    });
    await Promise.all(keys.map((key) => libraryAssets().delete(key)));
  } else if (row?.image_key) await libraryAssets().delete(row.image_key);
  return Response.json({ ok: true });
}
