UPDATE design_library_entries SET status='inactive',updated_at='2026-09-18T09:00:00.000Z' WHERE id IN ('rule-v294-dna-role-separation','rule-v304-style-blend-base-color-anchor','rule-v306-abstract-symbol-paint-actions');
--> statement-breakpoint
UPDATE design_library_entries SET summary='材质可制作不等于必须整片改色。按当前设计介入方法，可让两至四个相互关联的实体表面共同完成一件作品，但禁止全鞋、全部皮革或所有可设计裁片统一换底色。缝制、凸起、压印、刺绣、印刷和覆片式非金属Logo与品牌条纹是主动可设计表面；保持原形、数量、比例、交叠、车线、方向和品牌识别，金属Logo保持原材质。',composition='设计介入方法决定表面组合；非金属Logo主动参与；材质只决定制作边界',updated_at='2026-09-18T09:00:01.000Z' WHERE id='rule-v295-logo-color-field-scope';
--> statement-breakpoint
INSERT INTO design_library_entries (id,name,category,source_type,status,summary,emotion,palette,composition,techniques,culture_elements,material_fit,creative_risk,trend_score,source_url,observed_at,created_at,updated_at,design_dna) VALUES (
  'rule-v311-intervention-method-randomization',
  'V3.11 设计介入方法随机化与创意层级',
  'rule','system_rule','active',
  '每稿先确定独占设计介入方法，再组合主辅风格、综合色彩与颜料工艺。大图形、喷绘手势、Logo主导、骨架路径、侧墙叙事、做旧色层、材质反差、方向渐变、符号场、双焦和远近层级属于不同方法。除精准极简外，纯换色、统一综合色或均匀渐变均不算完成；必须有远看主亮点和近看设计证据。辅助风格至少贡献一个可见的次级形态、工艺层、Logo关系或细节。',
  '["个性展示","设计差异","整体完成"]','["原鞋主色锚定","协调主辅强调色"]',
  '一个主介入方法；一个远看主亮点；一个近看层级；两至四个相关实体表面；批次方法去重',
  '["喷","画","涂","撒","手绘主势","原创图形","Logo关系","做旧色层","材质反差"]','["安全原创抽象形态","经转译的风格视觉语言"]',
  '["皮革","合成革","TPU与塑件","实体骨架","非接地侧墙","按规则处理的织物"]',0,0,NULL,'2026-09-18',
  '2026-09-18T09:00:02.000Z','2026-09-18T09:00:02.000Z',NULL
) ON CONFLICT(id) DO UPDATE SET name=excluded.name,status='active',summary=excluded.summary,emotion=excluded.emotion,palette=excluded.palette,composition=excluded.composition,techniques=excluded.techniques,culture_elements=excluded.culture_elements,material_fit=excluded.material_fit,updated_at=excluded.updated_at;
--> statement-breakpoint
PRAGMA optimize;
