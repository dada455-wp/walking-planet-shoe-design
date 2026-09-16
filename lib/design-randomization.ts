import type { LibraryEntry } from './library-db';

export type DesignCompositionIdentity = {
  key: string;
  name: string;
  instruction: string;
  fallback: string;
};

export const designCompositionIdentities: readonly DesignCompositionIdentity[] = [
  { key: 'single-hero', name: '单一大主场', instruction: '选一块面积最大的适配实体表面建立一个占主导的大形，其余区域只做克制支撑和必要留白', fallback: '没有足够大的单块表面时，把同一大形按原裁片边界分段对位，不增加新裁片' },
  { key: 'forefoot-launch', name: '前掌起势', instruction: '视觉重心从外侧前掌或鞋头鞋面的允许区域起势，向中腰逐渐减弱，后腰保持安静收束', fallback: '鞋头材料受限时从最靠前的适配实体覆件起势' },
  { key: 'midfoot-stage', name: '中腰主场', instruction: '以外侧中腰承载面、品牌条纹周边或中央实体裁片为主场，形成远看清楚的中心构图', fallback: '中腰是开放网面时把主形转移到其上的实体骨架或相邻闭合裁片' },
  { key: 'rear-gravity', name: '后腰重心', instruction: '把主视觉集中在外侧后腰与外后跟允许表面，向前只保留一条低密度呼应关系', fallback: '后腰面积不足时使用中腰后半段与中底侧墙共同形成后置重心' },
  { key: 'upper-sidewall-stack', name: '上下层叠', instruction: '让外侧鞋面实体与中底外侧宽带形成上下两层明确主辅关系，避免把所有裁片平均分色', fallback: '中底侧墙过薄时以上方实体鞋面为主、侧墙只保留窄幅呼应' },
  { key: 'diagonal-motion', name: '斜向动势', instruction: '利用原有裁片和实体覆件形成一条从低到高或从前到后的斜向主势，其他细节服从同一方向', fallback: '跨缝时在物理空隙处断开并在下一实体表面对位延续' },
  { key: 'long-horizontal', name: '横向长势', instruction: '沿鞋体长度建立一条清楚的横向色场、路径或明暗关系，形成低重心连续视觉', fallback: '路径必须依附现有实体表面，不能悬空经过网孔或保护区' },
  { key: 'negative-space', name: '负形留白', instruction: '以一处有明确轮廓的留白切入主色面，让空白、边缘和周围色面共同构成主形', fallback: '原鞋底色本身可作为留白，但周围必须形成清楚边界，不能等同于未设计' },
  { key: 'logo-orbit', name: 'Logo中心关系', instruction: '以原有非金属 Logo 或品牌构成为视觉中心，让承载面、外描边和邻近实体形成一组主辅关系', fallback: '金属 Logo 保持原色，以周围色面和明暗反差建立中心关系' },
  { key: 'structural-path', name: '实体骨架路径', instruction: '让外侧真实 TPU、塑件、橡胶或合成材料骨架成为主路径，并与一块相邻实体表面形成连续关系', fallback: '没有实体骨架时改用原鞋最长的闭合包边或品牌条纹，不伪造结构' },
  { key: 'cluster-dispersal', name: '聚散节奏', instruction: '在一个允许区域形成密集主簇，再向前或向后逐渐稀疏，建立明显聚散而不是平均铺满', fallback: '克制风格可用色块、明暗或材质光泽完成聚散，不强制添加图案' },
  { key: 'paired-tension', name: '前后双焦', instruction: '在前掌与后腰建立大小不等的两个焦点，中腰以留白或单一路径连接，保持一主一辅', fallback: '可设计面积不足时保留主焦点，辅助焦点缩小为边缘或光泽呼应' },
] as const;

const broadColorFieldCompositionKeys = new Set([
  'single-hero',
  'midfoot-stage',
  'upper-sidewall-stack',
  'long-horizontal',
  'negative-space',
  'structural-path',
]);

export function compositionUsesBroadColorField(composition: Pick<DesignCompositionIdentity, 'key'>) {
  return broadColorFieldCompositionKeys.has(composition.key);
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
  if (/高对比.*分区|主辅色.*视觉重心/.test(composition)) return 'composition:contrast-partition';
  if (/低至中对比.*留白|色块比例.*留白/.test(composition)) return 'composition:tonal-space';
  if (/渐变|晕染|流动色/.test(composition)) return 'composition:gradient-flow';
  if (/做旧|擦染|风化|斑驳/.test(composition)) return 'composition:patina';
  if (/图案|手绘|涂鸦|泼墨|笔触/.test(composition)) return 'composition:graphic-expression';
  if (/结构|路径|骨架|线带/.test(composition)) return 'composition:structural-path';
  if (composition) return `composition:${composition.slice(0, 96)}`;
  const expression = normalized(entry.designDna?.expression || '');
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
  const unused = designCompositionIdentities.filter(item => !excludedKeys.has(item.key));
  const source = unused.length >= Math.min(count, designCompositionIdentities.length)
    ? unused
    : designCompositionIdentities;
  const selected = shuffled(source, randomIndex).slice(0, Math.min(count, source.length));
  const result: DesignCompositionIdentity[] = [];
  while (result.length < count) result.push(...shuffled(selected, randomIndex).slice(0, count - result.length));
  return result;
}
