import { getInternalUser, internalDb } from '@/lib/internal-auth';
import { requireSiteUser } from '@/lib/site-auth';

export async function GET(request: Request) {
  const outer = requireSiteUser(request);
  if (outer.response) return outer.response;
  const user = await getInternalUser(request);
  const count = await internalDb()
    .prepare('SELECT COUNT(*) AS count FROM internal_users')
    .first<{ count: number }>();
  return Response.json({
    user,
    setupRequired: Number(count?.count || 0) === 0,
    outerEmail: outer.user.email,
  });
}
