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
  assert.match(page, /锁定原始左外侧图并逐块建立完整表面地图/);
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
  for (const phrase of ['完整现有非接地橡胶／硅胶覆盖骨架可成为主要设计画布', '完整骨架必须参与', '可连接鞋帮或任一相邻实体裁片']) assert.ok(page.includes(phrase), phrase);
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
  for (const phrase of ['MATERIAL IS AN EDITABLE-SURFACE BOUNDARY ONLY', 'They may use different colors, gradients, outlines, graphics and finishes', 'upper-side Logo/wordmarks', 'original three-stripe or similar brand elements', 'midsole-sidewall embossed/debossed Logos']) {
    assert.ok(route.includes(phrase), `route: ${phrase}`);
  }
});

test('every draft maps and resolves all significant editable outer surfaces', () => {
  const page = read('app/page.tsx');
  const route = read('app/api/design/route.ts');
  const active = page.slice(page.indexOf('function draftSeed('), page.indexOf('async function compressImage'));
  assert.doesNotMatch(active, /const upperSlot = index % 5/);
  assert.doesNotMatch(active, /customizationDnaPrompt|conceptMode|symbolFamily|outerUpperTreatment|holisticUpperSystem|randomPick\(toeTreatments\)|productionPlanPrompt/);
  assert.match(active, /批次表面流程=COMPLETE-OUTER-SURFACE-MAP/);
  assert.doesNotMatch(active, /hasEligibleGraphicCanvas/);
  assert.match(active, /先以原始左外侧图逐块识别并列全所有可见表面/);
  assert.match(active, /分为可设计实体、按材质限制表达的表面和保护区/);
  assert.match(active, /鞋型高低、鞋帮厚薄只决定视觉主次，不决定能否设计/);
  assert.match(active, /高帮和低帮上的皮革、合成革、适用织物、非金属橡胶／硅胶／TPU／塑件/);
  assert.match(active, /每块有明显面积的可设计实体都要被安排为主视觉、辅助、连续衔接或有意保留的支撑留白/);
  assert.match(active, /禁止因漏识别让大块实体保持原色，造成只完成半双鞋的感觉/);
  assert.match(active, /有意留白必须通过相邻色、轮廓边缘、明暗或材质反差与整体建立关系/);
  assert.match(active, /最后检查鞋头至后跟、上部至侧墙是否形成一套完成的整体构图/);
  assert.match(active, /外侧鞋面 Logo／文字、三条纹等原有品牌构成/);
  assert.match(active, /三条纹之间及后方的中腰中央承载面也明确可设计/);
  assert.match(active, /任何跨缝色块、笔触或图形都要在物理空隙处断开，再在下一块材料上对位延续/);
  assert.match(active, /不要求同色/);
  assert.match(active, /图形与符号策略=完全由“\$\{theme\?\.name \|\| '主风格'\}”及其文化意义决定/);
  assert.match(page, /if \(\/COMPLETE-OUTER-SURFACE-MAP\/\.test\(saved\)\) return saved/);
  assert.doesNotMatch(page, /UPPER-LOGO REQUIRED/);
  assert.match(page, /return `\$\{saved\}\$\{common\}`/);
  assert.doesNotMatch(active, /CLEAN TONAL|SIGNAL COLOR BREAK|PASTEL PANEL SPLIT|TONAL LUXURY|HERITAGE PATINA|METALLIC SURFACE|FULL CANVAS GRAPHIC/);
  assert.match(route, /COMPLETE OUTER SURFACE MAP — FINAL COMPOSITION CHECK/);
  assert.match(route, /Classify every visible surface as an editable solid surface, a material-limited surface, or a protected surface/);
  assert.match(route, /Shoe height and side-band thickness change visual priority only; they never remove an otherwise editable surface/);
  assert.match(route, /Assign each significant editable solid region one explicit compositional role: primary, secondary, connected continuation, or intentional supporting neutral/);
  assert.match(route, /Do not leave an obvious editable island in the uploaded color through omission/);
  assert.match(route, /Intentional neutral space must visibly support the design through adjacent color, edge, value or material contrast/);
  assert.match(route, /toe-to-heel and upper-to-sidewall completeness audit/);
  assert.match(route, /trust the designer's manual material selection/);
  assert.match(route, /\$\{surfaceCompletion\}\\n\$\{identity\}/);
  assert.match(route, /\$\{masterHardRules\}/);
  assert.match(route, /never mirror it or substitute a right-side view/);
  assert.match(route, /Metal Logo hardware is the only Logo recolor exception/);
  assert.match(route, /original three-stripe or similar brand elements/);
  assert.match(route, /complete central midfoot backing visible between and behind those stripes/);
  assert.match(route, /If a solid cage sits over mesh, its complete surface must participate/);
  assert.match(route, /Preserve exact lettering, grain, texture, stitch rows, geometry, counts, openings, edges, overlaps, perforations, proportions, direction, relief, holes and physical gaps/);
  assert.match(route, /Different editable zones may use different colors and expressions while belonging to the same composition/);
  assert.match(route, /Preserve only the bottom ground-contact outsole and tread color/);
});
