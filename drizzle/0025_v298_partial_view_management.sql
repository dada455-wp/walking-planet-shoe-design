INSERT INTO design_library_entries (id,name,category,source_type,status,summary,emotion,palette,composition,techniques,culture_elements,material_fit,creative_risk,trend_score,source_url,observed_at,created_at,updated_at,design_dna) VALUES (
  'rule-v298-partial-view-management',
  'V2.98 五视图单张删除、返修与重新生成保护',
  'rule','system_rule','active',
  '五视图错误必须按角度单独处理。每个衍生角度可以独立删除、按修改要求原位返修或从对应上传原图重新生成。删除只清除所选错误角度并保留选择状态，左外侧主设计与其他未选成品图始终保留；无图角度只能重新生成，不能用其他角度图片冒充返修画布。',
  '[]','[]',
  '单张角度管理；未选成果保护；原位置补回',
  '["单张删除","单张原位返修","对应原图重新生成","主设计防误删"]','[]',
  '["所有五视图工作流"]',0,0,NULL,'2026-09-16',
  '2026-09-16T06:00:00.000Z','2026-09-16T06:00:00.000Z',NULL
) ON CONFLICT(id) DO UPDATE SET name=excluded.name,status='active',summary=excluded.summary,composition=excluded.composition,techniques=excluded.techniques,material_fit=excluded.material_fit,updated_at=excluded.updated_at;
--> statement-breakpoint
PRAGMA optimize;
