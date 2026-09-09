import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('draft DNA selects a distinct holistic upper system and makes it part of duplicate prevention', () => {
  const page = read('app/page.tsx');
  assert.match(page, /const holisticUpperSystems = \[/);
  assert.match(page, /const wholePanelUpperSystems = \[/);
  assert.match(page, /holisticUpperSystem = randomPick\(wholePanelMode \? wholePanelUpperSystems : holisticUpperSystems\)/);
  assert.match(page, /整体鞋帮设计骨架：\$\{holisticUpperSystem\}/);
  assert.match(page, /整体性硬要求：先确定一个主视觉/);
  assert.match(page, /holisticUpperSystem,\s*\n/);
  assert.match(page, /允许对完整现有裁片大胆改色和喷涂/);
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
