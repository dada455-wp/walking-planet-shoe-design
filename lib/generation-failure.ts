export type GenerationFailureKind = 'service_busy' | 'upstream' | 'task_review' | 'connection' | 'quality' | 'configuration' | 'unknown';

// Shared by browser direct requests and the site's forwarding route.
export function isTransientRelayFailure(status: number, code?: string) {
  if (status === 477 || code === 'image_task_failed_or_requires_review') return false;
  return status === 408 || status === 425 || status === 429 || status >= 500 ||
    (status === 404 && code === 'upstream_error');
}

export class RelayGenerationError extends Error {
  retryable: boolean;
  elapsedMs: number;
  constructor(message: string, retryable = false, elapsedMs = 0) {
    super(message);
    this.retryable = retryable;
    this.elapsedMs = elapsedMs;
  }
}

export function classifyGenerationFailure(message: string): GenerationFailureKind {
  if (/HTTP\s*477|image_task_failed_or_requires_review/i.test(message)) return 'task_review';
  if (/upstream_error/i.test(message)) return 'upstream';
  if (/HTTP\s*(?:408|425|429|5\d\d)|限流|拥堵|繁忙|overload|rate.?limit|没有返回图片|服务状态/i.test(message)) return 'service_busy';
  if (/直连|跨域|网络|连接|fetch|Failed to fetch|NetworkError|断网/i.test(message)) return 'connection';
  if (/拒收|鞋型|摆位|轮廓|网布|飞织|构图区域|强调色|俯视.*原图|质量|生图机会/i.test(message)) return 'quality';
  if (/密钥|API.?key|中转站未配置|请先打开网站顶部|配置/i.test(message)) return 'configuration';
  return 'unknown';
}

export const failureKindLabel: Record<GenerationFailureKind, string> = {
  service_busy: '图片服务拥堵／限流',
  upstream: '上游图片服务出错',
  task_review: '上游任务失败或需要审核',
  connection: '浏览器网络／直连失败',
  quality: '成图已返回，但质量检查退回',
  configuration: '图片服务配置问题',
  unknown: '图片生成未完成',
};

export function generationFailureGuidance(message: string) {
  const kind = classifyGenerationFailure(message);
  if (kind === 'task_review') return '上游未说明是任务故障还是审核，系统已停止自动重试。请让图片服务商按下方 request id 核查；恢复后可重试本稿。';
  if (kind === 'upstream') return '图片服务未能完成生成。可稍后重试一张；若仍失败，请让图片服务商按下方 request id 核查模型通道。';
  return '';
}

export function imagePlaceholder(status?: string, paused = false) {
  if (status === 'error') return { busy: false, text: '本次生成失败 · 设计方案已保留 · 可单独重试' };
  if (status === 'generating') return { busy: true, text: 'GPT 创作中 · 每 15 秒更新进度' };
  if (paused) return { busy: false, text: '已暂停 · 等待继续' };
  if (status === 'waiting') return { busy: false, text: '等待进入生成队列' };
  return { busy: false, text: '尚未生成图片' };
}
