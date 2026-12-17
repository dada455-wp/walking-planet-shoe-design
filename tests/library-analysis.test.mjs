import * as rulebook from '../lib/sneaker-rulebook.ts';
globalThis.__rulebook=rulebook;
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
globalThis.__designRulePolicy = await load('lib/design-rule-policy.ts', {"export {lockedLiveRuleReferences} from './sneaker-rulebook.ts';": 'export const lockedLiveRuleReferences=globalThis.__rulebook.lockedLiveRuleReferences;'});
globalThis.__referenceCSeeds = JSON.parse(readFileSync(new URL('../lib/reference-c-seeds.json', import.meta.url), 'utf8'));
const core = await load('lib/design-dna.ts', { "import { parseDesignDna, sourceCategories, type DesignDna, type RegionStrategy } from './library-dna';": 'const {parseDesignDna,sourceCategories}=globalThis.__libraryDna;' });
const client = await load('lib/library-client.ts');
globalThis.__dnaCore = core;
let fixture;
const dbModule = await load('lib/library-db.ts', {
  "import { env } from 'cloudflare:workers';": 'const env = new Proxy({}, { get: (_, key) => globalThis.__dnaFixture[key] });',
  "import { parseDesignDna, type DesignDna } from './library-dna';": 'const {parseDesignDna}=globalThis.__libraryDna;',
});
globalThis.__dnaDb = dbModule;
const fakeImports = {
  "import {SNEAKER_RULEBOOK_VERSION} from '@/lib/sneaker-rulebook';": 'const {SNEAKER_RULEBOOK_VERSION}=globalThis.__rulebook;',
  "import {lockedLibraryRuleMutation,LOCKED_RULE_MUTATION_MESSAGE} from '@/lib/sneaker-rulebook';": 'const {lockedLibraryRuleMutation,LOCKED_RULE_MUTATION_MESSAGE}=globalThis.__rulebook;',
  "import { libraryDb } from '@/lib/library-db';": 'const {libraryDb}=globalThis.__dnaDb;',
  "import { requireInternalAdmin } from '@/lib/internal-auth';": 'const requireInternalAdmin = async () => globalThis.__dnaFixture.denied ? {response: Response.json({error:"denied"},{status:403})} : {};',
  "import { projectDesignDNA, type PhotoSignals } from '@/lib/design-dna';": 'const {projectDesignDNA}=globalThis.__dnaCore;',
};
const analyze = await load('app/api/library/analyze/route.ts', fakeImports);
const intake = await load('app/api/library/intakes/route.ts', {
  ...fakeImports,
  "import { libraryAssets, libraryDb } from '@/lib/library-db';": 'const {libraryDb,libraryAssets}=globalThis.__dnaDb;',
});
const library = await load('app/api/library/route.ts', {
  "import {lockedLibraryRuleMutation,LOCKED_RULE_MUTATION_MESSAGE} from '@/lib/sneaker-rulebook';": 'const {lockedLibraryRuleMutation,LOCKED_RULE_MUTATION_MESSAGE}=globalThis.__rulebook;',
  "import { parseDesignDna } from '@/lib/library-dna';": 'const {parseDesignDna}=globalThis.__libraryDna;',
  "import {\n  libraryAssets,\n  libraryDb,\n  parseList,\n  rowToEntry,\n  type LibraryEntry,\n} from '@/lib/library-db';": 'const {libraryAssets,libraryDb,parseList,rowToEntry}=globalThis.__dnaDb;',
  "import { requireInternalAdmin, requireInternalUser } from '@/lib/internal-auth';": 'const requireInternalAdmin = async () => ({user:{id: "test-admin", role: "admin"}}); const requireInternalUser = requireInternalAdmin;',
  "import referenceCSeeds from '@/lib/reference-c-seeds.json';": 'const referenceCSeeds=globalThis.__referenceCSeeds;',
  "import styleCases from '@/lib/style-cases-v4168.json';": "const styleCases="+readFileSync(new URL("../lib/style-cases-v4168.json",import.meta.url),"utf8")+";",
  "import inspirationV10Seeds from '@/lib/inspiration-v10-seeds.json';": 'const inspirationV10Seeds='+readFileSync(new URL('../lib/inspiration-v10-seeds.json',import.meta.url),'utf8')+';',
  "import referenceDSeeds from '@/lib/reference-d-seeds.json';": 'const referenceDSeeds='+readFileSync(new URL('../lib/reference-d-seeds.json',import.meta.url),'utf8')+';',
  "import { designRuleSupersedence, SUPERSEDED_DESIGN_RULE_IDS } from '@/lib/design-rule-policy';": 'const {designRuleSupersedence,SUPERSEDED_DESIGN_RULE_IDS}=globalThis.__designRulePolicy;',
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
const regionIds = ['toe', 'forefoot', 'midfoot', 'quarter', 'heel', 'sidewall', 'sole'];
const group = (colors, brightness, saturation, contrast, candidate = 'balanced') => ({
  colors, brightness, saturation, contrast,
  regions: regionIds.map((region, index) => ({
    region,
    colors: [{ hex: colors[Math.min(index, colors.length - 1)].hex, percent: 100 }],
    coverage: [13, 18, 25, 19, 15, 10, 7][index],
    brightness: Math.max(0, brightness - index * .025),
    saturation,
    contrast: Math.min(1, contrast + index * .025),
    edgeDensity: index === 2 ? .38 : .16,
    technique: { gradient: .01, hardMask: .01, distress: .02, speckle: .01, brush: .01, direction: 'horizontal' },
  })),
  silhouette: { aspectRatio: candidate === 'high_top' ? .72 : .44, upperCoverage: candidate === 'high_top' ? .28 : .1, edgeDensity: .18, candidate },
});
const signals = {
  original: group([{ hex: '#D0D0D0', percent: 80 }, { hex: '#303030', percent: 20 }], .68, .08, .24),
  design: (() => {
    const value = group([{ hex: '#607080', percent: 69 }, { hex: '#E06020', percent: 21 }, { hex: '#202020', percent: 10 }], .46, .52, .55);
    value.regions[2].technique = { gradient: .48, hardMask: .04, distress: .12, speckle: .02, brush: .18, direction: 'horizontal' };
    value.regions[3].technique = { gradient: .08, hardMask: .12, distress: .52, speckle: .28, brush: .38, direction: 'mixed' };
    return value;
  })(),
};
const request = (entryId, extra = {}) => new Request('https://site.test/api/library/analyze', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ entryId, photoSignals: signals, ...extra }) });
const events = async (response) => (await response.text()).trim().split('\n').filter(Boolean).map(JSON.parse);
const savedFetch = globalThis.fetch;
const savedDocument = globalThis.document;
const savedCreateImageBitmap = globalThis.createImageBitmap;

test('cross-category editor saves structured DNA and projects palette; legacy edits preserve the extension', async () => {
  const entries = JSON.parse(readFileSync(new URL('../lib/design-dna-batch.json', import.meta.url), 'utf8'));
  const current = { ...entries[0], designDna: structuredClone(entries[0].designDna) };
  current.designDna.colors[0].name = '编辑后的陶土';
  const post = body => library.POST(new Request('https://site.test/api/library', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }));
  const saved = await post(current); assert.equal(saved.status, 200);
  const savedEntry = (await saved.json()).entry;
  assert.equal(savedEntry.designDna.colors[0].name, '编辑后的陶土');
  assert.equal(savedEntry.palette[0], '编辑后的陶土 45%');
  const { designDna: _dna, ...legacy } = savedEntry;
  const second = await post({ ...legacy, summary: '旧版编辑器变更' });
  assert.equal((await second.json()).entry.designDna.colors[0].name, '编辑后的陶土');
  current.designDna.colors[0].percent = 40;
  assert.equal((await post(current)).status, 400);
});

beforeEach(() => {
  const sqlite = new DatabaseSync(':memory:');
  for (const name of readdirSync(new URL('../drizzle/', import.meta.url)).filter((value) => value.endsWith('.sql')).sort()) sqlite.exec(readFileSync(new URL('../drizzle/' + name, import.meta.url), 'utf8').replaceAll('--> statement-breakpoint', ''));
  const db = {
    prepare(sql) {
      const operation = (params = []) => ({
        bind(...args) { return operation(args); },
        async first() { return sqlite.prepare(sql).get(...params) || null; },
        async all() { return { results: sqlite.prepare(sql).all(...params) }; },
        async run() { const result = sqlite.prepare(sql).run(...params); return { meta: { changes: Number(result.changes) } }; },
      });
      return operation();
    },
    async batch(ops) { sqlite.exec('BEGIN'); try { const results = []; for (const op of ops) results.push(await op.run()); sqlite.exec('COMMIT'); return results; } catch (error) { sqlite.exec('ROLLBACK'); throw error; } },
  };
  const assets = new Map();
  const bucket = {
    async put(key, body, options) { const bytes = await new Response(body).arrayBuffer(); assets.set(key, { size: bytes.byteLength, httpMetadata: options.httpMetadata, arrayBuffer: async () => bytes }); },
    async get(key) { return assets.get(key); },
    async delete(key) { assets.delete(key); },
  };
  fixture = { DB: db, LIBRARY_ASSETS: bucket, sqlite, assets, denied: false, fetchCalls: [] };
  globalThis.__dnaFixture = fixture;
  globalThis.fetch = async (...args) => { fixture.fetchCalls.push(args); throw new Error('project analysis must not call an external service'); };
});

afterEach(() => {
  globalThis.fetch = savedFetch;
  globalThis.document = savedDocument;
  globalThis.createImageBitmap = savedCreateImageBitmap;
  fixture.sqlite.close();
});

test('library read self-heals the 12 C reference records when deployment migrations were skipped', async () => {
  fixture.sqlite.exec("DELETE FROM design_library_entries WHERE source_type='user_curated_c_43'");
  assert.equal(fixture.sqlite.prepare("SELECT count(*) AS count FROM design_library_entries WHERE source_type='user_curated_c_43'").get().count, 0);
  const response = await library.GET(new Request('https://site.test/api/library'));
  assert.equal(response.status, 200);
  assert.equal(fixture.sqlite.prepare("SELECT count(*) AS count FROM design_library_entries WHERE source_type='user_curated_c_43'").get().count, 12);
});

test('V3.47 archives all strap permissions and activates a no-added-straps rule', () => {
  const previous = fixture.sqlite.prepare("SELECT * FROM design_library_entries WHERE id='rule-v236-outer-upper-logo-toe'").get();
  const rule = fixture.sqlite.prepare("SELECT * FROM design_library_entries WHERE id='rule-v237-strap-eligibility'").get();
  const current = fixture.sqlite.prepare("SELECT * FROM design_library_entries WHERE id='rule-v347-no-added-straps'").get();
  assert.equal(previous.status, 'archived');
  assert.equal(rule.status, 'archived');
  assert.equal(current.status, 'active');
  assert.equal(current.category, 'rule');
  for (const phrase of ['取消新增绑带能力', '任何鞋型', '不得生成', '原鞋不存在的绑带', '二维色带', '不得改变鞋体结构']) assert.ok(current.summary.includes(phrase), phrase);
  assert.ok(fixture.sqlite.prepare("SELECT count(*) AS count FROM design_library_entries WHERE id <> 'rule-v237-strap-eligibility'").get().count >= 30);
});

test('strap photo prefilter remains disabled for every shoe structure', () => {
  const eligible = group([{ hex: '#334455', percent: 100 }], .4, .3, .5, 'high_top');
  const sole = eligible.regions.find(item => item.region === 'sole');
  sole.coverage = 16; sole.edgeDensity = .24; sole.contrast = .45;
  assert.equal(core.strapPhotoPrefilter(eligible).eligible, false);
  assert.match(core.strapPhotoPrefilter(eligible).note, /照片粗筛不自动授权新增结构绑带/);
  for (const change of [
    signal => { signal.silhouette.candidate = 'balanced'; },
    signal => { signal.regions.find(item => item.region === 'sole').coverage = 10; },
    signal => { signal.regions.find(item => item.region === 'sole').edgeDensity = .08; },
  ]) {
    const rejected = structuredClone(eligible); change(rejected);
    assert.equal(core.strapPhotoPrefilter(rejected).eligible, false);
  }
  assert.equal(core.strapPhotoPrefilter(undefined).eligible, false);
});

async function upload(mode = 'paired', name = '测试参考') {
  const form = new FormData(); form.set('mode', mode); form.set('name', name); form.set('note', '分析重点：保留网面');
  const photo = () => new File([Uint8Array.from([137, 80, 78, 71])], 'test.png', { type: 'image/png' });
  if (mode === 'paired') form.append('originals', photo());
  form.append('designs', photo());
  const response = await intake.POST(new Request('https://site.test/api/library/intakes', { method: 'POST', body: form }));
  assert.equal(response.status, 200);
  return (await response.json()).entryId;
}

test('paired upload → project analysis → atomic activation → fresh library reads complete DNA', async () => {
  const id = await upload();
  fixture.sqlite.prepare("INSERT INTO design_library_entries (id,name,category,status,summary,created_at,updated_at) VALUES ('test-rule','规则','rule','active','网面不改色','now','now')").run();
  const stream = await events(await analyze.POST(request(id, { relayBaseUrl: 'https://unused.example', relayApiKey: 'must-not-be-used' })));
  assert.equal(stream.at(-1).ok, true);
  assert.equal(fixture.fetchCalls.length, 0);
  const result = await (await library.GET(new Request('https://site.test/api/library'))).json();
  const entry = result.entries.find((value) => value.id === id);
  assert.equal(entry.status, 'active');
  assert.equal(entry.analysis.status, 'completed');
  assert.equal(entry.analysis.dna.version, 5);
  assert.equal(entry.analysis.dna.regionAnalysis.length, 7);
  assert.equal(entry.designDna.regionStrategies.length, 7);
  assert.equal(entry.designDna.colors.reduce((sum, color) => sum + color.percent, 0), 100);
  assert.deepEqual(entry.designDna.sourceCategories, ['鞋类']);
  assert.match(entry.designDna.evidence, /本项目直接读取/);
  assert.equal(JSON.stringify(result).includes('must-not-be-used'), false);
});

test('single-group cross-category photo is structured and activated from its project signals', async () => {
  const id = await upload('design_only', '汽车速度配色');
  assert.equal((await events(await analyze.POST(request(id, { photoSignals: { design: signals.design } })))).at(-1).ok, true);
  const row = fixture.sqlite.prepare('SELECT analysis_json FROM design_reference_intakes WHERE entry_id=?').get(id);
  const dna = JSON.parse(row.analysis_json);
  assert.equal(dna.mode, 'design_only');
  assert.equal(dna.confidence, 'low');
  assert.deepEqual(dna.designDna.sourceCategories, ['汽车']);
  assert.match(dna.uncertainties.join(''), /像素采样/);
  assert.equal(fixture.sqlite.prepare('SELECT status FROM design_library_entries WHERE id=?').get(id).status, 'active');
});

test('missing project photo signals retains the upload as pending', async () => {
  const id = await upload();
  const response = await analyze.POST(new Request('https://site.test/api/library/analyze', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ entryId: id }) }));
  assert.equal(response.status, 400);
  assert.match((await response.json()).error, /刷新网站/);
  assert.equal(fixture.assets.size, 2);
  assert.equal(fixture.sqlite.prepare('SELECT status FROM design_reference_intakes WHERE entry_id=?').get(id).status, 'pending_analysis');
});

test('invalid extracted colors do not activate DNA and the saved photos remain retryable', async () => {
  const id = await upload();
  const invalid = { design: { ...signals.design, colors: [{ hex: 'invalid', percent: 100 }] } };
  assert.match((await events(await analyze.POST(request(id, { photoSignals: invalid })))).at(-1).error, /有效颜色/);
  assert.equal(fixture.sqlite.prepare('SELECT status FROM design_library_entries WHERE id=?').get(id).status, 'draft');
  assert.equal(fixture.sqlite.prepare('SELECT status FROM design_reference_intakes WHERE entry_id=?').get(id).status, 'failed');
  assert.equal(fixture.assets.size, 2);
  assert.equal((await events(await analyze.POST(request(id)))).at(-1).ok, true);
});

test('completed records are idempotent and do not generate a second DNA analysis', async () => {
  const id = await upload();
  assert.equal((await events(await analyze.POST(request(id)))).at(-1).ok, true);
  const second = await analyze.POST(request(id));
  assert.equal((await second.json()).alreadyCompleted, true);
});

test('completed V2 records are upgraded to visual-technique DNA', async () => {
  const id = await upload();
  assert.equal((await events(await analyze.POST(request(id)))).at(-1).ok, true);
  fixture.sqlite.prepare("UPDATE design_reference_intakes SET status='completed', analysis_json='{\"version\":2}' WHERE entry_id=?").run(id);
  assert.equal((await events(await analyze.POST(request(id)))).at(-1).ok, true);
  const dna = JSON.parse(fixture.sqlite.prepare('SELECT analysis_json FROM design_reference_intakes WHERE entry_id=?').get(id).analysis_json);
  assert.equal(dna.version, 5);
  assert.equal(dna.regionAnalysis.length, 7);
  assert.match(dna.techniques.join(''), /渐变|做旧|喷点|笔触/);
});

test('non-admin, malformed body, and missing reference are rejected without project mutation', async () => {
  fixture.denied = true;
  assert.equal((await analyze.POST(request('any'))).status, 403);
  fixture.denied = false;
  assert.equal((await analyze.POST(new Request('https://site.test', { method: 'POST', body: 'null' }))).status, 400);
  assert.equal((await analyze.POST(request('missing'))).status, 404);
});

test('project DNA generator validates colors and preserves legacy parser safeguards', () => {
  const dna = core.projectDesignDNA({ mode: 'paired', name: '鞋类样本', note: '', rules: [], signals });
  assert.equal(dna.designDna.colors.reduce((sum, color) => sum + color.percent, 0), 100);
  assert.deepEqual(dna.designDna.sourceCategories, ['鞋类']);
  assert.equal(dna.version, 5);
  assert.equal(dna.regionAnalysis.length, 7);
  assert.match(dna.regionAnalysis.find((item) => item.region === '中腰／Logo 区').technique, /渐变|手绘|遮罩/);
  assert.match(dna.regionAnalysis.find((item) => item.region === '后腰外侧').technique, /做旧|喷点/);
  assert.match(dna.innovationDirections.join(''), /历史记录之外的新因素/);
  assert.match(globalThis.__libraryDna.designDnaPrompt(dna.designDna), /工艺最后选择/);
  assert.match(readFileSync(new URL('../app/api/design/route.ts', import.meta.url), 'utf8'), /MASTER DESIGN TASK/);
  assert.match(core.targetShoeStructurePrompt(signals.design), /当前上传原鞋粗略视觉证据.*不是鞋型、材质或接缝识别结论/);
  assert.match(core.targetShoeStructurePrompt(signals.design), /七个纵向部位只当作找图证据/);
  assert.match(core.targetShoeStructurePrompt(signals.design), /锁定层、可设计实体层、条件参与层/);
  assert.match(core.targetShoeStructurePrompt(signals.design), /动态构图关系图.*主锚点.*连续节点.*回声节点/);
  assert.match(core.targetShoeStructurePrompt(signals.design), /不再分别追加FRONT、REAR、LOWER任务/);
  assert.match(core.targetShoeStructurePrompt(signals.design), /完整焦点、Logo与承载面关系或长路径/);
  assert.match(core.targetShoeStructurePrompt(signals.design), /点睛、单主面、局部分组、跨区联动和长幅全景/);
  const highTop = core.projectDesignDNA({ mode: 'paired', name: '高帮篮球鞋样本', note: '', rules: [], signals });
  assert.equal(highTop.shoeType, '高帮／篮球鞋型');
  assert.throws(() => core.projectDesignDNA({ mode: 'paired', name: '', note: '', rules: [], signals: { design: { ...signals.design, colors: [] } } }));
  assert.throws(() => core.parseDesignDNA('{}', 'paired'));
  assert.throws(() => core.parseDesignDNA(JSON.stringify({ ...upstreamDNA, boundaries: [] }), 'paired'));
  assert.doesNotThrow(() => core.parseDesignDNA(JSON.stringify({ ...upstreamDNA, isShoe: false, referenceType: 'cross_category', designDna: { ...structuredDna, sourceCategories: ['艺术'] } }), 'design_only'));
});

test('separate uploads of the same photos are independently analyzed', async () => {
  const one = await upload(), two = await upload();
  assert.notEqual(one, two); assert.equal(fixture.assets.size, 4);
  await events(await analyze.POST(request(one))); await events(await analyze.POST(request(two)));
  assert.equal(fixture.sqlite.prepare("SELECT count(*) as n FROM design_reference_intakes WHERE status='completed'").get().n, 2);
});

test('stale analyzing leases can be retried through the project route', async () => {
  const id = await upload();
  fixture.sqlite.prepare("UPDATE design_reference_intakes SET status='analyzing', updated_at='2000-01-01T00:00:00.000Z' WHERE entry_id=?").run(id);
  assert.equal((await events(await analyze.POST(request(id)))).at(-1).ok, true);
});

test('unanalysed uploads cannot be enabled through status or editor endpoints', async () => {
  const id = await upload();
  const patch = await library.PATCH(new Request('https://site.test', { method: 'PATCH', body: JSON.stringify({ id, status: 'active' }) }));
  assert.equal(patch.status, 409);
  const edit = await library.POST(new Request('https://site.test', { method: 'POST', body: JSON.stringify({ id, name: '草稿', status: 'active' }) }));
  assert.equal(edit.status, 409);
});

function installPhotoSamplingDom(textured = false) {
  globalThis.createImageBitmap = async () => ({ width: 2, height: 2, close() {} });
  globalThis.document = { ['createElement']: () => {
    const canvas = {
      width: 0, height: 0,
      getContext: () => ({ fillStyle: '', fillRect() {}, drawImage() {}, getImageData: () => {
        const pixels = new Uint8ClampedArray(canvas.width * canvas.height * 4);
        for (let index = 0; index < pixels.length; index += 4) pixels.set([255, 255, 255, 255], index);
        for (let y = Math.round(canvas.height * .3); y <= Math.round(canvas.height * .78); y++) for (let x = Math.round(canvas.width * .08); x <= Math.round(canvas.width * .91); x++) {
          const index = (y * canvas.width + x) * 4;
          const color = textured && (Math.floor(x / 5) + Math.floor(y / 5)) % 2 ? [224, 96, 32, 255] : x > canvas.width * .63 ? [224, 96, 32, 255] : [96, 112, 128, 255];
          pixels.set(color, index);
        }
        return { data: pixels };
      } }),
    };
    return canvas;
  } };
}

test('client detects obvious mottled and speckled surface treatment from photo pixels', async () => {
  installPhotoSamplingDom(true);
  const signal = await client.extractPhotoStructure([new Blob(['photo'])]);
  const midfoot = signal.regions.find((item) => item.region === 'midfoot');
  assert.ok(midfoot.technique.speckle > .1);
  assert.ok(midfoot.technique.distress > .2);
});

test('target shoe analysis keeps every supplied view at the higher analysis resolution', async () => {
  installPhotoSamplingDom(true);
  const signal = await client.analyzeTargetShoeStructure([
    { viewId: 'left_outer', file: new Blob(['outer']) },
    { viewId: 'left_inner', file: new Blob(['inner']) },
    { viewId: 'pair_heels', file: new Blob(['heels']) },
    { viewId: 'pair_top', file: new Blob(['top']) },
  ]);
  assert.deepEqual(signal.analysisResolution, { width: 448, height: 336 });
  assert.deepEqual(signal.views.map((view) => view.viewId), ['left_outer', 'left_inner', 'pair_heels', 'pair_top']);
  assert.equal(signal.views.every((view) => view.regions.length === 7), true);
  assert.match(core.targetShoeStructureEvidence(signal), /按比例观察4个视角/);
  assert.match(core.targetShoeStructureEvidence(signal), /448×336/);
});

test('client reads project photos, sends extracted signals, and handles split completion events', async () => {
  installPhotoSamplingDom();
  const chunks = ['{"stage":"ana', 'lyzing","message":"项目内分析中"}\n{"ok":true,', '"message":"已启用"}\n'];
  globalThis.fetch = async (url, init = {}) => {
    const path = typeof url === 'string' ? url : url instanceof URL ? url.href : url.url;
    if (path === '/api/library') return Response.json({ entries: [{ id: 'id', analysis: { originalKeys: [], designKeys: ['saved-photo'] } }] });
    if (path.startsWith('/api/library/assets')) return new Response(new Blob(['photo']));
    const posted = JSON.parse(init.body); assert.equal(posted.entryId, 'id'); assert.equal(posted.photoSignals.design.regions.length, 7); assert.equal(posted.photoSignals.design.silhouette.candidate, 'balanced'); assert.equal(typeof posted.photoSignals.design.regions[2].technique.gradient, 'number');
    return new Response(new ReadableStream({ start(controller) { for (const chunk of chunks) controller.enqueue(new TextEncoder().encode(chunk)); controller.close(); } }), { headers: { 'content-type': 'application/x-ndjson' } });
  };
  const progress = [];
  await client.analyzeLibraryPhotos('id', (message) => progress.push(message));
  assert.deepEqual(progress, ['正在读取照片并提炼渐变、做旧、喷点、笔触、遮罩与部位结构…', '项目内分析中', '已启用']);
});

test('client keeps explicit success requirements for truncated streams and JSON responses', async () => {
  installPhotoSamplingDom();
  let finalResponse = () => new Response('{"message":"处理中"}\n', { headers: { 'content-type': 'application/x-ndjson' } });
  globalThis.fetch = async (url) => {
    const path = typeof url === 'string' ? url : url instanceof URL ? url.href : url.url;
    if (path === '/api/library') return Response.json({ entries: [{ id: 'id', analysis: { originalKeys: [], designKeys: ['saved-photo'] } }] });
    if (path.startsWith('/api/library/assets')) return new Response(new Blob(['photo']));
    return finalResponse();
  };
  await assert.rejects(client.analyzeLibraryPhotos('id', () => {}), /中断/);
  finalResponse = () => Response.json({});
  await assert.rejects(client.analyzeLibraryPhotos('id', () => {}), /未收到/);
});
