UPDATE design_library_entries SET
  summary='材质可制作表示表面可以进入当前整体构图。除明确的精准极简外，每稿必须先建立一个有足够面积或路径长度的主设计场，再按介入方法联动必要辅助表面；不得用小Logo、细描边、零散喷点或少量改色代替大图形、整片分区、跨裁片喷绘、骨架路径、Logo主导或侧墙叙事。未进入当前构图的无关实体可以保持原图。非金属Logo与原有文字参与时可完整改色、逐字配色、渐变、光泽反差或描边，同时锁定原形和文字内容。',
  composition='整体设计版图：一个醒目主场或长路径＋必要辅助表面；精准极简才允许小范围',
  updated_at='2026-09-18T14:30:00.000Z'
WHERE id='rule-v295-logo-color-field-scope';
--> statement-breakpoint
UPDATE design_library_entries SET
  summary='每稿先确定独占设计介入方法，再在可选实体上建立整体设计版图。除精准极简外必须包含一个完整大主场或长路径，并用相关辅助表面形成远看主形、综合色彩关系和近看层级。丰富度来自大胆尺度、主辅面积、边缘、工艺和远近层级；禁止把表现型方法缩成谨慎小点缀。辅助风格在同一版图中贡献次级形态、工艺层、Logo关系或细节。',
  composition='一个主介入方法；一个醒目主场或长路径；相关辅助表面；一个远看主亮点；一个近看层级；批次方法去重',
  updated_at='2026-09-18T14:30:01.000Z'
WHERE id='rule-v311-intervention-method-randomization';
--> statement-breakpoint
UPDATE design_library_entries SET
  summary='先锁定鞋舌、鞋舌标签、鞋口包边与上沿、内里、后跟拉环／提带、鞋口线以上的后跟延伸、内侧主体和接地外底，再在允许实体上建立整体设计版图。除精准极简外，必须包含一个完整大主场或长路径并联动必要辅助表面；不能为了少改而缩小版图。开放网面只承接局部低覆盖延伸。鞋头与外后跟设计在原裁片接缝处停止。',
  composition='最高保护遮罩 → 整体设计版图与醒目主场 → 网面局部辅助延伸 → 边界与完成度复查',
  updated_at='2026-09-18T14:30:02.000Z'
WHERE id='rule-v312-selected-surface-protection';
--> statement-breakpoint
INSERT INTO design_library_entries (id,name,category,source_type,status,summary,emotion,palette,composition,techniques,culture_elements,material_fit,creative_risk,trend_score,source_url,observed_at,created_at,updated_at,design_dna) VALUES (
  'rule-v314-bold-composition-footprint',
  'V3.14 大胆整体构图与主场强度规则',
  'rule','system_rule','active',
  '非精准极简方案必须让成品在缩略图和三米距离明显区别于原鞋。主设计使用完整大裁片、多个关联裁片、完整骨架路径、宽侧墙、Logo与承载面或其他足够醒目的面积／路径，并以辅助表面完成整体关系。边界用于保护结构，不得被解释为尽量少改。',
  '["大胆","个性展示","整体设计"]','["原鞋主色锚点","完整主辅强调色"]',
  '一个醒目大主场或长路径＋相关辅助表面＋近看工艺层；精准极简单独例外',
  '["整片喷涂","跨裁片对位","大图形","骨架路径","Logo与承载面联动","侧墙叙事","层叠工艺"]','[]',
  '["全部允许外侧实体表面"]',0,0,NULL,'2026-09-18',
  '2026-09-18T14:30:03.000Z','2026-09-18T14:30:03.000Z',NULL
) ON CONFLICT(id) DO UPDATE SET name=excluded.name,status='active',summary=excluded.summary,emotion=excluded.emotion,palette=excluded.palette,composition=excluded.composition,techniques=excluded.techniques,culture_elements=excluded.culture_elements,material_fit=excluded.material_fit,updated_at=excluded.updated_at;
--> statement-breakpoint
PRAGMA optimize;
