import {runImmediately,runCooperatively} from './cooperative-work.ts';
import type { IntentOriginalColorRole } from './design-intent-contract';
import {colorExplorationSeeds} from './color-exploration.ts';

export type ShoeBaseTone = 'black' | 'white' | 'other';
export type ColorRelationKey = 'achromatic-value' | 'neutral-accent' | 'unequal-contrast' | 'directional-gradient' | 'earth-muted' | 'metallic' | 'pastel-multi' | 'distressed-blend' | 'fore-aft-temperature' | 'tonal-material-depth' | 'dark-luminous' | 'near-white-technical';
export type ColorRelationFamily = {
  key: ColorRelationKey;
  name: string;
  instruction: string;
  allocation: string;
  baseWeight: Record<ShoeBaseTone, number>;
};
export type ColorDna = {
  name: string;
  base: 'black' | 'white';
  colors: string;
  ratio: string;
  placement: string;
  finish: string;
  sourceKind?: 'curated' | 'library';
  sourceKey?: string;
  sourceId?: string;
  sourceLabel?: string;
  colorRelation?: string;
  selectionMode?: 'single-accent' | 'two-color' | 'multi-color';
  structuredColors?: { role: string; name: string; hex: string; percent: number }[];
  relationKey?: ColorRelationKey;
  styleAffinity?: readonly string[];
  originalColorRole?: IntentOriginalColorRole;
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

/** Independent color relationships extracted from the A/B/C design archive. */
export const colorRelationFamilies: readonly ColorRelationFamily[] = [
  { key: 'achromatic-value', name: '黑灰白无彩明度层级', instruction: '只用黑、炭灰、中灰、浅灰和白建立明度层级，以光泽、材质和留白拉开空间。', allocation: '原鞋底色仅是可选色阶；可保留，也可用新的明度组合覆盖已选实体主面。', baseWeight: { black: 4, white: 3, other: 2 } },
  { key: 'neutral-accent', name: '中性底与综合色碰撞', instruction: '黑／白／灰只作为可选底色角色；可与两种或更多相容的高辨识色共同构成主辅关系，不预设只能出现一种强调色。', allocation: '综合色可以成为完整主场或多个不等面积色块，中性色可保留、缩小或替换；颜色数量与面积由当前设计决定。', baseWeight: { black: 3, white: 3, other: 2 } },
  { key: 'unequal-contrast', name: '不等面积撞色', instruction: '只使用本稿已选色种，以其中实际的色相、明暗或饱和度反差建立不等面积主次。', allocation: '主色形成完整主场，对照色在本稿指定辅助面或端部形成必要呼应。', baseWeight: { black: 4, white: 5, other: 4 } },
  { key: 'directional-gradient', name: '定向邻近色渐变', instruction: '以本稿已选色种的邻近色或光谱顺序，沿主方向完成有起止点的渐变，不另添色种。', allocation: '渐变只能服务既定主形或长路径，禁止全鞋均匀蒙色和每块裁片各自渐变。', baseWeight: { black: 4, white: 5, other: 4 } },
  { key: 'earth-muted', name: '低饱和土色', instruction: '以本稿已选低饱和色种建立沉稳的冷暖与明暗层级，不另添土色色种。', allocation: '用一深一浅稳定大面，再以一个低饱和偏色连接鞋头、中部和鞋帮／后部。', baseWeight: { black: 3, white: 4, other: 5 } },
  { key: 'metallic', name: '金属综合色彩体系', instruction: '使用本稿已选金属色和其他已选色种组织明暗与哑亮反差；金属观感不抹去实际彩色。', allocation: '金属可位于完整主形或结构高点，其他已选色种承担缓冲与主辅关系，不额外指定黑白底。', baseWeight: { black: 5, white: 4, other: 3 } },
  { key: 'pastel-multi', name: '粉彩多色', instruction: '以本稿已选粉彩色种保持相近明度，通过面积差形成主次，不规定额外色数。', allocation: '一色或多色可形成不同面积主场并跨区联动；原色缓冲可选，不设固定留白。', baseWeight: { black: 2, white: 5, other: 3 } },
  { key: 'distressed-blend', name: '做旧综合色', instruction: '本稿已选色种通过叠染、磨蚀和残留建立做旧关系，不把做旧等同新增灰色或降饱和。', allocation: '底色从磨损边缘透出；综合色跨主面与端部连续衰减，Logo保持可识别的综合色彩反差。', baseWeight: { black: 4, white: 4, other: 5 } },
  { key: 'fore-aft-temperature', name: '前后冷暖对话', instruction: '使用一个冷色家族与一个暖色家族分别建立前后主次，中部用同源过渡色、滚边或结构路径连接。', allocation: '前后面积必须明显不等，连接色只负责过渡；禁止从鞋头到鞋跟平均彩虹化。', baseWeight: { black: 3, white: 5, other: 4 } },
  { key: 'tonal-material-depth', name: '同色材质深浅层级', instruction: '保持一个主色家族，通过深浅、饱和度、哑亮和透明度差异分配到不同材料。', allocation: '实体主面承担最饱满色，邻接覆件使用深浅变体，网面只保留低覆盖同色薄层。', baseWeight: { black: 4, white: 4, other: 5 } },
  { key: 'dark-luminous', name: '暗底星光与发光色层级', instruction: '以黑、炭灰或新深色建立星空般的底色层次，再用本稿已选冷光或亮色形成清晰对比；星点、星芒、轨迹或星云肌理可选，主设计仍由有重量的色块或完整渐变承担。', allocation: '亮色集中在本稿主锚点与必要回声，明暗层次从主场向暗底消散；不平均撒满星点，也不强制使用符号。', baseWeight: { black: 6, white: 1, other: 4 } },
  { key: 'near-white-technical', name: '近白技术层次', instruction: '在白、旧白、浅灰和冷银之间建立很小的明度差，再用哑光、珠光、反光或半透明表面区分层级。', allocation: '大面保持近白，技术银灰用于结构高点和Logo关系，实际选定的小面积信号色按本稿指定位置使用，不新增色种。', baseWeight: { black: 1, white: 6, other: 3 } },
];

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
  black('黑底银蓝星尘', '原黑＋旧银＋电光蓝＋少量紫罗兰', '黑 68% / 旧银 17% / 蓝 11% / 紫 4%', '银蓝密度集中在主锚点，向骨架窗口、侧墙或端部逐级变疏；紫色只作冷光深度', '银色干刷、蓝紫微粒与哑光暗底反差', ['赛博','暗黑','硬核','机能']),
  black('黑底湖蓝亮橙赛车', '原黑＋湖蓝＋亮橙＋少量暖白', '黑 58% / 湖蓝 26% / 橙 11% / 暖白 5%', '湖蓝建立一条主路线，橙色只在转折、Logo或端点形成速度焦点', '硬边色带、赛车式小标和局部亮哑反差', ['街头','美式','机能','撞色']),
  black('炭灰地升紫罗兰', '炭灰＋深紫＋紫罗兰＋冷白', '炭灰 64% / 深紫 21% / 紫罗兰 11% / 白 4%', '综合色彩从下缘或侧墙向上逐渐减弱，冷白只在Logo或一个结构高点收口', '自下向上雾化、综合色密度衰减与暗底留白', ['赛博','暗黑','甜酷','幻彩']),
  black('黑底奶油旧金', '原黑＋奶油白＋旧金＋少量烟棕', '黑 66% / 奶油白 19% / 旧金 10% / 烟棕 5%', '奶油白建立大尺度结构或Logo关系，旧金沿粗糙边缘和少量符号回声出现', '粗边手绘、古金薄层与旧化综合色', ['朋克','复古油滑风','重金属','美式']),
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
  white('旧白酒红烟灰', '旧白＋酒红＋烟灰＋少量铁锈红', '旧白 55% / 酒红 24% / 烟灰 15% / 铁锈红 6%', '酒红建立后场或外围主势，烟灰沿边缘与折弯区做残留，铁锈红只作近看层', '定向干刷、局部磨蚀和干净对照区', ['做旧','废土','复古油滑风','街头']),
  white('米白湖蓝玫红对话', '米白＋湖蓝＋玫红＋少量暖黄', '米白 52% / 湖蓝 25% / 玫红 17% / 暖黄 6%', '湖蓝与玫红分占前后两个不等面积主区，中段以小面积暖黄或同源过渡连接', '前后综合色场、柔边过渡与清楚边界并置', ['撞色','多巴胺','街头','甜酷']),
  white('近白银灰镭射', '原白＋冷银＋浅灰＋少量冰蓝', '白 70% / 银 17% / 灰 9% / 冰蓝 4%', '银灰落在结构高点、Logo承载面和宽厚侧墙节奏；冰蓝只作一个技术信号点', '哑光白、珠光银、半透明灰与局部镭射反光', ['千禧','极简主义','机能','幻彩']),
  white('奶油美拉德层级', '奶油白＋焦糖棕＋深咖啡＋少量黑', '奶油白 50% / 焦糖 27% / 深咖啡 17% / 黑 6%', '焦糖形成完整主场，深咖啡集中于鞋头边缘、眼片或后跟，黑色只稳定Logo与一个端点', '皮革综合色、局部旧化和深浅材质层级', ['复古油滑风','做旧','美式','日系']),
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

export function hasCertifiedColorSeed(entry: ColorLibrarySeed) {
  const colors = entry.designDna?.colors || [];
  const total = colors.reduce((sum, color) => sum + Number(color.percent || 0), 0);
  return entry.status === 'active'
    && entry.category !== 'rule'
    && entry.category !== 'material'
    && colors.length >= 2
    && colors.every(color => color.role && color.name && /^#[\da-f]{6}$/i.test(color.hex) && Number(color.percent) > 0)
    && Math.abs(total - 100) < 0.01
    && Boolean(entry.designDna?.colorRelation?.trim());
}

function libraryColorDna(entry: ColorLibrarySeed, _baseTone: ShoeBaseTone): ColorDna | undefined {
  if (!hasCertifiedColorSeed(entry)) return undefined;
  const structured = entry.designDna!.colors.map(color => ({ ...color }));
  const palette = structured.map(color => `${color.role} ${color.name} ${color.hex}`).join(' / ');
  const ratio = structured.map(color => `${color.name} ${color.percent}%`).join(' / ');
  const relationKey = classifyCertifiedColorRelation(entry);
  const observed = { colors: palette, ratio, structuredColors: structured };
  const sourceRelation = entry.designDna?.colorRelation || '';
  const safeRelation = relationTextMatchesPalette(sourceRelation, observed) ? sourceRelation : colorRelationFamilies.find(item => item.key === relationKey)!.instruction;
  return {
    name: `${entry.category === 'trend' ? '每日趋势' : '设计资料'} · ${entry.name}`,
    base: (paletteFingerprint(observed).swatches[0]?.lightness || 0) < .65 ? 'black' : 'white',
    colors: palette,
    ratio,
    placement: '保留参考作品的主辅色角色、综合色彩比例级差、前中后方向和跨材料连续关系，再按当前鞋真实结构重新映射落位',
    finish: entry.techniques.join('、') || entry.designDna?.expression || '由整体设计选择合适的表面表达',
    sourceKind: 'library',
    sourceKey: `library:${entry.id}`,
    sourceId: entry.id,
    sourceLabel: `${entry.category === 'trend' ? '每日趋势资料' : '已启用设计资料'}「${entry.name}」`,
    colorRelation: safeRelation,
    structuredColors: structured,
    relationKey,
  };
}

function classifyCertifiedColorRelation(entry: ColorLibrarySeed): ColorRelationKey {
  const colors = entry.designDna?.colors || [];
  const evidence = `${entry.designDna?.colorRelation || ''} ${colors.map(color => color.name).join(' ')}`;
  const color: ColorDna = { name: entry.name, base: 'white', colors: colors.map(item => item.name).join('＋'), ratio: '', placement: '', finish: entry.techniques.join(' '), structuredColors: colors };
  const compatible = compatibleColorRelations(color);
  const hints: readonly [RegExp, ColorRelationKey][] = [
    [/近白|技术白|near.white/iu, 'near-white-technical'], [/暗底|夜光|发光|luminous/iu, 'dark-luminous'],
    [/同色|深浅层级|材质层级|tonal/iu, 'tonal-material-depth'], [/前后|冷暖对话|fore.*aft/iu, 'fore-aft-temperature'],
    [/金属|银|金|metal|silver|gold/iu, 'metallic'], [/做旧|磨蚀|旧化|distress|patina/iu, 'distressed-blend'],
    [/土色|大地|卡其|棕|橄榄|earth|brown/iu, 'earth-muted'], [/粉彩|马卡龙|pastel/iu, 'pastel-multi'],
    [/渐变|邻近色|光谱|gradient|analogous/iu, 'directional-gradient'], [/无彩|黑白灰|achromatic|grayscale/iu, 'achromatic-value'],
    [/撞色|互补|对比|冷暖|contrast|complement/iu, 'unequal-contrast'],
  ];
  return hints.find(([pattern, key]) => pattern.test(evidence) && compatible.includes(key))?.[1] || compatible[0];
}

/** Explicit role is resolved before pool construction; original geometry grants no color quota. */
function adaptToBase(color: ColorDna, baseTone: ShoeBaseTone, role: IntentOriginalColorRole): ColorDna {
  if (role !== 'preserve') return {
    ...color, originalColorRole: role,
    colors: color.colors.replace(/米白／原白/gu, '米白').replace(/原黑|原白/gu, value => value.slice(1)),
  };
  if (baseTone !== 'other' || color.sourceKind === 'library') return { ...color, originalColorRole: role };
  return {
    ...color, originalColorRole: role,
    name: `原鞋主色适配 · ${color.name}`,
    colors: color.colors.replace(/米白／原白|原黑|原白/gu, '原鞋主色'),
    ratio: color.ratio.replace(/^(黑|白|米白)/u, '原鞋主色'),
  };
}

export type PaletteEvidence = {
  name?: string;
  colors?: string;
  ratio?: string;
  structuredColors?: readonly { role: string; name: string; hex: string; percent: number }[];
};
export type PaletteSwatch = {
  family: string;
  hue: number;
  lightness: number;
  chroma: number;
  a: number;
  b: number;
  share: number;
  role: string;
  evidence: 'hex' | 'named-approximation';
};
export type PaletteFingerprint = { version: 1; key: string; swatches: PaletteSwatch[] };
export type PaletteComparisonInput = PaletteEvidence | PaletteFingerprint;

function hexComponents(hex: string) {
  if (!/^#[\da-f]{6}$/iu.test(hex)) return undefined;
  const rgb = [1, 3, 5].map(offset => parseInt(hex.slice(offset, offset + 2), 16) / 255);
  const [red, green, blue] = rgb;
  const maximum = Math.max(...rgb), delta = maximum - Math.min(...rgb);
  const hue = delta === 0 ? 0 : (((maximum === red ? (green - blue) / delta : maximum === green ? (blue - red) / delta + 2 : (red - green) / delta + 4) * 60) + 360) % 360;
  // OKLab coordinates compare hue, lightness and chroma without counting renamed tags as colors.
  const [r, g, b] = rgb.map(value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4);
  const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b);
  const m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b);
  const v = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
  const lightness = .2104542553 * l + .793617785 * m - .0040720468 * v;
  const a = 1.9779984951 * l - 2.428592205 * m + .4505937099 * v;
  const labB = .0259040371 * l + .7827717662 * m - .808675766 * v;
  const chroma = Math.hypot(a, labB);
  const family = chroma < .035 ? 'achromatic' : hue < 15 || hue >= 345 ? 'red'
    : hue < 45 ? maximum < .6 ? 'brown' : 'orange'
    : hue < 70 ? 'yellow-gold' : hue < 165 ? 'green' : hue < 195 ? 'cyan'
    : hue < 255 ? 'blue' : hue < 300 ? 'purple' : 'pink';
  return { family, hue, lightness, chroma, a, b: labB };
}

/** Named seeds are approximate planning evidence, never sampled image/production color values. */
function namedComponents(name: string) {
  const choices: readonly [RegExp, string][] = [
    [/tiffany|蒂芙尼|湖蓝|青绿|绿松石|turquoise|teal/iu, '#27B8B4'],
    [/粉|洋红|玫红|pink|magenta/iu, '#D652A6'],
    [/棕|木色|木棕|焦糖|咖啡|古铜|brown|tan|caramel/iu, '#865A36'],
    [/橙|橘|陶土|珊瑚|orange|terracotta/iu, '#D97835'],
    [/金|黄|香槟|琥珀|柠檬|沙色|gold|yellow|champagne/iu, '#C9AA60'],
    [/绿|橄榄|苔|森林|green|olive|moss|forest|lime/iu, '#4D8954'],
    [/青|cyan/iu, '#36AFC8'], [/蓝|靛|钴|海军|blue|indigo|navy|cobalt/iu, '#286DD3'],
    [/紫|薰衣草|purple|violet|lavender/iu, '#8253BE'],
    [/红|朱砂|猩红|绯|赤|burgundy|crimson|red/iu, '#BE3542'],
    [/白|奶油|米白|white|cream/iu, '#EEEDE6'],
    [/银|浅灰|silver/iu, '#BFC3C8'], [/炭灰|墨灰|charcoal/iu, '#383A3D'],
    [/灰|gray|grey/iu, '#88898C'], [/黑|black/iu, '#181A1D'],
  ];
  const match = choices.find(([pattern]) => pattern.test(name));
  if (!match) return undefined;
  const result = hexComponents(match[1])!;
  if (/深|暗|墨|海军|靛|酒红|咖啡|dark|navy/iu.test(name) && result.family !== 'achromatic') result.lightness *= .7;
  if (/浅|淡|粉彩|天空|冰蓝|pastel|light/iu.test(name)) { result.lightness = Math.max(.78, result.lightness); result.a *= .55; result.b *= .55; result.chroma *= .55; }
  if (/灰绿|苔|橄榄|旧|烟|柔|muted/iu.test(name)) { result.a *= .6; result.b *= .6; result.chroma *= .6; }
  return result;
}

function normalizedRole(role: string, share: number) {
  if (/主|main|dominant/iu.test(role)) return 'main';
  if (/点|强调|accent/iu.test(role)) return 'accent';
  if (/辅|support/iu.test(role)) return 'support';
  return share >= .45 ? 'main' : share <= .15 ? 'accent' : 'support';
}

/** Source IDs, titles, finishes and relation labels are deliberately absent from the key. */
export function paletteFingerprint(color: PaletteEvidence): PaletteFingerprint {
  let samples: PaletteSwatch[] = [];
  const structured = (color.structuredColors || []).filter(item => hexComponents(item.hex) && Number.isFinite(item.percent) && item.percent > 0);
  if (structured.length) samples = structured.map(item => ({ ...hexComponents(item.hex)!, share: item.percent / 100, role: item.role, evidence: 'hex' }));
  else {
    const ratios = (color.ratio || '').split(/[/／]/u).map(part => part.match(/^\s*(.*?)\s+(\d+(?:\.\d+)?)\s*%/u)).filter((item): item is RegExpMatchArray => Boolean(item));
    const tokens = (color.colors || '').replace(/米白／原白/gu, '米白').split(/[＋+/／、,，]/u).map(item => item.trim()).filter(Boolean);
    const entries = ratios.length ? ratios.map((item, index) => ({ name: tokens.length === ratios.length ? tokens[index] : item[1], share: Number(item[2]) / 100 })) : tokens.map(name => ({ name, share: 1 / Math.max(1, tokens.length) }));
    for (const item of entries) {
      const hex = item.name.match(/#[\da-f]{6}/iu)?.[0];
      const components = hex ? hexComponents(hex) : namedComponents(item.name);
      if (components) samples.push({ ...components, share: item.share, role: '', evidence: hex ? 'hex' : 'named-approximation' });
      else if (/光谱|彩虹|虹彩|spectrum|rainbow/iu.test(item.name))
        for (const name of ['红', '黄', '青', '紫']) samples.push({ ...namedComponents(name)!, share: item.share / 4, role: '', evidence: 'named-approximation' });
    }
  }
  const total = samples.reduce((sum, item) => sum + item.share, 0);
  const swatches = samples.map(item => ({ ...item, share: item.share / (total || 1), role: normalizedRole(item.role, item.share / (total || 1)) }))
    .sort((left, right) => right.share - left.share || left.hue - right.hue || left.lightness - right.lightness);
  const key = swatches.map(item => [Math.round(item.lightness * 25), Math.round(item.a * 50), Math.round(item.b * 50), Math.round(item.share * 20), item.role].join(':')).sort().join('|');
  return { version: 1, key, swatches };
}

function asFingerprint(value: PaletteComparisonInput) { return 'swatches' in value ? value : paletteFingerprint(value); }

/** Area-aware balanced transport in OKLab, including declared main/support roles. */
export function paletteSimilarity(left: PaletteComparisonInput, right: PaletteComparisonInput): number {
  const a = asFingerprint(left).swatches, b = asFingerprint(right).swatches;
  if (!a.length || !b.length) return 0;
  const edges = a.flatMap((item, i) => b.map((other, j) => ({ i, j, cost: Math.min(1, Math.hypot((item.lightness - other.lightness) * .85, item.a - other.a, item.b - other.b) / .32 + (item.role === other.role ? 0 : .08)) }))).sort((x, y) => x.cost - y.cost);
  const remainingA = a.map(item => item.share), remainingB = b.map(item => item.share);
  let distance = 0;
  for (const edge of edges) {
    const mass = Math.min(remainingA[edge.i], remainingB[edge.j]);
    distance += mass * edge.cost;
    remainingA[edge.i] -= mass; remainingB[edge.j] -= mass;
  }
  return Math.max(0, Math.min(1, 1 - distance));
}

/** Soft ranking only: never a ban, color-count quota, image rejection or extra generation. */
export function paletteRepeatPenalty(candidate: PaletteComparisonInput, recent: readonly PaletteComparisonInput[], maxPenalty = 10, similarity=paletteSimilarity) {
  const matches = recent.map(item => similarity(candidate, item)).filter(value => value > .68).sort((a, b) => b - a);
  return Math.max(0, maxPenalty) * Math.min(1, matches.reduce((sum, value, index) => sum + ((value - .68) / .32) ** 2 / (index + 1), 0));
}

/** Actual swatches are authoritative; descriptive titles and relation names cannot add hues. */
export function colorDnaFamilyKey(color: PaletteEvidence) {
  const families = [...new Set(paletteFingerprint(color).swatches.map(item => item.family).filter(item => item !== 'achromatic'))].sort();
  return families.length ? families.join('+') : 'achromatic';
}
export function colorChromaticFamilyCount(color: PaletteEvidence) {
  return colorDnaFamilyKey(color).split('+').filter(family => family !== 'achromatic').length;
}

export function compatibleColorRelations(color: ColorDna): ColorRelationKey[] {
  const swatches = paletteFingerprint(color).swatches;
  const chromatic = swatches.filter(item => item.family !== 'achromatic');
  const families = new Set(chromatic.map(item => item.family));
  const neutralShare = swatches.filter(item => item.family === 'achromatic').reduce((sum, item) => sum + item.share, 0);
  const evidence = `${color.colors} ${(color.structuredColors || []).map(item => item.name).join(' ')} ${color.finish}`;
  const result: ColorRelationKey[] = [];
  if (swatches.length && !chromatic.length) result.push('achromatic-value');
  if (neutralShare > .05) result.push('neutral-accent');
  if (families.size <= 1 && swatches.length) result.push('tonal-material-depth');
  if (families.size >= 2) result.push('unequal-contrast');
  const warm = chromatic.some(item => item.hue < 85 || item.hue >= 300);
  const cool = chromatic.some(item => item.hue >= 85 && item.hue < 300);
  if (warm && cool) result.push('fore-aft-temperature');
  const adjacent = chromatic.length && chromatic.every(item => chromatic.every(other => Math.min(Math.abs(item.hue - other.hue), 360 - Math.abs(item.hue - other.hue)) <= 110));
  if (adjacent || /光谱|彩虹|虹彩|spectrum|rainbow/iu.test(color.colors)) result.push('directional-gradient');
  if (swatches.some(item => item.lightness < .42 && item.share >= .15) && chromatic.some(item => item.lightness > .48)) result.push('dark-luminous');
  if (chromatic.length && chromatic.every(item => item.chroma < .12) && chromatic.some(item => ['brown','yellow-gold','green'].includes(item.family))) result.push('earth-muted');
  if (chromatic.length >= 2 && chromatic.every(item => item.lightness >= .7 && item.chroma < .16)) result.push('pastel-multi');
  if (/金属|银|金|古铜|metal|silver|gold|chrome/iu.test(evidence)) result.push('metallic');
  if (/做旧|磨蚀|风化|旧|烟|擦染|distress|patina/iu.test(evidence)) result.push('distressed-blend');
  const lightShare = swatches.filter(item => item.lightness >= .72 && item.chroma < .055).reduce((sum, item) => sum + item.share, 0);
  const chromaticShare = chromatic.reduce((sum, item) => sum + item.share, 0);
  if (lightShare >= .82 && chromaticShare <= .08) result.push('near-white-technical');
  // Missing/unknown hue evidence does not authorize a restrictive achromatic declaration.
  return result.length ? [...new Set(result)] : ['neutral-accent'];
}

function relationTextMatchesPalette(text: string, color: PaletteEvidence) {
  const swatches = paletteFingerprint(color).swatches;
  const chromatic = swatches.filter(item => item.family !== 'achromatic');
  const count = new Set(chromatic.map(item => item.family)).size;
  if (count > 0 && /无彩|只(?:用|使用)[^。；]{0,18}(?:黑白|黑、|灰白)|achromatic|grayscale/iu.test(text)) return false;
  if (count > 1 && /同一(?:个)?(?:主)?色家族|同色(?:材质|深浅)|单一色相|single.hue/iu.test(text)) return false;
  if (/近白|near.white|technical.white/iu.test(text) && swatches.filter(item => item.lightness >= .72 && item.chroma < .055).reduce((sum, item) => sum + item.share, 0) < .82) return false;
  if (/暗底|dark.base/iu.test(text) && !swatches.some(item => item.lightness < .42 && item.share >= .15)) return false;
  if (/粉彩|pastel/iu.test(text) && chromatic.some(item => item.lightness < .7 || item.chroma >= .16)) return false;
  if (/低饱和|low.saturat/iu.test(text) && chromatic.some(item => item.chroma >= .18 && item.share > .1)) return false;
  if (/邻近色|analogous/iu.test(text) && chromatic.some(item => chromatic.some(other => Math.min(Math.abs(item.hue - other.hue), 360 - Math.abs(item.hue - other.hue)) > 110))) return false;
  return true;
}

function effectiveColorRelation(color: ColorDna) {
  const compatible = compatibleColorRelations(color);
  return colorRelationFamilies.find(item => item.key === color.relationKey && compatible.includes(item.key))
    || colorRelationFamilies.find(item => item.key === compatible[0])!;
}

export type ColorDiversityHistory = {
  sourceUsage?: ReadonlyMap<string, number>;
  familyUsage?: ReadonlyMap<string, number>;
  relationUsage?: ReadonlyMap<string, number>;
  palettes?: readonly PaletteComparisonInput[];
};

function* batchColorPlanSteps(
  count: number,
  baseTone: ShoeBaseTone,
  randomIndex: (length: number) => number,
  librarySeeds: readonly ColorLibrarySeed[] = [],
  excludedSourceKeys: ReadonlySet<string> = new Set(),
  excludedFamilyKeys: ReadonlySet<string> = new Set(),
  excludedRelationKeys: ReadonlySet<string> = new Set(),
  preferredLibrarySeedIds: readonly (string | undefined)[] = [],
  _preferredStyleNames: readonly string[] = [],
  history: ColorDiversityHistory = {},
  options: { originalColorRole?: IntentOriginalColorRole } = {},
) {
  const originalColorRole = options.originalColorRole || 'open';
  const exploration=originalColorRole==='preserve'?[]:colorExplorationSeeds(Math.max(24,Math.min(120,count)),baseTone,randomIndex);
  const baseMatched = originalColorRole !== 'preserve' || baseTone === 'other' ? [...colorDnaLibrary,...exploration] : colorDnaLibrary.filter(item => item.base === baseTone);
  const unusedCurated = baseMatched.filter(item => !excludedSourceKeys.has(item.sourceKey || ''));
  const preferred = unusedCurated.length ? unusedCurated : baseMatched;
  const eligibleLibrary = librarySeeds.filter(hasCertifiedColorSeed);
  const toColorDna = (entries: readonly ColorLibrarySeed[]) => shuffled(entries, randomIndex)
    .sort((left, right) => right.trendScore - left.trendScore || right.updatedAt.localeCompare(left.updatedAt))
    .map(entry => libraryColorDna(entry, baseTone))
    .filter((item): item is ColorDna => Boolean(item));
  const liveAll = [
    ...toColorDna(eligibleLibrary.filter(entry => entry.category === 'trend')),
    ...toColorDna(eligibleLibrary.filter(entry => entry.category !== 'trend')),
  ];
  const unusedLive = liveAll.filter(item => !excludedSourceKeys.has(item.sourceKey || ''));
  const live = unusedLive.length ? unusedLive : liveAll;
  const pairCache=new WeakMap<object,WeakMap<object,number>>();
  const memoSimilarity:typeof paletteSimilarity=(a,b)=>{let row=pairCache.get(a);if(!row){row=new WeakMap();pairCache.set(a,row);}let value=row.get(b);if(value===undefined){value=paletteSimilarity(a,b);row.set(b,value);}return value;};
  const result: ColorDna[] = [];
  const batchFingerprints: PaletteFingerprint[] = [];
  const historyFingerprints = (history.palettes || []).map(item => 'swatches' in item ? item : paletteFingerprint(item));
  const fingerprintCache = new Map<ColorDna,PaletteFingerprint>();
  const fingerprintFor = (item:ColorDna) => {let fingerprint=fingerprintCache.get(item);if(!fingerprint){fingerprint=paletteFingerprint(item);fingerprintCache.set(item,fingerprint);}return fingerprint;};
  const usedFamilyKeys = new Set(excludedFamilyKeys);
  const usedRelationKeys = new Set(excludedRelationKeys);
  const batchSourceUsage = new Map<string, number>();
  const batchFamilyUsage = new Map<string, number>();
  const batchRelationUsage = new Map<string, number>();
  let liveAvailable = [...live];
  let curatedAvailable = shuffled(preferred, randomIndex);
  for (let index = 0; index < count; index++) {
    yield;
    if (!liveAvailable.length && !curatedAvailable.length) {
      liveAvailable = [...live];
      curatedAvailable = shuffled(preferred, randomIndex);
    }
    const preferredSourceKey = preferredLibrarySeedIds[index] ? `library:${preferredLibrarySeedIds[index]}` : '';
    const preferredLive = preferredSourceKey
      ? liveAvailable.find(item => item.sourceKey === preferredSourceKey)
      : undefined;
    // Renamed copies must not buy extra draw probability.
    let pool = preferredLive ? [preferredLive] : [...new Map([...liveAvailable, ...curatedAvailable].map(item=>[fingerprintFor(item).key,item])).values()];
    const freshByFamily = pool.filter(item => !usedFamilyKeys.has(colorDnaFamilyKey(item)));
    if (freshByFamily.length) pool = freshByFamily;
    if (!preferredLive) {
      const score = (item: ColorDna) => {
        const source = item.sourceKey || item.name;
        const family = colorDnaFamilyKey(item);
        return Math.min(3, (history.sourceUsage?.get(source) || 0) * .6)
          + Math.min(1.5, (history.familyUsage?.get(family) || 0) * .15)
          + Math.min(2, (batchSourceUsage.get(source) || 0) * .75)
          + Math.min(1, (batchFamilyUsage.get(family) || 0) * .15)
          + paletteRepeatPenalty(fingerprintFor(item), historyFingerprints, 8, memoSimilarity)
          + paletteRepeatPenalty(fingerprintFor(item), batchFingerprints, 10, memoSimilarity)
          + (baseTone !== 'other' && item.base !== baseTone ? .25 : 0);
      };
      const scores=pool.map(score);
      const lowest = Math.min(...scores);
      pool = pool.filter((_,index) => scores[index] <= lowest + .5);
    }
    const selectedIndex = preferredLive ? 0 : Math.max(0, Math.min(pool.length - 1, randomIndex(pool.length)));
    const selected = pool[selectedIndex];
    const useLive = selected.sourceKind === 'library';
    if (useLive) liveAvailable = liveAvailable.filter(item => item.sourceKey !== selected.sourceKey);
    else curatedAvailable = curatedAvailable.filter(item => item.sourceKey !== selected.sourceKey);
    const selectedSource = selected.sourceKey || selected.name;
    const selectedFamily = colorDnaFamilyKey(selected);
    batchSourceUsage.set(selectedSource, (batchSourceUsage.get(selectedSource) || 0) + 1);
    batchFamilyUsage.set(selectedFamily, (batchFamilyUsage.get(selectedFamily) || 0) + 1);
    const adapted = adaptToBase(selected, baseTone, originalColorRole);
    const compatibleKeys = compatibleColorRelations(adapted);
    let relationCandidates = colorRelationFamilies.filter(item => compatibleKeys.includes(item.key) && !usedRelationKeys.has(item.key));
    if (!relationCandidates.length)
      relationCandidates = colorRelationFamilies.filter(item => compatibleKeys.includes(item.key));
    const relationScore = (key: ColorRelationKey) => (history.relationUsage?.get(key) || 0) * 5 + (batchRelationUsage.get(key) || 0) * 12;
    const lowestRelationUse = Math.min(...relationCandidates.map(item => relationScore(item.key)));
    const leastUsedRelations = relationCandidates.filter(item => relationScore(item.key) === lowestRelationUse);
    const weightedRelations = leastUsedRelations.flatMap(item => Array.from({ length: item.baseWeight[baseTone] }, () => item));
    const certifiedRelation = adapted.sourceKind === 'library' && adapted.relationKey && compatibleKeys.includes(adapted.relationKey)
      ? colorRelationFamilies.find(item => item.key === adapted.relationKey)
      : undefined;
    const relation = certifiedRelation
      || weightedRelations[Math.max(0, Math.min(weightedRelations.length - 1, randomIndex(weightedRelations.length)))];
    usedRelationKeys.add(relation.key);
    batchRelationUsage.set(relation.key, (batchRelationUsage.get(relation.key) || 0) + 1);
    batchFingerprints.push(paletteFingerprint(adapted));
    result.push({
      ...adapted,
      name: `${relation.name} · ${adapted.name}`,
      placement: adapted.sourceKind === 'library'
        ? `${adapted.placement}；综合色彩家族仅用于核对=${relation.name}，不得覆盖来源关系。`
        : `${relation.instruction}${relation.allocation}`,
      colorRelation: adapted.sourceKind === 'library' ? adapted.colorRelation : relation.name,
      relationKey: relation.key,
    });
  }
  return result;
}

export function buildBatchColorPlan(...args:Parameters<typeof batchColorPlanSteps>){return runImmediately(batchColorPlanSteps(...args));}
export function buildBatchColorPlanAsync(...args:Parameters<typeof batchColorPlanSteps>){return runCooperatively(batchColorPlanSteps(...args));}

export function colorDnaPrompt(
  color: ColorDna,
  detectedBase: ShoeBaseTone,
  wholePanel = false,
  originalColorEvidence = '',
) {
  const relation = effectiveColorRelation(color);
  const coverageRule = (wholePanel
    ? '当前构图允许大色面：优先用完整主场、相连实体色面、拼贴模块或宽笔触承载风格意义；除非构图明确选择细节焦点，不把颜色压成路径、细边或轮廓。面积由设计决定，不套固定比例。原鞋色可成为主色、辅助色、边界、缓冲或主动留白。非金属Logo、型号文字与品牌条纹可按构图参与。真实开放网布、飞织和开放针织只作低覆盖辅助延伸，原底色与纹理必须占主导，禁止整片换色或作为主画布。'
    : '当前构图必须形成完整主场、拼贴模块或宽形主视觉，颜色跟随构图的主次、方向、负形和结构关系分配；禁止只改小Logo、细边条、窄路径或零散小色块。原鞋色可作为有意留白，也可进入主辅关系。真实开放网布、飞织和开放针织只作低覆盖辅助延伸，原底色与纹理必须占主导。').replace(/原鞋色可成为主色、辅助色、边界、缓冲或主动留白。|原鞋色可作为有意留白，也可进入主辅关系。/gu, color.originalColorRole === 'replace-selected' ? '获准范围由本稿新色组承担主辅与缓冲。' : color.originalColorRole === 'preserve' ? '明确保留的原色承担设计背景。' : '原色职责由本稿设计决定。');
  return `配色只由原鞋底色、认证色种与当前构图决定，风格不限定色相。综合色彩家族=${relation.name}：${relation.instruction}${relation.allocation}认证色样=${color.colors}；参考层级=${relationTextMatchesPalette(color.colorRelation || '', color) ? color.colorRelation || color.ratio : relation.name}。原鞋主色=${originalColorEvidence || (detectedBase === 'black' ? '黑／深色主底' : detectedBase === 'white' ? '白／浅色主底' : '从原图识别的非纯黑白主色')}。主辅色面积、方向和留白都按本稿设计决定；比例只作层级参考，可大幅调整。颜色映射到本稿选定的主锚点、连续面、回声与Logo；${color.originalColorRole === 'replace-selected' ? '获准覆盖范围内替换原底色，参考比例不构成原色保留份额。' : color.originalColorRole === 'preserve' ? '按照明确要求保留原底色。' : '原色留白可选，不要求保留原色空间。'}颜色落位优先完整色面、异形色块、拼贴、宽笔触或成片肌理；参考库里的路径、描边、单一强调色只作为可选表达，不得覆盖当前主构图。无彩、同色、暗色、低饱和或多彩都可成立，色数与饱和度不设优劣或配额。避免机械平均逐片分色。${coverageRule}Tiffany蓝可作为普通颜色使用，但不添加相关文字或商标。`;
}

export function compactColorDnaPrompt(
  color: ColorDna,
  detectedBase: ShoeBaseTone,
  originalColorEvidence = '',
  hasSpatialOwner = false,
) {
  const relation = effectiveColorRelation(color);
  const base = originalColorEvidence || (detectedBase === 'black' ? '黑／深色主底' : detectedBase === 'white' ? '白／浅色主底' : '从原图识别的主色');
  if(hasSpatialOwner){
    const relationOnly:Record<ColorRelationKey,string>={
      'achromatic-value':'无彩色以明度区分','neutral-accent':'已选中性色与彩色形成对比','unequal-contrast':'已选色形成非平均主次',
      'directional-gradient':'已选邻近色按既定顺序过渡','earth-muted':'已选低饱和色保持冷暖与明暗层级','metallic':'已选金属色与其他色保持哑亮反差，不加金银',
      'pastel-multi':'已选粉彩保持相近明度','distressed-blend':'已选综合色保持混合色关系，是否旧化由图层决定',
      'fore-aft-temperature':'已选冷暖色家族形成对比','tonal-material-depth':'同族色用明度、饱和度和哑亮分层',
      'dark-luminous':'已选深浅色形成对比，不由配色名新增星芒或轨迹','near-white-technical':'已选近白色以细微明度和哑亮区分',
    };
    return `配色：原鞋底色=${base}；色种=${color.colors}；关系=${relation.name}/${relationOnly[relation.key]}。${color.originalColorRole==='preserve'?'按明确要求保留原底色':color.originalColorRole==='replace-selected'?'获准范围替换原底色，保护件另行保留':'原色可重分配，不把原黑/原白自动当主色'}。面积、方向和色役落位只执行整鞋计划及区域指定色；旧参考比例不再给目标鞋第二套面积，配色名称不生成图形、条纹或工艺。`;
  }
  const relationText = ((color.sourceKind === 'library' && relation.key === color.relationKey) || color.sourceKey?.startsWith('explicit-intent:')) && relationTextMatchesPalette(color.colorRelation || color.ratio, color)
    ? color.colorRelation || color.ratio
    : `${relation.instruction}${relation.allocation}`.slice(0, 220);
  return `配色：原鞋底色=${base}；色种=${color.colors}；关系=${relation.name}/${relationText}。${color.ratio}只作原参考层级，主辅面积与落位由本稿设计命题、原结构和已选材质决定。${color.originalColorRole === 'replace-selected' ? '获准覆盖范围内替换原底色，不设原色保留份额；保护区另行保持' : color.originalColorRole === 'preserve' ? '按明确要求保留原底色，新增色与其组织关系' : '原色职责开放，可保留、缩小或替换，参考底色不构成必须保留的份额'}；颜色数量不代表设计质量，不强加第二种强调色。颜色与构图、纹样尺度和材料表现共同成立，不能另起构图或改变保护区。`;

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
