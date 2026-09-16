INSERT INTO design_library_entries (id,name,category,source_type,status,summary,emotion,palette,composition,techniques,culture_elements,material_fit,creative_risk,trend_score,source_url,observed_at,created_at,updated_at,design_dna) VALUES (
  'rule-v300-right-inner-negative-mask',
  'V3.00 整双鞋45度右内侧负遮罩',
  'rule','system_rule','active',
  '整双鞋45度中的右内侧必须先建立最终负遮罩。右内侧中腰、内侧鞋眼片中段、足弓裁片、Logo及承载面、内侧中段中底侧墙使用对应45度原图，禁止继承外侧配色和图案。只有主稿真实变化到达鞋头或外后跟端部时才允许短距离包裹，并在第一条接缝停止。该负遮罩覆盖通用鞋帮、Logo和整体延续规则。',
  '[]','[]',
  '右内侧中段原图遮罩；鞋头后跟条件包裹；最终优先级',
  '["右内侧负遮罩","内侧中段侧墙保护","端部真实变化判定","第一接缝停止"]','[]',
  '["整双鞋45度生成与返修"]',0,0,NULL,'2026-09-16',
  '2026-09-16T08:30:00.000Z','2026-09-16T08:30:00.000Z',NULL
) ON CONFLICT(id) DO UPDATE SET name=excluded.name,status='active',summary=excluded.summary,composition=excluded.composition,techniques=excluded.techniques,material_fit=excluded.material_fit,updated_at=excluded.updated_at;
--> statement-breakpoint
PRAGMA optimize;
