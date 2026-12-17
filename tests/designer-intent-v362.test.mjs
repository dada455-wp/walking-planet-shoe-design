import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { compileFunction } from 'node:vm';
import ts from 'typescript';
import { workflow, plan, modules, catalogs, makeOriginals } from './helpers/design-workflow-fixture.mjs';

const source = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');

test('legacy independent dialog stays compatible while normal automatic batches accept optional explicit intent', () => {
  assert.match(source, /独立设计对话/);
  assert.match(source, /基于原鞋新生成 3 款/);
  assert.match(source, /maxLength=\{600\}/);
  assert.match(source, /generateBatch\(count, uploads, materialsForRun, selectedDesignSurfaces, designIntent\.trim\(\), 'batch'\)/);
  assert.match(source, /generateBatch\(3, uploads, selectedMaterials, selectedDesignSurfaces, intent, 'independent'\)/);
});

test('explicit independent intent reaches the actual contract while unspecified compatible choices remain open', async () => {
  const intent = '只改鞋头，只用蓝色，风像时间折叠';
  const state = await workflow({ count: 1, intent, materials: ['leather'], surfaces: ['toe', 'midfoot'] });
  assert.equal(state.calls.length, 1, state.messages.join(';'));
  const draft = state.drafts[0], call = state.calls[0];
  assert.equal(call.prompt, call.outboundPrompt);
  assert.deepEqual(draft.designSurfaceIds, ['toe']);
  assert.equal(draft.designHypothesis.intentContract.raw, intent);
  assert.ok(draft.designHypothesis.intentContract.unparsedClauses.some(clause => clause.includes('时间折叠')));
  assert.deepEqual(draft.designHypothesis.intentContract.globalColors.requiredColors, ['blue']);
  assert.ok(call.prompt.includes(intent));
  assert.ok(draft.designHypothesis.resources.filter(resource => resource.kind === 'region').every(resource => resource.surface === 'toe'));
  const choices = plan({ intent: '只用蓝色', count: 16, surfaces: ['toe'], materials: ['leather'], includeEstablishedMethods: true });
  assert.ok(new Set(choices.map(item => item.composition.key)).size > 1);
  assert.ok(choices.every(item => item.color.colors === '蓝色'));
  const denied = await workflow({ count: 1, intent: '鞋舌改成红色', materials: ['leather'], surfaces: ['toe'] });
  assert.equal(denied.calls.length, 0, denied.messages.join(';'));
});

test('dialog can select and revise one existing design in place', () => {
  assert.match(source, /independentTargetId/);
  assert.match(source, /修改：\{item\.name\}/);
  assert.match(source, /revise\(\[0\], intent, target, 'independent'\)/);
  assert.match(source, /只替换所选设计的左外侧主图/);
});

// Extract the actual recovery effect and upload transaction; only storage,
// image decoding, React setters and object URLs are faked, not reset logic.
const ast = ts.createSourceFile('page.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
function actualCode(name) {
  let found;
  const visit = node => {
    if (name === 'recovery' && ts.isCallExpression(node) && node.expression.getText(ast) === 'useEffect'
      && node.arguments[0]?.getText(ast).includes('readRecoveryWorkspace(account.id)')) found = `const run = ${node.arguments[0].getText(ast)};`;
    if (ts.isFunctionDeclaration(node) && node.name?.text === name) found = node.getText(ast);
    ts.forEachChild(node, visit);
  };
  visit(ast); assert.ok(found, name);
  return ts.transpileModule(found, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
}

test('independent request recovers and only a successful new upload clears consent and intent', async () => {
  const restoredIntent = '只改鞋头，蓝色';
  const saved = { version: 3, drafts: [], uploads: makeOriginals(), selectedMaterials: ['leather'], selectedDesignSurfaces: ['toe'], designIntent: restoredIntent, designPriority: 'body-led', closureSystem: 'quicklace', laceTreatment:'external-loops', batch: 4 };
  const state = {}, revoked = [];
  const fakeUrl = { createObjectURL: file => 'fixture:' + file.name, revokeObjectURL: url => revoked.push(url) };
  const recoveryCode = actualCode('recovery');
  const context = { ...modules, account: { id: 'fixture-account' }, navigator: { storage: { persist: async () => true } },
    readRecoveryWorkspace: async () => saved, readOtherRecoveryWorkspaces: async () => [],
    URL: fakeUrl, draftsRef: { current: [] }, recoveryLoaded: { current: false },
    recoveryWriteAccount: { current: null }, recoveryWritePending: { current: null }, recoverySaveTimer: { current: null },
    expandDesignSurfaceGroups: value => [...value],
  };
  for (const name of new Set(recoveryCode.match(/\bset[A-Z]\w+/g))) context[name] = value => { state[name] = value; };
  const recover = compileFunction(recoveryCode + '\nreturn run;', Object.keys(context))(...Object.values(context));
  recover();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(context.recoveryLoaded.current, true);
  assert.equal(state.setDesignIntent, restoredIntent);
  assert.deepEqual(state.setSelectedDesignSurfaces, ['toe']);
  let failDecode = false, decodeCount = 0;
  const uploadContext = { ...modules, ...catalogs, URL: fakeUrl, uploadBusyRef: { current: false },
    compressImage: async file => { decodeCount++; if (failDecode && decodeCount === 2) throw Error('fixture decode failure'); return file; },
    setUploadBusy: value => { state.busy = value; }, setUploadFeedback: value => { state.feedback = value; },
    setUploads: update => { state.setUploads = typeof update === 'function' ? update(state.setUploads) : update; },
    setSelectedMaterials: value => { state.setSelectedMaterials = value; },
    setClosureSystem: value => { state.setClosureSystem = value; },
    setStructureProfile: value => { state.setStructureProfile = value; },
    setSpatialGoal: value => { state.setSpatialGoal = value; },
    setDesignPriority: value => { state.setDesignPriority = value; },
    setLaceTreatment: value => { state.setLaceTreatment = value; },
    setAutomaticDesignMix:value=>{state.automaticDesignMix=value;},
    setSelectedDesignSurfaces: value => { state.setSelectedDesignSurfaces = value; },
    setDesignIntent: value => { state.setDesignIntent = value; },
    setIndependentTargetId: value => { state.independentTargetId = value; },
  };
  const upload = compileFunction(actualCode('setUploadBatch') + '\nreturn setUploadBatch;', Object.keys(uploadContext))(...Object.values(uploadContext));
  // A partially decoded replacement must leave the recovered workspace intact.
  const priorUploads = state.setUploads;
  failDecode = true;
  await upload(makeOriginals().map(item => item.file));
  assert.equal(state.setUploads, priorUploads);
  assert.equal(state.setDesignIntent, restoredIntent);
  assert.deepEqual(state.setSelectedDesignSurfaces, ['toe']);
  assert.equal(state.busy, false);
  assert.equal(state.feedback.error, true);
  assert.equal(state.setDesignPriority, 'body-led');
  assert.equal(state.setClosureSystem, 'quicklace');
  assert.equal(state.setLaceTreatment, 'external-loops');
  assert.ok(revoked.length > 0, 'temporary decoded URL is released');
  failDecode = false; decodeCount = 0;
  await upload(makeOriginals().map(item => item.file));
  assert.notEqual(state.setUploads, priorUploads);
  assert.deepEqual(state.setSelectedMaterials, []);
  assert.deepEqual(state.setSelectedDesignSurfaces, []);
  assert.equal(state.setDesignIntent, '');
  assert.equal(state.independentTargetId, '');
  assert.equal(state.setDesignPriority, 'relationship-led');
  assert.equal(state.setClosureSystem, 'unknown');
  assert.equal(state.setLaceTreatment, 'automatic');
  assert.equal(state.automaticDesignMix,true);
  assert.equal(state.busy, false);
});
