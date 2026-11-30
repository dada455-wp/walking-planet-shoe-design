/**
 * EdgeOne Pages runtime adapter.
 *
 * The original project ran on Cloudflare Workers and used two implicit
 * bindings: `cloudflare:workers` env.DB (D1) and env.LIBRARY_ASSETS (R2).
 * This module replaces those bindings on EdgeOne Pages:
 *   - DB  -> Turso / libSQL (SQLite-compatible, accessed over HTTP)
 *   - Assets -> EdgeOne KV or an external object store
 *
 * We expose a D1-compatible shim so none of the business logic (141 lib
 * files) needs to change. Only the three files that imported
 * `cloudflare:workers` are repointed here.
 */
import { createClient, type Client, type InValue } from '@libsql/client/web';

type D1Row = Record<string, unknown>;

export type D1Result<T = D1Row> = {
  results: T[];
  success: boolean;
  meta: Record<string, unknown>;
};

class LibSqlStatement {
  constructor(
    private readonly client: Client,
    private readonly sql: string,
    private readonly args: InValue[] = [],
  ) {}

  bind(...values: unknown[]): LibSqlStatement {
    const args = values.map((value) => toInValue(value));
    return new LibSqlStatement(this.client, this.sql, args);
  }

  async all<T = D1Row>(): Promise<D1Result<T>> {
    const rs = await this.client.execute({ sql: this.sql, args: this.args });
    return {
      results: rs.rows.map((row) => row as unknown as T),
      success: true,
      meta: { rows_read: rs.rows.length, rows_written: 0 },
    };
  }

  async first<T = D1Row>(columnName?: string): Promise<T | null> {
    const rs = await this.client.execute({ sql: this.sql, args: this.args });
    const row = rs.rows[0];
    if (!row) return null;
    if (columnName) return (row[columnName] ?? null) as T;
    return row as unknown as T;
  }

  async run(): Promise<{ success: boolean; meta: Record<string, unknown> }> {
    const rs = await this.client.execute({ sql: this.sql, args: this.args });
    return {
      success: true,
      meta: {
        changes: rs.rowsAffected,
        last_row_id: rs.lastInsertRowid,
        rows_written: rs.rowsAffected,
      },
    };
  }

  async raw<T = unknown[]>(): Promise<T[]> {
    const rs = await this.client.execute({ sql: this.sql, args: this.args });
    return rs.rows.map((row) => Object.values(row)) as T[];
  }
}

class LibSqlDatabase {
  constructor(private readonly client: Client) {}

  prepare(sql: string): LibSqlStatement {
    return new LibSqlStatement(this.client, sql);
  }

  async batch(statements: LibSqlStatement[]): Promise<D1Result[]> {
    const batch = statements.map((stmt) => ({
      sql: (stmt as unknown as { sql: string }).sql,
      args: (stmt as unknown as { args: InValue[] }).args,
    }));
    const results = await this.client.batch(batch, 'write');
    return results.map((rs) => ({
      results: rs.rows.map((row) => row as unknown as D1Row),
      success: true,
      meta: { rows_read: rs.rows.length, rows_written: rs.rowsAffected },
    }));
  }

  async exec(sql: string): Promise<{ count: number; duration: number }> {
    await this.client.executeMultiple(sql);
    return { count: 0, duration: 0 };
  }

  async dump(): Promise<ArrayBuffer> {
    throw new Error('dump() is not supported on the libSQL adapter');
  }
}

function toInValue(value: unknown): InValue {
  if (value === null || value === undefined) return null;
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') return value;
  if (value instanceof Uint8Array) return value;
  if (value instanceof ArrayBuffer) return new Uint8Array(value);
  // Dates, objects -> JSON / string, matching D1's coercion behaviour closely enough.
  if (value instanceof Date) return value.toISOString();
  return JSON.stringify(value);
}

let dbSingleton: D1Database | null = null;

export function getDb(): D1Database {
  if (dbSingleton) return dbSingleton;
  const url = process.env.TURSO_DATABASE_URL || process.env.LIBSQL_URL;
  const authToken = process.env.TURSO_AUTH_TOKEN || process.env.LIBSQL_AUTH_TOKEN;
  if (!url) {
    throw new Error(
      'Database is not configured. Set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN in the hosting environment.',
    );
  }
  const client = createClient({ url, authToken });
  // The adapter implements the D1 surface; assert to the ambient interface so
  // every call site keeps its original D1 typings unchanged.
  dbSingleton = new LibSqlDatabase(client) as unknown as D1Database;
  return dbSingleton;
}

/** Exposed for the three modules that previously read `env.DB`. */
export function runtimeEnv(): { DB: D1Database } {
  return { DB: getDb() };
}
