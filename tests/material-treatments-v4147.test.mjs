import test from 'node:test';
import assert from 'node:assert/strict';
import {changeDesignScope} from '../lib/position-design.ts';
import {encodePartMask} from '../lib/part-mask.ts';
import {createRouteFixture, makeOriginals, modules, workflow} from './helpers/design-workflow-fixture.mjs';

const current = 147;
const width = 40;
const height = 30;
const freeComposition = '【构图参考:free】';
const defaults = {
  count: 1,
  seed: 184,
  numberedRevision: current,
  materials: [],
  surfaces: [],
  uiDefaults: true,
  automaticDesignMix: false,
};

function positions(rows, intent, numberedRevision = current) {
  const selection = {version: 1, flow: 'position-materials-v4138', rows};
  return workflow({
    ...defaults,
    numberedRevision,
    originalPartMap: changeDesignScope(undefined, 'positions', selection),
    intent: freeComposition + intent,
  });
}

function rectangle(x0, y0, x1, y1) {
  const pixels = new Uint8Array(width * height);
  for (let y = y0; y < y1; y++) {
    pixels.fill(1, y * width + x0, y * width + x1);
  }
  return encodePartMask(pixels, width, height);
}

async function drawn(rows, numberedRevision = current) {
  const originals = makeOriginals();
  const sourceHash = await modules.analysisSha256(await originals[0].file.arrayBuffer());
  const parts = rows.map(({id, material, surface, designNote}, index) => ({
    id,
    name: id,
    regionLabel: String(index + 1),
    kind: 'surface',
    surface,
    material,
    mask: rectangle(2 + index * 9, 5, 9 + index * 9, 21),
    points: [],
    selected: true,
    confirmed: true,
    designMode: 'independent',
    ...(designNote ? {designNote} : {}),
  }));
  parts.push({
    id: 'ground',
    name: '接地底齿',
    kind: 'outsole',
    surface: 'sidewall',
    material: 'unknown',
    mask: rectangle(2, 24, 38, 28),
    points: [],
    selected: false,
  });
  const originalPartMap = {
    version: 2, flow: 'drawn-regions-v4127', viewId: 'left_outer',
    width, height, sourceHash, parts,
  };
  return workflow({...defaults, numberedRevision, originalPartMap, originals, intent: freeComposition});
}

function successfulRun(result, field, revision = current, rulebook = 'R18') {
  assert.equal(result.calls.length, 1, result.messages.join('\n'));
  const [call] = result.calls;
  assert.equal(call.prepareStatus, 200, JSON.stringify(call.prepared));
  assert.equal(call.relayStatus, 200, JSON.stringify(call.relayRecords));
  assert.equal(call.networkRequests.length, 1);
  assert.equal(call.fields.clientBuild, 'V4.' + revision);
  assert.equal(call.prompt.split(/\r?\n/, 1)[0], 'LOCKED_RULEBOOK ' + rulebook);
  assert.equal(call.outboundPrompt, call.prompt);
  return {call, plan: JSON.parse(call.fields[field])};
}

function taskLine(prompt, task) {
  const marker = 'REGION_ACTION_V1 ' + task.actionLayerId + '：';
  const fragments = prompt.split(marker);
  assert.equal(fragments.length, 2, task.partId + ' must have one execution action');
  const numbered = fragments[0].lastIndexOf('（内部#' + task.number + '）具体任务：');
  const prefix = numbered < 0 ? '' : fragments[0].slice(numbered);
  return prefix + fragments[1].split(/\n|REGION_ACTION_V1 |；边界取查找图同编号/, 1)[0];
}

function assertLocalMotif(task, prompt, motif) {
  assert.equal(task.base, 'original');
  assert.equal(task.baseColor, undefined);
  assert.match(task.shape, motif);
  assert.match(task.shape + task.coverage, /轮廓|完整形/);
  assert.match(task.coverage, /局部|低覆盖|小面积/);
  assert.match(task.shape + task.coverage, /原底|网孔|织纹|纤维/);
  assert.match(taskLine(prompt, task), motif);
}

function assertWallTreatment(task, prompt, expectation) {
  assert.equal(task.material, expectation.material);
  assert.equal(task.base, expectation.base);
  assert.equal(task.craft, expectation.craft);
  assert.match(task.shape, expectation.shape);
  assert.match(task.coverage, expectation.coverage);
  const line = taskLine(prompt, task);
  assert.match(line, expectation.shape);
  assert.ok(line.includes(expectation.craft), line);
  if (expectation.colors) {
    assert.ok(task.colors.length >= expectation.colors.length);
    expectation.colors.forEach((color, index) => assert.match(task.colors[index], color));
    assert.ok(line.replaceAll('／', '/').includes(task.colors.slice(0, expectation.colors.length).join('/')), line);
  }
}

test('position-selected mesh and knit can use separately named small motifs without turning a no-full-spray instruction into a full-spray request', async () => {
  const result = await positions(
    [{position: 'upper', material: 'mesh'}, {position: 'heel', material: 'knit'}],
    '主要鞋面网面局部加原创小星形符号，主要鞋面网面不要整片喷色；后跟针织局部加原创小皇冠，后跟针织不要整片改色',
  );
  const {call, plan} = successfulRun(result, 'positionExecutionPlan');
  const [mesh, knit] = plan.regions;
  assert.deepEqual(plan.regions.map(({partId, material}) => [partId, material]), [
    ['upper', 'mesh'], ['heel', 'knit'],
  ]);
  assertLocalMotif(mesh, call.prompt, /小星|星形/);
  assertLocalMotif(knit, call.prompt, /皇冠/);
  assert.doesNotMatch(mesh.shape, /皇冠/);
  assert.doesNotMatch(knit.shape, /星形/);
  assert.equal(call.outbound.has('mask'), false);
});

test('two drawn textiles and a foam wall keep independent motif, material and gradient actions', async () => {
  const result = await drawn([
    {id: 'mesh-panel', surface: 'midfoot', material: 'mesh', designNote: '局部加一枚原创小星形符号，不要整片喷色'},
    {id: 'knit-panel', surface: 'midfoot', material: 'knit', designNote: '局部加一枚原创小皇冠，不要整片改色'},
    {id: 'foam-wall', surface: 'sidewall', material: 'foam', designNote: '整片从前向后用蓝色到紫色做渐变'},
  ]);
  const {call, plan} = successfulRun(result, 'partExecutionPlan');
  const [mesh, knit, wall] = plan.regions;
  assert.deepEqual(plan.regions.map(({partId, material, mode}) => [partId, material, mode]), [
    ['mesh-panel', 'mesh', 'independent'],
    ['knit-panel', 'knit', 'independent'],
    ['foam-wall', 'foam', 'independent'],
  ]);
  assert.equal(new Set(plan.regions.map(task => task.actionLayerId)).size, 3);
  assertLocalMotif(mesh, call.prompt, /小星|星形/);
  assertLocalMotif(knit, call.prompt, /皇冠/);
  assertWallTreatment(wall, call.prompt, {
    material: 'foam', base: 'planned-color', craft: 'transparent-airbrush',
    shape: /渐变/, coverage: /整片|完整|整个/, colors: [/蓝/, /紫/],
  });
  assert.match(wall.shape, /从前向后|前端.*后端|鞋头.*后跟/);
  assert.match(taskLine(call.prompt, wall), /从前向后|前端.*后端|鞋头.*后跟/);
  assert.equal(call.outbound.has('mask'), true);
  assert.equal(JSON.parse(call.fields.originalPartMap).parts.find(part => part.id === 'ground').selected, false);
});

test('a positive request to spray the whole mesh panel is blocked before either transport', async () => {
  const attempts = [
    await positions([{position: 'upper', material: 'mesh'}], '主要鞋面网面整片用红色喷色'),
    await drawn([{id: 'mesh-panel', surface: 'midfoot', material: 'mesh', designNote: '整片用红色喷色'}]),
  ];
  for (const result of attempts) {
    assert.equal(result.calls.length, 0, JSON.stringify(result.calls.map(call => call.prepared)));
    assert.equal(result.networkRequests.length, 0);
    assert.match(result.messages.join('\n'), /低覆盖.*整[片块]|整[片块].*低覆盖/);
  }
});

test('position-selected foam and rubber keep explicit spray coverage, wear, gradients and patterns in both transports', async () => {
  const cases = [
    {material: 'foam', request: '整片用蓝色喷色', base: 'planned-color', craft: 'transparent-airbrush', shape: /喷|雾/, coverage: /整片|完整|整个/, colors: [/蓝/]},
    {material: 'rubber', request: '局部用橙色喷色', base: 'original', craft: 'transparent-airbrush', shape: /喷|雾/, coverage: /局部/, colors: [/橙/]},
    {material: 'foam', request: '局部用灰色做旧', base: 'original', craft: 'drybrush-patina', shape: /做旧|旧化|干刷|擦|肌理/, coverage: /局部/, colors: [/灰/]},
    {material: 'rubber', request: '整片从前向后用蓝色到紫色做渐变', base: 'planned-color', craft: 'transparent-airbrush', shape: /渐变/, coverage: /整片|完整|整个/, colors: [/蓝/, /紫/]},
    {material: 'foam', request: '局部用白色画小星形图案', base: 'original', craft: 'precision-mask', shape: /星形/, coverage: /局部/, colors: [/白/]},
  ];
  for (const entry of cases) {
    const result = await positions([{position: 'sidewall', material: entry.material}], '中底侧墙' + entry.request);
    const {call, plan} = successfulRun(result, 'positionExecutionPlan');
    assert.equal(plan.regions.length, 1);
    const [wall] = plan.regions;
    assertWallTreatment(wall, call.prompt, entry);
    if (entry.request.includes('渐变')) {
      assert.match(wall.shape, /从前向后|前端.*后端|鞋头.*后跟/);
      assert.match(taskLine(call.prompt, wall), /从前向后|前端.*后端|鞋头.*后跟/);
    }
  }
});

test('drawn sidewalls do not inherit another numbered region’s spray, wear or pattern', async () => {
  const cases = [
    {id: 'rubber-spray', material: 'rubber', designNote: '整片用红色喷色', base: 'planned-color', craft: 'transparent-airbrush', shape: /喷|雾/, coverage: /整片|完整|整个/, colors: [/红/]},
    {id: 'foam-spray', material: 'foam', designNote: '局部用蓝色喷色', base: 'original', craft: 'transparent-airbrush', shape: /喷|雾/, coverage: /局部/, colors: [/蓝/]},
    {id: 'rubber-wear', material: 'rubber', designNote: '局部用灰色做旧', base: 'original', craft: 'drybrush-patina', shape: /做旧|旧化|干刷|擦|肌理/, coverage: /局部/, colors: [/灰/]},
    {id: 'foam-motif', material: 'foam', designNote: '局部用白色画小星形图案', base: 'original', craft: 'precision-mask', shape: /星形/, coverage: /局部/, colors: [/白/]},
  ];
  const result = await drawn(cases.map(({id, material, designNote}) => ({id, material, designNote, surface: 'sidewall'})));
  const {call, plan} = successfulRun(result, 'partExecutionPlan');
  assert.deepEqual(plan.regions.map(task => task.partId), cases.map(entry => entry.id));
  for (const [index, task] of plan.regions.entries()) assertWallTreatment(task, call.prompt, cases[index]);
});

test('existing V4.144 drawn and position designs continue through the R17 request path', async () => {
  const drawnResult = await drawn([{id: 'foam-wall', surface: 'sidewall', material: 'foam', designNote: '整片改色，使用蓝色'}], 144);
  const positionedResult = await positions([{position: 'sidewall', material: 'rubber'}], '整片改色，使用蓝色', 144);
  for (const [result, field] of [[drawnResult, 'partExecutionPlan'], [positionedResult, 'positionExecutionPlan']]) {
    const {call, plan} = successfulRun(result, field, 144, 'R17');
    assert.equal(plan.regions[0].base, 'planned-color');
    assert.match(plan.regions[0].coverage, /完整填色|既定完整色面/);
    for (const transport of ['prepare-direct', 'relay']) {
      const route = createRouteFixture();
      const body = new FormData();
      const fields = {
        ...call.fields, masterRequestKind: 'saved-retry', transport,
        imageCount: String(call.files.length),
        relayBaseUrl: 'https://fixture.invalid/v1', relayApiKey: 'fixture',
      };
      for (const [key, value] of Object.entries(fields)) body.append(key, String(value));
      for (const file of call.files) body.append('images', file);
      const response = await route.POST(new Request('https://fixture.invalid/api/design', {method: 'POST', body}));
      assert.equal(response.status, 200, await response.text());
      assert.equal(route.outbound.length, transport === 'relay' ? 1 : 0);
      if (transport === 'relay') assert.match(route.outbound[0].prompt, /^LOCKED_RULEBOOK R17\n/);
    }
  }
});

test('the non-contact midsole sidewall label authorizes its own spray action and preserves the contact outsole', async () => {
  const rows = [{position: 'sidewall', material: 'rubber'}];
  const accepted = await positions(rows, '非接地中底侧墙局部用蓝色喷色，接地外底保持原样');
  const {call, plan} = successfulRun(accepted, 'positionExecutionPlan');
  assert.deepEqual(plan.regions.map(task => task.partId), ['sidewall']);
  assertWallTreatment(plan.regions[0], call.outboundPrompt, {
    material: 'rubber', base: 'original', craft: 'transparent-airbrush',
    shape: /喷|雾/, coverage: /局部/, colors: [/蓝/],
  });
  assert.match(call.outboundPrompt, /接地外底(?:、底纹、凸齿|保持原样)/);

  const blocked = await positions(rows, '接地外底局部用红色喷色');
  assert.equal(blocked.networkRequests.length, 0);
  assert.match(blocked.messages.join('\n'), /接地外底|接地.*保护/);
});

test('an explicit mesh star symbol keeps its outline and avoids the existing mark', async () => {
  const result = await positions(
    [{position: 'upper', material: 'mesh'}],
    '主要鞋面网面局部画一枚小星星，不要覆盖原标，只要符号不要图案',
  );
  const {call, plan} = successfulRun(result, 'positionExecutionPlan');
  const [task] = plan.regions;
  assertLocalMotif(task, call.outboundPrompt, /小星星/);
  assert.match(task.appearance, /小符号/);
  assert.doesNotMatch(task.appearance + task.shape, /小图案|完整图案/);
  assert.match(call.outboundPrompt, /保留所有原标|原标[^。\n]{0,40}不开放/);
});

test('a foam region with preserved base color and no aging avoids the automatic drybrush action', async () => {
  const request = '保持原色，不做旧';
  const positionResult = await positions([{position: 'sidewall', material: 'foam'}], '非接地中底侧墙' + request);
  const drawnResult = await drawn([{id: 'foam-wall', surface: 'sidewall', material: 'foam', designNote: request}]);
  for (const [result, field] of [[positionResult, 'positionExecutionPlan'], [drawnResult, 'partExecutionPlan']]) {
    const {call, plan} = successfulRun(result, field);
    const [task] = plan.regions;
    assert.equal(task.base, 'original');
    assert.equal(task.baseColor, undefined);
    assert.notEqual(task.craft, 'drybrush-patina');
    assert.doesNotMatch(task.appearance + task.shape, /干刷|旧化|风化|磨蚀/);
    assert.doesNotMatch(taskLine(call.outboundPrompt, task), /drybrush-patina|安排干刷/);
  }
});

test('a requested gradient still runs with a non-spray technique when spraying is prohibited', async () => {
  const request = '局部从前向后用蓝色到紫色做渐变，禁止喷涂';
  const positionResult = await positions([{position: 'sidewall', material: 'foam'}], '非接地中底侧墙' + request);
  const drawnResult = await drawn([{id: 'rubber-wall', surface: 'sidewall', material: 'rubber', designNote: request}]);
  for (const [result, field, material] of [
    [positionResult, 'positionExecutionPlan', 'foam'],
    [drawnResult, 'partExecutionPlan', 'rubber'],
  ]) {
    const {call, plan} = successfulRun(result, field);
    const [task] = plan.regions;
    assertWallTreatment(task, call.outboundPrompt, {
      material, base: 'original', craft: 'opaque-brush-field',
      shape: /渐变/, coverage: /局部/, colors: [/蓝/, /紫/],
    });
    assert.match(taskLine(call.outboundPrompt, task), /从前向后|前端.*后端|鞋头.*后跟/);
    assert.doesNotMatch(task.appearance + task.shape, /喷色|喷涂|薄喷/);
    assert.doesNotMatch(taskLine(call.outboundPrompt, task), /transparent-airbrush/);
  }
});
