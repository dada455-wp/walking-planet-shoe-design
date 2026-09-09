UPDATE design_library_entries
SET
  summary = replace(
    replace(
      replace(summary, '珠宝盒蓝描边', 'Tiffany蓝描边'),
      '珠宝盒蓝加银', 'Tiffany蓝加银'
    ),
    'Tiffany蓝只作为珠宝盒蓝的高级配色关系灵感，不复制品牌文字、标识或专用色号。',
    '项目已取得Tiffany蓝颜色使用许可，可直接使用Tiffany蓝作为实际配色；颜色许可不授权增加Tiffany文字或商标。'
  ),
  palette = replace(
    replace(palette, '黑底珠宝盒蓝描边', '黑底Tiffany蓝描边'),
    '白底珠宝盒蓝银', '白底Tiffany蓝银'
  ),
  updated_at = '2026-09-10T09:00:00.000Z'
WHERE id = 'rule-v245-black-white-color-dna';
--> statement-breakpoint
INSERT INTO design_library_entries (id,name,category,source_type,status,summary,emotion,palette,composition,techniques,culture_elements,material_fit,creative_risk,trend_score,source_url,observed_at,created_at,updated_at,design_dna)
VALUES (
  'rule-v246-tiffany-blue-permission',
  'V2.46 Tiffany蓝正式配色许可',
  'rule',
  'system_rule',
  'active',
  '项目已取得Tiffany蓝颜色使用许可。Tiffany蓝可作为明确颜色名称直接进入成品设计，不再改称珠宝盒蓝灵感。黑底可用Tiffany蓝完整描绘原Logo轮廓、形成外侧鞋帮主路径、局部整片或完整鞋带色；白底可用Tiffany蓝作为外侧主色，与冷银或原白形成主辅层级。Logo必须保持原形、比例、方向和品牌身份；颜色许可不授权添加Tiffany文字、Logo或其他品牌标识。',
  '["高级","清亮","精致","高识别"]',
  '["黑底Tiffany蓝描边：黑72% / Tiffany蓝20% / 冷银8%","白底Tiffany蓝银：白68% / Tiffany蓝23% / 冷银9%"]',
  '黑底以Tiffany蓝用于Logo完整描边、鞋帮主路径或局部整片；白底以Tiffany蓝用于Logo描边、外侧主裁片或连续线带',
  '["Logo完整描边","清亮薄喷","硬边遮罩","整片喷色","柔和渐变","哑亮反差"]',
  '["仅使用获许可的Tiffany蓝颜色，不添加Tiffany品牌文字或标识"]',
  '["黑色或白色为主底的鞋；其他底色按对比关系谨慎转译"]',
  0,
  0,
  'https://press.tiffany.com/our-story/tiffany-blue/',
  '2026-09-10',
  '2026-09-10T09:00:00.000Z',
  '2026-09-10T09:00:00.000Z',
  NULL
)
ON CONFLICT(id) DO UPDATE SET
  name=excluded.name,
  category=excluded.category,
  source_type=excluded.source_type,
  status='active',
  summary=excluded.summary,
  emotion=excluded.emotion,
  palette=excluded.palette,
  composition=excluded.composition,
  techniques=excluded.techniques,
  culture_elements=excluded.culture_elements,
  material_fit=excluded.material_fit,
  source_url=excluded.source_url,
  updated_at=excluded.updated_at;
--> statement-breakpoint
PRAGMA optimize;
