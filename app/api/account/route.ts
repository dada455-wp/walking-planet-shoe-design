import { requireSiteUser } from '@/lib/site-auth';

export async function GET(request: Request) {
  const auth = requireSiteUser(request);
  if (auth.response) return auth.response;
  return Response.json({ user: auth.user });
}
