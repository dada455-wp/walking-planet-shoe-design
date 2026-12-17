import test from 'node:test';
import assert from 'node:assert/strict';
import { workflow } from './helpers/design-workflow-fixture.mjs';
import { readFileSync } from 'node:fs';
import { compileFunction } from 'node:vm';
import ts from 'typescript';
import { buildBatchDiversityPlan, changeMaskCoverage, changeMaskLinkedZoneCount, changeMaskSidewallParticipation, changeMaskSimilarity, designDiversityFamilies } from '../lib/design-diversity.ts';

const cyclingRandom = () => {
  let value = 0;
  return length => value++ % length;
};

test('the detailed library is consolidated into nine executable parent DNA families', () => {
  assert.equal(designDiversityFamilies.length, 9);
  assert.equal(new Set(designDiversityFamilies.map(item => item.name)).size, 9);
  assert.ok(designDiversityFamilies.every(item => item.kind && item.required && item.forbidden));
  assert.equal(designDiversityFamilies.filter(item => item.graphicCount === 1).length, 1);
  assert.ok(designDiversityFamilies.filter(item => item.graphicCount === 0).every(item => /花卉|图形|插画/.test(item.forbidden)));
});

test('a five-design batch contains two color, one finish, one structure and one graphic direction', () => {
  const plan = buildBatchDiversityPlan(5, cyclingRandom());
  assert.equal(plan.length, 5);
  assert.equal(plan.filter(item => item.kind === 'color').length, 2);
  assert.equal(plan.filter(item => item.kind === 'finish').length, 1);
  assert.equal(plan.filter(item => item.kind === 'structure').length, 1);
  assert.equal(plan.filter(item => item.kind === 'graphic').length, 1);
});

test('larger batches preserve the 40/20/20/20 review mix', () => {
  for (const count of [10, 15, 20, 30]) {
    const plan = buildBatchDiversityPlan(count, cyclingRandom());
    assert.equal(plan.length, count);
    assert.equal(plan.filter(item => item.kind === 'color').length, count - 3 * Math.floor(count * 0.2));
    assert.equal(plan.filter(item => item.kind === 'finish').length, Math.floor(count * 0.2));
    assert.equal(plan.filter(item => item.kind === 'structure').length, Math.floor(count * 0.2));
    assert.equal(plan.filter(item => item.kind === 'graphic').length, Math.floor(count * 0.2));
  }
});

test('change-mask similarity ignores color names and compares where the design changed', () => {
  assert.equal(changeMaskSimilarity(Uint8Array.from([1, 1, 0, 0]), Uint8Array.from([1, 1, 0, 0])), 1);
  assert.equal(changeMaskSimilarity(Uint8Array.from([1, 1, 0, 0]), Uint8Array.from([0, 0, 1, 1])), 0);
  assert.equal(changeMaskSimilarity(Uint8Array.from([1, 1, 1, 0]), Uint8Array.from([1, 1, 0, 0])), 2 / 3);
  assert.equal(changeMaskCoverage(Uint8Array.from([1, 1, 0, 0])), 0.5);
  const linkedMask = new Uint8Array(40); linkedMask[9] = 1; linkedMask[19] = 1; linkedMask[30] = 1;
  assert.equal(changeMaskLinkedZoneCount(linkedMask), 4);
  assert.equal(changeMaskSidewallParticipation(linkedMask), 0.125);
});

test('synthetic text-only images preserve the prior exact-image retry and do not pretend to pass visual review', async () => {
  // Run the production signature function too; only the image service is synthetic.
  const pageSource = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
  const ast = ts.createSourceFile('page.tsx', pageSource, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const signatureNode = ast.statements.find(node => ts.isFunctionDeclaration(node) && node.name?.text === 'exactImageSignature');
  assert.ok(signatureNode);
  const compiled = ts.transpileModule(signatureNode.getText(ast), { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
  const imageSignature = compileFunction(compiled + '\nreturn exactImageSignature;', ['crypto'])(globalThis.crypto);
  assert.notEqual(await imageSignature('same-composition-blue'), await imageSignature('same-composition-red'));
  const distinct = await workflow({ count: 2, imageSignature, generatedImages: ['same-composition-blue', 'same-composition-red'] });
  assert.equal(distinct.calls.length, 2);
  assert.deepEqual(distinct.drafts.map(draft => draft.imageUrl), ['same-composition-blue', 'same-composition-red']);
  assert.ok(distinct.drafts.every(draft => draft.status === 'ready'));
  assert.ok(distinct.calls.every(call => call.fields.avoid === ''));

  const duplicate = await workflow({ count: 1, imageSignature, initialImageSignatures: [await imageSignature('identical')], generatedImages: ['identical', 'replacement'] });
  assert.equal(duplicate.calls.length, 2);
  assert.equal(duplicate.drafts[0].imageUrl, 'replacement');
  assert.equal(duplicate.calls[0].fields.styleDirective, duplicate.calls[1].fields.styleDirective);
  assert.equal(duplicate.calls[0].fields.designSurfaceSelection, duplicate.calls[1].fields.designSurfaceSelection);
  assert.notEqual(duplicate.calls[0].fields.nonce, duplicate.calls[1].fields.nonce);
  assert.match(duplicate.calls[1].fields.avoid, /EXACT IMAGE DUPLICATE/);

  const stillDuplicate = await workflow({ count: 1, imageSignature, initialImageSignatures: [await imageSignature('identical')], generatedImages: ['identical', 'identical'] });
  assert.equal(stillDuplicate.calls.length, 2, 'an identical replacement must not trigger a third request');
  assert.equal(stillDuplicate.drafts[0].status, 'ready');
  assert.equal(stillDuplicate.drafts[0].imageUrl, 'identical');

  const failure = await workflow({ count: 1, imageSignature, initialImageSignatures: [await imageSignature('first-image')], generatedImages: ['first-image'], relayResults: [undefined, new Error('fixture retry unavailable')] });
  assert.equal(failure.calls.length, 2);
  assert.equal(failure.drafts[0].imageUrl, 'first-image');
  assert.equal(failure.drafts[0].views[0], 'first-image');
  assert.equal(failure.drafts[0].status, 'ready');
  assert.equal(failure.drafts[0].viewStatus[0], 'ready');
  assert.ok(failure.progress.some(item => item.message.includes('已保留当前成图')));
  for (const result of [distinct, duplicate, stillDuplicate, failure]) {
    assert.equal(result.networkRequests.length, result.calls.length);
    for (const call of result.calls) {
      assert.equal(call.prepareStatus, 200);
      assert.equal(call.prompt, call.outboundPrompt);
    }
  }
  const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(page, /historicalVisualMetrics|sameOriginalFile|changeMaskSimilarity\(existing|DIVERSITY RETRY|visuallyRepeated|colorRepeated/);
  assert.doesNotMatch(page, /qualityAttempt < 2|weakExpressiveDraft|missingSidewall|missingLinkedZones/);
});

test('a same-layout color variant gets one alternate main-form generation before acceptance', async () => {
  const front = { cells: Array.from({ length: 144 }, (_, index) => index % 18 < 8 ? .7 : 0), changedShare: .2 };
  const rear = { cells: Array.from({ length: 144 }, (_, index) => index % 18 >= 10 ? .7 : 0), changedShare: .2 };
  const result = await workflow({ count: 2, generatedImages: ['blue-layout', 'green-layout', 'new-main-form'],
    thumbnailSignatures: { 'blue-layout': front, 'green-layout': front, 'new-main-form': rear } });
  assert.equal(result.calls.length, 3, 'the duplicate gets at most one additional image request');
  assert.ok(result.drafts.some(draft => draft.imageUrl === 'new-main-form'));
  assert.ok(result.drafts.every(draft => draft.status === 'ready'));
  assert.ok(result.progress.some(item => item.message.includes('另一种主形')));
  assert.ok(result.calls[2].fields.avoid.includes('THUMBNAIL COMPOSITION REPEAT'));
});
