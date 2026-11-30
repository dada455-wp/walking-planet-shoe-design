/**
 * Outer identity layer.
 *
 * In the original ChatGPT Sites deployment, the host injected trusted
 * `oai-authenticated-*` headers and this module mapped them to a SiteUser.
 * On a standalone EdgeOne deployment those headers do not exist.
 *
 * Security model for the standalone site:
 *   - The outer layer is a no-op "trusted" identity (there is no upstream
 *     gateway to authenticate against).
 *   - The real security boundary is the internal account cookie session in
 *     `lib/internal-auth.ts` (PBKDF2 password + random session token stored in
 *     DB, 30-day HttpOnly cookie). Every data/action route already calls
 *     requireInternalUser / requireInternalAdmin.
 *
 * This keeps all call sites unchanged while removing the ChatGPT dependency.
 */
export type SiteRole = 'admin' | 'designer';

export type SiteUser = {
  id: string;
  email: string;
  name: string;
  role: SiteRole;
};

const STANDALONE_USER: SiteUser = {
  id: 'standalone',
  email: 'standalone@local',
  name: 'Standalone',
  role: 'admin',
};

export function getSiteUser(_request: Request): SiteUser | null {
  return STANDALONE_USER;
}

export function requireSiteUser(_request: Request) {
  return { user: STANDALONE_USER, response: null } as const;
}

export function requireSiteAdmin(request: Request) {
  return requireSiteUser(request);
}
