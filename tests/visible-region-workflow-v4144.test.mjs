import test from 'node:test';
import assert from 'node:assert/strict';
import {encodePartMask, maskArea} from '../lib/part-mask.ts';
import {clipPendingShoeRegions, splitVisibleMaterialInset} from '../lib/visible-material-regions.ts';
import {partMaskIntersectionArea} from '../lib/part-region-conflicts.ts';
import {makeOriginals, modules, workflow} from './helpers/design-workflow-fixture.mjs';
import {executeViewRequest} from './helpers/view-request-fixture.mjs';

const width = 40;
const height = 30;
function rectangle(x0, y0, x1, y1) {
  return encodePartMask(Uint8Array.from({length: width * height}, (_, i) => {
    const x = i % width;
    const y = Math.floor(i / width);
    return Number(x >= x0 && x < x1 && y >= y0 && y < y1);
  }), width, height);
}

async function mixedOptions(revision = 144, selectInner = true) {
  const originals = makeOriginals();
  const sourceHash = await modules.analysisSha256(await originals[0].file.arrayBuffer());
  const parent = {
    id: 'parent', name: '连续鞋面', regionLabel: '1', kind: 'surface', surface: 'midfoot',
    mask: rectangle(2, 5, 38, 18), points: [], material: 'unknown', candidate: true,
    confirmed: false, selected: false, designMode: 'linked',
  };
  const inset = {...parent, id: 'inset', name: '内片候选', regionLabel: '2', mask: rectangle(12, 8, 22, 16)};
  const logo = {...parent, id: 'logo', name: '原标', kind: 'logo', candidate: false,
    confirmed: true, mask: rectangle(28, 7, 33, 12)};
  const preserve = {...parent, id: 'preserve', name: '保留部分', candidate: false,
    confirmed: true, mask: rectangle(2, 5, 6, 18)};
  const map = clipPendingShoeRegions({
    version: 2, flow: 'drawn-regions-v4127', viewId: 'left_outer', width, height, sourceHash,
    parts: [parent, inset, logo, preserve],
  });
  const split = splitVisibleMaterialInset(map, 'parent', undefined, 'inset');
  const [outer, inner] = split.children;
  const originalPartMap = {...split.map, parts: split.map.parts.map(part => {
    if (part.id === outer.id) return {...part, material: 'leather', candidate: false, confirmed: true, selected: true};
    if (part.id === inner.id && selectInner) return {...part, material: 'mesh', candidate: false, confirmed: true, selected: true};
    return part;
  })};
  return {originals, originalPartMap, numberedRevision: revision, count: 1, seed: 184,
    materials: [], surfaces: [], uiDefaults: true, automaticDesignMix: false, intent: '【构图参考:free】'};
}

test('V4.144 sends two disjoint visible materials and excludes known locks through both transports', async () => {
  const options = await mixedOptions();
  const result = await workflow(options);
  assert.equal(result.calls.length, 1, result.messages.join('\n'));
  const [call] = result.calls;
  assert.equal(call.prepareStatus, 200, JSON.stringify(call.prepared));
  assert.equal(call.relayStatus, 200);
  assert.equal(call.prompt, call.outboundPrompt);
  assert.match(call.prompt, /^LOCKED_RULEBOOK R17\n/);
  assert.equal(call.fields.clientBuild, 'V4.144');
  const actual = JSON.parse(call.fields.originalPartMap);
  const surfaces = actual.parts.filter(part => part.kind === 'surface' && part.selected);
  const locks = actual.parts.filter(part => part.kind === 'logo' || part.id === 'preserve');
  assert.equal(surfaces.length, 2);
  assert.equal(partMaskIntersectionArea(surfaces[0].mask, surfaces[1].mask), 0);
  for (const part of surfaces) for (const lock of locks) {
    assert.equal(partMaskIntersectionArea(part.mask, lock.mask), 0);
  }
  assert.deepEqual(JSON.parse(call.fields.partMaterialPlan).map(({material, capability}) =>
    [material, capability]), [['leather', 'solid'], ['mesh', 'limited']]);
  assert.deepEqual(JSON.parse(call.fields.partExecutionPlan).regions.map(({geometry}) => geometry.area),
    surfaces.map(part => maskArea(part.mask)));
  assert.ok(call.fields.styleDirective.length <= 5900);
});

test('only the selected material child freezes, with its locked holes retained', async () => {
  const result = await workflow(await mixedOptions(144, false));
  assert.equal(result.calls.length, 1, result.messages.join('\n'));
  const [call] = result.calls;
  assert.equal(call.prepareStatus, 200, JSON.stringify(call.prepared));
  assert.equal(call.relayStatus, 200);
  const actual = JSON.parse(call.fields.originalPartMap);
  assert.equal(actual.parts.filter(part => part.kind === 'surface' && part.selected).length, 1);
  assert.equal(actual.parts.some(part => part.candidate), false);
  assert.deepEqual(JSON.parse(call.fields.partMaterialPlan).map(part => part.material), ['leather']);
});

test('two confirmed shoe sidewalls keep their own numbers, material tasks and protected outsole in both transports', async () => {
  const originals = makeOriginals();
  const sourceHash = await modules.analysisSha256(await originals[0].file.arrayBuffer());
  const upper = {
    id:'upper2', name:'麂皮鞋面', regionLabel:'2', kind:'surface', surface:'midfoot',
    mask:rectangle(4,4,36,14), points:[], material:'suede', candidate:false, confirmed:true, selected:true,
  };
  const first = {...upper,id:'wall5',name:'上层鞋帮',regionLabel:'5',surface:'sidewall',material:'rubber',mask:rectangle(3,14,37,18)};
  const second = {...upper,id:'wall6',name:'下层鞋帮',regionLabel:'6',surface:'sidewall',material:'foam',mask:rectangle(2,18,38,25)};
  const outsole = {...upper,id:'tread7',name:'接地底齿',regionLabel:'7',kind:'outsole',material:'unknown',selected:false,mask:rectangle(2,25,38,29)};
  const originalPartMap = {version:2,flow:'drawn-regions-v4127',viewId:'left_outer',width,height,sourceHash,parts:[upper,first,second,outsole]};
  const result = await workflow({originals,originalPartMap,numberedRevision:144,count:1,seed:184,materials:[],surfaces:[],uiDefaults:true,automaticDesignMix:false,intent:'【构图参考:free】'});
  assert.equal(result.calls.length,1,result.messages.join('\n'));
  const [call]=result.calls;
  assert.equal(call.prepareStatus,200,JSON.stringify(call.prepared));
  assert.equal(call.relayStatus,200);
  assert.equal(call.prompt,call.outboundPrompt);
  const sent = JSON.parse(call.fields.originalPartMap);
  assert.deepEqual(sent.parts.filter(part=>part.selected).map(({regionLabel,surface,material})=>[regionLabel,surface,material]),
    [['2','midfoot','suede'],['5','sidewall','rubber'],['6','sidewall','foam']]);
  assert.deepEqual(sent.parts.find(part=>part.id==='tread7'),outsole);
  const tasks = JSON.parse(call.fields.partExecutionPlan).regions;
  assert.deepEqual(tasks.map(({partId,material})=>[partId,material]),[['upper2','suede'],['wall5','rubber'],['wall6','foam']]);
  assert.match(call.prompt,/编号5（内部#/);
  assert.match(call.prompt,/编号6（内部#/);
});

test('the same existing V4.143 material request retains R16', async () => {
  const result = await workflow(await mixedOptions(143));
  assert.equal(result.calls.length, 1, result.messages.join('\n'));
  assert.match(result.calls[0].prompt, /^LOCKED_RULEBOOK R16\n/);
  assert.equal(result.calls[0].prompt, result.calls[0].outboundPrompt);
});

test('V4.144 five views retain both inner-side choices and use no new structure analysis inputs', async () => {
  for (const inner of ['end_wrap_only', 'mirror_outer']) {
    for (const target of ['left_outer', 'left_inner', 'pair_heels', 'pair_45', 'pair_top']) {
      const view = await executeViewRequest({target, inner, fields: {clientBuild: 'V4.144', protectedBoundaryVersion: 'R4'}});
      assert.match(view.prompt, /^LOCKED_RULEBOOK R17\n/);
      assert.match(view.prompt, /FIVE-VIEW TRANSFER CONTRACT/);
      assert.ok(!view.roles.includes('DESIGN_REFERENCE') && !view.roles.includes('TARGET_PART_MAP'));
    }
  }
});
