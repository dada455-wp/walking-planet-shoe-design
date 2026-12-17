import { requireInternalUser } from '@/lib/internal-auth';

// Retain a no-charge response for pages opened before the single-model update.
export async function GET(request: Request) {
  const auth = await requireInternalUser(request); if (auth.response) return auth.response;
  return Response.json({ configured: false, enabled: false });
}
export async function POST(request: Request) {
  const auth = await requireInternalUser(request); if (auth.response) return auth.response;
  return Response.json({ error: '独立看图分析已停用，请刷新网站后直接开始设计；本次未调用分析或生图服务。' }, { status: 410 });
}
