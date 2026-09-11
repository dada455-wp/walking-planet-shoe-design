import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inferDesignExecutionProfile, designExecutionPrompt } from '../lib/design-execution.ts';
import { designDiversityFamilies } from '../lib/design-diversity.ts';

const base = {
  tier: 'daily', aliases: [], sourceCategories: ['鞋类'], season: '2026 FW', sourceNote: '', evidence: '',
  colors: [{ role: '主色', name: '黑', hex: '#111111', percent: 80 }, { role: '强调色', name: '粉', hex: '#ff66aa', percent: 20 }],
  colorRelation: '高明暗反差', colorTension: 4, expression: 'Interrupt', logoStrategy: '强调色', meaning: '能量',
  transferability: '按裁片转译', production: '遮罩改色', commercialTags: [], commercialEvidence: '',
};

test('every batch family becomes one executable parent profile', () => {
  for (const family of designDiversityFamilies) {
    const profile = inferDesignExecutionProfile(base, family);
    assert.equal(profile.parentDna, family.name);
    assert.equal(profile.kind, family.kind);
    assert.equal(profile.graphicCount, family.kind === 'graphic' ? 1 : 0);
  }
});

test('non-graphic profiles explicitly ban decorative fallback', () => {
  const family = designDiversityFamilies.find(item => item.kind === 'color');
  const prompt = designExecutionPrompt(inferDesignExecutionProfile(base, family));
  assert.match(prompt, /图形数量=0/);
  for (const word of ['花卉', '文字', '数字', '符号', '喷点', '飞溅', '手绘插画']) assert.ok(prompt.includes(word), word);
});

test('legacy DNA is grouped without requiring a schema migration', () => {
  assert.match(inferDesignExecutionProfile({ ...base, expression: 'Metallic alloy surface' }).parentDna, /METALLIC SURFACE/);
  assert.match(inferDesignExecutionProfile({ ...base, expression: '完整原创图案', colorTension: 2 }).parentDna, /FULL CANVAS GRAPHIC/);
});

test('the canonical reference library remains searchable across all nine parent DNA groups', () => {
  const entries = JSON.parse(readFileSync(new URL('../lib/design-dna-batch.json', import.meta.url), 'utf8'));
  const parents = new Set(entries.map(entry => inferDesignExecutionProfile(entry.designDna, undefined, entry.name).parentDna));
  assert.equal(parents.size, 9);
  assert.ok(parents.has('FULL CANVAS GRAPHIC｜完整画布图形'));
  assert.ok(parents.has('CLEAN TONAL｜净色同调'));
});
