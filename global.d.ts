/**
 * Minimal ambient D1 type declarations.
 * The original project relied on @cloudflare/workers-types for these. We kept
 * the D1-shaped API in lib/runtime.ts, so we only need the type names to exist
 * for the business logic that annotates parameters with them.
 */
type D1Row = Record<string, unknown>;

interface D1Result<T = D1Row> {
  results: T[];
  success: boolean;
  meta: Record<string, unknown>;
}

interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  all<T = D1Row>(): Promise<D1Result<T>>;
  first<T = D1Row>(columnName?: string): Promise<T | null>;
  run(): Promise<{ success: boolean; meta: Record<string, unknown> }>;
  raw<T = unknown[]>(columnName?: string): Promise<T[]>;
}

interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch<T = unknown>(statements: D1PreparedStatement[]): Promise<D1Result<T>[]>;
  exec(query: string): Promise<{ count: number; duration: number }>;
  dump(): Promise<ArrayBuffer>;
}
