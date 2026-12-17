import { decodePartMask, validPartMask, type PartMask } from './part-mask.ts';

export const MATERIAL_TEXTURE_VERSION = 'material-texture-v1' as const;
export const MATERIAL_TEXTURE_FEATURES = 60;
export type TextureMaterial =
  | 'leather'
  | 'synthetic'
  | 'woven'
  | 'film'
  | 'mesh'
  | 'knit'
  | 'suede'
  | 'rubber'
  | 'foam';
export type TextureMaterialLabel =
  | TextureMaterial
  | 'leather-like'
  | 'elastic-sole'
  | 'woven-knit';
export type MaterialTextureQuality = {
  usable: boolean;
  reason?: string;
  maskedPixels: number;
  interiorPixels: number;
  contrast: number;
  clippedFraction: number;
};
export type MaterialTextureSample = {
  id: string;
  groupId: string;
  sourceHash: string;
  material: TextureMaterialLabel;
  features: readonly number[];
  version: typeof MATERIAL_TEXTURE_VERSION;
  sourceLabel?: string;
  reviewed?: boolean;
  mixed?: boolean;
  painted?: boolean;
};
export type MaterialTextureSuggestion = {
  status: 'known' | 'ambiguous' | 'insufficient';
  candidates: { material: TextureMaterial; support: number }[];
  evidence: {
    sampleId: string;
    groupId: string;
    sourceHash: string;
    sourceLabel?: string;
    distance: number;
  }[];
  reason: string;
};

const clamp = (value: number) => Math.max(0, Math.min(1, value));
const radii = [1, 2, 4];
const directions = [
  [1, 0],
  [1, 1],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [-1, -1],
  [0, -1],
  [1, -1],
];

/** The descriptor reads interior greyscale texture only. It has no brand, colour,
 * filename, shoe-position or material-permission inputs. */
export function extractMaterialTexture(input: {
  pixels: ArrayLike<number>;
  width: number;
  height: number;
  mask: PartMask | ArrayLike<number>;
}): {
  version: typeof MATERIAL_TEXTURE_VERSION;
  features: number[];
  quality: MaterialTextureQuality;
} {
  const { pixels, width, height } = input;
  if (
    !Number.isInteger(width) ||
    !Number.isInteger(height) ||
    width < 1 ||
    height < 1 ||
    width > 2048 ||
    height > 2048 ||
    pixels.length !== width * height * 4
  )
    throw Error('材质纹理图片尺寸无效。');
  let mask: ArrayLike<number>;
  if ('runs' in input.mask) {
    if (
      !validPartMask(input.mask) ||
      input.mask.width !== width ||
      input.mask.height !== height
    )
      throw Error('材质纹理选区与原图尺寸不符。');
    mask = decodePartMask(input.mask);
  } else {
    if (input.mask.length !== width * height)
      throw Error('材质纹理选区与原图尺寸不符。');
    mask = input.mask;
  }
  let x0 = width,
    y0 = height,
    x1 = 0,
    y1 = 0,
    maskedPixels = 0,
    clipped = 0;
  for (let i = 0; i < mask.length; i++)
    if (mask[i] && pixels[i * 4 + 3] >= 128) {
      const r = pixels[i * 4],
        g = pixels[i * 4 + 1],
        b = pixels[i * 4 + 2];
      if (
        ![r, g, b].every(
          (channel) =>
            Number.isFinite(channel) && channel >= 0 && channel <= 255,
        )
      )
        throw Error('材质纹理像素无效。');
      const x = i % width,
        y = Math.floor(i / width);
      x0 = Math.min(x0, x);
      y0 = Math.min(y0, y);
      x1 = Math.max(x1, x + 1);
      y1 = Math.max(y1, y + 1);
      maskedPixels++;
      if (Math.max(r, g, b) <= 4 || Math.min(r, g, b) >= 251) clipped++;
    }
  const quality: MaterialTextureQuality = {
    usable: false,
    maskedPixels,
    interiorPixels: 0,
    contrast: 0,
    clippedFraction: maskedPixels ? clipped / maskedPixels : 0,
  };
  const result = (reason: string) => ({
    version: MATERIAL_TEXTURE_VERSION,
    features: [] as number[],
    quality: { ...quality, reason },
  });
  if (maskedPixels < 256) return result('选区内部有效纹理不足。');
  const scale = Math.min(1, 192 / Math.max(x1 - x0, y1 - y0));
  const w = Math.max(1, Math.round((x1 - x0) * scale)),
    h = Math.max(1, Math.round((y1 - y0) * scale));
  const grey = new Float64Array(w * h),
    valid = new Uint8Array(w * h),
    levels: number[] = [];
  // Every bilinear contributor must be inside the same mask. Outside pixels,
  // overlays and artificial black mask borders never become texture samples.
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const sx = x0 + (x + 0.5) / scale - 0.5,
        sy = y0 + (y + 0.5) / scale - 0.5;
      const left = Math.max(x0, Math.floor(sx)),
        top = Math.max(y0, Math.floor(sy));
      const right = Math.min(x1 - 1, left + 1),
        bottom = Math.min(y1 - 1, top + 1);
      const indices = [
        top * width + left,
        top * width + right,
        bottom * width + left,
        bottom * width + right,
      ];
      if (indices.some((index) => !mask[index] || pixels[index * 4 + 3] < 128))
        continue;
      const tx = clamp(sx - left),
        ty = clamp(sy - top),
        weights = [(1 - tx) * (1 - ty), tx * (1 - ty), (1 - tx) * ty, tx * ty];
      let light = 0;
      indices.forEach((index, n) => {
        light +=
          (weights[n] *
            (pixels[index * 4] +
              pixels[index * 4 + 1] +
              pixels[index * 4 + 2])) /
          765;
      });
      const i = y * w + x;
      grey[i] = light;
      valid[i] = 1;
      levels.push(light);
    }
  levels.sort((a, b) => a - b);
  const low = levels[Math.floor(levels.length * 0.05)] || 0,
    high = levels[Math.floor(levels.length * 0.95)] || 0;
  quality.contrast = high - low;
  if (high - low < 3 / 255)
    return result('纹理对比不足，请使用更清楚的原鞋局部。');
  if (quality.clippedFraction > 0.85)
    return result('选区过曝或过暗，无法可靠比较纹理。');
  for (let i = 0; i < grey.length; i++)
    grey[i] = clamp((grey[i] - low) / (high - low));
  const integral = new Uint32Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) {
    let row = 0;
    for (let x = 0; x < w; x++) {
      row += valid[y * w + x];
      integral[(y + 1) * (w + 1) + x + 1] = integral[y * (w + 1) + x + 1] + row;
    }
  }
  const centers: number[] = [];
  for (let y = 4; y < h - 4; y++)
    for (let x = 4; x < w - 4; x++) {
      const count =
        integral[(y + 5) * (w + 1) + x + 5] -
        integral[(y - 4) * (w + 1) + x + 5] -
        integral[(y + 5) * (w + 1) + x - 4] +
        integral[(y - 4) * (w + 1) + x - 4];
      if (count === 81) centers.push(y * w + x);
    }
  quality.interiorPixels = centers.length;
  if (centers.length < 128)
    return result('选区太窄、边界过多或遮挡过多，请另选清楚的单材质内部。');
  const features: number[] = [];
  for (const radius of radii) {
    const histogram = Array<number>(10).fill(0);
    for (const i of centers) {
      const bits = directions.map(([dx, dy]) =>
        Number(grey[i + dy * radius * w + dx * radius] >= grey[i]),
      );
      const transitions = bits.reduce(
        (sum, bit, n) => sum + Number(bit !== bits[(n + 1) % 8]),
        0,
      );
      const bin =
        transitions <= 2 ? bits.reduce((sum, bit) => sum + bit, 0) : 9;
      histogram[bin]++;
    }
    features.push(...histogram.map((count) => count / centers.length));
  }
  const gradient = Array<number>(8).fill(0);
  let gradientTotal = 0;
  for (const i of centers) {
    const dx = grey[i + 1] - grey[i - 1],
      dy = grey[i + w] - grey[i - w],
      magnitude = Math.hypot(dx, dy);
    const angle = (Math.atan2(dy, dx) + Math.PI) % Math.PI,
      bin = Math.min(7, Math.floor((angle / Math.PI) * 8));
    gradient[bin] += magnitude;
    gradientTotal += magnitude;
  }
  // Sorted directions retain anisotropy without learning a brand's orientation.
  features.push(
    ...gradient
      .map((value) => (gradientTotal ? value / gradientTotal : 0))
      .sort((a, b) => b - a),
  );
  for (const radius of radii)
    for (const offset of [radius, radius * w]) {
      let energy = 0;
      for (const i of centers) energy += Math.abs(grey[i] - grey[i + offset]);
      features.push(energy / centers.length);
    }
  for (const [dx, dy] of directions.slice(0, 4)) {
    const joint = new Float64Array(64);
    for (const i of centers) {
      const a = Math.min(7, Math.floor(grey[i] * 8)),
        b = Math.min(7, Math.floor(grey[i + dy * w + dx] * 8));
      joint[a * 8 + b]++;
    }
    let contrast = 0,
      homogeneity = 0,
      entropy = 0,
      energy = 0;
    for (let a = 0; a < 8; a++)
      for (let b = 0; b < 8; b++) {
        const probability = joint[a * 8 + b] / centers.length;
        if (!probability) continue;
        contrast += (probability * (a - b) ** 2) / 49;
        homogeneity += probability / (1 + Math.abs(a - b));
        entropy -= (probability * Math.log2(probability)) / 6;
        energy += probability ** 2;
      }
    features.push(contrast, homogeneity, entropy, energy);
  }
  return {
    version: MATERIAL_TEXTURE_VERSION,
    features,
    quality: { ...quality, usable: true },
  };
}

const materials: TextureMaterialLabel[] = [
  'leather',
  'synthetic',
  'woven',
  'film',
  'mesh',
  'knit',
  'suede',
  'rubber',
  'foam',
  'leather-like',
  'elastic-sole',
  'woven-knit',
];
const materialCandidates = (label: TextureMaterialLabel): TextureMaterial[] =>
  label === 'leather-like'
    ? ['leather', 'synthetic']
    : label === 'elastic-sole'
      ? ['rubber', 'foam']
      : label === 'woven-knit'
        ? ['woven', 'knit']
        : [label];
const validFeatures = (features: readonly number[]) =>
  features.length === MATERIAL_TEXTURE_FEATURES &&
  features.every((value) => Number.isFinite(value) && value >= 0 && value <= 1);

export function isMaterialTextureSample(
  value: unknown,
): value is MaterialTextureSample {
  if (!value || typeof value !== 'object') return false;
  const sample = value as MaterialTextureSample;
  return (
    typeof sample.id === 'string' &&
    Boolean(sample.id) &&
    typeof sample.groupId === 'string' &&
    Boolean(sample.groupId) &&
    typeof sample.sourceHash === 'string' &&
    /^[a-f0-9]{64}$/i.test(sample.sourceHash) &&
    sample.version === MATERIAL_TEXTURE_VERSION &&
    materials.includes(sample.material) &&
    Array.isArray(sample.features) &&
    validFeatures(sample.features)
  );
}
const featureDistance = (a: readonly number[], b: readonly number[]) => {
  // Hellinger distance for the texture/gradient histograms, mean absolute
  // differences for scalar features. No statistics are fitted on the query.
  let histogram = 0,
    scalars = 0;
  for (let i = 0; i < 38; i++)
    histogram += (Math.sqrt(a[i]) - Math.sqrt(b[i])) ** 2;
  for (let i = 38; i < a.length; i++) scalars += Math.abs(a[i] - b[i]);
  return Math.sqrt(histogram / 8) * 0.75 + (scalars / (a.length - 38)) * 0.25;
};

/** A nearest-group suggestion, never a confirmed material or edit permission.
 * Support is neighbour agreement and must not be presented as accuracy. */
export function suggestMaterial(
  features: readonly number[],
  samples: readonly MaterialTextureSample[],
  options: { sourceHash?: string; position?: string } = {},
): MaterialTextureSuggestion {
  const insufficient = (reason: string): MaterialTextureSuggestion => ({
    status: 'insufficient',
    candidates: [],
    evidence: [],
    reason,
  });
  if (!validFeatures(features)) return insufficient('没有可比较的有效纹理。');
  const excludedGroups = new Set(
    samples
      .filter((sample) => sample.sourceHash === options.sourceHash)
      .map((sample) => sample.groupId),
  );
  const valid = samples.filter(
    (sample) =>
      isMaterialTextureSample(sample) &&
      sample.reviewed !== false &&
      !sample.mixed &&
      !sample.painted &&
      sample.sourceHash !== options.sourceHash &&
      !excludedGroups.has(sample.groupId),
  );
  const byGroup = new Map<
    string,
    { sample: MaterialTextureSample; distance: number }[]
  >();
  for (const sample of valid) {
    const entries = byGroup.get(sample.groupId) || [];
    entries.push({
      sample,
      distance: featureDistance(features, sample.features),
    });
    byGroup.set(sample.groupId, entries);
  }
  const nearest = [...byGroup.values()]
    .map((entries) => {
      entries.sort(
        (a, b) =>
          a.distance - b.distance || a.sample.id.localeCompare(b.sample.id),
      );
      const best = entries[0],
        close = entries.filter(
          (entry) => entry.distance <= best.distance + 0.02,
        );
      const candidates = [
        ...new Set(
          close.flatMap((entry) => materialCandidates(entry.sample.material)),
        ),
      ];
      return { ...best, candidates };
    })
    .sort(
      (a, b) =>
        a.distance - b.distance || a.sample.id.localeCompare(b.sample.id),
    );
  if (nearest.length < 2)
    return insufficient('独立原鞋样本不足，请人工确认并积累样本。');
  if (nearest[0].distance > 0.22)
    return insufficient('当前纹理超出现有样本范围，请人工确认。');
  const neighbours = nearest
    .filter(
      (item) => item.distance <= Math.min(0.22, nearest[0].distance + 0.06),
    )
    .slice(0, 5);
  const scores = new Map<TextureMaterial, number>();
  for (const { candidates, distance } of neighbours) {
    const weight = 1 / (0.02 + distance);
    for (const material of candidates)
      scores.set(
        material,
        (scores.get(material) || 0) + weight / candidates.length,
      );
  }
  const total = [...scores.values()].reduce((sum, value) => sum + value, 0);
  const candidates = [...scores]
    .map(([material, score]) => ({ material, support: score / total }))
    .sort(
      (a, b) => b.support - a.support || a.material.localeCompare(b.material),
    );
  const top = candidates[0];
  const evidence = neighbours.map(({ sample, distance }) => ({
    sampleId: sample.id,
    groupId: sample.groupId,
    sourceHash: sample.sourceHash,
    ...(sample.sourceLabel ? { sourceLabel: sample.sourceLabel } : {}),
    distance,
  }));
  const independentSources = new Set(
    neighbours.map((item) => item.sample.sourceHash),
  );
  const clear =
    neighbours.length >= 3 &&
    independentSources.size >= 3 &&
    candidates.length === 1;
  return {
    status: clear ? 'known' : 'ambiguous',
    candidates,
    evidence,
    reason: clear
      ? '至少三双独立原鞋的近邻支持同一材质候选，仍须核对。'
      : top && candidates.length > 1
        ? '相似纹理对应多种材质，请核对候选或补充清楚局部。'
        : '近邻独立原鞋数量不足三双，请人工核对。',
  };
}
