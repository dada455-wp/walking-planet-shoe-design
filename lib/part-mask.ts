/** Image-coordinate selection geometry. No material or anatomical permission is inferred. */
export type PartMask = { width: number; height: number; runs: number[] };
export function validPartMask(v: unknown): v is PartMask {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return false;
  const p = v as PartMask;
  if (
    Object.keys(p).sort().join() !== 'height,runs,width' ||
    !Number.isInteger(p.width) ||
    !Number.isInteger(p.height) ||
    p.width < 1 ||
    p.height < 1 ||
    p.width > 2048 ||
    p.height > 2048 ||
    p.width * p.height > 4200000 ||
    !Array.isArray(p.runs) ||
    !p.runs.length ||
    p.runs.length > 160000
  )
    return false;
  let sum = 0;
  for (let i = 0; i < p.runs.length; i++) {
    const n = p.runs[i];
    if (!Number.isInteger(n) || n < 0 || (i > 0 && n === 0)) return false;
    sum += n;
    if (sum > p.width * p.height) return false;
  }
  return sum === p.width * p.height;
}
export function encodePartMask(
  data: ArrayLike<number>,
  width: number,
  height: number,
): PartMask {
  if (data.length !== width * height) throw Error('选区像素尺寸不一致');
  const runs: number[] = [];
  let value = 0,
    n = 0;
  for (let i = 0; i < data.length; i++) {
    const next = data[i] ? 1 : 0;
    if (next === value) n++;
    else {
      runs.push(n);
      n = 1;
      value = next;
    }
  }
  runs.push(n);
  return { width, height, runs };
}
export function decodePartMask(mask: PartMask): Uint8Array {
  const a = new Uint8Array(mask.width * mask.height);
  let pos = 0;
  for (let i = 0; i < mask.runs.length; i++) {
    const n = mask.runs[i];
    if (i % 2) a.fill(1, pos, pos + n);
    pos += n;
  }
  return a;
}
export function maskArea(mask: PartMask) {
  return mask.runs.reduce((n, v, i) => n + (i % 2 ? v : 0), 0);
}
export function maskAt(mask: PartMask, x: number, y: number) {
  const index =
    Math.floor(y * mask.height) * mask.width + Math.floor(x * mask.width);
  if (x < 0 || y < 0 || x >= 1 || y >= 1) return false;
  let sum = 0;
  for (let i = 0; i < mask.runs.length; i++) {
    sum += mask.runs[i];
    if (index < sum) return !!(i % 2);
  }
  return false;
}
export function maskBounds(mask: PartMask) {
  const a = decodePartMask(mask);
  let x0 = mask.width,
    y0 = mask.height,
    x1 = 0,
    y1 = 0;
  for (let i = 0; i < a.length; i++)
    if (a[i]) {
      const x = i % mask.width,
        y = Math.floor(i / mask.width);
      x0 = Math.min(x0, x);
      y0 = Math.min(y0, y);
      x1 = Math.max(x1, x + 1);
      y1 = Math.max(y1, y + 1);
    }
  return {
    x: x0 / mask.width,
    y: y0 / mask.height,
    width: Math.max(0, x1 - x0) / mask.width,
    height: Math.max(0, y1 - y0) / mask.height,
  };
}
export function combinePartMasks(
  masks: PartMask[],
  mode: 'add' | 'subtract' | 'intersect' = 'add',
): PartMask {
  if (!masks.length) throw Error('缺少选区');
  const first = masks[0],
    data = decodePartMask(first);
  for (const m of masks.slice(1)) {
    if (m.width !== first.width || m.height !== first.height)
      throw Error('选区不属于同一照片尺寸');
    const b = decodePartMask(m);
    for (let i = 0; i < data.length; i++)
      data[i] =
        mode === 'add'
          ? data[i] || b[i]
            ? 1
            : 0
          : mode === 'intersect'
            ? data[i] && b[i]
              ? 1
              : 0
            : data[i] && !b[i]
              ? 1
              : 0;
  }
  return encodePartMask(data, first.width, first.height);
}
export function polygonPartMask(
  points: readonly { x: number; y: number }[],
  width: number,
  height: number,
): PartMask {
  const a = new Uint8Array(width * height);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const px = (x + 0.5) / width,
        py = (y + 0.5) / height;
      let inside = false;
      for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
        const p = points[i],
          q = points[j];
        if (
          p.y > py !== q.y > py &&
          px < ((q.x - p.x) * (py - p.y)) / (q.y - p.y) + p.x
        )
          inside = !inside;
      }
      if (inside) a[y * width + x] = 1;
    }
  return encodePartMask(a, width, height);
}
export function paintPartMask(
  mask: PartMask,
  points: readonly { x: number; y: number }[],
  radius: number,
  add: boolean,
) {
  const a = decodePartMask(mask),
    r = Math.max(0.5, radius * mask.width);
  const circle = (cx: number, cy: number) => {
    for (
      let y = Math.max(0, Math.floor(cy - r));
      y < Math.min(mask.height, Math.ceil(cy + r + 1));
      y++
    )
      for (
        let x = Math.max(0, Math.floor(cx - r));
        x < Math.min(mask.width, Math.ceil(cx + r + 1));
        x++
      )
        if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r)
          a[y * mask.width + x] = add ? 1 : 0;
  };
  points.forEach((p, i) => {
    const q = points[Math.max(0, i - 1)],
      steps = Math.max(
        1,
        Math.ceil(
          Math.hypot((p.x - q.x) * mask.width, (p.y - q.y) * mask.height) /
            (r * 0.4),
        ),
      );
    for (let n = 0; n <= steps; n++)
      circle(
        (q.x + ((p.x - q.x) * n) / steps) * mask.width,
        (q.y + ((p.y - q.y) * n) / steps) * mask.height,
      );
  });
  return encodePartMask(a, mask.width, mask.height);
}
export function splitPartMask(
  mask: PartMask,
  minArea = 8,
  maxParts = 60,
): PartMask[] {
  const a = decodePartMask(mask),
    out: PartMask[] = [],
    queue = new Int32Array(a.length);
  for (let i = 0; i < a.length && out.length < maxParts; i++) {
    if (!a[i]) continue;
    let start = 0,
      end = 1;
    queue[0] = i;
    a[i] = 0;
    while (start < end) {
      const p = queue[start++],
        x = p % mask.width;
      for (const q of [
        x > 0 ? p - 1 : -1,
        x < mask.width - 1 ? p + 1 : -1,
        p - mask.width,
        p + mask.width,
      ])
        if (q >= 0 && q < a.length && a[q]) {
          a[q] = 0;
          queue[end++] = q;
        }
    }
    if (end >= minArea) {
      const b = new Uint8Array(a.length);
      for (let n = 0; n < end; n++) b[queue[n]] = 1;
      out.push(encodePartMask(b, mask.width, mask.height));
    }
  }
  return out;
}
/** Remove tiny interior model speckles without filling large structural openings. */
export function cleanPartProposal(mask: PartMask, maxHole = 20) {
  const a = decodePartMask(mask),
    seen = new Uint8Array(a.length),
    queue = new Int32Array(a.length);
  for (let i = 0; i < a.length; i++) {
    if (a[i] || seen[i]) continue;
    let start = 0,
      end = 1,
      border = false;
    queue[0] = i;
    seen[i] = 1;
    while (start < end) {
      const p = queue[start++],
        x = p % mask.width,
        y = Math.floor(p / mask.width);
      if (!x || !y || x === mask.width - 1 || y === mask.height - 1)
        border = true;
      for (const q of [
        x > 0 ? p - 1 : -1,
        x < mask.width - 1 ? p + 1 : -1,
        p - mask.width,
        p + mask.width,
      ])
        if (q >= 0 && q < a.length && !a[q] && !seen[q]) {
          seen[q] = 1;
          queue[end++] = q;
        }
    }
    if (!border && end <= maxHole)
      for (let n = 0; n < end; n++) a[queue[n]] = 1;
  }
  return encodePartMask(a, mask.width, mask.height);
}
export function partMaskIoU(a: PartMask, b: PartMask) {
  if (a.width !== b.width || a.height !== b.height) return 0;
  let i = 0,
    j = 0,
    ra = a.runs[0],
    rb = b.runs[0],
    inter = 0,
    union = 0;
  while (i < a.runs.length && j < b.runs.length) {
    const n = Math.min(ra, rb);
    if (i % 2 && j % 2) inter += n;
    if (i % 2 || j % 2) union += n;
    ra -= n;
    rb -= n;
    if (!ra) ra = a.runs[++i];
    if (!rb) rb = b.runs[++j];
  }
  return union ? inter / union : 0;
}
/** Reject a whole-shoe prediction for a local box. Never turn the rectangle itself into a part. */
export function constrainPartProposalToBox(
  mask: PartMask,
  box: { x0: number; y0: number; x1: number; y1: number },
) {
  const a = decodePartMask(mask),
    originalArea = maskArea(mask);
  let kept = 0;
  for (let i = 0; i < a.length; i++)
    if (a[i]) {
      const x = ((i % mask.width) + 0.5) / mask.width,
        y = (Math.floor(i / mask.width) + 0.5) / mask.height;
      if (x < box.x0 || x > box.x1 || y < box.y0 || y > box.y1) a[i] = 0;
      else kept++;
    }
  return kept >= 8 && kept / originalArea >= 0.8
    ? encodePartMask(a, mask.width, mask.height)
    : undefined;
}
