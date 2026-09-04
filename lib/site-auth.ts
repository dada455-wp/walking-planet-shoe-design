export type SiteRole = 'admin' | 'designer';

export type SiteUser = {
  id: string;
  email: string;
  name: string;
  role: SiteRole;
};

function normalizedEmails(value: string | undefined) {
  return new Set(
    String(value || '')
      .split(/[,;\n]/)
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean),
  );
}

function displayName(request: Request, email: string) {
  const encoded = request.headers.get('oai-authenticated-user-full-name');
  const encoding = request.headers.get(
    'oai-authenticated-user-full-name-encoding',
  );
  if (encoded && encoding === 'percent-encoded-utf-8') {
    try {
      return decodeURIComponent(encoded);
    } catch {
      // Fall back to email when the optional display name is malformed.
    }
  }
  return email;
}

export function getSiteUser(request: Request): SiteUser | null {
  const id = request.headers.get('oai-authenticated-user-id')?.trim();
  const email = request.headers
    .get('oai-authenticated-user-email')
    ?.trim()
    .toLowerCase();
  if (!id || !email) return null;
  const admins = normalizedEmails(process.env.SITE_ADMIN_EMAILS);
  return {
    id,
    email,
    name: displayName(request, email),
    role: admins.has(email) ? 'admin' : 'designer',
  };
}

export function requireSiteUser(request: Request) {
  const user = getSiteUser(request);
  if (!user)
    return {
      user: null,
      response: Response.json(
        { error: '请先使用已授权的 ChatGPT 账号登录。' },
        { status: 401 },
      ),
    } as const;
  return { user, response: null } as const;
}

export function requireSiteAdmin(request: Request) {
  const auth = requireSiteUser(request);
  if (!auth.user) return auth;
  if (auth.user.role !== 'admin')
    return {
      user: auth.user,
      response: Response.json(
        { error: '当前账号没有设计库管理权限。' },
        { status: 403 },
      ),
    } as const;
  return { user: auth.user, response: null } as const;
}
