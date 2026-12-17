UPDATE design_library_entries
SET status='archived', updated_at='2026-09-24T15:00:00.000Z'
WHERE id IN ('rule-v236-outer-upper-logo-toe', 'rule-v237-strap-eligibility');
--> statement-breakpoint
INSERT INTO design_library_entries (id,name,category,source_type,status,summary,emotion,palette,composition,techniques,culture_elements,material_fit,creative_risk,trend_score,source_url,observed_at,created_at,updated_at,design_dna)
VALUES (
  'rule-v347-no-added-straps',
  '不新增绑带与外附件',
  'rule',
  'system_rule',
  'active',
  '取消新增绑带能力。任何鞋型都不得生成、增加或延续原鞋不存在的绑带、包绕带、吊牌、鞋花或其他实体附件。参考图中的包绕线、绳索感和带状节奏只能转译为原有可设计表面上的二维色带、图形、渐变或表面纹理；不得改变鞋体结构、轮廓、裁片、孔洞、鞋带路径或接地外底。',
  '["结构保护","二维转译"]',
  '[]',
  '只允许在原有表面完成视觉设计，不生成外加实体结构',
  '["二维表面路径","色带","渐变","表面纹理"]',
  '[]',
  '["全部鞋型"]',
  0,
  0,
  NULL,
  '2026-09-24',
  '2026-09-24T15:00:00.000Z',
  '2026-09-24T15:00:00.000Z',
  NULL
)
ON CONFLICT(id) DO UPDATE SET
  status='active',
  summary=excluded.summary,
  composition=excluded.composition,
  techniques=excluded.techniques,
  material_fit=excluded.material_fit,
  updated_at=excluded.updated_at;
--> statement-breakpoint
PRAGMA optimize;
