UPDATE design_library_entries
SET
  summary = replace(summary, '最多按现有二十八种风格计算', '最多按现有三十六种风格计算'),
  updated_at = '2026-09-10T14:00:00.000Z'
WHERE id = 'rule-v247-style-identity-enforcement';
--> statement-breakpoint
INSERT INTO design_library_entries (id,name,category,source_type,status,summary,emotion,palette,composition,techniques,culture_elements,material_fit,creative_risk,trend_score,source_url,observed_at,created_at,updated_at,design_dna)
VALUES
('ref-v248-dark-tech-iridescent','暗黑机能幻彩｜参考组提炼','historical','user_curated_style_set','active','从暗黑、机能、赛博朋克与幻彩参考中提炼：以黑上黑材质明暗保留大面积暗区，只用一条紫蓝青、酸绿或暗红连续路径建立冷光焦点；粗细线、节点与分区沿鞋帮受力方向组织。所有功能感仅为表面构图，不新增扣件、开孔或结构。','["暗黑","未来","精密"]','["黑与炭灰为大底","紫蓝青连续冷光","酸绿或暗红单点"]','一条连续冷光路径贯穿外侧主裁片，其他区域以低对比暗纹和留白承托','["黑上黑叠层","透明幻彩渐变","路径描边","节点式遮罩"]','[]','["皮革","合成革","织物","TPU视觉表面"]',0.75,0,NULL,'2026-09-10','2026-09-10T14:00:00.000Z','2026-09-10T14:00:00.000Z',NULL),
('ref-v248-wasteland-distress','废土做旧｜参考组提炼','historical','user_curated_style_set','active','从废土、末日、做旧、喷墨与浪漫做旧参考中提炼：沙土、烟灰、锈棕或灰粉形成一处不规则补丁主场，磨蚀集中在裁片边缘、折弯区或单一色域，向前后逐渐减弱。残损只用薄层色差表达，不伪造破洞或结构损坏。','["废土","时间感","克制浪漫"]','["沙土与烟灰","锈棕或旧粉","骨白留白"]','一处高密度风化主场，边缘和折弯区形成方向性褪色，前后保留干净区','["干擦","海绵拍染","斑驳薄喷","边缘褪色"]','[]','["皮革","合成革","帆布","织物；麂皮仅小面积低覆盖"]',0.65,0,NULL,'2026-09-10','2026-09-10T14:00:00.000Z','2026-09-10T14:00:00.000Z',NULL),
('ref-v248-mountain-outdoor-forest','山系森系户外｜参考组提炼','historical','user_curated_style_set','active','从山系、森系、户外与复古硬核山系参考中提炼：地貌纹理、等高路径或树皮苔藓密度沿前掌到后腰连续组织，土色主场配一个冷色或高可视点。类似绳索的线默认只作为表面图形；实体绑带仍须通过高帮、厚底、大纹路和前掌嵌入凹槽四条件。','["探索","自然","耐用"]','["岩灰与土棕","苔绿与森林黑","天空蓝或高可视橙单点"]','沿鞋帮建立一条地貌路径，中腰为主场，鞋头与后腰只作密度递减呼应','["等高线描绘","地表斑驳","柔边地貌渐变","材质分区薄喷"]','[]','["织物","网布薄层","合成革","皮革"]',0.55,0,NULL,'2026-09-10','2026-09-10T14:00:00.000Z','2026-09-10T14:00:00.000Z',NULL),
('ref-v248-graffiti-handdrawn-ink','涂鸦手绘泼墨｜参考组提炼','historical','user_curated_style_set','active','从涂鸦、爱心、趣味符号、手绘仿缝线、喷绘与彩色泼墨参考中提炼：必须先有一处大手势、连续喷绘带或单向墨流，再以少量原创符号和沿缝线条回应；小飞溅只用于收尾。禁止随机文字、现成角色、平均小图标和满鞋贴纸。','["自由","趣味","街头能量"]','["黑白底配高纯度多色","墨黑灰阶配单一彩墨","Tiffany蓝可作连续描边"]','一处大手势或墨流跨越一至两块外侧主裁片，鞋头或后腰用同笔触小范围回声','["手绘轮廓","仿缝线表面描绘","受控泼墨","喷绘叠层"]','["仅原创抽象符号"]','["皮革","合成革","帆布","织物薄层"]',0.8,0,NULL,'2026-09-10','2026-09-10T14:00:00.000Z','2026-09-10T14:00:00.000Z',NULL),
('ref-v248-sweet-y2k-dopamine','甜酷甜美千禧多巴胺｜参考组提炼','historical','user_curated_style_set','active','从甜酷、甜美、快乐系、千禧和多巴胺参考中提炼：甜酷以黑灰压住粉、冰蓝或银色，并让圆润曲线与锋利折线同时出现；甜美与多巴胺用完整粉彩主色区和原白缓冲；千禧增加银灰流线、镜面感高光和偏心速度构图。','["快乐","甜酷","青春未来"]','["黑粉银","奶油白与粉彩","银灰冰蓝粉紫","两至四种快乐色加原白缓冲"]','一个完整亮色主场配两个小范围回声；甜酷必须同时出现软曲线与硬折线','["整片亮色","清楚撞色遮罩","柔边渐变","金属漆视觉高光"]','[]','["皮革","合成革","织物","TPU视觉表面"]',0.7,0,NULL,'2026-09-10','2026-09-10T14:00:00.000Z','2026-09-10T14:00:00.000Z',NULL),
('ref-v248-metallic-gold-silver','金银金属表面｜参考组提炼','historical','user_curated_style_set','active','从金色、银色、电镀银和朋克金色参考中提炼：金属感属于表面喷绘与明暗模拟，不替换材料、不执行真实电镀。选择一至两块完整现有外侧裁片作为金或银主场，以黑、白或炭灰控制面积，并保留原材质纹理、接缝和Logo形态。','["高级","硬朗","未来复古"]','["古金配黑","冷银配白灰","黑金高对比"]','一块完整金属主裁片承担焦点，另一小区域或Logo完整描边形成回声','["金属漆视觉","明暗高光模拟","整片遮罩喷色","哑亮反差"]','[]','["皮革","合成革","TPU视觉表面；织物只做低覆盖金属色"]',0.65,0,NULL,'2026-09-10','2026-09-10T14:00:00.000Z','2026-09-10T14:00:00.000Z',NULL),
('ref-v248-gradient-rainbow-asymmetry','渐变彩虹鸳鸯｜参考组提炼','historical','user_curated_style_set','active','从渐变、多巴胺、梦幻赛博、彩虹撞色和鸳鸯参考中提炼：渐变必须有明确起点、终点和曲面方向；彩虹集中在一条连续带或对应裁片；鸳鸯通过左右鞋互换主辅色或明暗角色，同时保持同一图形语法、Logo策略和前后呼应。','["梦幻","活力","成对关系"]','["紫蓝青梦幻渐变","白底完整彩虹带","左右互换主辅色"]','单向渐变穿过完整主裁片；左右鞋可互换颜色角色但不能成为无关主题','["方向性渐变","彩虹连续带","左右配色互换","透明叠色"]','[]','["皮革","合成革","织物薄层","TPU视觉表面"]',0.75,0,NULL,'2026-09-10','2026-09-10T14:00:00.000Z','2026-09-10T14:00:00.000Z',NULL),
('ref-v248-highstreet-logo','高街Logo主场｜参考组提炼','historical','user_curated_style_set','active','从高街、国风运动扩大Logo、朋克金色和街头撞色参考中提炼：原Logo可等比放大并从原位置扩展到外侧允许区域，配合低重心大块面、粗细对照线带或手绘覆盖建立远距离识别。Logo不能变形、替换、主动删减，也不能进入内侧、鞋舌、鞋口、鞋内或鞋底。','["高街","品牌显眼","强势"]','["黑金","黑白加单一高纯度色","原底配Logo对比描边"]','放大原Logo或强化其背景区作为唯一主焦点，鞋头与后腰只做同语言小回声','["Logo完整描边","等比放大","低重心整片遮罩","局部手绘喷层"]','[]','["所有Logo边界可确认的鞋型；服从外侧保护区"]',0.7,0,NULL,'2026-09-10','2026-09-10T14:00:00.000Z','2026-09-10T14:00:00.000Z',NULL),
('ref-v248-romantic-floral','浪漫繁花｜参考组提炼','historical','user_curated_style_set','active','从做旧浪漫、街头复古繁花和油画彩色参考中提炼：用粉灰、旧白、酒红或多色花瓣感笔触建立一处高密度抽象花群，向鞋头和后腰逐渐减密；深底保留暗区，浅底保留白区。不得复制现成花布、艺术品或把小花平均贴满裁片。','["浪漫","繁盛","复古艺术"]','["旧白粉灰酒红","深底配橙紫绿","浅底配高纯度多色"]','中腰或外侧前掌形成一处繁花主场，前后以同色笔触疏散收尾','["分层手绘","油画感点触","柔边晕染","喷绘底层"]','["原创抽象花瓣与枝叶"]','["皮革","合成革","帆布","织物薄层"]',0.65,0,NULL,'2026-09-10','2026-09-10T14:00:00.000Z','2026-09-10T14:00:00.000Z',NULL)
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
  creative_risk=excluded.creative_risk,
  updated_at=excluded.updated_at;
--> statement-breakpoint
INSERT INTO design_library_entries (id,name,category,source_type,status,summary,emotion,palette,composition,techniques,culture_elements,material_fit,creative_risk,trend_score,source_url,observed_at,created_at,updated_at,design_dna)
VALUES (
  'rule-v248-curated-reference-transfer',
  'V2.48 五十一组原鞋到成品参考提炼规则',
  'rule',
  'system_rule',
  'active',
  '已人工核对用户提供的五十一组“原鞋—设计成品—风格标注”参考。只提炼可复用的主形、覆盖区域、边缘、密度、色彩层级与表面工艺，不复制具体作品、文字、角色、品牌图形或鞋型。新增高街、户外、硬核、幻彩、多巴胺、千禧、浪漫和繁花八种审美风格，总风格池三十六种。金银、电镀观感只转译为表面金属漆与明暗模拟，不换材、不执行真实电镀。参考中出现的包绕线默认转译为表面路径，实体绑带仍须严格通过高帮、厚底、大纹路、前掌嵌入凹槽四条件。参考图若改变鞋底、鞋型、裁片或保护区，只采用视觉关系并舍弃结构变化。',
  '["风格扩充","参考提炼","结构保真"]',
  '[]',
  '按风格先锁定一处主场，再用两个同语言回声形成完整设计；不同风格不可只靠换色区分',
  '["整片主场","路径骨架","方向渐变","受控做旧","金属漆视觉","原创手绘","左右互换"]',
  '[]',
  '["所有完成五视角确认的鞋型；必须按实际裁片、材质与保护区重新落位"]',
  0,
  0,
  NULL,
  '2026-09-10',
  '2026-09-10T14:00:00.000Z',
  '2026-09-10T14:00:00.000Z',
  NULL
)
ON CONFLICT(id) DO UPDATE SET name=excluded.name,status='active',summary=excluded.summary,emotion=excluded.emotion,composition=excluded.composition,techniques=excluded.techniques,material_fit=excluded.material_fit,updated_at=excluded.updated_at;
--> statement-breakpoint
PRAGMA optimize;
