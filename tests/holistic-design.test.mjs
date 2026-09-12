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
  assert.match(page, /材质只决定颜色与图形如何落在真实表面/);
  assert.match(page, /表达方式=\$\{expressionMethod\}/);
  assert.match(page, /表达方式不得反过来决定风格、颜色或构图/);
  assert.doesNotMatch(page, /assignedColorReference|materialCompatibleTechniques|techniqueA/);
});

test('obsolete parallel design templates are removed from the active page', () => {
  const page = read('app/page.tsx');
  for (const obsolete of ['const conceptModes', 'const audienceProfiles', 'const symbolFamilies', 'const toeTreatments', 'const wholePanelUpperSystems', 'const styleSystems', 'const palettes'])
    assert.doesNotMatch(page, new RegExp(obsolete));
  assert.match(page, /唯一执行顺序/);
  assert.match(page, /分析原鞋结构、裁片、实体覆盖骨架、所有 Logo 与品牌构成/);
  const migration = read('drizzle/0007_v239_holistic_upper_design.sql');
  assert.match(migration, /一个主视觉加至少两个跨部位呼应/);
  assert.match(migration, /减少纯配色方案比例/);
  assert.match(migration, /不增加物理裁片、五金、开孔或换材/);
});

test('central perforated backing is editable while real mesh openings and gaps remain physically open', () => {
  const page = read('app/page.tsx');
  const route = read('app/api/design/route.ts');
  const library = read('app/api/library/route.ts');
  const migration = read('drizzle/0017_v260_mesh_thin_spray_protection.sql');
  for (const phrase of ['三条纹之间及后方的中腰中央承载面也明确可设计', '打孔闭合皮革、合成革或织物不能只因看见孔洞就误判为保护网面', '跨缝色块、笔触或图形都要在物理空隙处断开']) assert.ok(page.includes(phrase), phrase);
  for (const phrase of ['complete central midfoot backing visible between and behind original stripes is editable', 'perforated closed leather, synthetic leather or textile is not protected open mesh', 'keep openings transparent', 'never fill a void or bridge pigment across a gap']) assert.ok(route.includes(phrase), phrase);
  for (const text of [library, migration]) {
    for (const phrase of ['网面原底色与局部薄喷保护', '禁止整片均匀改色、大面积渐变和高覆盖喷涂', '局部低覆盖、低密度薄喷']) assert.ok(text.includes(phrase), phrase);
  }
  assert.match(migration, /rule-v260-mesh-thin-spray-protection/);
  assert.match(migration, /网布与开放针织禁止整片改色/);
});

test('solid rubber or TPU cage over mesh joins the whole-shoe composition', () => {
  const page = read('app/page.tsx');
  const route = read('app/api/design/route.ts');
  const plan = read('lib/design-direction.ts');
  for (const phrase of ['完整现有非接地橡胶／硅胶覆盖骨架可成为主要设计画布', '不能整组保持米色、白色、黑色或其他原色', '让骨架成为主设计并把同一配色、路径或图形延续到中底外侧宽带或至少一处相邻实体裁片']) assert.ok(page.includes(phrase), phrase);
  for (const phrase of ['structural cage/overlay laid over mesh', 'primary editable upper canvas', 'continue the adjacent/lower design across the cage surface', 'never paint the mesh void as if it were part of the cage']) assert.ok(route.includes(phrase), phrase);
  for (const phrase of ['网面外侧实体覆盖骨架', '不能整组保持原色，也不能只做极少点缀', '跨空隙设计分段对位']) assert.ok(plan.includes(phrase), phrase);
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
  for (const phrase of ['MATERIAL IS AN EDITABLE-SURFACE BOUNDARY ONLY', 'color, gradient, registered graphics or finish', 'outer Logo and wordmark', 'original brand stripe', 'midsole-sidewall embossed/debossed Logos']) {
    assert.ok(route.includes(phrase), `route: ${phrase}`);
  }
});

test('every draft adapts sidewall priority while connecting solid cage and outer branding', () => {
  const page = read('app/page.tsx');
  const route = read('app/api/design/route.ts');
  const active = page.slice(page.indexOf('function draftSeed('), page.indexOf('async function compressImage'));
  assert.doesNotMatch(active, /const upperSlot = index % 5/);
  assert.doesNotMatch(active, /customizationDnaPrompt|conceptMode|symbolFamily|outerUpperTreatment|holisticUpperSystem|randomPick\(toeTreatments\)|productionPlanPrompt/);
  assert.match(active, /批次表面焦点=CONNECTED-SOLID-SURFACE CANVAS/);
  assert.match(active, /实体覆盖骨架规则/);
  assert.match(active, /不能只设计网面、下方侧墙或骨架上的极少点缀/);
  assert.doesNotMatch(active, /hasEligibleGraphicCanvas/);
  assert.match(active, /设计者所说的“鞋帮”是鞋面下方、最底部接地外底上方的中底外侧宽带／侧墙/);
  assert.match(active, /先判断其可见厚度、高度和有效面积/);
  assert.match(active, /宽厚且有明显垂直画布时必须参与主设计/);
  assert.match(active, /细薄、低矮、接近窄边时仍可设计，但不强制成为重点/);
  assert.match(active, /主视觉上移到实体鞋面、交叉品牌条纹、条纹周边及后方承载面、皮革包边和其他非金属结构覆件/);
  assert.match(active, /外侧鞋面 Logo／文字、三条纹等原有品牌构成/);
  assert.match(active, /中腰中央承载面不因打孔或材料缝隙成为保护区/);
  assert.match(active, /任何跨缝色块、笔触或图形都要在物理空隙处断开，再在下一块材料上对位延续/);
  assert.match(active, /不要求同色/);
  assert.match(active, /图形与符号策略=完全由“\$\{theme\?\.name \|\| '主风格'\}”及其文化意义决定/);
  assert.match(page, /批次表面要求=ADAPTIVE-SIDEWALL/);
  assert.match(page, /if \(\/CONNECTED-SOLID-SURFACE CANVAS\/\.test\(saved\)\) return saved/);
  assert.doesNotMatch(page, /UPPER-LOGO REQUIRED/);
  assert.match(page, /return `\$\{saved\}\$\{common\}`/);
  assert.match(page, /不能整组保持米色、白色、黑色或其他原色/);
  assert.doesNotMatch(active, /CLEAN TONAL|SIGNAL COLOR BREAK|PASTEL PANEL SPLIT|TONAL LUXURY|HERITAGE PATINA|METALLIC SURFACE|FULL CANVAS GRAPHIC/);
  assert.match(route, /ADAPTIVE CONNECTED SOLID-SURFACE CANVAS/);
  assert.match(route, /visible height, thickness and usable area of the midsole\/cupsole side band called “鞋帮”/);
  assert.match(route, /A broad\/tall band must visibly join the design/);
  assert.match(route, /A thin\/shallow rim remains editable but is optional/);
  assert.match(route, /place the main composition on upper solid leather\/synthetic panels, non-metal structural overlays, original brand stripes/);
  assert.match(route, /trust the designer's manual material selection/);
  assert.match(route, /\$\{upperLogoRequired\}\$\{batchSurfaceFocus\}\\n\$\{identity\}/);
  assert.match(route, /\$\{masterHardRules\}/);
  assert.match(route, /ADAPTIVE SIDE BAND, SOLID UPPER AND OUTER BRANDING REQUIRED/);
  assert.match(route, /never substitute a right-side view/);
  assert.match(route, /Metal Logo hardware is the only Logo recolor exception/);
  assert.match(route, /original three-stripe or similar brand elements/);
  assert.match(route, /complete central midfoot backing visible between and behind those stripes/);
  assert.match(route, /If a solid cage sits over mesh, its complete surface remains a required primary canvas/);
  assert.match(route, /Keep holes and material gaps open/);
  assert.match(route, /preserve leather grain, texture, stitch rows, edges, overlaps, stripe count and exact geometry/);
  assert.match(route, /Different editable zones may use different colors and expressions while belonging to the same composition/);
  assert.match(route, /Preserve only the bottom ground-contact outsole and tread color/);
});
