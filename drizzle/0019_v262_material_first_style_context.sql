UPDATE design_library_entries
SET
  summary='每款设计先选择消费者动机，并建立远距离主焦点与一至三个近看专属细节。普通可拆织物鞋带只通过整条离鞋染色或整条换新参与联动；任何品牌的快速鞋带、细绳锁扣、弹性速系和旋钮钢索系统都必须保持上传原样，禁止改色、染色、喷绘、替换、改造或重排。小符号、鞋带、边缘、光泽与 Logo 对比必须服务同一主视觉。',
  techniques='["完整裁片改色","主势喷绘","原创微型符号","普通鞋带整条染色或换新","快速鞋带完整保持原样","Logo外部描边","材质光泽反差"]',
  updated_at='2026-09-11T18:00:00.000Z'
WHERE id='rule-v258-customer-value-customization';
--> statement-breakpoint
UPDATE design_library_entries
SET
  summary='整片构图先按材质筛选，网布、工程网布、飞织和开放针织不得成为完整色面；生成后对比原图，高纹理网面出现连续大范围强改色时拒收并最多纠正一次。普通可拆织物鞋带只允许整条离鞋染色或整条换新；任何品牌的快速鞋带、细绳锁扣、弹性速系和旋钮钢索系统都必须保持上传原样，禁止改色、染色、喷绘、替换、改造或重排。临时图片服务错误只有在45秒内返回时快速续跑一次；慢失败不自动重复，质量核验最多纠正一次。',
  techniques='["网面视觉核验","局部低覆盖薄喷","普通鞋带离鞋染色或换新","快速鞋带完整保持原样","有限自动重试"]',
  updated_at='2026-09-11T18:00:00.000Z'
WHERE id='rule-v261-material-fidelity-lace-retry';
--> statement-breakpoint
UPDATE design_library_entries
SET
  summary=replace(summary,'最多按现有三十六种风格计算','最多按现有四十种风格计算'),
  updated_at='2026-09-11T18:00:00.000Z'
WHERE id='rule-v247-style-identity-enforcement';
--> statement-breakpoint
UPDATE design_library_entries
SET
  summary=replace(summary,'新增高街、户外、硬核、幻彩、多巴胺、千禧、浪漫和繁花八种审美风格，总风格池三十六种。','新增高街、户外、硬核、幻彩、多巴胺、千禧、浪漫和繁花八种审美风格；V2.62 再加入亚文化、丧系、工业与重金属，总风格池四十种。'),
  updated_at='2026-09-11T18:00:00.000Z'
WHERE id='rule-v248-curated-reference-transfer';
--> statement-breakpoint
UPDATE design_library_entries
SET
  summary=replace(summary,'完整金色鞋带','普通可拆织物鞋带可整条使用金色，快速鞋带必须保留原样'),
  techniques=replace(techniques,'鞋带整条同色','普通鞋带整条同色'),
  updated_at='2026-09-11T18:00:00.000Z'
WHERE id='ref-v258-punk-gold-showcase';
--> statement-breakpoint
UPDATE design_library_entries
SET
  summary=replace(summary,'完整白色鞋带','普通可拆织物鞋带可整条使用白色，快速鞋带必须保留原样'),
  techniques=replace(techniques,'完整鞋带撞色','普通鞋带整条撞色'),
  updated_at='2026-09-11T18:00:00.000Z'
WHERE id='ref-v258-punk-monochrome-handmade';
--> statement-breakpoint
INSERT INTO design_library_entries (id,name,category,source_type,status,summary,emotion,palette,composition,techniques,culture_elements,material_fit,creative_risk,trend_score,source_url,observed_at,created_at,updated_at,design_dna)
VALUES
('style-v262-graffiti','涂鸦｜固定表达 DNA','style','museum_research','active','意义是城市中的个人署名、自由占位与手势能量。固定形式为一处主导性的原创书写手势、粗细变化轮廓、受控滴落、箭头式方向与层叠覆盖；符号只用原创抽象字形、气泡轮廓、星芒或方向箭头，禁止可读口号、艺术家签名和现成角色。','["自由","城市能量","自我表达"]','["高饱和强调色","黑白底","受控多色层叠"]','一处大手势统领外侧，次级轮廓沿鞋头或后腰收束','["原创书写手势","受控滴落","粗细轮廓","局部薄喷"]','["原创气泡轮廓","原创方向箭头","原创星芒"]','["皮革","合成革","实体覆件；网面只作局部低覆盖"]',0.8,0,'https://www.metmuseum.org/de/essays/letterforms-and-writing-in-contemporary-art','2026-09-11','2026-09-11T18:00:00.000Z','2026-09-11T18:00:00.000Z',NULL),
('style-v262-subculture','亚文化｜固定表达 DNA','style','museum_research','active','意义是用 DIY 和非主流审美表达群体归属与个人差异。固定形式为错位拼贴、补丁式色层、暴露手工边缘、徽章式小焦点和不对称重心；禁止复制具体社群、政治、乐队和品牌标志。','["归属","差异","DIY"]','["黑白基础","冲突强调色","旧材料色与俱乐部霓虹"]','不对称拼贴主场配一至三个原创徽记式近看细节','["撕贴感遮罩","手工边缘","补丁式色层"]','["原创别针轮廓","原创胶带切片","原创断裂环"]','["皮革","合成革","帆布；网面只作局部低覆盖"]',0.75,0,'https://www.vam.ac.uk/articles/fashioning-glastonbury-festival','2026-09-11','2026-09-11T18:00:00.000Z','2026-09-11T18:00:00.000Z',NULL),
('style-v262-sad','丧系｜固定表达 DNA','style','user_directed_style','active','意义是表达疲惫、疏离、停顿和温和的自我接纳。固定形式为低重心水平带、下坠曲线、被擦除边缘、未闭合轮廓和大片安静留白；符号可省略，禁止血腥、自伤、死亡煽动和悲情文字。','["疲惫","疏离","自我接纳"]','["煤灰","雾蓝","旧白","灰紫","低饱和冷绿"]','低重心主场和大片留白之间只保留一个微弱亮点','["擦除边缘","低覆盖雾化","未闭合轮廓"]','["原创雨线","原创缺口圆","原创微弱星点"]','["皮革","合成革","织物薄层；网面保持原底色"]',0.45,0,NULL,'2026-09-11','2026-09-11T18:00:00.000Z','2026-09-11T18:00:00.000Z',NULL),
('style-v262-japanese','日系｜固定表达 DNA','style','cultural_institution_research','active','意义是在日常、克制与细节关怀中建立耐看和个人选择。固定形式为非对称小比例、充足留白、精确边界，并在侘寂旧感或轻盈可爱中选择一个清楚分支；禁止把日系等同动漫，也不直接使用日文、家纹、神社和传统纹样。','["克制","日常","细节关怀"]','["米白","雾灰","藏蓝","鼠尾草绿","低饱和暖色"]','一处小比例重点和精确留白形成耐看层级','["细边分色","材质反差","受控旧感","轻柔小图形"]','["原创季节点","原创圆日","原创微小花瓣"]','["皮革","合成革","帆布","织物薄层"]',0.4,0,'https://www.japanhousela.com/articles/zakka-life-style-coziest-aesthetic-wabi-sabi-japanese-stationary-interior-design/','2026-09-11','2026-09-11T18:00:00.000Z','2026-09-11T18:00:00.000Z',NULL),
('style-v262-american','美式｜固定表达 DNA','style','system_style_research','active','意义是表达直接、自信、运动归属和公路式自由。固定形式为宽幅运动条带、学院式大块比例、号码牌式轮廓或沿鞋身前进的公路线势；只可用原创抽象符号，禁止国旗、大学、球队、车标和品牌文字。','["直接","自信","自由"]','["海军蓝","红","奶油白","森林绿","棕"]','宽幅大块主场沿鞋身前进，少量复古边缘建立完整性','["宽条带遮罩","复古包边","块面喷色","轻磨旧"]','["原创盾形","原创速度星","原创道路标记"]','["皮革","合成革","帆布；网面只作局部低覆盖"]',0.55,0,NULL,'2026-09-11','2026-09-11T18:00:00.000Z','2026-09-11T18:00:00.000Z',NULL),
('style-v262-street','街头｜固定表达 DNA','style','museum_research','active','意义是强调被看见、个人态度、城市移动和穿搭身份。固定形式为大尺度单一手势、不对称低重心、城市切片、层叠遮罩和前后呼应的小标记；禁止潮牌、球队、艺术家签名和随机乱码。','["态度","移动","被看见"]','["黑白基础","球场感原创配色","高饱和城市霓虹"]','一处大尺度手势形成远看识别，前后只留同母题小标记','["大尺度遮罩","城市切片","局部磨旧","原创路线"]','["原创箭头","原创路线","原创城市徽记"]','["皮革","合成革","帆布；网面只作局部薄喷"]',0.75,0,'https://www.metmuseum.org/fr/perspectives/library-afrofuturism','2026-09-11','2026-09-11T18:00:00.000Z','2026-09-11T18:00:00.000Z',NULL),
('style-v262-industrial','工业｜固定表达 DNA','style','design_museum_research','active','意义是把制造、秩序、耐用和机械节奏转成表面视觉。固定形式为模块栅格、警示斜区、校准线、装配节点和材质哑亮反差；全部是表面构图，禁止新增五金、机械结构、虚假功能说明和改变鞋体。','["秩序","耐用","制造节奏"]','["钢灰","炭黑","旧白","安全黄","氧化橙","冷蓝"]','模块主区与单一警示强调形成清楚装配秩序','["硬边模块","校准线","磨砂金属色层","哑亮反差"]','["原创警示框","原创刻度","原创连接节点"]','["皮革","合成革","TPU","塑件","非接地橡胶覆件"]',0.6,0,'https://www.cooperhewitt.org/wp-content/uploads/2019/06/062719_Summer_DesignJournal_AllTogether_FINAL.pdf','2026-09-11','2026-09-11T18:00:00.000Z','2026-09-11T18:00:00.000Z',NULL),
('style-v262-heavy-metal','重金属｜固定表达 DNA','style','museum_research','active','意义是表达力量、反叛、舞台存在感和音乐群体归属。固定形式为尖锐放射、厚重暗面、尖拱曲率、金属旧化高光和徽记式中心；禁止复制乐队 Logo、专辑图案、宗教标记、血腥图像和危险实体件。','["力量","反叛","舞台存在感"]','["黑","炭灰","旧银","骨白","暗红","古金"]','厚重暗色主场以一处放射或徽记中心形成舞台焦点','["金属色干刷","尖拱轮廓","放射切角","原创暗纹"]','["原创折角闪电","原创放射星芒","原创抽象翼形"]','["皮革","合成革","实体覆件；网面只作稀疏高光"]',0.8,0,'https://www.vam.ac.uk/blog/news/black-sabbath-an-alternative-counterculture','2026-09-11','2026-09-11T18:00:00.000Z','2026-09-11T18:00:00.000Z',NULL)
ON CONFLICT(id) DO UPDATE SET name=excluded.name,category=excluded.category,source_type=excluded.source_type,status='active',summary=excluded.summary,emotion=excluded.emotion,palette=excluded.palette,composition=excluded.composition,techniques=excluded.techniques,culture_elements=excluded.culture_elements,material_fit=excluded.material_fit,creative_risk=excluded.creative_risk,source_url=excluded.source_url,observed_at=excluded.observed_at,updated_at=excluded.updated_at;
--> statement-breakpoint
INSERT INTO design_library_entries (id,name,category,source_type,status,summary,emotion,palette,composition,techniques,culture_elements,material_fit,creative_risk,trend_score,source_url,observed_at,created_at,updated_at,design_dna)
VALUES (
  'rule-v262-material-first-style-context',
  'V2.62 材质优先、风格表达与穿着场景规则',
  'rule',
  'system_rule',
  'active',
  '每款严格按材质与可修改区域、可执行工艺、风格及意义、消费者个性主张、主要更改部位、主色与完整配色、符号决定、艺术化名称的顺序生成，后一步不能推翻前一步。鞋款定位和职业场景会调节配色重量、细节尺度、符号密度与使用需求，但不改变鞋楦、不用性别刻板模板，也不从照片猜测性别或职业。任何品牌的快速鞋带都保持上传原样。',
  '["个性表达","场景适配","艺术命名","可制作"]',
  '[]',
  '材质筛选先决定能改的部位与工艺，再由风格意义和消费者主张决定重点区域与主色，最后判断原创符号并命名',
  '["材质分区","工艺筛选","固定风格形式","职业场景调节","艺术化命名","快速鞋带保持原样"]',
  '["只使用原创且与风格意义一致的可选符号"]',
  '["所有完成五视角与材质确认的鞋型"]',
  0,
  0,
  NULL,
  '2026-09-11',
  '2026-09-11T18:00:00.000Z',
  '2026-09-11T18:00:00.000Z',
  NULL
)
ON CONFLICT(id) DO UPDATE SET name=excluded.name,status='active',summary=excluded.summary,emotion=excluded.emotion,composition=excluded.composition,techniques=excluded.techniques,culture_elements=excluded.culture_elements,material_fit=excluded.material_fit,updated_at=excluded.updated_at;
--> statement-breakpoint
PRAGMA optimize;
