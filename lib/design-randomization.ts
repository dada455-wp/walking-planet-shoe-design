import type { LibraryEntry } from './library-db';

export type DesignCompositionIdentity = {
  key: string;
  baseKey?: string;
  name: string;
  interventionFamily: string;
  instruction: string;
  fallback: string;
  allowsColorOnly: boolean;
  graphicFreeCompletion?: boolean;
  symbolMode: 'required' | 'optional' | 'none';
  compositionFingerprint?: string;
  paletteArchitecture?: string;
};

export const designCompositionIdentities: readonly DesignCompositionIdentity[] = [
  { key: 'hero-graphic-canvas', name: '大图形主场', interventionFamily: '图形主导', instruction: '在一块大面积实体表面或多个相邻适配实体表面建立一个远看完整的大尺度原创图形或抽象手势，跨缝处断开并准确对位；再以一处小回声收尾，不能退化为裁片换色或谨慎小点缀', fallback: '连续实体面积不足时，把同一主形拆成前后有明确关系的两段，仍保持一个视觉动作', allowsColorOnly: false, symbolMode: 'required' },
  { key: 'gesture-spray', name: '喷绘手势', interventionFamily: '图形主导', instruction: '用一条有方向、粗细、浓淡和起止点的喷绘、泼墨或画笔主势贯穿允许区域，并用少量受控飞溅或线条形成近看层级', fallback: '不适合湿画效果时改用硬边遮罩模拟同一方向与聚散，不能只做均匀渐变', allowsColorOnly: false, symbolMode: 'required' },
  { key: 'panel-architecture', name: '整片分区构成', interventionFamily: '色面构成', instruction: '选择若干完整实体裁片建立大、中、小三级色面和清楚主辅比例，至少一处使用非平均的切分、套色或边界关系，使整体不是逐片换色', fallback: '裁片较少时用一个大色面、一个窄色面和原底留白形成三级关系', allowsColorOnly: false, graphicFreeCompletion: true, symbolMode: 'optional' },
  { key: 'cross-panel-color-field', name: '跨裁片整片色场', interventionFamily: '大片色场', instruction: '把两至四块相邻适配实体裁片组织成一个面积明确的综合色场，色场跨缝准确对位并在一个非常规边界收束；用远处一块小面积反色形成平衡，不追加笔刷或喷点', fallback: '连续实体不足时改为两块距离较远、面积明显不等的完整裁片对位，仍保持一个大色场关系', allowsColorOnly: false, graphicFreeCompletion: true, symbolMode: 'none' },
  { key: 'panel-inlay', name: '整片嵌色构成', interventionFamily: '大片色场', instruction: '在一块或多块完整适配裁片内用遮罩建立一个大面积嵌色形，保留一圈或一侧原材质作为主动边框，再让相邻完整裁片承担第二色；依靠面积、套色和负形完成设计', fallback: '裁片过窄时把嵌色形拆成两段，并在接缝两侧准确对位', allowsColorOnly: false, graphicFreeCompletion: true, symbolMode: 'none' },
  { key: 'logo-led-identity', name: 'Logo身份主导', interventionFamily: '品牌主导', instruction: '让原有非金属 Logo、字母或品牌条纹成为第一视觉：可完整改色、逐字／逐条配色、等比放大后的表面视觉延伸、描边或光泽反差，并用足够面积的实体承载面和相关辅助面托起品牌识别', fallback: '金属 Logo 保持原色，以完整包围色场、边缘反差和相邻图形放大其存在感', allowsColorOnly: false, graphicFreeCompletion: true, symbolMode: 'optional' },
  { key: 'structural-cage-lead', name: '骨架路径主导', interventionFamily: '结构主导', instruction: '把外侧真实骨架、支撑条、品牌条纹或闭合包边作为完整连续主路径，使用交替配色、方向渐变、边缘、纹理或局部图形让每条主要实体共同完成设计', fallback: '没有外置骨架时使用最长的闭合覆片或品牌条纹承担路径，不伪造新结构', allowsColorOnly: false, graphicFreeCompletion: true, symbolMode: 'optional' },
  { key: 'sidewall-story', name: '鞋帮侧墙叙事', interventionFamily: '侧墙主导', instruction: '让非接地中底侧墙或杯底宽带成为连续长画布，以色场、节奏图形、渐变或受控点层建立主势，并在上方外侧鞋面安排一个明确呼应', fallback: '侧墙过薄时让它只承担连续边线，上移到相邻实体鞋面完成主视觉', allowsColorOnly: false, graphicFreeCompletion: true, symbolMode: 'optional' },
  { key: 'patina-layering', name: '做旧色层叠加', interventionFamily: '表面主导', instruction: '在适配实体面建立有方向的底色、磨蚀层和残留色层，边缘、折弯与主场密度有差异；必须同时出现一个干净对照区和一个精细焦点，不能均匀撒脏', fallback: '不适合重做旧的材料改为低覆盖擦色、干刷边缘与一处旧金属视觉高光', allowsColorOnly: false, graphicFreeCompletion: true, symbolMode: 'optional' },
  { key: 'material-finish-contrast', name: '材质光泽反差', interventionFamily: '表面主导', instruction: '在保持原材质的前提下，让两至三块适配实体面形成哑光／亮光、金属感／普通色、透明叠色／实色的层级，并加入一处精确边缘变化作为设计证据', fallback: '表面效果受限时用明暗、综合色与边缘密度模拟反差，保留原纹理', allowsColorOnly: false, graphicFreeCompletion: true, symbolMode: 'optional' },
  { key: 'directional-gradient', name: '方向渐变路径', interventionFamily: '渐变主导', instruction: '建立有明确起点、终点、方向和宽度变化的一条渐变路径，让它穿过适配实体表面并在 Logo、骨架或侧墙处产生一次可见转折；禁止全鞋统一综合色', fallback: '无法连续跨面时在相邻实体面按同一方向分别落色并对位', allowsColorOnly: false, graphicFreeCompletion: true, symbolMode: 'optional' },
  { key: 'motif-field', name: '原创符号场', interventionFamily: '图形主导', instruction: '选择一个简单原创符号家族，通过大小、旋转、疏密和裁切形成一处主簇与一处稀疏回声；不能平均贴满，也不能复制角色、品牌或现成艺术图案', fallback: '复杂曲面改用更简单的点、短线、缺口弧、折角或色块边框', allowsColorOnly: false, symbolMode: 'required' },
  { key: 'fore-rear-dialogue', name: '鞋头后跟对话', interventionFamily: '双焦主导', instruction: '只在鞋头鞋面原裁片与鞋口线以下的外后跟原裁片建立大小不同但语言一致的两个视觉焦点；中腰可用一条低密度路径连接。两端都必须在第一条原接缝停止，不得进入鞋舌、鞋口、后跟拉环／提带或鞋口线以上延伸', fallback: '任一端面积不足时取消该端并把另一端作为主焦点，不得为凑双焦跨入保护区', allowsColorOnly: false, symbolMode: 'optional' },
  { key: 'negative-space-cut', name: '负形切片', interventionFamily: '色面构成', instruction: '用一处轮廓明确的原底留白切入大色面，再以描边或错位色层让留白成为主动构图；不能把未处理区域解释成留白', fallback: '表面较碎时让负形沿原接缝折转并在相邻实体面继续', allowsColorOnly: false, graphicFreeCompletion: true, symbolMode: 'optional' },
  { key: 'micro-macro-hierarchy', name: '远近双层巧思', interventionFamily: '层级主导', instruction: '先完成一个远看清楚的大色场、Logo关系或大图形，再加入一组近看才能发现的原创细线、粗描边、小标记或点层；两层必须共享同一主题而非互相堆积', fallback: '面积不足时保留远看主场，并把近看层集中到 Logo 边缘或一块小实体裁片', allowsColorOnly: false, symbolMode: 'required' },
  { key: 'minimal-precision', name: '精准极简', interventionFamily: '极简主导', instruction: '只在一至两块适配实体面用精确比例、干净边界、完整 Logo 关系和一处细微材质反差完成克制设计；简单不等于遗漏或随意换色', fallback: '用一条高质量描边或一个完整低对比色区完成焦点', allowsColorOnly: true, symbolMode: 'none' },
] as const;

const broadColorFieldCompositionKeys = new Set([
  'panel-architecture',
  'cross-panel-color-field',
  'panel-inlay',
  'logo-led-identity',
  'structural-cage-lead',
  'sidewall-story',
  'directional-gradient',
  'negative-space-cut',
]);

const compositionMakingTranslations: Readonly<Record<string, string>> = {
  'hero-graphic-canvas': '先把一个完整原创大图形落到实体主场，再按材料分别用手绘、模板或分层色面实现；细节只服务同一主形',
  'gesture-spray': '允许定向喷画、泼洒、画笔和少量飞溅，但必须有唯一方向、明确起止与受控密度',
  'panel-architecture': '以精确遮罩、完整色面、套色边界和局部透明叠层实现大中小面积关系',
  'cross-panel-color-field': '以分段遮罩和跨缝对位完成连续大片色场，接缝两侧保持同一边界逻辑',
  'panel-inlay': '以硬边遮罩、嵌色、原材质边框和相邻整片配色完成，不追加装饰性笔触',
  'logo-led-identity': '以Logo本体改色、逐字逐条配色、完整描边、承载面反差和局部光泽完成品牌主场',
  'structural-cage-lead': '以实体骨架逐段遮罩、交替色层、方向渐变或局部纹理完成连续路径',
  'sidewall-story': '以侧墙长色带、分段遮罩、渐变、节奏图形或低密度点层完成连续叙事',
  'patina-layering': '以底色、擦染、干刷、拍染和保留区建立有方向的旧化层次，禁止平均撒脏',
  'material-finish-contrast': '以哑亮、金属感、透明与实色的表面差完成层级，保持材料本体与纹理',
  'directional-gradient': '以分区渐变、透明叠色和跨缝对位完成明确起止的色流',
  'motif-field': '先建立一个原创符号母题，再用模板、点绘或手绘按大小与疏密形成主簇和回声',
  'fore-rear-dialogue': '在鞋头与后跟分别使用相容的色面、图形或边缘处理完成同一主题的双焦关系',
  'negative-space-cut': '以遮罩留白、错位套色和精确描边塑造主动负形，不用随机痕迹填充空白',
  'micro-macro-hierarchy': '先完成大尺度主场，再用细线、点绘、Logo边缘或小标记形成近看层级',
  'minimal-precision': '以精确遮罩、完整低对比色面、Logo关系和材质光泽差完成克制设计',
};

export function compositionMakingTranslation(composition: Pick<DesignCompositionIdentity, 'key'>, primaryStyle = '') {
  const baseKey = composition.key.split('::')[0];
  const gestureEnabled = baseKey === 'gesture-spray' || primaryStyle === '泼墨' || primaryStyle === '涂鸦';
  const gate = gestureEnabled
    ? '本稿明确允许手势型颜料语言；仍不得把整个设计缩成普通斜刷和零散喷点。'
    : '本稿禁止泼墨、飞溅、斜向扫刷、星芒、速度线和随机喷点；不得用这些通用效果补足设计感。';
  return `按构图后置转译=${compositionMakingTranslations[baseKey] || '按当前构图与材料逐区选择相容制作方法'}。${gate}`;
}

const meaningCompositionGroups: readonly { styles: readonly string[]; keys: readonly string[] }[] = [
  { styles: ['涂鸦', '泼墨', '街头', '朋克', '重金属', '二次元', '波西米亚风', '繁花'], keys: ['hero-graphic-canvas', 'gesture-spray', 'motif-field', 'micro-macro-hierarchy', 'sidewall-story'] },
  { styles: ['机能', '工业', '军旅', '工装', '赛博', '户外', '高街', '硬核'], keys: ['structural-cage-lead', 'panel-architecture', 'logo-led-identity', 'sidewall-story', 'negative-space-cut', 'directional-gradient'] },
  { styles: ['山系', '撞色', '多巴胺', '幻彩', '甜酷', '乳腺癌公益关怀', '鸳鸯'], keys: ['cross-panel-color-field', 'panel-inlay', 'panel-architecture', 'directional-gradient', 'fore-rear-dialogue', 'logo-led-identity'] },
  { styles: ['甜美', '森系', '浪漫', '法式', '日系', '简约', '极简主义'], keys: ['panel-inlay', 'cross-panel-color-field', 'material-finish-contrast', 'negative-space-cut', 'directional-gradient', 'micro-macro-hierarchy'] },
  { styles: ['废土', '做旧', '复古油滑风', '暗黑', '哥特', '国风', '美式'], keys: ['patina-layering', 'material-finish-contrast', 'logo-led-identity', 'cross-panel-color-field', 'fore-rear-dialogue', 'negative-space-cut'] },
] as const;

export function styleMeaningCompositionKeys(styleName: string) {
  return meaningCompositionGroups.find(group => group.styles.includes(styleName))?.keys || [
    'hero-graphic-canvas', 'panel-architecture', 'cross-panel-color-field',
    'negative-space-cut', 'fore-rear-dialogue', 'micro-macro-hierarchy',
  ];
}

export function compositionUsesBroadColorField(composition: Pick<DesignCompositionIdentity, 'key'>) {
  return broadColorFieldCompositionKeys.has(composition.key.split('::')[0]);
}

type CompositionGrammarAxis = { key: string; instruction: string };

// These axes are deliberately independent. A draft no longer selects a complete
// ready-made layout template: it combines a method with a spatial topology,
// focal position, edge language, rhythm and color role. The cross product is
// large enough that a style or palette can reappear without recreating the same
// visual solution.
const spatialTopologies: readonly CompositionGrammarAxis[] = [
  { key: 'monument', instruction: '一个不居中的巨大主形压住画面，辅助关系只负责托住它' },
  { key: 'ribbon', instruction: '一条宽度明显变化的长势穿过允许区域，在接缝处分段对位' },
  { key: 'islands', instruction: '一个主色岛与两个大小悬殊的远距离回声形成张力，禁止均匀散点' },
  { key: 'collision', instruction: '两块方向相反、面积不等的形体发生一次碰撞，交界处成为视觉焦点' },
  { key: 'frame', instruction: '利用原底留白形成主动负形，新的色层从外缘包围、切入或错位' },
  { key: 'cascade', instruction: '从高密度焦点向一个方向逐级变疏、变细或消失，形成清楚流向' },
  { key: 'stack', instruction: '把大、中、小三个尺度的形态上下或前后错位叠置，避免沿裁片平均排布' },
  { key: 'split', instruction: '以一条非常规斜向、弧向或折向分界重组允许表面，保留明显不对称' },
] as const;

const focalPlacements: readonly CompositionGrammarAxis[] = [
  { key: 'toe', instruction: '视觉重心由鞋头鞋面或前掌外侧发起，向中腰快速收束' },
  { key: 'mid', instruction: '视觉重心落在外侧中腰与 Logo 邻近实体面，前后只做低密度呼应' },
  { key: 'rear', instruction: '视觉重心落在外后腰或鞋口线以下后跟实体面，向前形成长尾' },
  { key: 'low', instruction: '视觉重心压低到外侧下缘、宽侧墙或非接地中底侧带，上方鞋面承担反向小焦点' },
  { key: 'offset', instruction: '主焦点故意偏离 Logo 和裁片中心，用空白把视线再导回品牌构成' },
  { key: 'distributed', instruction: '不设传统中心点，以一个连续规则控制前、中、后三段的强弱变化' },
] as const;

const edgeLanguages: readonly CompositionGrammarAxis[] = [
  { key: 'hard', instruction: '主边缘采用干净硬遮罩与少量错位套色' },
  { key: 'brush', instruction: '主边缘采用可见手势、干刷断口与粗细变化' },
  { key: 'fade', instruction: '主边缘由实到虚、由密到疏，原材质从边缘重新显露' },
  { key: 'fracture', instruction: '主边缘被少量缺口、切片或不等长断点打破' },
  { key: 'outline', instruction: '主形由一粗一细两层边界定义，内部保留大块安静色面' },
  { key: 'soft-hard', instruction: '同一主形的一侧为精确硬边，另一侧为薄喷或笔触软边' },
] as const;

const visualRhythms: readonly CompositionGrammarAxis[] = [
  { key: 'dense-open', instruction: '形成一端密、一端空的强烈疏密差' },
  { key: 'one-break', instruction: '长连续关系中只设置一次明显中断，再在远处恢复' },
  { key: 'large-small', instruction: '主形与细节的尺度至少相差四倍，拒绝一串同样大小元素' },
  { key: 'counter', instruction: '主形方向与一个小型反向动作互相制衡' },
  { key: 'pulse', instruction: '沿同一路径出现不等距的宽窄或明暗脉冲' },
  { key: 'still-burst', instruction: '大片安静色场与一个高能量局部形成突然反差' },
] as const;

function grammarAt(axis: readonly CompositionGrammarAxis[], index: number, offset: number) {
  return axis[(offset + index) % axis.length];
}

function decorateComposition(
  base: DesignCompositionIdentity,
  index: number,
  offsets: readonly number[],
): DesignCompositionIdentity {
  // Topology + focal placement form a mixed-radix pair, so at least the first
  // 48 recipes are unique even with a pathological deterministic random source.
  // The other axes move at unrelated rates to avoid visible lockstep patterns.
  const topology = grammarAt(spatialTopologies, index % spatialTopologies.length, offsets[0]);
  const focal = grammarAt(focalPlacements, Math.floor(index / spatialTopologies.length), offsets[1]);
  const compatibleEdgeKeys = base.key === 'gesture-spray'
    ? new Set(['brush', 'fade', 'soft-hard'])
    : base.key === 'patina-layering'
      ? new Set(['brush', 'fade', 'fracture'])
      : base.key === 'directional-gradient'
        ? new Set(['fade', 'soft-hard'])
        : new Set(['hard', 'fade', 'fracture', 'outline']);
  const compatibleEdges = edgeLanguages.filter(item => compatibleEdgeKeys.has(item.key));
  const edge = grammarAt(compatibleEdges, index * 5 + Math.floor(index / 6), offsets[2]);
  const rhythm = grammarAt(visualRhythms, index * 3 + Math.floor(index / 4), offsets[3]);
  const grammarKey = [topology.key, focal.key, edge.key, rhythm.key].join('-');
  return {
    ...base,
    baseKey: base.key,
    key: `${base.key}::${grammarKey}`,
    name: `${base.name} · ${topology.key.toUpperCase()}`,
    instruction: `${base.instruction}。本稿空间语法=${topology.instruction}；重心=${focal.instruction}；边缘=${edge.instruction}；节奏=${rhythm.instruction}。这些维度共同生成新构图，不得回落到常见的“中腰主色块＋鞋头小呼应＋后跟小呼应”范式`,
    compositionFingerprint: grammarKey,
  };
}

function shuffled<T>(items: readonly T[], randomIndex: (length: number) => number) {
  const result = [...items];
  for (let end = result.length - 1; end > 0; end--) {
    const raw = randomIndex(end + 1);
    const index = Number.isInteger(raw) ? Math.max(0, Math.min(end, raw)) : 0;
    [result[end], result[index]] = [result[index], result[end]];
  }
  return result;
}

function normalized(value: string) {
  return value.toLocaleLowerCase().replace(/[\s，。；、,:：|｜/（）()[\]{}"'“”‘’·—_-]+/gu, '');
}

export function referenceSemanticKey(entry: Pick<LibraryEntry, 'category' | 'composition' | 'designDna' | 'name'>) {
  const composition = normalized(entry.composition || '');
  const expression = normalized(entry.designDna?.expression || '');
  const logo = normalized(entry.designDna?.logoStrategy || '');
  const regions = normalized((entry.designDna?.regionStrategies || []).map(item => `${item.region}${item.observed}${item.technique}`).join(''));
  const evidence = `${composition}${expression}${logo}${regions}${normalized(entry.name)}`;
  if (/鸳鸯|左右互换|不对称/.test(evidence)) return `intervention:paired-asymmetry:${composition.slice(0, 36)}`;
  if (/中底|侧墙|杯底|鞋帮宽带/.test(evidence)) return `intervention:sidewall:${composition.slice(0, 36)}`;
  if (/logo|品牌|字母|条纹/.test(evidence)) return `intervention:logo-led:${composition.slice(0, 36)}`;
  if (/骨架|支撑条|笼状|覆件/.test(evidence)) return `intervention:cage-led:${composition.slice(0, 36)}`;
  if (/金属|哑亮|光泽|电镀|珠光/.test(evidence)) return `intervention:finish-contrast:${composition.slice(0, 36)}`;
  if (/泼墨|喷绘|手势|大笔触/.test(evidence)) return `intervention:gesture-graphic:${composition.slice(0, 36)}`;
  if (/符号|图案|徽记|繁花|动漫/.test(evidence)) return `intervention:motif-field:${composition.slice(0, 36)}`;
  if (/高对比.*分区|主辅色.*视觉重心/.test(composition)) return 'composition:contrast-partition';
  if (/低至中对比.*留白|色块比例.*留白/.test(composition)) return 'composition:tonal-space';
  if (/渐变|晕染|流动色/.test(composition)) return 'composition:gradient-flow';
  if (/做旧|擦染|风化|斑驳/.test(composition)) return 'composition:patina';
  if (/图案|手绘|涂鸦|泼墨|笔触/.test(composition)) return 'composition:graphic-expression';
  if (/结构|路径|骨架|线带/.test(composition)) return 'composition:structural-path';
  if (composition) return `composition:${composition.slice(0, 96)}`;
  return expression ? `expression:${expression.slice(0, 96)}` : `entry:${entry.category}:${normalized(entry.name)}`;
}

export function usableVisualReference(entry: LibraryEntry) {
  if (entry.status !== 'active' || !['historical', 'trend', 'culture'].includes(entry.category)) return false;
  return Boolean(entry.designDna && entry.composition.trim() && entry.designDna.expression.trim());
}

function referenceSupportsStyle(entry: LibraryEntry, style: string) {
  if (!style.trim()) return false;
  const needle = normalized(style);
  const evidence = [entry.name, entry.summary, ...entry.emotion, entry.designDna?.meaning || '', entry.designDna?.expression || '', ...(entry.designDna?.aliases || [])]
    .map(normalized);
  return evidence.some(item => item.includes(needle));
}

export function buildBatchReferencePlan(
  library: readonly LibraryEntry[],
  count: number,
  randomIndex: (length: number) => number,
  excludedKeys: ReadonlySet<string> = new Set(),
  preferredStyles: readonly string[] = [],
) {
  const complete = library.filter(usableVisualReference);
  const fallback = library.filter(item => item.status === 'active' && item.category !== 'rule' && item.category !== 'material');
  const source = complete.length ? complete : fallback;
  const groups = new Map<string, LibraryEntry[]>();
  for (const entry of source) {
    const key = referenceSemanticKey(entry);
    const group = groups.get(key) || [];
    group.push(entry);
    groups.set(key, group);
  }
  const freshGroups = [...groups.entries()].filter(([key]) => !excludedKeys.has(key));
  const availableGroups = freshGroups.length >= Math.min(count, groups.size) ? freshGroups : [...groups.entries()];
  const orderedGroups = shuffled(availableGroups, randomIndex);
  const result: Array<LibraryEntry | undefined> = [];
  const remaining = [...orderedGroups];
  for (let index = 0; index < count; index++) {
    if (!orderedGroups.length) { result.push(undefined); continue; }
    const preferredStyle = preferredStyles[index] || '';
    const pool = remaining.length ? remaining : orderedGroups;
    const matching = pool.filter(([, entries]) => entries.some(entry => referenceSupportsStyle(entry, preferredStyle)));
    const candidates = matching.length ? matching : pool;
    const chosenGroup = shuffled(candidates, randomIndex)[0];
    const remainingIndex = remaining.indexOf(chosenGroup);
    if (remainingIndex >= 0) remaining.splice(remainingIndex, 1);
    const [, entries] = chosenGroup;
    const styleEntries = entries.filter(entry => referenceSupportsStyle(entry, preferredStyle));
    const entryPool = styleEntries.length ? styleEntries : entries;
    const chosen = shuffled(entryPool, randomIndex)[0];
    result.push(chosen);
  }
  return result;
}

export function buildBatchCompositionPlan(
  count: number,
  randomIndex: (length: number) => number,
  excludedKeys: ReadonlySet<string> = new Set(),
  primaryStyleNames: readonly string[] = [],
) {
  const excludedBaseKeys = new Set([...excludedKeys].map(key => key.split('::')[0]));
  const unused = designCompositionIdentities.filter(item => !excludedBaseKeys.has(item.key));
  const source = unused.length >= Math.min(count, designCompositionIdentities.length)
    ? unused
    : designCompositionIdentities;
  const total = Math.max(0, Math.floor(count));
  if (!total) return [];
  const minimalLimit = total >= 10 ? Math.max(1, Math.floor(total / 10)) : 0;
  const minimal = shuffled(source.filter(item => item.allowsColorOnly), randomIndex).slice(0, minimalLimit);
  const expressive = source.filter(item => !item.allowsColorOnly);
  // The agreed review ratio is three broad compositions in five drafts and five
  // in ten. Larger and smaller batches keep the same roughly half-batch rule.
  const broadTarget = Math.min(expressive.length, Math.ceil(total / 2));
  const broad = shuffled(expressive.filter(compositionUsesBroadColorField), randomIndex);
  const other = shuffled(expressive.filter(item => !compositionUsesBroadColorField(item)), randomIndex);
  const selected: DesignCompositionIdentity[] = [
    ...broad.slice(0, broadTarget),
    ...other.slice(0, Math.max(0, total - minimal.length - broadTarget)),
    ...minimal,
  ];
  const selectedKeys = new Set(selected.map(item => item.key));
  selected.push(...shuffled(source.filter(item => !selectedKeys.has(item.key)), randomIndex).slice(0, total - selected.length));
  const result: DesignCompositionIdentity[] = [];
  while (result.length < count) result.push(...shuffled(selected, randomIndex).slice(0, count - result.length));
  const pending = [...result];
  const styleOrdered = result.map((fallback, index) => {
    const preferredKeys = styleMeaningCompositionKeys(primaryStyleNames[index] || '');
    const matchingIndexes = pending.flatMap((item, pendingIndex) => preferredKeys.includes(item.key) ? [pendingIndex] : []);
    const selectedIndex = matchingIndexes.length
      ? matchingIndexes[Math.max(0, Math.min(matchingIndexes.length - 1, randomIndex(matchingIndexes.length)))]
      : Math.max(0, pending.indexOf(fallback));
    return pending.splice(selectedIndex, 1)[0];
  });
  const offsets = [spatialTopologies, focalPlacements, edgeLanguages, visualRhythms]
    .map(axis => randomIndex(axis.length));
  const decorated: DesignCompositionIdentity[] = [];
  const usedKeys = new Set<string>();
  for (let index = 0; index < styleOrdered.length; index++) {
    let recipeIndex = index;
    let candidate = decorateComposition(styleOrdered[index], recipeIndex, offsets);
    while ((usedKeys.has(candidate.key) || excludedKeys.has(candidate.key)) && recipeIndex < index + 96) {
      recipeIndex++;
      candidate = decorateComposition(styleOrdered[index], recipeIndex, offsets);
    }
    usedKeys.add(candidate.key);
    decorated.push(candidate);
  }
  return decorated;
}
