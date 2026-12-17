'use client';

import { useEffect, useState, type MouseEvent } from 'react';
import { Check, Copy } from 'lucide-react';

export function DesignNameCopyButton({ name }: { name: string }) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  const feedback = status === 'copied' ? '已复制' : status === 'failed' ? '复制失败' : '';

  useEffect(() => {
    if (status !== 'copied') return;
    const timeout = window.setTimeout(() => setStatus('idle'), 2000);
    return () => window.clearTimeout(timeout);
  }, [status]);

  async function copyName(event: MouseEvent<HTMLButtonElement>) {
    event.stopPropagation();
    try {
      await navigator.clipboard.writeText(name);
      setStatus('copied');
    } catch {
      setStatus('failed');
    }
  }

  return <>
    <button
      type="button"
      className="sf4-copy-design-name"
      data-status={status}
      aria-label={`复制设计名称 ${name}`}
      title={status === 'failed' ? '可直接选中名称并手动复制' : '复制设计名称'}
      onClick={copyName}
    >
      {status === 'copied' ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
      {feedback || '复制'}
    </button>
    <span className="sr-only" role="status">
      {status === 'failed' ? '复制失败，可直接选中名称并手动复制' : feedback}
    </span>
  </>;
}
