INSERT INTO design_library_entries (id,name,category,source_type,status,summary,emotion,palette,composition,techniques,culture_elements,material_fit,creative_risk,trend_score,source_url,observed_at,created_at,updated_at,design_dna) VALUES
('gothic-v305-dark-flora','哥特素材·暗花与花苞','culture','system_style_material','active','原创花朵、未开放花苞、细长花瓣与局部凋落边缘形成暗浪漫层级；只在一个主场或近看细节区出现，不做满鞋均匀小花。','["暗浪漫","精致","脆弱与力量"]','["颜色开放","由原鞋主色与本稿综合色系决定"]','一处疏密变化的花形主场或细节焦点','["线描","薄层叠色","边缘渐隐"]','["原创花朵","花苞","细长花瓣"]','["皮革","合成革","致密织物","TPU覆件"]',1,0,NULL,'2026-09-17','2026-09-17T11:00:00.000Z','2026-09-17T11:00:00.000Z',NULL),
('gothic-v305-vine-thorn','哥特素材·叶片藤蔓与荆棘','culture','system_style_material','active','细长叶、卷曲藤蔓、叶脉与荆棘枝条沿原裁片或主形路径生长，在接缝前收束；不把自然元素固定成森系模板。','["生长","约束","冷艳"]','["颜色开放","由原鞋主色与本稿综合色系决定"]','沿裁片边界连续生长的一条植物路径','["细线描绘","遮罩路径","哑亮反差"]','["叶片","藤蔓","叶脉","荆棘枝条"]','["皮革","合成革","致密织物","TPU覆件"]',1,0,NULL,'2026-09-17','2026-09-17T11:00:01.000Z','2026-09-17T11:00:01.000Z',NULL),
('gothic-v305-nocturnal-wings','哥特素材·夜行生物翼形','culture','system_style_material','active','从蛾翼、蝙蝠翼、羽毛或昆虫翅脉提炼原创抽象局部，只采用一种轮廓或翅脉语言，不绘制写实动物和标本。','["夜行","神秘","轻盈"]','["颜色开放","由原鞋主色与本稿综合色系决定"]','一处截断翼形或翅脉次级焦点','["轮廓线","透明叠色","局部高光"]','["蛾翼","蝙蝠翼","羽毛","翅脉"]','["皮革","合成革","致密织物"]',1,0,NULL,'2026-09-17','2026-09-17T11:00:02.000Z','2026-09-17T11:00:02.000Z',NULL),
('gothic-v305-drape-teardrop','哥特素材·垂坠泪滴与缎带链节','culture','system_style_material','active','泪滴、下坠弧线、未闭合环、缎带结与细链节奏只作为二维表面图形，形成一处次级节奏；不增加真实链条或吊坠。','["垂坠","克制","忧郁"]','["颜色开放","由原鞋主色与本稿综合色系决定"]','Logo周围或主形末端的一处下坠呼应','["细线描边","局部金属色","明暗层叠"]','["泪滴","缎带结","链节轮廓","未闭合环"]','["皮革","合成革","TPU覆件","非接地侧墙"]',1,0,NULL,'2026-09-17','2026-09-17T11:00:03.000Z','2026-09-17T11:00:03.000Z',NULL),
('gothic-v305-flame-crescent','哥特素材·火焰与月牙弧','culture','system_style_material','active','细长冷焰、月牙弧、光晕缺口或锐柔交替流向形采用单一方向组织，不固定使用星星，也不附加占卜或宗教含义。','["张力","夜色","流动"]','["颜色开放","由原鞋主色与本稿综合色系决定"]','一条单向流动主线或小尺度终止点','["硬边遮罩","柔边光晕","细线高光"]','["冷焰","月牙弧","光晕缺口"]','["皮革","合成革","致密织物","TPU覆件"]',1,0,NULL,'2026-09-17','2026-09-17T11:00:04.000Z','2026-09-17T11:00:04.000Z',NULL),
('gothic-v305-frame-gem','哥特素材·镜框钥匙孔与宝石切面','culture','system_style_material','active','原创椭圆镜框、钥匙孔、宝石切面、金属花丝或抽象徽记边框用于一个小尺度焦点或Logo外部框景；不复制珠宝品牌、家徽、宗教器物和建筑窗形。','["精致","冷艳","仪式感"]','["颜色开放","由原鞋主色与本稿综合色系决定"]','完整裁片内的单一框景或Logo邻近小焦点','["精确描边","珠宝色薄层","哑亮反差"]','["镜框","钥匙孔","宝石切面","花丝边框"]','["皮革","合成革","TPU覆件","非接地侧墙"]',1,0,NULL,'2026-09-17','2026-09-17T11:00:05.000Z','2026-09-17T11:00:05.000Z',NULL)
ON CONFLICT(id) DO UPDATE SET name=excluded.name,status='active',summary=excluded.summary,emotion=excluded.emotion,palette=excluded.palette,composition=excluded.composition,techniques=excluded.techniques,culture_elements=excluded.culture_elements,material_fit=excluded.material_fit,updated_at=excluded.updated_at;
--> statement-breakpoint
INSERT INTO design_library_entries (id,name,category,source_type,status,summary,emotion,palette,composition,techniques,culture_elements,material_fit,creative_risk,trend_score,source_url,observed_at,created_at,updated_at,design_dna) VALUES (
  'rule-v305-gothic-form-language',
  'V3.05 哥特形态语言与二至四风格融合',
  'rule','system_rule','active',
  '哥特是开放形态语言，不等于教堂、建筑、固定图案或固定颜色。颜色由原鞋主色与本稿综合色系决定。哥特符号随机可选，合格稿可完全不用；使用时只选择一个素材家族。每稿总风格数为二至四种。',
  '["暗浪漫","精致克制","锐柔并存"]','["颜色开放","原鞋主色锚定","综合色系决定"]',
  '一个哥特形态主轴或辅助职责；零至一个随机素材家族；禁止素材堆积',
  '["细长曲线","垂坠节奏","局部对称","精细装饰","随机符号开关"]','["花叶藤蔓","翼形羽毛","泪滴火焰","镜框宝石"]',
  '["全部鞋型与手选材质"]',0,0,NULL,'2026-09-17',
  '2026-09-17T11:00:06.000Z','2026-09-17T11:00:06.000Z',NULL
) ON CONFLICT(id) DO UPDATE SET name=excluded.name,status='active',summary=excluded.summary,emotion=excluded.emotion,palette=excluded.palette,composition=excluded.composition,techniques=excluded.techniques,culture_elements=excluded.culture_elements,material_fit=excluded.material_fit,updated_at=excluded.updated_at;
--> statement-breakpoint
PRAGMA optimize;
