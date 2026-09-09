INSERT INTO design_library_entries (id,name,category,source_type,status,summary,emotion,palette,composition,techniques,culture_elements,material_fit,creative_risk,trend_score,source_url,observed_at,created_at,updated_at,design_dna)
VALUES (
  'rule-v236-outer-upper-logo-toe',
  'V2.36 外侧鞋帮、绑带、Logo 与鞋头规则',
  'rule',
  'system_rule',
  'active',
  '主要设计区域是左右鞋外侧及外侧鞋帮；左右内侧不设计，左内侧成品直接使用上传原图。允许增加一至两条受控绑带，但只能位于外侧和外侧鞋帮，不改变鞋楦、鞋底、鞋带路径或整体轮廓，不得进入内侧、鞋舌、鞋口、鞋内或鞋底。Logo 以原形、原比例、原字形和原方向为基准，可等比放大并扩展到其他外侧允许区域；原鞋结构可自然遮挡少量，但整体必须明确可识别，禁止变形、替换、主动删减或跨入保护区。鞋头前包边是高磨损保护区，减少设计；鞋头鞋面可增加独立大图案或延续主设计的新图案。',
  '["品牌识别","完整设计","外侧主视觉"]',
  '[]',
  '全局覆盖所有历史成品 DNA、照片解构 DNA 和以后新增 DNA 的设计边界',
  '["外侧鞋帮设计","受控绑带","Logo等比扩展","鞋头鞋面大图案"]',
  '[]',
  '["皮革","合成革","织物","网布","麂皮","TPU","橡胶","泡棉"]',
  0,
  0,
  NULL,
  '2026-09-09',
  '2026-09-09T12:00:00.000Z',
  '2026-09-09T12:00:00.000Z',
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
