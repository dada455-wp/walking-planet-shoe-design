import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseDesignIntentContract as parse,
  parseGlobalColorDirectives,
  designIntentContractPrompt,
  intentCoverageCompatible,
  intentRichnessCompatible,
  intentExclusionCompatible,
  resolveEligibleIntentSurfaces,
} from '../lib/design-intent-contract.ts';

const outer = { side: 'outer', foot: 'any', regions: [] };
const inner = { side: 'inner', foot: 'any', regions: [] };

test('a global only-blue palette and an inner-black request have different scopes', () => {
  const blue = parseGlobalColorDirectives('只用蓝色');
  assert.equal(blue.onlyColors, true);
  assert.deepEqual(blue.requestedTokens, ['蓝色']);
  const black = parse('内侧用黑色');
  assert.equal(black.globalColors.onlyColors, false);
  assert.deepEqual(black.globalColors.requestedTokens, []);
  assert.equal(black.globalPositiveText, '');
  assert.equal(black.scopedDirectives[0].scope.side, 'inner');
  assert.deepEqual(black.scopedDirectives[0].colors.requestedTokens, ['黑色']);
  assert.deepEqual(black.conflicts, []);
});

test('outer color and medial restraint do not become global palette or global quietness', () => {
  const contract = parse('外侧使用蓝色和橙色，内侧保持克制');
  assert.equal(contract.richness, 'open');
  assert.deepEqual(contract.globalColors.requiredColors, []);
  assert.equal(contract.scopedDirectives.length, 2);
  assert.deepEqual(contract.scopedDirectives[0].colors.requiredColors, ['blue', 'orange']);
  assert.equal(contract.scopedDirectives[1].richness, 'quiet');
  assert.equal(intentRichnessCompatible(contract, 'rich', outer), true);
  assert.equal(intentRichnessCompatible(contract, 'rich', inner), false);
  const prompt = designIntentContractPrompt(contract);
  assert.match(prompt, /限定范围【外侧】.*蓝色、橙色/);
  assert.match(prompt, /限定范围【内侧】.*克制/);
});

test('coverage and density stay independent in full/quiet and local/rich cases', () => {
  const full = parse('全改色，保持克制');
  assert.equal(full.coverage, 'all-eligible');
  assert.equal(full.originalColorRole, 'replace-selected');
  assert.equal(full.richness, 'quiet');
  assert.equal(intentCoverageCompatible(full, 'panoramic'), true);
  assert.equal(intentCoverageCompatible(full, 'pinpoint'), false);
  assert.equal(intentRichnessCompatible(full, 'quiet'), true);
  const local = parse('局部设计，细节密集丰富');
  assert.equal(local.coverage, 'local');
  assert.equal(local.richness, 'rich');
  assert.equal(intentCoverageCompatible(local, 'focused'), true);
  assert.equal(intentCoverageCompatible(local, 'panoramic'), false);
  assert.equal(intentRichnessCompatible(local, 'rich'), true);
  assert.deepEqual(full.conflicts, []);
  assert.deepEqual(local.conflicts, []);
});

test('negative coverage never silently turns into positive local coverage', () => {
  const negative = parse('不要局部，不要大面积');
  assert.equal(negative.coverage, 'open');
  assert.equal(negative.originalColorRole, 'open');
  assert.equal(negative.exclusions.some(item => item.kind === 'coverage' && item.value === 'local'), true);
  assert.equal(intentCoverageCompatible(negative, 'focused'), false);
  const full = parse('不要局部，全改色');
  assert.equal(full.coverage, 'all-eligible');
  assert.deepEqual(full.conflicts, []);
});

test('all eligible never manufactures surface or material authorization', () => {
  const full = parse('全可施工区域都改色，安静简洁');
  assert.equal(full.coverage, 'all-eligible');
  const permitted = ['toe', 'midfoot'];
  assert.deepEqual(resolveEligibleIntentSurfaces(full, permitted), permitted);
  assert.deepEqual(resolveEligibleIntentSurfaces(full, []), []);
  assert.match(designIntentContractPrompt(full), /已授权且材质适配/);
  assert.match(designIntentContractPrompt(full), /不打开未选区、保护区、开放网面或内侧权限/);
});

test('retain original color is explicit and does not follow from quiet design', () => {
  assert.equal(parse('克制简洁').originalColorRole, 'open');
  assert.equal(parse('保留原色，加入丰富的细节').originalColorRole, 'preserve');
  assert.equal(parse('原色不变').originalColorRole, 'preserve');
  assert.equal(parse('不改原色').originalColorRole, 'preserve');
  assert.equal(parse('不保留原色').originalColorRole, 'replace-selected');
  assert.equal(parse('只保留原色').globalColors.onlyColors, false);
  const scoped = parse('鞋头保留原色，后跟换成红色');
  assert.equal(scoped.originalColorRole, 'open');
  assert.equal(scoped.scopedDirectives[0].originalColorRole, 'preserve');
});

test('toe and heel colors keep their region and do not contaminate the global seed', () => {
  const contract = parse('鞋头用红色；后跟用蓝色');
  assert.deepEqual(contract.scopedDirectives.map(item => item.scope.regions), [['toe'], ['heel']]);
  assert.deepEqual(contract.scopedDirectives.map(item => item.colors.requiredColors), [['red'], ['blue']]);
  assert.deepEqual(contract.globalColors.requiredColors, []);
  assert.deepEqual(contract.conflicts, []);
});

test('obvious location changes within a single clause are kept separate', () => {
  const contract = parse('外侧蓝色内侧黑色');
  assert.equal(contract.scopedDirectives.length, 2);
  assert.deepEqual(contract.scopedDirectives.map(item => item.colors.requiredColors), [['blue'], ['black']]);
  assert.deepEqual(contract.globalColors.requestedTokens, []);
  const list = parse('鞋头和后跟用蓝色');
  assert.equal(list.scopedDirectives.length, 1);
  assert.deepEqual(list.scopedDirectives[0].scope.regions, ['toe', 'heel']);
});

test('inner-only palettes do not prohibit outer colors and exclusions share a gate', () => {
  const contract = parse('内侧不要红色，不要涂鸦，不要做旧');
  assert.equal(intentExclusionCompatible(contract, '使用红色', outer), true);
  assert.equal(intentExclusionCompatible(contract, '使用红色', inner), false);
  assert.equal(intentExclusionCompatible(contract, '做旧辅助层', outer), false);
  assert.equal(intentExclusionCompatible(contract, '原创涂鸦主图形', outer), false);
  assert.equal(intentExclusionCompatible(contract, '完整色面；禁止涂鸦', outer), true);
  assert.deepEqual(contract.globalColors.forbiddenTokens, []);
});

test('shade-specific bans do not turn into family-wide exclusions', () => {
  const contract = parse('不要荧光绿，使用深绿色');
  assert.deepEqual(contract.globalColors.forbiddenTokens, ['荧光绿']);
  assert.deepEqual(contract.globalColors.forbiddenColors, []);
  assert.deepEqual(contract.conflicts, []);
  assert.equal(intentExclusionCompatible(contract, '深绿色'), true);
  assert.equal(intentExclusionCompatible(contract, '荧光绿色'), false);
  assert.equal(parse('不要只用黑色').globalColors.onlyColors, false);
  assert.deepEqual(parse('不要只用黑色').globalColors.forbiddenTokens, []);
});

test('explicit contradictions remain reviewable rather than last-clause wins', () => {
  for (const intent of ['只用蓝色，不要蓝色', '只用蓝色，内侧用黑色', '全改色，保留原色', '局部设计，全改色', '保持克制，密集丰富', '内侧只用黑色，内侧用红色']) {
    const contract = parse(intent);
    assert.ok(contract.conflicts.length > 0, intent);
    assert.match(designIntentContractPrompt(contract), /待解决冲突/);
    assert.equal(contract.raw, intent);
  }
  assert.deepEqual(parse('外侧密集丰富，内侧保持克制').conflicts, []);
  assert.deepEqual(parse('外侧只用蓝色，内侧只用黑色').conflicts, []);
});

test('explicit edit locations only narrow the pre-eligible set', () => {
  const contract = parse('只改鞋头，局部高密度图案');
  assert.deepEqual(resolveEligibleIntentSurfaces(contract, ['toe', 'midfoot', 'heel']), ['toe']);
  assert.deepEqual(resolveEligibleIntentSurfaces(contract, ['midfoot', 'heel']), []);
  assert.deepEqual(resolveEligibleIntentSurfaces(parse('只改主要鞋面'), ['toe', 'forefoot', 'midfoot', 'quarter', 'heel']), ['forefoot', 'midfoot', 'quarter']);
  assert.deepEqual(resolveEligibleIntentSurfaces(parse('只改内侧'), ['toe', 'midfoot', 'heel']), []);
  assert.deepEqual(resolveEligibleIntentSurfaces(parse('全改色，不改鞋头'), ['toe', 'midfoot', 'heel']), ['midfoot', 'heel']);
});

test('left-right identity is recorded without creating independent design authority', () => {
  const contract = parse('左脚外侧用蓝色，右脚内侧用黑色');
  assert.deepEqual(contract.scopedDirectives.map(item => [item.scope.foot, item.scope.side]), [['left', 'outer'], ['right', 'inner']]);
  assert.equal(contract.globalColors.onlyColors, false);
  assert.match(designIntentContractPrompt(contract), /视图许可取交集/);
});

test('unknown language and complete original text survive without fabricated parsing', () => {
  const raw = '  风像时间折叠；不要复刻那种感觉。\n' + '保留这句不明确的话 '.repeat(100);
  const contract = parse(raw);
  assert.equal(contract.raw, raw);
  assert.equal(contract.coverage, 'open');
  assert.equal(contract.richness, 'open');
  assert.ok(contract.unparsedClauses.some(clause => clause.includes('时间折叠')));
  assert.ok(contract.unknowns.some(value => value.includes('有限')));
  assert.ok(designIntentContractPrompt(contract).includes(raw));
});

test('negative retention is not parsed as positive retention, and double negation is unknown', () => {
  assert.equal(parse('不要保留原色').originalColorRole, 'replace-selected');
  assert.equal(parse('不用保持原色').originalColorRole, 'replace-selected');
  assert.equal(parse('不要不保留原色').originalColorRole, 'open');
  assert.equal(parse('不要不保留原色').unparsedClauses.length, 1);
});

test('visual vocabulary does not fabricate region color assignments', () => {
  for (const raw of ['内侧留白多', '外侧金属质感', '后跟有黑科技的感觉']) {
    const contract = parse(raw);
    assert.deepEqual(contract.globalColors.requestedTokens, [], raw);
    assert.deepEqual(contract.scopedDirectives.flatMap(item => item.colors.requestedTokens), [], raw);
  }
  assert.deepEqual(parse('鞋头换成红色').scopedDirectives[0].colors.requestedTokens, ['红色']);
});

test('a broad main color need not be present in every narrowly constrained region', () => {
  assert.deepEqual(parse('蓝色为主，内侧不要蓝色').conflicts, []);
  assert.deepEqual(parse('蓝色为主，内侧只用黑色').conflicts, []);
  assert.ok(parse('只用蓝色，内侧不要蓝色').conflicts.length > 0);
  assert.ok(parse('外侧只用深蓝色，外侧只用浅蓝色').conflicts.length > 0);
});

test('original shoe base color is not confused with the outsole region', () => {
  const contract = parse('保留原鞋底色，丰富一些');
  assert.equal(contract.originalColorRole, 'preserve');
  assert.equal(contract.richness, 'rich');
  assert.deepEqual(contract.scopedDirectives, []);
  assert.equal(parse('全表面改色，克制简洁').coverage, 'all-eligible');
  assert.equal(parse('整片换色，密集一些').coverage, 'broad');
});


test('midfoot aliases keep narrow scopes without borrowing another part middle',()=>{
 const all=['toe','forefoot','midfoot','quarter','heel','sidewall'];
 for(const text of ['中腰保持原样','中足不改','中部保持原样','鞋身中部不改','中部鞋面保持原样']) assert.deepEqual(resolveEligibleIntentSurfaces(parse(text),all),all.filter(x=>x!=='midfoot'));
 assert.deepEqual(resolveEligibleIntentSurfaces(parse('只改中部鞋面为蓝色'),all),['midfoot']);
 for(const text of ['保留中足原色','中腰材质保持原样但改成蓝色'])assert.deepEqual(resolveEligibleIntentSurfaces(parse(text),all),all);
 for(const [part,scope] of [['后跟','heel'],['鞋带','laces'],['中底','sidewall']])assert.deepEqual(parse(part+'中部换成蓝色').scopedDirectives[0].scope.regions,[scope]);
});
