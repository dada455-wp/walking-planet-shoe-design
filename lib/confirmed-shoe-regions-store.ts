import {
  parseManualPartMap,
  partPixelMask,
  type ManualPartMap,
  type ManualShoePart,
} from './manual-shoe-parts.ts';
import { maskArea, validPartMask } from './part-mask.ts';
import {
  isLockedShoePart,
  clipPendingShoeRegions,
  clipShoeDesignMask,
} from './visible-material-regions.ts';
import { partMaskIntersectionArea } from './part-region-conflicts.ts';

/** Exact-photo user confirmations. This is neither a segmentation model nor a texture sample store. */
export const CONFIRMED_SHOE_REGIONS_DB =
  'walking-planet-confirmed-shoe-regions-v1';
export const CONFIRMED_SHOE_REGIONS_EVENT =
  'walking-planet-confirmed-shoe-regions-changed';
export type ConfirmedShoeRegions = {
  version: 1;
  id: string;
  sourceHash: string;
  width: number;
  height: number;
  originalRole: 'left_outer';
  provenance: 'user-confirmed';
  map: ManualPartMap;
  contentHash: string;
  createdAt: string;
  updatedAt: string;
};
const STORE = 'accounts',
  digest = /^[a-f0-9]{64}$/;
const clone = <T>(value: T): T => structuredClone(value);
const plain = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);
const sha = async (value: BufferSource) =>
  Array.from(
    new Uint8Array(await crypto.subtle.digest('SHA-256', value)),
    (v) => v.toString(16).padStart(2, '0'),
  ).join('');
const textHash = (value: unknown) =>
  sha(new TextEncoder().encode(JSON.stringify(value)));
const subject = (value: {
  sourceHash: string;
  width: number;
  height: number;
  originalRole: string;
}) => [value.sourceHash, value.width, value.height, value.originalRole];
const intents = new Map<string, number>();
const originalHashes = new WeakMap<Blob, Promise<string>>();
function accountKey(account: string) {
  if (typeof account !== 'string' || !account.trim() || account.length > 256)
    throw Error('请先确认当前账号');
  return account;
}
function open() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(Error('当前浏览器无法打开已确认分区记录'));
      return;
    }
    const request = indexedDB.open(CONFIRMED_SHOE_REGIONS_DB, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE))
        request.result.createObjectStore(STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error || Error('已确认分区记录无法打开'));
  });
}
function notify(account: string) {
  if (
    typeof window !== 'undefined' &&
    typeof window.dispatchEvent === 'function' &&
    typeof CustomEvent === 'function'
  )
    window.dispatchEvent(
      new CustomEvent(CONFIRMED_SHOE_REGIONS_EVENT, { detail: { account } }),
    );
}
function canonicalPart(
  part: ManualShoePart,
  map: ManualPartMap,
): ManualShoePart {
  return {
    id: part.id,
    name: part.name,
    kind: part.kind,
    surface: part.surface,
    material: part.material,
    selected: part.selected,
    confirmed: true,
    candidate: false,
    points: [],
    mask: partPixelMask(map, part),
    ...(part.regionLabel ? { regionLabel: part.regionLabel } : {}),
  };
}
function confirmedMap(value: unknown): ManualPartMap {
  const map = parseManualPartMap(value);
  if (!map || map.version !== 2 || map.viewId !== 'left_outer')
    throw Error('已确认分区缺少本款左外侧像素范围');
  const parts = map.parts
    .filter(
      (part) =>
        part.confirmed === true &&
        !part.candidate &&
        !part.boundaryWarning &&
        (isLockedShoePart(part) ||
          (part.kind === 'surface' &&
            part.material !== 'unknown' &&
            part.material !== 'composite' &&
            part.surface !== 'unconfirmed')),
    )
    .map((part) => canonicalPart(part, map));
  if (
    !parts.some(
      (part) =>
        part.kind === 'surface' &&
        part.material !== 'unknown' &&
        part.material !== 'composite',
    )
  )
    throw Error('请先明确确认至少一块范围与实际材质');
  const next = {
    version: 2 as const,
    flow: 'drawn-regions-v4127' as const,
    sourceHash: map.sourceHash,
    width: map.width,
    height: map.height,
    viewId: 'left_outer' as const,
    parts,
  };
  for (const part of parts) {
    if (!part.mask || !validPartMask(part.mask) || maskArea(part.mask) < 8)
      throw Error('已确认分区缺少有效像素边界');
    if (isLockedShoePart(part)) continue;
    for (const other of parts) {
      if (other.id === part.id) continue;
      if (
        (isLockedShoePart(other) || other.material !== part.material) &&
        partMaskIntersectionArea(part.mask, other.mask!, 1) > 0
      )
        throw Error('已确认边界包含保护范围或另一种材质，请先核对分界');
    }
  }
  if (!parseManualPartMap(next)) throw Error('已确认分区结构无效，原记录保留');
  return next;
}
function validRecord(value: unknown): value is ConfirmedShoeRegions {
  if (
    !plain(value) ||
    Object.keys(value).sort().join() !==
      'contentHash,createdAt,height,id,map,originalRole,provenance,sourceHash,updatedAt,version,width' ||
    value.version !== 1 ||
    value.originalRole !== 'left_outer' ||
    value.provenance !== 'user-confirmed' ||
    ![value.id, value.sourceHash, value.contentHash].every(
      (v) => typeof v === 'string' && digest.test(v),
    ) ||
    ![value.width, value.height].every(
      (v) => Number.isInteger(v) && Number(v) > 0 && Number(v) <= 2048,
    ) ||
    ![value.createdAt, value.updatedAt].every(
      (v) =>
        typeof v === 'string' &&
        v.length <= 40 &&
        Number.isFinite(Date.parse(v)),
    )
  )
    return false;
  try {
    const map = confirmedMap(value.map);
    return (
      map.sourceHash === value.sourceHash &&
      map.width === value.width &&
      map.height === value.height &&
      JSON.stringify(map) === JSON.stringify(value.map)
    );
  } catch {
    return false;
  }
}
function parsed(raw: unknown): ConfirmedShoeRegions[] {
  if (raw === undefined) return [];
  if (
    !plain(raw) ||
    Object.keys(raw).sort().join() !== 'records,version' ||
    raw.version !== 1 ||
    !Array.isArray(raw.records) ||
    raw.records.some((v) => !validRecord(v)) ||
    new Set(raw.records.map((v) => v.id)).size !== raw.records.length
  )
    throw Error('已确认分区版本或内容无法读取，原记录未改动');
  return raw.records as ConfirmedShoeRegions[];
}
async function validated(values: unknown): Promise<ConfirmedShoeRegions[]> {
  if (
    !Array.isArray(values) ||
    values.some((v) => !validRecord(v)) ||
    new Set(values.map((v) => v.id)).size !== values.length
  )
    throw Error('已确认分区迁移结构不完整，原记录未改动');
  for (const record of values)
    if (
      record.id !== (await textHash(subject(record))) ||
      record.contentHash !== (await textHash(record.map))
    )
      throw Error('已确认分区摘要不匹配，原记录未改动');
  return clone(values);
}
async function update(
  account: string,
  change: (records: ConfirmedShoeRegions[]) => ConfirmedShoeRegions[],
) {
  const key = accountKey(account),
    db = await open();
  try {
    return await new Promise<ConfirmedShoeRegions[]>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite'),
        store = tx.objectStore(STORE),
        request = store.get(key);
      let result: ConfirmedShoeRegions[] = [],
        failure: unknown;
      request.onsuccess = () => {
        try {
          result = change(parsed(request.result));
          store.put({ version: 1, records: result }, key);
        } catch (error) {
          failure = error;
          tx.abort();
        }
      };
      tx.oncomplete = () => resolve(clone(result));
      tx.onabort = tx.onerror = () =>
        reject(failure || tx.error || Error('已确认分区保存失败，原记录保留'));
    });
  } finally {
    db.close();
  }
}
export async function readConfirmedShoeRegions(
  account: string,
): Promise<ConfirmedShoeRegions[]> {
  const key = accountKey(account),
    db = await open();
  let result: ConfirmedShoeRegions[];
  try {
    result = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readonly'),
        request = tx.objectStore(STORE).get(key);
      let records: ConfirmedShoeRegions[] = [],
        failure: unknown;
      request.onsuccess = () => {
        try {
          records = parsed(request.result);
        } catch (error) {
          failure = error;
          tx.abort();
        }
      };
      tx.oncomplete = () => resolve(records);
      tx.onabort = tx.onerror = () =>
        reject(failure || tx.error || Error('已确认分区读取失败'));
    });
  } finally {
    db.close();
  }
  return validated(result);
}
export async function recordConfirmedShoeRegions(
  account: string,
  input: {
    original: Blob;
    map: unknown;
    confirmedPartId: string;
    provenance: 'user-confirmed';
    stillCurrent?: () => boolean;
  },
): Promise<ConfirmedShoeRegions> {
  accountKey(account);
  if (input.provenance !== 'user-confirmed')
    throw Error('自动预测不能作为已确认边界记录');
  if (!(input.original instanceof Blob))
    throw Error('已确认分区缺少本款原鞋文件');
  const current = () => {
    if (input.stillCurrent && !input.stillCurrent())
      throw Error('原图或账号已变化，本次未更新已确认分区');
  };
  current();
  let map = confirmedMap(input.map);
  const part = map.parts.find((part) => part.id === input.confirmedPartId);
  if (
    !part ||
    part.kind !== 'surface' ||
    part.material === 'unknown' ||
    part.material === 'composite'
  )
    throw Error('只有本次明确确认的范围与材质可以保存');
  const intentKey = account + ':' + map.sourceHash,
    intent = (intents.get(intentKey) || 0) + 1;
  intents.set(intentKey, intent);
  let pending = originalHashes.get(input.original);
  if (!pending) {
    pending = input.original.arrayBuffer().then(sha);
    originalHashes.set(input.original, pending);
    pending.catch(() => originalHashes.delete(input.original));
  }
  if ((await pending) !== map.sourceHash)
    throw Error('已确认分区与当前原鞋不匹配');
  // Merely preserving an auto-prefilled region does not confirm its material.
  // Carry a known material only from this explicit confirmation or an exact
  // prior human-confirmed mask/material receipt in the owning account.
  const previous = findConfirmedShoeRegions(
    await readConfirmedShoeRegions(account),
    map.sourceHash,
    map.width!,
    map.height!,
  );
  map = confirmedMap({
    ...map,
    parts: map.parts.map((part) => {
      if (part.kind !== 'surface') return { ...part, material: 'unknown' as const };
      if (part.selected || part.id === input.confirmedPartId) return part;
      const known = previous?.map.parts.some(
        (old) =>
          old.kind === 'surface' &&
          old.material !== 'unknown' &&
          old.material === part.material &&
          old.mask?.width === part.mask?.width &&
          old.mask?.height === part.mask?.height &&
          old.mask?.runs.length === part.mask?.runs.length &&
          old.mask!.runs.every((run, index) => run === part.mask!.runs[index]),
      );
      return known ? part : { ...part, material: 'unknown' as const };
    }),
  });
  const now = new Date().toISOString(),
    base = {
      sourceHash: map.sourceHash,
      width: map.width!,
      height: map.height!,
      originalRole: 'left_outer' as const,
    };
  const record: ConfirmedShoeRegions = {
    version: 1,
    id: await textHash(subject(base)),
    ...base,
    provenance: 'user-confirmed',
    map,
    contentHash: await textHash(map),
    createdAt: now,
    updatedAt: now,
  };
  const assertCurrent = () => {
    current();
    if (intents.get(intentKey) !== intent)
      throw Error('已有更新的确认，本次旧边界未覆盖新记录');
  };
  const records = await update(account, (records) => {
    assertCurrent();
    const old = records.find((r) => r.id === record.id);
    record.createdAt = old?.createdAt || now;
    record.updatedAt = new Date(
      Math.max(Date.now(), old ? Date.parse(old.updatedAt) + 1 : Date.parse(now)),
    ).toISOString();
    return [...records.filter((r) => r.id !== record.id), record];
  });
  notify(account);
  return records.find((r) => r.id === record.id)!;
}
export function findConfirmedShoeRegions(
  records: readonly ConfirmedShoeRegions[],
  sourceHash: string,
  width: number,
  height: number,
  role: string = 'left_outer',
) {
  if (role !== 'left_outer') return;
  const record = records.find(
    (r) =>
      r.sourceHash === sourceHash &&
      r.width === width &&
      r.height === height &&
      r.originalRole === role,
  );
  return record && clone(record);
}
/** Whole snapshots compete by timestamp; never union old and corrected pixel boundaries. */
export async function previewConfirmedShoeRegions(
  current: unknown,
  incoming: unknown,
) {
  const left = await validated(current),
    right = await validated(incoming),
    byId = new Map(left.map((r) => [r.id, r]));
  for (const record of right) {
    const old = byId.get(record.id);
    if (!old || Date.parse(record.updatedAt) > Date.parse(old.updatedAt))
      byId.set(record.id, record);
  }
  return clone([...byId.values()]);
}
export async function mergeConfirmedShoeRegions(
  account: string,
  incoming: unknown,
) {
  accountKey(account);
  const records = await validated(incoming);
  const result = await update(account, (current) => {
    const byId = new Map(current.map((r) => [r.id, r]));
    for (const record of records) {
      const old = byId.get(record.id);
      if (!old || Date.parse(record.updatedAt) > Date.parse(old.updatedAt))
        byId.set(record.id, record);
    }
    return [...byId.values()];
  });
  notify(account);
  return result;
}
/** Applying reuses geometry/material only. A new design still explicitly chooses participation. */
export function reuseConfirmedShoeRegions(
  record: ConfirmedShoeRegions,
  current: ManualPartMap,
): ManualPartMap {
  if (
    !validRecord(record) ||
    current.sourceHash !== record.sourceHash ||
    current.width !== record.width ||
    current.height !== record.height ||
    current.viewId !== 'left_outer'
  )
    throw Error('已确认分区与当前原图或角度不匹配');
  const locks = current.parts
    .filter(isLockedShoePart)
    .map((part) => clone(part));
  const ids = new Set(locks.map((part) => part.id));
  const savedLocks = record.map.parts
    .filter(isLockedShoePart)
    .filter((part) => !ids.has(part.id))
    .map((part) => clone(part));
  const allLocks = [...locks, ...savedLocks];
  const lockMap = { ...current, parts: allLocks };
  const reusable = record.map.parts
    .filter((part) => !isLockedShoePart(part))
    .flatMap((part, index) => {
      const mask = clipShoeDesignMask(lockMap, part.mask!);
      if (maskArea(mask) < 8) return [];
      let id = 'saved_' + record.id.slice(0, 16) + '_' + index;
      while (ids.has(id)) id += '_';
      ids.add(id);
      return [
        {
          ...clone(part),
          id,
          selected: false,
          confirmed: false,
          candidate: true,
          points: [],
          mask,
        },
      ];
    });
  const next = clipPendingShoeRegions({
    ...record.map,
    parts: [...allLocks, ...reusable],
  });
  if (!parseManualPartMap(next))
    throw Error('复用范围无法完整应用，当前分区保持');
  return next;
}
