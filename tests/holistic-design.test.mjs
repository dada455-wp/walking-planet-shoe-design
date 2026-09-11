import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('draft DNA selects a distinct holistic upper system and makes it part of duplicate prevention', () => {
  const page = read('app/page.tsx');
  assert.match(page, /const holisticUpperSystems = \[/);
  assert.match(page, /const wholePanelUpperSystems = \[/);
  assert.match(page, /const wholePanelTechniques = \[/);
  assert.match(page, /const wholePanelTechniquesByFamily/);
  assert.match(page, /techniquePool = wholePanelMode \? wholePanelTechniquesByFamily/);
  assert.match(page, /wholePanelSystemsByFamily\[family\?\.name/);
  assert.match(page, /整体鞋帮设计骨架：\$\{holisticUpperSystem\}/);
  assert.match(page, /一个适配实体覆件的完整重点色面即可成为主视觉/);
  assert.match(page, /holisticUpperSystem,\s*\n/);
  assert.match(page, /整片改色执行级别：主模式/);
  assert.match(page, /皮革、合成革、TPU／塑料与非接地橡胶外覆件均可整件改色/);
  assert.match(page, /允许只重点设计其中一个区域，其余区域保持原样/);
  assert.match(page, /线条、描边、喷点、喷绘、飞溅、手画、笔触、做旧和只改小 Logo 最多只能作为极少辅助/);
  assert.match(page, /大面积非金属 Logo 的完整表面设计可以独立承担重点色面/);
  assert.match(page, /wholePanelMode \? \[techniqueA, techniqueB\]/);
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

test('broad closed outer-upper panels can carry a coordinated main graphic', () => {
  const page = read('app/page.tsx');
  const route = read('app/api/design/route.ts');
  const dna = read('lib/library-dna.ts');
  const migration = read('drizzle/0020_v268_outer_upper_graphic_combination.sql');
  for (const phrase of ['鞋帮图案联动', '宽阔平整', '完整主图案', 'Logo 配色／外描边', '相邻实体裁片', '鞋头鞋面', '外后跟']) {
    assert.ok(page.includes(phrase), `page: ${phrase}`);
    assert.ok(dna.includes(phrase), `dna: ${phrase}`);
    assert.ok(migration.includes(phrase), `migration: ${phrase}`);
  }
  for (const phrase of ['OUTER-UPPER GRAPHIC COMBINATION', 'ONE dominant original graphic', 'AT LEAST ONE supporting element', 'Logo relief', 'plain panel recolor']) {
    assert.ok(route.includes(phrase), `route: ${phrase}`);
  }
});
