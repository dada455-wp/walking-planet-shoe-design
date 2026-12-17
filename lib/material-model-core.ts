import { decodePartMask, validPartMask, type PartMask } from './part-mask.ts';
import { MATERIAL_MODEL_LABELS, MATERIAL_MODEL_VERSION, type MaterialModelBounds, type MaterialModelHead, type MaterialModelSample } from './material-model-types.ts';

export const MATERIAL_MODEL_MAX_POINTS = 5;
export const MATERIAL_MODEL_MAX_SOURCE_PIXELS = 33_554_432;
const SIZE = 224, PATCH = 14, HIDDEN = 384;
const MEAN = [0.485, 0.456, 0.406], STD = [0.229, 0.224, 0.225], PAD = [124, 116, 104];
export type MaterialModelView = { id: string; crop: MaterialModelBounds; resizedWidth: number; resizedHeight: number; padLeft: number; padTop: number; scaleX: number; scaleY: number };
export type MaterialModelPoint = { center: [number, number]; native: MaterialModelView; nativePatch: number; margin: number };
export function materialModelView(id: string, crop: MaterialModelBounds): MaterialModelView {
  const w = crop[2] - crop[0], h = crop[3] - crop[1], scale = Math.min(SIZE / w, SIZE / h);
  const resizedWidth = Math.max(1, Math.round(w * scale)), resizedHeight = Math.max(1, Math.round(h * scale));
  return { id, crop, resizedWidth, resizedHeight, padLeft: Math.floor((SIZE - resizedWidth) / 2), padTop: Math.floor((SIZE - resizedHeight) / 2), scaleX: resizedWidth / w, scaleY: resizedHeight / h };
}
export function materialModelContexts(width: number, height: number) {
  const w = Math.round(width * .65), h = Math.round(height * .65);
  return { whole: materialModelView('whole', [0, 0, width, height]), wide: [
    materialModelView('wide-tl', [0, 0, w, h]), materialModelView('wide-tr', [width - w, 0, width, h]),
    materialModelView('wide-bl', [0, height - h, w, height]), materialModelView('wide-br', [width - w, height - h, width, height]),
  ] };
}
export function materialModelWide(point: [number, number], contexts: ReturnType<typeof materialModelContexts>) {
  let best = contexts.whole, distance = -Infinity;
  for (const view of contexts.wide) {
    const [x0, y0, x1, y1] = view.crop;
    if (point[0] < x0 || point[0] >= x1 || point[1] < y0 || point[1] >= y1) continue;
    const d = Math.min(point[0] - x0, x1 - point[0], point[1] - y0, y1 - point[1]);
    if (d > distance) { distance = d; best = view; }
  }
  return best;
}
export function materialModelPatch(view: MaterialModelView, point: [number, number]) {
  const col = Math.max(0, Math.min(15, Math.floor(((point[0] - view.crop[0]) * view.scaleX + view.padLeft) / PATCH)));
  const row = Math.max(0, Math.min(15, Math.floor(((point[1] - view.crop[1]) * view.scaleY + view.padTop) / PATCH)));
  const bounds: MaterialModelBounds = [
    Math.max(view.crop[0], view.crop[0] + (col * PATCH - view.padLeft) / view.scaleX),
    Math.max(view.crop[1], view.crop[1] + (row * PATCH - view.padTop) / view.scaleY),
    Math.min(view.crop[2], view.crop[0] + ((col + 1) * PATCH - view.padLeft) / view.scaleX),
    Math.min(view.crop[3], view.crop[1] + ((row + 1) * PATCH - view.padTop) / view.scaleY),
  ];
  return { index: row * 16 + col, bounds };
}
export function materialModelSample(point: MaterialModelPoint, contexts: ReturnType<typeof materialModelContexts>): MaterialModelSample {
  const wide = materialModelWide(point.center, contexts);
  return { center: point.center, nativeCrop: point.native.crop, nativePatchBounds: materialModelPatch(point.native, point.center).bounds,
    wideCrop: wide.crop, widePatchBounds: materialModelPatch(wide, point.center).bounds, wholePatchBounds: materialModelPatch(contexts.whole, point.center).bounds };
}
function axis(length: number) { const positions: number[] = [], last = length - SIZE; for (let p = 0; p < last; p += 192) positions.push(p); if (positions.at(-1) !== last) positions.push(last); return positions; }

/** Sampling only: the selected mask supplies evidence locations, never a model feature or permission. */
export function selectMaterialModelPoints(mask: PartMask, width: number, height: number) {
  if (!validPartMask(mask)) throw Error('当前范围缺少有效像素，请先核对部件边界。');
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < SIZE || height < SIZE || width * height > MATERIAL_MODEL_MAX_SOURCE_PIXELS)
    return { points: [] as MaterialModelPoint[], interiorPoints: 0, reason: '原图尺寸不适合本机原生细节分析；保留当前范围，请人工核对材质。' };
  if (Math.abs(width * mask.height - height * mask.width) > width + height) throw Error('原鞋与当前范围的比例不对应。');
  const bits = decodePartMask(mask), mw = mask.width, mh = mask.height;
  const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < width && y < height && !!bits[Math.min(mh - 1, Math.floor(y / height * mh)) * mw + Math.min(mw - 1, Math.floor(x / width * mw))];
  const distance = new Uint16Array(bits.length);
  for (let y = 0; y < mh; y++) for (let x = 0; x < mw; x++) { const i = y * mw + x; distance[i] = !bits[i] ? 0 : 1 + Math.min(x ? distance[i - 1] : 0, y ? distance[i - mw] : 0); }
  for (let y = mh - 1; y >= 0; y--) for (let x = mw - 1; x >= 0; x--) { const i = y * mw + x; if (bits[i]) distance[i] = Math.min(distance[i], 1 + Math.min(x + 1 < mw ? distance[i + 1] : 0, y + 1 < mh ? distance[i + mw] : 0)); }
  const candidates: MaterialModelPoint[] = [], unique = new Set<string>();
  for (const y0 of axis(height)) for (const x0 of axis(width)) {
    const view = materialModelView(`native-${x0}-${y0}`, [x0, y0, x0 + SIZE, y0 + SIZE]);
    for (let row = 0; row < 16; row++) for (let col = 0; col < 16; col++) {
      const x = x0 + col * PATCH, y = y0 + row * PATCH, center: [number, number] = [x + 7, y + 7];
      if (!inside(...center)) continue;
      let hits = 0; for (const u of [.15, .5, .85]) for (const v of [.15, .5, .85]) hits += Number(inside(x + u * PATCH, y + v * PATCH));
      if (hits < 7 || unique.has(center.join(','))) continue;
      // Requests may use a working-resolution mask. Require every native source
      // pixel in the sampled 14x14 footprint to map inside that actual mask.
      let fullInterior = true;
      for (let py = y; py < y + PATCH && fullInterior; py++) for (let px = x; px < x + PATCH; px++) if (!inside(px + .5, py + .5)) { fullInterior = false; break; }
      if (!fullInterior) continue;
      unique.add(center.join(','));
      candidates.push({ center, native: view, nativePatch: row * 16 + col, margin: distance[Math.floor(center[1] / height * mh) * mw + Math.floor(center[0] / width * mw)] });
    }
  }
  const interiorPoints = candidates.length, points: MaterialModelPoint[] = [];
  while (candidates.length && points.length < MATERIAL_MODEL_MAX_POINTS) {
    let best = 0, bestScore = -Infinity;
    candidates.forEach((p, i) => {
      const spread = points.length ? Math.min(...points.map(q => Math.hypot((p.center[0] - q.center[0]) / width, (p.center[1] - q.center[1]) / height))) : 0;
      const score = points.length ? spread + .15 * p.margin / Math.max(mw, mh) : p.margin;
      if (score > bestScore) { best = i; bestScore = score; }
    });
    points.push(candidates.splice(best, 1)[0]);
  }
  return { points, interiorPoints, reason: points.length ? '' : '当前范围没有足够的原生片内纹理，请人工核对材质；原范围保持。' };
}

const cubic = (x: number) => { x = Math.abs(x); return x <= 1 ? (1.5 * x - 2.5) * x * x + 1 : x < 2 ? ((-.5 * x + 2.5) * x - 4) * x + 2 : 0; };
function coefficients(input: number, output: number) {
  const scale = Math.max(1, input / output);
  return Array.from({ length: output }, (_, p) => {
    const center = (p + .5) * input / output - .5, entries = new Map<number, number>(); let sum = 0;
    for (let i = Math.ceil(center - 2 * scale); i <= Math.floor(center + 2 * scale); i++) {
      const w = cubic((i - center) / scale); if (!w) continue;
      const index = Math.max(0, Math.min(input - 1, i)); entries.set(index, (entries.get(index) || 0) + w); sum += w;
    }
    return [...entries].map(([index, w]) => [index, w / sum] as const);
  });
}
/** Explicit cubic letterbox rather than browser-dependent canvas resampling. */
export function materialModelPixels(rgba: Uint8ClampedArray | Uint8Array, sourceWidth: number, sourceHeight: number, view: MaterialModelView) {
  if (rgba.length !== sourceWidth * sourceHeight * 4) throw Error('原图像素长度不匹配。');
  const [x0, y0, x1, y1] = view.crop, sw = x1 - x0, sh = y1 - y0, rw = view.resizedWidth, rh = view.resizedHeight;
  const tensor = new Float32Array(SIZE * SIZE * 3), plane = SIZE * SIZE;
  for (let c = 0; c < 3; c++) tensor.fill((PAD[c] / 255 - MEAN[c]) / STD[c], c * plane, (c + 1) * plane);
  const rgb = (x: number, y: number, c: number) => { const at = ((y0 + y) * sourceWidth + x0 + x) * 4, a = rgba[at + 3]; return Math.round((rgba[at + c] * a + 255 * (255 - a)) / 255); };
  if (sw === rw && sh === rh) {
    for (let y = 0; y < rh; y++) for (let x = 0; x < rw; x++) for (let c = 0; c < 3; c++) tensor[c * plane + (y + view.padTop) * SIZE + x + view.padLeft] = (rgb(x, y, c) / 255 - MEAN[c]) / STD[c];
    return tensor;
  }
  const xc = coefficients(sw, rw), yc = coefficients(sh, rh), horizontal = new Float32Array(rw * sh * 3);
  for (let y = 0; y < sh; y++) for (let x = 0; x < rw; x++) for (let c = 0; c < 3; c++) { let v = 0; for (const [i, w] of xc[x]) v += rgb(i, y, c) * w; horizontal[(y * rw + x) * 3 + c] = v; }
  for (let y = 0; y < rh; y++) for (let x = 0; x < rw; x++) for (let c = 0; c < 3; c++) { let v = 0; for (const [i, w] of yc[y]) v += horizontal[(i * rw + x) * 3 + c] * w; const value = Math.max(0, Math.min(255, Math.round(v))); tensor[c * plane + (y + view.padTop) * SIZE + x + view.padLeft] = (value / 255 - MEAN[c]) / STD[c]; }
  return tensor;
}
export function normalizeMaterialBlock(input: ArrayLike<number>) { const output = new Float32Array(input.length); let norm = 0; for (let i = 0; i < input.length; i++) { if (!Number.isFinite(input[i])) throw Error('材质模型返回无效特征。'); norm += input[i] ** 2; } norm = Math.sqrt(norm) || 1; for (let i = 0; i < input.length; i++) output[i] = input[i] / norm; return output; }
export function combineMaterialContext(local: ArrayLike<number>, wide: ArrayLike<number>, whole: ArrayLike<number>) { if ([local, wide, whole].some(x => x.length !== HIDDEN)) throw Error('材质特征维度不匹配。'); const out = new Float32Array(1152); [local, wide, whole].forEach((b, i) => out.set(normalizeMaterialBlock(b), i * HIDDEN)); return normalizeMaterialBlock(out); }
export function validateMaterialModelHead(value: unknown): asserts value is MaterialModelHead {
  const h = value as MaterialModelHead;
  if (!h || h.version !== MATERIAL_MODEL_VERSION || h.dim !== 1152 || JSON.stringify(h.classes) !== JSON.stringify(MATERIAL_MODEL_LABELS) || h.active?.length !== 8 || h.active.some(v => typeof v !== 'boolean') || h.weights?.length !== 9224 || h.weights.some(v => !Number.isFinite(v))) throw Error('材质草稿模型与当前输入版本不匹配。');
}
export function materialModelProbabilities(head: MaterialModelHead, x: Float32Array) { if (x.length !== head.dim) throw Error('材质输入维度不匹配。'); const p = head.classes.map((_, c) => { if (!head.active[c]) return -1e9; let v = head.weights[c * 1153 + 1152]; for (let j = 0; j < 1152; j++) v += head.weights[c * 1153 + j] * x[j]; return v; }), max = Math.max(...p), exp = p.map(v => Math.exp(v - max)), sum = exp.reduce((a, b) => a + b, 0); return exp.map(v => v / sum); }
