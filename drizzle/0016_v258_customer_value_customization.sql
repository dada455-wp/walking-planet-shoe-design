INSERT INTO design_library_entries (id,name,category,source_type,status,summary,emotion,palette,composition,techniques,culture_elements,material_fit,creative_risk,trend_score,source_url,observed_at,created_at,updated_at,design_dna)
VALUES
('ref-v258-punk-gold-showcase','朋克金色潮流｜消费者价值参考','historical','user_curated_style_set','active','同一双黑色原鞋通过黑金大面积层级、完整金色鞋带、稀疏原创微型符号和原 Logo 高反差呈现远看显眼、近看精致的定制身份。只提炼黑金比例、大小层级和联动关系；禁止复制参考图中的奢侈品牌花纹、文字、商标与鞋底装饰。','["显眼","高级","炫耀感","专属"]','["黑色稳定底","金属金主焦点","白或原色小范围留白"]','一个完整允许鞋面或前后包围关系承担黑金远看主焦点，完整鞋带、Logo对比和一至三个原创微型细节形成近看发现','["完整裁片金属色表面","鞋带整条同色","原创微型符号","Logo外部对比描边"]','["仅原创无品牌含义的抽象小符号"]','["皮革","合成革","织物低覆盖","Logo边界可确认的外侧区域"]',0.65,0,NULL,'2026-09-11','2026-09-11T02:00:00.000Z','2026-09-11T02:00:00.000Z',NULL),
('ref-v258-punk-monochrome-handmade','朋克机能黑白手绘｜消费者价值参考','historical','user_curated_style_set','active','同一双黑色原鞋通过一条有方向、有粗细和收尾的黑白横向手绘主势建立远看身份，再以原创叶片、翼形、环形等小符号和完整白色鞋带形成近看巧思。只提炼手势、密度和大小层级；禁止复制参考图中的品牌字样、花纹、商标与文字。','["个性","手作","机能","独一无二"]','["黑色大底","白色单向主势","灰阶过渡"]','一条方向明确的黑白手势横穿一至两块允许外侧主片，附近一至三个同母题微型符号和外后跟可见收尾形成识别','["受控手绘主势","完整鞋带撞色","原创微型符号","外后跟同语言收尾"]','["仅原创叶片、翼形、环形或抽象记号"]','["皮革","合成革","帆布","织物薄层"]',0.75,0,NULL,'2026-09-11','2026-09-11T02:00:00.000Z','2026-09-11T02:00:00.000Z',NULL)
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
INSERT INTO design_library_entries (id,name,category,source_type,status,summary,emotion,palette,composition,techniques,culture_elements,material_fit,creative_risk,trend_score,source_url,observed_at,created_at,updated_at,design_dna)
VALUES (
  'rule-v258-customer-value-customization',
  'V2.58 消费者定制价值与大小层级规则',
  'rule',
  'system_rule',
  'active',
  '每款设计先选择一项消费者动机：远看显眼、提升好看程度、表达个性或改善不满意的原鞋颜色。成品必须同时有一个远距离主焦点和一至三个近看专属细节；小符号、完整鞋带、边缘、光泽与 Logo 对比必须服务同一主视觉。单片方案可把全部层级放在同一完整裁片内，不强制跨区改色。禁止普通换色、随机贴纸、无意义字符、复制品牌花纹或文字、改变原 Logo 和装饰鞋底。',
  '["炫耀感","好看","个性","原色翻新"]',
  '[]',
  '先用大面积色面、单向主势、Logo主场或单片艺术展台回答远看为什么显眼，再用一至三个同母题细节回答近看为什么专属',
  '["完整裁片改色","主势喷绘","原创微型符号","鞋带整条联动","Logo外部描边","材质光泽反差"]',
  '["只允许原创无品牌含义元素"]',
  '["所有完成五视角确认的鞋型；必须服从原裁片、材质、保护区和鞋底禁区"]',
  0,
  0,
  NULL,
  '2026-09-11',
  '2026-09-11T02:00:00.000Z',
  '2026-09-11T02:00:00.000Z',
  NULL
)
ON CONFLICT(id) DO UPDATE SET name=excluded.name,status='active',summary=excluded.summary,emotion=excluded.emotion,composition=excluded.composition,techniques=excluded.techniques,culture_elements=excluded.culture_elements,material_fit=excluded.material_fit,updated_at=excluded.updated_at;
--> statement-breakpoint
PRAGMA optimize;
