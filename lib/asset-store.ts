/**
 * Asset store adapter replacing Cloudflare R2 (env.LIBRARY_ASSETS).
 *
 * The app only uses three R2 operations:
 *   put(key, ReadableStream, { httpMetadata: { contentType } })
 *   get(key) -> { body, httpEtag, writeHttpMetadata(headers) } | null
 *
 * We keep that exact surface so app/api/library/assets/route.ts is untouched.
 *
 * Backend selection (env ASSET_STORE):
 *   - "edgeone-kv"  : EdgeOne Pages KV namespace (binary via base64). Requires KV binding.
 *   - "s3" (default): Any S3-compatible object store (COS / R2 / MinIO) reached
 *                     over a signed-fetch gateway. We use the S3 REST API with
 *                     AWS Signature V4, implemented with Web Crypto so it runs
 *                     on EdgeOne Node Functions.
 *   - "memory"      : process-local store, for local dev / build only.
 */

export type AssetObject = {
  body: ReadableStream<Uint8Array> | Uint8Array;
  httpEtag: string;
  contentType?: string;
  writeHttpMetadata: (headers: Headers) => void;
};

export interface AssetStore {
  put(key: string, body: ReadableStream | Uint8Array | ArrayBuffer | Blob, options?: { httpMetadata?: { contentType?: string } }): Promise<void>;
  get(key: string): Promise<AssetObject | null>;
  delete(key: string): Promise<void>;
}

/* ---------------- memory backend (dev/build fallback) ---------------- */
class MemoryStore implements AssetStore {
  private data = new Map<string, { bytes: Uint8Array; contentType?: string; etag: string }>();
  async put(key: string, body: ReadableStream | Uint8Array | ArrayBuffer | Blob, options?: { httpMetadata?: { contentType?: string } }) {
    const bytes = body instanceof Uint8Array ? body
      : body instanceof ArrayBuffer ? new Uint8Array(body)
      : body instanceof Blob ? new Uint8Array(await body.arrayBuffer())
      : new Uint8Array(await new Response(body as ReadableStream).arrayBuffer());
    const etag = `"${bytes.length.toString(16)}-${Date.now().toString(16)}"`;
    this.data.set(key, { bytes, contentType: options?.httpMetadata?.contentType, etag });
  }
  async get(key: string): Promise<AssetObject | null> {
    const item = this.data.get(key);
    if (!item) return null;
    return {
      body: item.bytes,
      httpEtag: item.etag,
      contentType: item.contentType,
      writeHttpMetadata: (headers) => { if (item.contentType) headers.set('content-type', item.contentType); },
    };
  }
  async delete(key: string) { this.data.delete(key); }
}

/* ---------------- S3-compatible backend ---------------- */
type S3Config = {
  endpoint: string;   // e.g. https://cos.ap-guangzhou.myqcloud.com
  bucket: string;
  region: string;
  accessKeyId: string;
  secretAccessKey: string;
  publicBaseUrl?: string;
};

function getS3Config(): S3Config | null {
  const endpoint = process.env.ASSET_S3_ENDPOINT;
  const bucket = process.env.ASSET_S3_BUCKET;
  const accessKeyId = process.env.ASSET_S3_ACCESS_KEY_ID;
  const secretAccessKey = process.env.ASSET_S3_SECRET_ACCESS_KEY;
  if (!endpoint || !bucket || !accessKeyId || !secretAccessKey) return null;
  return {
    endpoint: endpoint.replace(/\/+$/, ''),
    bucket,
    region: process.env.ASSET_S3_REGION || 'auto',
    accessKeyId,
    secretAccessKey,
    publicBaseUrl: process.env.ASSET_PUBLIC_BASE_URL,
  };
}

function hex(bytes: Uint8Array): string {
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Copy into a plain ArrayBuffer to satisfy TS 5.9's ArrayBufferLike strictness. */
function ab(bytes: Uint8Array): ArrayBuffer {
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

async function hmac(key: Uint8Array | CryptoKey, data: string, raw = false): Promise<Uint8Array> {
  const cryptoKey = key instanceof Uint8Array
    ? await crypto.subtle.importKey('raw', ab(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
    : key;
  const sig = await crypto.subtle.sign('HMAC', cryptoKey, new TextEncoder().encode(data));
  return new Uint8Array(sig);
}

async function sha256Hex(data: string | Uint8Array): Promise<string> {
  const buf = typeof data === 'string' ? new TextEncoder().encode(data) : data;
  return hex(new Uint8Array(await crypto.subtle.digest('SHA-256', ab(buf))));
}

function encodeRfc3986(s: string): string {
  return encodeURIComponent(s).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
}

async function signRequest(config: S3Config, method: string, key: string, payloadHash: string, extraHeaders: Record<string, string> = {}) {
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.slice(0, 8);
  const endpointUrl = new URL(config.endpoint);
  // COS (and most modern S3-compatible stores) forbid path-style addressing and
  // require virtual-hosted style: <bucket>.<endpoint-host>/<key>. Keep an escape
  // hatch for stores that genuinely need path-style.
  const forcePath = (process.env.ASSET_S3_FORCE_PATH_STYLE || '').toLowerCase() === 'true';
  const host = forcePath ? endpointUrl.host : `${config.bucket}.${endpointUrl.host}`;
  const encodedKey = key.split('/').map(encodeRfc3986).join('/');
  const pathKey = forcePath ? `/${config.bucket}/${encodedKey}` : `/${encodedKey}`;

  const headers: Record<string, string> = {
    host,
    'x-amz-content-sha256': payloadHash,
    'x-amz-date': amzDate,
    ...extraHeaders,
  };
  const signedHeaderNames = Object.keys(headers).sort();
  const canonicalHeaders = signedHeaderNames.map((n) => `${n}:${headers[n].trim()}\n`).join('');
  const signedHeaders = signedHeaderNames.join(';');
  const canonicalRequest = [method, pathKey, '', canonicalHeaders, signedHeaders, payloadHash].join('\n');

  const scope = `${dateStamp}/${config.region}/s3/aws4_request`;
  const stringToSign = ['AWS4-HMAC-SHA256', amzDate, scope, await sha256Hex(canonicalRequest)].join('\n');
  const kDate = await hmac(new TextEncoder().encode(`AWS4${config.secretAccessKey}`), dateStamp);
  const kRegion = await hmac(kDate, config.region);
  const kService = await hmac(kRegion, 's3');
  const kSigning = await hmac(kService, 'aws4_request');
  const signature = hex(await hmac(kSigning, stringToSign));
  headers.authorization = `AWS4-HMAC-SHA256 Credential=${config.accessKeyId}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;
  const url = `${endpointUrl.protocol}//${host}${pathKey}`;
  return { url, headers };
}

class S3Store implements AssetStore {
  constructor(private config: S3Config) {}
  async put(key: string, body: ReadableStream | Uint8Array | ArrayBuffer | Blob, options?: { httpMetadata?: { contentType?: string } }) {
    const bytes = body instanceof Uint8Array ? body
      : body instanceof ArrayBuffer ? new Uint8Array(body)
      : body instanceof Blob ? new Uint8Array(await body.arrayBuffer())
      : new Uint8Array(await new Response(body as ReadableStream).arrayBuffer());
    const payloadHash = await sha256Hex(bytes);
    const ct = options?.httpMetadata?.contentType || 'application/octet-stream';
    const { url, headers } = await signRequest(this.config, 'PUT', key, payloadHash, { 'content-type': ct });
    const res = await fetch(url, { method: 'PUT', headers, body: ab(bytes) });
    if (!res.ok) throw new Error(`Asset put failed: ${res.status} ${await res.text()}`);
  }
  async get(key: string): Promise<AssetObject | null> {
    const { url, headers } = await signRequest(this.config, 'GET', key, await sha256Hex(''));
    const res = await fetch(url, { method: 'GET', headers });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`Asset get failed: ${res.status}`);
    const bytes = new Uint8Array(await res.arrayBuffer());
    const contentType = res.headers.get('content-type') || undefined;
    const etag = res.headers.get('etag') || `"${bytes.length.toString(16)}"`;
    return {
      body: bytes,
      httpEtag: etag,
      contentType,
      writeHttpMetadata: (h) => { if (contentType) h.set('content-type', contentType); },
    };
  }
  async delete(key: string) {
    const { url, headers } = await signRequest(this.config, 'DELETE', key, await sha256Hex(''));
    const res = await fetch(url, { method: 'DELETE', headers });
    if (!res.ok && res.status !== 404) throw new Error(`Asset delete failed: ${res.status}`);
  }
}

/* ---------------- EdgeOne KV backend ---------------- */
// EdgeOne Pages KV is accessed via its REST/SDK binding. To avoid a hard
// dependency at build time we use the HTTP KV endpoint exposed to functions
// through process.env. Set ASSET_STORE=edgeone-kv plus KV_REST_API_URL/TOKEN.
class EdgeOneKvStore implements AssetStore {
  private base: string;
  private token: string;
  constructor() {
    const base = process.env.KV_REST_API_URL || process.env.EDGEONE_KV_REST_API_URL;
    const token = process.env.KV_REST_API_TOKEN || process.env.EDGEONE_KV_REST_API_TOKEN;
    if (!base || !token) throw new Error('EdgeOne KV is not configured (KV_REST_API_URL / KV_REST_API_TOKEN).');
    this.base = base.replace(/\/+$/, '');
    this.token = token;
  }
  private kvKey(key: string) { return `asset:${key}`; }
  private async kvFetch(path: string, init?: RequestInit) {
    return fetch(`${this.base}${path}`, {
      ...init,
      headers: { authorization: `Bearer ${this.token}`, ...(init?.headers || {}) },
    });
  }
  async put(key: string, body: ReadableStream | Uint8Array | ArrayBuffer | Blob, options?: { httpMetadata?: { contentType?: string } }) {
    const bytes = body instanceof Uint8Array ? body
      : body instanceof ArrayBuffer ? new Uint8Array(body)
      : body instanceof Blob ? new Uint8Array(await body.arrayBuffer())
      : new Uint8Array(await new Response(body as ReadableStream).arrayBuffer());
    const payload = JSON.stringify({
      bytes: Array.from(bytes),
      contentType: options?.httpMetadata?.contentType || 'application/octet-stream',
    });
    const res = await this.kvFetch(`/set/${encodeURIComponent(this.kvKey(key))}`, { method: 'POST', body: payload });
    if (!res.ok) throw new Error(`KV put failed: ${res.status}`);
  }
  async get(key: string): Promise<AssetObject | null> {
    const res = await this.kvFetch(`/get/${encodeURIComponent(this.kvKey(key))}`);
    if (!res.ok) throw new Error(`KV get failed: ${res.status}`);
    const json = await res.json().catch(() => null) as { result?: string | null } | null;
    if (!json?.result) return null;
    const parsed = JSON.parse(json.result) as { bytes: number[]; contentType: string };
    const bytes = new Uint8Array(parsed.bytes);
    const contentType = parsed.contentType;
    const etag = `"${bytes.length.toString(16)}"`;
    return {
      body: bytes,
      httpEtag: etag,
      contentType,
      writeHttpMetadata: (h) => { if (contentType) h.set('content-type', contentType); },
    };
  }
  async delete(key: string) { await this.kvFetch(`/del/${encodeURIComponent(this.kvKey(key))}`); }
}

export function createAssetStore(): AssetStore {
  const kind = (process.env.ASSET_STORE || 's3').toLowerCase();
  if (kind === 'memory') return new MemoryStore();
  if (kind === 'edgeone-kv') return new EdgeOneKvStore();
  const s3 = getS3Config();
  if (s3) return new S3Store(s3);
  // Build / local dev without credentials: fall back to memory so imports and
  // type-checks succeed. Production must set ASSET_STORE + credentials.
  return new MemoryStore();
}
