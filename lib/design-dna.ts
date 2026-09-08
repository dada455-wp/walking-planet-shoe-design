import { parseDesignDna, sourceCategories, type DesignDna } from './library-dna';

export type DesignDNA = {
  version: 1;
  mode: 'paired' | 'design_only';
  referenceType: 'shoe' | 'cross_category';
  summary: string;
  confidence: 'high' | 'medium' | 'low';
  observedChanges: string[];
  boundaries: string[];
  palette: string[];
  composition: string;
  techniques: string[];
  materialFit: string[];
  emotion: string[];
  cultureElements: string[];
  meaning: string;
  reusablePatterns: string[];
  avoidCopying: string[];
  uncertainties: string[];
  designDna: DesignDna;
};

export type PhotoColorSignal = { hex: string; percent: number };
export type PhotoSignals = {
  design: { colors: PhotoColorSignal[]; brightness: number; saturation: number; contrast: number };
  original?: { colors: PhotoColorSignal[]; brightness: number; saturation: number; contrast: number };
};

const string = (v: unknown, max = 600) => typeof v === 'string' ? v.trim().slice(0, max) : '';
const list = (v: unknown) => Array.isArray(v) ? v.map((x) => string(x, 240)).filter(Boolean).slice(0, 10) : [];
function colorName(hex: string) {
  const [r, g, b] = [1, 3, 5].map(index => Number.parseInt(hex.slice(index, index + 2), 16));
  const max = Math.max(r, g, b), min = Math.min(r, g, b), delta = max - min;
  if (max < 48) return '深黑';
  if (max < 92 && delta < 24) return '炭灰';
  if (min > 220 && delta < 18) return '暖白';
  if (delta < 20) return max > 170 ? '浅灰' : '中灰';
  if (r > g * 1.35 && r > b * 1.35) return g > b * 1.25 ? '橙红' : '红色';
  if (g > r * 1.25 && g > b * 1.15) return b > r * 1.2 ? '青绿' : '绿色';
  if (b > r * 1.25 && b > g * 1.15) return r > g * 1.15 ? '紫蓝' : '蓝色';
  if (r > 150 && g > 120 && b < 110) return '金黄';
  if (r > 140 && b > 120 && g < Math.min(r, b) * .85) return '紫色';
  return r + g > b * 2.5 ? '暖棕' : '冷灰';
}
function sourceCategory(text: string, mode: DesignDNA['mode']) {
  if (mode === 'paired') return '鞋类';
  const rules: Array<[RegExp, string]> = [
    [/赛车|f1|motorsport/i, '赛车'], [/汽车|车辆|跑车|car|auto/i, '汽车'], [/包|配饰|bag/i, '包袋/配饰'],
    [/运动|球类|跑步|sport/i, '运动'], [/音乐|唱片|乐器|music/i, '音乐'], [/游戏|数字|电竞|game|cyber/i, '游戏/数字文化'],
    [/服装|时装|穿搭|fashion/i, '设计师时装'], [/潮牌|街头|street/i, '潮牌'], [/奢侈|珠宝|luxury/i, '奢侈品牌'], [/鞋|sneaker|shoe/i, '鞋类'],
  ];
  return rules.find(([pattern]) => pattern.test(text))?.[1] || '艺术';
}

export function projectDesignDNA(input: { mode: DesignDNA['mode']; name: string; note: string; rules: string[]; signals: PhotoSignals }): DesignDNA {
  const validColors = input.signals.design.colors.filter(color => /^#[\dA-F]{6}$/i.test(color.hex) && Number.isFinite(color.percent) && color.percent > 0).slice(0, 8);
  if (!validColors.length) throw new Error('项目未能从照片中提取有效颜色，请使用清晰、非全白的照片后重试。');
  const total = validColors.reduce((sum, color) => sum + color.percent, 0);
  const colors = validColors.map((color, index) => ({ role: index === 0 ? '主色' : index === 1 ? '辅色' : '强调色', name: colorName(color.hex.toUpperCase()), hex: color.hex.toUpperCase(), percent: Math.round(color.percent / total * 100) }));
  colors[0].percent += 100 - colors.reduce((sum, color) => sum + color.percent, 0);
  const source = sourceCategory(`${input.name} ${input.note}`, input.mode);
  const tone = input.signals.design.brightness > 0.7 ? '明亮' : input.signals.design.brightness < 0.35 ? '深沉' : '中明度';
  const intensity = input.signals.design.saturation > 0.55 ? '高饱和' : input.signals.design.saturation < 0.22 ? '低饱和' : '中饱和';
  const expression = input.signals.design.contrast > 0.5 ? '高对比分区，主辅色形成清晰视觉重心' : '低至中对比层次，以色块比例和留白建立节奏';
  const compared = input.mode === 'paired' && input.signals.original?.colors.length;
  const observed = compared ? [`原鞋主色 ${input.signals.original!.colors[0].hex.toUpperCase()} 与成品主色 ${colors[0].hex} 存在可确认的颜色关系变化。`, `成品照片呈现${tone}、${intensity}的整体色彩状态。`] : [`照片采样确认主色为 ${colors[0].name} ${colors[0].hex}，占可见非白区域约 ${colors[0].percent}%。`, `照片呈现${tone}、${intensity}的整体色彩状态。`];
  const noteMeaning = input.note ? `用户说明：${input.note}` : '通过主辅色比例与对比关系表达清晰、可识别的视觉秩序。';
  const structured: DesignDna = {
    tier: 'daily', aliases: [], sourceCategories: [source], season: '实时照片参考',
    sourceNote: `${input.mode === 'paired' ? '原鞋＋设计成品' : '单组灵感图'}；${input.note || '未补充说明'}`,
    evidence: '由本项目直接读取已保存照片并采样非白区域颜色、比例、明暗、饱和度与对比度；文化、材料和制作判断未由像素采样验证。',
    colors, colorRelation: `${tone}、${intensity}；${colors.map(color => `${color.name}${color.percent}%`).join(' / ')}`,
    colorTension: input.signals.design.contrast > .62 ? 5 : input.signals.design.contrast > .42 ? 4 : input.signals.design.contrast > .25 ? 3 : 2,
    expression, logoStrategy: 'Logo 保持原位置、轮廓比例和识别性；仅按当前配色调整对比，不默认放大。',
    meaning: noteMeaning,
    transferability: '将采样所得主辅色比例重新映射到左外侧可设计裁片；左内侧、鞋舌、鞋口、内里、鞋底和原鞋结构保持不变，配对视角仅在真实可见外侧延续同一设计状态。',
    production: '以分区遮罩改色、低覆盖喷色和局部笔绘为候选路径；先核对材料、曲面接缝、遮罩可达性及左右复现，颜料附着、耐折与耐磨必须实鞋试样。',
    commercialTags: ['项目内照片解构', source, tone, intensity], commercialEvidence: '未验证销售、转化或市场表现。',
  };
  return {
    version: 1, mode: input.mode, referenceType: source === '鞋类' ? 'shoe' : 'cross_category',
    summary: `${input.name}：项目内照片采样得到${colors.map(color => `${color.name} ${color.percent}%`).join('、')}；${expression}。`,
    confidence: input.mode === 'paired' ? 'medium' : 'low', observedChanges: observed,
    boundaries: ['原图观察：仅记录照片中可计算的颜色、比例、明暗、饱和度和对比关系。', '网站可用范围：只转译到左外侧允许区域；左内侧和全部锁定区保持上传原鞋。'],
    palette: colors.map(color => `${color.name} ${color.hex} ${color.percent}%`), composition: expression,
    techniques: ['分区改色', '低覆盖喷色', '局部笔绘'], materialFit: ['材料类型无法由颜色采样可靠确认，制作前需按实鞋分区试样。'],
    emotion: [tone, intensity], cultureElements: [], meaning: noteMeaning,
    reusablePatterns: ['复用主辅强调色的比例关系与对比强度，不复制原作品具体图形。', '按左外侧裁片重新组织视觉重心和留白。'],
    avoidCopying: ['不复制品牌、角色、文字、编号和具体作品图形。', '不把左外侧图案复制到左内侧。'],
    uncertainties: ['项目内自动解构不推断无法由像素采样确认的文化来源、材料种类和制作参数。', ...input.rules.slice(0, 2).map(rule => `当前启用规则：${rule}`)], designDna: structured,
  };
}

export function parseDesignDNA(content: string, mode: DesignDNA['mode']): DesignDNA {
  const unwrapped = content.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  const firstBrace = unwrapped.indexOf('{'), lastBrace = unwrapped.lastIndexOf('}');
  const clean = firstBrace >= 0 && lastBrace > firstBrace ? unwrapped.slice(firstBrace, lastBrace + 1) : unwrapped;
  let value: Record<string, unknown>;
  try { value = JSON.parse(clean); } catch { throw new Error('解构模型未返回完整的结构化结果，请重试或更换照片解构模型。'); }
  if (!value || typeof value !== 'object')
    throw new Error('解构模型返回的内容不是有效结构，请重试或更换照片解构模型。');
  const referenceType = value.referenceType === 'cross_category' ? 'cross_category' : 'shoe';
  const usable = value.isUsableReference === true || value.isShoe === true;
  if (!usable || (mode === 'paired' && (value.isShoe !== true || referenceType !== 'shoe')))
    throw new Error(mode === 'paired'
      ? '原鞋＋成品模式只接受可确认的鞋类照片；跨品类灵感图请使用“单组灵感图”。'
      : '未能确认照片中有可转译的设计信息，请使用清晰的产品、服装、配饰、艺术或鞋类照片后重试。');
  const structured = parseDesignDna(value.designDna);
  if (!structured || !structured.sourceCategories.length || structured.sourceCategories.some(category => !sourceCategories.includes(category as typeof sourceCategories[number])))
    throw new Error('解构结果的跨品类 DNA 结构不完整：颜色比例、HEX 色值、来源类别或转译信息有误，尚未更新设计库，请重试。');
  const dna: DesignDNA = {
    version: 1, mode, referenceType, summary: string(value.summary),
    confidence: value.confidence === 'high' ? 'high' : value.confidence === 'low' ? 'low' : 'medium',
    observedChanges: list(value.observedChanges), boundaries: list(value.boundaries),
    palette: list(value.palette), composition: string(value.composition),
    techniques: list(value.techniques), materialFit: list(value.materialFit), emotion: list(value.emotion),
    cultureElements: list(value.cultureElements), meaning: string(value.meaning),
    reusablePatterns: list(value.reusablePatterns), avoidCopying: list(value.avoidCopying),
    uncertainties: list(value.uncertainties),
    designDna: mode === 'paired' ? { ...structured, sourceCategories: ['鞋类'] } : structured,
  };
  if (!dna.summary || !dna.composition || !dna.boundaries.length || !dna.palette.length || !dna.reusablePatterns.length)
    throw new Error('解构结果缺少设计边界、配色或可复用模式，尚未启用，请重试。');
  if (mode === 'design_only') {
    dna.confidence = dna.confidence === 'high' ? 'medium' : dna.confidence;
    dna.uncertainties.unshift('仅提供成品照片，无法确认哪些颜色、图形和材质属于后期定制；观察结果不代表原鞋与成品的真实差异。');
  }
  return dna;
}
