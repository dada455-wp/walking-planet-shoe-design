'use client';
import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';

/** Deliberately uses only synthetic input, no stored shoe photos or automatic retries. */
export function RelayDiagnostics({ baseUrl, apiKey, model }: { baseUrl: string; apiKey: string; model: string }) {
  const running = useRef(false);
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState<string[]>([]);
  async function run() {
    if (running.current) return;
    const base = baseUrl.trim().replace(/\/+$/, '');
    if (!base || !apiKey.trim()) { setResults(['请先填写中转地址和密钥。']); return; }
    const endpoint = /\/images\/edits$/i.test(base) ? base : /\/v1$/i.test(base) ? `${base}/images/edits` : `${base}/v1/images/edits`;
    running.current = true; setBusy(true); setResults([]);
    const add = (value: string) => setResults(previous => [...previous, value]);
    try {
      const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 512;
      const ctx = canvas.getContext('2d'); if (!ctx) throw new Error('canvas');
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 512, 512);
      ctx.fillStyle = '#3078cc'; ctx.fillRect(128, 128, 256, 256);
      const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(value => value ? resolve(value) : reject(new Error('encode')), 'image/png'));
      for (const count of [1, 3]) {
        add(`${count} 张输入：测试中，请等待（最多 4 分钟）…`);
        const started = performance.now();
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 240_000);
        try {
          const body = new FormData();
          body.set('model', model.trim() || 'gpt-image-2');
          body.set('prompt', 'Change the blue square in the first image to green. Keep the white background. Return one image. Additional images, if present, are identical references.');
          body.set('quality', 'medium'); body.set('size', '1536x1024'); body.set('output_format', 'png');
          for (let i = 0; i < count; i++) body.append('image[]', blob, `test-${i + 1}.png`);
          const response = await fetch(endpoint, { method: 'POST', headers: { Authorization: `Bearer ${apiKey.trim()}` }, body, signal: controller.signal });
          const data = await response.json().catch(() => null) as { data?: Array<{ b64_json?: string; url?: string }>; error?: { code?: string; request_id?: string }; request_id?: string } | null;
          const seconds = Math.round((performance.now() - started) / 1000);
          const safe = (value: unknown) => typeof value === 'string' && /^[\w.-]{1,100}$/.test(value) ? value : '未提供';
          const imageReturned = Boolean(data?.data?.[0]?.b64_json || data?.data?.[0]?.url);
          add(`${count} 张输入：HTTP ${response.status}；${seconds} 秒；${response.ok && imageReturned ? '返回图片成功' : `未返回图片；错误代码 ${safe(data?.error?.code)}；请求编号 ${safe(data?.request_id || data?.error?.request_id)}`}`);
        } catch {
          add(`${count} 张输入：${Math.round((performance.now() - started) / 1000)} 秒后请求未完成（网络、浏览器跨域限制或超时），不能据此认定生图服务故障。`);
        } finally { clearTimeout(timer); }
      }
    } catch { add('无法创建测试图片，请检查浏览器图片支持。'); }
    finally { running.current = false; setBusy(false); }
  }
  return <div style={{ border: '1px solid #ddd', borderRadius: 8, padding: 12 }}>
    <p>对照检测使用简单色块图，依次发送单图和三图请求，共两次生图调用，可能计费。不会使用原鞋照片，也不会自动重试。成功仅说明本次基础调用可用。</p>
    <Button variant="outline" disabled={busy} onClick={run}>{busy ? '正在检测中转服务…' : '检测中转服务（两次调用）'}</Button>
    <div role="status" aria-live="polite" style={{ fontSize: 12, overflowWrap: 'anywhere' }}>{results.map((line, i) => <p key={i}>{line}</p>)}</div>
  </div>;
}
