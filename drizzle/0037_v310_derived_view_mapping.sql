INSERT INTO design_library_entries (id,name,category,source_type,status,summary,emotion,palette,composition,techniques,culture_elements,material_fit,creative_risk,trend_score,source_url,observed_at,created_at,updated_at,design_dna) VALUES (
  'rule-v310-derived-view-angle-mapping',
  'V3.10 五视图画布隔离与角度映射',
  'rule','system_rule','active',
  '五视图对应角度原图或当前成品是唯一输出画布，左外侧原图和主设计只作为改动证据。左内侧锁定上传图方向，只允许主稿真实到达的鞋头端和鞋跟端延续；主稿实际设计外后跟时，两只后跟必须镜像延续；俯视逐鞋识别外侧并把可见外侧、鞋头与鞋跟设计映射到双鞋，内侧中腰保持原图。',
  '["角度一致","设计连续","左右解剖正确"]','[]',
  '目标画布锁定；左内侧双端遮罩；后跟双鞋镜像；俯视逐鞋外侧映射',
  '["对应原图注册","主稿差异提取","物理表面重投影","逐鞋内外侧识别"]','[]',
  '["全部鞋型与四至五视图工作流"]',0,0,NULL,'2026-09-17',
  '2026-09-17T19:00:00.000Z','2026-09-17T19:00:00.000Z',NULL
) ON CONFLICT(id) DO UPDATE SET name=excluded.name,status='active',summary=excluded.summary,emotion=excluded.emotion,palette=excluded.palette,composition=excluded.composition,techniques=excluded.techniques,culture_elements=excluded.culture_elements,material_fit=excluded.material_fit,updated_at=excluded.updated_at;
--> statement-breakpoint
PRAGMA optimize;
