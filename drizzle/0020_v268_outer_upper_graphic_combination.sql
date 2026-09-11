INSERT INTO design_library_entries (
  id,name,category,source_type,status,summary,emotion,palette,composition,techniques,
  culture_elements,material_fit,creative_risk,trend_score,source_url,observed_at,created_at,updated_at,design_dna
)
VALUES (
  'rule-v268-outer-upper-graphic-combination',
  'V2.68 外侧鞋帮图案联动规则',
  'rule',
  'user_directed_rule',
  'active',
  '宽阔平整的外侧皮革、合成革或致密闭合织物鞋帮可作为正式图案画布。先在完整原裁片内建立一个远看可见的主图案，再与原 Logo 配色或外描边、相邻适配裁片、鞋头鞋面或外后跟至少一处形成同色、同形、同边缘或同光泽的次级呼应，避免只做孤立小图或简单换色。图案必须保留原 Logo 浮雕与品牌形状、皮纹、压纹、开孔、车线和接缝；跨缝时按原裁片分段对位，不进入网布、麂皮、鞋底、鞋舌、鞋口或内侧。五款和十款批次在材质允许时至少分配一款鞋帮图案联动构图。',
  '["整体感","个性表达","艺术主视觉","品牌识别"]',
  '["服从本款风格色系DNA","主图案主色","Logo或相邻实体裁片呼应色","原鞋留白"]',
  '一块宽阔外侧鞋帮主裁片承载完整主图案，Logo或另一处适配外侧部位形成清楚的主辅关系',
  '["皮面遮罩图案","皮面喷绘图案","可复现手绘主形","Logo 配色／外描边联动","跨裁片分段对位"]',
  '["只使用与本款风格意义一致的原创抽象图案或原创符号"]',
  '["天然皮革","合成革","致密闭合织物；网布、飞织、开放针织和麂皮不作完整图案画布"]',
  0.7,
  0,
  NULL,
  '2026-09-11',
  '2026-09-11T20:30:00.000Z',
  '2026-09-11T20:30:00.000Z',
  NULL
)
ON CONFLICT(id) DO UPDATE SET
  name=excluded.name,
  category=excluded.category,
  source_type=excluded.source_type,
  status='active',
  summary=excluded.summary,
  emotion=excluded.emotion,
  palette=excluded.palette,
  composition=excluded.composition,
  techniques=excluded.techniques,
  culture_elements=excluded.culture_elements,
  material_fit=excluded.material_fit,
  creative_risk=excluded.creative_risk,
  updated_at=excluded.updated_at;
--> statement-breakpoint
PRAGMA optimize;
