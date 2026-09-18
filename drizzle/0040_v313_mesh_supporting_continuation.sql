UPDATE design_library_entries SET
  name='V3.13 开放网面辅助延伸规则',
  summary='真实开放网布、工程网布、飞织与开放针织是受限辅助延伸面，不是保护空白或主画布。相邻已选实体面的图形、笔触、边缘或配色关系到达网面时，可自动使用小范围低覆盖透明薄喷、稀疏手绘、断续笔触或轻微呼应自然承接，避免突兀空白。原底色、明暗、饱和度、网孔与纤维必须明显占主导；禁止整片改色、统一综合色、密集填满、大面积渐变或高覆盖喷涂。',
  composition='一至三个实体主设计面＋网面局部低覆盖辅助延伸；网面不占主表面名额且不得成为主视觉',
  techniques='["局部透明薄喷","稀疏手绘","断续笔触","轻微边缘呼应"]',
  updated_at='2026-09-18T13:30:00.000Z'
WHERE id='rule-v309-open-mesh-base-color-lock';
--> statement-breakpoint
UPDATE design_library_entries SET
  summary='先锁定鞋舌、鞋舌标签、鞋口包边与上沿、内里、后跟拉环／提带、鞋口线以上的后跟延伸、内侧主体和接地外底，再只修改本稿选中的一至三个实体主设计家族。开放网面可在相邻主设计到达时承接局部低覆盖延伸，避免硬性空白，但不能整片换色或成为主画布。鞋头与外后跟设计在原裁片接缝处停止。原有非金属Logo、型号文字与品牌条纹可选参与整体设计，也可保持原样；选中时不得改写、增删或变形。',
  composition='最高保护遮罩 → 一至三个选中实体主表面 → 网面局部辅助延伸 → 边界与覆盖复查',
  updated_at='2026-09-18T13:30:01.000Z'
WHERE id='rule-v312-selected-surface-protection';
--> statement-breakpoint
INSERT INTO design_library_entries (id,name,category,source_type,status,summary,emotion,palette,composition,techniques,culture_elements,material_fit,creative_risk,trend_score,source_url,observed_at,created_at,updated_at,design_dna) VALUES (
  'rule-v313-mesh-supporting-continuation',
  'V3.13 网面辅助设计与防空白规则',
  'rule','system_rule','active',
  '网面可以作为设计延伸，但不能作为主创作区域。相邻主设计跨到网面时允许局部薄喷、轻画、断续笔触或轻微色彩呼应；不得因为网面边界刻意挖出空白。网面原色和纹理保持主体，禁止整片均匀换色、综合色、大面积渐变、密集填满和高覆盖颜料。',
  '["整体连贯","材料真实","轻量延伸"]','["原鞋网面底色为主","局部使用本稿辅助色或强调色"]',
  '实体面承担主视觉；网面只承接邻接图形的小范围低覆盖延伸',
  '["薄喷","轻画","断续笔触","局部呼应"]','[]',
  '["网布","工程网布","飞织","开放针织"]',0,0,NULL,'2026-09-18',
  '2026-09-18T13:30:02.000Z','2026-09-18T13:30:02.000Z',NULL
) ON CONFLICT(id) DO UPDATE SET name=excluded.name,status='active',summary=excluded.summary,emotion=excluded.emotion,palette=excluded.palette,composition=excluded.composition,techniques=excluded.techniques,culture_elements=excluded.culture_elements,material_fit=excluded.material_fit,updated_at=excluded.updated_at;
--> statement-breakpoint
PRAGMA optimize;
