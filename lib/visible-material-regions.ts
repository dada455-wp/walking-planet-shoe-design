import {partPixelMask, type ManualPartMap, type ManualShoePart} from './manual-shoe-parts.ts';
import {splitMaterialRegion} from './mixed-region-operations.ts';
import {combinePartMasks, maskArea, type PartMask} from './part-mask.ts';
import {partMaskIntersectionArea} from './part-region-conflicts.ts';

export function isLockedShoePart(part: ManualShoePart) {
  return part.kind !== 'surface' || (part.confirmed === true && !part.selected && !part.candidate);
}

function withoutLockedPixels(mask: PartMask, locks: PartMask[]) {
  const intersecting = locks.filter(lock => partMaskIntersectionArea(mask, lock, 1) > 0);
  return intersecting.length ? combinePartMasks([mask, ...intersecting], 'subtract') : mask;
}

export function clipShoeDesignMask(map: ManualPartMap, mask: PartMask) {
  const locks = map.parts.filter(isLockedShoePart).map(part => partPixelMask(map, part));
  return withoutLockedPixels(mask, locks);
}

/** Applies known locks to work in progress. Existing permissions keep their saved geometry. */
export function clipPendingShoeRegions(map: ManualPartMap): ManualPartMap {
  if (map.version !== 2) return map;
  const locks = map.parts.filter(isLockedShoePart).map(part => partPixelMask(map, part));
  if (!locks.length) return map;
  let changed = false;
  const parts = map.parts.flatMap(part => {
    if (part.kind !== 'surface' && part.candidate) {
      changed = true;
      return [{...part, candidate: false}];
    }
    if (part.confirmed || isLockedShoePart(part)) return [part];
    const original = partPixelMask(map, part);
    const mask = withoutLockedPixels(original, locks);
    if (mask === original) return [part];
    changed = true;
    return maskArea(mask) >= 8 ? [{...part, mask, points: []}] : [];
  });
  return changed ? {...map, parts} : map;
}

export function embeddedShoeRegions(map: ManualPartMap, parent: ManualShoePart) {
  if (map.version !== 2 || isLockedShoePart(parent)) return [];
  const parentMask = partPixelMask(map, parent);
  const parentArea = maskArea(parentMask);
  return map.parts.filter(part => {
    if (part.id === parent.id || isLockedShoePart(part) || part.boundaryWarning) return false;
    if (!part.candidate && !part.confirmed) return false;
    const mask = partPixelMask(map, part);
    const area = maskArea(mask);
    return area >= 8 && parentArea - area >= 8 && partMaskIntersectionArea(parentMask, mask) === area;
  });
}

/** Geometry only: each new material child requires its own explicit participation decision. */
export function splitOptionalMaterialRegions(map: ManualPartMap, parentId: string, masks: PartMask[], retainWarning: 'none' | 'first' | 'all' = 'none') {
  const parent = map.parts.find(part => part.id === parentId);
  if (!parent || isLockedShoePart(parent)) throw Error('请先选择可拆分的鞋身范围。');
  const original = clipShoeDesignMask(map, partPixelMask(map, parent));
  const prepared = {...map, parts: map.parts.map(part => part.id === parentId ? {...part, mask: original, points: []} : part)};
  const result = splitMaterialRegion(prepared, parentId, masks);
  const children = result.children.map((child, index) => {
    const optional = {...child, candidate: true};
    if (retainWarning === 'none' || (retainWarning === 'first' && index > 0)) delete optional.boundaryWarning;
    return optional;
  });
  const byId = new Map(children.map(child => [child.id, child]));
  return {...result, children, map: {...result.map, parts: result.map.parts.map(part => byId.get(part.id) ?? part)}};
}

/** Reuses a visible inset, or splits an explicitly drawn closed boundary inside the parent. */
export function splitVisibleMaterialInset(map: ManualPartMap, parentId: string, drawnMask?: PartMask, insetId?: string) {
  const parent = map.parts.find(part => part.id === parentId);
  if (!parent || isLockedShoePart(parent)) throw Error('请先选择可拆分的鞋身范围。');
  const inset = insetId ? embeddedShoeRegions(map, parent).find(part => part.id === insetId) : undefined;
  if (insetId && !inset) throw Error('该范围已变更或伸出本区，请沿实际边界重新圈选。');
  const proposed = inset ? partPixelMask(map, inset) : drawnMask;
  if (!proposed) throw Error('请先圈出一块材质范围。');
  const original = clipShoeDesignMask(map, partPixelMask(map, parent));
  const inner = combinePartMasks([original, proposed], 'intersect');
  const outer = combinePartMasks([original, inner], 'subtract');
  if (maskArea(inner) < 8 || maskArea(outer) < 8) throw Error('内片或剩余范围过小，请调整分界。');
  if (inset?.confirmed) {
    const remaining = {...parent, mask: outer, points: [], material: 'unknown' as const, candidate: true, confirmed: false, selected: false};
    return {map: {...map, parts: map.parts.map(part => part.id === parent.id ? remaining : part)}, children: [remaining]};
  }
  const labeled = {...parent, regionLabel: parent.regionLabel || String(map.parts.indexOf(parent) + 1)};
  const prepared = {...map, parts: map.parts.filter(part => part.id !== inset?.id).map(part => part.id === parent.id ? labeled : part)};
  return splitOptionalMaterialRegions(prepared, parent.id, [outer, inner], 'first');
}
