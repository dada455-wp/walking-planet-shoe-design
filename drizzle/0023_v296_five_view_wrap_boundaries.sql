INSERT INTO design_library_entries (id,name,category,source_type,status,summary,emotion,palette,composition,techniques,culture_elements,material_fit,creative_risk,trend_score,source_url,observed_at,created_at,updated_at,design_dna) VALUES (
  'rule-v296-five-view-wrap-boundaries',
  'V2.96 五视图鞋头鞋跟包裹与内侧中段锁定',
  'rule','system_rule','active',
  '五视图必须比较左外侧主稿与原左外侧，从实际成图分别提取外侧设计、鞋头鞋面包裹和外后跟包裹遮罩。鞋头与鞋跟只有在主稿真实设计时才延续到左内侧、整双鞋45°和俯视图的同一物理部位，并在原接缝进入内侧中段前停止。左内侧中腰、内侧Logo及承载裁片、内侧鞋眼片中段和其他内侧主体保持对应上传原图。不得根据风格文字在派生角度新增设计。',
  '[]','[]',
  '外侧、鞋头包裹、鞋跟包裹三遮罩；内侧中段锁定原图',
  '["跨角度物理映射","原接缝边界停止","左右鞋解剖镜像"]','[]',
  '["所有鞋型；以各角度上传原图为唯一画布"]',0,0,NULL,'2026-09-16',
  '2026-09-16T04:00:00.000Z','2026-09-16T04:00:00.000Z',NULL
) ON CONFLICT(id) DO UPDATE SET name=excluded.name,status='active',summary=excluded.summary,composition=excluded.composition,techniques=excluded.techniques,material_fit=excluded.material_fit,updated_at=excluded.updated_at;
--> statement-breakpoint
PRAGMA optimize;
