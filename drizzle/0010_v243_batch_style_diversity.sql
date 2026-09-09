INSERT INTO design_library_entries (id,name,category,source_type,status,summary,emotion,palette,composition,techniques,culture_elements,material_fit,creative_risk,trend_score,source_url,observed_at,created_at,updated_at,design_dna)
VALUES (
  'rule-v243-batch-style-diversity',
  'V2.43 同批风格分流与旧规则整合',
  'rule',
  'system_rule',
  'active',
  '每一批设计必须先分配互不重复的高层风格身份，再分别选择配色。五款批次的五个风格身份不得重复；十款批次优先覆盖十种不同风格。风格差异必须来自主构图、设计覆盖区域、边缘语言、工艺节奏、图形体系或 Logo 层级，不能用同一构图只换颜色冒充随机设计。V2.34 的外侧鞋帮工艺扩展、V2.35 的 Logo 完整与品牌主视觉、V2.36 的外侧主设计区域和鞋头规则继续有效；V2.36 旧绑带条款保持停用，绑带只服从 V2.37 四条件准入。生成后若去色的改动区域与本批已接收设计高度重合，自动拒收并重新生成一次。',
  '["多样性","随机设计","风格分流"]',
  '[]',
  '同批先分配不同风格族，再确定构图、覆盖区域、工艺和颜色；同构图换色不算不同设计',
  '["整片色域","雾化喷涂","硬边模块","整片渐变","Logo主场","做旧擦染","速度线带","负形留白","有机网络","工程分区","手势笔触","光学波纹"]',
  '[]',
  '["所有已确认五视角的鞋型；按原材料和保护区重新落位"]',
  0,
  0,
  NULL,
  '2026-09-09',
  '2026-09-09T17:15:00.000Z',
  '2026-09-09T17:15:00.000Z',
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
