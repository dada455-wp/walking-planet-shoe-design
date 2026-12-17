import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDesignNaming, buildDistinctDesignName, buildLegacyGenerationName, normalizeDesignName } from '../lib/design-naming.ts';
import { designTitleCandidates, selectDesignTitle } from '../lib/design-title-catalog.ts';
const input = {poeticRoots: [], serial: 1};
const title = (extra={}, used=new Set()) => buildDistinctDesignName({...input,...extra},used,()=>0);

const seededRandom = (initial = 3) => {
  let seed = initial;
  return length => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed % length;
  };
};

test('name normalization folds Unicode compatibility, case and invisible separators without rewriting the display value', () => {
  assert.equal(normalizeDesignName(' ＢＬＵＥ · 蓝\u200b光／ '), 'blue蓝光');
  assert.equal(normalizeDesignName('e\u0301'), normalizeDesignName('é'));
  assert.equal(normalizeDesignName('\t\u2060！'), '');
});

test('display and legacy generation functions consume the same three random ranges', () => {
  const input = { poeticRoots: ['方向渐变路径', '方向', '鞋帮喷涂工艺'], serial: 1, mainColor: '蓝', motifs: ['马'] };
  for (const builder of [buildDistinctDesignName, buildLegacyGenerationName]) {
    const lengths = [];
    builder(input, new Set(), length => { lengths.push(length); return 0; });
    assert.deepEqual(lengths, [1, 24, 40]);
  }
  const lengths = [];
  buildDesignNaming(input, new Set(), new Set(), length => { lengths.push(length); return 0; });
  assert.deepEqual(lengths, [1, 24, 40]);
});

test('legacy generation identity stays byte-compatible with baseline f403636 across a seeded batch', () => {
  const usedNames = new Set(['蓝骏逐风', '橙光咩语']);
  const usedGenerationNames = new Set();
  const actual = [];
  const random = seededRandom();
  for (let index = 0; index < 6; index++) {
    const { name, generationTheme } = buildDesignNaming({
      poeticRoots: ['霓虹梦游', '冷光迷城'], serial: index + 101,
      colorName: ['炭灰地升紫罗兰', '白底湖蓝玫红对话', '黑底酸绿警示'][index % 3],
      colorRelation: '高对比多色', mainColor: '蓝', motifs: ['水母'], style: '像素', positiveTheme: '自由',
    }, usedNames, usedGenerationNames, random);
    usedNames.add(name);
    usedGenerationNames.add(generationTheme);
    actual.push(generationTheme);
  }
  assert.deepEqual(actual, ['灰岸火花出逃', '靛潮蓝调新域', '碧野银河出逃', '紫宸蓝调新域', '绛火银河漫想', '炭光霓虹远征']);
});

test('display-only evidence and used display names cannot advance the planner random stream', () => {
  const input = { poeticRoots: ['霓虹梦游', '冷光迷城'], serial: 11, colorName: '黑金', colorRelation: '高对比' };
  const originalRandom = seededRandom(19);
  const extendedRandom = seededRandom(19);
  const expected = buildLegacyGenerationName(input, new Set(), originalRandom);
  const { generationTheme } = buildDesignNaming({ ...input, mainColor: '蓝', motifs: ['纸鹤'], visualForm: '线描', positiveTheme: '希望' }, new Set(['蓝鹤寄愿']), new Set(), extendedRandom);
  assert.equal(generationTheme, expected);
  assert.equal(extendedRandom(7919), originalRandom(7919));
});


test('user-approved names are eligible as complete phrases in relevant palettes, including two-character titles',()=>{
 for(const [mainColor, name] of [['橙','落日余温'],['薄荷绿','薄荷假日'],['白','白昼之外'],['未知','未央']]) {
  const brief={...input,mainColor}; const candidates=designTitleCandidates(brief);
  assert.ok(candidates.some(c=>c.name===name));
  const rest=new Set(candidates.filter(c=>c.name!==name).map(c=>c.name));
  assert.equal(selectDesignTitle(brief,rest,3),name);
 }
});
test('thirty names vary in length and cadence without slogans, technical labels or forced compounds',()=>{
 const used=new Set(['黑轻拥热爱','时光锋芒','旧意新生']);const names=[];
 for(let i=0;i<30;i++) {const n=title({serial:i+1,mainColor:['蓝','绿','橙','白','紫'][i%5],style:'简约'},used);names.push(n);used.add(n);}
 assert.equal(new Set(names).size,30);
 assert.ok(names.every(n=>/^[\p{Script=Han}]{2,8}$/u.test(n)));
 assert.ok(new Set(names.map(n=>n.length)).size>=3,names.join(','));
 assert.ok(new Set(names.map(n=>n.slice(-2))).size>=24,names.join(','));
 assert.ok(names.every(n=>!/锋芒|追光|构图|色块|工艺|主辅|层级|版本|编号|拥热爱/.test(n)));
});
test('legacy slogan roots and instructions are not silently reused as display-name fallbacks',()=>{
 const used=new Set();
 for(let i=0;i<30;i++) {const n=title({serial:i,poeticRoots:['生来耀眼','拒绝设限','黑轻拥热爱','鞋帮喷涂工艺']},used); assert.doesNotMatch(n,/耀眼|设限|拥热爱|鞋帮|喷涂|工艺/);assert.ok(n);used.add(n);}
});
test('executed palette and motifs outrank decorative labels and reference imagery',()=>{
 const candidates=designTitleCandidates({...input,mainColor:'蓝',paletteColors:['蓝','白'],motifs:['马'],colorName:'红色玫瑰火花',poeticRoots:['恐龙银河']});
 assert.ok(candidates.some(c=>c.family==='horse'));
 assert.ok(candidates.some(c=>c.family==='blue'));
 assert.ok(candidates.every(c=>!['red','flower','dinosaur'].includes(c.family)));
 assert.ok(candidates.every(c=>!/玫瑰|恐龙|银河/.test(c.name)));
});
test('compound hues and hex palettes are interpreted without inventing additional colour families',()=>{
 for(const [mainColor, expected, wrong] of [['米白','white','earth'],['青绿','green','blue'],['玫红','red','pink'],['#2244cc','blue','red']]) {
  const candidates=designTitleCandidates({...input,mainColor});
  assert.ok(candidates.some(c=>c.family===expected));assert.ok(!candidates.some(c=>c.family===wrong));
  assert.doesNotMatch(title({mainColor}),/#|2244|\d/);
 }
});
test('unfamiliar and long executed subjects do not cause an error or force long name padding',()=>{
 for(const subject of ['灯笼鱼','犰狳','不倒翁','蒲公英种子','戴帽子的小猫','穿太空服小羊','原创长尾梦旅人']) {
  const n=title({mainColor:'米白',motifs:[subject]});assert.match(n,/^[\p{Script=Han}]{2,8}$/u);assert.doesNotMatch(n,/恐龙|银河|玫瑰/);
 }
});
test('negated instructions and example motifs cannot become name subjects',()=>{
 const candidates=designTitleCandidates({...input,mainColor:'灰',motifs:['不要恐龙','参考玫瑰示例','无图案','未执行小羊']});
 assert.ok(candidates.every(c=>!['dinosaur','flower','sheep','open-subject'].includes(c.family)));
});
test('dark style affects eligible phrases without promotional cure or luck claims',()=>{
 const candidates=designTitleCandidates({...input,mainColor:'黑',style:'暗黑',positiveTheme:'治疗焦虑与幸运招财',poeticRoots:['糖果小熊']});
 assert.ok(candidates.some(c=>c.family==='bold'));
 assert.ok(candidates.every(c=>!/糖果|小熊|治疗|治愈|招财|幸运|转运|保佑/.test(c.name)));
 assert.notEqual(title({mainColor:'黑',style:'暗黑'}),title({mainColor:'黑',style:'简约'}));
});
test('normalized exact duplicates and colour-swapped templates are excluded without modifying history',()=>{
 const brief={...input,mainColor:'蓝'};const first=title(brief);
 const history=new Set([' '+[...first].join('·')+'\u200b ']);const next=title(brief,history);
 assert.notEqual(normalizeDesignName(next),normalizeDesignName(first));
 const candidates=designTitleCandidates({...input,mainColor:'紫'}).map(c=>c.name);
 const used=new Set(candidates.filter(n=>n!=='紫调片刻'));used.add('粉调片刻');
 assert.equal(selectDesignTitle({...input,mainColor:'紫'},used,3),'');
 assert.equal(history.size,1);
});
test('exhaustion is editable and cannot abort image planning, add serials or return an exact duplicate',()=>{
 const brief={...input,mainColor:'蓝',motifs:['水母'],style:'像素'};const used=new Set();let count=0;
 for(let i=0;i<200;i++) {const name=title({...brief,serial:i},used);if(!name)break;assert.ok(!used.has(name));assert.match(name,/^[\p{Script=Han}]{2,8}$/u);used.add(name);count++;}
 assert.ok(count>=30);assert.equal(count,200);
 const full=new Set(designTitleCandidates(brief).map(c=>c.name));const before=[...full];
 assert.equal(title(brief,full),'');
 const result=buildDesignNaming(brief,full,new Set(),()=>0);
 assert.equal(result.name,'');assert.ok(result.generationTheme);assert.deepEqual([...full],before);
});

test('explicit user names win even when intentionally duplicated, without changing generation identity', () => {
  const input = { poeticRoots: ['霓虹梦游'], serial: 1, colorName: '蓝', mainColor: '蓝', motifs: ['马'], explicitName: '我的蓝色星期天' };
  const before = new Set([input.explicitName]);
  const lengths = [];
  const actual = buildDesignNaming(input, before, new Set(), length => { lengths.push(length); return 0; });
  assert.equal(actual.name, input.explicitName);
  assert.equal(actual.generationTheme, buildLegacyGenerationName(input, new Set(), () => 0));
  assert.deepEqual(lengths, [1, 24, 40]);
  assert.deepEqual([...before], [input.explicitName]);
});

