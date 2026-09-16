INSERT INTO design_library_entries (id,name,category,source_type,status,summary,emotion,palette,composition,techniques,culture_elements,material_fit,creative_risk,trend_score,source_url,observed_at,created_at,updated_at,design_dna) VALUES (
  'rule-v295-logo-color-field-scope',
  'V2.95 大色面权限与非金属Logo主动设计',
  'rule','system_rule','active',
  '材质可制作不等于本稿必须整片改色。只有明确的大色面构图可以在一至两块指定实体裁片建立大色域，其余构图保留原鞋主色，禁止全鞋、全部皮革或所有可设计裁片统一换底色。缝制、凸起、压印、刺绣、印刷和覆片式非金属Logo与品牌条纹是必须参与设计的独立表面，不得当作保护区或未设计留白；保持原形、数量、比例、交叠、车线、方向和品牌识别。金属Logo保持原材质。',
  '[]','[]',
  '构图决定大色面权限；非金属Logo主动参与；材质只决定制作边界',
  '["指定裁片改色","Logo完整改色","逐条或逐字配色","受控渐变","完整对比描边"]','[]',
  '["皮革","合成革","致密织物","TPU或塑件","非接地橡胶","非金属品牌构成"]',0,0,NULL,'2026-09-16',
  '2026-09-16T03:00:00.000Z','2026-09-16T03:00:00.000Z',NULL
) ON CONFLICT(id) DO UPDATE SET name=excluded.name,status='active',summary=excluded.summary,composition=excluded.composition,techniques=excluded.techniques,material_fit=excluded.material_fit,updated_at=excluded.updated_at;
--> statement-breakpoint
PRAGMA optimize;
