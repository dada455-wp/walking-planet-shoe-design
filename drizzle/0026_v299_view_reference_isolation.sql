INSERT INTO design_library_entries (id,name,category,source_type,status,summary,emotion,palette,composition,techniques,culture_elements,material_fit,creative_risk,trend_score,source_url,observed_at,created_at,updated_at,design_dna) VALUES (
  'rule-v299-view-reference-isolation',
  'V2.99 五视图角度参考隔离与方向锁定',
  'rule','system_rule','active',
  '每个衍生角度只使用对应上传原图作为目标画布，并附带左外侧主设计与必要的原左外侧对照；禁止发送无关角度造成画布竞争。左外侧与左内侧保持各自鞋头方向且不得镜像，双脚后跟保持正后视，整双鞋45度保持有可见侧墙的斜向三分之四镜头且不得变成俯视。主稿确实设计外后跟时，后跟图继续延续同一设计元素。',
  '[]','[]',
  '目标角度单画布；最小参考集；方向与镜头身份锁定',
  '["目标原图隔离","内外侧方向锁定","后跟正后视锁定","45度防俯视","后跟设计延续"]','[]',
  '["所有五视图生成与返修工作流"]',0,0,NULL,'2026-09-16',
  '2026-09-16T08:00:00.000Z','2026-09-16T08:00:00.000Z',NULL
) ON CONFLICT(id) DO UPDATE SET name=excluded.name,status='active',summary=excluded.summary,composition=excluded.composition,techniques=excluded.techniques,material_fit=excluded.material_fit,updated_at=excluded.updated_at;
--> statement-breakpoint
PRAGMA optimize;
