import type { DesignStyleTheme } from './design-style-themes';

export type ShoeBaseTone = 'black' | 'white' | 'other';
export type ColorDna = {
  name: string;
  base: 'black' | 'white';
  colors: string;
  ratio: string;
  placement: string;
  finish: string;
  styleAffinity: readonly string[];
  sourceKind?: 'curated' | 'library';
  sourceKey?: string;
  sourceId?: string;
  sourceLabel?: string;
  colorRelation?: string;
  selectionMode?: 'single-accent' | 'two-color' | 'multi-color';
  structuredColors?: { role: string; name: string; hex: string; percent: number }[];
};

export type ColorLibrarySeed = {
  id: string;
  name: string;
  category: string;
  status: string;
  palette: string[];
  techniques: string[];
  emotion: string[];
  trendScore: number;
  updatedAt: string;
  designDna?: {
    colors: { role: string; name: string; hex: string; percent: number }[];
    colorRelation: string;
    expression: string;
  };
};

const black = (name: string, colors: string, ratio: string, placement: string, finish: string, styleAffinity: readonly string[]): ColorDna =>
  ({ name, base: 'black', colors, ratio, placement, finish, styleAffinity, sourceKind: 'curated', sourceKey: `curated:${name}`, sourceLabel: '认证配色库' });
const white = (name: string, colors: string, ratio: string, placement: string, finish: string, styleAffinity: readonly string[]): ColorDna =>
  ({ name, base: 'white', colors, ratio, placement, finish, styleAffinity, sourceKind: 'curated', sourceKey: `curated:${name}`, sourceLabel: '认证配色库' });

export const colorDnaLibrary: readonly ColorDna[] = [
  black('黑底Tiffany蓝描边', '原黑＋Tiffany蓝＋极少冷银', '黑 72% / Tiffany蓝 20% / 银 8%', 'Tiffany蓝用于 Logo 完整描边、外侧鞋帮一条主路径；普通鞋带可整条离鞋染色或换新，任何快速鞋带保持原样；银只作细小节点', '哑光黑与清亮Tiffany蓝形成光泽反差', ['甜酷','极简主义','简约','街头','法式']),
  black('黑底电光蓝', '原黑＋电光蓝＋深钴蓝', '黑 68% / 电光蓝 20% / 深蓝 12%', '电光蓝建立外侧主图，深蓝做向后腰衰减的层次', '冷光渐变与清晰遮罩边缘', ['赛博','机能','暗黑','街头']),
  black('黑底古金', '原黑＋香槟金＋古铜金', '黑 76% / 香槟金 16% / 古铜 8%', '金色集中在 Logo 描边、结构线或一个完整外侧裁片，避免满鞋金色', '金属色薄喷、哑亮对比与细边叠层', ['哥特','复古油滑风','法式','美式','暗黑']),
  black('黑红旧银', '原黑＋深红＋旧银', '黑 65% / 深红 23% / 旧银 12%', '深红承担斜向主势，旧银用于断续轮廓和节点', '擦染、撕裂式遮罩与旧银干刷', ['朋克','哥特','废土','街头']),
  black('黑紫洋红夜光', '原黑＋深紫＋洋红＋少量冷蓝', '黑 62% / 紫 20% / 洋红 12% / 蓝 6%', '紫洋红形成外侧纵深云团，冷蓝只在高光边缘出现', '多层透明色雾与密度渐变', ['赛博','暗黑','甜酷','二次元']),
  black('黑底酸绿警示', '原黑＋酸性绿＋少量白', '黑 73% / 酸绿 20% / 白 7%', '酸绿用于一条功能路径、Logo 轮廓和两个小节点', '硬边遮罩与反光感描边', ['机能','朋克','军旅','工装']),
  black('黑青紫渐变', '原黑＋青绿＋紫罗兰', '黑 65% / 青绿 20% / 紫 15%', '从外侧前掌青绿过渡至后腰紫色，Logo 保持清晰对比', '整片透明渐变与局部颗粒光晕', ['赛博','甜酷','暗黑']),
  black('黑灰白单色层级', '原黑＋炭灰＋冷白', '黑 70% / 灰 22% / 白 8%', '依靠大留白切入、灰阶材质和一条白色边界建立层次', '哑光、半光与细线对比', ['极简主义','简约','日系','法式']),
  black('黑底粉红关怀', '原黑＋关怀粉红＋柔白', '黑 68% / 粉红 24% / 白 8%', '粉红以抽象丝带曲线贯穿外侧，白色只提亮希望节点', '柔边渐变和连续高光描边', ['乳腺癌公益关怀','甜酷','街头']),
  black('黑橄榄沙色装备', '原黑＋橄榄绿＋沙色', '黑 60% / 橄榄 25% / 沙色 15%', '橄榄形成模块主区，沙色标出路径与加固视觉', '哑光分色、模板喷绘和材料反差', ['军旅','机能','工装','山系']),
  black('黑墨朱砂', '原黑＋墨灰＋朱砂红', '黑 70% / 墨灰 18% / 朱砂 12%', '墨灰形成流向，朱砂只落在主势终点和 Logo 对比边', '泼墨飞白、干湿边界与小面积印色感', ['国风','泼墨','暗黑']),
  black('黑底彩虹折光', '原黑＋低面积光谱渐变', '黑 78% / 彩虹光谱 22%', '彩虹只形成一条连续折光带或 Logo 内渐变，其他区域保持黑色呼吸', '薄层虹彩渐变与光泽变化', ['甜酷','赛博','涂鸦','二次元']),
  white('白底Tiffany蓝银', '原白＋Tiffany蓝＋冷银', '白 68% / Tiffany蓝 23% / 银 9%', 'Tiffany蓝用于 Logo 完整描边、外侧主裁片或连续线带；银做克制高光', '干净硬边、清亮Tiffany蓝喷色与银色细节', ['甜美','极简主义','简约','法式','日系']),
  white('白底彩虹渐变', '原白＋完整光谱渐变', '白 62% / 彩虹光谱 38%', '彩虹跨一至两块完整外侧裁片连续过渡，或进入 Logo 内部；保留大面积白底', '透明叠色、柔顺全光谱渐变且不形成脏灰中间色', ['甜美','二次元','涂鸦','甜酷']),
  white('白底钴蓝亮橙', '原白＋钴蓝＋亮橙', '白 58% / 蓝 28% / 橙 14%', '钴蓝做完整主形，亮橙只在鞋眼、Logo 边或后腰形成三点呼应', '硬边大色块与局部柔喷过渡', ['撞色','街头','美式','山系']),
  white('白底海军蓝酒红', '原白＋海军蓝＋酒红', '白 60% / 海军蓝 27% / 酒红 13%', '海军蓝建立复古条带，酒红用于 Logo 或后腰收尾', '复古包边、细滚色与轻磨旧', ['美式','复古油滑风','法式']),
  white('米白靛蓝', '米白／原白＋靛蓝＋少量炭灰', '白 68% / 靛蓝 25% / 灰 7%', '靛蓝顺真实裁片边界集中使用，灰色保持低调连接', '纤维吸收感、细边分色和克制层次', ['日系','工装','简约','国风']),
  white('白底朱砂水墨', '原白＋墨灰＋朱砂', '白 65% / 墨灰 25% / 朱砂 10%', '墨色大势留出呼吸，朱砂作为单一焦点或 Logo 对比边', '水墨浓淡、飞白和受控晕染', ['国风','泼墨','极简主义']),
  white('白底森林木色', '原白＋森林绿＋木棕＋苔绿', '白 55% / 森林绿 25% / 木棕 12% / 苔绿 8%', '绿色形成叶脉主区，木棕稳定后腰，苔绿做自然节点', '柔边地貌渐变与植物脉络', ['森系','山系','波西米亚风']),
  white('奶油酒红香槟金', '奶油白＋酒红＋香槟金', '奶油白 64% / 酒红 25% / 金 11%', '酒红承担优雅主曲线，香槟金只描 Logo 或结构细边', '顺滑漆感、细边金色与柔和光泽', ['法式','复古油滑风','哥特']),
  white('白底橄榄亮橙', '原白＋橄榄绿＋亮橙＋石灰灰', '白 52% / 橄榄 28% / 灰 12% / 橙 8%', '橄榄与灰构成户外分区，橙色只标出路径节点', '哑光模块、等高线和反光感强调', ['山系','军旅','工装','机能']),
  white('白底粉红关怀', '原白＋关怀粉红＋暖灰', '白 66% / 粉红 27% / 灰 7%', '粉红抽象丝带作为主线，暖灰稳定背景层级并保持温和', '柔和渐变、连续曲线和克制高光', ['乳腺癌公益关怀','甜美','法式']),
  white('白底天空蓝淡紫', '原白＋天空蓝＋淡紫＋少量粉色', '白 60% / 蓝 22% / 紫 12% / 粉 6%', '蓝紫在完整外侧裁片形成轻柔渐变，粉色只作微小呼应', '透明柔喷、珍珠感亮度与细腻过渡', ['甜美','甜酷','二次元']),
  white('白底陶土绿松石', '暖白＋陶土橙＋绿松石＋靛蓝', '暖白 48% / 陶土 25% / 绿松石 17% / 靛蓝 10%', '自由曲线与重复节奏跨外侧展开，深靛蓝负责收束', '手绘线纹、晕染和原创重复节奏', ['波西米亚风','森系','涂鸦']),
  white('白底黑金极简', '原白＋深黑＋香槟金', '白 70% / 黑 23% / 金 7%', '黑色建立唯一主形，金色仅用于 Logo 细描边或一个终止点', '精确遮罩、细金线与大留白', ['极简主义','简约','法式']),
];

function shuffled<T>(items: readonly T[], randomIndex: (length: number) => number) {
  const result = [...items];
  for (let end = result.length - 1; end > 0; end--) {
    const raw = randomIndex(end + 1);
    const index = Number.isInteger(raw) ? Math.max(0, Math.min(end, raw)) : 0;
    [result[end], result[index]] = [result[index], result[end]];
  }
  return result;
}

function libraryColorDna(entry: ColorLibrarySeed, baseTone: ShoeBaseTone): ColorDna | undefined {
  const structured = entry.designDna?.colors?.filter(color => color.name && /^#[\da-f]{6}$/i.test(color.hex));
  const palette = structured?.length
    ? structured.map(color => `${color.role} ${color.name} ${color.hex}`).join(' / ')
    : entry.palette.filter(Boolean).join(' / ');
  if (!palette) return undefined;
  const ratio = structured?.length
    ? structured.map(color => `${color.name} ${color.percent}%`).join(' / ')
    : '以原鞋主色为底，按当前鞋型重新确定主色、辅助色和强调色面积';
  return {
    name: `${entry.category === 'trend' ? '每日趋势' : '设计资料'} · ${entry.name}`,
    base: baseTone === 'black' ? 'black' : 'white',
    colors: palette,
    ratio,
    placement: '颜色落位不继承参考鞋；先匹配原鞋主色，再按当前鞋的真实可设计区域重新组织',
    finish: entry.techniques.join('、') || entry.designDna?.expression || '由整体设计选择合适的表面表达',
    styleAffinity: entry.emotion,
    sourceKind: 'library',
    sourceKey: `library:${entry.id}`,
    sourceId: entry.id,
    sourceLabel: `${entry.category === 'trend' ? '每日趋势资料' : '已启用设计资料'}「${entry.name}」`,
    colorRelation: entry.designDna?.colorRelation || '依据资料中的综合色彩关系，并与原鞋主色校准',
    structuredColors: structured?.map(color => ({ ...color })),
  };
}

function adaptToBase(color: ColorDna, baseTone: ShoeBaseTone): ColorDna {
  if (baseTone !== 'other' || color.sourceKind === 'library') return color;
  return {
    ...color,
    name: `原鞋主色适配 · ${color.name}`,
    colors: color.colors.replace(/原黑|原白|米白／原白|奶油白|暖白/g, '保留原鞋主色'),
    ratio: color.ratio.replace(/^(黑|白|米白|奶油白|暖白)/, '原鞋主色'),
    placement: color.placement.replace(/黑色|白色|白底|黑底|米白/g, '原鞋主色').replace(/保持黑色/g, '保留原鞋主色'),
  };
}

function hueFamily(hex: string) {
  const value = hex.replace('#', '');
  if (!/^[\da-f]{6}$/i.test(value)) return '';
  const [red, green, blue] = [0, 2, 4].map(offset => parseInt(value.slice(offset, offset + 2), 16) / 255);
  const maximum = Math.max(red, green, blue);
  const minimum = Math.min(red, green, blue);
  const delta = maximum - minimum;
  if (delta < 0.12) return 'achromatic';
  let hue = maximum === red
    ? ((green - blue) / delta) % 6
    : maximum === green
      ? (blue - red) / delta + 2
      : (red - green) / delta + 4;
  hue = (hue * 60 + 360) % 360;
  if (hue < 15 || hue >= 345) return 'red';
  if (hue < 45) return maximum < 0.55 ? 'brown' : 'orange';
  if (hue < 70) return 'yellow-gold';
  if (hue < 165) return 'green';
  if (hue < 195) return 'cyan';
  if (hue < 255) return 'blue';
  if (hue < 300) return 'purple';
  return 'pink';
}

/** Groups differently named DNA rows by the color relationship people actually see. */
export function colorDnaFamilyKey(color: Pick<ColorDna, 'name' | 'colors' | 'structuredColors'>) {
  const evidence = `${color.name} ${color.colors} ${(color.structuredColors || []).map(item => `${item.name} ${item.hex}`).join(' ')}`.toLocaleLowerCase();
  const families = new Set<string>();
  const keywordFamilies: Array<[string, RegExp]> = [
    ['red', /红|朱砂|猩红|绯|赤|burgundy|crimson|\bred\b/u],
    ['orange', /橙|橘|陶土|珊瑚|orange|terracotta/u],
    ['yellow-gold', /黄|金|香槟|琥珀|柠檬|gold|yellow|champagne/u],
    ['green', /绿|橄榄|苔|森林|酸性绿|olive|moss|forest|lime/u],
    ['cyan', /tiffany|蒂芙尼|青绿|绿松石|湖蓝|cyan|turquoise|teal/u],
    ['blue', /蓝|靛|钴|海军|blue|indigo|navy|cobalt/u],
    ['purple', /紫|薰衣草|purple|violet|lavender/u],
    ['pink', /粉|洋红|玫红|pink|magenta/u],
    ['brown', /棕|木色|焦糖|咖啡|brown|tan|caramel/u],
  ];
  for (const [family, pattern] of keywordFamilies)
    if (pattern.test(evidence)) families.add(family);
  for (const item of color.structuredColors || []) {
    const family = hueFamily(item.hex);
    if (family) families.add(family);
  }
  const chromatic = [...families].filter(family => family !== 'achromatic').sort();
  return chromatic.length ? chromatic.join('+') : 'achromatic';
}

export function buildBatchColorPlan(
  themes: readonly DesignStyleTheme[],
  baseTone: ShoeBaseTone,
  randomIndex: (length: number) => number,
  librarySeeds: readonly ColorLibrarySeed[] = [],
  excludedSourceKeys: ReadonlySet<string> = new Set(),
  supportingStyleNames: readonly (readonly string[])[] = [],
  excludedFamilyKeys: ReadonlySet<string> = new Set(),
) {
  const baseMatched = baseTone === 'other' ? [...colorDnaLibrary] : colorDnaLibrary.filter(item => item.base === baseTone);
  const unusedCurated = baseMatched.filter(item => !excludedSourceKeys.has(item.sourceKey || ''));
  const preferred = unusedCurated.length ? unusedCurated : baseMatched;
  const eligibleLibrary = librarySeeds.filter(entry => entry.status === 'active' && entry.category !== 'rule' && entry.category !== 'material');
  const toColorDna = (entries: readonly ColorLibrarySeed[]) => shuffled(entries, randomIndex)
    .sort((left, right) => right.trendScore - left.trendScore || right.updatedAt.localeCompare(left.updatedAt))
    .map(entry => libraryColorDna(entry, baseTone))
    .filter((item): item is ColorDna => Boolean(item));
  // Daily trend colors lead the live source queue; other approved library colors
  // follow it. Random order is retained among entries with the same trend weight.
  const liveAll = [
    ...toColorDna(eligibleLibrary.filter(entry => entry.category === 'trend')),
    ...toColorDna(eligibleLibrary.filter(entry => entry.category !== 'trend')),
  ];
  const unusedLive = liveAll.filter(item => !excludedSourceKeys.has(item.sourceKey || ''));
  const live = unusedLive.length ? unusedLive : liveAll;
  const result: ColorDna[] = [];
  const selectionModes = shuffled(['single-accent', 'two-color', 'multi-color'] as const, randomIndex);
  const usedPaletteNames = new Set<string>();
  const usedFamilyKeys = new Set(excludedFamilyKeys);
  let liveAvailable = [...live];
  let curatedAvailable = shuffled(preferred, randomIndex);
  for (let index = 0; index < themes.length; index++) {
    if (!liveAvailable.length) liveAvailable = [...live];
    if (!curatedAvailable.length) curatedAvailable = shuffled(preferred, randomIndex);
    // Current library evidence enters every batch. Curated palettes remain in use,
    // but neither source is permanently bound to a style or theme.
    const useLive = Boolean(liveAvailable.length) && (index % 2 === 0 || !curatedAvailable.length);
    let pool = useLive ? liveAvailable : curatedAvailable;
    const freshByFamily = pool.filter(item => !usedFamilyKeys.has(colorDnaFamilyKey(item)));
    if (freshByFamily.length) pool = freshByFamily;
    const freshByName = pool.filter(item => !usedPaletteNames.has(item.name.replace(/^(?:每日趋势|设计资料)\s*·\s*/u, '')));
    if (freshByName.length) pool = freshByName;
    const activeStyleNames = new Set([themes[index]?.name, ...(supportingStyleNames[index] || [])].filter(Boolean));
    const matchingIndexes = useLive
      ? []
      : pool.flatMap((item, poolIndex) => item.styleAffinity.some(name => activeStyleNames.has(name)) ? [poolIndex] : []);
    const selectedIndex = matchingIndexes.length
      ? matchingIndexes[Math.max(0, Math.min(matchingIndexes.length - 1, randomIndex(matchingIndexes.length)))]
      : Math.max(0, Math.min(pool.length - 1, randomIndex(pool.length)));
    const [selected] = pool.splice(selectedIndex, 1);
    // When a filtered view was used, remove the same record from its source
    // queue too. This prevents a library copy and curated copy of the same
    // palette from appearing twice in one batch.
    if (useLive) liveAvailable = liveAvailable.filter(item => item.sourceKey !== selected.sourceKey);
    else curatedAvailable = curatedAvailable.filter(item => item.sourceKey !== selected.sourceKey);
    usedPaletteNames.add(selected.name.replace(/^(?:每日趋势|设计资料)\s*·\s*/u, ''));
    usedFamilyKeys.add(colorDnaFamilyKey(selected));
    result.push({
      ...adaptToBase(selected, baseTone),
      selectionMode: selectionModes[index % selectionModes.length],
    });
  }
  return result;
}

export function colorDnaPrompt(
  color: ColorDna,
  detectedBase: ShoeBaseTone,
  wholePanel = false,
  originalColorEvidence = '',
  styleColorDirection = '',
) {
  const coverageRule = wholePanel
    ? '当前构图允许大色面：按介入方法建立完整的整体设计版图，用一个完整大主场、多个相连实体色面或一条完整长路径形成有分量的主视觉，不设固定表面数量。不得把全部鞋面、全部皮革或所有可设计裁片统一改成同一综合色；原鞋色应作为有意的呼吸区，而不是迫使设计缩成小点缀。非金属Logo、原有型号文字与品牌条纹可在构图需要时参与配色并与承载面形成关系。真实开放网布、飞织和开放针织只作受限辅助延伸面，可用局部低覆盖薄喷、轻画或断续笔触承接相邻主设计；原底色与纹理必须占主导，禁止整片换色或作为主画布。'
    : '当前构图不是全鞋统一换底色方案：按设计介入方法建立一个完整大主场或长路径，并用相关辅助表面形成清楚的主辅面积、冷暖、明暗和强调色关系；除精准极简外，禁止只改小Logo、细边条或零散小色块。原鞋底色可以作为有意留白，但不能让成品看起来几乎没设计。非金属Logo、原有型号文字与品牌条纹可按当前整体构图参与。真实开放网布、飞织和开放针织只作为受限辅助延伸面，以局部低覆盖薄喷、轻画或断续笔触承接相邻主设计；原底色与纹理必须占主导，禁止整片换色或作为主画布。';
  const selection = color.selectionMode === 'single-accent'
    ? '本稿采用单一强调色关系：从资料候选色中选择一个最适合原鞋主色的关键色，其余依靠原鞋色、明暗和材质建立层级。'
    : color.selectionMode === 'two-color'
      ? '本稿采用双色关系：从资料候选色中选择两个兼容色，明确主辅、冷暖或明度关系。'
      : '本稿采用多色层级：使用资料中三种或以上有依据的颜色，建立主色、辅助色和少量强调色，禁止逐裁片平均分色。';
  return `配色是风格落地的第一视觉层。风格主色系方向=${styleColorDirection || '由主风格情绪与原鞋主色共同确定'}；这是一组可变化的综合色彩关系，不是每次照抄的固定色号。先从该方向与原鞋主色中确定一个核心主色系，再增加相容的辅助色、强调色或缓冲色，形成完整配色；禁止先画风格名称对应的物件再找颜色填充。配色来源=${color.sourceLabel || '认证配色库'}；配色种子=${color.name}；原鞋主色=${originalColorEvidence || (detectedBase === 'black' ? '黑／深色主底' : detectedBase === 'white' ? '白／浅色主底' : '从原图识别的非纯黑白主色')}。原鞋主色是本稿配色体系的强制锚点，也是允许直接使用、保留、加深或提亮的已知颜色；即使它没有列在参考资料中，也不属于资料外新色。先决定原鞋主色在本稿中承担主色、辅助色、缓冲色或留白底色，再从已认证候选色中选择兼容颜色；可采用同色延伸、邻近色丰富、冷暖或明度对比、互补强调四类关系中的一种，不能同时混用多套关系。候选色=${color.colors}；资料中的色彩关系=${color.colorRelation || color.ratio}；参考面积关系=${color.ratio}。${selection}颜色资料拥有独立来源，可以与相容风格交叉重组，但所有风格共用这一套完整配色；辅助风格不能各自带入一套新颜色，风格数量也不等于颜色数量。最终颜色、比例和落位必须共同强化主风格、辅助风格与目标情绪，不继承任何固定整套组合。落位原则=${color.placement}；可选表达线索=${color.finish}。普通资料重组除原鞋已存在颜色外不得发明资料外的新色；仅当本稿明确标记为 GRADUAL-LIBRARY-EXTENSION 时，才可增加一种与原鞋主色或候选色相邻的综合色，或只改变一次主辅、明暗关系，并保持资料血缘清楚。表达线索只用于实现已经形成的设计。${coverageRule}项目已取得Tiffany蓝颜色使用许可，可把Tiffany蓝作为明确配色直接呈现；颜色许可不等于品牌标识许可，不添加Tiffany文字或商标。`;
}

export function compactColorDnaPrompt(
  color: ColorDna,
  detectedBase: ShoeBaseTone,
  originalColorEvidence = '',
  styleColorDirection = '',
  openCreative = false,
) {
  const relation = color.selectionMode === 'single-accent'
    ? '单一强调色：一个关键色，其余由原鞋色、明暗和材质承托'
    : color.selectionMode === 'two-color'
      ? '双色关系：明确主辅、冷暖或明度角色'
      : '多色层级：三种或以上有依据的颜色，分清主色、辅助色和少量强调色';
  const base = originalColorEvidence || (detectedBase === 'black' ? '黑／深色主底' : detectedBase === 'white' ? '白／浅色主底' : '从原图识别的主色');
  const freedom = openCreative
    ? '开放配色：资料色是起点而不是封闭清单。可从全部参与风格的色彩语言中推导一至两种综合色、反差色或过渡色，并可重新分配主色、辅助色、强调色、缓冲色和原鞋留白；不得退回本批已出现的同一综合色彩关系。'
    : '资料重组配色：从候选色与全部参与风格的综合色彩方向中取舍，不照抄参考比例；允许改变主辅、冷暖、明暗和饱和度角色，但保持资料血缘可辨。';
  return `配色任务：原鞋主色=${base}，多风格融合色域=${styleColorDirection || '由全部参与风格与原鞋主色共同推导'}，配色种子=${color.name}（${color.sourceLabel || '认证配色库'}），候选色=${color.colors}，关系=${color.colorRelation || color.ratio}，模式=${relation}。${freedom}原鞋主色必须进入体系，但可承担主色、辅助、缓冲、边界或主动留白中的任一角色，不得每稿都固定为最大面积背景。辅助风格不另起互不相关的第二套色盘，但它们的综合色彩方向必须真实改变最终色盘。禁止逐裁片平均分色。参考落位只作为可改写证据=${color.placement}；表面线索=${color.finish}。Tiffany蓝已获颜色使用许可，但不得添加对应品牌文字或商标。`;
}

export function colorDistributionSimilarity(left: ArrayLike<number>, right: ArrayLike<number>) {
  if (left.length !== right.length || !left.length) return 0;
  let dot = 0, leftNorm = 0, rightNorm = 0;
  for (let index = 0; index < left.length; index++) {
    dot += left[index] * right[index];
    leftNorm += left[index] * left[index];
    rightNorm += right[index] * right[index];
  }
  return leftNorm && rightNorm ? dot / Math.sqrt(leftNorm * rightNorm) : 0;
}
