import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('draft generation is style-led with shoe-base color and a subordinate expression method', () => {
  const page = read('app/page.tsx');
  assert.doesNotMatch(page, /inferDesignExecutionProfile/);
  assert.doesNotMatch(page, /designExecutionPrompt/);
  assert.match(page, /唯一主风格=/);
  assert.match(page, /原鞋主色=\$\{baseToneLabel\}/);
  assert.match(page, /依据原鞋主色选择能突出该风格及其意义的配色/);
  assert.match(page, /材质只用于判断现有表面能否改色/);
  assert.match(page, /表达方式=\$\{expressionMethod\}/);
  assert.match(page, /表达方式不得反过来决定风格、颜色或构图/);
  assert.doesNotMatch(page, /assignedColorReference|materialCompatibleTechniques|techniqueA/);
});

test('obsolete parallel design templates are removed from the active page', () => {
  const page = read('app/page.tsx');
  for (const obsolete of ['const conceptModes', 'const audienceProfiles', 'const symbolFamilies', 'const toeTreatments', 'const wholePanelUpperSystems', 'const styleSystems', 'const palettes'])
    assert.doesNotMatch(page, new RegExp(obsolete));
  assert.match(page, /唯一执行顺序/);
  assert.match(page, /原鞋结构、裁片、Logo与所有可设计区域/);
  const migration = read('drizzle/0007_v239_holistic_upper_design.sql');
  assert.match(migration, /一个主视觉加至少两个跨部位呼应/);
  assert.match(migration, /减少纯配色方案比例/);
  assert.match(migration, /不增加物理裁片、五金、开孔或换材/);
});

test('mesh and open knit stay original-base local thin-spray surfaces across DNA and image prompts', () => {
  const page = read('app/page.tsx');
  const route = read('app/api/design/route.ts');
  const library = read('app/api/library/route.ts');
  const migration = read('drizzle/0017_v260_mesh_thin_spray_protection.sql');
  for (const phrase of ['网布、飞织和开放针织保持原底色为主', '皮革、合成革、TPU／塑件、非接地橡胶和适配闭合织物可按主风格处理完整原裁片']) assert.ok(page.includes(phrase), phrase);
  for (const phrase of ['Open mesh, engineered mesh, Flyknit and open knit', 'original base color dominant', 'only localized low-coverage treatment']) assert.ok(route.includes(phrase), phrase);
  for (const text of [library, migration]) {
    for (const phrase of ['网面原底色与局部薄喷保护', '禁止整片均匀改色、大面积渐变和高覆盖喷涂', '局部低覆盖、低密度薄喷']) assert.ok(text.includes(phrase), phrase);
  }
  assert.match(migration, /rule-v260-mesh-thin-spray-protection/);
  assert.match(migration, /网布与开放针织禁止整片改色/);
});

test('broad closed outer-upper panels can carry one coordinated main graphic', () => {
  const page = read('app/page.tsx');
  const route = read('app/api/design/route.ts');
  const dna = read('lib/design-diversity.ts');
  const migration = read('drizzle/0020_v268_outer_upper_graphic_combination.sql');
  for (const phrase of ['FULL CANVAS GRAPHIC', '宽阔平整', '完整原创主图形', 'Logo', '适配部位']) {
    assert.ok(dna.includes(phrase), `dna: ${phrase}`);
  }
  assert.doesNotMatch(page, /const styleAllowsGraphic =/);
  assert.match(page, /图形与符号策略=完全由/);
  assert.match(migration, /鞋帮图案联动/);
  for (const phrase of ['MATERIAL IS AN EDITABLE-SURFACE BOUNDARY ONLY', 'large color field, hero shape, path, negative space, controlled graphic', 'one assigned main style', 'original non-metal Logo', 'preserving its exact geometry']) {
    assert.ok(route.includes(phrase), `route: ${phrase}`);
  }
});

test('every draft visibly uses the sidewall panel directly above the sole and every non-metal logo', () => {
  const page = read('app/page.tsx');
  const route = read('app/api/design/route.ts');
  const active = page.slice(page.indexOf('function draftSeed('), page.indexOf('async function compressImage'));
  assert.doesNotMatch(active, /const upperSlot = index % 5/);
  assert.doesNotMatch(active, /customizationDnaPrompt|conceptMode|symbolFamily|outerUpperTreatment|holisticUpperSystem|randomPick\(toeTreatments\)|productionPlanPrompt/);
  assert.match(active, /批次表面焦点=UPPER-STYLE CANVAS/);
  assert.doesNotMatch(active, /hasEligibleGraphicCanvas/);
  assert.match(active, /鞋底正上方、沿中腰至后腰连接鞋底与鞋面的外侧大面积侧帮／侧墙裁片/);
  assert.match(active, /这块外侧侧帮／侧墙是每稿必须完成的主风格画布，不是候选项/);
  assert.match(active, /修改鞋头、鞋带、Logo、小边条或零散小点不能替代侧帮设计/);
  assert.match(active, /图形与符号策略=完全由“\$\{theme\?\.name \|\| '主风格'\}”及其文化意义决定/);
  assert.match(page, /批次表面要求=UPPER-LOGO REQUIRED/);
  assert.match(page, /return `\$\{saved\}\$\{common\}`/);
  assert.match(page, /不能保持上传时的空白同色/);
  assert.doesNotMatch(active, /CLEAN TONAL|SIGNAL COLOR BREAK|PASTEL PANEL SPLIT|TONAL LUXURY|HERITAGE PATINA|METALLIC SURFACE|FULL CANVAS GRAPHIC/);
  assert.match(route, /MANDATORY LATERAL SIDEWALL \/ QUARTER-PANEL CANVAS/);
  assert.match(route, /LATERAL SIDEWALL \/ QUARTER-PANEL CANVAS/);
  assert.match(route, /broad outer-side panel immediately above the midsole/);
  assert.match(route, /shoe-side wall panel, NOT the sole or midsole, toe, eyestay, tongue/);
  assert.match(route, /Do not apply a fixed slot template/);
  assert.match(route, /COMPLETION CONDITION FOR EVERY DRAFT/);
  assert.match(route, /trust the designer's manual material selection/);
  assert.match(route, /LOGO IDENTITY LOCK MEANS KEEP ITS GEOMETRY AND BRAND RECOGNITION, NOT ITS ORIGINAL SURFACE COLOR/);
  assert.match(route, /\$\{upperLogoRequired\}\$\{batchSurfaceFocus\}\\n\$\{identity\}/);
  assert.match(route, /\$\{masterHardRules\}/);
  assert.match(route, /does not justify leaving it blank/);
  assert.match(route, /LATERAL SIDEWALL AND ORIGINAL LOGO REQUIRED/);
  assert.match(route, /Never horizontally mirror or flip it/);
  assert.match(route, /never substitute a right-side view/);
  assert.match(route, /Every visible original non-metal Logo.*must participate/);
  assert.match(route, /must not remain untouched, blank, white-on-white or same-color/);
  assert.match(route, /Metal Logo hardware is the only Logo recolor exception/);
  assert.match(route, /including leather, synthetic leather, textile, TPU\/plastic, rubber, print and embossing/);
  assert.match(route, /Under ZERO-GRAPHIC LOCK or a restrained tonal style/);
});
