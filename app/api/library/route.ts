import {
  libraryAssets,
  libraryDb,
  parseList,
  rowToEntry,
  type LibraryEntry,
} from '@/lib/library-db';
import { requireInternalAdmin, requireInternalUser } from '@/lib/internal-auth';
import { parseDesignDna } from '@/lib/library-dna';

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
    id: 'culture-symbol-natural-living',
    name: '自然综合色系语言',
    category: 'culture',
    sourceType: 'system',
    status: 'active',
    summary: '先从矿物、植物、水域与土壤色中确定一个自然主色系，再用邻近色、冷暖对照或少量高可视色形成多重配色；不要求地形、叶片或其他自然图案。',
    emotion: ['有机', '生长', '流动'],
    palette: ['矿物色', '植物色', '水域色'],
    composition: '用主辅色面积、明暗、材质光泽和原鞋留白形成自然层级，图形完全可选',
    techniques: ['完整色面', '柔和综合色', '低覆盖薄喷', '局部高可视强调'],
    cultureElements: ['自然综合色系', '生命感', '探索感；禁止默认画山峰、等高线、叶片和地貌'],
    materialFit: ['皮革', '合成革', 'TPU'],
    creativeRisk: 0.5,
    trendScore: 7.8,
    sourceUrl: '',
  },
  {
    id: 'culture-symbol-urban-sound',
    name: '城市与声音符号语言',
    category: 'culture',
    sourceType: 'system',
    status: 'active',
    summary: '从街区路径、建筑窗格、霓虹反射、鼓点和声波中提取节奏，不出现品牌或现成文字。',
    emotion: ['都市', '律动', '夜行'],
    palette: ['深灰', '霓虹强调色', '冷暖反光'],
    composition: '路径节点与声波节奏在外侧前后呼应',
    techniques: ['硬边线组', '声波点阵', '局部霓虹喷色'],
    cultureElements: ['城市文化', '声音音乐'],
    materialFit: ['皮革', '合成革', 'TPU'],
    creativeRisk: 0.61,
    trendScore: 8.0,
    sourceUrl: '',
  },
  {
    id: 'culture-symbol-cosmic-science',
    name: '宇宙与科技符号语言',
    category: 'culture',
    sourceType: 'system',
    status: 'active',
    summary: '用原创轨道、引力节点、磁力线、分子拓扑和扫描断片建立未来感文化叙事。',
    emotion: ['探索', '未来', '精密'],
    palette: ['深空蓝', '冷白', '电光强调色'],
    composition: '以一个核心节点控制放射、轨道与断续连接',
    techniques: ['极细线手绘', '透明叠层', '扫描断片'],
    cultureElements: ['宇宙天象', '科技科学'],
    materialFit: ['皮革', '合成革', 'TPU', '薄膜'],
    creativeRisk: 0.64,
    trendScore: 8.1,
    sourceUrl: '',
  },
  {
    id: 'culture-symbol-craft-emotion',
    name: '手工与情绪符号语言',
    category: 'culture',
    sourceType: 'system',
    status: 'active',
    summary: '将自由笔触、拼贴边缘、织补路径、心跳和记忆碎片转化为具有情绪的原创图形。',
    emotion: ['真实', '修复', '个人表达'],
    palette: ['手作中性色', '冲突强调色'],
    composition: '不规则手势与修复线在局部聚散，避免模板化铺满',
    techniques: ['干刷手绘', '拼贴错位', '缝线节奏'],
    cultureElements: ['手工艺术', '情绪叙事'],
    materialFit: ['皮革', '合成革', '织物裁片'],
    creativeRisk: 0.7,
    trendScore: 7.9,
    sourceUrl: '',
  },
  {
    id: 'culture-symbol-eastern-celebration',
    name: '东方抽象与社群庆典',
    category: 'culture',
    sourceType: 'system',
    status: 'active',
    summary: '把墨迹节奏、云气、山形留白、窗棂秩序、彩带和灯光阵列现代化，不直接使用宗教图腾或传统文字。',
    emotion: ['含蓄', '欢庆', '共鸣'],
    palette: ['墨色', '暖红', '灯光亮色'],
    composition: '留白控制下的放射、飘带与抽象书写节奏',
    techniques: ['墨迹式喷绘', '几何拆解', '光点阵列'],
    cultureElements: ['东方抽象', '节庆社群'],
    materialFit: ['皮革', '合成革', 'TPU'],
    creativeRisk: 0.66,
    trendScore: 8.0,
    sourceUrl: '',
  },
  {
    id: 'culture-symbol-graphic-code',
    name: '图形编码（低频）',
    category: 'culture',
    sourceType: 'system',
    status: 'active',
    summary: '数字、字母、刻度与编码仅作为低频可选方向；未选中本条时不得自行添加号码、日期、型号或文字。',
    emotion: ['秩序', '信息感'],
    palette: ['高对比单色', '局部强调色'],
    composition: '少量编码作为局部焦点，不主导全部设计任务',
    techniques: ['遮罩字形', '疏密线组', '坐标刻度'],
    cultureElements: ['图形编码'],
    materialFit: ['皮革', '合成革', 'TPU'],
    creativeRisk: 0.35,
    trendScore: 5.0,
    sourceUrl: '',
  },
  {
    id: 'theme-value-growth-exploration',
    name: '成长、韧性与探索',
    category: 'theme',
    sourceType: 'system',
    status: 'active',
    summary: '通过向前生长、突破边界和从低到高的视觉节奏表达成长与探索；既可以使用有意义的抽象符号，也可以只靠颜色和构图完成。',
    emotion: ['成长', '韧性', '探索'],
    palette: ['向上提亮', '冷暖过渡', '原鞋留白'],
    composition: '由稳定基底向外侧前方逐步展开，形成行动和突破感',
    techniques: ['层次喷色', '方向性笔触', '克制留白'],
    cultureElements: ['意义价值'],
    materialFit: ['皮革', '合成革', 'TPU'],
    creativeRisk: 0.52,
    trendScore: 7.6,
    sourceUrl: '',
  },
  {
    id: 'theme-value-confidence-balance',
    name: '自信、平衡与内在安定',
    category: 'theme',
    sourceType: 'system',
    status: 'active',
    summary: '用清楚的视觉重心、克制的高级配色与稳定留白表达自信和内在安定，不依赖文字解释或表面符号。',
    emotion: ['自信', '平衡', '安定'],
    palette: ['高级中性色', '单点强调色', '低饱和层次'],
    composition: '稳定重心、明确比例和有节制的视觉焦点',
    techniques: ['清晰分色', '微妙渐变', '材料反光层次'],
    cultureElements: ['意义价值'],
    materialFit: ['皮革', '合成革', 'TPU', '泡棉'],
    creativeRisk: 0.4,
    trendScore: 7.7,
    sourceUrl: '',
  },
  {
    id: 'theme-value-belonging-renewal',
    name: '归属、连接与新生',
    category: 'theme',
    sourceType: 'system',
    status: 'active',
    summary: '以相互呼应的色块、连接路径、修复边缘或温暖层次表达人与社群的连接，以及经历变化后的新生。',
    emotion: ['归属', '连接', '新生'],
    palette: ['温暖主色', '关系色呼应', '修复强调色'],
    composition: '分散元素在关键节点相遇，前后区域形成呼应但不过度铺满',
    techniques: ['色块呼应', '修复式笔触', '柔边叠色'],
    cultureElements: ['意义价值'],
    materialFit: ['皮革', '合成革', '织物裁片'],
    creativeRisk: 0.58,
    trendScore: 7.8,
    sourceUrl: '',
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
    name: '网面辅助延伸与局部薄喷边界',
    category: 'material',
    sourceType: 'system',
    status: 'active',
    summary:
      '网布、工程网布、飞织和开放针织是受限辅助延伸面，不是保护空白或主画布。相邻主设计到达时可用局部低覆盖、低密度薄喷、稀疏手绘或断续笔触自然承接，避免突兀空白；原底色、网孔与纤维必须明显占主导。禁止整片均匀改色、大面积渐变、密集填满和高覆盖喷涂；大面积重点色面转移到适合的皮革、合成革、TPU／塑件或非接地橡胶覆件。',
    emotion: ['真实', '可制作', '材料克制'],
    palette: ['网面原底色为主', '局部低覆盖强调色'],
    composition: '网面作为相邻主设计的局部低覆盖延伸面，大面积主视觉落在适配实体覆件，避免硬性空白断点',
    techniques: ['局部低覆盖薄喷', '稀疏手绘', '保留网孔与柔软度'],
    cultureElements: [],
    materialFit: ['网布', '飞织', '纤维网面'],
    creativeRisk: 0.05,
    trendScore: 0,
    sourceUrl: '',
  },
] as const;

const requiredSystemEntryIds = new Set([
  'culture-symbol-natural-living',
  'culture-symbol-urban-sound',
  'culture-symbol-cosmic-science',
  'culture-symbol-craft-emotion',
  'culture-symbol-eastern-celebration',
  'culture-symbol-graphic-code',
  'theme-value-growth-exploration',
  'theme-value-confidence-balance',
  'theme-value-belonging-renewal',
  'material-mesh-color-lock',
]);

const insertSql = `INSERT INTO design_library_entries (id,name,category,source_type,status,summary,emotion,palette,composition,techniques,culture_elements,material_fit,creative_risk,trend_score,source_url,image_key,observed_at,created_at,updated_at,design_dna)
VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
ON CONFLICT(id) DO UPDATE SET name=excluded.name,category=excluded.category,source_type=excluded.source_type,status=excluded.status,summary=excluded.summary,emotion=excluded.emotion,palette=excluded.palette,composition=excluded.composition,techniques=excluded.techniques,culture_elements=excluded.culture_elements,material_fit=excluded.material_fit,creative_risk=excluded.creative_risk,trend_score=excluded.trend_score,source_url=excluded.source_url,image_key=excluded.image_key,observed_at=excluded.observed_at,updated_at=excluded.updated_at,design_dna=COALESCE(excluded.design_dna,design_library_entries.design_dna)`;
const insertMissingSql = `INSERT INTO design_library_entries (id,name,category,source_type,status,summary,emotion,palette,composition,techniques,culture_elements,material_fit,creative_risk,trend_score,source_url,image_key,observed_at,created_at,updated_at,design_dna)
VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
ON CONFLICT(id) DO NOTHING`;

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

async function seedIfEmpty() {
  const db = libraryDb();
  const count = await db
    .prepare('SELECT COUNT(*) AS count FROM design_library_entries')
    .first<{ count: number }>();
  const now = new Date().toISOString();
  const hasEntries = Number(count?.count || 0) > 0;
  const entries =
    hasEntries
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
        hasEntries ? insertMissingSql : insertSql,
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
  const intakes = await libraryDb().prepare('SELECT entry_id, status, analysis_json, analysis_error, original_keys, design_keys, updated_at FROM design_reference_intakes').all<Record<string, unknown>>();
  const intakeById = new Map(intakes.results.map((row) => [String(row.entry_id), row]));
  const entries = result.results.map((row) => {
    const entry = rowToEntry(row), intake = intakeById.get(entry.id);
    if (intake) {
      let dna;
      try { const parsed = JSON.parse(typeof intake.analysis_json === 'string' ? intake.analysis_json : '{}'); if ([1, 2, 3].includes(parsed.version)) dna = parsed; } catch { /* old entry without analysis */ }
      const stale = intake.status === 'analyzing' && Date.now() - Date.parse(String(intake.updated_at)) > 180_000;
      entry.analysis = { status: stale ? 'interrupted' : String(intake.status), error: stale ? '上次解构连接已中断，可点击重试解构。' : String(intake.analysis_error || ''), updatedAt: String(intake.updated_at), originalKeys: parseList(intake.original_keys), designKeys: parseList(intake.design_keys), dna };
    }
    return entry;
  });
  return Response.json({ entries }, { headers: { 'cache-control': 'no-store' } });
}

export async function POST(request: Request) {
  const auth = await requireInternalAdmin(request);
  if (auth.response) return auth.response;
  const body = (await request.json()) as Partial<LibraryEntry>;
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
