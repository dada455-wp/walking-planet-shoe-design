UPDATE design_library_entries
SET status='archived', updated_at='2026-09-09T13:00:00.000Z'
WHERE id='rule-v236-outer-upper-logo-toe';
--> statement-breakpoint
INSERT INTO design_library_entries (id,name,category,source_type,status,summary,emotion,palette,composition,techniques,culture_elements,material_fit,creative_risk,trend_score,source_url,observed_at,created_at,updated_at,design_dna)
VALUES (
  'rule-v237-strap-eligibility',
  'V2.37 绑带多条件准入与前掌包绕规则',
  'rule',
  'system_rule',
  'active',
  '绑带取消普通随机使用。必须从上传五视角同时明确确认四项条件：高帮、厚底、鞋底大纹路、鞋底前半部存在可嵌入绑带并避开接地区的连续深凹槽；任一条件缺失、遮挡或不明确都禁止加绑带。符合全部条件时，绑带必须包绕鞋整体前半部分，经过外侧鞋帮和前掌上方，在内侧前掌显示同一条功能路径，并嵌入原有鞋底深凹槽，不能悬空经过接地纹路。绑带不得改变鞋楦、鞋底厚度、鞋底纹路、鞋带路径或整体轮廓；内侧除同一绑带外保持上传原图。V2.36 的外侧鞋帮、Logo 和鞋头规则继续有效。',
  '["功能保护","耐磨","结构适配"]',
  '[]',
  '先做四条件准入，再决定是否使用包绕鞋整体前半部分的嵌入式绑带',
  '["高帮筛选","厚底筛选","大纹路筛选","前掌深凹槽确认","前掌整体包绕"]',
  '[]',
  '["符合全部条件的少数高帮厚底鞋"]',
  0,
  0,
  NULL,
  '2026-09-09',
  '2026-09-09T13:00:00.000Z',
  '2026-09-09T13:00:00.000Z',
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
