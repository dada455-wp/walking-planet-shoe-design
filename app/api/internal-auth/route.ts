import {
  createSession,
  deleteSession,
  digest,
  getInternalUser,
  hashPassword,
  internalDb,
  publicUser,
  validUsername,
  verifyPassword,
} from '@/lib/internal-auth';
import { requireSiteAdmin, requireSiteUser } from '@/lib/site-auth';

function usernameOf(value: unknown) {
  return String(value || '').trim().toLowerCase();
}

function bad(error: string, status = 400) {
  return Response.json({ error }, { status });
}

export async function GET(request: Request) {
  const outer = requireSiteUser(request);
  if (outer.response) return outer.response;
  const user = await getInternalUser(request);
  const count = await internalDb()
    .prepare('SELECT COUNT(*) AS count FROM internal_users')
    .first<{ count: number }>();
  return Response.json({ user, setupRequired: Number(count?.count || 0) === 0 });
}

export async function POST(request: Request) {
  const outer = requireSiteUser(request);
  if (outer.response) return outer.response;
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const action = String(body.action || 'login');

  if (action === 'logout') {
    const cookie = await deleteSession(request);
    return Response.json({ ok: true }, { headers: { 'Set-Cookie': cookie } });
  }

  if (action === 'setup') {
    const outerAdmin = requireSiteAdmin(request);
    if (outerAdmin.response) return outerAdmin.response;
    const count = await internalDb()
      .prepare('SELECT COUNT(*) AS count FROM internal_users')
      .first<{ count: number }>();
    if (Number(count?.count || 0) > 0) return bad('管理员已经建立，请直接登录。', 409);
    const username = usernameOf(body.username || 'xzxq1');
    const displayName = String(body.displayName || username).trim().slice(0, 40);
    const password = String(body.password || '');
    if (!validUsername(username)) return bad('登录名需为 3–32 位字母、数字、下划线或短横线。');
    if (password.length < 6) return bad('密码至少需要 6 位。');
    const userId = crypto.randomUUID();
    const passwordData = await hashPassword(password);
    const now = new Date().toISOString();
    await internalDb()
      .prepare(
        `INSERT INTO internal_users (id,username,display_name,role,password_hash,password_salt,status,created_at,updated_at)
         VALUES (?,?,?,?,?,?,?,?,?)`,
      )
      .bind(userId, username, displayName || username, 'admin', passwordData.hash, passwordData.salt, 'active', now, now)
      .run();
    const cookie = await createSession(userId);
    return Response.json(
      { user: { id: userId, username, displayName: displayName || username, role: 'admin' } },
      { headers: { 'Set-Cookie': cookie } },
    );
  }

  if (action === 'register') {
    const username = usernameOf(body.username);
    const displayName = String(body.displayName || username).trim().slice(0, 40);
    const password = String(body.password || '');
    const code = String(body.inviteCode || '').trim().toUpperCase();
    if (!validUsername(username)) return bad('登录名需为 3–32 位字母、数字、下划线或短横线。');
    if (password.length < 6) return bad('密码至少需要 6 位。');
    if (!code) return bad('请输入管理员提供的邀请码。');
    const invite = await internalDb()
      .prepare('SELECT id, role, max_uses, used_count, expires_at FROM internal_invites WHERE code_hash = ? LIMIT 1')
      .bind(await digest(code))
      .first<Record<string, unknown>>();
    if (!invite || String(invite.expires_at) <= new Date().toISOString() || Number(invite.used_count) >= Number(invite.max_uses))
      return bad('邀请码无效、已使用或已过期。');
    const userCount = await internalDb()
      .prepare("SELECT COUNT(*) AS count FROM internal_users WHERE status = 'active'")
      .first<{ count: number }>();
    if (Number(userCount?.count || 0) >= 10)
      return bad('内部账号已达到 10 人上限，请先停用不再使用的账号。', 409);
    const userId = crypto.randomUUID();
    const passwordData = await hashPassword(password);
    const now = new Date().toISOString();
    try {
      await internalDb().batch([
        internalDb()
          .prepare(
            `INSERT INTO internal_users (id,username,display_name,role,password_hash,password_salt,status,created_at,updated_at)
             VALUES (?,?,?,?,?,?,?,?,?)`,
          )
          .bind(userId, username, displayName || username, String(invite.role) === 'admin' ? 'admin' : 'designer', passwordData.hash, passwordData.salt, 'active', now, now),
        internalDb()
          .prepare('UPDATE internal_invites SET used_count = used_count + 1 WHERE id = ? AND used_count < max_uses')
          .bind(String(invite.id)),
      ]);
    } catch {
      return bad('该登录名已存在，请换一个名称。', 409);
    }
    const cookie = await createSession(userId);
    return Response.json(
      { user: { id: userId, username, displayName: displayName || username, role: String(invite.role) === 'admin' ? 'admin' : 'designer' } },
      { headers: { 'Set-Cookie': cookie } },
    );
  }

  const username = usernameOf(body.username);
  const password = String(body.password || '');
  const row = await internalDb()
    .prepare(
      `SELECT id, username, display_name, role, password_hash, password_salt
       FROM internal_users WHERE username = ? AND status = 'active' LIMIT 1`,
    )
    .bind(username)
    .first<Record<string, unknown>>();
  if (!row || !(await verifyPassword(password, String(row.password_salt), String(row.password_hash))))
    return bad('登录名或密码不正确。', 401);
  const now = new Date().toISOString();
  await internalDb()
    .prepare('UPDATE internal_users SET last_login_at = ?, updated_at = ? WHERE id = ?')
    .bind(now, now, String(row.id))
    .run();
  const cookie = await createSession(String(row.id));
  return Response.json({ user: publicUser(row) }, { headers: { 'Set-Cookie': cookie } });
}
