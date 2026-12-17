import test from 'node:test';
import assert from 'node:assert/strict';
import {getReviewedShoeRegions} from '../lib/reviewed-shoe-regions.ts';
import {maskAt} from '../lib/part-mask.ts';
import {partMaskIntersectionArea} from '../lib/part-region-conflicts.ts';
import {freezeManualPartMap, selectedPartMask} from '../lib/manual-shoe-parts.ts';
import {fixtureOriginalPng} from './helpers/part-mask-fixture.mjs';
import {workflow, modules} from './helpers/design-workflow-fixture.mjs';

const salomonHash = '9f461f43c5f879c5d0ba294af6beb11758199e1503bf2de07b0faa09623b1be3';
const width = 1377;
const height = 807;

function salomonParts() {
  return getReviewedShoeRegions(salomonHash, width, height);
}

test('this original has separate unapproved overlay, mesh and toe candidates, with a protected original wordmark', () => {
  const map = salomonParts();
  assert.ok(map);
  assert.equal(getReviewedShoeRegions('a'.repeat(64), width, height), undefined);
  assert.equal(getReviewedShoeRegions(salomonHash, width - 1, height), undefined);
  const [overlay, mesh, toe, logo] = map.parts;
  for (const part of [overlay, mesh, toe]) {
    assert.equal(part.material, 'unknown');
    assert.equal(part.selected, false);
    assert.equal(part.candidate, true);
  }
  const eyelet = map.parts.find(part => part.kind === 'hardware');
  assert.equal(partMaskIntersectionArea(mesh.mask, eyelet.mask), 0);
  assert.equal(logo.kind, 'logo');
  assert.equal(partMaskIntersectionArea(overlay.mask, mesh.mask), 0);
  assert.equal(partMaskIntersectionArea(overlay.mask, logo.mask), 0);
  assert.equal(partMaskIntersectionArea(overlay.mask, toe.mask), 0);
  assert.equal(maskAt(overlay.mask, 610 / width, 534 / height), true);
  assert.equal(maskAt(overlay.mask, 1131 / width, 467 / height), true);
  assert.equal(maskAt(overlay.mask, 800 / width, 355 / height), false);
  assert.equal(maskAt(mesh.mask, 800 / width, 355 / height), true);
});

test('only the confirmed overlay reaches both request paths and the edit mask excludes unselected mesh', async () => {
  const map = salomonParts();
  const file = new File([fixtureOriginalPng('salomon-boundary-test', width, height)], 'original.png', {type:'image/png'});
  const originals = [{viewId:'left_outer',file}];
  const sourceHash = await modules.analysisSha256(await file.arrayBuffer());
  const [overlay, mesh, toe, logo] = map.parts;
  const originalPartMap = {
    ...map, sourceHash,
    parts:[{...overlay, material:'film', selected:true, confirmed:true, candidate:false}, mesh, toe, logo],
  };
  const mask = selectedPartMask(freezeManualPartMap(originalPartMap));
  assert.equal(partMaskIntersectionArea(mask, mesh.mask), 0);
  assert.equal(partMaskIntersectionArea(mask, logo.mask), 0);
  const result = await workflow({
    count:1, numberedRevision:152, originals, originalPartMap,
    intent:'【构图参考:free】', materials:[], surfaces:[], uiDefaults:true,
    uiLaceTreatment:'original', automaticDesignMix:false,
  });
  assert.equal(result.calls.length, 1, result.messages.join('\n'));
  const [call] = result.calls;
  assert.equal(call.prepareStatus, 200);
  assert.equal(call.relayStatus, 200);
  assert.equal(call.prompt, call.outboundPrompt);
  assert.ok(call.outbound.has('mask'));
  assert.match(call.prompt, /^LOCKED_RULEBOOK R21/);
  const plan = JSON.parse(call.fields.partExecutionPlan);
  assert.deepEqual(plan.regions.map(({partId,material}) => ({partId,material})), [{partId:overlay.id,material:'film'}]);
});

test('the fallback and existing frozen position revisions still execute', async () => {
  const position = {flow:'scope-choice-v4138',mode:'positions',positions:{version:1,flow:'position-materials-v4138',rows:[{position:'upper',material:'mesh'}]}};
  for (const [numberedRevision, rulebook] of [[149,'R20'],[152,'R21']]) {
    const result = await workflow({numberedRevision, count:1, originalPartMap:position, intent:'【构图参考:free】', materials:[], surfaces:[], uiDefaults:true, uiLaceTreatment:'original', automaticDesignMix:false});
    assert.equal(result.calls.length, 1, result.messages.join('\n'));
    const [call] = result.calls;
    assert.equal(call.prepareStatus, 200);
    assert.equal(call.relayStatus, 200);
    assert.ok(call.prompt.startsWith('LOCKED_RULEBOOK ' + rulebook));
    assert.match(call.prompt, /小面积低覆盖/);
    assert.equal(call.outbound.has('mask'), false);
  }
});
