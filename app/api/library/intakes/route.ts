import { libraryAssets, libraryDb } from '@/lib/library-db';
import { requireInternalAdmin } from '@/lib/internal-auth';

const MAX_IMAGES = 5;
const MAX_FILE_SIZE = 10 * 1024 * 1024;

function imageFiles(form: FormData, field: string) {
  return form
    .getAll(field)
    .filter((item): item is File => item instanceof File && item.size > 0)
    .slice(0, MAX_IMAGES);
}

async function storeImages(files: File[], intakeId: string, kind: string) {
  const keys: string[] = [];
  for (const file of files) {
    if (!file.type.startsWith('image/') || file.size > MAX_FILE_SIZE)
      throw new Error('照片必须是 10MB 以内的图片文件。');
    const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, '-').slice(-80) || 'reference.png';
    const key = `design-library-intakes/${intakeId}/${kind}/${crypto.randomUUID()}-${safe}`;
    await libraryAssets().put(key, file.stream(), {
      httpMetadata: { contentType: file.type },
    });
    keys.push(key);
  }
  return keys;
}

export async function POST(request: Request) {
  const auth = await requireInternalAdmin(request);
  if (auth.response) return auth.response;
  const form = await request.formData();
  const mode = String(form.get('mode') || 'paired');
  const name = String(form.get('name') || '').trim().slice(0, 100);
  const note = String(form.get('note') || '').trim().slice(0, 1000);
  const originals = imageFiles(form, 'originals');
  const designs = imageFiles(form, 'designs');
  if (!name)
    return Response.json({ error: '请填写参考组名称。' }, { status: 400 });
  if (!designs.length)
    return Response.json({ error: mode === 'design_only' ? '请至少上传 1 张跨品类灵感照片。' : '请至少上传 1 张设计成品照片。' }, { status: 400 });
  if (mode === 'paired' && !originals.length)
    return Response.json({ error: '标准入库需要至少 1 张原鞋照片。' }, { status: 400 });
  if (!['paired', 'design_only'].includes(mode))
    return Response.json({ error: '照片入库模式不正确。' }, { status: 400 });

  const intakeId = crypto.randomUUID();
  const entryId = `intake-${intakeId}`;
  const now = new Date().toISOString();
  const originalKeys: string[] = [];
  const designKeys: string[] = [];
  try {
    originalKeys.push(...(await storeImages(originals, intakeId, 'original')));
    designKeys.push(...(await storeImages(designs, intakeId, 'design')));
    const modeLabel = mode === 'paired' ? '原鞋＋设计成品标准入库' : '跨品类单组灵感入库';
    const summary = `${modeLabel}；原鞋 ${originals.length} 张，${mode === 'paired' ? '设计成品' : '灵感参考'} ${designs.length} 张。当前等待自动解构颜色比例、来源类别、表达、鞋面转译、制作约束与不可复用元素。${note ? `补充说明：${note}` : ''}`;
    await libraryDb().batch([
      libraryDb()
        .prepare(
          `INSERT INTO design_reference_intakes (id,entry_id,name,mode,status,original_keys,design_keys,source_note,created_at,updated_at)
           VALUES (?,?,?,?,?,?,?,?,?,?)`,
        )
        .bind(
          intakeId,
          entryId,
          name,
          mode,
          'pending_analysis',
          JSON.stringify(originalKeys),
          JSON.stringify(designKeys),
          note,
          now,
          now,
        ),
      libraryDb()
        .prepare(
          `INSERT INTO design_library_entries (id,name,category,source_type,status,summary,emotion,palette,composition,techniques,culture_elements,material_fit,creative_risk,trend_score,source_url,image_key,observed_at,created_at,updated_at)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        )
        .bind(
          entryId,
          name,
          'historical',
          'photo_intake',
          'draft',
          summary,
          '[]',
          '[]',
          '等待照片差异分析',
          '[]',
          '[]',
          '[]',
          mode === 'paired' ? 0.25 : 0.55,
          0,
          null,
          designKeys[0],
          now.slice(0, 10),
          now,
          now,
        ),
    ]);
    return Response.json({ ok: true, intakeId, entryId });
  } catch (error) {
    await Promise.all(
      [...originalKeys, ...designKeys].map((key) => libraryAssets().delete(key)),
    );
    return Response.json(
      { error: error instanceof Error ? error.message : '照片入库失败。' },
      { status: 500 },
    );
  }
}
