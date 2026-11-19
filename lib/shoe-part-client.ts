import type { PartCandidate } from './shoe-part-model';
export class ShoePartClient {
  private worker: Worker;
  private id = 0;
  private pending = new Map<
    number,
    { resolve: (x: any) => void; reject: (e: Error) => void }
  >();
  constructor(private notice: (s: string) => void) {
    this.worker = new Worker('/vendor/shoe-parts.worker.js?build=V4.147', {
      type: 'module',
      name: 'shoe-part-segmentation',
    });
    this.worker.onmessage = ({ data }) => {
      const p = this.pending.get(data.id);
      if (!p) return;
      if (data.progress) {
        this.notice(data.progress);
        return;
      }
      this.pending.delete(data.id);
      data.error ? p.reject(Error(data.error)) : p.resolve(data.result);
    };
    this.worker.onerror = (event) => {
      console.error('Part worker initialization:', event.message);
      this.close(
        '本机分区模型未能运行，原有选择仍保留；原因：' +
          (event.message || '模型初始化失败'),
      );
    };
  }
  request<T>(action: string, payload: object = {}): Promise<T> {
    return new Promise((resolve, reject) => {
      const id = ++this.id;
      this.pending.set(id, { resolve, reject });
      this.worker.postMessage({ id, action, ...payload });
    });
  }
  init(file: File) {
    return this.request<{ width: number; height: number }>('init', { file });
  }
  automatic() {
    return this.request<PartCandidate[]>('automatic');
  }
  automaticDetails() {
    return this.request<PartCandidate[]>('automatic-details');
  }
  predict(
    points: { x: number; y: number; add: boolean }[],
    box?: { x0: number; y0: number; x1: number; y1: number },
  ) {
    return this.request<PartCandidate[]>('predict', { points, box });
  }
  close(message = '已取消分区，原有选择仍保留') {
    this.worker.terminate();
    for (const p of this.pending.values()) p.reject(Error(message));
    this.pending.clear();
  }
}
