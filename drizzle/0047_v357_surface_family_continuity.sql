-- V3.57 replaces overlapping anatomical completion rules with one four-layer surface map.
UPDATE design_library_entries
SET status='archived', updated_at='2026-09-25T18:00:00.000Z'
WHERE id IN (
  'rule-v239-holistic-upper-design',
  'rule-v240-view-continuity',
  'rule-v260-mesh-thin-spray-protection',
  'rule-v262-material-first-style-context',
  'rule-v268-outer-upper-graphic-combination',
  'rule-v294-dna-role-separation',
  'rule-v296-five-view-wrap-boundaries',
  'rule-v297-pair-view-transfer',
  'rule-v299-view-reference-isolation',
  'rule-v300-right-inner-negative-mask',
  'rule-v301-left-inner-negative-mask',
  'rule-v302-left-inner-two-end-mask',
  'rule-v303-pair-outer-inner-face-map',
  'rule-v309-open-mesh-base-color-lock',
  'rule-v310-derived-view-angle-mapping',
  'rule-v312-selected-surface-protection',
  'rule-v313-mesh-supporting-continuation',
  'rule-v314-bold-composition-footprint'
);
--> statement-breakpoint
INSERT INTO design_library_entries (
  id,name,category,source_type,status,summary,emotion,palette,composition,techniques,culture_elements,material_fit,
  creative_risk,trend_score,source_url,observed_at,created_at,updated_at,design_dna
) VALUES (
  'rule-v357-surface-family-continuity',
  '四层表面地图与连续表面家族',
  'rule',
  'system_rule',
  'active',
  '生成前用全部原鞋视图建立四层表面地图：锁定层、实体可设计层、条件参与层、连续关系层。七个纵向部位只作面积与纹理观察证据，不直接成为编辑遮罩。每稿只完成一个连续主表面家族和一个从属家族；鞋头、后包、骨架、Logo承载面与非接地鞋帮只在属于所选家族或真实相接时自然延续。宽厚鞋帮必须成为主家族或唯一从属家族并覆盖大部分可见长度；中薄鞋帮按构图衔接，侧墙叙事选中时薄鞋帮可成为完整长路径。开放网面保持原色与孔隙主导，致密闭合针织可承担更完整的低至中覆盖设计；金属件、鞋舌鞋口、内里、拉环、快速鞋带、内侧主体和接地外底保持原图。',
  '["整体","连续","结构清晰"]',
  '[]',
  '一个连续主表面家族＋一个从属家族；同一实体按真实接缝跨视图延续',
  '["按材料分段对位","连续大场","完整长路径","Logo与承载面关系"]',
  '[]',
  '["皮革","合成革","闭合织物","TPU或塑件骨架","非接地橡胶","非接地中底侧墙","受限开放网面"]',
  0,
  0,
  NULL,
  '2026-09-25',
  '2026-09-25T18:00:00.000Z',
  '2026-09-25T18:00:00.000Z',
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
