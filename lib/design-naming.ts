import { selectDesignTitle } from './design-title-catalog.ts';

export type DesignNameInput = {
  poeticRoots: readonly string[];
  serial: number;
  colorName?: string;
  colorRelation?: string;
  /** The actual primary colour, followed by the executed palette in role order. */
  mainColor?: string;
  paletteColors?: readonly string[];
  /** Short subjects from executed layers, never reference examples or a wish list. */
  motifs?: readonly string[];
  visualForm?: string;
  style?: string;
  positiveTheme?: string;
  /** An explicit user title wins, including an intentional existing-name match. */
  explicitName?: string;
  /** Independent display entropy, never used by image-generation identity. */
  displaySeed?:string;
};

const poeticPrefixes = [
  '月汐', '晨雾', '薄暮', '星屿', '远岚', '浮光', '云岸', '静海',
  '春潮', '夜航', '风迹', '花信', '蓝调', '微光', '长风', '晴湾',
  '向光', '逐浪', '旷野', '星河', '自在', '热望', '新生', '无界',
] as const;

const poeticCadences = [
  '序曲', '回响', '来信', '漫游', '纪行', '轻语', '幻梦', '远行',
  '余韵', '诗篇', '新章', '未央', '拾光', '入夜', '初醒', '缓歌',
  '登场', '重启', '同行', '生长', '盛放', '觉醒', '出发', '闪耀',
  '放映厅', '游乐场', '电台', '万花筒', '失重', '新宇宙', '漫想曲', '引力场',
  '奇遇记', '梦境岛', '浪潮', '异想集', '星际漫步', '午夜派对', '新片场', '自由频率',
] as const;

const imaginativeRoots = [
  '霓虹', '月球', '银河', '像素', '午夜', '糖果', '流星', '云端', '磁场', '水晶',
  '柠檬', '迷幻', '异色', '彩虹', '蓝调', '玫瑰', '火花', '星际', '幻影', '日落',
  '深海', '脉冲', '秘境', '超新星', '热带', '电波', '梦核', '未来', '野心', '自由',
] as const;

const imaginativeCadences = ['奇遇', '漫想', '共振', '新域', '幻境', '派对', '引力', '奇境', '放映', '出逃', '异想', '远征'] as const;

const colorNamePairs: readonly [RegExp, readonly string[]][] = [
  [/黑|炭|墨|曜|煤/iu, ['墨影', '曜夜', '炭光', '黑曜']],
  [/灰|银|雾|烟|旧白/iu, ['雾银', '灰岸', '烟岚', '霜影']],
  [/白|象牙|奶油|米|乳白/iu, ['月白', '象牙', '云白', '霜花']],
  [/蓝|青|靛|海|湖/iu, ['海蓝', '青岚', '靛潮', '澄湾']],
  [/紫|藤|薰衣草/iu, ['紫宸', '暮紫', '藤雾', '幻紫']],
  [/红|酒红|朱|绛|莓/iu, ['赤霞', '绛火', '莓焰', '朱砂']],
  [/橙|橘|珊瑚/iu, ['橙焰', '暖橘', '珊火', '日炽']],
  [/粉|玫瑰|桃/iu, ['桃雾', '粉霞', '玫影', '绯云']],
  [/绿|苔|橄榄|薄荷/iu, ['苔光', '森青', '薄荷', '碧野']],
  [/黄|柠檬|金|铜/iu, ['鎏金', '金芒', '柠光', '铜晓']],
  [/棕|咖啡|卡其|沙|土/iu, ['砂棕', '焦糖', '褐岸', '暖砾']],
] as const;

const colorCadences = ['流光', '入夜', '映潮', '见曦', '成诗', '漫行', '轻燃', '向远', '生辉', '越界', '有声', '未央'] as const;

const blockedInstructionWords = /工艺|喷涂|喷绘|喷墨|手绘|做旧|渐变|遮罩|分色|色块|构图|结构|骨架|路径|鞋帮|鞋底|侧墙|中底|Logo|logo|标识|裁片|材料|主设计|辅助设计|表面效果/giu;

function cleanPoeticRoot(value: string) {
  return value
    .replace(blockedInstructionWords, '')
    .replace(/[\s/／｜|·+＋×（）()：:]+/gu, '')
    .trim()
    .slice(0, 8);
}

/**
 * Product naming is an independent artistic layer. Colour-led candidates are
 * tried first, while style roots remain a fallback so names stay varied.
 */
export function buildLegacyGenerationName(
  input: DesignNameInput,
  usedNames: ReadonlySet<string>,
  randomIndex: (length: number) => number,
) {
  const suppliedRoots = input.poeticRoots.map(cleanPoeticRoot).filter(Boolean);
  const roots = [...new Set(suppliedRoots.length
    ? suppliedRoots
    : ['足下成诗', '色彩漫步', '画境新章', '潮汐来信'])];
  const rootStart = randomIndex(roots.length);
  const prefixStart = randomIndex(poeticPrefixes.length);
  const cadenceStart = randomIndex(poeticCadences.length);
  const candidates: string[] = [];

  // The visible palette drives the first naming pass, so a black/blue/gold
  // design does not receive the same generic title as a pink/white design.
  if (input.colorName) {
    const matched = colorNamePairs.filter(([pattern]) => pattern.test(input.colorName || ''));
    const colorRoots = matched.flatMap(([, words]) => words);
    const relationCadence = /撞|对比|双色|多色|强调/iu.test(input.colorRelation || '') ? ['交响', '相逢', '碰撞'] : [];
    const cadences = [...relationCadence, ...colorCadences];
    for (let offset = 0; offset < Math.max(colorRoots.length, cadences.length); offset++) {
      const colorRoot = colorRoots[(offset + input.serial) % Math.max(colorRoots.length, 1)];
      const cadence = cadences[(offset + input.serial) % cadences.length];
      if (colorRoot) {
        const imaginative = imaginativeRoots[(offset + prefixStart + input.serial) % imaginativeRoots.length];
        const imaginativeCadence = imaginativeCadences[(offset + cadenceStart + input.serial) % imaginativeCadences.length];
        candidates.push(`${colorRoot}${imaginative}${imaginativeCadence}`);
        candidates.push(`${imaginative}${colorRoot}${imaginativeCadence}`);
        candidates.push(`${colorRoot}${cadence}`);
        candidates.push(`${colorRoot}${roots[(offset + rootStart) % roots.length]}`);
      }
    }
  }

  for (let offset = 0; offset < roots.length; offset++) {
    candidates.push(roots[(rootStart + offset) % roots.length]);
  }

  // Build a much larger, trend-aware product-name space after the distinctive
  // style names have been used. These labels never constrain the design prompt.
  for (let offset = 0; offset < imaginativeRoots.length; offset++) {
    const image = imaginativeRoots[(prefixStart + offset + input.serial) % imaginativeRoots.length];
    const cadence = poeticCadences[(cadenceStart + offset * 3) % poeticCadences.length];
    candidates.push(`${image}${cadence}`);
    candidates.push(`${roots[(rootStart + offset) % roots.length]}${image}`);
  }
  for (let offset = 0; offset < Math.max(poeticPrefixes.length, poeticCadences.length); offset++) {
    const prefix = poeticPrefixes[(prefixStart + offset) % poeticPrefixes.length];
    const cadence = poeticCadences[(cadenceStart + offset) % poeticCadences.length];
    for (let rootOffset = 0; rootOffset < roots.length; rootOffset++) {
      const root = roots[(rootStart + rootOffset) % roots.length];
      candidates.push(`${root}${cadence}`);
      candidates.push(`${prefix}${root}`);
    }
  }

  const available = candidates.find(candidate => !usedNames.has(candidate));
  if (available) return available;

  const root = roots[rootStart];
  const prefix = imaginativeRoots[(prefixStart + input.serial) % imaginativeRoots.length];
  const cadence = poeticCadences[(cadenceStart + input.serial) % poeticCadences.length];
  return `${prefix}${root}${cadence}`;
}

/** A comparison key only: never use it to rewrite a saved display name. */
export function normalizeDesignName(value: string): string {
  return value.normalize('NFKC').toLocaleLowerCase('en-US').replace(/[\p{White_Space}\p{P}\p{S}\p{Z}\p{C}]/gu, '');
}

/** Display titles use complete phrases; planner identity keeps its original draws. */
export function buildDistinctDesignName(
  input: DesignNameInput,
  usedNames: ReadonlySet<string>,
  randomIndex: (length: number) => number,
): string {
  const supplied = input.poeticRoots.map(cleanPoeticRoot).filter(Boolean);
  const roots = [...new Set(supplied.length ? supplied : ['足下成诗', '色彩漫步', '画境新章', '潮汐来信'])];
  const rootStart = randomIndex(roots.length);
  const prefixStart = randomIndex(poeticPrefixes.length);
  const cadenceStart = randomIndex(poeticCadences.length);
  if (input.explicitName?.trim()) return input.explicitName.trim().slice(0, 16);
  return selectDesignTitle(input, usedNames, input.serial * 997 + rootStart * 41 + prefixStart * 43 + cadenceStart);
}

/** Keep image-generation identity byte-compatible with the pre-naming change. */
export function buildDesignNaming(
  input: DesignNameInput,
  usedNames: ReadonlySet<string>,
  usedGenerationNames: ReadonlySet<string>,
  randomIndex: (length: number) => number,
) {
  const draws: number[] = [];
  const generationTheme = buildLegacyGenerationName(input, usedGenerationNames, length => {
    const index = randomIndex(length);
    draws.push(index);
    return index;
  });
  let cursor = 0;
  const name = buildDistinctDesignName(input, usedNames, () => draws[cursor++]);
  return { name, generationTheme };
}
