UPDATE design_library_entries
SET
  summary='网布、工程网布、飞织和开放针织必须保持上传原鞋的原底色为主，禁止整片均匀改色、大面积渐变和高覆盖喷涂。只允许局部低覆盖、低密度薄喷或稀疏手绘，让原网孔与纤维明显透出；生成后还会与原图进行高纹理区域对比，连续大范围强改色的结果直接拒收。大面积重点色面转移到皮革、合成革、TPU／塑件或非接地橡胶覆件。',
  updated_at='2026-09-11T16:00:00.000Z'
WHERE id='material-mesh-color-lock';
--> statement-breakpoint
UPDATE design_library_entries
SET
  summary='每款设计先选择消费者动机，并建立远距离主焦点与一至三个近看专属细节。普通可拆织物鞋带只通过整条离鞋染色或整条换新参与联动；萨洛蒙式快速鞋带、细绳与锁扣禁止在鞋上喷绘或局部染色，只在确认兼容时整套换新并保持原绳径、路径、交叉、末端与锁扣。小符号、鞋带、边缘、光泽与 Logo 对比必须服务同一主视觉。',
  techniques='["完整裁片改色","主势喷绘","原创微型符号","普通鞋带整条染色或换新","兼容快速鞋带整套换新","Logo外部描边","材质光泽反差"]',
  updated_at='2026-09-11T16:00:00.000Z'
WHERE id='rule-v258-customer-value-customization';
--> statement-breakpoint
INSERT INTO design_library_entries (id,name,category,source_type,status,summary,emotion,palette,composition,techniques,culture_elements,material_fit,creative_risk,trend_score,source_url,observed_at,created_at,updated_at,design_dna)
VALUES (
  'rule-v261-material-fidelity-lace-retry',
  'V2.61 网面成图核验、鞋带制作与有限重试规则',
  'rule',
  'system_rule',
  'active',
  '整片构图先按材质筛选，网布、工程网布、飞织和开放针织不得成为完整色面；生成后对比原图，高纹理网面出现连续大范围强改色时拒收并最多纠正一次。普通可拆织物鞋带只允许整条离鞋染色或整条换新；萨洛蒙式快速鞋带只在确认兼容时整套换新，禁止在鞋上喷绘、局部染色或改变绳路与锁扣。临时图片服务错误只有在45秒内返回时快速续跑一次；慢失败不自动重复，质量核验最多纠正一次。',
  '["真实","可制作","稳定"]',
  '["网面原底色","实体覆件重点色","鞋带整条一致"]',
  '主视觉转移到适配实体覆件；网面承担原底色与局部薄喷；鞋带变化必须对应真实整条工艺',
  '["网面视觉核验","局部低覆盖薄喷","普通鞋带离鞋染色或换新","快速鞋带兼容整套换新","有限自动重试"]',
  '[]',
  '["网布","工程网布","飞织","开放针织","皮革","合成革","TPU","塑件","非接地橡胶覆件","普通织物鞋带","快速鞋带系统"]',
  0,
  0,
  NULL,
  '2026-09-11',
  '2026-09-11T16:00:00.000Z',
  '2026-09-11T16:00:00.000Z',
  NULL
)
ON CONFLICT(id) DO UPDATE SET name=excluded.name,status='active',summary=excluded.summary,emotion=excluded.emotion,palette=excluded.palette,composition=excluded.composition,techniques=excluded.techniques,material_fit=excluded.material_fit,updated_at=excluded.updated_at;
--> statement-breakpoint
PRAGMA optimize;
