import { normalizeDesignName } from './design-naming.ts';

/** The most recently used product names, oldest first. No draft or image data. */
export type DesignNameHistory = {
  version: 1;
  names: string[];
};

export type DesignNameHistoryReadResult =
  | { status: 'compatible'; history: DesignNameHistory }
  | { status: 'unsupported' | 'invalid'; raw: unknown };

export const DESIGN_NAME_HISTORY_LIMIT = 1024;

function boundedNames(names: readonly string[]) {
  const byKey = new Map<string, string>();
  for (const name of names) {
    const key = normalizeDesignName(name);
    if (!key) continue;
    // A repeated use is newest, including its exact latest display spelling.
    byKey.delete(key);
    byKey.set(key, name);
    if (byKey.size > DESIGN_NAME_HISTORY_LIMIT) {
      const oldest = byKey.keys().next().value;
      if (oldest !== undefined) byKey.delete(oldest);
    }
  }
  return [...byKey.values()];
}

/**
 * Only an omitted optional field means an empty legacy log. A present but
 * unreadable/future record is returned intact so the workspace caller can
 * preserve it and perform session-only name reservation without overwriting it.
 */
export function normalizeNameHistory(value: unknown): DesignNameHistoryReadResult {
  if (value === undefined) return { status: 'compatible', history: { version: 1, names: [] } };
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return { status: 'invalid', raw: value };
  }
  const record = value as Record<string, unknown>;
  if (typeof record.version === 'number' && record.version !== 1) {
    return { status: 'unsupported', raw: value };
  }
  if (record.version !== 1 || !Array.isArray(record.names)) {
    return { status: 'invalid', raw: value };
  }
  // for..of also catches sparse arrays instead of silently dropping their holes.
  for (const name of record.names) {
    if (typeof name !== 'string') return { status: 'invalid', raw: value };
  }
  return { status: 'compatible', history: { version: 1, names: boundedNames(record.names) } };
}

/**
 * Record actual uses, in use order. The caller owns the account-scoped record
 * and reserves names synchronously in its batch Set before any asynchronous
 * work. Do not call this repeatedly with all visible drafts: that would make
 * old drafts look newly used and evict more recent deleted-draft names.
 */
export function mergeNameHistory(previous: DesignNameHistory, incoming: readonly string[]): DesignNameHistory {
  const parsed = normalizeNameHistory(previous);
  if (parsed.status !== 'compatible') {
    throw new TypeError('Cannot merge an unsupported or invalid design name history. Preserve the original record.');
  }
  for (const name of incoming) {
    if (typeof name !== 'string') throw new TypeError('Design name history only accepts display-name strings.');
  }
  return { version: 1, names: boundedNames([...parsed.history.names, ...incoming]) };
}
