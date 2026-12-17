import { internalDb, requireInternalUser } from '@/lib/internal-auth';

const dimensions = new Set([
  'primary-style', 'supporting-style', 'style-combination',
  'color-source', 'color-family', 'color-relation', 'composition', 'reference',
]);

type UsageInput = { dimension?: unknown; key?: unknown };

export async function GET(request: Request) {
  const auth = await requireInternalUser(request);
  if (auth.response) return auth.response;
  const result = await internalDb()
    .prepare(`SELECT dimension, value_key, use_count, last_used_at
      FROM design_diversity_usage WHERE account_id = ?
      ORDER BY last_used_at DESC LIMIT 1200`)
    .bind(auth.user.id)
    .all<Record<string, unknown>>();
  return Response.json({
    entries: result.results.map(row => ({
      dimension: String(row.dimension),
      key: String(row.value_key),
      count: Number(row.use_count || 0),
      lastUsedAt: String(row.last_used_at || ''),
    })),
  }, { headers: { 'cache-control': 'no-store' } });
}

export async function POST(request: Request) {
  const auth = await requireInternalUser(request);
  if (auth.response) return auth.response;
  const body = await request.json().catch(() => ({})) as { entries?: UsageInput[] };
  const unique = new Map<string, { dimension: string; key: string }>();
  for (const raw of Array.isArray(body.entries) ? body.entries.slice(0, 240) : []) {
    const dimension = String(raw.dimension || '').trim();
    const key = String(raw.key || '').trim().slice(0, 240);
    if (!dimensions.has(dimension) || !key) continue;
    unique.set(`${dimension}\u0000${key}`, { dimension, key });
  }
  if (!unique.size) return Response.json({ error: '没有可记录的多样性数据。' }, { status: 400 });
  const now = new Date().toISOString();
  await internalDb().batch([...unique.values()].map(item => internalDb()
    .prepare(`INSERT INTO design_diversity_usage (account_id,dimension,value_key,use_count,last_used_at)
      VALUES (?,?,?,?,?)
      ON CONFLICT(account_id,dimension,value_key) DO UPDATE SET
        use_count=design_diversity_usage.use_count+1,
        last_used_at=excluded.last_used_at`)
    .bind(auth.user.id, item.dimension, item.key, 1, now)));
  return Response.json({ ok: true, recorded: unique.size });
}
