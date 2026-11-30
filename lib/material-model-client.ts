'use client';
import { materialOriginalHash, materialMaskHash } from './material-learning-store.ts';
import { validPartMask, type PartMask } from './part-mask.ts';
import { MATERIAL_MODEL_VERSION, MATERIAL_MODEL_LABELS, type MaterialModelOptions, type MaterialModelSuggestion } from './material-model-types.ts';
export { MATERIAL_MODEL_VERSION } from './material-model-types.ts';
export type { MaterialModelSuggestion, MaterialModelOptions, MaterialModelSample, MaterialModelLabel } from './material-model-types.ts';

type Pending = { sourceHash: string; maskHash: string; resolve: (value: MaterialModelSuggestion) => void; reject: (error: Error) => void; progress?: (message: string) => void; cleanup: () => void };
let worker: Worker | undefined, nextId = 0, idle: ReturnType<typeof setTimeout> | undefined;
const pending = new Map<number, Pending>();
const aborted = () => new DOMException('已停止旧范围的材质分析，原有结果保持。', 'AbortError');
function close(error: Error) { worker?.terminate(); worker = undefined; if (idle) clearTimeout(idle); for (const p of pending.values()) { p.cleanup(); p.reject(error); } pending.clear(); }
function scheduleIdle() { if (idle) clearTimeout(idle); if (!pending.size) idle = setTimeout(() => close(Error('材质模型已释放空闲内存。')), 30_000); }
function getWorker() {
  if (idle) clearTimeout(idle);
  if (worker) return worker;
  worker = new Worker('/vendor/shoe-material.worker.js?build=' + MATERIAL_MODEL_VERSION, { type: 'module', name: 'shoe-material-draft' });
  worker.onmessage = ({ data }) => {
    const p = pending.get(data.id); if (!p) return;
    if (typeof data.progress === 'string') { p.progress?.(data.progress); return; }
    pending.delete(data.id); p.cleanup(); scheduleIdle();
    if (data.error) { p.reject(data.aborted ? aborted() : Error(data.error)); return; }
    const r = data.result as MaterialModelSuggestion;
    const bounds = (v: unknown) => Array.isArray(v) && v.length === 4 && v.every(Number.isFinite) && v[0] >= 0 && v[1] >= 0 && v[2] > v[0] && v[3] > v[1] && v[2] <= r?.quality?.sourceWidth && v[3] <= r?.quality?.sourceHeight;
    if (!r || r.version !== MATERIAL_MODEL_VERSION || !['draft', 'insufficient'].includes(r.status) || r.sourceHash !== p.sourceHash || r.maskHash !== p.maskHash || r.uncalibrated !== true || !Array.isArray(r.rawCandidates) || r.rawCandidates.some(c => !c || !MATERIAL_MODEL_LABELS.includes(c.label) || !Number.isFinite(c.score) || c.score < 0 || c.score > 1) || !r.quality || !Number.isInteger(r.quality.sampledPoints) || r.quality.sampledPoints < 0 || r.quality.sampledPoints > 5 || !Array.isArray(r.samples) || r.samples.length !== r.quality.sampledPoints || r.samples.some(s => !s || !Array.isArray(s.center) || s.center.length !== 2 || !s.center.every(Number.isFinite) || ![s.nativeCrop, s.nativePatchBounds, s.wideCrop, s.widePatchBounds, s.wholePatchBounds].every(bounds)) || (r.status === 'draft' ? !r.quality.usable || r.samples.length < 1 || r.rawCandidates.length !== 8 || new Set(r.rawCandidates.map(c => c.label)).size !== 8 || !/^[a-f0-9]{64}$/.test(r.modelHash) || !/^[a-f0-9]{64}$/.test(r.headHash) : r.quality.usable || r.rawCandidates.length !== 0 || r.samples.length !== 0)) { p.reject(Error('材质草稿结果与当前原图或范围不对应，原有结果保持。')); return; }
    p.resolve(r);
  };
  worker.onerror = event => close(Error('本机材质草稿模型未能运行：' + (event.message || '浏览器不支持当前模型')));
  return worker;
}

/** Prediction only. Does not write a material, confirmation, mask, permission, or learning sample. */
export async function suggestOriginalMaterialModel(original: File, mask: PartMask, opts: MaterialModelOptions = {}): Promise<MaterialModelSuggestion> {
  const check = () => { if (opts.signal?.aborted) throw aborted(); };
  check(); if (!validPartMask(mask)) throw Error('当前部件范围无效，原有结果保持。');
  const maskSnapshot = structuredClone(mask);
  const sourceHash = await materialOriginalHash(original); check();
  const maskHash = await materialMaskHash(maskSnapshot); check();
  return new Promise((resolve, reject) => {
    const id = ++nextId, channel = getWorker();
    let timer: ReturnType<typeof setTimeout>;
    const cancel = () => { const p = pending.get(id); if (!p) return; pending.delete(id); p.cleanup(); channel.postMessage({ id, action: 'cancel' }); p.reject(aborted()); scheduleIdle(); };
    const cleanup = () => { clearTimeout(timer); opts.signal?.removeEventListener('abort', cancel); };
    pending.set(id, { sourceHash, maskHash, resolve, reject, progress: opts.onProgress, cleanup });
    opts.signal?.addEventListener('abort', cancel, { once: true });
    timer = setTimeout(() => { const p = pending.get(id); if (!p) return; pending.delete(id); cleanup(); channel.postMessage({ id, action: 'cancel' }); reject(Error('本机材质草稿分析超时，原有范围、材质与结果保持。')); scheduleIdle(); }, 120_000);
    if (opts.signal?.aborted) { cancel(); return; }
    channel.postMessage({ id, action: 'suggest', original, mask: maskSnapshot, sourceHash, maskHash });
  });
}
