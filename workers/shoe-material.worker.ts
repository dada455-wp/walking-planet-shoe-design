import { Dinov2Model, env, Tensor } from '@huggingface/transformers';
import { MATERIAL_MODEL_VERSION, MATERIAL_MODEL_LABELS, type MaterialModelRequest, type MaterialModelManifest, type MaterialModelHead, type MaterialModelSuggestion } from '../lib/material-model-types.ts';
import { MATERIAL_MODEL_MAX_SOURCE_PIXELS, selectMaterialModelPoints, materialModelContexts, materialModelWide, materialModelPatch, materialModelSample, materialModelPixels, combineMaterialContext, materialModelProbabilities, validateMaterialModelHead, type MaterialModelView } from '../lib/material-model-core.ts';

const BASE = '/models/material-dino-v5/';
const PINNED_MODEL_HASH = '3afdc8bc63b50558d6e5770f5b799bb82455c2311183a2de43803f343a29d917';
const channel = globalThis as unknown as { onmessage: ((event: MessageEvent) => void) | null; postMessage: (value: unknown) => void };
let loaded: Promise<{ model: Dinov2Model; head: MaterialModelHead; manifest: MaterialModelManifest }> | undefined;
let image: { hash: string; width: number; height: number; rgba: Uint8ClampedArray } | undefined;
const views = new Map<string, Float32Array>(), cancelled = new Set<number>();
let queue = Promise.resolve();
const hash = async (buffer: ArrayBuffer) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', buffer))].map(b => b.toString(16).padStart(2, '0')).join('');
function check(id: number) { if (cancelled.has(id)) throw new DOMException('材质分析已取消', 'AbortError'); }
async function asset(file: string) { if (!/^(?:onnx\/)?[a-zA-Z0-9_.-]+$/.test(file)) throw Error('材质资源路径无效。'); const response = await fetch(BASE + file); if (!response.ok) throw Error('材质模型资源加载失败（' + response.status + '）。'); return response.arrayBuffer(); }
async function load(id: number) {
  if (!loaded) loaded = (async () => {
    channel.postMessage({ id, progress: '正在按需加载本机材质草稿模型…' });
    const manifest = JSON.parse(new TextDecoder().decode(await asset('manifest.json'))) as MaterialModelManifest;
    if (manifest.version !== MATERIAL_MODEL_VERSION || manifest.model.file !== 'onnx/model_quantized.onnx' || manifest.model.sha256 !== PINNED_MODEL_HASH || manifest.model.bytes !== 24451943 || manifest.input.size !== 224 || manifest.input.patch !== 14 || manifest.input.hidden !== 384 || manifest.input.nativeStride !== 192 || manifest.input.tileFraction !== .65) throw Error('材质模型输入版本或骨干来源不匹配。');
    const headBytes = await asset(manifest.head.file);
    if (headBytes.byteLength !== manifest.head.bytes || await hash(headBytes) !== manifest.head.sha256) throw Error('材质草稿头校验失败。');
    const head: unknown = JSON.parse(new TextDecoder().decode(headBytes)); validateMaterialModelHead(head);
    const modelBytes = await asset(manifest.model.file);
    if (modelBytes.byteLength !== manifest.model.bytes || await hash(modelBytes) !== manifest.model.sha256) throw Error('材质模型权重校验失败。');
    const configBytes = await asset('config.json');
    if (await hash(configBytes) !== '471007e1c59df520030a2690998f4e0ba5d810bc4f959d1984f630d198faa07e') throw Error('材质模型配置校验失败。');
    env.allowRemoteModels = false; env.allowLocalModels = true; env.localModelPath = '/models/'; env.useBrowserCache = false;
    env.backends.onnx.wasm!.wasmPaths = '/vendor/onnx/'; env.backends.onnx.wasm!.numThreads = 1;
    // Reuse the verified bytes instead of fetching a second model copy. This
    // cache exists only for this local same-origin model initialization.
    env.useCustomCache = true;
    env.customCache = { match: async (request: string) => {
      const url = String(request), bytes = url.endsWith('/material-dino-v5/onnx/model_quantized.onnx') ? modelBytes : url.endsWith('/material-dino-v5/config.json') ? configBytes : undefined;
      return bytes ? new Response(bytes, { headers: { 'Content-Type': 'application/octet-stream', 'Content-Length': String(bytes.byteLength) } }) : undefined;
    }, put: async () => {} };
    try { const model = await Dinov2Model.from_pretrained('material-dino-v5', { dtype: 'q8', device: 'wasm', local_files_only: true }); return { model, head, manifest }; }
    finally { env.useCustomCache = false; env.customCache = null; }
  })().catch(error => { loaded = undefined; throw error; });
  return loaded;
}
async function pixels(q: MaterialModelRequest) {
  if (image?.hash === q.sourceHash) return image;
  image = undefined; views.clear();
  const bitmap = await createImageBitmap(q.original);
  try {
    if (bitmap.width * bitmap.height > MATERIAL_MODEL_MAX_SOURCE_PIXELS) throw Error('原图超过本机材质草稿的32MP上限；原有结果保持。');
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height), context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) throw Error('当前浏览器不能读取原图细节。');
    context.drawImage(bitmap, 0, 0);
    image = { hash: q.sourceHash, width: bitmap.width, height: bitmap.height, rgba: context.getImageData(0, 0, bitmap.width, bitmap.height).data };
    canvas.width = 1; canvas.height = 1;
    views.clear(); return image;
  } finally { bitmap.close(); }
}
async function inferView(model: Dinov2Model, source: NonNullable<typeof image>, view: MaterialModelView, id: number) {
  const key = source.hash + ':' + view.id, cached = views.get(key); if (cached) return cached;
  check(id); const input = new Tensor('float32', materialModelPixels(source.rgba, source.width, source.height, view), [1, 3, 224, 224]);
  let output: Awaited<ReturnType<typeof model>> | undefined;
  try {
    output = await model({ pixel_values: input }); check(id);
    const tokens = output.last_hidden_state;
    if (!tokens || tokens.dims.join(',') !== '1,257,384') throw Error('材质模型没有返回真实的16×16局部特征。');
    const result = Float32Array.from(tokens.data.slice(384) as Float32Array); views.set(key, result);
    while (views.size > 12) views.delete(views.keys().next().value!);
    return result;
  } finally { input.dispose(); if (output) for (const tensor of Object.values(output)) if (tensor instanceof Tensor) tensor.dispose(); }
}
async function suggest(q: MaterialModelRequest): Promise<MaterialModelSuggestion> {
  check(q.id); const source = await pixels(q); check(q.id);
  const picked = selectMaterialModelPoints(q.mask, source.width, source.height);
  const quality = { usable: picked.points.length > 0, sourceWidth: source.width, sourceHeight: source.height, maskWidth: q.mask.width, maskHeight: q.mask.height, sampledPoints: picked.points.length, interiorPoints: picked.interiorPoints };
  if (!picked.points.length) return { version: MATERIAL_MODEL_VERSION, status: 'insufficient', rawCandidates: [], sourceHash: q.sourceHash, maskHash: q.maskHash, modelHash: PINNED_MODEL_HASH, headHash: '', quality, samples: [], uncalibrated: true, reason: picked.reason };
  const { model, head, manifest } = await load(q.id); check(q.id);
  const contexts = materialModelContexts(source.width, source.height), sums = new Float64Array(8), samples = [];
  for (const [i, p] of picked.points.entries()) {
    check(q.id); channel.postMessage({ id: q.id, progress: `正在比较本区原生细节 ${i + 1}/${picked.points.length}…` });
    const wideView = materialModelWide(p.center, contexts), local = await inferView(model, source, p.native, q.id), wide = await inferView(model, source, wideView, q.id), whole = await inferView(model, source, contexts.whole, q.id);
    const block = (data: Float32Array, index: number) => data.subarray(index * 384, (index + 1) * 384);
    const vector = combineMaterialContext(block(local, p.nativePatch), block(wide, materialModelPatch(wideView, p.center).index), block(whole, materialModelPatch(contexts.whole, p.center).index));
    const probabilities = materialModelProbabilities(head, vector); probabilities.forEach((score, j) => { sums[j] += score; }); samples.push(materialModelSample(p, contexts));
  }
  check(q.id);
  const rawCandidates = MATERIAL_MODEL_LABELS.map((label, i) => ({ label, score: sums[i] / samples.length })).sort((a, b) => b.score - a.score || a.label.localeCompare(b.label));
  return { version: MATERIAL_MODEL_VERSION, status: 'draft', rawCandidates, sourceHash: q.sourceHash, maskHash: q.maskHash, modelHash: manifest.model.sha256, headHash: manifest.head.sha256, quality, samples, uncalibrated: true,
    reason: '这是本机模型对最多5处原图细节与整体上下文的材质草稿，分数未校准，仍需本人核对；不能证明具体成分、涂层或可设计权限，不能覆盖已确认材质。' };
}
channel.onmessage = ({ data }) => {
  if (data.action === 'cancel') { cancelled.add(data.id); return; }
  if (data.action !== 'suggest') return;
  const q = data as MaterialModelRequest;
  queue = queue.then(async () => { try { const result = await suggest(q); check(q.id); channel.postMessage({ id: q.id, result }); } catch (error) { channel.postMessage({ id: q.id, error: error instanceof Error ? error.message : '材质草稿分析失败，原有结果保持', aborted: error instanceof DOMException && error.name === 'AbortError' }); } finally { cancelled.delete(q.id); } });
};
