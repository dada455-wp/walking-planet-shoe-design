UPDATE design_library_entries SET
  summary='材质可制作只表示该表面可被选择，不表示本稿必须修改。每稿只选择一至三个有关联的实体表面家族；未选中的Logo、型号文字、品牌条纹、骨架、侧墙和裁片保持原图不算遗漏。非金属Logo与原有文字被选中时可完整改色、逐字配色、渐变、光泽反差或描边，同时锁定原形、文字内容、拼写、顺序、间距、数量、比例和方向。金属Logo保持原材质。',
  composition='设计介入方法选择一至三个修改遮罩；Logo与原有文字可选参与；未选表面保持原图',
  updated_at='2026-09-18T10:30:00.000Z'
WHERE id='rule-v295-logo-color-field-scope';
--> statement-breakpoint
UPDATE design_library_entries SET
  name='V3.12 外置骨架可选完整家族规则',
  summary='覆盖网面的非金属支撑条、笼状骨架与外置框架按一个可选实体家族识别。只有本稿设计介入方法明确选中骨架时，相关主要条带才使用同一配色、路径、边缘或光泽关系；未选中时整组复制原图，不因整体性、完成度或负形留白要求被强制改色。始终保留原形、数量、开口、车线、厚度、重叠和网孔空隙。',
  composition='骨架被选中时作为一个完整家族处理；未选中时完整保持原图',
  updated_at='2026-09-18T10:30:01.000Z'
WHERE id='rule-v308-cage-surface-continuity';
--> statement-breakpoint
UPDATE design_library_entries SET
  summary='真实开放网布、工程网布、飞织与开放针织必须复制上传原图的底色、明暗、饱和度和整体色彩分布。自动风格、配色、构图、设计介入方法、辅助呼应或完成度检查都不能授权网面改色；只有设计师明确点名具体小范围时才允许低覆盖透明薄喷或稀疏手绘。实体骨架另按可选实体家族判断。',
  composition='保护区优先；开放网面默认完整复制原图；只有设计师明确局部要求可例外',
  updated_at='2026-09-18T10:30:02.000Z'
WHERE id='rule-v309-open-mesh-base-color-lock';
--> statement-breakpoint
UPDATE design_library_entries SET
  summary='每稿先确定独占设计介入方法，再从可选实体中选择一至三个有关联表面家族，组合主辅风格、综合色彩与颜料工艺。丰富度来自主形、尺度、边缘、远近层级和工艺，不来自扩大修改范围。辅助风格只能在已选遮罩内贡献次级形态、工艺层、Logo关系或细节。未选表面保持原图不算遗漏。',
  composition='一个主介入方法；一至三个选中实体家族；一个远看主亮点；一个近看层级；批次方法去重',
  updated_at='2026-09-18T10:30:03.000Z'
WHERE id='rule-v311-intervention-method-randomization';
--> statement-breakpoint
INSERT INTO design_library_entries (id,name,category,source_type,status,summary,emotion,palette,composition,techniques,culture_elements,material_fit,creative_risk,trend_score,source_url,observed_at,created_at,updated_at,design_dna) VALUES (
  'rule-v312-selected-surface-protection',
  'V3.12 选中表面遮罩与上沿保护规则',
  'rule','system_rule','active',
  '先锁定鞋舌、鞋舌标签、鞋口包边与上沿、内里、后跟拉环／提带、鞋口线以上的后跟延伸、内侧主体、接地外底和开放网面原底色，再只修改本稿选中的一至三个实体表面家族。鞋头与外后跟设计在原裁片接缝处停止。原有非金属Logo、型号文字与品牌条纹可选参与整体设计，也可保持原样；选中时不得改写、增删或变形。',
  '["边界准确","设计集中","原鞋识别"]','["由本稿综合色系决定","未选表面保持原图"]',
  '最高保护遮罩 → 开放网面锁定 → 一至三个选中实体表面 → 选中遮罩内完成设计',
  '["选区喷涂","选区手绘","完整改色","逐字配色","描边","光泽反差"]','[]',
  '["全部鞋型与外侧主设计"]',0,0,NULL,'2026-09-18',
  '2026-09-18T10:30:04.000Z','2026-09-18T10:30:04.000Z',NULL
) ON CONFLICT(id) DO UPDATE SET name=excluded.name,status='active',summary=excluded.summary,emotion=excluded.emotion,palette=excluded.palette,composition=excluded.composition,techniques=excluded.techniques,culture_elements=excluded.culture_elements,material_fit=excluded.material_fit,updated_at=excluded.updated_at;
--> statement-breakpoint
PRAGMA optimize;
