export const libraryTiers = {
  daily: 'Daily Pulse',
  season: 'Season Library',
  classic: 'Classic / Proven Library',
} as const;

export const sourceCategories = ['汽车', '奢侈品牌', '潮牌', '设计师时装', '包袋/配饰', '运动', '音乐', '赛车', '艺术', '游戏/数字文化', '历史爆品', '鞋类'] as const;
export const transferBoundary = '主要设计区域是左右鞋外侧及外侧鞋帮；左右内侧不设计，左内侧成品通常直接使用上传原图。外侧前掌、中腰、后腰与外侧鞋眼片可使用描边、遮罩留白、渐变、飞溅、干刷、擦染和与主设计延续的新图案；允许把一块或多块完整现有外侧裁片作为大面积主视觉，进行整片改色、整片喷涂、整片渐变或跨裁片连续色场，不能总是缩成局部点缀。宽阔平整的外侧皮革、合成革或致密闭合织物鞋帮也是正式图案画布：可在完整原裁片内用喷绘、遮罩或手绘建立一个主图案，并与 Logo 配色／外描边、相邻实体裁片、鞋头鞋面或外后跟至少一处形成同色、同形、同边缘或同光泽的次级呼应，不能只留下孤立小图或简单换底色。主图案必须保留原 Logo 浮雕与品牌形状、皮纹、压纹、开孔、车线和接缝；跨缝图案按各原裁片分段对位，不能进入网布、麂皮、鞋底、鞋舌、鞋口或内侧。整片设计仍须保留原鞋鞋楦、鞋底、整体轮廓、每块裁片、接缝、网孔和材质纹理，不能用新增裁片或抹平结构实现。绑带属于极少数鞋型的条件式功能结构：必须同时从四张或五张原图明确确认高帮、厚底、鞋底大纹路，以及鞋底前半部存在可嵌入绑带并避开接地区的连续深凹槽；任一条件缺失、遮挡或不明确都禁止加绑带。符合全部条件时，绑带必须包绕鞋整体前半部分并嵌入原有鞋底凹槽，不能悬空经过接地纹路；内侧只允许出现同一条功能绑带，内侧鞋面仍保持原图。鞋头前包边属于高磨损保护区，减少设计并原则上保持原样；鞋头鞋面可新增一个独立大图案，也可延续主设计，外后跟可沿用同一设计语言。Logo 的形状与品牌身份锁定，但表面不是默认禁区。先判断 Logo 本体材质：皮革、合成革、TPU／塑件、非接地橡胶、闭合织物、刺绣或印刷 Logo 可整面换色、渐变、喷色或增加外描边；大面积非金属 Logo 可直接作为主视觉和重点色面，不能因为是 Logo 就绕开。多字母 Logo 可让每个原字母使用不同颜色，但原形、比例、字形、拼写、顺序、间距、方向、构成数量和品牌识别全部不变。金属 Logo 是唯一默认不可改色的 Logo，保留原金属颜色、反光与表面质感，只用周围底色和外部反差突出。主视觉模式可依原样等比放大并从原位置扩展到其他外侧允许区域；被原鞋结构、接缝或允许的外侧鞋帮结构自然遮挡少量时，只要仍能明确识别整体 Logo 即可，但不得主动删减，也不得跨入内侧、鞋舌、鞋口、鞋内或鞋底。以改色、喷色、画图、少量手绘及严格准入的前掌绑带为主，不拆解鞋型、不换材。';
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
  return `Design DNA 优先顺序：先匹配当前原鞋鞋型与可设计裁片，再满足保护区和喷涂/绘画制作门槛，然后建立整体鞋帮骨架与部位关系 → Expression/Technique → Logo → Color → Culture/Meaning → Commercial/Transferability；参考鞋型：${d.shoeType || '未分类，按当前原鞋重新判断'}；配色与建议比例：${d.colors.map(c => `${c.role} ${c.name} ${c.percent}%`).join(' / ')}；明暗冷暖饱和：${d.colorRelation}；Color Tension ${d.colorTension}/5；表达：${d.expression}；Logo：${d.logoStrategy}；意义：${d.meaning}；转译：${d.transferability}；制作：${d.production}${regions}${innovation}；历史部位因素是可选择、拆分和变异的基因，不是必须全部复刻的模板；每款只选与当前鞋型适配的因素，并至少加入一个未被参考限定的新构图、节奏、笔触或留白变化；必须形成一个远看主视觉，并按本款构图在同一裁片内部加入一至三个近看细节，或只在一至两个允许部位形成呼应，不强制跨区改色；优先考虑完整现有外侧裁片承担大胆大面积色域、整片喷涂、整片渐变或连续色场，不能总是缩为局部点缀；识别到宽阔平整的皮革、合成革或致密闭合织物鞋帮时，将“鞋帮图案联动：完整主图案＋Logo或另一适配部位呼应”作为独立可选构图，不把图案限制为小点缀；允许整片设计，但不能把所有裁片平均平涂成互不相关的配色；照片检出明确的渐变、做旧、喷点、笔触或遮罩候选时，在材料允许的部位至少转译一种，不能退化为只换纯色。${transferBoundary}；${productionBoundary}；比例为可设计鞋面建议，按原鞋允许区域校准；整体构图与工艺关系先成立，再决定配色和是否需要图形，图形不用于填空。`;
}
