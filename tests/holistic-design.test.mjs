import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('draft generation is style-led with one independent color reference and optional finish', () => {
  const page = read('app/page.tsx');
  assert.doesNotMatch(page, /inferDesignExecutionProfile/);
  assert.doesNotMatch(page, /designExecutionPrompt/);
  assert.match(page, /唯一主风格=/);
  assert.match(page, /独立配色参考=/);
  assert.match(page, /只读取颜色和比例，不继承其构图或符号/);
  assert.match(page, /整片改色执行级别：主模式/);
  assert.match(page, /皮革、合成革、TPU／塑料与非接地橡胶外覆件均可整件改色/);
  assert.match(page, /允许重点设计一个区域，也允许组合几个区域/);
  assert.match(page, /techniques: \[techniqueA\]/);
  assert.match(page, /辅助表面工艺最多一个=\$\{techniqueA\}/);
});

test('restrained color-only concepts are reduced and still require boundary and craft changes', () => {
  const page = read('app/page.tsx');
  const modes = page.slice(page.indexOf('const conceptModes = ['), page.indexOf('const audienceProfiles'));
  assert.equal((modes.match(/整片配色与材质/g) || []).length, 1);
  assert.match(modes, /整体线面层级/);
  assert.match(modes, /结构线视觉系统/);
  assert.match(modes, /材质与工艺层级/);
  assert.match(modes, /不能把每块裁片平均平涂成互不相关的颜色/);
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
  for (const phrase of ['网布、飞织和开放针织不属于整片改色候选', '禁止整片、均匀、高覆盖改色和大面积渐变', '大面积重点色面改用适合的皮革、合成革、TPU／塑件或非接地橡胶覆件']) assert.ok(page.includes(phrase), phrase);
  for (const phrase of ['OPEN MESH / ENGINEERED MESH / FLYKNIT / OPEN KNIT', 'NEVER recolor an entire mesh or open-knit panel', 'original base color MUST remain dominant', 'Adhesion, flex, hand feel and airflow remain pending physical samples']) assert.ok(route.includes(phrase), phrase);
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
  assert.match(page, /const upperGraphicMode = hasEligibleGraphicCanvas/);
  assert.match(migration, /鞋帮图案联动/);
  for (const phrase of ['STYLE-LED ELIGIBLE SURFACE', 'hero shape, path, negative space, controlled graphic', 'single assigned main style decide', 'non-metal original Logo', 'preserving its exact identity']) {
    assert.ok(route.includes(phrase), `route: ${phrase}`);
  }
});

test('every eligible leather draft visibly uses a broad outer upper and its original logo', () => {
  const page = read('app/page.tsx');
  const route = read('app/api/design/route.ts');
  const active = page.slice(page.indexOf('function draftSeed('), page.indexOf('async function compressImage'));
  assert.doesNotMatch(active, /const upperSlot = index % 5/);
  assert.doesNotMatch(active, /customizationDnaPrompt|conceptMode|symbolFamily|outerUpperTreatment|holisticUpperSystem|randomPick\(toeTreatments\)|productionPlanPrompt/);
  assert.match(active, /批次表面焦点=UPPER-STYLE CANVAS/);
  assert.match(active, /不得再加入消费者 DNA、随机构图模板、随机符号家族、随机鞋头方案或母 DNA/);
  assert.match(active, /图形策略=由“\$\{theme\?\.name \|\| '主风格'\}”自行决定/);
  assert.match(page, /批次表面要求=UPPER-LOGO REQUIRED/);
  assert.match(page, /return `\$\{saved\}\$\{common\}`/);
  assert.match(page, /不能保持上传时的空白同色/);
  for (const parent of ['CLEAN TONAL｜净色同调', 'SIGNAL COLOR BREAK｜信号撞色', 'PASTEL PANEL SPLIT｜粉彩分片', 'TONAL LUXURY｜低调奢华', 'HERITAGE PATINA｜复古包浆', 'METALLIC SURFACE｜金属表面', 'FULL CANVAS GRAPHIC｜完整画布图形']) {
    assert.ok(page.split(parent).length - 1 >= 2, `mapped family: ${parent}`);
  }
  assert.match(route, /MANDATORY UPPER-STYLE CANVAS/);
  assert.match(route, /principal canvas for the one assigned main style in every applicable draft/);
  assert.match(route, /Do not apply a fixed slot template/);
  assert.match(route, /COMPLETION CONDITION FOR EVERY APPLICABLE DRAFT/);
  assert.match(route, /manual material selection in the Design DNA is authoritative/);
  assert.match(route, /LOGO IDENTITY LOCK MEANS KEEP ITS GEOMETRY AND BRAND RECOGNITION, NOT ITS ORIGINAL SURFACE COLOR/);
  assert.match(route, /\$\{upperLogoRequired\}\$\{batchSurfaceFocus\}\\n\$\{identity\}/);
  assert.match(route, /\$\{masterHardRules\}/);
  assert.match(route, /do not leave the large outer upper blank/);
  assert.match(route, /under ZERO-GRAPHIC LOCK use only color, finish, gradient or outline/);
  assert.match(route, /UPPER AND ORIGINAL LOGO REQUIRED/);
  assert.match(route, /Never horizontally mirror or flip it/);
  assert.match(route, /never substitute a right-side view/);
  assert.match(route, /Every visible original non-metal Logo on the editable outer upper must participate/);
  assert.match(route, /must not remain untouched, blank, white-on-white or same-color/);
});
