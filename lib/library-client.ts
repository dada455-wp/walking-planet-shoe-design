'use client';

export async function readJsonResponse<T>(response: Response): Promise<T> {
  const raw = await response.text();
  let data;
  try { data = JSON.parse(raw); } catch { throw new Error(`网站返回不完整内容（HTTP ${response.status}），请稍后重试。`); }
  if (!response.ok) throw new Error(data.error || `请求失败（HTTP ${response.status}）`);
  return data;
}

// Bound memory before ten images are converted to base64 in a Worker.
export async function prepareLibraryPhoto(file: File): Promise<File> {
  if (file.size > 10 * 1024 * 1024) throw new Error('单张照片不能超过 10MB。');
  const bitmap = await createImageBitmap(file).catch(() => { throw new Error('照片无法读取，请使用 JPG、PNG 或 WebP 图片。'); });
  try {
    const scale = Math.min(1, 1536 / Math.max(bitmap.width, bitmap.height));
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

async function photoSignals(keys: string[]) {
  const buckets = new Map<string, number>();
  let pixels = 0, brightnessSum = 0, saturationSum = 0, brightnessSquared = 0;
  for (const key of keys.slice(0, 5)) {
    const response = await fetch(`/api/library/assets?key=${encodeURIComponent(key)}`, { cache: 'no-store' });
    if (!response.ok) continue;
    const bitmap = await createImageBitmap(await response.blob()).catch(() => undefined);
    if (!bitmap) continue;
    try {
      const canvas = document.createElement('canvas'); canvas.width = 72; canvas.height = 72;
      const ctx = canvas.getContext('2d', { willReadFrequently: true }); if (!ctx) continue;
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 72, 72); ctx.drawImage(bitmap, 0, 0, 72, 72);
      const data = ctx.getImageData(0, 0, 72, 72).data;
      for (let i = 0; i < data.length; i += 16) {
        const r = data[i], g = data[i + 1], b = data[i + 2], max = Math.max(r, g, b), min = Math.min(r, g, b);
        if (data[i + 3] < 128 || (r > 242 && g > 242 && b > 242)) continue;
        const qr = Math.min(255, Math.round(r / 32) * 32), qg = Math.min(255, Math.round(g / 32) * 32), qb = Math.min(255, Math.round(b / 32) * 32);
        const hex = `#${[qr, qg, qb].map(value => value.toString(16).padStart(2, '0')).join('')}`.toUpperCase();
        buckets.set(hex, (buckets.get(hex) || 0) + 1); pixels++;
        const light = (r + g + b) / 765; brightnessSum += light; brightnessSquared += light * light;
        saturationSum += max ? (max - min) / max : 0;
      }
    } finally { bitmap.close(); }
  }
  if (!pixels) return { colors: [{ hex: '#808080', percent: 100 }], brightness: .5, saturation: 0, contrast: 0 };
  const top = [...buckets].sort((a, b) => b[1] - a[1]).slice(0, 6);
  const topTotal = top.reduce((sum, item) => sum + item[1], 0);
  const colors = top.map(([hex, count]) => ({ hex, percent: Math.round(count / topTotal * 100) }));
  colors[0].percent += 100 - colors.reduce((sum, color) => sum + color.percent, 0);
  const brightness = brightnessSum / pixels;
  return { colors, brightness, saturation: saturationSum / pixels, contrast: Math.min(1, Math.sqrt(Math.max(0, brightnessSquared / pixels - brightness * brightness)) * 3) };
}

export async function analyzeLibraryPhotos(entryId: string, onProgress: (message: string) => void) {
  onProgress('正在由项目读取设计库照片并提取颜色结构…');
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
