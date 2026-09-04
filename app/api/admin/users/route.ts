import {
  digest,
  hashPassword,
  internalDb,
  requireInternalAdmin,
  validUsername,
} from '@/lib/internal-auth';

function createInviteCode() {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  const value = Array.from(bytes, (byte) => byte.toString(36).padStart(2, '0')).join('').toUpperCase();
  return `XZ-${value.slice(0, 4)}-${value.slice(4, 8)}-${value.slice(8, 12)}`;
}

export async function GET(request: Request) {
  const auth = await requireInternalAdmin(request);
  if (auth.response) return auth.response;
  const users = await internalDb()
    .prepare('SELECT id, username, display_name, role, status, created_at, last_login_at FROM internal_users ORDER BY created_at ASC')
    .all<Record<string, unknown>>();
  const invites = await internalDb()
    .prepare('SELECT id, role, max_uses, used_count, expires_at, created_at FROM internal_invites WHERE used_count < max_uses AND expires_at > ? ORDER BY created_at DESC')
    .bind(new Date().toISOString())
    .all<Record<string, unknown>>();
  return Response.json({ users: users.results, invites: invites.results });
}

export async function POST(request: Request) {
  const auth = await requireInternalAdmin(request);
  if (auth.response) return auth.response;
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const count = await internalDb()
    .prepare("SELECT COUNT(*) AS count FROM internal_users WHERE status = 'active'")
    .first<{ count: number }>();
  if (Number(count?.count || 0) >= 10)
    return Response.json({ error: '内部账号已达到 10 人上限。' }, { status: 409 });
  const role = String(body.role) === 'admin' ? 'admin' : 'designer';
  const code = createInviteCode();
  const now = new Date();
  const expires = new Date(now.getTime() + 30 * 86400_000);
  await internalDb()
    .prepare('INSERT INTO internal_invites (id,code_hash,role,created_by,max_uses,used_count,expires_at,created_at) VALUES (?,?,?,?,?,?,?,?)')
    .bind(crypto.randomUUID(), await digest(code), role, auth.user.id, 1, 0, expires.toISOString(), now.toISOString())
    .run();
  return Response.json({ code, role, expiresAt: expires.toISOString() });
}

export async function PATCH(request: Request) {
  const auth = await requireInternalAdmin(request);
  if (auth.response) return auth.response;
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const id = String(body.id || '');
  const action = String(body.action || '');
  if (!id) return Response.json({ error: '缺少用户。' }, { status: 400 });
  const now = new Date().toISOString();
  if (action === 'reset_password') {
    const password = String(body.password || '');
    if (password.length < 6) return Response.json({ error: '新密码至少需要 6 位。' }, { status: 400 });
    const data = await hashPassword(password);
    await internalDb().batch([
      internalDb().prepare('UPDATE internal_users SET password_hash = ?, password_salt = ?, updated_at = ? WHERE id = ?').bind(data.hash, data.salt, now, id),
      internalDb().prepare('DELETE FROM internal_sessions WHERE user_id = ?').bind(id),
    ]);
    return Response.json({ ok: true });
  }
  if (action === 'status') {
    if (id === auth.user.id) return Response.json({ error: '不能停用当前管理员账号。' }, { status: 400 });
    const status = String(body.status) === 'disabled' ? 'disabled' : 'active';
    await internalDb().batch([
      internalDb().prepare('UPDATE internal_users SET status = ?, updated_at = ? WHERE id = ?').bind(status, now, id),
      ...(status === 'disabled' ? [internalDb().prepare('DELETE FROM internal_sessions WHERE user_id = ?').bind(id)] : []),
    ]);
    return Response.json({ ok: true });
  }
  if (action === 'profile') {
    const username = String(body.username || '').trim().toLowerCase();
    const displayName = String(body.displayName || username).trim().slice(0, 40);
    const role = String(body.role) === 'admin' ? 'admin' : 'designer';
    if (!validUsername(username)) return Response.json({ error: '登录名格式不正确。' }, { status: 400 });
    try {
      await internalDb().prepare('UPDATE internal_users SET username = ?, display_name = ?, role = ?, updated_at = ? WHERE id = ?').bind(username, displayName || username, role, now, id).run();
    } catch {
      return Response.json({ error: '该登录名已存在。' }, { status: 409 });
    }
    return Response.json({ ok: true });
  }
  return Response.json({ error: '未知操作。' }, { status: 400 });
}
