INSERT INTO design_library_entries (id,name,category,source_type,status,summary,emotion,palette,composition,techniques,culture_elements,material_fit,creative_risk,trend_score,source_url,observed_at,created_at,updated_at,design_dna) VALUES (
  'rule-v303-pair-outer-inner-face-map',
  'V3.03 45度外侧设计保留与内侧双端边界',
  'rule','system_rule','active',
  '整双鞋45度逐鞋逐面识别左右外侧与左右内侧，外侧和内侧遮罩互不重叠。所有可见外侧必须完整保留并延续左外侧主设计，禁止恢复成45度原鞋；所有可见内侧只允许主稿真实设计到达的鞋头端与鞋跟端延续，其他部分保持45度原图，内侧不延续绑带。',
  '[]','[]',
  '外侧主设计强制延续；内侧鞋头鞋跟双端遮罩；外内侧遮罩互斥',
  '["逐鞋逐面识别","外侧设计保留","内侧双端限制","遮罩互斥","内侧禁绑带"]','[]',
  '["整双鞋45度生成与返修"]',0,0,NULL,'2026-09-16',
  '2026-09-16T10:00:00.000Z','2026-09-16T10:00:00.000Z',NULL
) ON CONFLICT(id) DO UPDATE SET name=excluded.name,status='active',summary=excluded.summary,composition=excluded.composition,techniques=excluded.techniques,material_fit=excluded.material_fit,updated_at=excluded.updated_at;
--> statement-breakpoint
PRAGMA optimize;
