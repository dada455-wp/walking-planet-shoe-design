INSERT INTO design_library_entries (id,name,category,source_type,status,summary,emotion,palette,composition,techniques,culture_elements,material_fit,creative_risk,trend_score,source_url,observed_at,created_at,updated_at,design_dna)
VALUES (
  'rule-v240-view-continuity',
  'V2.40 鞋头鞋跟跨角度延续与内侧保护规则',
  'rule',
  'system_rule',
  'active',
  '左内侧仍不是独立设计面，内侧主体、鞋舌、鞋口、鞋内和鞋底保持上传原图。主稿如果设计了鞋头鞋面或外后跟，左内侧、双脚后跟、45度和俯视图必须只在真实可见的同一鞋头鞋面或外后跟区域延续完全相同的颜色、边界和工艺；主稿没有设计对应部位时，该部位保持原图。符合全部条件的前掌绑带仍可按真实路径延续。禁止把外侧主图案、喷色或裁片配色扩散到内侧主体。俯视图必须使用上传的整双鞋俯视原图作为画布，保持两只鞋的长度、宽度、方向、间距、鞋舌、鞋带和开口，只显示真实可见的外侧设计与获准鞋头鞋跟延续。',
  '["跨角度一致","内侧保护","完整五视图"]',
  '[]',
  '鞋头鞋面与外后跟按主稿有则延续、无则保持原图，内侧主体不设计',
  '["鞋头鞋面延续","外后跟延续","俯视图对位","内侧主体保护"]',
  '[]',
  '["所有已确认五视角的鞋型"]',
  0,
  0,
  NULL,
  '2026-09-09',
  '2026-09-09T15:00:00.000Z',
  '2026-09-09T15:00:00.000Z',
  NULL
)
ON CONFLICT(id) DO UPDATE SET
  name=excluded.name,
  category=excluded.category,
  source_type=excluded.source_type,
  status='active',
  summary=excluded.summary,
  emotion=excluded.emotion,
  composition=excluded.composition,
  techniques=excluded.techniques,
  material_fit=excluded.material_fit,
  updated_at=excluded.updated_at;
--> statement-breakpoint
PRAGMA optimize;
