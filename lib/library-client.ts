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

export async function analyzeLibraryPhotos(entryId: string, onProgress: (message: string) => void) {
  let relay: { baseUrl?: string; apiKey?: string; analysisModel?: string } = {};
  try { relay = JSON.parse(localStorage.getItem('soleform-relay') || '{}'); } catch { /* server config remains usable */ }
  const abort = new AbortController(), timeout = setTimeout(() => abort.abort(), 180_000);
  try {
    const response = await fetch('/api/library/analyze', { method: 'POST', headers: { 'content-type': 'application/json' }, signal: abort.signal,
      body: JSON.stringify({ entryId, relayBaseUrl: relay.baseUrl, relayApiKey: relay.apiKey, analysisModel: relay.analysisModel }) });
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
