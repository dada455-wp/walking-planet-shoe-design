UPDATE design_library_entries SET
  name='NATURAL PALETTE｜自然综合色系',
  summary='先从岩灰、苔绿、土棕、沙色、雾蓝、水域色或植物色中确定一个自然主色系，再加入邻近色、冷暖对照或少量高可视色形成多重配色；不要求任何地形、叶片或自然物图案。',
  palette='["自然主色系","二至三种相容辅助色","少量高可视强调色","原鞋色留白"]',
  composition='用主辅色面积、明暗、材质光泽和原鞋留白形成自然层级；图形与符号完全可选',
  techniques='["完整色面","柔和综合色","低覆盖薄喷","局部高可视强调"]',
  culture_elements='["自然综合色系","生命感","探索感；禁止默认画山峰、等高线、地貌、树木、叶片和藤蔓"]',
  updated_at='2026-09-17T16:00:00.000Z',
  design_dna=CASE WHEN json_valid(design_dna) THEN json_set(
    design_dna,
    '$.expression','自然多色层级、主辅面积、明暗冷暖与留白；不依赖地形或植物图案',
    '$.transferability','先按原鞋主色确定自然主色系，再在适配裁片分配相容辅助色和少量强调色；山系、森系和户外名称不得转成山峰、等高线、地貌、树木或叶片。',
    '$.production','以喷、涂为主要颜料动作，可用画或撒补充近看层级；图形符号不是必需，必须服从材质和保护边界。'
  ) ELSE design_dna END
WHERE id='culture-symbol-natural-living';
--> statement-breakpoint
UPDATE design_library_entries SET
  name='山系森系户外｜多重自然配色参考',
  summary='从原参考保留岩灰、土棕、苔绿、森林黑、天空蓝与高可视强调色的多重配色关系；先确定自然主色系，再用二至三种相容颜色建立面积与明暗层级，不把风格名称转换成地貌图案。',
  composition='以一块自然综合色主场、一个辅助色面和一个小面积高可视点形成主次；前中后可按当前鞋型重新分配，不固定路径。',
  techniques='["完整色面","柔和综合色","材质分区薄喷","局部高可视强调"]',
  culture_elements='["自然综合色系","探索感","耐用感；符号可不用"]',
  updated_at='2026-09-17T16:00:01.000Z',
  design_dna=CASE WHEN json_valid(design_dna) THEN json_set(
    design_dna,
    '$.expression','自然主色系与多重协调色的面积、明暗、冷暖和饱和度层级',
    '$.logoStrategy','Logo作为完整配色中的清楚对比点，可改色、描边或利用周围色面突出。',
    '$.transferability','先确定岩灰、苔绿、土棕、沙色、雾蓝等核心自然色系，再按当前原鞋主色与适配裁片增加二至三种相容色；禁止默认生成山峰、山脉、等高线、地貌、树林和路径图。',
    '$.production','以喷、涂完成主辅色面，可用画或撒补充近看层级；开放网面只低覆盖，符号按构图需要决定。',
    '$.regionStrategies',json('[{"region":"外侧主场","observed":"自然主色系与辅助色形成清楚面积和明暗层级。","technique":"完整色面、柔和综合色、材质分区薄喷","transfer":"按当前鞋型和材质选择主辅色面，不套地貌路径。","confidence":"high"},{"region":"Logo与辅助呼应","observed":"Logo或一块小裁片承担高可视色或明暗对比。","technique":"改色、描边或周围反差","transfer":"保持原Logo几何与识别，纳入同一综合色系。","confidence":"medium"},{"region":"材质与保护区","observed":"参考只证明色彩关系，不能证明材料与附着。","technique":"开放网面低覆盖，实体裁片按材质上色","transfer":"服从当前实鞋材质与全部保护规则。","confidence":"medium"}]')
  ) ELSE design_dna END
WHERE id='ref-v248-mountain-outdoor-forest';
--> statement-breakpoint
UPDATE design_library_entries SET
  name='浪漫繁花｜综合色系与盛放层级参考',
  summary='从原参考保留旧白、粉灰、酒红或深底橙紫绿等综合色彩关系，以一处多色主场、清楚疏密和留白表达浪漫或盛放感；花朵、花瓣和枝叶不是必需图案。',
  composition='中腰或前掌形成一个综合色主场，前后用同色系面积、明暗或少量笔触递减；可完全不使用具象图案。',
  techniques='["分层色块","柔边晕染","油画感点触","喷绘底层"]',
  culture_elements='["浪漫综合色系","盛放感","复古艺术；符号可不用"]',
  updated_at='2026-09-17T16:00:02.000Z',
  design_dna=CASE WHEN json_valid(design_dna) THEN json_set(
    design_dna,
    '$.expression','粉灰、旧白、酒红或多色综合色的主辅面积、柔边层级与呼吸留白',
    '$.logoStrategy','Logo保持清楚并参与综合色彩关系，可作为深浅锚点或留白中心。',
    '$.transferability','先确定浪漫或盛放感主色系，再分配相容辅助色；花朵、花瓣、枝叶、爱心和缎带都不是默认内容，只有符号开关允许且整体确需时才可抽象使用。',
    '$.production','以喷、涂形成综合色层级，可用画或撒补充少量近看质感；开放网面只允许低覆盖。',
    '$.regionStrategies',json('[{"region":"外侧主场","observed":"综合色主场通过面积、明暗、疏密和留白形成盛放感。","technique":"分层色块、柔边晕染、喷绘底层","transfer":"按当前鞋型重新分配主辅色，不强制画花。","confidence":"high"},{"region":"Logo与辅助呼应","observed":"Logo参与深浅或主辅色关系。","technique":"改色、描边或留白反差","transfer":"保持Logo几何与识别，纳入同一色系。","confidence":"medium"},{"region":"材质与保护区","observed":"图形与符号可完全不用。","technique":"材质适配的喷、涂、画、撒","transfer":"服从当前实鞋材质与保护规则。","confidence":"medium"}]')
  ) ELSE design_dna END
WHERE id='ref-v248-romantic-floral';
--> statement-breakpoint
INSERT INTO design_library_entries (id,name,category,source_type,status,summary,emotion,palette,composition,techniques,culture_elements,material_fit,creative_risk,trend_score,source_url,observed_at,created_at,updated_at,design_dna) VALUES (
  'rule-v307-color-first-nonliteral-styles',
  'V3.07 风格综合色系优先与非具象规则',
  'rule','system_rule','active',
  '所有风格先确定一个核心主色系，再根据原鞋主色和认证配色增加相容辅助色、强调色或缓冲色。风格名称不得字面转成固定图案；山系户外不画山峰等高线与地貌，森系不默认画树叶藤蔓，国风不默认画山水书法，浪漫繁花不默认画花朵爱心。符号由构图判断，多数稿可不用；允许时只用一组简单抽象细节。',
  '["综合色彩","整体气质","个性表达"]','["主色系优先","原鞋主色锚定","相容辅助色","少量强调色"]',
  '先综合色系，后唯一构图；符号按构图可选，不以风格名称生成具象物件',
  '["主辅色面积","明暗冷暖","饱和度层级","边界留白","喷画涂撒"]','["非具象风格","可选抽象符号"]',
  '["全部鞋型与手选材质"]',0,0,NULL,'2026-09-17',
  '2026-09-17T16:00:03.000Z','2026-09-17T16:00:03.000Z',NULL
) ON CONFLICT(id) DO UPDATE SET name=excluded.name,status='active',summary=excluded.summary,emotion=excluded.emotion,palette=excluded.palette,composition=excluded.composition,techniques=excluded.techniques,culture_elements=excluded.culture_elements,material_fit=excluded.material_fit,updated_at=excluded.updated_at;
--> statement-breakpoint
PRAGMA optimize;
