import type { ManualPartMap } from './manual-shoe-parts';
/** Files are immutable; full map content invalidates names, geometry and selection changes.
 * Keep at most two rendered variants per live File. Failed work is never retained. */
export function cachePartRender<T>(
  render: (map: ManualPartMap, file: File) => Promise<T>,
) {
  const files = new WeakMap<File, Map<string, Promise<T>>>();
  return (map: ManualPartMap, file: File) => {
    const key = JSON.stringify(map);
    let entries = files.get(file);
    if (!entries) {
      entries = new Map();
      files.set(file, entries);
    }
    const found = entries.get(key);
    if (found) return found;
    const result = Promise.resolve().then(() => render(map, file));
    entries.set(key, result);
    while (entries.size > 2) entries.delete(entries.keys().next().value!);
    result.catch(() => {
      if (entries!.get(key) === result) entries!.delete(key);
    });
    return result;
  };
}
