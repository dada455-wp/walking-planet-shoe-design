INSERT INTO design_library_entries (id,name,category,source_type,status,summary,emotion,palette,composition,techniques,culture_elements,material_fit,creative_risk,trend_score,source_url,observed_at,created_at,updated_at,design_dna)
VALUES (
  'rule-v239-holistic-upper-design',
  'V2.39 整体鞋帮设计与跨部位呼应规则',
  'rule',
  'system_rule',
  'active',
  '每款先建立一个统领左右外侧及外侧鞋帮的主视觉，再让外侧鞋眼片、前掌外侧、鞋头鞋面或外后跟中至少两个部位，以相同线宽、边界、曲率、疏密、表面工艺或收尾方式形成次级呼应。颜色只用于强化整体骨架，禁止把原鞋裁片逐块平涂或仅更换配色后视为完成。每款至少有一种可见的非颜色表面关系，例如遮罩留白、沿缝轮廓、密度渐变、统一笔触或原材质反光对比。减少纯配色方案比例；即使选择克制纯配色，也必须改变色域边界、面积层级与工艺节奏。所有处理继续保留原鞋楦、鞋底、裁片、接缝、开孔、材质、内侧、鞋舌、鞋口和 Logo 身份，不增加物理裁片、五金、开孔或换材。',
  '["整体性","统一设计语言","主次层级"]',
  '[]',
  '一个主视觉加至少两个跨部位呼应，整体构图和工艺变化优先于配色差异',
  '["整体鞋帮骨架","跨部位呼应","遮罩留白","沿缝轮廓","密度变化","统一笔触"]',
  '[]',
  '["皮革","合成革","织物","网布","麂皮","TPU","橡胶","泡棉"]',
  0,
  0,
  NULL,
  '2026-09-09',
  '2026-09-09T14:00:00.000Z',
  '2026-09-09T14:00:00.000Z',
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
