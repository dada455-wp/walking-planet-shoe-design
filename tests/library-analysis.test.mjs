import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import ts from 'typescript';

async function load(path, replacements = {}) {
  let source = readFileSync(new URL('../' + path, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
  for (const [from, to] of Object.entries(replacements)) source = source.replace(from, to);
  const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
  return import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'));
}
globalThis.__libraryDna = await load('lib/library-dna.ts');
const core = await load('lib/design-dna.ts', { "import { parseDesignDna, sourceCategories, type DesignDna } from './library-dna';": 'const {parseDesignDna,sourceCategories}=globalThis.__libraryDna;' });
const client = await load('lib/library-client.ts');
globalThis.__dnaCore = core;
let fixture;
const dbModule = await load('lib/library-db.ts', { "import { env } from 'cloudflare:workers';": 'const env = new Proxy({}, { get: (_, key) => globalThis.__dnaFixture[key] });', "import { parseDesignDna, type DesignDna } from './library-dna';": 'const {parseDesignDna}=globalThis.__libraryDna;' });
globalThis.__dnaDb = dbModule;
const fakeImports = {
  "import { libraryDb, libraryAssets, parseList } from '@/lib/library-db';": 'const {libraryDb,libraryAssets,parseList}=globalThis.__dnaDb;',
  "import { requireInternalAdmin } from '@/lib/internal-auth';": 'const requireInternalAdmin = async () => globalThis.__dnaFixture.denied ? {response: Response.json({error:"denied"},{status:403})} : {};',
  "import { analysisConfig, analysisPrompt, requestDesignDNA } from '@/lib/design-dna';": 'const {analysisConfig,analysisPrompt,requestDesignDNA}=globalThis.__dnaCore;',
  'const TIMEOUT_MS = 150_000;': 'const TIMEOUT_MS = 80;',
};
const analyze = await load('app/api/library/analyze/route.ts', fakeImports);
const intake = await load('app/api/library/intakes/route.ts', { ...fakeImports, "import { libraryAssets, libraryDb } from '@/lib/library-db';": 'const {libraryDb,libraryAssets}=globalThis.__dnaDb;' });
const library = await load('app/api/library/route.ts', {
  "import { parseDesignDna } from '@/lib/library-dna';": 'const {parseDesignDna}=globalThis.__libraryDna;',
  "import {\n  libraryAssets,\n  libraryDb,\n  parseList,\n  rowToEntry,\n  type LibraryEntry,\n} from '@/lib/library-db';": 'const {libraryAssets,libraryDb,parseList,rowToEntry}=globalThis.__dnaDb;',
  "import { requireInternalAdmin, requireInternalUser } from '@/lib/internal-auth';": 'const requireInternalAdmin = async () => ({}); const requireInternalUser = requireInternalAdmin;',
});
const structuredDna = {
  tier: 'daily', aliases: [], sourceCategories: ['鞋类'], season: '照片入库',
  sourceNote: '原鞋与成品照片对比', evidence: '照片视觉观察；无销售数据。',
  colors: [{ role: '主色', name: '灰蓝', hex: '#667788', percent: 70 }, { role: '辅色', name: '原鞋留白', hex: '#EEEEEA', percent: 20 }, { role: '强调色', name: '橙色', hex: '#E66B2E', percent: 10 }],
  colorRelation: '冷色主导，暖色小面积聚焦', colorTension: 4,
  expression: '后重前轻，保留前部留白', logoStrategy: '保持位置和识别性，仅随主色调整对比',
  meaning: '活力与稳定的平衡', transferability: '按其他鞋型的外侧可设计裁片重新分配冷暖比例，保护鞋舌、内侧、鞋口与鞋底。',
  production: '皮面遮罩喷色；保留原材质，待实鞋评估附着与耐折并先做试样。',
  commercialTags: ['冷暖对比'], commercialEvidence: '未验证销售表现。',
};
const upstreamDNA = { isUsableReference: true, isShoe: true, referenceType: 'shoe', summary: '冷暖分区与后跟焦点', confidence: 'high', observedChanges: ['外侧后跟增加橙色'], boundaries: ['原图观察：外侧皮面分色', '网站可用范围：仅外侧，保留鞋舌内里网面'], palette: ['灰蓝主色约70%', '橙色强调约10%'], composition: '后重前轻，原鞋留白', techniques: ['推断：皮面遮罩喷色'], materialFit: ['皮革'], emotion: ['推断：活力'], cultureElements: [], meaning: '未发现明确文化意义', reusablePatterns: ['暖色焦点与冷色基底形成比例关系'], avoidCopying: ['不复制品牌标识', '不改变鞋头正面'], uncertainties: ['光照可能影响色相判断'], designDna: structuredDna };
const request = (entryId, extra = {}) => new Request('https://site.test/api/library/analyze', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ entryId, relayBaseUrl: 'https://relay.example/v1/images/edits', relayApiKey: 'fixture-key', analysisModel: 'fixture-vision', ...extra }) });
const events = async (response) => (await response.text()).trim().split('\n').map(JSON.parse);
const savedFetch = globalThis.fetch;

test('cross-category editor saves structured DNA and projects palette; legacy edits preserve the extension', async () => {
  const entries = JSON.parse(readFileSync(new URL('../lib/design-dna-batch.json',import.meta.url),'utf8'));
  const current = {...entries[0], designDna: structuredClone(entries[0].designDna)};
  current.designDna.colors[0].name = '编辑后的陶土';
  const post = body => library.POST(new Request('https://site.test/api/library',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}));
  const saved = await post(current); assert.equal(saved.status,200);
  const savedEntry=(await saved.json()).entry;
  assert.equal(savedEntry.designDna.colors[0].name,'编辑后的陶土');
  assert.equal(savedEntry.palette[0],'编辑后的陶土 45%');
  const {designDna: _dna,...legacy}=savedEntry;
  const second=await post({...legacy,summary:'旧版编辑器变更'});
  assert.equal((await second.json()).entry.designDna.colors[0].name,'编辑后的陶土');
  current.designDna.colors[0].percent=40;
  assert.equal((await post(current)).status,400);
});

beforeEach(() => {
  const sqlite = new DatabaseSync(':memory:');
  for (const name of readdirSync(new URL('../drizzle/', import.meta.url)).filter((x) => x.endsWith('.sql')).sort()) sqlite.exec(readFileSync(new URL('../drizzle/' + name, import.meta.url), 'utf8').replaceAll('--> statement-breakpoint', ''));
  const db = { prepare(sql) {
    const operation = (params = []) => ({
      bind(...args) { return operation(args); },
      async first() { return sqlite.prepare(sql).get(...params) || null; },
      async all() { return { results: sqlite.prepare(sql).all(...params) }; },
      async run() { const result = sqlite.prepare(sql).run(...params); return { meta: { changes: Number(result.changes) } }; },
    }); return operation();
  }, async batch(ops) { sqlite.exec('BEGIN'); try { const results = []; for (const op of ops) results.push(await op.run()); sqlite.exec('COMMIT'); return results; } catch (e) { sqlite.exec('ROLLBACK'); throw e; } } };
  const assets = new Map();
  const bucket = { async put(key, body, options) { const bytes = await new Response(body).arrayBuffer(); assets.set(key, { size: bytes.byteLength, httpMetadata: options.httpMetadata, arrayBuffer: async () => bytes }); }, async get(key) { return assets.get(key); }, async delete(key) { assets.delete(key); } };
  fixture = { DB: db, LIBRARY_ASSETS: bucket, sqlite, assets, denied: false, calls: [] };
  globalThis.__dnaFixture = fixture;
  globalThis.fetch = async (url, init) => { fixture.calls.push({ url, init, body: JSON.parse(init.body) }); return Response.json({ choices: [{ message: { content: JSON.stringify(upstreamDNA) } }] }); };
});
afterEach(() => { globalThis.fetch = savedFetch; fixture.sqlite.close(); });

async function upload(mode = 'paired') {
  const form = new FormData(); form.set('mode', mode); form.set('name', '测试参考'); form.set('note', '分析重点：保留网面');
  const photo = () => new File([Uint8Array.from([137,80,78,71])], 'test.png', { type: 'image/png' });
  if (mode === 'paired') form.append('originals', photo()); form.append('designs', photo());
  const response = await intake.POST(new Request('https://site.test/api/library/intakes', { method: 'POST', body: form }));
  assert.equal(response.status, 200); return (await response.json()).entryId;
}
test('paired upload → real route sends labeled images → atomically activates structured DNA → fresh library reads it', async () => {
  const id = await upload();
  fixture.sqlite.prepare("INSERT INTO design_library_entries (id,name,category,status,summary,created_at,updated_at) VALUES ('test-rule','规则','rule','active','网面不改色','now','now')").run();
  const stream = await events(await analyze.POST(request(id)));
  assert.equal(stream.at(-1).ok, true);
  const call = fixture.calls[0]; assert.equal(call.url, 'https://relay.example/v1/chat/completions');
  assert.equal(call.init.redirect, 'manual');
  const content = call.body.messages[0].content;
  assert.equal(content.filter((x) => x.type === 'image_url').length, 2);
  assert.ok(content.some((x) => x.text?.includes('原鞋照片 1')));
  assert.ok(content.some((x) => x.text?.includes('设计成品照片 1')));
  assert.match(content[0].text, /网面不改色/);
  const result = await (await library.GET(new Request('https://site.test/api/library'))).json();
  const entry = result.entries.find((x) => x.id === id);
  assert.equal(entry.status, 'active'); assert.deepEqual(entry.analysis.dna.reusablePatterns, upstreamDNA.reusablePatterns);
  assert.deepEqual(entry.analysis.dna.cultureElements, []); assert.equal(entry.analysis.status, 'completed');
  assert.equal(entry.designDna.colors.reduce((sum, color) => sum + color.percent, 0), 100);
  assert.deepEqual(entry.designDna.sourceCategories, ['鞋类']);
  assert.equal(JSON.stringify(result).includes('fixture-key'), false);
});
test('single-group cross-category photos are automatically structured and activated without pretending before/after certainty', async () => {
  const crossCategory = { ...upstreamDNA, isShoe: false, referenceType: 'cross_category',
    summary: '汽车银灰与荧光黄速度层次', designDna: { ...structuredDna, sourceCategories: ['汽车'], sourceNote: '汽车灵感照片', colors: [{ role: '主色', name: '合金银', hex: '#A8ADB2', percent: 75 }, { role: '强调色', name: '荧光黄', hex: '#E5F14A', percent: 15 }, { role: '压重色', name: '炭黑', hex: '#24272A', percent: 10 }] } };
  globalThis.fetch = async (url, init) => { fixture.calls.push({ url, init, body: JSON.parse(init.body) }); return Response.json({ choices: [{ message: { content: JSON.stringify(crossCategory) } }] }); };
  const id = await upload('design_only'); await events(await analyze.POST(request(id)));
  const row = fixture.sqlite.prepare('SELECT analysis_json FROM design_reference_intakes WHERE entry_id=?').get(id);
  const dna = JSON.parse(row.analysis_json); assert.equal(dna.mode, 'design_only'); assert.equal(dna.confidence, 'medium');
  assert.match(dna.uncertainties[0], /无法确认/); assert.equal(fixture.calls[0].body.messages[0].content.filter((x) => x.type === 'image_url').length, 1);
  const saved = fixture.sqlite.prepare('SELECT status, design_dna FROM design_library_entries WHERE id=?').get(id);
  assert.equal(saved.status, 'active'); assert.deepEqual(JSON.parse(saved.design_dna).sourceCategories, ['汽车']);
});
test('blank analysis model automatically uses the library default and activates uploaded DNA', async () => {
  const id = await upload(); const response = await analyze.POST(request(id, { analysisModel: '' }));
  assert.equal((await events(response)).at(-1).ok, true);
  assert.equal(fixture.calls[0].body.model, 'gpt-5.6-sol');
  assert.equal(fixture.sqlite.prepare('SELECT status FROM design_reference_intakes WHERE entry_id=?').get(id).status, 'completed');
  assert.equal(fixture.sqlite.prepare('SELECT status FROM design_library_entries WHERE id=?').get(id).status, 'active');
});
test('missing relay credentials retains uploaded assets without turning a pending item into a failed analysis', async () => {
  const id = await upload(); const response = await analyze.POST(request(id, { relayApiKey: '', analysisModel: '' }));
  assert.equal(response.status, 400); assert.equal(fixture.calls.length, 0); assert.equal(fixture.assets.size, 2);
  assert.equal(fixture.sqlite.prepare('SELECT status FROM design_reference_intakes WHERE entry_id=?').get(id).status, 'pending_analysis');
});
test('empty response does not activate DNA; retry uses saved photos and succeeds', async () => {
  const id = await upload(); globalThis.fetch = async () => new Response('');
  assert.match((await events(await analyze.POST(request(id)))).at(-1).error, /空内容|非标准/);
  assert.equal(fixture.sqlite.prepare('SELECT status FROM design_library_entries WHERE id=?').get(id).status, 'draft');
  globalThis.fetch = async () => Response.json({ choices: [{ message: { content: JSON.stringify(upstreamDNA) } }] });
  assert.equal((await events(await analyze.POST(request(id)))).at(-1).ok, true);
  assert.equal(fixture.assets.size, 2);
});
test('concurrent clicks for same record issue one request; completed record never incurs a duplicate analysis', async () => {
  const id = await upload(); let resolve;
  globalThis.fetch = () => new Promise((r) => { resolve = r; });
  const first = await analyze.POST(request(id));
  const second = await analyze.POST(request(id)); assert.equal(second.status, 409);
  resolve(Response.json({ choices: [{ message: { content: JSON.stringify(upstreamDNA) } }] }));
  await events(first); const third = await analyze.POST(request(id)); assert.equal((await third.json()).alreadyCompleted, true);
});
test('unsupported model HTTP errors are actionable and do not expose relay response secrets', async () => {
  const id = await upload(); globalThis.fetch = async () => new Response('secret diagnostic fixture-key', { status: 404 });
  const result = (await events(await analyze.POST(request(id)))).at(-1);
  assert.match(result.error, /HTTP 404/); assert.equal(result.error.includes('fixture-key'), false);
});
test('bounded timeout returns failure and leaves original images available for retry', async () => {
  const id = await upload(); globalThis.fetch = async (_, init) => new Promise((_, reject) => init.signal.addEventListener('abort', () => reject(new Error('aborted'))));
  const result = (await events(await analyze.POST(request(id)))).at(-1);
  assert.match(result.error, /超|中断/); assert.equal(fixture.assets.size, 2);
  assert.equal(fixture.sqlite.prepare('SELECT status FROM design_reference_intakes WHERE entry_id=?').get(id).status, 'failed');
});
test('non-admin cannot submit analysis', async () => { fixture.denied = true; assert.equal((await analyze.POST(request('any'))).status, 403); });
test('malformed body and missing reference fail without calls', async () => {
  assert.equal((await analyze.POST(new Request('https://site.test', { method: 'POST', body: 'null' }))).status, 400);
  assert.equal((await analyze.POST(request('missing'))).status, 404); assert.equal(fixture.calls.length, 0);
});
test('incomplete JSON/non-shoe result is rejected; no placeholder is labeled analyzed', () => {
  assert.throws(() => core.parseDesignDNA('{}', 'paired'));
  assert.throws(() => core.parseDesignDNA(JSON.stringify({ ...upstreamDNA, boundaries: [] }), 'paired'));
  assert.throws(() => core.parseDesignDNA(JSON.stringify({ ...upstreamDNA, designDna: { ...structuredDna, colors: structuredDna.colors.slice(0, 1) } }), 'paired'), /DNA 结构不完整/);
  assert.doesNotThrow(() => core.parseDesignDNA(JSON.stringify({ ...upstreamDNA, isShoe: false, referenceType: 'cross_category', designDna: { ...structuredDna, sourceCategories: ['艺术'] } }), 'design_only'));
  assert.throws(() => core.parseDesignDNA(JSON.stringify({ ...upstreamDNA, isShoe: false, referenceType: 'cross_category' }), 'paired'), /原鞋/);
  assert.throws(() => core.parseDesignDNA('not-json', 'paired'));
});
test('temporary model failure automatically falls back to another compatible vision model', async () => {
  const id = await upload();
  globalThis.fetch = async (url, init) => {
    const body = JSON.parse(init.body); fixture.calls.push({ url, init, body });
    if (body.model === 'gpt-5.6-sol') return new Response('', { status: 503 });
    return Response.json({ choices: [{ message: { content: JSON.stringify(upstreamDNA) } }] });
  };
  const result = (await events(await analyze.POST(request(id)))).at(-1);
  assert.equal(result.ok, true);
  assert.deepEqual(fixture.calls.slice(0, 2).map(call => call.body.model), ['gpt-5.6-sol', 'gpt-5.5']);
});
test('malformed structured DNA is automatically repaired once before activation', async () => {
  const id = await upload(); let calls = 0;
  globalThis.fetch = async (url, init) => {
    fixture.calls.push({ url, init, body: JSON.parse(init.body) }); calls++;
    const result = calls === 1 ? { ...upstreamDNA, designDna: { ...structuredDna, colors: structuredDna.colors.slice(0, 1) } } : upstreamDNA;
    return Response.json({ choices: [{ message: { content: JSON.stringify(result) } }] });
  };
  const result = (await events(await analyze.POST(request(id)))).at(-1);
  assert.equal(result.ok, true); assert.equal(calls, 2);
  assert.equal(fixture.calls[1].body.messages.length, 3);
  assert.equal(fixture.sqlite.prepare('SELECT status FROM design_library_entries WHERE id=?').get(id).status, 'active');
});
test('endpoint resolution supports existing image URLs, host roots, and full chat URLs', () => {
  for (const baseUrl of ['https://relay.example', 'https://relay.example/v1', 'https://relay.example/v1/images/edits', 'https://relay.example/v1/chat/completions'])
    assert.equal(core.analysisConfig({ baseUrl, apiKey: 'key', model: 'vision' }).endpoint, 'https://relay.example/v1/chat/completions');
  for (const baseUrl of ['http://relay.example', 'https://localhost', 'https://127.0.0.1', 'https://user:pass@relay.example'])
    assert.throws(() => core.analysisConfig({ baseUrl, apiKey: 'key', model: 'vision' }));
});
test('separate uploads of the same photos are independent, including the next upload while one is being analyzed', async () => {
  const one = await upload(), two = await upload(); assert.notEqual(one, two); assert.equal(fixture.assets.size, 4);
  await events(await analyze.POST(request(one))); await events(await analyze.POST(request(two)));
  assert.equal(fixture.sqlite.prepare("SELECT count(*) as n FROM design_reference_intakes WHERE status='completed'").get().n, 2);
});
test('interrupted lease can be retried; deleted entries are never recreated by late results', async () => {
  const id = await upload();
  fixture.sqlite.prepare("UPDATE design_reference_intakes SET status='analyzing', updated_at='2000-01-01T00:00:00.000Z' WHERE entry_id=?").run(id);
  assert.equal((await events(await analyze.POST(request(id)))).at(-1).ok, true);
  const deleted = await upload();
  globalThis.fetch = async () => { fixture.sqlite.prepare('DELETE FROM design_library_entries WHERE id=?').run(deleted); fixture.sqlite.prepare('DELETE FROM design_reference_intakes WHERE entry_id=?').run(deleted); return Response.json({ choices: [{ message: { content: JSON.stringify(upstreamDNA) } }] }); };
  assert.match((await events(await analyze.POST(request(deleted)))).at(-1).error, /删除|接管/);
  assert.equal(fixture.sqlite.prepare('SELECT id FROM design_library_entries WHERE id=?').get(deleted), undefined);
});
test('unanalysed uploads cannot be enabled through status or editor endpoints', async () => {
  const id = await upload();
  const patch = await library.PATCH(new Request('https://site.test', { method: 'PATCH', body: JSON.stringify({ id, status: 'active' }) }));
  assert.equal(patch.status, 409);
  const edit = await library.POST(new Request('https://site.test', { method: 'POST', body: JSON.stringify({ id, name: '草稿', status: 'active' }) }));
  assert.equal(edit.status, 409);
});
test('client handles split stream messages and only reports completed on explicit success', async () => {
  globalThis.localStorage = { getItem: () => '{}' };
  const chunks = ['{"stage":"ana', 'lyzing","message":"分析中"}\n{"ok":true,', '"message":"已启用"}\n'];
  globalThis.fetch = async () => new Response(new ReadableStream({ start(c) { for (const chunk of chunks) c.enqueue(new TextEncoder().encode(chunk)); c.close(); } }), { headers: { 'content-type': 'application/x-ndjson' } });
  const progress = []; await client.analyzeLibraryPhotos('id', (message) => progress.push(message));
  assert.deepEqual(progress, ['分析中', '已启用']);
  delete globalThis.localStorage;
});
test('client rejects truncated stream and empty success JSON instead of claiming DNA was activated', async () => {
  globalThis.localStorage = { getItem: () => '{}' };
  globalThis.fetch = async () => new Response('{"message":"处理中"}\n', { headers: { 'content-type': 'application/x-ndjson' } });
  await assert.rejects(client.analyzeLibraryPhotos('id', () => {}), /中断/);
  globalThis.fetch = async () => Response.json({});
  await assert.rejects(client.analyzeLibraryPhotos('id', () => {}), /未收到/);
  delete globalThis.localStorage;
});
