import test from 'node:test';
import assert from 'node:assert/strict';
import {encodePartMask} from '../lib/part-mask.ts';
import {createRouteFixture, makeOriginals, modules, workflow} from './helpers/design-workflow-fixture.mjs';
import {executeViewRequest} from './helpers/view-request-fixture.mjs';

const width = 40;
const height = 30;
const warning = '可能合并围条和接地底齿，请按真实分界核对';

function maskForRect(x0, y0, x1, y1) {
  const pixels = Uint8Array.from({length: width * height}, (_, index) => {
    const x = index % width;
    const y = Math.floor(index / width);
    return x >= x0 && x < x1 && y >= y0 && y < y1 ? 1 : 0;
  });
  return encodePartMask(pixels, width, height);
}

function confirmedPart(id, name, surface, material, mask, regionLabel) {
  return {id, name, surface, material, mask, regionLabel, kind: 'surface', points: [],
    confirmed: true, selected: true, candidate: false, designMode: 'linked'};
}

async function masterOptions(numberedRevision) {
  const originals = makeOriginals();
  const sourceHash = await modules.analysisSha256(await originals[0].file.arrayBuffer());
  const originalPartMap = {
    version: 2, flow: 'drawn-regions-v4127', sourceHash, width, height, viewId: 'left_outer',
    parts: [
      confirmedPart('upper-suede', '连续麂皮鞋面', 'midfoot', 'suede', maskForRect(2, 6, 36, 18), '1'),
      confirmedPart('foam-wall', '非接地泡棉中底', 'sidewall', 'foam', maskForRect(2, 22, 38, 28), '2'),
    ],
  };
  return {numberedRevision, count: 1, seed: 184, originals, originalPartMap, materials: [], surfaces: [],
    uiDefaults: true, automaticDesignMix: false, intent: '【构图参考:free】'};
}

async function successfulMaster(numberedRevision) {
  const result = await workflow(await masterOptions(numberedRevision));
  assert.equal(result.calls.length, 1, result.messages.join('\n'));
  const [call] = result.calls;
  assert.equal(call.prepareStatus, 200, JSON.stringify(call.prepared));
  assert.equal(call.relayStatus, 200);
  assert.equal(call.prompt, call.outboundPrompt);
  return call;
}

function sendMaster(route, call, transport, fields = {}) {
  const body = new FormData();
  const payload = {...call.fields, ...fields, transport, imageCount: String(call.files.length),
    relayBaseUrl: 'https://fixture.invalid/v1', relayApiKey: 'fixture'};
  for (const [key, value] of Object.entries(payload)) {
    if (value !== undefined) body.append(key, String(value));
  }
  for (const file of call.files) body.append('images', file);
  return route.POST(new Request('https://fixture.invalid/api/design', {method: 'POST', body}));
}

test('V4.143 sends the same two confirmed suede and foam tasks through both transports under R16', async () => {
  const call = await successfulMaster(143);
  assert.equal(call.fields.clientBuild, 'V4.143');
  assert.match(call.prompt, /^LOCKED_RULEBOOK R16\n/);
  assert.deepEqual(JSON.parse(call.fields.partMaterialPlan).map(({surface, material, capability}) =>
    [surface, material, capability]), [['midfoot', 'suede', 'limited'], ['sidewall', 'foam', 'solid']]);
  assert.deepEqual(JSON.parse(call.fields.partExecutionPlan).regions.map(({partId, material, geometry}) =>
    [partId, material, geometry.area]), [['upper-suede', 'suede', 408], ['foam-wall', 'foam', 216]]);
  assert.match(call.prompt, /仅本区采用稀疏低覆盖表面工艺/);
  assert.match(call.prompt, /PIXEL_PART_EDIT_MASK_V1/);
  assert.ok(call.fields.styleDirective.length <= 5900);
  assert.equal(call.networkRequests.length, 1);
});

test('a frozen V4.142 master retry still sends R15 and its original material tasks', async () => {
  const frozen = await successfulMaster(142);
  assert.equal(frozen.fields.clientBuild, 'V4.142');
  const route = createRouteFixture();
  const retry = {masterRequestKind: 'saved-retry'};
  const direct = await sendMaster(route, frozen, 'prepare-direct', retry);
  assert.equal(direct.status, 200, await direct.clone().text());
  const {prompt} = await direct.json();
  assert.match(prompt, /^LOCKED_RULEBOOK R15\n/);
  assert.equal(prompt, frozen.prompt);
  assert.equal(route.outbound.length, 0);
  const relay = await sendMaster(route, frozen, 'relay', retry);
  assert.equal(relay.status, 200, await relay.clone().text());
  assert.match(await relay.text(), /"type":"result"/);
  assert.equal(route.outbound.length, 1);
  assert.equal(route.outbound[0].prompt, prompt);
});

test('selected and confirmed flags on an unresolved bottom range cannot send a master request', async () => {
  const options = await masterOptions(143);
  options.originalPartMap.parts[1].boundaryWarning = warning;
  const stopped = await workflow(options);
  assert.equal(stopped.calls.length, 0);
  assert.match(stopped.messages.join('\n'), /先拆分或修边/);

  const call = await successfulMaster(143);
  const forgedMap = JSON.parse(call.fields.originalPartMap);
  assert.equal(forgedMap.flow, 'drawn-regions-v4127');
  forgedMap.parts[1].boundaryWarning = warning;
  for (const clientBuild of ['V4.143', 'V4.142']) {
    for (const transport of ['prepare-direct', 'relay']) {
      const route = createRouteFixture();
      const response = await sendMaster(route, call, transport, {
        clientBuild,
        originalPartMap: JSON.stringify(forgedMap),
      });
      assert.equal(response.status, 400, `${clientBuild} ${transport}`);
      assert.match((await response.json()).error, /先拆分或修边/);
      assert.equal(route.outbound.length, 0);
    }
  }
});

test('V4.143 five-view transfer keeps both inner-side modes and excludes master-only attachments', async () => {
  for (const inner of ['end_wrap_only', 'mirror_outer']) {
    for (const target of ['left_outer', 'left_inner', 'pair_heels', 'pair_45', 'pair_top']) {
      const view = await executeViewRequest({target, inner, fields: {clientBuild: 'V4.143', protectedBoundaryVersion: 'R4'}});
      assert.match(view.prompt, /^LOCKED_RULEBOOK R16\n/);
      assert.match(view.prompt, /FIVE-VIEW TRANSFER CONTRACT/);
      assert.ok(!view.roles.includes('DESIGN_REFERENCE') && !view.roles.includes('TARGET_PART_MAP'));
      assert.ok(view.prompt.length < 14000);
    }
  }
  const frozen = await executeViewRequest({target: 'left_inner', fields: {clientBuild: 'V4.142', protectedBoundaryVersion: 'R4'}});
  assert.match(frozen.prompt, /^LOCKED_RULEBOOK R15\n/);
});
