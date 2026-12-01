// Temporary deployment diagnostic. Reports only whether env vars are present
// (never their values) plus a live DB probe, so we can tell apart an
// environment-injection problem from a bad credential/value problem.
export const dynamic = 'force-dynamic';

export async function GET() {
  const envStatus: Record<string, boolean | string | null> = {
    TURSO_DATABASE_URL: Boolean(process.env.TURSO_DATABASE_URL),
    TURSO_AUTH_TOKEN: Boolean(process.env.TURSO_AUTH_TOKEN),
    ASSET_STORE: process.env.ASSET_STORE || null,
    ASSET_S3_BUCKET: Boolean(process.env.ASSET_S3_BUCKET),
    ASSET_S3_ACCESS_KEY_ID: Boolean(process.env.ASSET_S3_ACCESS_KEY_ID),
    ASSET_S3_SECRET_ACCESS_KEY: Boolean(process.env.ASSET_S3_SECRET_ACCESS_KEY),
    OPENAI_BASE_URL: Boolean(process.env.OPENAI_BASE_URL),
    OPENAI_API_KEY: Boolean(process.env.OPENAI_API_KEY),
    OPENAI_IMAGE_MODEL: process.env.OPENAI_IMAGE_MODEL || null,
  };

  let db = 'not-checked';
  try {
    const { getDb } = await import('@/lib/runtime');
    const row = await getDb().prepare('SELECT 1 AS ok').first<{ ok: number }>();
    db = row && Number(row.ok) === 1 ? 'ok' : 'unexpected-result';
  } catch (error) {
    db = 'error: ' + (error instanceof Error ? error.message : String(error));
  }

  return Response.json({ envStatus, db });
}
