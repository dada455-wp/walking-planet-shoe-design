INSERT INTO design_library_entries (id,name,category,source_type,status,summary,emotion,palette,composition,techniques,culture_elements,material_fit,creative_risk,trend_score,source_url,observed_at,created_at,updated_at,design_dna)
VALUES (
  'rule-v247-style-identity-enforcement',
  'V2.47 风格身份独立执行与批次多样性',
  'rule',
  'system_rule',
  'active',
  '每款设计必须拥有独立风格身份，并在普通设计DNA之外作为最高创意优先级执行。风格差异必须在主形、覆盖区域、边缘语言、细节密度、表面工艺和视觉节奏上清楚可见；只改变主辅颜色、Logo颜色或渐变颜色均不算不同风格。五款批次使用五种不同审美风格；十款批次至少八种不同风格，当前优先十种；十款以上允许受控重复，但不同风格数不得低于批次数量的七成（最多按现有二十八种风格计算）。每张设计图必须同时显示设计名称和设计风格，便于人工核对。生成结果若改动区域与本批已接收图片高度相似，收紧阈值并最多重新生成三次。',
  '["风格多样性","可核对","随机设计"]',
  '[]',
  '先锁定审美风格与构图身份，再确定配色；灰度状态下也应能通过主形、覆盖范围、边缘和工艺辨认差异',
  '["独立风格身份","批次风格计划","主形分流","覆盖区域分流","边缘语言分流","工艺节奏分流","相似构图拒收"]',
  '[]',
  '["所有完成五视角确认的鞋型；服从原鞋结构、材质与保护区"]',
  0,
  0,
  NULL,
  '2026-09-10',
  '2026-09-10T12:00:00.000Z',
  '2026-09-10T12:00:00.000Z',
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
