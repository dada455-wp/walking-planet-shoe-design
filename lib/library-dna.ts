export const libraryTiers = {
  daily: 'Daily Pulse',
  season: 'Season Library',
  classic: 'Classic / Proven Library',
} as const;

export const sourceCategories = ['汽车', '奢侈品牌', '潮牌', '设计师时装', '包袋/配饰', '运动', '音乐', '赛车', '艺术', '游戏/数字文化', '历史爆品', '鞋类'] as const;
export const transferBoundary = '平台中“鞋帮”按设计者实图定义为鞋面下方、最底部接地外底上方的整条中底外侧宽带／侧墙。先按可见厚度、高度和有效面积确定该宽带的设计优先级：宽厚、有明显垂直面积时必须重点设计；细薄、低矮、接近窄边时仍可改色或承接整体设计，但不强制成为重点，主视觉上移到实体鞋面、品牌条纹及周边承载面。任何情况都保留原轮廓、真实厚度、接缝、车线和纹理，不得为了扩大画布把鞋帮画厚。宽带上的 alo、adidas 等压印或浮雕非金属 Logo 可以改色、描边、渐变和强化对比，只锁定原字形、拼写、比例、方向和凹凸结构。覆盖在网面外侧的非金属橡胶、硅胶、TPU、塑件或合成材料支撑条／笼状骨架是主要可设计实体表面，不能整组保持原色或只做极少点缀；可把相邻或下方设计按材料缝隙分段延续到骨架，也可让骨架成为主视觉并把同一配色、路径或图形延续到中底侧墙或其他实体裁片。外侧鞋面 Logo／文字、交叉品牌条纹、条纹之间及后方完整可见的中腰承载面、条纹周边皮革包边、中央 Logo 承载面、前掌及后腰外侧裁片也都是可设计表面，可分别使用不同颜色、渐变、描边、图形和表面效果，不要求全部同色。中腰中央承载面不得因打孔、条纹间隔或材料缝隙被刻意留白；颜色和图形只落在真实材料上，保留骨架条带、孔洞、开口、厚度、层叠与物理缝隙，跨缝笔触按相邻材料分段对位延续，不得用颜色填平或悬空跨越缝隙。所有区域的原形、数量、排列、开孔和品牌识别必须保留；品牌条纹及周边同时保留皮纹、表面纹路、车线、边缘和层叠。金属 Logo 是唯一不可改色的 Logo。只保护最底部真实接地外底与底纹，以及内侧主体、鞋舌、鞋口和鞋内；不得改变鞋楦、轮廓、结构、裁片、接缝和材质。';
export const productionBoundary = '材质规则先于风格、配色、构图和工艺。真实开放网布、工程网布、飞织与开放针织锁定上传原图的底色、明暗、饱和度和整体色彩分布，禁止整片改色、综合色偏色、统一变暗变亮、大面积渐变或被相邻骨架配色带动；只有构图明确点名的小范围才允许低覆盖透明薄喷或稀疏手绘。闭合打孔材料、实体骨架、皮革、合成革、橡胶和其他织物按各自规则处理，不因材料名称一律排除。建议比例只按真正适配的实体区域重新映射。制作说明是待验证预案；遮罩可达性、曲面接缝、图形尺度和左右复现须检查；颜料适配、附着及耐折未知时必须待试样，不视为可投产。';
export const completionBoundary = '生成前先以原始左外侧图逐块建立完整表面地图，将全部可见区域分为可设计实体、按材质限制表达的表面和保护区。高帮、低帮及鞋帮厚薄只改变视觉主次，不改变原本可设计表面的资格。每块有明显面积的可设计实体都要被安排为主视觉、辅助、连续衔接或有意支撑留白；禁止因漏识别留下与整体无关的原色孤岛。留白只有在通过相邻色、边缘、明暗或材质反差服务整体时才算完成。覆盖网面的非金属支撑条、笼状骨架或外置框架按一组完整可设计表面计算，不能套用有意留白：整组主要条带必须承接同一配色、渐变、边缘、明暗或表面关系，不能在周边已设计时仍全部保持原色。输出前从鞋头到后跟、从鞋面到侧墙检查一次整体完成度。';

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
  return `Design DNA 创意优先顺序：Intervention Method → Expression / Composition → Color → Culture / Meaning → Commercial / Transferability。制作前先用当前原鞋与设计师所选材质确定允许区域和工艺边界，再从历史证据中提取设计介入方法、改变区域、尺度、边缘、Logo角色和远近层级；颜色用于完成方法，不能代替方法。参考鞋型：${d.shoeType || '未分类，按当前原鞋重新判断'}；主辅强调色与建议比例：${d.colors.map(c => `${c.role} ${c.name} ${c.percent}%`).join(' / ')}；必须尽量直接使用这组色域，只能因原鞋可设计面积小幅校准比例，不得被另一个随机色系替换；明暗冷暖饱和：${d.colorRelation}；Color Tension ${d.colorTension}/5；表达：${d.expression}；Logo：${d.logoStrategy}；意义：${d.meaning}；转译：${d.transferability}；制作：${d.production}${regions}${innovation}；历史部位因素是可选择、拆分和变异的基因，不是必须全部复刻的模板；每款保持一个远看主视觉，但允许一种主工艺和一至两种相容辅助工艺形成底层、主层与细节层，例如整片色面配手绘、做旧配金属细节、渐变配Logo描边；禁止无主次地把所有效果平均堆满。除明确的精准极简方法外，纯改色、均匀渐变或只换综合色均不算完成。${transferBoundary}；${completionBoundary}；${productionBoundary}；比例为可设计鞋面建议，按原鞋允许区域校准。`;
}
