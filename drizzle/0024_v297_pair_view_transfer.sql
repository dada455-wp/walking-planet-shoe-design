INSERT INTO design_library_entries (id,name,category,source_type,status,summary,emotion,palette,composition,techniques,culture_elements,material_fit,creative_risk,trend_score,source_url,observed_at,created_at,updated_at,design_dna) VALUES (
  'rule-v297-pair-view-transfer',
  'V2.97 后跟、右内侧与俯视图设计延续校正',
  'rule','system_rule','active',
  '派生角度必须固定对应原图的镜头与鞋型，同时完成主稿中实际可见的设计转移。双脚后跟在主稿真实设计外后跟时按左右镜像延续同一鞋跟裁片；45度右内侧与左内侧使用相同边界，只允许鞋头与鞋跟包裹并锁定内侧中腰；俯视图按鞋带中心线与小脚趾方向识别两只鞋的外侧半区，两只鞋都必须显示主稿可见延续。',
  '[]','[]',
  '后跟镜像延续；45度右内侧锁定；俯视双鞋外侧必显',
  '["逐鞋内外侧识别","鞋带中心线定位","后跟物理裁片包裹","原图注册与外观转移分离"]','[]',
  '["所有鞋型；派生角度以对应上传原图为唯一画布"]',0,0,NULL,'2026-09-16',
  '2026-09-16T05:00:00.000Z','2026-09-16T05:00:00.000Z',NULL
) ON CONFLICT(id) DO UPDATE SET name=excluded.name,status='active',summary=excluded.summary,composition=excluded.composition,techniques=excluded.techniques,material_fit=excluded.material_fit,updated_at=excluded.updated_at;
--> statement-breakpoint
PRAGMA optimize;
