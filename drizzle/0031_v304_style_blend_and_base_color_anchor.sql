INSERT INTO design_library_entries (id,name,category,source_type,status,summary,emotion,palette,composition,techniques,culture_elements,material_fit,creative_risk,trend_score,source_url,observed_at,created_at,updated_at,design_dna) VALUES (
  'rule-v304-style-blend-base-color-anchor',
  'V3.04 一至四种风格随机融合与原鞋主色锚定',
  'rule','system_rule','active',
  '每稿随机使用一个主风格与零至三个相容辅助风格，总风格数一至四种。主风格控制主题、核心情绪、主形和唯一构图；辅助风格分别只承担形态呼应、配色延伸或近看细节。冲突辅助线索直接舍弃，不为凑数堆积。原鞋主色是完整配色的强制锚点，所有风格共用一套配色和一种最终表面工艺。',
  '["主风格核心情绪","相容辅助表达"]','["原鞋主色锚点","认证兼容色"]',
  '一个主风格；零至三个相容辅助风格；唯一构图；单一配色体系；单一表面工艺',
  '["一至四种风格随机","辅助职责互斥","原鞋主色延伸","风格冲突收敛","整体设计检查"]','[]',
  '["全部鞋型与手选材质"]',0,0,NULL,'2026-09-17',
  '2026-09-17T10:00:00.000Z','2026-09-17T10:00:00.000Z',NULL
) ON CONFLICT(id) DO UPDATE SET name=excluded.name,status='active',summary=excluded.summary,emotion=excluded.emotion,palette=excluded.palette,composition=excluded.composition,techniques=excluded.techniques,material_fit=excluded.material_fit,updated_at=excluded.updated_at;
--> statement-breakpoint
PRAGMA optimize;
