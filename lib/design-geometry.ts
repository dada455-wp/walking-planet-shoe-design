export type SilhouetteCheck = {
  ok: boolean;
  intersectionOverUnion: number;
  areaRatio: number;
  maxBoundsShift: number;
};

type Bounds = { left: number; top: number; right: number; bottom: number };

function bounds(mask: Uint8Array, width: number, height: number): Bounds | undefined {
  let left = width, top = height, right = -1, bottom = -1;
  for (let index = 0; index < mask.length; index++) {
    if (!mask[index]) continue;
    const x = index % width, y = Math.floor(index / width);
    left = Math.min(left, x); top = Math.min(top, y);
    right = Math.max(right, x); bottom = Math.max(bottom, y);
  }
  return right < 0 ? undefined : { left, top, right, bottom };
}

export function compareSilhouettes(reference: Uint8Array, candidate: Uint8Array, width: number, height: number, strict = false): SilhouetteCheck {
  if (reference.length !== candidate.length || reference.length !== width * height) throw new Error('轮廓尺寸不一致。');
  const referenceBounds = bounds(reference, width, height);
  const candidateBounds = bounds(candidate, width, height);
  if (!referenceBounds || !candidateBounds) return { ok: false, intersectionOverUnion: 0, areaRatio: 0, maxBoundsShift: 1 };
  let referenceArea = 0, candidateArea = 0, intersection = 0, union = 0;
  for (let index = 0; index < reference.length; index++) {
    const a = Boolean(reference[index]), b = Boolean(candidate[index]);
    if (a) referenceArea++; if (b) candidateArea++;
    if (a && b) intersection++; if (a || b) union++;
  }
  const shifts = [
    Math.abs(referenceBounds.left - candidateBounds.left) / width,
    Math.abs(referenceBounds.right - candidateBounds.right) / width,
    Math.abs(referenceBounds.top - candidateBounds.top) / height,
    Math.abs(referenceBounds.bottom - candidateBounds.bottom) / height,
  ];
  const result = {
    intersectionOverUnion: union ? intersection / union : 0,
    areaRatio: referenceArea ? candidateArea / referenceArea : 0,
    maxBoundsShift: Math.max(...shifts),
  };
  // Color edits change which near-white edge pixels are counted as foreground.
  // Reject only gross pose/scale changes here; fine registration remains a human check.
  const minimumOverlap = strict ? 0.72 : 0.68;
  const maximumShift = strict ? 0.06 : 0.075;
  const areaTolerance = strict ? [0.75, 1.3] : [0.7, 1.35];
  return { ...result, ok: result.intersectionOverUnion >= minimumOverlap && result.maxBoundsShift <= maximumShift && result.areaRatio >= areaTolerance[0] && result.areaRatio <= areaTolerance[1] };
}

export function foregroundSilhouette(data: Uint8ClampedArray, width: number, height: number) {
  const background = new Uint8Array(width * height);
  const queue = new Int32Array(width * height);
  let head = 0, tail = 0;
  const isBackground = (index: number) => {
    const offset = index * 4;
    const r = data[offset], g = data[offset + 1], b = data[offset + 2], a = data[offset + 3];
    return a < 20 || (r > 238 && g > 238 && b > 238 && Math.max(r, g, b) - Math.min(r, g, b) < 16);
  };
  const add = (index: number) => {
    if (background[index] || !isBackground(index)) return;
    background[index] = 1; queue[tail++] = index;
  };
  for (let x = 0; x < width; x++) { add(x); add((height - 1) * width + x); }
  for (let y = 0; y < height; y++) { add(y * width); add(y * width + width - 1); }
  while (head < tail) {
    const index = queue[head++], x = index % width, y = Math.floor(index / width);
    if (x > 0) add(index - 1); if (x + 1 < width) add(index + 1);
    if (y > 0) add(index - width); if (y + 1 < height) add(index + width);
  }
  const silhouette = new Uint8Array(width * height);
  for (let index = 0; index < silhouette.length; index++) silhouette[index] = background[index] ? 0 : 1;
  return silhouette;
}
