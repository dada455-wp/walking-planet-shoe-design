import assert from 'node:assert/strict';
import { createRouteFixture, makeOriginals, modules } from './design-workflow-fixture.mjs';

// Real planning + POST for both transports. Synthetic bytes, no image-model call.
export async function executeViewRequest({ mode = 'view', target = 'pair_45', inner = 'end_wrap_only', detail = true, fields = {} } = {}) {
  const originals = makeOriginals();
  const master = new File(['approved outer state'], 'master.png', { type: 'image/png' });
  const current = new File(['current selected state'], 'current.png', { type: 'image/png' });
  const innerFile = new File(['approved inner state'], 'designed-inner.png', { type: 'image/png' });
  const plan = modules.planDesignImages(mode, originals, master, current, target,
    ['pair_heels', 'pair_45', 'pair_top'].includes(target) ? innerFile : undefined);
  const roles = JSON.parse(plan.fields.imageRoles);
  const files = [...plan.files];
  if (detail && mode!=='restore_protected') {
    roles.push(modules.ORIGINAL_DETAIL_BOARD_ROLE);
    files.push(new File(['target original detail crops'], 'detail-board.png', { type: 'image/png' }));
  }
  const route = createRouteFixture();
  const body = (transport) => {
    const form = new FormData();
    Object.entries({ ...plan.fields, mode, ...(mode==='restore_protected'?{clientBuild:'V4.103',protectedRestoreFormat:modules.AUTOMATIC_PROTECTED_RESTORE_FORMAT}:{}), targetView: target, imageRoles: JSON.stringify(roles), transport, imageCount: String(files.length),
      innerDesignMode: inner, designSurfaceSelection: '["midfoot","heel"]', logoTreatment: 'original', laceTreatment: 'original',
      instruction: mode === 'view' ? '' : '只修复所选局部，其余保持',
      relayBaseUrl: 'https://fixture.invalid/v1', relayApiKey: 'fixture', ...fields }).forEach(([k, v]) => form.append(k, String(v)));
    files.forEach(file => form.append('images', file));
    return new Request('https://fixture.invalid/api/design', { method: 'POST', body: form });
  };
  const preparedResponse = await route.POST(body('prepare-direct'));
  assert.equal(preparedResponse.status, 200, await preparedResponse.clone().text());
  const prepared = await preparedResponse.json();
  assert.equal(route.outbound.length, 0);
  const relayed = await route.POST(body('relay'));
  assert.equal(relayed.status, 200);
  const records = await relayed.text();
  assert.match(records, /"type":"result"/);
  assert.equal(route.outbound.length, 1);
  const outbound = route.outbound[0].body;
  assert.equal(outbound.get('prompt'), prepared.prompt);
  const actualFiles = outbound.getAll('image[]');
  assert.deepEqual(actualFiles.map(file => file.name), files.map(file => file.name));
  for (let i = 0; i < files.length; i++) assert.equal(await actualFiles[i].text(), await files[i].text());
  return { prompt: prepared.prompt, files: actualFiles, roles, plan, prepared, outbound };
}
