import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { compileFunction } from 'node:vm';
import ts from 'typescript';
import * as failure from '../lib/generation-failure.ts';
import { appendImageEditFidelity } from '../lib/image-edit-fidelity.ts';
import {ImageRequestQueue} from '../lib/image-request-queue.ts';
import { createRouteFixture, workflow } from './helpers/design-workflow-fixture.mjs';
import * as jsxRuntime from 'react/jsx-runtime';
import { renderToStaticMarkup } from 'react-dom/server';

test('stored screenshot failures distinguish upstream failures from review ambiguity', () => {
  assert.equal(failure.classifyGenerationFailure('HTTP 477; image_task_failed_or_requires_review; server_error'), 'task_review');
  assert.equal(failure.classifyGenerationFailure('HTTP 404; upstream_error; server_error'), 'upstream');
  assert.match(failure.generationFailureGuidance('HTTP 477'), /未说明是任务故障还是审核/);
  assert.equal(failure.isTransientRelayFailure(404), false);
  assert.equal(failure.isTransientRelayFailure(404, 'model_not_found'), false);
  assert.equal(failure.isTransientRelayFailure(404, 'upstream_error'), true);
  assert.equal(failure.isTransientRelayFailure(503, 'image_task_failed_or_requires_review'), false);
});

test('failed, queued and paused images never pretend generation is active', () => {
  for (const status of ['error', 'waiting', 'ready', undefined]) {
    assert.equal(failure.imagePlaceholder(status).busy, false);
    assert.doesNotMatch(failure.imagePlaceholder(status).text, /创作中/);
  }
  assert.equal(failure.imagePlaceholder('waiting', true).text, '已暂停 · 等待继续');
  // Pause does not abort a request already in flight.
  assert.equal(failure.imagePlaceholder('generating', true).busy, true);
});

const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
const source = page.slice(page.indexOf('async function callDesignApi('), page.indexOf('async function readSilhouette('));
test('actual image component renders spinner only for active requests', () => {
  const component = page.slice(page.indexOf('function GeneratedImage('), page.indexOf('function ShoeWorkspace('));
  const compiled = ts.transpileModule(component, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText;
  const Image = compileFunction(compiled + '\nreturn GeneratedImage;', ['exports', 'require', 'imagePlaceholder', 'LoaderCircle', 'Maximize2'])({}, (name) => {
    assert.equal(name, 'react/jsx-runtime'); return jsxRuntime;
  }, failure.imagePlaceholder, () => jsxRuntime.jsx('i', { 'data-spinner': true }), () => null);
  for (const status of ['error', 'waiting', 'generating']) {
    const html = renderToStaticMarkup(jsxRuntime.jsx(Image, { status, label: 'test' }));
    assert.equal(html.includes('data-spinner'), status === 'generating');
    assert.equal(html.includes('创作中'), status === 'generating');
  }
});

test('actual forwarding route preserves upstream classification and elapsed time', async () => {
  const planned = await workflow({ count: 1, materials: ['leather'], surfaces: ['midfoot'] });
  assert.equal(planned.calls.length, 1);
  const call = planned.calls[0];
  for (const [status, code, retryable] of [[404, 'upstream_error', true], [477, 'image_task_failed_or_requires_review', false], [404, 'model_not_found', false]]) {
    const route = createRouteFixture({ relayResults: [Response.json({ error: { message: 'fixture request id', code, type: 'server_error' } }, { status })] });
    const body = new FormData();
    for (const [key, value] of Object.entries({ ...call.fields, relayBaseUrl: 'https://fixture.invalid/v1', relayApiKey: 'fixture', relayModel: 'fixture-model' })) body.append(key, String(value));
    for (const file of call.files) body.append('images', file);
    const response = await route.POST(new Request('https://site.invalid/api/design', { method: 'POST', body }));
    const records = (await response.text()).trim().split('\n').map(line => JSON.parse(line));
    const error = records.find(record => record.type === 'error');
    assert.equal(error?.status, status);
    assert.equal(error.upstreamCode, code);
    assert.equal(error.retryable, retryable);
    assert.ok(error.elapsedMs >= 0);
  }
});
async function runTransport({ direct, status, code, slow = false, succeedSecond = false }) {
  let now = 1000, calls = 0;
  const context = {
    imageRequestQueue:new ImageRequestQueue(2),imageQueueEpoch:0,
    ...failure, appendImageEditFidelity, FormData, File, AbortController, DOMException, crypto,
    Date: { now: () => now },
    window: { setTimeout: () => 1, clearTimeout() {}, setInterval: () => 2, clearInterval() {} },
    localStorage: { getItem: () => direct ? JSON.stringify({ baseUrl: 'https://fixture.invalid', apiKey: 'fixture' }) : null },
    waitForRelayPressure: async () => {}, noteRelayPressure() {}, reportDesignProgress() {},
    recoverySafeImage: async image => image, CLIENT_DESIGN_TIMEOUT_MS: 960000, QUICK_RELAY_RETRY_MAX_MS: 45000,
    fetch: async (url, init) => {
      if (init.body.get('transport') === 'prepare-direct') return Response.json({ endpoint: 'https://fixture.invalid', model: 'fixture', prompt: 'unchanged design' });
      calls++;
      if (slow) now += 60000;
      if (succeedSecond && calls === 2) return Response.json(direct ? { data: [{ b64_json: 'fixture' }] } : { image: 'fixture' });
      return direct ? Response.json({ error: { code, type: 'server_error', message: 'fixture request id' } }, { status }) :
        new Response(JSON.stringify({ type: 'error', status, upstreamCode: code, error: 'fixture request id', retryable: failure.isTransientRelayFailure(status, code), elapsedMs: slow ? 60000 : 1 }) + '\n', { headers: { 'content-type': 'application/x-ndjson' } });
    },
  };
  const js = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
  const call = compileFunction(js + '\nreturn callDesignApi;', Object.keys(context))(...Object.values(context));
  let error, image;
  try { image = await call({ mode: 'master' }, []); } catch (e) { error = e; }
  return { calls, error, image };
}

for (const direct of [true, false]) {
  test(`${direct ? 'direct' : 'forwarded'}: quick upstream failure recovers exactly once`, async () => {
    const result = await runTransport({ direct, status: 404, code: 'upstream_error', succeedSecond: true });
    assert.equal(result.calls, 2);
    assert.equal(result.error, undefined);
    assert.ok(result.image);
  });
  test(`${direct ? 'direct' : 'forwarded'}: repeated upstream errors stop after two calls`, async () => {
    const result = await runTransport({ direct, status: 404, code: 'upstream_error' });
    assert.equal(result.calls, 2);
    assert.ok(result.error instanceof failure.RelayGenerationError);
  });
  test(`${direct ? 'direct' : 'forwarded'}: slow failure, review and ordinary 404 do not auto-retry`, async () => {
    for (const options of [{ status: 404, code: 'upstream_error', slow: true }, { status: 477, code: 'image_task_failed_or_requires_review' }, { status: 404, code: 'model_not_found' }]) {
      const result = await runTransport({ direct, ...options });
      assert.equal(result.calls, 1);
      assert.ok(result.error instanceof failure.RelayGenerationError);
      assert.equal(result.error.retryable, false);
    }
  });
}
