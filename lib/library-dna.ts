export const libraryTiers = {
  daily: 'Daily Pulse',
  season: 'Season Library',
  classic: 'Classic / Proven Library',
} as const;

export const sourceCategories = ['汽车', '奢侈品牌', '潮牌', '设计师时装', '包袋/配饰', '运动', '音乐', '赛车', '艺术', '游戏/数字文化', '历史爆品', '鞋类'] as const;
export const transferBoundary = '平台中“鞋帮”按设计者实图定义为鞋面下方、最底部接地外底上方的中底外侧宽带／侧墙。宽厚时可作为主场，细薄时可只作连接；两者都只是可选画布，不因面积存在而强制改色。覆盖网面的非金属橡胶、硅胶、TPU、塑件或合成材料骨架按一个可选实体家族识别；本稿选中骨架时相关主要条带使用同一设计关系，未选中时整组保持原图。外侧鞋面原有 Logo、型号文字、品牌条纹、中央承载面、周边皮革包边、前掌及后腰实体裁片都属于可选表面。本稿可以选择其中一至三个有关联的实体家族，不要求全部处理；未选中的 Logo、文字、骨架、侧墙和裁片保持原图不算遗漏。图中类似 XA PRO 3D 的原有非金属型号文字可以随整体设计做完整改色、逐字配色、渐变、光泽反差或完整描边，也可以保持原样；必须保留原字形、拼写、顺序、间距、比例、方向、数量和识别，禁止改写或增加文字。金属 Logo 保持原材质。颜色与图形只落在真实材料上，跨缝时按相邻材料分段对位，不填平孔洞或物理空隙。鞋舌、鞋舌标签、鞋口包边、内里、后跟拉环／提带、鞋口线以上的后跟上沿延伸、内侧主体和最底部接地外底全部复制原图；鞋头或外后跟设计必须在原裁片接缝处停止，不能向这些保护区延续。不得改变鞋楦、轮廓、结构、裁片、接缝和材质。';
export const productionBoundary = '材质规则先于风格、配色、构图和工艺。真实开放网布、工程网布、飞织与开放针织是受限辅助延伸面，不是保护留白，也不能作为主画布。原底色、明暗、饱和度、网孔和纤维必须明显占主导；相邻已选实体面的图形、笔触、边缘或配色关系到达网面时，可自动以小范围透明薄喷、稀疏手绘、断续笔触或轻微呼应延续，避免形成突兀空白。禁止整片改色、综合色偏色、统一变暗变亮、大面积渐变、密集填满或被相邻骨架带成均匀色面。闭合打孔材料、实体骨架、皮革、合成革、橡胶和其他织物按各自规则处理，不因材料名称一律排除。建议比例只按真正适配的实体区域重新映射。制作说明是待验证预案；遮罩可达性、曲面接缝、图形尺度和左右复现须检查；颜料适配、附着及耐折未知时必须待试样，不视为可投产。';
export const completionBoundary = '生成前先以原始左外侧图建立互斥表面地图：保护区、受限辅助网面、可选主设计实体表面。设计介入方法只从可选主设计实体中选择一至三个有关联的表面家族作为本稿修改遮罩；网面不占主表面名额，只能承接与相邻选中表面连续的小范围低覆盖延伸。丰富度来自主形、层级、尺度、边缘、工艺与配色关系，不来自扩大修改范围。未选中的可选实体表面完整保持原图，不得因“整体性”“完成度”被自动加入；但不能因为网面材质规则把相邻构图硬切成突兀空白。选中骨架时相关主要实体条带作为一个家族统一处理；选中非金属 Logo 或原有型号文字时只改变允许的表面效果并保持识别。输出前检查选中主遮罩是否完成、网面延伸是否局部低覆盖且原色纹理占主导、保护区是否原样以及是否越界，不再执行要求整鞋所有可设计面参与的扫描。';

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
