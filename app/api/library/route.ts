import styleCases from '@/lib/style-cases-v4168.json';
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
import referenceCSeeds from '@/lib/reference-c-seeds.json';
import referenceDSeeds from '@/lib/reference-d-seeds.json';
import inspirationV10Seeds from '@/lib/inspiration-v10-seeds.json';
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
const initialEntries = [
  ...styleCases,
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
      '网布、工程网布、飞织和开放针织默认完整保留原底色、网孔与纤维，不作为主画布。只有构图明确选中、原图确认同一开放软面且主形确实到达时，才可小范围低覆盖薄喷、稀疏手绘或断续承接；禁止为了填空或统一配色而自动改色。大面积重点色面只落在原图已确认、材质匹配且被构图选中的实体表面。',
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
  ...styleCases.map(entry=>entry.id),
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
  ...referenceCSeeds.map((entry) => entry.id),
  ...referenceDSeeds.map((entry) => entry.id),
  ...inspirationV10Seeds.map((entry) => entry.id),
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
  const existing = await db.prepare('SELECT id FROM design_library_entries').all<{ id: string }>();
  const ids = new Set(existing.results.map(row => row.id));
  const now = new Date().toISOString();
  const hasEntries = ids.size > 0;
  const entries =
    (hasEntries
      ? [...initialEntries, ...referenceCSeeds, ...referenceDSeeds, ...inspirationV10Seeds].filter((entry) => requiredSystemEntryIds.has(entry.id))
      : [...initialEntries, ...referenceCSeeds, ...referenceDSeeds, ...inspirationV10Seeds]).filter(entry => !ids.has(entry.id));
  // A normal read must not replay writes for every bundled record. Missing-only
  // inserts also protect a concurrent edit/insert when the initial table was empty.
  if (!entries.length) return;
  await db.batch(
    entries.map((entry) =>
      boundInsert(
        entry as unknown as Partial<LibraryEntry> & {
          id: string;
          name: string;
        },
        now,
        insertMissingSql,
      ),
    ),
  );
}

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
