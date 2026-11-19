'use client';

import type { PhotoColorSignal, PhotoGroupSignal, PhotoRegionSignal, PhotoViewSignal, ShoeRegionId } from './design-dna';

export async function readJsonResponse<T>(response: Response): Promise<T> {
  const raw = await response.text();
  let data;
  try { data = JSON.parse(raw); } catch { throw new Error(`网站返回不完整内容（HTTP ${response.status}），请稍后重试。`); }
  if (!response.ok) throw new Error(data.error || `请求失败（HTTP ${response.status}）`);
  return data;
}

// Bound memory before ten images are converted to base64 in a Worker.
export async function prepareLibraryPhoto(file: File): Promise<File> {
  if (file.size > 30 * 1024 * 1024) throw new Error('单张照片不能超过 30MB。');
  const bitmap = await createImageBitmap(file).catch(() => { throw new Error('照片无法读取，请使用 JPG、PNG 或 WebP 图片。'); });
  try {
    // Reference boards are often very tall sheets containing before/after,
    // lateral, medial, top and heel views. Scaling by the longest edge made a
    // 3296×15000 board only 337 px wide and destroyed every shoe view. Keep a
    // useful working width and only cap truly extreme heights.
    const scale = Math.min(1, 1536 / bitmap.width, 12000 / bitmap.height);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale)); canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('浏览器无法处理照片。');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => b ? resolve(b) : reject(new Error('照片压缩失败。')), 'image/jpeg', 0.86));
    return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' });
  } finally { bitmap.close(); }
}

export async function uploadLibraryPhotos(mode: string, name: string, note: string, originals: File[], designs: File[]) {
  const form = new FormData();
  form.append('mode', mode); form.append('name', name); form.append('note', note);
  // Sequential processing avoids decoding ten large photographs at once.
  for (const file of originals.slice(0, 5)) form.append('originals', await prepareLibraryPhoto(file));
  for (const file of designs.slice(0, 5)) form.append('designs', await prepareLibraryPhoto(file));
  return readJsonResponse<{ entryId: string }>(await fetch('/api/library/intakes', { method: 'POST', body: form }));
}

type PixelStats = { colors: Map<string, number>; count: number; light: number; light2: number; saturation: number; edges: number; soft: number; speckles: number; horizontalDiff: number; verticalDiff: number; horizontalPairs: number; verticalPairs: number };
const regionIds: ShoeRegionId[] = ['toe', 'forefoot', 'midfoot', 'quarter', 'heel', 'sidewall', 'sole'];
const stats = (): PixelStats => ({ colors: new Map(), count: 0, light: 0, light2: 0, saturation: 0, edges: 0, soft: 0, speckles: 0, horizontalDiff: 0, verticalDiff: 0, horizontalPairs: 0, verticalPairs: 0 });
const bounded = (value: number) => Math.max(0, Math.min(1, value));
const rounded = (value: number) => Math.round(bounded(value) * 1000) / 1000;
const quantizedHex = (r: number, g: number, b: number) => {
  // Preserve chromatic accents more precisely than neutral body/background
  // tones. A single 32-level grid used to merge small teal, orange and violet
  // accents into the dominant grey/brown bins of a shoe photograph.
  const step = Math.max(r, g, b) - Math.min(r, g, b) >= 34 ? 16 : 24;
  return `#${[r, g, b].map(value => Math.min(255, Math.round(value / step) * step).toString(16).padStart(2, '0')).join('')}`.toUpperCase();
};
function colorChroma(hex: string) {
  const channels = [1, 3, 5].map(index => Number.parseInt(hex.slice(index, index + 2), 16));
  return Math.max(...channels) - Math.min(...channels);
}
function colorsOf(value: PixelStats): PhotoColorSignal[] {
  if (!value.count) return [{ hex: '#808080', percent: 100 }];
  const ranked = [...value.colors].sort((a, b) => b[1] - a[1]);
  const dominant = ranked.slice(0, 4);
  // Keep small but deliberate accent colors. These colors often carry the
  // actual palette relationship even when white leather, black mesh and
  // photographic shadows occupy most pixels.
  const accents = ranked.filter(([hex, count]) => colorChroma(hex) >= 42 && count / value.count >= .0025).slice(0, 4);
  const top = [...dominant, ...accents.filter(([hex]) => !dominant.some(([existing]) => existing === hex))].slice(0, 8);
  const total = top.reduce((sum, item) => sum + item[1], 0);
  const colors = top.map(([hex, count]) => ({ hex, percent: Math.round(count / total * 100) }));
  colors[0].percent += 100 - colors.reduce((sum, color) => sum + color.percent, 0);
  return colors;
}
function signalOf(value: PixelStats) {
  const brightness = value.count ? value.light / value.count : .5;
  const contrast = value.count ? bounded(Math.sqrt(Math.max(0, value.light2 / value.count - brightness * brightness)) * 3) : 0;
  const hardMask = value.count ? value.edges / value.count : 0, soft = value.count ? value.soft / value.count : 0;
  const horizontal = value.horizontalPairs ? value.horizontalDiff / value.horizontalPairs : 0, vertical = value.verticalPairs ? value.verticalDiff / value.verticalPairs : 0;
  const direction: PhotoRegionSignal['technique']['direction'] = horizontal > vertical * 1.35 ? 'horizontal' : vertical > horizontal * 1.35 ? 'vertical' : 'mixed';
  const paletteDiversity = Math.min(1, value.colors.size / 12);
  return {
    colors: colorsOf(value), brightness, saturation: value.count ? value.saturation / value.count : 0, contrast, edgeDensity: hardMask,
    technique: {
      gradient: rounded(soft * (1 - Math.min(1, hardMask * 2.5)) * 3.2),
      hardMask: rounded(hardMask * 3.5),
      distress: rounded((value.count ? value.speckles / value.count : 0) * 2.2 + contrast * .25 + paletteDiversity * .15),
      speckle: rounded((value.count ? value.speckles / value.count : 0) * 3),
      brush: rounded(Math.abs(horizontal - vertical) * 5 + soft * .7),
      direction,
    },
  };
}
function addPixel(value: PixelStats, hex: string, light: number, saturation: number, horizontalDiff?: number, verticalDiff?: number) {
  const differences = [horizontalDiff, verticalDiff].filter((item): item is number => item !== undefined), strongest = Math.max(0, ...differences);
  value.colors.set(hex, (value.colors.get(hex) || 0) + 1); value.count += 1; value.light += light; value.light2 += light * light; value.saturation += saturation;
  if (strongest > .28) value.edges += 1;
  else if (strongest > .025) value.soft += 1;
  if (horizontalDiff !== undefined) { value.horizontalDiff += horizontalDiff; value.horizontalPairs += 1; }
  if (verticalDiff !== undefined) { value.verticalDiff += verticalDiff; value.verticalPairs += 1; }
  if ((horizontalDiff || 0) > .12 && (verticalDiff || 0) > .12) value.speckles += 1;
}

type StructurePhoto = Blob | { viewId: string; file: Blob };
// Target-shoe structure needs enough vertical detail to separate a thick,
// non-ground-contact foam wall from the outsole and the upper above it.
const ANALYSIS_WIDTH = 448;
const ANALYSIS_HEIGHT = 336;
type AnalysisFrame = { x: number; y: number; width: number; height: number; id: string };
function photoInput(value: StructurePhoto, index: number) {
  return value instanceof Blob ? { viewId: `photo_${index + 1}`, file: value } : value;
}

async function analysisFrames(bitmap: ImageBitmap, viewId: string): Promise<AnalysisFrame[]> {
  const full = [{ x: 0, y: 0, width: bitmap.width, height: bitmap.height, id: viewId }];
  // Uploaded target views have known identities and must remain one frame.
  if (!viewId.startsWith('photo_') || bitmap.height / bitmap.width < 1.8) return full;
  const scanWidth = 256;
  const scanHeight = Math.max(1, Math.round(bitmap.height / bitmap.width * scanWidth));
  const canvas = document.createElement('canvas'); canvas.width = scanWidth; canvas.height = scanHeight;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return full;
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, scanWidth, scanHeight);
  ctx.drawImage(bitmap, 0, 0, scanWidth, scanHeight);
  const data = ctx.getImageData(0, 0, scanWidth, scanHeight).data;
  const activeRows: boolean[] = [];
  for (let y = 0; y < scanHeight; y++) {
    let ink = 0;
    for (let x = 0; x < scanWidth; x += 2) {
      const index = (y * scanWidth + x) * 4;
      const darkest = Math.min(data[index], data[index + 1], data[index + 2]);
      if (darkest < 238) ink += 1;
    }
    activeRows[y] = ink >= 3;
  }
  const bands: Array<{ start: number; end: number }> = [];
  let start = -1;
  for (let y = 0; y <= scanHeight; y++) {
    if (activeRows[y]) { if (start < 0) start = y; continue; }
    if (start >= 0) { bands.push({ start, end: y - 1 }); start = -1; }
  }
  // Text labels and a shoe directly below belong to the same panel. Merge
  // short white gaps, then reject tiny watermark/text-only fragments.
  const merged: Array<{ start: number; end: number }> = [];
  const mergeGap = Math.max(10, Math.round(scanWidth * .1));
  for (const band of bands) {
    const previous = merged[merged.length - 1];
    if (previous && band.start - previous.end <= mergeGap) previous.end = band.end;
    else merged.push({ ...band });
  }
  const usable = merged.filter(band => band.end - band.start >= scanWidth * .22);
  if (usable.length < 2) return full;
  const scaleY = bitmap.height / scanHeight;
  const padding = Math.round(scanWidth * .035);
  return usable.slice(0, 16).map((band, index) => ({
    x: 0,
    y: Math.max(0, Math.floor((band.start - padding) * scaleY)),
    width: bitmap.width,
    height: Math.min(bitmap.height, Math.ceil((band.end - band.start + 1 + padding * 2) * scaleY)),
    id: `${viewId}_panel_${index + 1}`,
  })).map(frame => ({ ...frame, height: Math.min(frame.height, bitmap.height - frame.y) }));
}

export async function extractPhotoStructure(inputs: StructurePhoto[]): Promise<PhotoGroupSignal> {
  const overall = stats();
  const aggregateRegions = new Map(regionIds.map(id => [id, stats()]));
  const viewSignals: PhotoViewSignal[] = [];
  let sourceImageCount = 0;
  for (const [photoIndex, input] of inputs.slice(0, 5).entries()) {
    const { viewId, file } = photoInput(input, photoIndex);
    const blob = file;
    const bitmap = await createImageBitmap(blob).catch(() => undefined);
    if (!bitmap) continue;
    try {
      sourceImageCount += 1;
      const frames = await analysisFrames(bitmap, viewId);
      for (const frame of frames) {
      const width = ANALYSIS_WIDTH, height = ANALYSIS_HEIGHT, canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
      const ctx = canvas.getContext('2d', { willReadFrequently: true }); if (!ctx) continue;
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, width, height);
      // Preserve each panel's proportions. White padding is preferable to the
      // old horizontal/vertical stretch because region and color ratios remain
      // comparable across lateral, top and heel views.
      const fit = Math.min(width / frame.width, height / frame.height);
      const drawWidth = frame.width * fit, drawHeight = frame.height * fit;
      ctx.drawImage(bitmap, frame.x, frame.y, frame.width, frame.height, (width - drawWidth) / 2, (height - drawHeight) / 2, drawWidth, drawHeight);
      const data = ctx.getImageData(0, 0, width, height).data;
      const structure = stats(), regions = new Map(regionIds.map(id => [id, stats()]));
      let upperPixels = 0;
      let minX = width, maxX = -1, minY = height, maxY = -1;
      const visible = (index: number) => data[index + 3] >= 128 && !(data[index] > 242 && data[index + 1] > 242 && data[index + 2] > 242);
      for (let index = 0; index < data.length; index += 8) {
        if (!visible(index)) continue;
        const pixel = index / 4, x = pixel % width, y = Math.floor(pixel / width);
        minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y);
      }
      if (maxX <= minX || maxY <= minY) continue;
      const boxWidth = maxX - minX + 1, boxHeight = maxY - minY + 1;
      const aspectRatio = boxHeight / boxWidth;
      let leftMin = height, leftMax = -1, rightMin = height, rightMax = -1;
      for (let index = 0; index < data.length; index += 8) {
        if (!visible(index)) continue;
        const pixel = index / 4, x = pixel % width, y = Math.floor(pixel / width), u = (x - minX) / Math.max(1, boxWidth - 1);
        if (u < .22) { leftMin = Math.min(leftMin, y); leftMax = Math.max(leftMax, y); }
        if (u > .78) { rightMin = Math.min(rightMin, y); rightMax = Math.max(rightMax, y); }
      }
      const leftSpan = leftMax >= leftMin ? leftMax - leftMin : boxHeight, rightSpan = rightMax >= rightMin ? rightMax - rightMin : boxHeight;
      const toeAtLeft = leftSpan <= rightSpan;
      for (let index = 0; index < data.length; index += 8) {
        if (!visible(index)) continue;
        const r = data[index], g = data[index + 1], b = data[index + 2], max = Math.max(r, g, b), min = Math.min(r, g, b);
        const pixel = index / 4, x = pixel % width, y = Math.floor(pixel / width);
        const u = (x - minX) / Math.max(1, boxWidth - 1), longitudinal = toeAtLeft ? u : 1 - u, vertical = (y - minY) / Math.max(1, boxHeight - 1);
        // Keep the non-ground-contact midsole wall separate from the bottom
        // outsole. They have opposite production permissions.
        const region: ShoeRegionId = vertical > .88 ? 'sole' : vertical > .68 ? 'sidewall' : longitudinal < .2 ? 'toe' : longitudinal < .4 ? 'forefoot' : longitudinal < .65 ? 'midfoot' : longitudinal < .82 ? 'quarter' : 'heel';
        const light = (r + g + b) / 765, saturation = max ? (max - min) / max : 0, hex = quantizedHex(r, g, b);
        const leftIndex = index - 8;
        const left = leftIndex >= 0 && Math.floor(leftIndex / 4 / width) === y && visible(leftIndex) ? (Math.abs(r - data[leftIndex]) + Math.abs(g - data[leftIndex + 1]) + Math.abs(b - data[leftIndex + 2])) / 765 : undefined;
        const aboveIndex = index - width * 8;
        const above = aboveIndex >= 0 && visible(aboveIndex) ? (Math.abs(r - data[aboveIndex]) + Math.abs(g - data[aboveIndex + 1]) + Math.abs(b - data[aboveIndex + 2])) / 765 : undefined;
        addPixel(overall, hex, light, saturation, left, above);
        addPixel(structure, hex, light, saturation, left, above); addPixel(regions.get(region)!, hex, light, saturation, left, above); addPixel(aggregateRegions.get(region)!, hex, light, saturation, left, above);
        if (vertical < .35) upperPixels += 1;
      }
      const structureBase = signalOf(structure);
      const candidate = aspectRatio > .62 && upperPixels / Math.max(1, structure.count) > .18 ? 'high_top' : structureBase.edgeDensity > .24 ? 'technical_layered' : aspectRatio < .4 ? 'low_profile' : 'balanced';
      const regionSignals: PhotoRegionSignal[] = regionIds.map(region => ({ region, ...signalOf(regions.get(region)!), coverage: structure.count ? regions.get(region)!.count / structure.count * 100 : 0 }));
      viewSignals.push({ viewId: frame.id, colors: structureBase.colors, brightness: structureBase.brightness, saturation: structureBase.saturation, contrast: structureBase.contrast, regions: regionSignals, silhouette: { aspectRatio, upperCoverage: upperPixels / Math.max(1, structure.count), edgeDensity: structureBase.edgeDensity, candidate } });
      }
    } finally { bitmap.close(); }
  }
  const base = signalOf(overall);
  const primary = viewSignals.find(view => view.viewId === 'left_outer') || viewSignals[0];
  const aggregated = regionIds.map(region => ({ region, ...signalOf(aggregateRegions.get(region)!), coverage: overall.count ? aggregateRegions.get(region)!.count / overall.count * 100 : 0 }));
  const genericLibrarySheet = viewSignals.some(view => view.viewId.startsWith('photo_'));
  return { colors: base.colors, brightness: base.brightness, saturation: base.saturation, contrast: base.contrast, regions: genericLibrarySheet ? aggregated : primary?.regions || [], silhouette: primary?.silhouette, analysisResolution: { width: ANALYSIS_WIDTH, height: ANALYSIS_HEIGHT }, views: viewSignals, sourceImageCount };
}

async function photoSignals(keys: string[]) {
  const blobs: Blob[] = [];
  for (const key of keys.slice(0, 5)) {
    const response = await fetch(`/api/library/assets?key=${encodeURIComponent(key)}`, { cache: 'no-store' });
    if (response.ok) blobs.push(await response.blob());
  }
  return extractPhotoStructure(blobs);
}

export async function analyzeTargetShoeStructure(photos: Array<{ viewId: string; file: File }>) { return extractPhotoStructure(photos); }

export async function analyzeLibraryPhotos(entryId: string, onProgress: (message: string) => void) {
  onProgress('正在读取照片并提炼渐变、做旧、喷点、笔触、遮罩与部位结构…');
  const library = await readJsonResponse<{ entries: Array<{ id: string; analysis?: { originalKeys: string[]; designKeys: string[] } }> }>(await fetch('/api/library', { cache: 'no-store' }));
  const entry = library.entries.find(item => item.id === entryId);
  if (!entry?.analysis?.designKeys.length) throw new Error('设计库没有找到这组参考照片。');
  const signals = { design: await photoSignals(entry.analysis.designKeys), ...(entry.analysis.originalKeys.length ? { original: await photoSignals(entry.analysis.originalKeys) } : {}) };
  const abort = new AbortController(), timeout = setTimeout(() => abort.abort(), 180_000);
  try {
    const response = await fetch('/api/library/analyze', { method: 'POST', headers: { 'content-type': 'application/json' }, signal: abort.signal,
      body: JSON.stringify({ entryId, photoSignals: signals }) });
    if (!response.ok || !response.headers.get('content-type')?.includes('application/x-ndjson')) {
      const result = await readJsonResponse<{ ok?: boolean; alreadyCompleted?: boolean }>(response);
      if (!result.ok || !result.alreadyCompleted) throw new Error('未收到已完成的解构结果，照片已保留，请查看设计库后重试。');
      onProgress('这组照片已完成解构，可在设计库查看 DNA。');
      return;
    }
    const reader = response.body?.getReader();
    if (!reader) throw new Error('解构连接未建立，照片已保存，请重试解构。');
    const decoder = new TextDecoder();
    let pending = '', completed = false;
    try {
      while (true) {
        const { value, done } = await reader.read();
        pending += decoder.decode(value, { stream: !done });
        const lines = pending.split('\n'); pending = lines.pop() || '';
        if (done && pending.trim()) { lines.push(pending); pending = ''; }
        for (const line of lines.filter((x) => x.trim())) {
          const event = JSON.parse(line);
          if (event.error) throw new Error(event.error);
          if (event.message) onProgress(event.message);
          if (event.ok) completed = true;
        }
        if (done) break;
      }
    } finally { reader.releaseLock(); }
    if (!completed) throw new Error('解构连接中断。照片已保存，请在设计库查看结果或重试解构。');
  } catch (error) {
    if (abort.signal.aborted) throw new Error('照片解构等待超时，照片已保存，请在设计库重试。');
    throw error;
  } finally { clearTimeout(timeout); }
}
