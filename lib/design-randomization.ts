import type { LibraryEntry } from './library-db';

export type DesignCompositionIdentity = {
  key: string;
  baseKey?: string;
  name: string;
  interventionFamily: string;
  instruction: string;
  fallback: string;
  allowsColorOnly: boolean;
  symbolMode: 'required' | 'optional' | 'none';
  compositionFingerprint?: string;
  paletteArchitecture?: string;
};

export const designCompositionIdentities: readonly DesignCompositionIdentity[] = [
  { key: 'hero-graphic-canvas', name: '大图形主场', interventionFamily: '图形主导', instruction: '在一块大面积实体表面或多个相邻适配实体表面建立一个远看完整的大尺度原创图形或抽象手势，跨缝处断开并准确对位；再以一处小回声收尾，不能退化为裁片换色或谨慎小点缀', fallback: '连续实体面积不足时，把同一主形拆成前后有明确关系的两段，仍保持一个视觉动作', allowsColorOnly: false, symbolMode: 'required' },
  { key: 'gesture-spray', name: '喷绘手势', interventionFamily: '图形主导', instruction: '用一条有方向、粗细、浓淡和起止点的喷绘、泼墨或画笔主势贯穿允许区域，并用少量受控飞溅或线条形成近看层级', fallback: '不适合湿画效果时改用硬边遮罩模拟同一方向与聚散，不能只做均匀渐变', allowsColorOnly: false, symbolMode: 'required' },
  { key: 'panel-architecture', name: '整片分区构成', interventionFamily: '色面构成', instruction: '选择若干完整实体裁片建立大、中、小三级色面和清楚主辅比例，至少一处使用非平均的切分、套色或边界关系，使整体不是逐片换色', fallback: '裁片较少时用一个大色面、一个窄色面和原底留白形成三级关系', allowsColorOnly: false, symbolMode: 'optional' },
  { key: 'logo-led-identity', name: 'Logo身份主导', interventionFamily: '品牌主导', instruction: '让原有非金属 Logo、字母或品牌条纹成为第一视觉：可完整改色、逐字／逐条配色、等比放大后的表面视觉延伸、描边或光泽反差，并用足够面积的实体承载面和相关辅助面托起品牌识别', fallback: '金属 Logo 保持原色，以完整包围色场、边缘反差和相邻图形放大其存在感', allowsColorOnly: false, symbolMode: 'optional' },
  { key: 'structural-cage-lead', name: '骨架路径主导', interventionFamily: '结构主导', instruction: '把外侧真实骨架、支撑条、品牌条纹或闭合包边作为完整连续主路径，使用交替配色、方向渐变、边缘、纹理或局部图形让每条主要实体共同完成设计', fallback: '没有外置骨架时使用最长的闭合覆片或品牌条纹承担路径，不伪造新结构', allowsColorOnly: false, symbolMode: 'optional' },
  { key: 'sidewall-story', name: '鞋帮侧墙叙事', interventionFamily: '侧墙主导', instruction: '让非接地中底侧墙或杯底宽带成为连续长画布，以色场、节奏图形、渐变或受控点层建立主势，并在上方外侧鞋面安排一个明确呼应', fallback: '侧墙过薄时让它只承担连续边线，上移到相邻实体鞋面完成主视觉', allowsColorOnly: false, symbolMode: 'optional' },
  { key: 'patina-layering', name: '做旧色层叠加', interventionFamily: '表面主导', instruction: '在适配实体面建立有方向的底色、磨蚀层和残留色层，边缘、折弯与主场密度有差异；必须同时出现一个干净对照区和一个精细焦点，不能均匀撒脏', fallback: '不适合重做旧的材料改为低覆盖擦色、干刷边缘与一处旧金属视觉高光', allowsColorOnly: false, symbolMode: 'optional' },
  { key: 'material-finish-contrast', name: '材质光泽反差', interventionFamily: '表面主导', instruction: '在保持原材质的前提下，让两至三块适配实体面形成哑光／亮光、金属感／普通色、透明叠色／实色的层级，并加入一处边缘或微型图形作为设计证据', fallback: '表面效果受限时用明暗、综合色与边缘密度模拟反差，保留原纹理', allowsColorOnly: false, symbolMode: 'optional' },
  { key: 'directional-gradient', name: '方向渐变路径', interventionFamily: '渐变主导', instruction: '建立有明确起点、终点、方向和宽度变化的一条渐变路径，让它穿过适配实体表面并在 Logo、骨架或侧墙处产生一次可见转折；禁止全鞋统一综合色', fallback: '无法连续跨面时在相邻实体面按同一方向分别落色并对位', allowsColorOnly: false, symbolMode: 'optional' },
  { key: 'motif-field', name: '原创符号场', interventionFamily: '图形主导', instruction: '选择一个简单原创符号家族，通过大小、旋转、疏密和裁切形成一处主簇与一处稀疏回声；不能平均贴满，也不能复制角色、品牌或现成艺术图案', fallback: '复杂曲面改用更简单的点、短线、缺口弧、折角或色块边框', allowsColorOnly: false, symbolMode: 'required' },
  { key: 'fore-rear-dialogue', name: '鞋头后跟对话', interventionFamily: '双焦主导', instruction: '只在鞋头鞋面原裁片与鞋口线以下的外后跟原裁片建立大小不同但语言一致的两个视觉焦点；中腰可用一条低密度路径连接。两端都必须在第一条原接缝停止，不得进入鞋舌、鞋口、后跟拉环／提带或鞋口线以上延伸', fallback: '任一端面积不足时取消该端并把另一端作为主焦点，不得为凑双焦跨入保护区', allowsColorOnly: false, symbolMode: 'optional' },
  { key: 'negative-space-cut', name: '负形切片', interventionFamily: '色面构成', instruction: '用一处轮廓明确的原底留白切入大色面，再以描边、错位色层或小图形让留白成为主动构图；不能把未处理区域解释成留白', fallback: '表面较碎时让负形沿原接缝折转并在相邻实体面继续', allowsColorOnly: false, symbolMode: 'optional' },
  { key: 'micro-macro-hierarchy', name: '远近双层巧思', interventionFamily: '层级主导', instruction: '先完成一个远看清楚的大色场、Logo关系或大图形，再加入一组近看才能发现的原创细线、粗描边、小标记或点层；两层必须共享同一主题而非互相堆积', fallback: '面积不足时保留远看主场，并把近看层集中到 Logo 边缘或一块小实体裁片', allowsColorOnly: false, symbolMode: 'required' },
  { key: 'minimal-precision', name: '精准极简', interventionFamily: '极简主导', instruction: '只在一至两块适配实体面用精确比例、干净边界、完整 Logo 关系和一处细微材质反差完成克制设计；简单不等于遗漏或随意换色', fallback: '用一条高质量描边或一个完整低对比色区完成焦点', allowsColorOnly: true, symbolMode: 'none' },
] as const;

const broadColorFieldCompositionKeys = new Set([
  'panel-architecture',
  'logo-led-identity',
  'structural-cage-lead',
  'sidewall-story',
  'directional-gradient',
  'negative-space-cut',
]);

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

const paletteArchitectures: readonly CompositionGrammarAxis[] = [
  { key: 'original-negative', instruction: '原鞋主色作为主动负形和呼吸区，新色集中成一个强主场' },
  { key: 'new-dominant', instruction: '一个获准新主色承担最大视觉面积，原鞋主色退为边框、缓冲或结构线' },
  { key: 'inversion', instruction: '在主场与辅助面交换深浅、冷暖或饱和度角色，形成一次明确反转' },
  { key: 'counterweights', instruction: '两种主辅色落在距离较远且面积不等的区域，中间由原色隔开' },
  { key: 'accent-burst', instruction: '综合色保持稳定，只让一个高辨识强调色在焦点处爆发并快速减弱' },
  { key: 'tonal-depth', instruction: '同一综合色通过三档明暗或哑亮差建立深度，再用极少强调色收尾' },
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
  const palette = grammarAt(paletteArchitectures, index * 5 + Math.floor(index / 3), offsets[4]);
  const grammarKey = [topology.key, focal.key, edge.key, rhythm.key, palette.key].join('-');
  return {
    ...base,
    baseKey: base.key,
    key: `${base.key}::${grammarKey}`,
    name: `${base.name} · ${topology.key.toUpperCase()}`,
    instruction: `${base.instruction}。本稿空间语法=${topology.instruction}；重心=${focal.instruction}；边缘=${edge.instruction}；节奏=${rhythm.instruction}。这些维度共同生成新构图，不得回落到常见的“中腰主色块＋鞋头小呼应＋后跟小呼应”范式`,
    compositionFingerprint: grammarKey,
    paletteArchitecture: palette.instruction,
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
  const offsets = [spatialTopologies, focalPlacements, edgeLanguages, visualRhythms, paletteArchitectures]
    .map(axis => randomIndex(axis.length));
  const decorated: DesignCompositionIdentity[] = [];
  const usedKeys = new Set<string>();
  for (let index = 0; index < result.length; index++) {
    let recipeIndex = index;
    let candidate = decorateComposition(result[index], recipeIndex, offsets);
    while ((usedKeys.has(candidate.key) || excludedKeys.has(candidate.key)) && recipeIndex < index + 96) {
      recipeIndex++;
      candidate = decorateComposition(result[index], recipeIndex, offsets);
    }
    usedKeys.add(candidate.key);
    decorated.push(candidate);
  }
  return decorated;
}
