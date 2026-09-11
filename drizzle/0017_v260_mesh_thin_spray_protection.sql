UPDATE design_library_entries
SET
  name='网面原底色与局部薄喷保护',
  status='active',
  summary='网布、工程网布、飞织和开放针织必须保持原底色为主，禁止整片均匀改色、大面积渐变和高覆盖喷涂。只允许局部低覆盖、低密度薄喷或稀疏手绘，让原网孔与纤维明显透出；大面积重点色面转移到适合的皮革、合成革、TPU／塑件或非接地橡胶覆件。',
  palette='["网面原底色为主","局部低覆盖强调色"]',
  composition='网面作为原底色留白和局部薄喷区域，大面积主视觉落在适配的实体覆件',
  techniques='["局部低覆盖薄喷","稀疏手绘","保留网孔与柔软度"]',
  material_fit='["网布","工程网布","飞织","开放针织"]',
  creative_risk=0.05,
  updated_at='2026-09-11T12:00:00.000Z'
WHERE id='material-mesh-color-lock';
--> statement-breakpoint
UPDATE design_library_entries
SET
  summary='提高适配实体裁片的整片设计出现比例。允许把一块或多块完整现有皮革、合成革、TPU／塑件或非接地橡胶外侧裁片作为大面积主视觉；网布、工程网布、飞织和开放针织明确排除在整片改色候选之外，保持原底色为主且只做局部低覆盖薄喷。所有真实裁片、接缝、开孔、车线与材质纹理必须保留，不能新增、删除或抹平结构。麂皮继续遵守小面积低覆盖限制。鞋型、鞋底、内侧主体、鞋舌、鞋口、鞋内和 Logo 身份保护规则继续生效。',
  material_fit='["皮革","合成革","TPU","塑件","非接地橡胶覆件","麂皮按严格限制","网布与开放针织禁止整片改色"]',
  updated_at='2026-09-11T12:00:00.000Z'
WHERE id='rule-v242-bold-whole-panel-design';
--> statement-breakpoint
INSERT INTO design_library_entries (id,name,category,source_type,status,summary,emotion,palette,composition,techniques,culture_elements,material_fit,creative_risk,trend_score,source_url,observed_at,created_at,updated_at,design_dna)
VALUES (
  'rule-v260-mesh-thin-spray-protection',
  'V2.60 网布局部薄喷与柔软度保护规则',
  'rule',
  'system_rule',
  'active',
  '网布、工程网布、飞织和开放针织保持上传原鞋的原底色为主，禁止整片、均匀、高覆盖改色及大面积渐变。仅可在局部使用低覆盖、低密度薄喷或稀疏手绘，必须让真实网孔和纤维明显透出并表现原有柔软与透气感。大面积重点色面优先落在适合的皮革、合成革、TPU／塑件或非接地橡胶覆件。复合鞋面先按材质逐裁片分区。图片只是设计概念，手感、透气、附着和耐折必须经实物试样确认。',
  '["真实","透气","材料克制"]',
  '["网面保留原底色","局部低覆盖强调色"]',
  '网面承担原底色与留白，只允许局部薄喷细节；适配实体覆件承担完整重点色面',
  '["局部低覆盖薄喷","低密度喷雾","稀疏手绘","实体覆件整片改色"]',
  '[]',
  '["网布","工程网布","飞织","开放针织","复合鞋面按材质分区"]',
  0,
  0,
  NULL,
  '2026-09-11',
  '2026-09-11T12:00:00.000Z',
  '2026-09-11T12:00:00.000Z',
  NULL
)
ON CONFLICT(id) DO UPDATE SET name=excluded.name,status='active',summary=excluded.summary,emotion=excluded.emotion,palette=excluded.palette,composition=excluded.composition,techniques=excluded.techniques,material_fit=excluded.material_fit,updated_at=excluded.updated_at;
--> statement-breakpoint
PRAGMA optimize;
