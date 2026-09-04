import {
  libraryAssets,
  libraryDb,
  parseList,
  rowToEntry,
  type LibraryEntry,
} from '@/lib/library-db';
import { requireInternalAdmin, requireInternalUser } from '@/lib/internal-auth';

const categories = new Set([
  'theme',
  'trend',
  'culture',
  'material',
  'historical',
  'rule',
]);
const statuses = new Set(['active', 'draft', 'archived']);
const initialEntries = [
  {
    id: 'trend-pantone-ss26',
    name: '反差色个人表达',
    category: 'trend',
    sourceType: 'official_trend',
    status: 'active',
    summary: '高刺激色与跨季中性色并置，强调个体表达而不是统一模板。',
    emotion: ['自由', '自信', '反同质化'],
    palette: ['Acacia 黄绿', 'Lava Falls 红', 'Alexandrite 蓝绿', 'White Onyx'],
    composition: '高彩度焦点与大面积平静中性色形成反差',
    techniques: ['清晰分色', '局部喷色'],
    cultureElements: ['个体表达'],
    materialFit: ['皮革', '织物'],
    creativeRisk: 0.62,
    trendScore: 9.0,
    sourceUrl:
      'https://www.pantone.com/eu/en-de/articles/fashion-color-trend-report/new-york-fashion-week-spring-summer-2026',
  },
  {
    id: 'trend-pinterest-cool-blue',
    name: 'Cool Blue 冷蓝感官',
    category: 'trend',
    sourceType: 'official_trend',
    status: 'active',
    summary: '冰川蓝和数字冷感结合柔软、半透明视觉，适合未来与轻盈主题。',
    emotion: ['冷静', '未来', '疗愈'],
    palette: ['冰川蓝', 'White Onyx', '深海蓝'],
    composition: '透明叠层与大留白',
    techniques: ['半透明喷色', '柔边渐变'],
    cultureElements: ['数字自然', '感官逃离'],
    materialFit: ['网布', 'TPU', '皮革'],
    creativeRisk: 0.55,
    trendScore: 8.8,
    sourceUrl:
      'https://business.pinterest.com/en-ca/blog/pinterest-predicts-2026-turn-trends-into-unlimited-possibilities/',
  },
  {
    id: 'culture-neodeco-2026',
    name: 'Neo Deco 新装饰主义',
    category: 'culture',
    sourceType: 'official_trend',
    status: 'active',
    summary: '把 Art Deco 的秩序、金属线条和几何节奏转换为现代轻量图形。',
    emotion: ['精致', '秩序', '复古未来'],
    palette: ['黑色', '暖金', '奶油白'],
    composition: '对称几何节奏与局部放射结构',
    techniques: ['细线手绘', '遮罩硬边'],
    cultureElements: ['现代 Art Deco'],
    materialFit: ['光面皮革', 'TPU'],
    creativeRisk: 0.58,
    trendScore: 8.4,
    sourceUrl:
      'https://newsroom.pinterest.com/en-gb/news/pinterest-predicts-nonconformity-self-preservation-and-escapism-drive-21-trends-for-2026/',
  },
  {
    id: 'culture-vamp-romantic-2026',
    name: 'Vamp Romantic 暗色浪漫',
    category: 'culture',
    sourceType: 'official_trend',
    status: 'active',
    summary:
      '暗红、烟黑和精细线性纹理构成克制的戏剧感，不直接使用角色或品牌图案。',
    emotion: ['神秘', '戏剧', '浪漫'],
    palette: ['烟黑', '酒红', '旧银'],
    composition: '低重心包围结构与单点高光',
    techniques: ['干刷', '细线手绘'],
    cultureElements: ['哥特浪漫', '文学气质'],
    materialFit: ['皮革', '麂皮'],
    creativeRisk: 0.68,
    trendScore: 8.2,
    sourceUrl:
      'https://newsroom.pinterest.com/en-gb/news/pinterest-predicts-nonconformity-self-preservation-and-escapism-drive-21-trends-for-2026/',
  },
  {
    id: 'culture-sport-fandom-2026',
    name: '运动身份化',
    category: 'culture',
    sourceType: 'official_trend',
    status: 'active',
    summary: '把运动、看台节奏和个人身份转化为原创编号、轨迹和团队感配色。',
    emotion: ['热烈', '归属', '竞技'],
    palette: ['队伍主色', '高亮强调色', '原鞋留白'],
    composition: '编号焦点与重复速度节奏',
    techniques: ['遮罩分色', '原创编号手绘'],
    cultureElements: ['女性运动文化', '球迷身份'],
    materialFit: ['皮革', '织物', '网布'],
    creativeRisk: 0.64,
    trendScore: 8.7,
    sourceUrl:
      'https://newsroom.pinterest.com/en-ca/news/summer-trend-report-2026/',
  },
  {
    id: 'material-surface-rules',
    name: '材料响应基础规则',
    category: 'material',
    sourceType: 'system',
    status: 'active',
    summary: '同一视觉元素跨材质时必须改变边缘、吸收、反光和颗粒表现。',
    emotion: ['真实', '可制作'],
    palette: [],
    composition: '服从原裁片与材料边界',
    techniques: ['织物吸收', '皮面颜料边缘', 'TPU 高光', '泡棉哑光'],
    cultureElements: [],
    materialFit: ['织物', '网布', '皮革', '麂皮', 'TPU', '泡棉'],
    creativeRisk: 0.2,
    trendScore: 0,
    sourceUrl: '',
  },
  {
    id: 'material-mesh-color-lock',
    name: '网面整体原色保护',
    category: 'material',
    sourceType: 'system',
    status: 'active',
    summary:
      '网布、飞织和大面积纤维网面不好稳定喷改，必须保留原有整体颜色；禁止整面喷色、灌色或大面积覆盖，主要配色应落在可喷绘的皮面、合成革和 TPU 裁片。',
    emotion: ['真实', '可制作', '材料克制'],
    palette: ['保留网面原色'],
    composition: '网面作为原色留白，设计重心转移至可喷绘裁片',
    techniques: ['网面禁整面喷色', '皮面喷绘', 'TPU 局部改色'],
    cultureElements: [],
    materialFit: ['网布', '飞织', '纤维网面'],
    creativeRisk: 0.05,
    trendScore: 0,
    sourceUrl: '',
  },
] as const;

const requiredSystemEntryIds = new Set(['material-mesh-color-lock']);

const insertSql = `INSERT INTO design_library_entries (id,name,category,source_type,status,summary,emotion,palette,composition,techniques,culture_elements,material_fit,creative_risk,trend_score,source_url,image_key,observed_at,created_at,updated_at)
VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
ON CONFLICT(id) DO UPDATE SET name=excluded.name,category=excluded.category,source_type=excluded.source_type,status=excluded.status,summary=excluded.summary,emotion=excluded.emotion,palette=excluded.palette,composition=excluded.composition,techniques=excluded.techniques,culture_elements=excluded.culture_elements,material_fit=excluded.material_fit,creative_risk=excluded.creative_risk,trend_score=excluded.trend_score,source_url=excluded.source_url,image_key=excluded.image_key,observed_at=excluded.observed_at,updated_at=excluded.updated_at`;

function boundInsert(
  entry: Partial<LibraryEntry> & { id: string; name: string },
  now: string,
) {
  const db = libraryDb();
  const category = categories.has(String(entry.category))
    ? String(entry.category)
    : 'theme';
  const status = statuses.has(String(entry.status))
    ? String(entry.status)
    : 'active';
  return db
    .prepare(insertSql)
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
    );
}

async function seedIfEmpty() {
  const db = libraryDb();
  const count = await db
    .prepare('SELECT COUNT(*) AS count FROM design_library_entries')
    .first<{ count: number }>();
  const now = new Date().toISOString();
  const entries =
    Number(count?.count || 0) > 0
      ? initialEntries.filter((entry) => requiredSystemEntryIds.has(entry.id))
      : initialEntries;
  await db.batch(
    entries.map((entry) =>
      boundInsert(
        entry as unknown as Partial<LibraryEntry> & {
          id: string;
          name: string;
        },
        now,
      ),
    ),
  );
}

export async function GET(request: Request) {
  const auth = await requireInternalUser(request);
  if (auth.response) return auth.response;
  await seedIfEmpty();
  const url = new URL(request.url),
    status = url.searchParams.get('status');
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
  return Response.json({ entries: result.results.map(rowToEntry) });
}

export async function POST(request: Request) {
  const auth = await requireInternalAdmin(request);
  if (auth.response) return auth.response;
  const body = (await request.json()) as Partial<LibraryEntry>;
  const name = String(body.name || '').trim();
  if (!name)
    return Response.json({ error: '请填写设计库名称。' }, { status: 400 });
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
