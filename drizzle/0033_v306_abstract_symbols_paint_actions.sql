UPDATE design_library_entries SET name='哥特素材·点阵与颗粒',summary='大小不同的圆点、短点列、稀疏颗粒或由密到疏的点阵形成一个容易用颜料执行的近看层级；只在一个焦点或主形末端出现，保留大片干净区域。',emotion='["暗浪漫","克制","微观节奏"]',palette='["颜色开放","由原鞋主色与本稿综合色系决定"]',composition='一个局部焦点或主形末端的疏密点阵',techniques='["撒","喷","点画"]',culture_elements='["圆点","短点列","稀疏颗粒","点阵"]',material_fit='["皮革","合成革","致密织物","TPU覆件"]',updated_at='2026-09-17T15:00:00.000Z' WHERE id='gothic-v305-dark-flora';
--> statement-breakpoint
UPDATE design_library_entries SET name='哥特素材·短线与断线',summary='粗细变化短杠、断续线、平行错位线或一组节奏刻痕沿一个方向排列；在接缝前收束，不形成文字、植物或机械说明。',emotion='["克制","停顿","锐利"]',palette='["颜色开放","由原鞋主色与本稿综合色系决定"]',composition='沿一个裁片方向或主形走势排列的一组短线',techniques='["画","喷"]',culture_elements='["短杠","断续线","平行错位线","节奏刻痕"]',material_fit='["皮革","合成革","致密织物","TPU覆件"]',updated_at='2026-09-17T15:00:01.000Z' WHERE id='gothic-v305-vine-thorn';
--> statement-breakpoint
UPDATE design_library_entries SET name='哥特素材·缺口圆弧',summary='半圆弧、断环、双层缺口弧或不闭合弧线形成一个简单次级焦点；禁止组成月牙、眼睛、镜框、光环或宗教图形。',emotion='["悬置","冷艳","留白"]',palette='["颜色开放","由原鞋主色与本稿综合色系决定"]',composition='Logo外围或主形末端的一处缺口弧呼应',techniques='["画","喷","涂"]',culture_elements='["半圆弧","断环","双层缺口弧","不闭合弧线"]',material_fit='["皮革","合成革","致密织物","TPU覆件"]',updated_at='2026-09-17T15:00:02.000Z' WHERE id='gothic-v305-nocturnal-wings';
--> statement-breakpoint
UPDATE design_library_entries SET name='哥特素材·折角与三角',summary='开放三角、单折角、连续锯齿或方向一致的尖柔转折集中在一条结构边或小尺度节奏区；不组成翅膀、火焰、山峰或危险标志。',emotion='["张力","秩序","尖柔对照"]',palette='["颜色开放","由原鞋主色与本稿综合色系决定"]',composition='一条结构边或一个小尺度区的折角节奏',techniques='["画","喷","涂"]',culture_elements='["开放三角","单折角","连续锯齿","尖柔转折"]',material_fit='["皮革","合成革","TPU覆件","非接地侧墙"]',updated_at='2026-09-17T15:00:03.000Z' WHERE id='gothic-v305-drape-teardrop';
--> statement-breakpoint
UPDATE design_library_entries SET name='哥特素材·交叉与连接节点',summary='X、T、Y形简化交点、两点一线或少量连接节点用于主形终点、转折处或近看细节；节点保持克制，不组成宗教十字、电路、链条或虚假功能标记。',emotion='["连接","秩序","精密"]',palette='["颜色开放","由原鞋主色与本稿综合色系决定"]',composition='主形终点或转折处的少量连接节点',techniques='["画","喷"]',culture_elements='["X形交点","T形交点","Y形交点","两点一线","连接节点"]',material_fit='["皮革","合成革","致密织物","TPU覆件"]',updated_at='2026-09-17T15:00:04.000Z' WHERE id='gothic-v305-flame-crescent';
--> statement-breakpoint
UPDATE design_library_entries SET name='哥特素材·色块与边框',summary='小型实心块、开口方框、窄边带或不闭合简单外框落在一个完整可设计裁片内，也可衬托非金属Logo；不组成镜框、宝石、家徽、建筑窗形或满版方格。',emotion='["精致","克制","框定"]',palette='["颜色开放","由原鞋主色与本稿综合色系决定"]',composition='完整裁片内的一处小色块、开口框或Logo衬托边框',techniques='["涂","喷","画"]',culture_elements='["实心块","开口方框","窄边带","简单外框"]',material_fit='["皮革","合成革","TPU覆件","非接地侧墙"]',updated_at='2026-09-17T15:00:05.000Z' WHERE id='gothic-v305-frame-gem';
--> statement-breakpoint
UPDATE design_library_entries SET name='V3.05 哥特开放形态语言（已升级）',summary='哥特继续作为开放形态语言，不固定颜色；V3.06 已将原具象素材升级为简单抽象符号，并将每稿风格数升级为三至四种。',composition='一个哥特形态主轴或辅助职责；零至一个简单抽象符号家族；禁止素材堆积',techniques='["细长曲线","垂坠节奏","局部对称","简单抽象符号"]',culture_elements='["点阵颗粒","短线断线","缺口圆弧","折角三角","交叉节点","色块边框"]',updated_at='2026-09-17T15:00:06.000Z' WHERE id='rule-v305-gothic-form-language';
--> statement-breakpoint
INSERT INTO design_library_entries (id,name,category,source_type,status,summary,emotion,palette,composition,techniques,culture_elements,material_fit,creative_risk,trend_score,source_url,observed_at,created_at,updated_at,design_dna) VALUES (
  'rule-v306-abstract-symbol-paint-actions',
  'V3.06 抽象符号与颜料执行规则',
  'rule','system_rule','active',
  '每稿总风格数为三至四种：一个主风格加二至三个相容辅助风格。哥特只使用容易用颜料完成的简单抽象符号，符号可随机不使用；启用时只选一个家族。全部设计以喷、画、涂、撒为颜料基本动作，每稿一种主方法和至多一种不同的辅助方法，共同执行唯一构图与一套配色。',
  '["个性表达","整体设计","可实际制作"]','["原鞋主色锚定","开放配色","一套综合色彩关系"]',
  '唯一构图；三至四种相容风格；一种主颜料方法加至多一种辅助方法',
  '["喷","画","涂","撒","材质边界","抽象符号"]','["点阵颗粒","短线断线","缺口圆弧","折角三角","交叉节点","色块边框"]',
  '["按手选材质执行","网面仅局部薄喷并保留孔隙","保护区保持原样"]',0,0,NULL,'2026-09-17',
  '2026-09-17T15:00:07.000Z','2026-09-17T15:00:07.000Z',NULL
) ON CONFLICT(id) DO UPDATE SET name=excluded.name,status='active',summary=excluded.summary,emotion=excluded.emotion,palette=excluded.palette,composition=excluded.composition,techniques=excluded.techniques,culture_elements=excluded.culture_elements,material_fit=excluded.material_fit,updated_at=excluded.updated_at;
--> statement-breakpoint
PRAGMA optimize;
