INSERT INTO design_library_entries (id,name,category,source_type,status,summary,emotion,palette,composition,techniques,culture_elements,material_fit,creative_risk,trend_score,source_url,observed_at,created_at,updated_at,design_dna) VALUES (
  'rule-v302-left-inner-two-end-mask',
  'V3.02 左内侧仅鞋头与鞋跟可变',
  'rule','system_rule','active',
  '左内侧成品图只允许鞋头端与鞋跟端两个独立可选遮罩发生变化。只有主稿真实设计到达对应物理端部时才允许延续，并在第一条朝向内侧中腰的接缝停止；两个遮罩以外全部复制左内侧原图。左内侧禁止延续绑带，内侧中腰、Logo、鞋眼片、鞋带、鞋舌、鞋口、内侧中段侧墙及其他表面不得修改。',
  '[]','[]',
  '鞋头端遮罩；鞋跟端遮罩；其余左内侧原图锁定',
  '["鞋头端条件延续","鞋跟端条件延续","双端遮罩外零修改","左内侧禁绑带"]','[]',
  '["左内侧成品图生成与返修"]',0,0,NULL,'2026-09-16',
  '2026-09-16T09:30:00.000Z','2026-09-16T09:30:00.000Z',NULL
) ON CONFLICT(id) DO UPDATE SET name=excluded.name,status='active',summary=excluded.summary,composition=excluded.composition,techniques=excluded.techniques,material_fit=excluded.material_fit,updated_at=excluded.updated_at;
--> statement-breakpoint
PRAGMA optimize;
