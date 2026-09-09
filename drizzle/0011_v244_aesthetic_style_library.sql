INSERT INTO design_library_entries (id,name,category,source_type,status,summary,emotion,palette,composition,techniques,culture_elements,material_fit,creative_risk,trend_score,source_url,observed_at,created_at,updated_at,design_dna)
VALUES (
  'rule-v244-aesthetic-style-library',
  'V2.44 二十八种审美风格标签库',
  'rule',
  'system_rule',
  'active',
  '每款设计必须同时分配一个审美风格和一个构图风格族。审美风格必须实际改变视觉语言、主构图感受、色域和表面工艺，不能仅写在名称中或退化为同构图换色。同批前二十八款审美风格不重复；超过二十八款后重新洗牌循环。全部风格继续服从原鞋结构、Logo 原形、内侧保护、鞋头高磨损区和绑带准入规则。乳腺癌主题只按公益关怀表达，使用抽象粉红丝带、希望与支持关系，禁止病理图像、医疗承诺、募捐文字和戏谑表达。',
  '["甜酷","甜美","废土","军旅","工装","山系","做旧","森系","复古油滑风","波西米亚风","朋克","暗黑","赛博","哥特","极简主义","鸳鸯","日系","简约","撞色","涂鸦","二次元","国风","泼墨","机能","乳腺癌公益关怀","街头","美式","法式"]',
  '["每种风格使用自己的主辅色域；参考DNA仅保留可用比例并向当前风格转译"]',
  '审美风格控制画面气质，构图风格族控制覆盖区域、边缘与组织方式；两层共同决定成品',
  '["喷涂","遮罩分色","渐变","干刷","擦染","手绘","描边","材质光泽差异"]',
  '["涉及文化与公益主题时只做原创、尊重且非挪用的抽象表达"]',
  '["所有已确认五视角的鞋型；按原材料、保护区和真实结构重新落位"]',
  0,
  0,
  NULL,
  '2026-09-09',
  '2026-09-09T18:00:00.000Z',
  '2026-09-09T18:00:00.000Z',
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
  updated_at=excluded.updated_at;
--> statement-breakpoint
PRAGMA optimize;
