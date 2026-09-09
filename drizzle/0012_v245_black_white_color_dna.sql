INSERT INTO design_library_entries (id,name,category,source_type,status,summary,emotion,palette,composition,techniques,culture_elements,material_fit,creative_risk,trend_score,source_url,observed_at,created_at,updated_at,design_dna)
VALUES (
  'rule-v245-black-white-color-dna',
  'V2.45 黑白底高级色系与批次色彩分流',
  'rule',
  'system_rule',
  'active',
  '先检测上传左外侧原鞋的主底色，再从对应的黑底或白底色系DNA池分配方案。五款和十款批次的色系DNA不得重复；差异必须同时体现在主辅强调色、面积比例、Logo描边颜色、渐变路径或工艺光泽，不能只是颜色名称不同。黑底重点支持珠宝盒蓝描边、电光蓝、古金、黑红旧银、紫洋红、酸绿、青紫渐变、黑灰白、关怀粉红、橄榄沙色、墨色朱砂与小面积彩虹折光；白底重点支持珠宝盒蓝加银、完整彩虹渐变、钴蓝亮橙、海军蓝酒红、米白靛蓝、朱砂水墨、森林木色、奶油酒红香槟金、橄榄亮橙、关怀粉红、天空蓝淡紫、陶土绿松石与白黑金极简。Tiffany蓝只作为珠宝盒蓝的高级配色关系灵感，不复制品牌文字、标识或专用色号。参考DNA配色只保留可用比例关系并向本款色系转译。生成后比较本批实际强调色色相分布，实质重复则拒收并重试。',
  '["高级","清晰","差异化","黑白底"]',
  '["黑底珠宝盒蓝描边","黑底电光蓝","黑底古金","黑红旧银","黑紫洋红夜光","黑底酸绿警示","黑青紫渐变","黑灰白单色层级","黑底粉红关怀","黑橄榄沙色装备","黑墨朱砂","黑底彩虹折光","白底珠宝盒蓝银","白底彩虹渐变","白底钴蓝亮橙","白底海军蓝酒红","米白靛蓝","白底朱砂水墨","白底森林木色","奶油酒红香槟金","白底橄榄亮橙","白底粉红关怀","白底天空蓝淡紫","白底陶土绿松石","白底黑金极简"]',
  '原鞋黑白底保留为主要呼吸区；主色、辅助色和强调色按DNA比例落位，Logo可完整描边、保持原形或在允许区域等比放大',
  '["完整裁片喷色","Logo完整描边","透明渐变","硬边遮罩","哑亮反差","金属色薄喷","干刷擦染","受控彩虹叠色"]',
  '["审美风格色彩亲和表"]',
  '["黑色或白色为主底的鞋；其他底色按关系转译，不强制改成黑白"]',
  0,
  0,
  'https://press.tiffany.com/our-story/tiffany-blue/',
  '2026-09-09',
  '2026-09-09T18:45:00.000Z',
  '2026-09-09T18:45:00.000Z',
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
