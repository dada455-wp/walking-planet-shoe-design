import {
  parseManualPartMap,
  partPixelMask,
  PART_MATERIALS,
  PART_SURFACES,
  type ManualPartMap,
  type ManualShoePart,
} from './manual-shoe-parts.ts';
import {
  combinePartMasks,
  maskArea,
  maskBounds,
  validPartMask,
  type PartMask,
} from './part-mask.ts';

/** Local evidence only. No network, image copy, prediction feedback or permission changes. */
export const MATERIAL_LEARNING_DB = 'walking-planet-material-learning-v1';
export const MATERIAL_LEARNING_EVENT =
  'walking-planet-material-learning-changed';
const STORE = 'accounts',
  VERSION = 1;
type Material = Exclude<keyof typeof PART_MATERIALS, 'composite'>;
type Surface = keyof typeof PART_SURFACES;
export type MaterialSampleProvenance =
  | 'user-confirmed'
  | 'historical-confirmation';
export type MaterialLearningSample = {
  version: 1;
  id: string;
  sourceHash: string;
  maskHash: string;
  originalRole: 'left_outer';
  material: Material;
  surface: Surface;
  featureVersion: string;
  features: number[];
  width: number;
  height: number;
  area: number;
  bounds: { x: number; y: number; width: number; height: number };
  provenance: MaterialSampleProvenance;
  status: 'active' | 'needs-review' | 'conflict' | 'superseded';
  supersededBy?: string;
  createdAt: string;
  updatedAt: string;
  sourceDraftId?: string;
};
export type RecordMaterialSampleInput = {
  original: Blob;
  map: unknown;
  partId: string;
  features: readonly number[];
  featureVersion: string;
  provenance: MaterialSampleProvenance;
  sourceDraftId?: string;
  replaceConflict?: boolean;
};
type SampleStore = { version: 1; samples: MaterialLearningSample[] };
const digest = /^[a-f0-9]{64}$/u;
const featureKey = /^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,79}$/u;
const plain = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v);
const originalHashes = new WeakMap<Blob, Promise<string>>();
const sha = async (value: BufferSource) =>
  Array.from(
    new Uint8Array(await crypto.subtle.digest('SHA-256', value)),
    (b) => b.toString(16).padStart(2, '0'),
  ).join('');
export async function materialOriginalHash(original: Blob) {
  if (!(original instanceof Blob)) throw Error('材质样本缺少本款原鞋文件');
  let pending = originalHashes.get(original);
  if (!pending) {
    pending = original.arrayBuffer().then(sha);
    originalHashes.set(original, pending);
    pending.catch(() => originalHashes.delete(original));
  }
  return pending;
}
export async function materialMaskHash(mask: PartMask) {
  if (!validPartMask(mask) || maskArea(mask) < 8)
    throw Error('材质样本缺少有效像素范围');
  return sha(
    new TextEncoder().encode(
      JSON.stringify([mask.width, mask.height, mask.runs]),
    ),
  );
}
function validFeatures(
  version: unknown,
  features: unknown,
): features is number[] {
  return (
    typeof version === 'string' &&
    featureKey.test(version) &&
    Array.isArray(features) &&
    features.length > 0 &&
    features.length <= 512 &&
    features.every(
      (n) => typeof n === 'number' && Number.isFinite(n) && Math.abs(n) <= 1e6,
    )
  );
}
function validSample(value: unknown): value is MaterialLearningSample {
  if (!plain(value)) return false;
  const keys = [
    'version',
    'id',
    'sourceHash',
    'maskHash',
    'originalRole',
    'material',
    'surface',
    'featureVersion',
    'features',
    'width',
    'height',
    'area',
    'bounds',
    'provenance',
    'status',
    'createdAt',
    'updatedAt',
    ...(value.sourceDraftId === undefined ? [] : ['sourceDraftId']),
    ...(value.supersededBy === undefined ? [] : ['supersededBy']),
  ];
  if (
    Object.keys(value).sort().join() !== keys.sort().join() ||
    value.version !== 1 ||
    value.originalRole !== 'left_outer' ||
    !digest.test(String(value.id)) ||
    !digest.test(String(value.sourceHash)) ||
    !digest.test(String(value.maskHash)) ||
    typeof value.material !== 'string' ||
    value.material === 'composite' ||
    !Object.hasOwn(PART_MATERIALS, value.material) ||
    typeof value.surface !== 'string' ||
    !Object.hasOwn(PART_SURFACES, value.surface) ||
    !validFeatures(value.featureVersion, value.features)
  )
    return false;
  if (
    !Number.isInteger(value.width) ||
    !Number.isInteger(value.height) ||
    Number(value.width) < 1 ||
    Number(value.height) < 1 ||
    Number(value.width) > 2048 ||
    Number(value.height) > 2048 ||
    !Number.isInteger(value.area) ||
    Number(value.area) < 8 ||
    Number(value.area) > Number(value.width) * Number(value.height)
  )
    return false;
  const b = value.bounds;
  if (
    !plain(b) ||
    Object.keys(b).sort().join() !== 'height,width,x,y' ||
    ![b.x, b.y, b.width, b.height].every(
      (n) => typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= 1,
    ) ||
    Number(b.width) <= 0 ||
    Number(b.height) <= 0 ||
    Number(b.x) + Number(b.width) > 1.000001 ||
    Number(b.y) + Number(b.height) > 1.000001
  )
    return false;
  return (
    ['user-confirmed', 'historical-confirmation'].includes(
      String(value.provenance),
    ) &&
    ['active', 'needs-review', 'conflict', 'superseded'].includes(
      String(value.status),
    ) &&
    !(
      value.provenance === 'historical-confirmation' &&
      value.status === 'active'
    ) &&
    (value.status === 'superseded'
      ? typeof value.supersededBy === 'string' &&
        digest.test(value.supersededBy) &&
        value.supersededBy !== value.id
      : value.supersededBy === undefined) &&
    [value.createdAt, value.updatedAt].every(
      (d) =>
        typeof d === 'string' &&
        d.length <= 40 &&
        Number.isFinite(Date.parse(d)),
    ) &&
    (value.sourceDraftId === undefined ||
      (typeof value.sourceDraftId === 'string' &&
        value.sourceDraftId.length > 0 &&
        value.sourceDraftId.length <= 160))
  );
}
function parsedStore(raw: unknown): SampleStore {
  if (raw === undefined) return { version: VERSION, samples: [] };
  if (
    !plain(raw) ||
    Object.keys(raw).sort().join() !== 'samples,version' ||
    raw.version !== VERSION ||
    !Array.isArray(raw.samples) ||
    raw.samples.some((s) => !validSample(s)) ||
    new Set(raw.samples.map((s) => s.id)).size !== raw.samples.length
  )
    throw Error('本机材质样本版本或内容无法读取，原记录未改动');
  return raw as SampleStore;
}
function accountKey(account: string) {
  if (typeof account !== 'string' || !account.trim() || account.length > 256)
    throw Error('请先确认当前账号');
  return account;
}
function open() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(Error('当前环境不能打开本机材质样本库'));
      return;
    }
    const request = indexedDB.open(MATERIAL_LEARNING_DB, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE))
        request.result.createObjectStore(STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error || Error('本机材质样本库无法打开'));
  });
}
export async function readSamples(
  account: string,
): Promise<MaterialLearningSample[]> {
  const key = accountKey(account),
    db = await open();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readonly'),
        request = tx.objectStore(STORE).get(key);
      let samples: MaterialLearningSample[] = [];
      let failure: unknown;
      request.onsuccess = () => {
        try {
          samples = parsedStore(request.result).samples;
        } catch (e) {
          failure = e;
          tx.abort();
        }
      };
      tx.oncomplete = () => resolve(samples);
      tx.onabort = tx.onerror = () =>
        reject(failure || tx.error || Error('本机材质样本读取失败'));
    });
  } finally {
    db.close();
  }
}
function drawnMap(value: unknown) {
  if (plain(value) && value.flow === 'scope-choice-v4138')
    return value.mode === 'drawn' ? parseManualPartMap(value.drawn) : undefined;
  return parseManualPartMap(value);
}
function eligiblePart(
  map: ManualPartMap,
  partId: string,
): ManualShoePart & { mask: PartMask; material: Material; surface: Surface } {
  const part = map.parts.find((p) => p.id === partId);
  if (
    map.version !== 2 ||
    !part ||
    part.kind !== 'surface' ||
    part.confirmed !== true ||
    part.candidate ||
    part.material === 'unknown' ||
    part.material === 'composite' ||
    part.surface === 'unconfirmed' ||
    part.boundaryWarning ||
    !part.mask ||
    !validPartMask(part.mask) ||
    maskArea(part.mask) < 8
  )
    throw Error('只收录已确认的单一材质、有效像素鞋身范围');
  for (const other of map.parts) {
    if (other.id === part.id || other.candidate) continue;
    const protectedPart = other.kind !== 'surface',
      otherMaterial =
        other.kind === 'surface' &&
        other.confirmed === true &&
        other.material !== 'unknown' &&
        other.material !== part.material;
    if (
      (protectedPart || otherMaterial) &&
      maskArea(
        combinePartMasks([part.mask, partPixelMask(map, other)], 'intersect'),
      ) > 0
    )
      throw Error('样本含保护部件或另一种已确认材质，需先拆分核对');
  }
  return part as ManualShoePart & {
    mask: PartMask;
    material: Material;
    surface: Surface;
  };
}
async function prepareSample(
  input: RecordMaterialSampleInput,
): Promise<MaterialLearningSample> {
  if (!['user-confirmed', 'historical-confirmation'].includes(input.provenance))
    throw Error('识别建议不能作为已确认材质样本');
  if (
    input.replaceConflict !== undefined &&
    (typeof input.replaceConflict !== 'boolean' ||
      (input.replaceConflict && input.provenance !== 'user-confirmed'))
  )
    throw Error('只有本次明确确认材质才能纠正旧标签');
  if (!validFeatures(input.featureVersion, input.features))
    throw Error('本机材质特征无效');
  if (
    input.sourceDraftId !== undefined &&
    (typeof input.sourceDraftId !== 'string' ||
      !input.sourceDraftId ||
      input.sourceDraftId.length > 160)
  )
    throw Error('材质样本来源编号无效');
  const map = drawnMap(input.map);
  if (!map) throw Error('材质样本缺少有效原鞋分区');
  const sourceHash = await materialOriginalHash(input.original);
  if (map.sourceHash !== sourceHash) throw Error('材质样本与本款原鞋不匹配');
  const part = eligiblePart(map, input.partId),
    maskHash = await materialMaskHash(part.mask),
    now = new Date().toISOString();
  const id = await sha(
    new TextEncoder().encode(
      JSON.stringify([sourceHash, maskHash, part.material]),
    ),
  );
  return {
    version: VERSION,
    id,
    sourceHash,
    maskHash,
    originalRole: 'left_outer',
    material: part.material,
    surface: part.surface,
    featureVersion: input.featureVersion,
    features: [...input.features],
    width: part.mask.width,
    height: part.mask.height,
    area: maskArea(part.mask),
    bounds: maskBounds(part.mask),
    provenance: input.provenance,
    status: input.provenance === 'user-confirmed' ? 'active' : 'needs-review',
    createdAt: now,
    updatedAt: now,
    ...(input.sourceDraftId ? { sourceDraftId: input.sourceDraftId } : {}),
  };
}
const sameRegion = (a: MaterialLearningSample, b: MaterialLearningSample) =>
  a.sourceHash === b.sourceHash && a.maskHash === b.maskHash;
function notify(account: string) {
  if (
    typeof window !== 'undefined' &&
    typeof window.dispatchEvent === 'function' &&
    typeof CustomEvent === 'function'
  )
    window.dispatchEvent(
      new CustomEvent(MATERIAL_LEARNING_EVENT, { detail: { account } }),
    );
}
function withoutSupersession(
  sample: MaterialLearningSample,
): MaterialLearningSample {
  const { supersededBy: _, ...rest } = sample;
  return rest;
}
function reconcile(
  samples: MaterialLearningSample[],
): MaterialLearningSample[] {
  const byId = new Map(samples.map((s) => [s.id, s]));
  // A backup may carry an old correction chain. Resolve it only to a visible,
  // same-region record; a missing target or cycle never creates active evidence.
  let result = samples.map((sample) => {
    if (sample.status !== 'superseded') return sample;
    let target = byId.get(sample.supersededBy!),
      seen = new Set([sample.id]);
    while (
      target &&
      target.status === 'superseded' &&
      !seen.has(target.id) &&
      sameRegion(sample, target)
    ) {
      seen.add(target.id);
      target = byId.get(target.supersededBy!);
    }
    if (!target || seen.has(target.id) || !sameRegion(sample, target))
      return { ...withoutSupersession(sample), status: 'conflict' as const };
    return { ...sample, supersededBy: target.id };
  });
  const groups = new Map<string, Set<string>>();
  for (const sample of result)
    if (sample.status !== 'superseded') {
      const key = sample.sourceHash + ':' + sample.maskHash,
        labels = groups.get(key) || new Set<string>();
      labels.add(sample.material);
      groups.set(key, labels);
    }
  result = result.map((sample) =>
    sample.status !== 'superseded' &&
    (groups.get(sample.sourceHash + ':' + sample.maskHash)?.size || 0) > 1
      ? { ...sample, status: 'conflict' as const }
      : sample,
  );
  return result;
}
function preferred(
  a: MaterialLearningSample,
  b: MaterialLearningSample,
): MaterialLearningSample {
  // Historical mining/import is not another material confirmation and cannot
  // replace either active evidence or an explicit correction tombstone.
  if (a.status === 'superseded' && b.provenance === 'historical-confirmation')
    return a;
  if (b.status === 'superseded' && a.provenance === 'historical-confirmation')
    return b;
  const timeA = Date.parse(a.updatedAt),
    timeB = Date.parse(b.updatedAt);
  if (a.status === 'superseded' || b.status === 'superseded')
    return timeA !== timeB
      ? timeA > timeB
        ? a
        : b
      : a.status === 'superseded'
        ? a
        : b;
  if (
    a.provenance === 'user-confirmed' &&
    b.provenance === 'historical-confirmation'
  )
    return a;
  if (
    b.provenance === 'user-confirmed' &&
    a.provenance === 'historical-confirmation'
  )
    return b;
  if (timeA !== timeB) return timeA > timeB ? a : b;
  if (a.status === 'conflict' || b.status === 'conflict')
    return a.status === 'conflict' ? a : b;
  return a;
}
/** Prepared hashes/features are small; the transaction never stores original pixels or an image URL. */
async function updateSamples(
  account: string,
  change: (samples: MaterialLearningSample[]) => MaterialLearningSample[],
): Promise<MaterialLearningSample[]> {
  const key = accountKey(account),
    db = await open();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite'),
        store = tx.objectStore(STORE),
        request = store.get(key);
      let result: MaterialLearningSample[] = [];
      let failure: unknown;
      request.onsuccess = () => {
        try {
          result = change(parsedStore(request.result).samples);
          store.put({ version: VERSION, samples: result }, key);
        } catch (e) {
          failure = e;
          tx.abort();
        }
      };
      tx.oncomplete = () => resolve(result);
      tx.onabort = tx.onerror = () =>
        reject(
          failure || tx.error || Error('本机材质样本保存失败，原记录保留'),
        );
    });
  } finally {
    db.close();
  }
}
async function writeSample(
  account: string,
  sample: MaterialLearningSample,
  replaceConflict = false,
): Promise<MaterialLearningSample> {
  const samples = await updateSamples(account, (current) => {
    const old = current.find((s) => s.id === sample.id);
    let result =
      old && sample.provenance === 'historical-confirmation'
        ? old
        : { ...sample, createdAt: old?.createdAt || sample.createdAt };
    let next = old
      ? current.map((s) => (s.id === sample.id ? result : s))
      : [...current, result];
    if (replaceConflict) {
      result = {
        ...withoutSupersession(result),
        status: 'active',
        provenance: 'user-confirmed',
        updatedAt: sample.updatedAt,
      };
      next = next.map((s) =>
        s.id === sample.id
          ? result
          : sameRegion(s, sample)
            ? {
                ...s,
                status: 'superseded' as const,
                supersededBy: sample.id,
                updatedAt: sample.updatedAt,
              }
            : s,
      );
    }
    return reconcile(next);
  });
  notify(account);
  return samples.find((s) => s.id === sample.id)!;
}
export async function recordSample(
  account: string,
  input: RecordMaterialSampleInput,
) {
  accountKey(account);
  return writeSample(
    account,
    await prepareSample(input),
    input.replaceConflict === true,
  );
}

/** Merge the portable metadata in a workspace backup. Validate everything before
 * opening a write transaction, then union with the current account atomically. */
async function validatedSamples(
  values: unknown,
): Promise<MaterialLearningSample[]> {
  if (!Array.isArray(values) || values.some((sample) => !validSample(sample)))
    throw Error('迁移材质样本结构不完整，原记录未改动');
  for (const sample of values) {
    const id = await sha(
      new TextEncoder().encode(
        JSON.stringify([sample.sourceHash, sample.maskHash, sample.material]),
      ),
    );
    if (sample.id !== id) throw Error('迁移材质样本摘要不匹配，原记录未改动');
  }
  return values as MaterialLearningSample[];
}
function unionSamples(
  current: MaterialLearningSample[],
  incoming: MaterialLearningSample[],
) {
  const union = new Map(current.map((s) => [s.id, s]));
  for (const sample of incoming) {
    const old = union.get(sample.id);
    union.set(sample.id, old ? preferred(old, sample) : sample);
  }
  return reconcile([...union.values()]);
}
/** Pure migration preview. A failed workspace transaction must not change the
 * independent learning database, even temporarily quarantine an active label. */
export async function previewMaterialLearningSamples(
  current: unknown,
  incoming: unknown,
): Promise<MaterialLearningSample[]> {
  const before = await validatedSamples(current),
    next = await validatedSamples(incoming);
  return structuredClone(unionSamples(before, next));
}
export async function mergeMaterialLearningSamples(
  account: string,
  values: unknown,
): Promise<MaterialLearningSample[]> {
  accountKey(account);
  const incoming = await validatedSamples(values);
  const samples = await updateSamples(account, (current) => {
    return structuredClone(unionSamples(current, incoming));
  });
  notify(account);
  return samples;
}

export type HistoricalMaterialInput = {
  drafts?: readonly unknown[];
  uploads?: readonly unknown[];
  originalPartMap?: unknown;
};
export type MineHistoricalOptions = {
  featureVersion: string;
  extractFeatures: (
    original: Blob,
    mask: PartMask,
  ) => Promise<readonly number[]>;
};
export type HistoricalMiningReport = {
  recorded: number;
  duplicates: number;
  skipped: number;
  reasons: Record<string, number>;
};
/** Only original File/Blob fields are considered. Never decode imageUrl, views or revision results. */
export async function mineHistoricalSamples(
  account: string,
  input: HistoricalMaterialInput,
  options: MineHistoricalOptions,
): Promise<HistoricalMiningReport> {
  const existing = await readSamples(account),
    seen = new Set(existing.map((s) => s.id)),
    report: HistoricalMiningReport = {
      recorded: 0,
      duplicates: 0,
      skipped: 0,
      reasons: {},
    };
  const skip = (reason: string) => {
    report.skipped++;
    report.reasons[reason] = (report.reasons[reason] || 0) + 1;
  };
  const entries: Array<{ map: unknown; photos: unknown; draftId?: string }> =
    [];
  for (const draft of input.drafts || [])
    if (plain(draft))
      entries.push({
        map: draft.originalPartMap,
        photos: draft.originals,
        draftId: typeof draft.id === 'string' ? draft.id : undefined,
      });
  if (input.originalPartMap !== undefined)
    entries.push({ map: input.originalPartMap, photos: input.uploads });
  for (const entry of entries) {
    const map = drawnMap(entry.map);
    if (!map || map.version !== 2) {
      skip('missing-pixel-map');
      continue;
    }
    const original = Array.isArray(entry.photos)
      ? entry.photos.find(
          (p) =>
            plain(p) && p.viewId === 'left_outer' && p.file instanceof Blob,
        )?.file
      : undefined;
    if (!(original instanceof Blob)) {
      skip('missing-own-original');
      continue;
    }
    if ((await materialOriginalHash(original)) !== map.sourceHash) {
      skip('source-mismatch');
      continue;
    }
    for (const part of map.parts) {
      try {
        eligiblePart(map, part.id);
      } catch {
        skip('unconfirmed-or-mixed-region');
        continue;
      }
      const maskHash = await materialMaskHash(part.mask!),
        id = await sha(
          new TextEncoder().encode(
            JSON.stringify([map.sourceHash, maskHash, part.material]),
          ),
        );
      if (seen.has(id)) {
        report.duplicates++;
        continue;
      }
      let sample: MaterialLearningSample;
      try {
        sample = await prepareSample({
          original,
          map,
          partId: part.id,
          features: await options.extractFeatures(original, part.mask!),
          featureVersion: options.featureVersion,
          provenance: 'historical-confirmation',
          sourceDraftId: entry.draftId,
        });
      } catch {
        skip('feature-unavailable');
        continue;
      }
      await writeSample(account, sample);
      seen.add(id);
      report.recorded++;
    }
  }
  return report;
}
