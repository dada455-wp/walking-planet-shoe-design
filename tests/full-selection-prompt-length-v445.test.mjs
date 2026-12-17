import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { workflow } from './helpers/design-workflow-fixture.mjs';
import { parseDesignDna } from '../lib/library-dna.ts';

const rows = JSON.parse(readFileSync(new URL('./fixtures/live-asset-integration-v428.json', import.meta.url))).completeRows;
const list = value => Array.isArray(value) ? value : JSON.parse(value || '[]');
const library = rows.map(row => ({
  ...row,
  status: row.status,
  sourceType: row.source_type,
  sourceUrl: row.source_url,
  updatedAt: row.updated_at,
  createdAt: row.created_at,
  emotion: list(row.emotion),
  palette: list(row.palette),
  techniques: list(row.techniques),
  cultureElements: list(row.culture_elements),
  materialFit: list(row.material_fit),
  creativeRisk: row.creative_risk,
  trendScore: row.trend_score,
  designDna: parseDesignDna(row.design_dna),
}));

// These four ordinary five-design batches exceeded 5900 characters in V4.44
// despite all positions being selected with no written request.
for (const seed of [7, 13, 17, 21]) test(`full selection generates five complete requests: seed ${seed}`, async () => {
  const result = await workflow({
    seed,
    count: 5,
    materials: ['leather', 'mesh', 'film', 'foam'],
    surfaces: ['toe', 'forefoot', 'midfoot', 'quarter', 'heel', 'sidewall'],
    uiDefaults: true,
    library,
  });
  assert.equal(result.calls.length, 5, result.messages.join('; '));
  for (const call of result.calls) {
    const card = call.fields.styleDirective;
    assert.ok(card.length <= 5900, `task card length ${card.length}`);
    assert.match(call.fields.clientBuild, /^V4\.\d+$/);
    assert.equal(call.prepareStatus, 200);
    assert.match(card, /本稿必参与位置=.*主要鞋面.*鞋头.*后跟.*中底侧面/);
    assert.match(card, /颜色：单一配色合同/);
    assert.match(card, /材料许可：/);
    assert.match(card, /独立动作合同：/);
    assert.ok(call.prompt?.includes('本稿必参与位置='));
  }
});
