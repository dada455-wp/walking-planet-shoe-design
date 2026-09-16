INSERT INTO design_library_entries (id,name,category,source_type,status,summary,emotion,palette,composition,techniques,culture_elements,material_fit,creative_risk,trend_score,source_url,observed_at,created_at,updated_at,design_dna) VALUES (
  'rule-v301-left-inner-negative-mask',
  'V3.01 左内侧最终负遮罩与双内侧统一保护',
  'rule','system_rule','active',
  '左内侧单图及整双鞋45度中所有可见内侧必须使用最终负遮罩。内侧中腰、足弓、鞋眼片中段、Logo及承载面、内侧中段中底侧墙复制对应原图。只有主稿真实变化到达鞋头或外后跟物理端部时才允许短距离包裹，并在第一条接缝停止；该遮罩覆盖通用鞋帮、Logo、材质和整体延续规则。',
  '[]','[]',
  '左内侧原图遮罩；双内侧统一边界；端部条件包裹；最终优先级',
  '["左内侧负遮罩","左右内侧统一保护","内侧中段侧墙保护","第一接缝停止"]','[]',
  '["左内侧单图与整双鞋45度生成返修"]',0,0,NULL,'2026-09-16',
  '2026-09-16T09:00:00.000Z','2026-09-16T09:00:00.000Z',NULL
) ON CONFLICT(id) DO UPDATE SET name=excluded.name,status='active',summary=excluded.summary,composition=excluded.composition,techniques=excluded.techniques,material_fit=excluded.material_fit,updated_at=excluded.updated_at;
--> statement-breakpoint
PRAGMA optimize;
