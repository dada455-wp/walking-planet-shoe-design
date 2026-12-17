import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { compileFunction } from 'node:vm';
import * as hypothesis from '../lib/design-hypothesis.ts';
import * as rulePolicy from '../lib/design-rule-policy.ts';
import * as colors from '../lib/color-dna.ts';
import * as randomization from '../lib/design-randomization.ts';
import * as opportunity from '../lib/shoe-design-opportunity.ts';
import * as forms from '../lib/visual-form-dna.ts';
import * as crafts from '../lib/surface-craft-language.ts';
import * as styles from '../lib/design-style-themes.ts';
import * as genome from '../lib/design-genome.ts';
import * as laces from '../lib/lace-design.ts';
import * as naming from '../lib/design-naming.ts';
import * as views from '../lib/design-views.ts';

const rng = seed => length => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return Math.floor(seed / 4294967296 * length); };
function plan({ seed = 1, count = 40, materialIds = ['leather', 'foam'], surfaces = ['toe','forefoot','midfoot','quarter','heel','sidewall','logo'], intent = '', requestedLaceTreatment = 'automatic', relationshipSources = [], signal, baseTone = 'black', compositionPool = randomization.designCompositionIdentities } = {}) {
  const randomIndex = rng(seed);
  const brief = hypothesis.buildShoeDesignBrief({ signal, baseTone, baseEvidence: 'test-only coarse sample, no anatomy verification', selectedMaterials: materialIds, authorizedSurfaces: surfaces, intent, requestedLaceTreatment });
  return hypothesis.buildCoherentDesignCandidates({ brief, styles: styles.buildBatchStylePlan(count, randomIndex), styleOptions: styles.designStyleThemes, relationshipSources, supportingStyles: [], styleMeaning: name => styles.styleExpressionDna(name)?.meaning || '', preferredCompositions: randomization.styleMeaningCompositionKeys, compositions: compositionPool, opportunities: opportunity.buildBatchShoeOpportunityPlan(count, signal, materialIds, [], 'structure-led', surfaces), forms: forms.visualFormDnaLibrary, crafts: crafts.surfaceCraftLanguages, colors: colors.buildBatchColorPlan(Math.max(40,count), baseTone, randomIndex), references: [], randomIndex });
}

test('same-color black pattern respects real palette and subordinate form over 100 seeds', () => {
  for (let seed = 1; seed <= 100; seed++) {
    const [item] = plan({ seed, count: 1, intent: '仅保留黑色，用同色暗花做低对比，不加其他颜色' });
    assert.equal(item.color.colors, '黑色');
    assert.equal(item.visualForm.key, 'tonal-shadow-pattern');
    assert.ok(['repeat-pattern', 'tonal-finish'].includes(item.surfaceCraft.key));
    assert.equal(colors.colorChromaticFamilyCount(item.color), 0);
  }
});

test('explicit only-colors and primary color survive into final palette instructions', () => {
  for (const [intent, expected] of [['只用蓝色','蓝色'],['只用白色','白色'],['红色为主','红色'],['不要荧光绿，使用深绿色','深绿色']]) {
    const [item] = plan({ intent });
    assert.equal(item.color.colors, expected);
    const prompt = colors.compactColorDnaPrompt(item.color, 'black');
    assert.doesNotMatch(prompt, /两种或更多|三至四种|银黑|黑金/);
    assert.match(prompt, new RegExp(expected));
    if (intent.includes('为主')) assert.match(item.color.ratio, /红色承担主色/);
  }
  assert.equal(hypothesis.explicitIntentConstraints('不要只用黑色').neutralOnly, false);
  assert.equal(hypothesis.colorMeetsExplicitIntent({ colors:'白＋焦糖棕＋咖啡色' }, '只用黑白'), false);
  assert.throws(() => plan({ intent: '只用蓝色，不要蓝色' }), /无法同时满足|设计要求冲突/);
});

test('negated style and technique requests never become positive selectors', () => {
  const result = plan({ intent: '不要涂鸦，不要做旧，不要线画，保持清爽' });
  assert.ok(result.every(item => !['涂鸦','做旧'].includes(item.style.name)));
  assert.ok(result.every(item => !['patina-layering','gesture-spray','structural-contour'].includes(item.composition.key)));
  assert.ok(result.every(item => !['drybrush-patina','metallic-drylayer','line-illustration','opaque-brush-field','controlled-splatter'].includes(item.surfaceCraft.key)));
});

test('incompatible material and main carrier pairs cannot masquerade as valid paint canvases', () => {
  for (const [materialIds,surfaces,group,reason] of [[['foam'],['midfoot'],/主要鞋面/,/实际材质/],[['leather'],['sidewall'],/中底侧面/,/泡棉|橡胶/]]) {
    assert.throws(() => plan({ materialIds,surfaces }), error => {
      assert.match(error.message, group);
      assert.match(error.message, reason);
      assert.match(error.message, /尚未调用生图/);
      return true;
    });
  }
  for (const material of ['mesh','suede','knit']) {
    const [item] = plan({ materialIds:[material], surfaces:['midfoot'] });
    assert.equal(item.composition.key, 'limited-surface-expression');
    assert.equal(item.surfaceCraft.key, 'sparse-surface-trace');
    assert.match(item.composition.instruction, /低覆盖/);
  }
});

test('all subordinate choices belong to the same compatible hypothesis', () => {
  const result = plan();
  assert.ok(new Set(result.map(item => item.composition.key)).size >= 8);
  assert.ok(new Set(result.map(item => item.opportunity.mainSurfaceId)).size >= 3);
  assert.ok(new Set(result.map(item => item.opportunity.coverageMode)).size >= 3);
  for (const item of result) {
    assert.ok(item.surfaceCraft.compatible.includes(item.composition.key));
    assert.equal(item.hypothesis.selected.focus, item.opportunity.key);
    assert.equal(item.hypothesis.selected.visualForm, item.visualForm.key);
    assert.equal(item.hypothesis.selected.craft, item.surfaceCraft.key);
    assert.equal(item.hypothesis.consistency.scope, 'plan-only');
    assert.ok(item.hypothesis.assumptions.some(value => value.includes('不能确认材料')));
  }
});

test('same random seed changes candidate planning when actual coarse shoe resources change', () => {
  const signal = (candidate, region) => ({ colors:[{hex:'#EEEEEE',percent:80}], brightness:.7,saturation:.1,contrast:.3,silhouette:{candidate,edgeDensity:.15,aspectRatio:2,upperCoverage:.5},regions:[{region,coverage:30,edgeDensity:.15}] });
  const broad = plan({ seed:77, signal:signal('low_profile','midfoot') });
  const layered = plan({ seed:77, signal:signal('technical_layered','sidewall'), materialIds:['film','foam'], baseTone:'white' });
  assert.notDeepEqual(broad.map(item => item.composition.key), layered.map(item => item.composition.key));
  assert.notDeepEqual(broad.map(item => item.color.colors), layered.map(item => item.color.colors));
  assert.ok(layered.every(item => item.hypothesis.assumptions.some(value => value.includes('不能确认材料'))));
});

test('reference relationships distinguish currently viewed images from historical audits', () => {
  const result = plan();
  const sources = result.flatMap(item => item.hypothesis.sources);
  assert.ok(sources.some(source => source.evidence === 'rechecked-image'));
  assert.ok(sources.some(source => source.evidence === 'historical-audit'));
  assert.ok(sources.filter(source => source.id.startsWith('AB-')).every(source => source.evidence === 'historical-audit'));
  assert.ok(result.every(item => item.hypothesis.consistency.scope === 'plan-only'));
  assert.ok(result.every(item => item.hypothesis.reviewQuestions.length > 0));
});

test('Logo and carrier methods do not reintroduce enlargement or in-logo patterns', () => {
  for (const key of ['logo-led-identity','carrier-pattern-inlay']) {
    const [item] = plan({ compositionPool: randomization.designCompositionIdentities.filter(item => item.key === key) });
    assert.doesNotMatch(item.composition.instruction, /可提取同一|等比例放大|内部嵌入/);
    assert.match(item.composition.instruction, /禁止|不向其内部/);
  }
});

// Execute actual page Draft creation, not a copied prompt assembler.
const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
const ast = ts.createSourceFile('page.tsx', page, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
function extract(name) { let result; const visit = node => { if (ts.isFunctionDeclaration(node) && node.name?.text === name) result = node.getText(ast); ts.forEachChild(node, visit); }; visit(ast); assert.ok(result, name); return result; }
const compiled = ts.transpileModule(['conciseTaskCard','visualReferenceKey','draftSeed','draftStyleDirective'].map(extract).join('\n'), { compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext} }).outputText;
const context = { ...rulePolicy,...hypothesis,...colors,...randomization,...opportunity,...forms,...crafts,...styles,...genome,...laces,...naming,...views,
  randomIndex:rng(9),creativeNonce:()=> 'fixture',artisticNamesByStyle:{},meshContinuationModes:['fixture'], targetShoeStructureEvidence:()=> 'coarse fixture',constructionCraftBrief:()=> 'unverified fixture',makeProductionPlan: input=>input,
};
const actual = compileFunction(`${compiled}; return {draftSeed,draftStyleDirective};`, Object.keys(context))(...Object.values(context));

test('real draft request includes derived form, color intent and review limits, and survives restore', () => {
  for (const intent of ['只用蓝色','红色为主','仅保留黑色，用同色暗花做低对比，不加其他颜色','漫画轮廓','']) {
    const [item] = plan({ intent });
    const draft = actual.draftSeed(0,1,new Set(),new Set(),[],['leather','foam'],['midfoot','heel','sidewall','logo'],[{id:'leather',name:'天然皮革'},{id:'foam',name:'泡棉'}],[],undefined,item.style,item.supportingStyles,item.color,'black',item.reference,item.composition,item.opportunity,undefined,item.surfaceCraft,item.visualForm,'采样',intent,'open','structure-led','recolor','recolor','end_wrap_only',item.hypothesis);
    const prompt = actual.draftStyleDirective(draft);
    assert.ok(prompt.includes(item.visualForm.instruction));
    assert.ok(prompt.includes(item.color.colors));
    assert.ok(prompt.includes('独立动作合同'));
    assert.ok(prompt.includes('不是对返回图片的视觉验收'));
    assert.ok(prompt.length <= 6000, prompt.length);
    assert.deepEqual(structuredClone(draft).designHypothesis, item.hypothesis);
  }
});

test('actual batch path derives the candidates and varies shoe opportunities before image calls', () => {
  const batch = extract('generateBatch');
  assert.match(batch, /buildBatchShoeOpportunityPlan\(candidateCount/);
  assert.match(batch, /buildCoherentDesignCandidates/);
  assert.match(batch, /coherentCandidates\[genome.index\]\.hypothesis/);
  assert.ok(batch.indexOf('buildCoherentDesignCandidates') < batch.indexOf('callDesignApiWithGeometry'));
  assert.doesNotMatch(batch, /buildBatchShoeOpportunityPlan\(1,/);
});

test('narrowed scope and keep-laces intent supersede broad preset controls in actual requests', () => {
  for (const intent of ['只改鞋头，其余保持原样','保持原鞋带，不更换鞋带']) {
    const [item] = plan({ intent });
    const draft = actual.draftSeed(0,1,new Set(),new Set(),[],['leather','foam'],['toe','forefoot','midfoot','quarter','heel','sidewall','logo'],[{id:'leather',name:'天然皮革'}],[],undefined,item.style,item.supportingStyles,item.color,'black',item.reference,item.composition,item.opportunity,undefined,item.surfaceCraft,item.visualForm,'采样',intent,'open','structure-led','recolor','recolor','end_wrap_only',item.hypothesis);
    const prompt = actual.draftStyleDirective(draft);
    assert.equal(draft.laceTreatment,'original');
    assert.match(prompt,/鞋带设计=保持原样/);
    assert.doesNotMatch(prompt,/鞋带设计=整条单色替换/);
    if(intent.startsWith('只改')) {
      assert.deepEqual(draft.designSurfaceIds,['toe']);
      assert.equal(item.opportunity.mainSurfaceId,'toe');
      assert.deepEqual(item.opportunity.continuationLabels,[]);
      assert.equal(draft.logoTreatment,'original');
    }
  }
  assert.throws(()=>hypothesis.resolveIntentScope('只改鞋头',['midfoot']),/尚未勾选授权/);
});


test('current and legacy master requests cannot use Logo options to override the geometry lock', () => {
  const route = readFileSync(new URL('../app/api/design/route.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(route, /promote.*may enlarge/);
  assert.match(route, /const logoAuthorization = logoAuthorized/);
  assert.match(route, /Never enlarge, duplicate, derive, extend or redraw the mark/);
  assert.ok(hypothesis.designHypothesisPrompt(plan()[0].hypothesis).startsWith('SHOE_HYPOTHESIS_V1'));
});

test('preserved original Logo can anchor only the authorized surrounding surface', () => {
  const [item] = plan({ surfaces:['midfoot'], intent:'围绕原Logo组织负形，保留原Logo', compositionPool:randomization.designCompositionIdentities.filter(item=>item.key==='logo-led-identity') });
  assert.equal(item.opportunity.mainSurfaceId,'midfoot');
  assert.deepEqual(item.hypothesis.scope.surfaces,['midfoot']);
  assert.ok(item.hypothesis.resources.some(resource=>resource.id==='original-anchor' && resource.editable===false));
  assert.match(item.composition.instruction,/保持原Logo/);
  assert.ok(item.hypothesis.consistency.valid);
});

test('resource evidence does not silently become semantic segmentation', () => {
  const [item] = plan({ signal:undefined, surfaces:['midfoot'], materialIds:['leather'] });
  assert.equal(item.hypothesis.resources.find(resource=>resource.id==='region:midfoot').evidence,'needs-image-confirmation');
  assert.equal(item.hypothesis.resources.find(resource=>resource.id==='material:leather').evidence,'permission-only');
  assert.ok(item.hypothesis.layers.every(layer=>layer.conditional));
});

test('automatic style ordering cannot predetermine the resource-relation choice', () => {
  const input = (name) => ({ brief:hypothesis.buildShoeDesignBrief({baseTone:'white',baseEvidence:'fixture',selectedMaterials:['leather'],authorizedSurfaces:['midfoot','heel']}), styles:Array(16).fill(styles.designStyleThemes.find(style=>style.name===name)), styleOptions:styles.designStyleThemes, supportingStyles:[],styleMeaning:()=>'',preferredCompositions:randomization.styleMeaningCompositionKeys,compositions:randomization.designCompositionIdentities,opportunities:opportunity.buildBatchShoeOpportunityPlan(16,undefined,['leather'],[],'structure-led',['midfoot','heel']),forms:forms.visualFormDnaLibrary,crafts:crafts.surfaceCraftLanguages,colors:colors.buildBatchColorPlan(30,'white',rng(12)),references:[],randomIndex:rng(6) });
  const first = hypothesis.buildCoherentDesignCandidates(input('涂鸦'));
  const second = hypothesis.buildCoherentDesignCandidates(input('做旧'));
  assert.deepEqual(first.map(item=>[item.composition.key,item.opportunity.key,item.style.name]),second.map(item=>[item.composition.key,item.opportunity.key,item.style.name]));
});

test('dependent narrative layers execute in the actual request without extra colors', () => {
  const [item] = plan({ intent:'用同一主题做丰富叙事，远看色场、近看注记，只用蓝色', compositionPool:randomization.designCompositionIdentities.filter(item=>item.key==='hero-graphic-canvas') });
  assert.ok(item.hypothesis.layers.some(layer=>layer.id==='background-field'));
  assert.ok(item.hypothesis.layers.find(layer=>layer.id==='surface-primary').dependsOn.includes('background-field'));
  assert.ok(item.hypothesis.layers.some(layer=>layer.role==='discovery'));
  const prompt=hypothesis.designHypothesisPrompt(item.hypothesis);
  assert.match(prompt,/有依赖的表达层/);
  assert.match(prompt,/同一色组/);
  assert.equal(item.color.colors,'蓝色');
});

test('precise surface methods remain available without auto-selecting pinpoint instead of a body composition', () => {
  const result=plan({ count:15,materialIds:['leather'],surfaces:['midfoot','heel'],compositionPool:randomization.designCompositionIdentities.filter(item=>item.key==='limited-surface-expression') });
  assert.ok(result.every(item=>item.surfaceCraft.key==='sparse-surface-trace'));
  assert.ok(result.some(item=>item.opportunity.coverageMode==='focused'));
  assert.ok(result.every(item=>item.opportunity.coverageMode!=='pinpoint'));
  const local=plan({count:3,intent:'只在后跟局部设计',materialIds:['leather'],surfaces:['heel']});
  assert.ok(local.every(item=>item.hypothesis.completion.status==='local-decoration-concept'));
});

test('separate lace action authorization joins the premise and actual request without a laces checkbox', () => {
  const [item]=plan({ intent:'粗绳鞋带作为主角，表面做旧作为背景',surfaces:['midfoot','heel'],requestedLaceTreatment:'forefoot-wrap' });
  assert.equal(item.laceTreatment,'forefoot-wrap');
  assert.equal(item.hypothesis.lace.role,'support');
  assert.ok(item.hypothesis.layers.some(layer=>layer.medium==='surface' && layer.role==='primary'));
  assert.ok(item.hypothesis.bodyPlan.primaryRegions.length);
  assert.ok(item.hypothesis.layers.some(layer=>layer.medium==='physical-lace' && layer.role==='support'));
  const draft=actual.draftSeed(0,1,new Set(),new Set(),[],['leather'],['midfoot','heel'],[{id:'leather',name:'天然皮革'}],[],undefined,item.style,item.supportingStyles,item.color,'black',undefined,item.composition,item.opportunity,undefined,item.surfaceCraft,item.visualForm,'sample',item.hypothesis.intent,'open','structure-led','original','original','end_wrap_only',item.hypothesis);
  assert.equal(draft.laceTreatment,'forefoot-wrap');
  const prompt=actual.draftStyleDirective(draft);
  assert.doesNotMatch(prompt,/鞋带为第一焦点/);
  assert.match(prompt,/鞋带在命题中的职责：support/);
  assert.match(prompt,/鞋带设计=前掌完整覆层绕带/);
  assert.ok(prompt.length<6000,prompt.length);
  assert.match(item.hypothesis.lace.unresolved.join(' '),/固定点不补造/);
});

test('same-color comparison holds the palette while excluding incompatible tonal forms', () => {
  for(let seed=1;seed<=12;seed++) {
    const result=plan({ seed,count:24,intent:'锁定配色，比较不同表达方法' });
    assert.equal(new Set(result.map(item=>item.color.colors)).size,1);
    assert.ok(new Set(result.map(item=>item.composition.key)).size>=3);
    assert.ok(result.every(item=>item.hypothesis.explorationMode==='same-color-mechanisms'));
    for(const item of result.filter(item=>item.visualForm.key==='tonal-shadow-pattern')) assert.ok(colors.colorChromaticFamilyCount(item.color)<=1,item.color.colors);
  }
});

test('independent left-right concepts are never silently sent to shared-master mirroring', () => {
  assert.throws(()=>plan({intent:'做鸳鸯，左右脚分别设计'}),/分别确认两只脚的母版/);
  assert.ok(plan().every(item=>item.style.name!=='鸳鸯'));
  assert.ok(plan().every(item=>item.hypothesis.paired.mode==='shared-master'));
});


test('all source references resolve to verified current upload identity, not style labels', () => {
  const registry=JSON.parse(readFileSync(new URL('../lib/reference-relationships-v420.json',import.meta.url),'utf8'));
  const audit=JSON.parse(readFileSync(new URL('../docs/reference-source-audit-v420.json',import.meta.url),'utf8'));
  assert.equal(audit.sources.length,171);
  assert.equal(new Set(audit.sources.map(item=>item.sha256)).size,152);
  assert.equal(registry.relationships.length,45);
  for(const source of registry.relationships) {
    const original=audit.sources.find(item=>item.source_id===source.id);
    assert.equal(source.sha256,original.sha256);
    assert.equal(source.canonicalImageId,original.canonical_image_id);
    assert.equal(source.libraryFileId,original.library_file_id);
    assert.ok(source.observed && source.interpretation && source.unknowns.length);
  }
  const [item]=plan({ relationshipSources:registry.relationships,compositionPool:randomization.designCompositionIdentities.filter(item=>item.key==='logo-led-identity') });
  assert.ok(item.hypothesis.sources.some(source=>registry.relationships.some(record=>record.id===source.id && record.mechanismKeys.includes('logo-led-identity'))));
  assert.ok(item.hypothesis.sources.every(source=>source.canonicalImageId && source.sha256));
  const prompt=hypothesis.designHypothesisPrompt(item.hypothesis);
  assert.ok(item.hypothesis.sources.some(source=>prompt.includes(source.id)));
  assert.match(extract('generateBatch'),/relationshipSources: referenceRelationshipsV420.relationships/);
});

test('dependency graph has one first-read role and cannot mutate protected resources', () => {
  const result=plan({count:40});
  for(const item of result) assert.ok(hypothesis.validateDesignLayers(item.hypothesis.layers,item.hypothesis.resources).valid);
  const resources=[{id:'protected',editable:false}];
  assert.equal(hypothesis.validateDesignLayers([{id:'a',role:'primary',medium:'surface',resourceIds:['protected'],dependsOn:[]}],resources).valid,false);
  assert.equal(hypothesis.validateDesignLayers([{id:'a',role:'primary',medium:'surface',resourceIds:[],dependsOn:['a']}],[]).valid,false);
});


test('negative craft constraints apply to every dependent layer, including backgrounds', () => {
  const result=plan({ intent:'丰富叙事主图形，不要喷绘，只用手绘',compositionPool:randomization.designCompositionIdentities.filter(item=>item.key==='hero-graphic-canvas') });
  for(const item of result) {
    assert.notEqual(item.surfaceCraft.key,'transparent-airbrush');
    assert.ok(item.hypothesis.layers.every(layer=>!layer.craftKey || ['line-illustration','opaque-brush-field','drybrush-patina','sparse-surface-trace'].includes(layer.craftKey)));
  }
});


test('Logo-only and lace-only existing menus create isolated action plans, not generic paint', () => {
  for(const options of [{surfaces:['logo'],intent:'只改Logo颜色',requestedLaceTreatment:'original'}, {surfaces:['toe','midfoot'],intent:'只改鞋带',requestedLaceTreatment:'recolor'}]) {
    const [item]=plan(options);
    const expected=options.intent.includes('Logo')?'logo':'laces';
    assert.deepEqual(item.hypothesis.scope.surfaces,[expected]);
    assert.equal(item.composition.key,'independent-actions-only');
    assert.ok(!item.hypothesis.layers.some(layer=>layer.id==='surface-primary'));
    const draft=actual.draftSeed(0,1,new Set(),new Set(),[],['leather'],options.surfaces,[{id:'leather',name:'天然皮革'}],[],undefined,item.style,[],item.color,'black',undefined,item.composition,item.opportunity,undefined,item.surfaceCraft,item.visualForm,'sample',options.intent,'open','structure-led',expected==='logo'?'recolor':'original',options.requestedLaceTreatment,'end_wrap_only',item.hypothesis);
    assert.deepEqual(draft.designSurfaceIds,[expected]);
    assert.equal(draft.laceTreatment,expected==='logo'?'original':'recolor');
    assert.equal(draft.logoTreatment,expected==='logo'?'recolor':'original');
    assert.match(actual.draftStyleDirective(draft),/全部未点名|其他未授权表面完全不改/);
  }
  const [combined]=plan({surfaces:['logo','toe'],intent:'只改鞋带和Logo颜色',requestedLaceTreatment:'recolor'});
  assert.deepEqual(combined.hypothesis.scope.surfaces,['logo','laces']);
  assert.doesNotMatch(combined.composition.instruction,/原标和底部完全不改/);
  assert.match(combined.composition.instruction,/原标仅执行其独立获准动作/);

  const [menuOnly]=plan({surfaces:['logo'],intent:'',requestedLaceTreatment:'double-existing'});
  assert.equal(menuOnly.laceTreatment,'double-existing');
  assert.deepEqual(menuOnly.hypothesis.scope.surfaces,['logo','laces']);
  const [emptyPaint]=plan({surfaces:[],intent:'',requestedLaceTreatment:'recolor'});
  assert.equal(emptyPaint.laceTreatment,'recolor');
  assert.deepEqual(emptyPaint.hypothesis.scope.surfaces,['laces']);

});
