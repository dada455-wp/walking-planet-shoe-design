export const libraryTiers = {
  daily: 'Daily Pulse',
  season: 'Season Library',
  classic: 'Classic / Proven Library',
} as const;

export const sourceCategories = ['汽车', '奢侈品牌', '潮牌', '设计师时装', '包袋/配饰', '运动', '音乐', '赛车', '艺术', '游戏/数字文化', '历史爆品', '鞋类'] as const;
export const transferBoundary = '表面边界只维护一套四层图：①锁定层保持原图，包括内侧主体、金属件与金属Logo、鞋舌和标签、完整鞋口软包、内里、拉环、快速鞋带及接地外底；②实体可设计层按真实材料判断，包括皮革、合成革、闭合织物、非接地橡胶或TPU骨架、闭合鞋头、独立下后跟、非金属Logo承载面和非接地鞋帮；③条件层中开放网面只作低覆盖连续，致密闭合针织可在保留纤维时承担更完整的低至中覆盖设计，细薄鞋帮可留白也可在侧墙叙事中成为完整长路径；④连续层把同一材料、骨架、包覆件、后包或侧墙视为一个表面家族，可跨真实裁片分段对位并延续到后方中心，但必须在真实接缝、孔洞和材料空隙处停止。七个纵向部位只用于观察面积与纹理，不能成为互相竞争的编辑任务。Logo与承载面作为一个关系；金属Logo原样，非金属Logo保持原位置、字形、拼写、比例和识别。不得改变鞋楦、结构、裁片、接缝和材质。';
export const productionBoundary = '材料只决定哪里能设计以及图形如何落在真实表面，工艺在整体构图完成后再选择。开放网面保留原底色、明暗、孔洞和纤维为主，只承接相邻主形的局部透明、断续或稀疏关系；闭合打孔皮革仍按实体面；致密闭合针织与开放网面分开判断。跨缝设计必须在各材料上分段对位，不填平孔洞和物理空隙。制作说明均为待试样预案，附着、耐折、耐磨、遮罩可达性和左右复现未验证前不视为可投产。';
export const completionBoundary = '每稿先选覆盖强度，再建立一张动态构图关系图：一个主锚点形成可远读的焦点、完整主面、Logo与承载面关系或长路径；连续节点和回声节点只在该覆盖强度需要时出现。点睛、单主面、局部分组、跨区联动和长幅全景都可成为完整方案。宽厚鞋帮只有在本稿选中且肉眼确认材质匹配时，才可成为主锚点或连续节点并覆盖大部分可见长度；自动分区覆盖低时必须回看原图，不能把低像素漏检当作细薄，也不能把材质选项当作编辑授权。未选中、材质不匹配、边界不清和保护表面保持原样；原色留白承担对比、呼吸或凸显主形的作用。原有完整裁片可通过整片配色与明暗面积关系独立成为完整设计，不强制增加图形或纹理；同构图换色不冒称另一种结构，零散小点不代替已指定主形。';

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
  const regions = d.regionStrategies?.slice(0, 2).map(item => `${item.region}：${item.observed}；转译=${item.transfer}`).join('；') || '按当前鞋型重新落位';
  const innovation = d.innovationDirections?.[0] ? `；可变方向=${d.innovationDirections[0]}` : '';
  return `参考DNA：意义=${d.meaning}；形态=${d.expression}；区域=${regions}；Logo=${d.logoStrategy}；颜色=${d.colors.map(c => `${c.role}${c.name}${c.percent}%`).join(' / ')}，${d.colorRelation}，比例只表示层级；转译=${d.transferability}${innovation}。先按当前鞋结构和材质确定可设计面，再用一条构图完成主面、辅助面和端部关系；整双鞋共1—3种风格。工艺最后选择。`;
}
