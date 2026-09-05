// Run only to prepare this versioned migration; runtime reads the existing D1 table.
import fs from 'node:fs';
const entries = JSON.parse(fs.readFileSync(new URL('../lib/design-dna-batch.json', import.meta.url), 'utf8'));
const sqlValue = value => value == null ? 'NULL' : typeof value === 'number' ? String(value) : "'" + String(typeof value === 'object' ? JSON.stringify(value) : value).replaceAll("'", "''") + "'";
const columns = { id: 'id', name: 'name', category: 'category', sourceType: 'source_type', status: 'status', summary: 'summary', emotion: 'emotion', palette: 'palette', composition: 'composition', techniques: 'techniques', cultureElements: 'culture_elements', materialFit: 'material_fit', creativeRisk: 'creative_risk', trendScore: 'trend_score', sourceUrl: 'source_url', observedAt: 'observed_at', createdAt: 'created_at', updatedAt: 'updated_at', designDna: 'design_dna' };
const updates = ['name','summary','emotion','palette','composition','techniques','culture_elements','material_fit','updated_at','design_dna'];
const statements = entries.map(entry => {
  const aliases = [entry.name.split('｜')[0], ...entry.designDna.aliases].map(n => n.trim().toLowerCase());
  return `INSERT INTO design_library_entries (${Object.values(columns).join(',')})\nSELECT ${Object.keys(columns).map(k => sqlValue(entry[k])).join(',')}\nWHERE NOT EXISTS (SELECT 1 FROM design_library_entries WHERE id <> ${sqlValue(entry.id)} AND LOWER(TRIM(CASE WHEN instr(name,'｜')>0 THEN substr(name,1,instr(name,'｜')-1) ELSE name END)) IN (${aliases.map(sqlValue).join(',')}))\nON CONFLICT(id) DO UPDATE SET ${updates.map(c => `${c}=excluded.${c}`).join(',')} WHERE design_library_entries.design_dna IS NULL;`;
});
const path = new URL('../drizzle/0004_cross_category_design_dna.sql', import.meta.url);
const systemUpdate = `UPDATE design_library_entries SET name='网面区域与材料保真', summary='保留网孔、纤维和原材料质感；按原鞋允许区域与具体工艺限制改色或局部绘制，不堵孔、不换材。材料名称不自动禁止改色，当前已启用的用户制作限制优先。', palette='["按允许区域配色"]', composition='按原鞋可设计区域分配色彩，保留材料质感和当前具体限制', techniques='["区域改色","局部喷色","保留网孔"]', updated_at='2026-09-05T01:00:00.000Z' WHERE id='material-mesh-color-lock' AND source_type='system' AND summary='网布、飞织和大面积纤维网面不好稳定喷改，必须保留原有整体颜色；禁止整面喷色、灌色或大面积覆盖，主要配色应落在可喷绘的皮面、合成革和 TPU 裁片。';`;
fs.writeFileSync(path, 'ALTER TABLE `design_library_entries` ADD `design_dna` text;\n--> statement-breakpoint\n' + [...statements, systemUpdate].join('\n--> statement-breakpoint\n') + '\n');
console.log(`${entries.length} entries prepared for existing design_library_entries`);
