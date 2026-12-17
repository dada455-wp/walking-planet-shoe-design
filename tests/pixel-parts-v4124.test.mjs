import test from 'node:test';
import {ImageRequestQueue} from '../lib/image-request-queue.ts';
import {clipPendingShoeRegions} from '../lib/visible-material-regions.ts';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {createHash} from 'node:crypto';
import { compileFunction } from 'node:vm';
import ts from 'typescript';
import {
  encodePartMask,
  decodePartMask,
  maskArea,
  maskAt,
  combinePartMasks,
  paintPartMask,
  splitPartMask,
  validPartMask,
  partMaskIoU,
  constrainPartProposalToBox,
} from '../lib/part-mask.ts';
import {
  parseManualPartMap,
  freezeManualPartMap,
  selectedPartMask,
  manualPartSelection,
} from '../lib/manual-shoe-parts.ts';
import {
  partMaskTransportMode,
  decodePartEditMask,
} from '../lib/part-edit-mask.ts';
import {
  workflow,
  makeOriginals,
  modules,
  createRouteFixture,
} from './helpers/design-workflow-fixture.mjs';
const w = 40,
  h = 30;
test('pinned local model weights match official source hashes and stay below the hosted single-asset limit',()=>{
 for(const [name,sha]of [['vision_encoder_quantized.onnx','cce23c7b2e5d4f330932738fb67ba518e04b0d99ccdd1cccd22a7da4e01f2971'],['prompt_encoder_mask_decoder_quantized.onnx','cb90b279f549d2cab7fd6e20c38522438c65d84bdcca3d2a764cff7d857fdce2']]){const bytes=readFileSync(new URL('../public/models/slimsam/onnx/'+name,import.meta.url));assert.equal(createHash('sha256').update(bytes).digest('hex'),sha);assert.ok(bytes.length<25*1024*1024);}
});
const rectangle = (x0, y0, x1, y1) =>
  encodePartMask(
    Uint8Array.from({ length: w * h }, (_, i) =>
      i % w >= x0 &&
      i % w < x1 &&
      Math.floor(i / w) >= y0 &&
      Math.floor(i / w) < y1
        ? 1
        : 0,
    ),
    w,
    h,
  );
const part = (id, mask, patch = {}) => ({
  id,
  name: id,
  kind: 'surface',
  surface: 'midfoot',
  material: 'leather',
  selected: true,
  points: [],
  mask,
  ...patch,
});
async function mapFor(parts, originals = makeOriginals()) {
  return {
    version: 2,
    sourceHash: await modules.analysisSha256(
      await originals[0].file.arrayBuffer(),
    ),
    width: w,
    height: h,
    viewId: 'left_outer',
    parts,
  };
}
async function send(call, fields = {}, transport = 'relay') {
  const route = createRouteFixture(),
    body = new FormData();
  for (const [k, v] of Object.entries({
    ...call.fields,
    ...fields,
    transport,
    imageCount: String(call.files.length),
    relayBaseUrl: 'https://fixture.invalid/v1',
    relayApiKey: 'fixture',
  }))
    body.append(k, String(v));
  for (const file of call.files) body.append('images', file);
  const response = await route.POST(
    new Request('https://fixture.invalid/api/design', { method: 'POST', body }),
  );
  return { route, response };
}
test('RLE selections preserve interior openings, disjoint pieces, exact algebra and immutable history values', () => {
  const full = rectangle(3, 3, 30, 25),
    hole = rectangle(8, 8, 12, 12),
    ring = combinePartMasks([full, hole], 'subtract'),
    before = structuredClone(ring);
  assert.equal(validPartMask(ring), true);
  assert.equal(maskArea(ring), 27 * 22 - 16);
  assert.equal(maskAt(ring, 0.25, 0.33), false);
  assert.equal(maskAt(ring, 0.14, 0.2), true);
  const cut = paintPartMask(
      ring,
      [
        { x: 0.5, y: 0 },
        { x: 0.5, y: 1 },
      ],
      1 / w,
      false,
    ),
    pieces = splitPartMask(cut);
  assert.equal(pieces.length, 2);
  assert.equal(maskArea(combinePartMasks(pieces)), maskArea(cut));
  assert.deepEqual(ring, before);
  assert.deepEqual(
    decodePartMask(combinePartMasks([ring, full], 'intersect')),
    decodePartMask(ring),
  );
  assert.equal(partMaskIoU(ring, ring), 1);
  assert.throws(
    () => combinePartMasks([ring, encodePartMask(new Uint8Array(4), 2, 2)]),
    /尺寸/,
  );
  for (const bad of [
    { ...ring, runs: [0, 0, w * h] },
    { ...ring, runs: [w * h - 1] },
    { ...ring, width: 3000 },
    { ...ring, extra: true },
  ])
    assert.equal(validPartMask(bad), false);
});
test('local boxes reject a whole shoe, retain model contour holes and never become painted rectangles', () => {
  const box = { x0: 0.2, y0: 0.2, x1: 0.7, y1: 0.8 },
    whole = rectangle(0, 0, w, h);
  assert.equal(constrainPartProposalToBox(whole, box), undefined);
  const shape = combinePartMasks(
      [rectangle(9, 7, 25, 22), rectangle(13, 12, 17, 16)],
      'subtract',
    ),
    bounded = constrainPartProposalToBox(shape, box);
  assert.deepEqual(bounded, shape);
  assert.equal(maskAt(bounded, 0.35, 0.45), false);
});
test('actual editor captures prior selection before deferred React history updates, so undo retains prior pixels', async () => {
  const source = readFileSync(
      new URL('../components/smart-shoe-part-picker.tsx', import.meta.url),
      'utf8',
    ),
    ast = ts.createSourceFile(
      'smart.tsx',
      source,
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TSX,
    );
  let node;
  const visit = (n) => {
    if (ts.isVariableDeclaration(n) && n.name.getText(ast) === 'commit')
      node = n;
    ts.forEachChild(n, visit);
  };
  visit(ast);
  assert.ok(node);
  const before = await mapFor([part('body', rectangle(2, 2, 20, 20))]),
    after = { ...before, parts: [part('body', rectangle(2, 2, 15, 20))] },
    mapRef = { current: before },
    pending = [];
  const context = {
    mapRef,
    map: before,
    storedMap: before,
    clipPendingShoeRegions,
    discardChangedBoundaryChecks: () => {},
    parseManualPartMap,
    setMessage: () => assert.fail('valid mask refused'),
    setHistory: (update) => pending.push(update),
    setRedo: () => {},
    onChange: () => {},
  };
  const js = ts.transpileModule('const ' + node.getText(ast) + ';', {
      compilerOptions: { target: ts.ScriptTarget.ES2022 },
    }).outputText,
    commit = compileFunction(
      js + ';return commit;',
      Object.keys(context),
    )(...Object.values(context));
  commit(after);
  assert.equal(mapRef.current, after);
  const history = pending[0]([]);
  assert.equal(history[0], before);
  assert.equal(maskArea(history[0].parts[0].mask), 18 * 18);
});
test('only confirmed parts freeze; unselected and protected masks cut selection without turning candidates into permission', async () => {
  const body = part('body', rectangle(2, 2, 35, 27)),
    tongue = part('tongue', rectangle(6, 3, 12, 20), {
      kind: 'tongue',
      selected: false,
      material: 'unknown',
    }),
    retained = part('retained', rectangle(20, 10, 30, 20), { selected: false });
  const map = await mapFor([
    body,
    tongue,
    retained,
    part('candidate', rectangle(1, 1, 38, 28), {
      surface: 'unconfirmed',
      selected: false,
      candidate: true,
    }),
    part('unknown', rectangle(1, 1, 38, 28), {
      surface: 'unconfirmed',
      selected: false,
      candidate: false,
    }),
  ]);
  assert.ok(parseManualPartMap(map));
  const frozen = freezeManualPartMap(map);
  assert.deepEqual(
    frozen.parts.map((p) => p.id),
    ['body', 'tongue', 'retained'],
  );
  const bits = selectedPartMask(frozen);
  assert.equal(maskAt(bits, 0.2, 0.3), false);
  assert.equal(maskAt(bits, 0.6, 0.5), false);
  assert.equal(maskAt(bits, 0.4, 0.6), true);
  assert.equal(
    parseManualPartMap({
      ...map,
      parts: [{ ...body, surface: 'unconfirmed' }],
    }),
    undefined,
  );
  assert.equal(
    parseManualPartMap({ ...map, parts: [{ ...tongue, selected: true }] }),
    undefined,
  );
  assert.throws(
    () =>
      manualPartSelection({
        ...map,
        parts: [body, { ...retained, mask: body.mask }],
      }),
    /完全覆盖/,
  );
});

test('protected candidates remain frozen and subtract from the actual selected pixels', async () => {
 const body = part('body', rectangle(2, 2, 35, 27));
 const guard = part('guard', rectangle(6, 3, 12, 20), {kind:'tongue', selected:false, material:'unknown', candidate:true});
 const map = await mapFor([body, guard]);
 const frozen = freezeManualPartMap(map);
 assert.ok(frozen.parts.some(p=>p.id==='guard'&&p.candidate));
 assert.equal(maskArea(selectedPartMask(frozen)), maskArea(body.mask)-maskArea(guard.mask));
});
test('actual planner freezes pixel parts, includes same real alpha PNG and concrete tasks through server prepare and relay', async () => {
  const originals = makeOriginals(),
    map = await mapFor(
      [
        part('selected-leather', rectangle(2, 8, 19, 25)),
        part('candidate', rectangle(0, 0, 40, 30), {
          candidate: true,
          selected: false,
          surface: 'unconfirmed',
        }),
        part('tongue', rectangle(12, 2, 17, 12), {
          kind: 'tongue',
          selected: false,
          material: 'unknown',
          candidate: true,
        }),
      ],
      originals,
    );
  const r = await workflow({
    count: 1,
    originals,
    originalPartMap: map,
    uiDefaults: true,
    requestedLaceTreatment: 'original',
    automaticDesignMix: false,
  });
  assert.equal(r.calls.length, 1, r.messages.join(';'));
  const c = r.calls[0];
  assert.equal(c.prepareStatus, 200);
  assert.equal(c.relayStatus, 200);
  assert.equal(c.prompt, c.outboundPrompt);
  assert.deepEqual(JSON.parse(c.fields.designSurfaceSelection), ['midfoot']);
  assert.deepEqual(
    JSON.parse(c.fields.originalPartMap).parts.map((p) => p.id),
    ['selected-leather', 'tongue'],
  );
  assert.deepEqual(
    r.drafts[0].originalPartMap,
    JSON.parse(c.fields.originalPartMap),
  );
  assert.match(c.prompt, /PIXEL_PART_EDIT_MASK_V1/);
  assert.match(c.prompt, /selected-leather：本稿设计/);
  assert.doesNotMatch(c.prompt, /candidate：/);
  const png = await decodePartEditMask(
      c.fields.partEditMask,
      c.fields.partEditMaskHash,
    ),
    out = c.outbound.get('mask');
  assert.ok(out instanceof File);
  assert.deepEqual(
    new Uint8Array(await out.arrayBuffer()),
    new Uint8Array(await png.arrayBuffer()),
  );
  for (const transport of ['relay', 'prepare-direct'])
    for (const patch of [
      { partEditMask: '' },
      { partEditMaskHash: '0'.repeat(64) },
      { originalPartMap: JSON.stringify(map) },
      { clientBuild: 'V4.123' },
    ]) {
      const x = await send(c, patch, transport);
      assert.equal(x.response.status, 400, await x.response.clone().text());
      assert.equal(x.route.outbound.length, 0);
    }
  await assert.rejects(
    decodePartEditMask(
      'data:image/png;base64,' + Buffer.from('not png').toString('base64'),
      '0'.repeat(64),
    ),
    /PNG/,
  );
});
test('independent Logo or lace actions keep their contracts and explicitly use part guide rather than a body-only mask', async () => {
  assert.equal(
    partMaskTransportMode({
      logoTreatment: 'original',
      laceTreatment: 'original',
    }),
    'native-edit-mask',
  );
  for (const f of [{ logoTreatment: 'gradient' }, { laceTreatment: 'recolor' }])
    assert.equal(partMaskTransportMode(f), 'guide-with-independent-actions');
  const map = await mapFor([part('body', rectangle(2, 8, 19, 25))]);
  const r = await workflow({
    count: 1,
    originalPartMap: map,
    surfaces: ['midfoot', 'logo'],
    intent: 'Logo渐变',
    uiDefaults: true,
    requestedLaceTreatment: 'original',
    automaticDesignMix: false,
  });
  assert.equal(r.calls.length, 1, r.messages.join(';'));
  const c = r.calls[0];
  assert.equal(c.prepareStatus, 200);
  assert.equal(c.relayStatus, 200);
  assert.match(c.prompt, /PART_GUIDE_WITH_INDEPENDENT_ACTIONS_V1/);
  assert.equal(c.outbound.has('mask'), false);
  assert.match(c.prompt, /LOGO:/);
  assert.ok(
    JSON.parse(c.fields.originalComponentPlan).bindings.some(
      (b) => b.target === 'logo-finish',
    ),
  );
});
test('actual browser direct request sends identical PNG bytes; independent actions skip only the body mask', async () => {
  const source = readFileSync(
      new URL('../app/page.tsx', import.meta.url),
      'utf8',
    ),
    ast = ts.createSourceFile(
      'page.tsx',
      source,
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TSX,
    );
  const fn = ast.statements.find(
    (n) => ts.isFunctionDeclaration(n) && n.name?.text === 'callDesignApi',
  );
  assert.ok(fn);
  const js = ts.transpileModule(fn.getText(ast), {
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.ESNext,
    },
  }).outputText;
  const map = await mapFor([part('body', rectangle(2, 8, 19, 25)),part('protected-candidate', rectangle(5, 9, 8, 13), {kind:'tongue',selected:false,material:'unknown',candidate:true})]),
    r = await workflow({
      count: 1,
      originalPartMap: map,
      uiDefaults: true,
      requestedLaceTreatment: 'original',
      automaticDesignMix: false,
    }),
    call = r.calls[0];
  assert.ok(call, r.messages.join(';'));
  for (const logoTreatment of ['original', 'gradient']) {
    const outgoing = [],
      context = {
        imageRequestQueue:new ImageRequestQueue(2),imageQueueEpoch:0,
        ...modules,
        localStorage: {
          getItem: () =>
            JSON.stringify({
              baseUrl: 'https://fixture.invalid/v1',
              apiKey: 'fixture',
            }),
        },
        fetch: async (url, init) => {
          outgoing.push({ url, body: init.body });
          return String(url) === '/api/design'
            ? Response.json({
                endpoint: 'https://fixture.invalid/edit',
                model: 'gpt-image-1',
                prompt: call.prompt,
              })
            : Response.json({
                data: [{ b64_json: Buffer.from('fixture').toString('base64') }],
              });
        },
        recoverySafeImage: async (value) => value,
        waitForRelayPressure: async () => {},
        reportDesignProgress: () => {},
        appendImageEditFidelity: () => {},
        partMaskTransportMode,
        decodePartEditMask,
        CLIENT_DESIGN_TIMEOUT_MS: 10000,
        QUICK_RELAY_RETRY_MAX_MS: 1000,
        RelayGenerationError: class extends Error {},
        isTransientRelayFailure: () => false,
        noteRelayPressure: () => {},
        window: { setTimeout, clearTimeout, setInterval, clearInterval },
        AUTOMATIC_PROTECTED_RESTORE_SIZE: '1536x1024',
      };
    const run = compileFunction(
      js + '; return callDesignApi;',
      Object.keys(context),
    )(...Object.values(context));
    await run({ ...call.fields, logoTreatment }, call.files);
    const out = outgoing.find(
      (r) => r.url === 'https://fixture.invalid/edit',
    )?.body;
    assert.ok(out);
    assert.equal(out.has('mask'), logoTreatment === 'original');
    if (out.has('mask'))
      assert.deepEqual(
        Buffer.from(await out.get('mask').arrayBuffer()),
        Buffer.from(call.fields.partEditMask.split(',')[1], 'base64'),
      );
  }
});
