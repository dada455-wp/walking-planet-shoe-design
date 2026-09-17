INSERT INTO design_library_entries (id,name,category,source_type,status,summary,emotion,palette,composition,techniques,culture_elements,material_fit,creative_risk,trend_score,source_url,observed_at,created_at,updated_at,design_dna) VALUES (
  'rule-v309-open-mesh-base-color-lock',
  'V3.09 开放网面原图底色锁定',
  'rule','system_rule','active',
  '真实开放网布、工程网布、飞织与开放针织必须保持上传原图的底色、明暗、饱和度和整体色彩分布，禁止整片改色、全局综合色、统一变暗变亮、大面积渐变或被相邻骨架配色带动。只有构图明确点名的小范围才允许低覆盖透明薄喷或稀疏手绘；实体骨架是独立可设计表面，网面锁定不能恢复或擦除骨架设计。',
  '["材质真实","制作可行","边界清楚"]','["原图网面底色锁定","局部低覆盖可选"]',
  '保护区、网面底色锁定、实体骨架与Logo、其余实体面使用互斥表面地图',
  '["小范围透明薄喷","稀疏手绘；仅构图明确点名时"]','[]',
  '["开放网布","工程网布","飞织","开放针织"]',0,0,NULL,'2026-09-17',
  '2026-09-17T18:00:00.000Z','2026-09-17T18:00:00.000Z',NULL
) ON CONFLICT(id) DO UPDATE SET name=excluded.name,status='active',summary=excluded.summary,emotion=excluded.emotion,palette=excluded.palette,composition=excluded.composition,techniques=excluded.techniques,culture_elements=excluded.culture_elements,material_fit=excluded.material_fit,updated_at=excluded.updated_at;
--> statement-breakpoint
PRAGMA optimize;
