import { libraryAssets } from '@/lib/library-db';
import { requireInternalAdmin, requireInternalUser } from '@/lib/internal-auth';

export async function GET(request: Request) {
  const auth = await requireInternalUser(request);
  if (auth.response) return auth.response;
  const key = new URL(request.url).searchParams.get('key');
  if (!key) return new Response('Missing key', { status: 400 });
  const object = await libraryAssets().get(key);
  if (!object) return new Response('Not found', { status: 404 });
  const headers = new Headers();
  object.writeHttpMetadata(headers); headers.set('etag', object.httpEtag); headers.set('cache-control', 'private, max-age=3600');
  const body = object.body instanceof Uint8Array
    ? object.body.buffer.slice(object.body.byteOffset, object.body.byteOffset + object.body.byteLength) as ArrayBuffer
    : object.body;
  return new Response(body, { headers });
}

export async function POST(request: Request) {
  const auth = await requireInternalAdmin(request);
  if (auth.response) return auth.response;
  const form = await request.formData(), file = form.get('file');
  if (!(file instanceof File)) return Response.json({ error: '请选择参考图片。' }, { status: 400 });
  if (!file.type.startsWith('image/') || file.size > 10 * 1024 * 1024) return Response.json({ error: '仅支持 10MB 以内的图片。' }, { status: 400 });
  const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, '-').slice(-80) || 'reference.png';
  const key = `design-library/${new Date().toISOString().slice(0, 10)}/${crypto.randomUUID()}-${safe}`;
  await libraryAssets().put(key, file.stream(), { httpMetadata: { contentType: file.type } });
  return Response.json({ key, url: `/api/library/assets?key=${encodeURIComponent(key)}` });
}
