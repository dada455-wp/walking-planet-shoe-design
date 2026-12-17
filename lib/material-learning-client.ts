'use client';

import {
  extractMaterialTexture,
  isMaterialTextureSample,
  type MaterialTextureSample,
} from './material-texture-classifier.ts';
import { validPartMask, type PartMask } from './part-mask.ts';

type OriginalPixels = {
  pixels: Uint8ClampedArray;
  width: number;
  height: number;
};
const decoded = new WeakMap<Blob, Map<string, Promise<OriginalPixels>>>();

/** Decode this original at its own saved mask resolution. No network model or
 * annotated/painted guide is used as a texture donor. */
export function readMaterialOriginalPixels(
  original: Blob,
  width: number,
  height: number,
): Promise<OriginalPixels> {
  if (
    !Number.isInteger(width) ||
    !Number.isInteger(height) ||
    width < 1 ||
    height < 1 ||
    width > 2048 ||
    height > 2048
  )
    return Promise.reject(Error('原鞋纹理尺寸无效。'));
  let sizes = decoded.get(original);
  if (!sizes) {
    sizes = new Map();
    decoded.set(original, sizes);
  }
  const key = width + 'x' + height,
    cached = sizes.get(key);
  if (cached) return cached;
  const pending = (async () => {
    const bitmap = await createImageBitmap(original);
    try {
      if (
        Math.abs(bitmap.width * height - bitmap.height * width) >
        bitmap.width + bitmap.height
      )
        throw Error('原鞋与选区比例不对应，请重新确认当前原图。');
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d', { willReadFrequently: true });
      if (!context) throw Error('浏览器无法读取当前原鞋纹理。');
      context.drawImage(bitmap, 0, 0, width, height);
      return {
        pixels: context.getImageData(0, 0, width, height).data,
        width,
        height,
      };
    } finally {
      bitmap.close();
    }
  })();
  sizes.set(key, pending);
  // Bound cached working resolutions per original. Failed decodes can be retried.
  if (sizes.size > 2) sizes.delete(sizes.keys().next().value!);
  void pending.catch(() => {
    if (sizes.get(key) === pending) sizes.delete(key);
  });
  return pending;
}

export async function extractOriginalMaterialFeatures(
  original: Blob,
  mask: PartMask,
) {
  if (!validPartMask(mask)) throw Error('请先确认当前部件的有效选区。');
  const result = extractMaterialTexture({
    ...(await readMaterialOriginalPixels(original, mask.width, mask.height)),
    mask,
  });
  if (!result.quality.usable)
    throw Error(
      result.quality.reason || '当前选区没有足够的有效纹理，请人工确认材质。',
    );
  return result;
}

/** The caller provides a lazy import of the bundled, reviewed dataset. This
 * adapter does not fetch a recognition service or require a model download. */
export async function loadBundledMaterialSamples(
  read: () => Promise<unknown>,
): Promise<MaterialTextureSample[]> {
  const module = await read(),
    value =
      module && typeof module === 'object' && 'default' in module
        ? module.default
        : module;
  if (
    !value ||
    typeof value !== 'object' ||
    !('samples' in value) ||
    !Array.isArray(value.samples)
  )
    throw Error('内部材质样本库无法读取。');
  if (!value.samples.every(isMaterialTextureSample))
    throw Error('内部材质样本格式与当前纹理版本不匹配。');
  return value.samples.filter(
    (sample) => sample.reviewed !== false && !sample.mixed && !sample.painted,
  );
}
