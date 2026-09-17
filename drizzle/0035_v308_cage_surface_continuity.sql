INSERT INTO design_library_entries (id,name,category,source_type,status,summary,emotion,palette,composition,techniques,culture_elements,material_fit,creative_risk,trend_score,source_url,observed_at,created_at,updated_at,design_dna) VALUES (
  'rule-v308-cage-surface-continuity',
  'V3.08 外置骨架完整参与规则',
  'rule','system_rule','active',
  '覆盖网面的非金属橡胶、硅胶、TPU、塑件、皮革或合成材料支撑条、笼状骨架与外置框架按一组完整可设计表面计算。多条骨架不占用多个构图表面名额，不能被归入保护区或整体中性留白；周边发生设计时，每条主要骨架必须以协调改色、渐变、交替配色、边缘、明暗或光泽关系参与，同时保留原形、数量、开口、车线、厚度、重叠和网孔空隙。',
  '["整体完成","结构延续","综合色彩"]','["由本稿完整配色决定","骨架与相邻实体呼应"]',
  '完整骨架表面家族与相邻实体形成同一构图，不得成为原色孤岛',
  '["协调改色","渐变","交替配色","边缘处理","明暗或光泽反差"]','[]',
  '["非金属橡胶骨架","硅胶骨架","TPU或塑件骨架","皮革或合成材料支撑覆片"]',0,0,NULL,'2026-09-17',
  '2026-09-17T17:00:00.000Z','2026-09-17T17:00:00.000Z',NULL
) ON CONFLICT(id) DO UPDATE SET name=excluded.name,status='active',summary=excluded.summary,emotion=excluded.emotion,palette=excluded.palette,composition=excluded.composition,techniques=excluded.techniques,culture_elements=excluded.culture_elements,material_fit=excluded.material_fit,updated_at=excluded.updated_at;
--> statement-breakpoint
PRAGMA optimize;
