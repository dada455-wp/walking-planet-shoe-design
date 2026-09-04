import { env } from 'cloudflare:workers';
import { requireSiteUser } from '@/lib/site-auth';

type RuntimeEnv = { DB: D1Database };
export type InternalRole = 'admin' | 'designer';
export type InternalUser = {
  id: string;
  username: string;
  displayName: string;
  role: InternalRole;
};

const COOKIE_NAME = 'walking_planet_session';
const SESSION_DAYS = 30;

function db() {
  return (env as unknown as RuntimeEnv).DB;
}

function bytesToBase64(bytes: Uint8Array) {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function randomToken(size = 32) {
  const bytes = new Uint8Array(size);
  crypto.getRandomValues(bytes);
  return bytesToBase64(bytes)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

export async function digest(value: string) {
  const encoded = new TextEncoder().encode(value);
  const result = await crypto.subtle.digest('SHA-256', encoded);
  return bytesToBase64(new Uint8Array(result));
}

export async function hashPassword(password: string, salt?: string) {
  const passwordSalt = salt || randomToken(18);
  const material = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt: new TextEncoder().encode(passwordSalt),
      iterations: 120_000,
    },
    material,
    256,
  );
  return { hash: bytesToBase64(new Uint8Array(bits)), salt: passwordSalt };
}

export async function verifyPassword(password: string, salt: string, expected: string) {
  const result = await hashPassword(password, salt);
  if (result.hash.length !== expected.length) return false;
  let mismatch = 0;
  for (let i = 0; i < expected.length; i += 1)
    mismatch |= result.hash.charCodeAt(i) ^ expected.charCodeAt(i);
  return mismatch === 0;
}

function cookieValue(request: Request) {
  const cookies = request.headers.get('cookie') || '';
  const item = cookies
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${COOKIE_NAME}=`));
  return item ? decodeURIComponent(item.slice(COOKIE_NAME.length + 1)) : '';
}

export async function getInternalUser(request: Request): Promise<InternalUser | null> {
  const outer = requireSiteUser(request);
  if (!outer.user) return null;
  const token = cookieValue(request);
  if (!token) return null;
  const row = await db()
    .prepare(
      `SELECT u.id, u.username, u.display_name, u.role
       FROM internal_sessions s
       JOIN internal_users u ON u.id = s.user_id
       WHERE s.token_hash = ? AND s.expires_at > ? AND u.status = 'active'
       LIMIT 1`,
    )
    .bind(await digest(token), new Date().toISOString())
    .first<Record<string, unknown>>();
  if (!row) return null;
  return publicUser(row);
}

export async function requireInternalUser(request: Request) {
  const outer = requireSiteUser(request);
  if (outer.response) return { user: null, response: outer.response } as const;
  const user = await getInternalUser(request);
  if (!user)
    return {
      user: null,
      response: Response.json({ error: '请先登录网站内部账号。' }, { status: 401 }),
    } as const;
  return { user, response: null } as const;
}

export async function requireInternalAdmin(request: Request) {
  const auth = await requireInternalUser(request);
  if (!auth.user) return auth;
  if (auth.user.role !== 'admin')
    return {
      user: auth.user,
      response: Response.json({ error: '当前账号没有管理员权限。' }, { status: 403 }),
    } as const;
  return { user: auth.user, response: null } as const;
}

export async function createSession(userId: string) {
  const token = randomToken(32);
  const now = new Date();
  const expires = new Date(now.getTime() + SESSION_DAYS * 86400_000);
  await db()
    .prepare(
      'INSERT INTO internal_sessions (id,user_id,token_hash,expires_at,created_at) VALUES (?,?,?,?,?)',
    )
    .bind(crypto.randomUUID(), userId, await digest(token), expires.toISOString(), now.toISOString())
    .run();
  return `${COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}`;
}

export async function deleteSession(request: Request) {
  const token = cookieValue(request);
  if (token)
    await db()
      .prepare('DELETE FROM internal_sessions WHERE token_hash = ?')
      .bind(await digest(token))
      .run();
  return `${COOKIE_NAME}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
}

export function internalDb() {
  return db();
}

export function publicUser(row: Record<string, unknown>): InternalUser {
  return {
    id: String(row.id),
    username: String(row.username),
    displayName: String(row.display_name),
    role: String(row.role) === 'admin' ? 'admin' : 'designer',
  };
}

export function validUsername(value: string) {
  return /^[a-zA-Z0-9_-]{3,32}$/.test(value);
}
