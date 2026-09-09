export const libraryTiers = {
  daily: 'Daily Pulse',
  season: 'Season Library',
  classic: 'Classic / Proven Library',
} as const;

export const sourceCategories = ['汽车', '奢侈品牌', '潮牌', '设计师时装', '包袋/配饰', '运动', '音乐', '赛车', '艺术', '游戏/数字文化', '历史爆品', '鞋类'] as const;
export const transferBoundary = '原鞋结构、裁片与材料不变；左右外侧对称；允许在外侧前掌、中腰、后腰等现有鞋帮表面增加描边、遮罩留白、局部渐变、飞溅、干刷或擦染，但不能伪造新增裁片、开孔、绑带或填充；鞋舌、鞋内、内侧与鞋底不设计；鞋头可参与整体改色与前后呼应，鞋跟可小范围延续同一主稿；内侧主体保持原鞋，不把外侧图案复制到内侧。Logo 的完整轮廓、比例、字形、方向和全部构成必须保留，不得删除、裁切、拆解或变形；可用喷涂换色、描边、Logo 内渐变或背景反差提高显眼度。选中主视觉模式时可围绕原中心等比放大到外侧允许区域内的最大完整尺寸，不跨保护区、不遮挡结构。以改色、喷色、画图和少量手绘为主，不拆解、不缝制、不换材。';
export const productionBoundary = '网布、麂皮、橡胶、织物等按当前原鞋区域与具体工艺规则处理，不因材料名称一律排除；遵守已启用的实时制作限制。建议比例按可设计区域重新映射，保留原材料质感。制作说明是待验证预案；遮罩可达性、曲面接缝、图形尺度和左右复现须检查；颜料适配、附着及耐折未知时必须待试样，不视为可投产。';

export type RegionStrategy = {
  region: string;
  observed: string;
  technique: string;
  transfer: string;
  confidence: 'high' | 'medium' | 'low';
};

export type DesignDna = {
  tier: keyof typeof libraryTiers;
  aliases: string[];
  sourceCategories: string[];
  season: string;
  sourceNote: string;
  evidence: string;
  colors: { role: string; name: string; hex: string; percent: number }[];
  colorRelation: string;
  colorTension: number;
  expression: string;
  logoStrategy: string;
  meaning: string;
  transferability: string;
  production: string;
  commercialTags: string[];
  commercialEvidence: string;
  shoeType?: string;
  regionStrategies?: RegionStrategy[];
  innovationDirections?: string[];
};

// Optional extension of the existing entry, not a separate library.
export function parseDesignDna(value: unknown): DesignDna | undefined {
  if (value == null || value === '') return undefined;
  let parsed = value;
  if (typeof value === 'string') {
    try { parsed = JSON.parse(value); } catch { return undefined; }
  }
  if (!parsed || typeof parsed !== 'object') return undefined;
  const d = parsed as DesignDna;
  if (!Object.hasOwn(libraryTiers, d.tier) || !Array.isArray(d.colors) || !d.colors.length || d.colors.length > 8) return undefined;
  if (!d.colors.every(c => c && typeof c.name === 'string' && typeof c.role === 'string' && /^#[\da-f]{6}$/i.test(c.hex) && Number.isFinite(c.percent) && c.percent > 0 && c.percent <= 100)) return undefined;
  if (Math.abs(d.colors.reduce((sum, c) => sum + c.percent, 0) - 100) > 0.01) return undefined;
  if (!Number.isFinite(d.colorTension) || d.colorTension < 1 || d.colorTension > 5) return undefined;
  for (const key of ['aliases', 'sourceCategories', 'commercialTags'] as const) {
    if (!Array.isArray(d[key]) || d[key].length > 20 || !d[key].every(s => typeof s === 'string' && s.length <= 200)) return undefined;
  }
  for (const key of ['season', 'sourceNote', 'evidence', 'colorRelation', 'expression', 'logoStrategy', 'meaning', 'transferability', 'production', 'commercialEvidence'] as const) {
    if (typeof d[key] !== 'string' || d[key].length > 2000) return undefined;
  }
  if (d.shoeType !== undefined && (typeof d.shoeType !== 'string' || d.shoeType.length > 200)) return undefined;
  if (d.innovationDirections !== undefined && (!Array.isArray(d.innovationDirections) || d.innovationDirections.length > 12 || !d.innovationDirections.every(item => typeof item === 'string' && item.length <= 300))) return undefined;
  if (d.regionStrategies !== undefined && (!Array.isArray(d.regionStrategies) || d.regionStrategies.length > 8 || !d.regionStrategies.every(item => item && typeof item.region === 'string' && typeof item.observed === 'string' && typeof item.technique === 'string' && typeof item.transfer === 'string' && ['high', 'medium', 'low'].includes(item.confidence)))) return undefined;
  return d;
}

type SearchEntry = { category: string; status: string; name: string; summary: string; palette: string[]; emotion: string[]; cultureElements: string[]; designDna?: DesignDna };
export function matchesLibraryFilters(entry: SearchEntry, filters: { category: string; tier: string; source: string; query: string; status: string }) {
  const d = entry.designDna;
  const query = filters.query.trim().toLocaleLowerCase();
  return (filters.category === 'all' || entry.category === filters.category)
    && (filters.tier === 'all' || (filters.tier === 'unclassified' ? !d : d?.tier === filters.tier))
    && (filters.source === 'all' || d?.sourceCategories.includes(filters.source))
    && (filters.status === 'all' || entry.status === filters.status)
    && (!query || [entry.name, entry.summary, ...entry.palette, ...entry.emotion, ...entry.cultureElements, d ? JSON.stringify(d) : ''].join(' ').toLocaleLowerCase().includes(query));
}

export function designDnaPrompt(d: DesignDna) {
  const regions = d.regionStrategies?.length ? `；历史成品的部位工艺基因：${d.regionStrategies.map(item => `${item.region}[${item.confidence}] 观察=${item.observed}，工艺候选=${item.technique}，新鞋转译=${item.transfer}`).join('；')}` : '';
  const innovation = d.innovationDirections?.length ? `；可继续变异的方向：${d.innovationDirections.join('；')}` : '';
  return `Design DNA 优先顺序：先匹配当前原鞋鞋型与可设计裁片，再满足保护区和喷涂/绘画制作门槛，然后评估部位关系 → Color → Expression → Culture/Meaning → Commercial/Transferability；参考鞋型：${d.shoeType || '未分类，按当前原鞋重新判断'}；配色与建议比例：${d.colors.map(c => `${c.role} ${c.name} ${c.percent}%`).join(' / ')}；明暗冷暖饱和：${d.colorRelation}；Color Tension ${d.colorTension}/5；表达：${d.expression}；Logo：${d.logoStrategy}；意义：${d.meaning}；转译：${d.transferability}；制作：${d.production}${regions}${innovation}；历史部位因素是可选择、拆分和变异的基因，不是必须全部复刻的模板；每款只选与当前鞋型适配的因素，并至少加入一个未被参考限定的新构图、节奏、笔触或留白变化；照片检出明确的渐变、做旧、喷点、笔触或遮罩候选时，在材料允许的部位至少转译一种，不能退化为只换纯色。${transferBoundary}；${productionBoundary}；比例为可设计鞋面建议，按原鞋允许区域校准；配色先成立，再决定是否需要图形，图形不用于填空。`;
}
