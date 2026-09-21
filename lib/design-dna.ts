import { parseDesignDna, sourceCategories, type DesignDna, type RegionStrategy } from './library-dna';

export type DesignDNA = {
  version: 1 | 2 | 3;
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
  shoeType?: string;
  regionAnalysis?: RegionStrategy[];
  innovationDirections?: string[];
  designDna: DesignDna;
};

export type PhotoColorSignal = { hex: string; percent: number };
export type ShoeRegionId = 'toe' | 'forefoot' | 'midfoot' | 'quarter' | 'heel' | 'sole';
export type PhotoRegionSignal = {
  region: ShoeRegionId;
  colors: PhotoColorSignal[];
  coverage: number;
  brightness: number;
  saturation: number;
  contrast: number;
  edgeDensity: number;
  technique: {
    gradient: number;
    hardMask: number;
    distress: number;
    speckle: number;
    brush: number;
    direction: 'horizontal' | 'vertical' | 'mixed';
  };
};
export type PhotoGroupSignal = {
  colors: PhotoColorSignal[];
  brightness: number;
  saturation: number;
  contrast: number;
  regions?: PhotoRegionSignal[];
  silhouette?: { aspectRatio: number; upperCoverage: number; edgeDensity: number; candidate: 'high_top' | 'low_profile' | 'technical_layered' | 'balanced' };
  analysisResolution?: { width: number; height: number };
  views?: PhotoViewSignal[];
};
export type PhotoViewSignal = {
  viewId: string;
  colors: PhotoColorSignal[];
  brightness: number;
  saturation: number;
  contrast: number;
  regions: PhotoRegionSignal[];
  silhouette: NonNullable<PhotoGroupSignal['silhouette']>;
};
export type PhotoSignals = {
  design: PhotoGroupSignal;
  original?: PhotoGroupSignal;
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

function shoeType(text: string, signal: PhotoGroupSignal) {
  const named: Array<[RegExp, string]> = [
    [/高帮|high[ -]?top|篮球/i, '高帮／篮球鞋型'], [/跑鞋|running|竞速/i, '跑鞋／技术运动鞋型'],
    [/板鞋|skate/i, '低帮板鞋型'], [/老爹鞋|chunky/i, '厚底多层鞋型'], [/靴|boot/i, '靴型'],
    [/休闲|casual|德训/i, '低帮休闲鞋型'],
  ];
  const explicit = named.find(([pattern]) => pattern.test(text));
  if (explicit) return explicit[1];
  return ({ high_top: '高帮鞋型', low_profile: '低帮修长鞋型', technical_layered: '多层裁片运动鞋型', balanced: '常规低帮鞋型' } as const)[signal.silhouette?.candidate || 'balanced'];
}

export function targetShoeStructurePrompt(signal: PhotoGroupSignal) {
  return `${targetShoeStructureEvidence(signal)}。必须先以原始左外侧图建立互斥表面地图，分清保护区、受限辅助网面和可选主设计实体表面；再按介入方法建立整体设计版图。除精准极简外，版图必须包含一个完整大主场或长路径，并联动必要辅助表面，不能只做少量颜色变化。网面不作主画布；相邻主设计到达网面时可用局部低覆盖薄喷或稀疏手绘自然延续，避免突兀空白，同时保持原底色和网孔纹理占主导。高帮低帮与鞋帮厚薄只影响主场选择，不要求全部表面修改。按当前鞋型的真实裁片、曲率、折弯、Logo 和材料边界重新分配历史部位基因；参考鞋型不同则保留关系、舍弃不匹配落位。`;
}

export function targetShoeStructureEvidence(signal: PhotoGroupSignal) {
  const type = shoeType('', signal);
  const regions = (signal.regions || []).filter(item => item.region !== 'sole' && item.coverage >= 4).sort((a, b) => b.coverage - a.coverage).slice(0, 4);
  const views = signal.views || [];
  const resolution = signal.analysisResolution ? `${signal.analysisResolution.width}×${signal.analysisResolution.height}` : '基础精度';
  const viewLabels: Readonly<Record<string, string>> = { left_outer: '左外侧', left_inner: '左内侧', pair_heels: '后跟', pair_45: '45°', pair_top: '俯视' };
  const supplied = views.map(view => viewLabels[view.viewId] || view.viewId).join('、');
  const detailed = views
    .filter(view => ['left_outer', 'left_inner', 'pair_heels', 'pair_top'].includes(view.viewId))
    .map(view => {
      const active = view.regions.filter(item => item.region !== 'sole' && item.coverage >= 5).sort((a, b) => b.edgeDensity - a.edgeDensity)[0];
      return `${viewLabels[view.viewId] || view.viewId}${active ? `的${regionLabels[active.region]}纹理较强` : '已核对轮廓'}`;
    })
    .join('、');
  return `当前上传原鞋结构：${type}；已逐张分析${views.length || 1}个视角（${supplied || '左外侧'}，${resolution}）；轮廓高宽比 ${signal.silhouette?.aspectRatio.toFixed(2) || '未确认'}；左外侧主要可见部位：${regions.map(item => `${regionLabels[item.region]}约${Math.round(item.coverage)}%`).join('、') || '按原图裁片判断'}${detailed ? `；跨视角核对：${detailed}` : ''}`;
}

export function strapPhotoPrefilter(signal?: PhotoGroupSignal) {
  const sole = signal?.regions?.find(item => item.region === 'sole');
  const highTop = signal?.silhouette?.candidate === 'high_top';
  const thickSole = Boolean(sole && sole.coverage >= 14);
  const largeTread = Boolean(sole && sole.edgeDensity >= .18 && sole.contrast >= .3);
  return {
    eligible: highTop && thickSole && largeTread,
    highTop,
    thickSole,
    largeTread,
    note: highTop && thickSole && largeTread
      ? '照片初筛同时符合高帮、厚底和大纹路；仍须从五视角确认鞋底前半部存在可嵌入绑带的连续凹槽，确认后才可加绑带'
      : '照片未同时确认高帮、厚底和大纹路，本款禁止增加绑带',
  };
}

const regionLabels: Record<ShoeRegionId, string> = {
  toe: '鞋头', forefoot: '前掌外侧', midfoot: '中腰／Logo 区', quarter: '后腰外侧', heel: '外后跟', sole: '鞋底候选区',
};

function visualTechniqueCandidates(item: PhotoRegionSignal, before?: PhotoRegionSignal) {
  const changed = (key: keyof PhotoRegionSignal['technique'], minimum: number, delta: number) => {
    if (key === 'direction') return false;
    const value = item.technique[key] as number, previous = before?.technique?.[key] as number | undefined;
    return value >= minimum && (previous === undefined || value - previous >= delta);
  };
  const direction = ({ horizontal: '沿鞋身前后方向', vertical: '沿鞋面上下方向', mixed: '混合方向' } as const)[item.technique.direction];
  const candidates: string[] = [];
  if (changed('gradient', .08, .025)) candidates.push(`${direction}的柔边渐变／晕染`);
  if (changed('hardMask', .08, .025)) candidates.push('硬边遮罩分色');
  if (changed('distress', .24, .04)) candidates.push('做旧擦染／斑驳层次');
  if (changed('speckle', .05, .02)) candidates.push('喷点颗粒／局部飞溅');
  if (changed('brush', .12, .035)) candidates.push(`${direction}的干刷／手绘笔触`);
  return candidates;
}

function regionStrategies(signals: PhotoSignals, type: string): RegionStrategy[] {
  const original = new Map((signals.original?.regions || []).map(item => [item.region, item]));
  return (signals.design.regions || []).map((item) => {
    const before = original.get(item.region);
    const color = item.colors[0]?.hex || '未提取';
    const changed = before?.colors[0]?.hex && before.colors[0].hex !== color
      ? `原图主色 ${before.colors[0].hex} → 成品主色 ${color}` : `成品主色 ${color}`;
    const candidates = visualTechniqueCandidates(item, before);
    const observed = `${changed}；约占可见鞋体 ${Math.round(item.coverage)}%；${item.contrast > .48 ? '对比清晰' : '层次柔和'}，${item.edgeDensity > .28 ? '边缘／线条较密' : '大面或留白较多'}；视觉工艺信号：渐变${Math.round(item.technique.gradient * 100)}、硬边${Math.round(item.technique.hardMask * 100)}、做旧${Math.round(item.technique.distress * 100)}、颗粒${Math.round(item.technique.speckle * 100)}、笔触${Math.round(item.technique.brush * 100)}`;
    const technique = item.region === 'sole' ? '保护并保持原样，不从成品提炼改色工艺'
      : candidates.length ? `${candidates.join('＋')}；仅作为照片视觉候选，按实鞋材料试样确认`
      : item.contrast > .5 ? '局部叠色或分区改色候选；照片未检出明确特殊表面手段，需人工核对'
      : '低覆盖层次与留白候选；照片未检出明确特殊表面手段，需人工核对';
    const transfers: Record<ShoeRegionId, string> = {
      toe: `保护${type}鞋头前包边并减少设计；鞋头鞋面可按曲率与折弯区转译为一个独立大图案，或延续外侧主设计的新图案`,
      forefoot: `顺应${type}前掌弯折与裁片边缘，避免跨越高磨损正面`,
      midfoot: `作为左外侧主设计区，按${type}真实裁片、Logo 和材料边界重排`,
      quarter: `连接中腰与后跟，按${type}后腰裁片控制密度和视觉重心`,
      heel: `沿用同一主设计语言，可形成新的延续图案，但不改变后跟结构`,
      sole: '锁定鞋底形状、颜色、纹理和边缘，不把历史成品鞋底变化转译到新鞋',
    };
    return { region: regionLabels[item.region], observed, technique, transfer: transfers[item.region], confidence: item.region === 'sole' ? 'low' : 'medium' };
  });
}

export function projectDesignDNA(input: { mode: DesignDNA['mode']; name: string; note: string; rules: string[]; signals: PhotoSignals }): DesignDNA {
  const validColors = input.signals.design.colors.filter(color => /^#[\dA-F]{6}$/i.test(color.hex) && Number.isFinite(color.percent) && color.percent > 0).slice(0, 8);
  if (!validColors.length) throw new Error('项目未能从照片中提取有效颜色，请使用清晰、非全白的照片后重试。');
  const total = validColors.reduce((sum, color) => sum + color.percent, 0);
  const colors = validColors.map((color, index) => ({ role: index === 0 ? '主色' : index === 1 ? '辅色' : '强调色', name: colorName(color.hex.toUpperCase()), hex: color.hex.toUpperCase(), percent: Math.round(color.percent / total * 100) }));
  colors[0].percent += 100 - colors.reduce((sum, color) => sum + color.percent, 0);
  const source = sourceCategory(`${input.name} ${input.note}`, input.mode);
  const type = shoeType(`${input.name} ${input.note}`, input.signals.design);
  const tone = input.signals.design.brightness > 0.7 ? '明亮' : input.signals.design.brightness < 0.35 ? '深沉' : '中明度';
  const intensity = input.signals.design.saturation > 0.55 ? '高饱和' : input.signals.design.saturation < 0.22 ? '低饱和' : '中饱和';
  const expression = input.signals.design.contrast > 0.5 ? '高对比分区，主辅色形成清晰视觉重心' : '低至中对比层次，以色块比例和留白建立节奏';
  const compared = input.mode === 'paired' && input.signals.original?.colors.length;
  const observed = compared ? [`原鞋主色 ${input.signals.original!.colors[0].hex.toUpperCase()} 与成品主色 ${colors[0].hex} 存在可确认的颜色关系变化。`, `成品照片呈现${tone}、${intensity}的整体色彩状态。`] : [`照片采样确认主色为 ${colors[0].name} ${colors[0].hex}，占可见非白区域约 ${colors[0].percent}%。`, `照片呈现${tone}、${intensity}的整体色彩状态。`];
  const noteMeaning = input.note ? `用户说明：${input.note}` : '通过主辅色比例与对比关系表达清晰、可识别的视觉秩序。';
  const regions = regionStrategies(input.signals, type);
  const detectedTechniques = [...new Set(regions.filter(item => item.region !== '鞋底候选区').flatMap(item => item.technique.split(/[＋；]/)).filter(item => /渐变|晕染|遮罩|做旧|斑驳|喷点|飞溅|干刷|笔触/.test(item)))].slice(0, 8);
  const innovations = [
    '可从历史部位基因中选择 1–3 项，改变尺度、密度、方向或主次后再组合，禁止整套照搬。',
    `优先把历史因素重新适配到当前${type}的真实裁片；不合适的部位关系应舍弃。`,
    '每款加入至少一个历史记录之外的新因素，可来自构图、留白、笔触、节奏或配色关系，并保持原鞋硬边界。',
  ];
  const structured: DesignDna = {
    tier: 'daily', aliases: [], sourceCategories: [source], season: '实时照片参考',
    sourceNote: `${input.mode === 'paired' ? '原鞋＋设计成品' : '单组灵感图'}；${input.note || '未补充说明'}`,
    evidence: '由本项目直接读取已保存照片，采样非白区域颜色、比例、明暗、饱和度、软硬边变化、局部斑驳、方向差异、鞋体纵向部位与轮廓比例；渐变、遮罩、做旧、喷点和笔触均为视觉工艺候选，材料与实际制作步骤仍需人工核对。',
    colors, colorRelation: `${tone}、${intensity}；${colors.map(color => `${color.name}${color.percent}%`).join(' / ')}`,
    colorTension: input.signals.design.contrast > .62 ? 5 : input.signals.design.contrast > .42 ? 4 : input.signals.design.contrast > .25 ? 3 : 2,
    expression, logoStrategy: '先判断 Logo 本体材质；非金属 Logo 是可设计表面，可整面换色、渐变、喷色或描边，大 Logo 可成为主视觉，多字母可逐字母配色；金属 Logo 保留原金属色泽。所有 Logo 保持原位置、轮廓、比例、字形、拼写、顺序、间距、方向、构成数量和识别性，不默认放大。',
    meaning: noteMeaning,
    transferability: '将采样所得主辅色比例重新映射到左外侧可设计裁片；左内侧、鞋舌、鞋口、内里、鞋底和原鞋结构保持不变，配对视角仅在真实可见外侧延续同一设计状态。',
    production: `${detectedTechniques.length ? `照片检出的视觉工艺候选：${detectedTechniques.join('、')}` : '照片未检出明确特殊表面手段，以低覆盖改色为候选'}；先核对材料、曲面接缝、遮罩可达性及左右复现，颜料附着、耐折与耐磨必须实鞋试样。`,
    commercialTags: ['项目内照片解构', source, type, tone, intensity], commercialEvidence: '未验证销售、转化或市场表现。',
    shoeType: type, regionStrategies: regions, innovationDirections: innovations,
  };
  return {
    version: 3, mode: input.mode, referenceType: source === '鞋类' ? 'shoe' : 'cross_category',
    summary: `${input.name}：识别为${type}；项目内照片采样得到${colors.map(color => `${color.name} ${color.percent}%`).join('、')}；完成 ${regions.length} 个鞋部位的视觉与工艺提炼。`,
    confidence: input.mode === 'paired' ? 'medium' : 'low', observedChanges: observed,
    boundaries: ['原图观察：仅记录照片中可计算的颜色、比例、明暗、饱和度和对比关系。', '网站可用范围：只转译到左外侧允许区域；左内侧和全部锁定区保持上传原鞋。'],
    palette: colors.map(color => `${color.name} ${color.hex} ${color.percent}%`), composition: expression,
    techniques: detectedTechniques.length ? detectedTechniques : ['局部叠色', '低覆盖改色', '保留材质纹理'], materialFit: ['材料类型无法由照片视觉特征可靠确认，制作前需按实鞋分区试样。'],
    emotion: [tone, intensity], cultureElements: [], meaning: noteMeaning,
    reusablePatterns: [...regions.filter(item => item.region !== '鞋底候选区').slice(0, 5).map(item => `${item.region}：${item.transfer}`), '复用部位之间的主次、呼应、密度和工艺关系，不复制原作品具体图形。'],
    avoidCopying: ['不复制品牌、角色、文字、编号和具体作品图形。', '不把左外侧图案复制到左内侧。'],
    uncertainties: ['鞋头方向、部位分区和鞋型由轮廓比例启发式判断，使用前应结合照片角度人工核对。', '项目内自动解构不推断无法由像素采样确认的文化来源、材料种类和制作参数。', ...input.rules.slice(0, 2).map(rule => `当前启用规则：${rule}`)],
    shoeType: type, regionAnalysis: regions, innovationDirections: innovations, designDna: structured,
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
    version: value.version === 3 ? 3 : value.version === 2 ? 2 : 1, mode, referenceType, summary: string(value.summary),
    confidence: value.confidence === 'high' ? 'high' : value.confidence === 'low' ? 'low' : 'medium',
    observedChanges: list(value.observedChanges), boundaries: list(value.boundaries),
    palette: list(value.palette), composition: string(value.composition),
    techniques: list(value.techniques), materialFit: list(value.materialFit), emotion: list(value.emotion),
    cultureElements: list(value.cultureElements), meaning: string(value.meaning),
    reusablePatterns: list(value.reusablePatterns), avoidCopying: list(value.avoidCopying),
    uncertainties: list(value.uncertainties),
    shoeType: string(value.shoeType), innovationDirections: list(value.innovationDirections),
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
