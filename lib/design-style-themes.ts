export type DesignStyleTheme = {
  name: string;
  visualLanguage: string;
  paletteDirection: string;
  craftDirection: string;
  forbidden: string;
};

export type DesignEmergenceAxis = {
  name: string;
  instruction: string;
};

export type StyleMotifSeed = {
  name: string;
  forms: string;
  placement: string;
  forbidden: string;
};

export type PaintApplicationMethod = {
  name: '喷' | '画' | '涂' | '撒';
  instruction: string;
};

export type StyleSymbolDecision = {
  enabled: boolean;
  instruction: string;
};

export function decideOptionalStyleSymbol(
  symbolMode: 'required' | 'optional' | 'none',
  randomIndex: (length: number) => number,
): StyleSymbolDecision {
  if (symbolMode === 'none') {
    return {
      enabled: false,
      instruction: '本稿采用精准极简，不增加独立符号；必须用精确比例、边界、Logo关系与材质反差留下清楚设计证据，不能变成普通换色',
    };
  }
  if (symbolMode === 'optional' && randomIndex(3) === 0) {
    return {
      enabled: false,
      instruction: '本稿不增加独立符号，但指定设计方法中的主图形、路径、色层、Logo或材质反差仍必须完整实现，不能退回单纯改色',
    };
  }
  return {
    enabled: true,
    instruction: symbolMode === 'required'
      ? '本稿必须使用一组原创、容易用颜料完成的图形或符号语言，按大小、疏密、裁切或方向形成主次；它属于指定设计方法的一部分，不能省略成纯色块'
      : '本稿可使用一组原创、容易用颜料完成的图形或符号语言作为主形或近看层级；不得复制品牌、角色、艺术家作品或无意义文字',
  };
}

export const paintApplicationMethods: readonly PaintApplicationMethod[] = [
  { name: '喷', instruction: '用喷枪、喷笔或遮罩形成薄喷、雾化、渐变或硬边色层；网面只能低覆盖局部薄喷，必须保留孔隙和柔软度' },
  { name: '画', instruction: '用颜料笔或画笔完成容易落地的线、点、折角、轮廓和小符号，服从一处主形与清楚留白' },
  { name: '涂', instruction: '在适合上色的皮革、合成革、TPU、塑料或非接地侧墙上做完整色块、刷涂或海绵拍涂，保留原纹理、车线和结构' },
  { name: '撒', instruction: '以受控甩点、滴点或颗粒喷溅形成局部疏密节奏，只落在指定可设计区域，不平均撒满整鞋' },
] as const;

export function choosePaintApplicationPlan(randomIndex: (length: number) => number, allowsColorOnly = false) {
  const rawPrimary = randomIndex(paintApplicationMethods.length);
  const primaryIndex = Number.isInteger(rawPrimary) ? Math.max(0, Math.min(paintApplicationMethods.length - 1, rawPrimary)) : 0;
  const primary = paintApplicationMethods[primaryIndex];
  const withSecondary = !allowsColorOnly || randomIndex(2) === 0;
  if (!withSecondary) return `主方法=${primary.name}：${primary.instruction}；无辅助方法`;
  const secondaryCandidates = paintApplicationMethods.filter(method => method.name !== primary.name);
  const rawSecondary = randomIndex(secondaryCandidates.length);
  const secondaryIndex = Number.isInteger(rawSecondary) ? Math.max(0, Math.min(secondaryCandidates.length - 1, rawSecondary)) : 0;
  const secondary = secondaryCandidates[secondaryIndex];
  return `主方法=${primary.name}：${primary.instruction}；辅助方法=${secondary.name}：${secondary.instruction}`;
}

function craftMethods(value: string) {
  return value.split(/[、；]|(?:以及)|(?:并配合)|(?:与少量)/u).map(item => item.trim()).filter(Boolean);
}

export function chooseSingleSurfaceMethod(
  primary: DesignStyleTheme | undefined,
  supporting: readonly DesignStyleTheme[],
  randomIndex: (length: number) => number,
) {
  const candidates = [primary, ...supporting].filter((item): item is DesignStyleTheme => Boolean(item))
    .flatMap(item => craftMethods(item.craftDirection));
  if (!candidates.length) return '局部遮罩喷色';
  const raw = randomIndex(candidates.length);
  const index = Number.isInteger(raw) ? Math.max(0, Math.min(candidates.length - 1, raw)) : 0;
  return candidates[index];
}

export const designEmergenceAxes: readonly DesignEmergenceAxis[] = [
  { name: '尺度重组', instruction: '从风格种子提取一种核心形态，改变它的尺度与疏密关系，形成新的主次和留白比例' },
  { name: '路径转向', instruction: '从鞋体结构和风格意义中推导一条新的运动路径，让视觉重心沿不同裁片连续转移' },
  { name: '色彩变奏', instruction: '以配色种子为起点，保留综合色彩关系，同时自行推导新的主辅比例、综合色或明暗角色' },
  { name: '表面换位', instruction: '把主视觉放到本鞋最有表现力的实体表面，并让其他可设计区域以不同方式形成回应' },
  { name: '边界生成', instruction: '利用本鞋独有的裁片边界、层叠和材料交界生成新的形状语言，而不是套用既有图案' },
  { name: '意义转译', instruction: '从风格的文化意义提炼一个新的子主题，用构图、色彩关系和节奏表达，不依赖说明文字' },
] as const;

export function pickDesignEmergenceAxis(randomIndex: (length: number) => number) {
  const raw = randomIndex(designEmergenceAxes.length);
  const index = Number.isInteger(raw) ? Math.max(0, Math.min(designEmergenceAxes.length - 1, raw)) : 0;
  return designEmergenceAxes[index];
}

export function designCreationMode(index: number): 'anchored' | 'open' {
  // Three of every five drafts receive permission to make a larger creative
  // leap. The remaining two keep a closer library lineage, but both modes use
  // the independent composition grammar rather than a fixed visual template.
  return [false, true, true, false, true][Math.max(0, Math.floor(index)) % 5]
    ? 'open'
    : 'anchored';
}

export const designStyleThemes: readonly DesignStyleTheme[] = [
  { name: '甜酷', visualLanguage: '甜感曲线与锋利切角并存，以软硬反差形成主视觉', paletteDirection: '糖果粉、黑、银或高饱和冷色形成强反差', craftDirection: '光泽喷色、硬边遮罩与少量金属感描边', forbidden: '禁止只做粉黑换色，必须同时出现甜美曲线和冷硬结构节奏' },
  { name: '甜美', visualLanguage: '圆润轮廓、轻盈层次与细腻小尺度呼应', paletteDirection: '奶油色、浅粉、淡紫、柔蓝或低对比邻近色', craftDirection: '柔边渐变、细小点绘与轻柔透明叠色', forbidden: '禁止粗重工业符号、脏污做旧和攻击性尖角' },
  { name: '废土', visualLanguage: '风蚀、补丁感分区与不规则残损边缘构成生存感', paletteDirection: '沙土、锈棕、灰绿、煤黑配少量警示色', craftDirection: '干擦、斑驳喷染、仿风化色层；只做表面视觉，不伪造破损', forbidden: '禁止真的破坏鞋体、增加危险尖锐件或把污渍平均铺满' },
  { name: '军旅', visualLanguage: '克制分区、方向标记和耐用秩序体现装备感', paletteDirection: '军绿、卡其、黑、灰与少量识别色', craftDirection: '哑光分色、模板喷绘和规整功能线', forbidden: '禁止复制军徽、部队标识、迷彩制式或增加虚假功能结构' },
  { name: '工装', visualLanguage: '材料分区、加固视觉与清楚车线节奏突出耐用感', paletteDirection: '靛蓝、卡其、棕、炭灰配铜色或橙色强调', craftDirection: '遮罩分色、磨旧边缘和缝线式表面描绘', forbidden: '禁止伪造新增口袋、铆钉、缝片或改变真实接缝' },
  { name: '山系', visualLanguage: '以多重自然色的面积层级、轻重平衡、适量留白和一处户外强调色表现轻量探索感；这是配色与整体气质，不是山景图案', paletteDirection: '先从岩灰、苔绿、土棕、沙色、雾蓝或天空蓝中确定一个主色系，再选择二至三种邻近、冷暖对比或高可视强调色形成多色层级', craftDirection: '完整色面、柔和综合色过渡、局部反光色或克制边界处理', forbidden: '禁止画山峰、山脉、等高线、地貌、树林、路径图、户外品牌图形或不存在的功能部件；符号不是山系必需条件' },
  { name: '做旧', visualLanguage: '时间磨蚀、局部褪色和保留区形成真实使用层次', paletteDirection: '褪色原色、烟灰、旧白与低饱和强调色', craftDirection: '干刷、擦染、海绵拍染和受控边缘褪色', forbidden: '禁止遮没或损坏 Logo 识别、接缝和材质纹理；非金属 Logo 可按 Logo 材质规则参与配色；禁止把整鞋处理成均匀脏污' },
  { name: '森系', visualLanguage: '以低至中饱和自然色、柔和明暗、非对称面积和安静留白形成生命感；不依赖植物图案', paletteDirection: '从森林绿、苔藓绿、木棕、雾白或柔和花果色确定一个主色系，再用邻近色和少量暖冷对照丰富层级', craftDirection: '柔边综合色、低密度薄喷、完整色块和透气留白', forbidden: '禁止默认画树木、叶片、叶脉、藤蔓、花朵或森林景观；禁止直接贴花和塑料感荧光平涂，符号只在整体设计确有需要时可选' },
  { name: '复古油滑风', visualLanguage: '流线轮廓、复古运动比例与光滑色带形成精致怀旧感', paletteDirection: '奶油白、酒红、焦糖、墨绿或复古蓝配亮面强调', craftDirection: '顺滑渐变、细边滚色和漆面感喷层', forbidden: '禁止油污脏感、现代数字故障或堆叠过多装饰' },
  { name: '波西米亚风', visualLanguage: '自由曲线、手工节奏与多层抽象纹样形成漫游感', paletteDirection: '陶土、靛蓝、暖黄、绿松石与自然米色', craftDirection: '手绘线纹、晕染与非文化挪用的原创重复节奏', forbidden: '禁止复制特定民族宗教图腾、服饰纹样或神圣符号' },
  { name: '朋克', visualLanguage: '破格斜线、冲突标记和强烈手势形成反叛张力', paletteDirection: '黑、红、银、荧光绿或高对比无彩色', craftDirection: '喷字感抽象笔触、撕裂式遮罩和金属色描边', forbidden: '禁止新增尖钉链条等危险结构，禁止复制乐队文字和商标' },
  { name: '暗黑', visualLanguage: '深色层次、低照度纹理与隐现轮廓制造压迫和神秘感', paletteDirection: '黑、煤灰、深紫、暗红配少量冷光', craftDirection: '黑上黑叠层、哑光亮光反差和低密度暗纹', forbidden: '禁止纯黑一涂到底，必须有可读层次且不使用血腥内容' },
  { name: '赛博', visualLanguage: '数字断片、发光路径和精密节点形成未来城市感', paletteDirection: '深底配电蓝、紫、洋红、酸性绿或银色', craftDirection: '扫描线、错位遮罩、冷光渐变和节点描边', forbidden: '禁止随机乱码、型号文字、虚假屏幕或改变鞋体结构' },
  { name: '哥特', visualLanguage: '细长曲线、锐柔对照、垂坠节奏、局部对称与精细装饰形成暗浪漫、戏剧化或冷艳气质；不等于教堂建筑或固定图案，图形只从点、短线、断线、缺口弧、折角、交叉节点和简单色块边框中抽象组合', paletteDirection: '颜色不固定：从原鞋主色和综合色系出发，可使用深色、浅色、粉彩、自然色、珠宝色、金属色或高纯度强调色，只需保持清楚层级与哥特形态气质', craftDirection: '用喷、画、涂、撒中的一种主方法和至多一种辅助方法完成简洁抽象符号、细边或哑亮反差', forbidden: '禁止画教堂、花朵花苞、叶片藤蔓、荆棘、翅膀羽毛、泪滴缎带链节、火焰月牙、镜框钥匙孔、宝石切面、宗教标志、墓碑或血腥内容；禁止把哥特固定为黑红紫银，也禁止复杂写实手绘和符号堆积' },
  { name: '极简主义', visualLanguage: '单一主形、大留白和精确比例建立安静秩序', paletteDirection: '一至两种主色配极少强调色', craftDirection: '干净硬边、单段渐变或材质光泽差异', forbidden: '禁止多符号、满版纹样、零散点缀和逐裁片平均换色' },
  { name: '鸳鸯', visualLanguage: '左右鞋采用不同主色或互补构图，但共享同一视觉语法', paletteDirection: '左右明确异色，强调色彼此交换形成成对关系', craftDirection: '镜像错位、颜色角色互换和同工艺不同落位', forbidden: '禁止把两只鞋做成无关主题；五视图必须维持左右对应关系' },
  { name: '日系', visualLanguage: '克制留白、精细小比例和自然日常感形成耐看层次', paletteDirection: '米白、雾灰、藏蓝、鼠尾草绿或低饱和暖色', craftDirection: '细边分色、柔和材质对比和简洁小面积图形', forbidden: '禁止把日系等同动漫、直接使用日文或复制日本传统纹样' },
  { name: '简约', visualLanguage: '清楚主辅关系和少量连续线面，适合日常穿着', paletteDirection: '基础色配一个明确强调色', craftDirection: '整洁分色、克制描边和局部轻喷', forbidden: '禁止没有设计变化的普通换色，也禁止无层级装饰堆叠' },
  { name: '撞色', visualLanguage: '大面积色块以明度、冷暖或互补关系产生直接冲击', paletteDirection: '两至三种高辨识色建立主辅与强调比例', craftDirection: '硬边遮罩、跨裁片对位与少量过渡缓冲', forbidden: '禁止每块裁片平均一种颜色或只给 Logo 换色' },
  { name: '涂鸦', visualLanguage: '原创自由线条、喷绘节奏和层叠手势形成街头画面', paletteDirection: '高饱和多色或黑白底上的强强调色', craftDirection: '喷绘、马克笔感轮廓、飞溅和受控叠写', forbidden: '禁止复制艺术家作品、现成角色、商标、文字口号或随机乱码' },
  { name: '二次元', visualLanguage: '原创动画感速度、清楚色块和角色化情绪构成视觉叙事', paletteDirection: '明快高纯度主色配清楚阴影色和高光色', craftDirection: '赛璐璐式硬边分层、速度线与原创抽象表情符号', forbidden: '禁止复制任何动漫角色、IP服装、名称或标志' },
  { name: '国风', visualLanguage: '以传统色的浓淡层级、虚实留白、克制节奏和当代比例表达东方气质；不要求山水、书法或传统纹样', paletteDirection: '从墨黑、宣纸白、朱砂、黛青、石绿或赭色确定主色系，再以一至两种传统综合色建立浓淡、冷暖或明度关系', craftDirection: '浓淡喷涂、飞白质感、完整色面、少量现代几何收束', forbidden: '禁止默认画山水、云纹、书法、印章、朝代纹样或不明含义传统符号；图形可完全不用' },
  { name: '泼墨', visualLanguage: '大尺度墨色流向、飞白和浓淡爆发形成唯一主势', paletteDirection: '墨黑灰阶配一个高强度彩墨色', craftDirection: '受控泼洒、晕染、干湿边界和留白', forbidden: '禁止平均小喷点、无方向污渍或让墨色覆盖保护区' },
  { name: '机能', visualLanguage: '模块信息、路径节点和视觉加固区形成精确装备感', paletteDirection: '黑灰、军绿、砂色配高可视橙黄或冷光色', craftDirection: '结构描边、功能分区、反光感色层和方向节奏', forbidden: '禁止新增虚假扣具、拉链、绑带、开孔或印刷功能说明' },
  { name: '乳腺癌公益关怀', visualLanguage: '以柔和但坚定的粉色层级、拥抱式面积关系和希望感留白表达支持与关怀；丝带符号不是必选项', paletteDirection: '从粉红、柔白、暖灰中确定主色系，并用少量坚定深色或明亮强调色稳定重心', craftDirection: '柔和渐变、完整粉色层级、克制高光描边或可选的简单关怀曲线', forbidden: '禁止强制画粉红丝带，也禁止病理图像、身体器官图像、戏谑表达、医疗承诺或募捐文字' },
  { name: '街头', visualLanguage: '大尺度手势、城市切片和不对称重心形成鲜明态度', paletteDirection: '黑白基础、球场色或高饱和城市霓虹色', craftDirection: '喷绘、遮罩、粗线和局部磨旧叠层', forbidden: '禁止复制球队、潮牌、艺术家签名或把街头简化为随机文字' },
  { name: '美式', visualLanguage: '复古运动、学院色块或公路动势形成宽松直接的视觉感', paletteDirection: '海军蓝、红、奶油白、森林绿、棕或做旧原色', craftDirection: '宽条带、复古包边、块面喷色与轻磨旧', forbidden: '禁止复制大学、球队、国旗或品牌徽章' },
  { name: '法式', visualLanguage: '优雅比例、克制曲线和精细留白形成轻松高级感', paletteDirection: '黑、象牙白、海军蓝、酒红或低饱和粉色', craftDirection: '细边分色、柔和漆感、少量手绘曲线和材质反差', forbidden: '禁止直接堆砌文字、铁塔等符号或过量华丽装饰' },
  { name: '高街', visualLanguage: '大尺度品牌主形、低重心横向切分与少量强势细节形成秀场街头感', paletteDirection: '黑白灰主底配金属色、荧光色或单一高纯度强调色', craftDirection: '整片遮罩、放大 Logo、粗细对照线带和局部手绘喷层', forbidden: '禁止把高街简化为全黑或堆叠无关奢侈符号' },
  { name: '户外', visualLanguage: '以耐脏自然综合色、清楚面积分区、适量高可视色和原结构节奏形成实用探索感；不依赖地貌图案', paletteDirection: '从岩灰、沙色、苔绿、棕或黑确定主色系，再加入一至两种邻近自然色和一个小面积高可视强调色', craftDirection: '完整色块、材质分区薄喷、局部高可视描边和受控斑驳', forbidden: '禁止默认画山峰、等高线、地貌、指南针或路径图；禁止新增虚假扣具、绳索或改变鞋底功能结构' },
  { name: '硬核', visualLanguage: '高对比粗线、压迫性大块面和紧凑重心形成强力量感', paletteDirection: '黑、炭灰、骨白配锈红、古金或单一冷光色', craftDirection: '硬边遮罩、粗重轮廓、受控擦痕和金属感局部', forbidden: '禁止增加尖锐危险部件，也禁止用普通黑红换色代替力量构图' },
  { name: '幻彩', visualLanguage: '随曲面移动的多色光带与深底留白形成流动光学层次', paletteDirection: '黑或深灰底配紫、蓝、青、洋红的连续变彩', craftDirection: '透明叠色、虹彩渐变、局部高光和柔硬边交替', forbidden: '禁止平均彩虹铺满整鞋或把幻彩做成无层次的多色块' },
  { name: '多巴胺', visualLanguage: '高纯度快乐色以大块主色和小面积跳色建立直接情绪', paletteDirection: '粉、橙、黄、蓝、绿中选二至四种，以白或黑缓冲', craftDirection: '整片亮色、清楚撞色边界和少量圆润图形呼应', forbidden: '禁止所有裁片平均分色或用低饱和灰调削弱快乐主轴' },
  { name: '千禧', visualLanguage: '流线切片、数字时代光泽和偏心小图形形成 Y2K 速度感', paletteDirection: '银灰、冰蓝、粉、紫、黑白与酸性色点缀', craftDirection: '金属漆感、细锐线条、镜面高光和局部透明渐变', forbidden: '禁止复制年代品牌、随机英文和不存在的塑料结构' },
  { name: '浪漫', visualLanguage: '柔和综合色、轻重曲线、呼吸留白与细腻光泽形成抒情层次；浪漫不等于必须画花', paletteDirection: '从旧白、粉、酒红、淡紫、雾蓝或低饱和暖灰确定主色系，再增加一至两种邻近或柔和对比色', craftDirection: '柔边晕染、轻做旧、完整柔色面、可选手绘曲线和局部半透明叠色', forbidden: '禁止默认画花朵、爱心或缎带，禁止满版甜腻贴花、复制花卉素材或破坏 Logo 识别' },
  { name: '繁花', visualLanguage: '以多色盛放感、综合色层级、疏密变化和明暗对照形成丰富主场；风格名称不等于必须画花瓣与枝叶', paletteDirection: '深底可配酒红、橙、紫、绿，浅底可配高纯度多色；先确定一个主综合色，再加入二至三种有主次的协调色', craftDirection: '分层色块、油画感点触、喷绘底层和清楚留白边界；具象花形仅在符号开关允许时可选', forbidden: '禁止默认生成花朵、花瓣、枝叶或现成花布，也禁止把小图案平均贴满所有裁片' },
  { name: '亚文化', visualLanguage: 'DIY 拼贴、错位层级、手工痕迹与不服从常规的重心表达群体身份', paletteDirection: '黑白基础配一至两种冲突强调色，或旧材料色配俱乐部霓虹', craftDirection: '撕贴感遮罩、手工边缘、补丁式色层和原创徽记', forbidden: '禁止复制具体社群标识、政治口号、乐队图案或把亚文化简化为随机贴纸' },
  { name: '丧系', visualLanguage: '低重心、停顿、缺口和大片安静留白表达疲惫、疏离与自我接纳', paletteDirection: '煤灰、雾蓝、旧白、灰紫或低饱和冷绿配一个微弱亮点', craftDirection: '擦除边缘、下坠线、未闭合轮廓和低覆盖雾化', forbidden: '禁止血腥、自伤、死亡煽动、悲情文字或把整鞋直接涂灰' },
  { name: '工业', visualLanguage: '模块栅格、警示分区、装配顺序与材料编号感形成理性制造秩序', paletteDirection: '钢灰、炭黑、旧白配安全黄、氧化橙或冷蓝', craftDirection: '硬边模块、表面铆点视觉、校准线和磨砂金属色层', forbidden: '禁止新增真实铆钉、金属板、机械结构、虚假功能文字或改变鞋体结构' },
  { name: '重金属', visualLanguage: '尖锐放射、厚重暗面、舞台徽记和强明暗冲突形成力量与归属感', paletteDirection: '黑、炭灰、旧银、骨白配暗红、古金或锈橙', craftDirection: '金属色干刷、尖拱轮廓、放射切角和原创暗纹徽记', forbidden: '禁止复制乐队 Logo、专辑封面、宗教标记、血腥图像或增加尖钉链条' },
] as const;

const compatibleStyleGroups: readonly (readonly string[])[] = [
  ['甜美', '浪漫', '法式', '森系', '日系', '波西米亚风', '繁花', '极简主义', '简约', '乳腺癌公益关怀'],
  ['朋克', '暗黑', '哥特', '重金属', '硬核', '亚文化', '丧系', '做旧', '废土'],
  ['军旅', '工装', '山系', '户外', '机能', '工业', '废土', '做旧'],
  ['街头', '高街', '涂鸦', '赛博', '千禧', '幻彩', '多巴胺', '撞色', '二次元', '朋克'],
  ['国风', '泼墨', '做旧', '复古油滑风', '美式', '法式', '日系', '波西米亚风'],
  ['甜酷', '甜美', '多巴胺', '二次元', '幻彩', '鸳鸯', '撞色', '街头'],
  ['哥特', '浪漫', '繁花', '森系', '法式', '甜酷', '做旧', '朋克', '暗黑', '重金属'],
] as const;

function compatibleSupportingStyles(primary: DesignStyleTheme) {
  const names = new Set(compatibleStyleGroups.filter(group => group.includes(primary.name)).flat());
  return designStyleThemes.filter(style => style.name !== primary.name && names.has(style.name));
}

export function styleNamesAreCompatible(left: string, right: string) {
  return compatibleStyleGroups.some(group => group.includes(left) && group.includes(right));
}

export function buildBatchSupportingStylePlan(
  primaryStyles: readonly DesignStyleTheme[],
  randomIndex: (length: number) => number,
) {
  const usage = new Map<string, number>();
  const supportingCountPlan: number[] = [];
  while (supportingCountPlan.length < primaryStyles.length) {
    // One shuffled cycle exposes totals of three and four styles. The next
    // cycle is reshuffled again so fusion depth does not follow a fixed slot.
    supportingCountPlan.push(...shuffled([2, 3], randomIndex));
  }
  return primaryStyles.map((primary, primaryIndex) => {
    const wanted = Math.max(2, Math.min(3, supportingCountPlan[primaryIndex] || 2));
    const eligibleGroups = compatibleStyleGroups.filter(group => group.includes(primary.name) && group.length > wanted);
    const selectedGroup = shuffled(eligibleGroups, randomIndex)
      .sort((left, right) => {
        const leftUse = left.reduce((sum, name) => sum + (usage.get(name) || 0), 0);
        const rightUse = right.reduce((sum, name) => sum + (usage.get(name) || 0), 0);
        return leftUse - rightUse;
      })[0];
    const groupNames = new Set(selectedGroup || []);
    const candidates = shuffled(compatibleSupportingStyles(primary).filter(style => groupNames.has(style.name)), randomIndex)
      .sort((left, right) => (usage.get(left.name) || 0) - (usage.get(right.name) || 0));
    const selected: DesignStyleTheme[] = [];
    for (const candidate of candidates) {
      if (selected.every(style => styleNamesAreCompatible(candidate.name, style.name))) selected.push(candidate);
      if (selected.length === wanted) break;
    }
    selected.forEach(style => usage.set(style.name, (usage.get(style.name) || 0) + 1));
    return selected;
  });
}

export type StyleExpressionDna = {
  meaning: string;
  fixedForms: string;
  symbolRule: string;
};

export const styleExpressionDnaLibrary: Readonly<Record<string, StyleExpressionDna>> = {
  涂鸦: { meaning: '城市中的个人署名、自由占位与手势能量', fixedForms: '一处主导性的原创书写手势、粗细变化轮廓、受控滴落、箭头式方向与层叠覆盖关系', symbolRule: '可用原创抽象字形、气泡轮廓、星芒或方向箭头；禁止可读口号、艺术家签名和现成角色' },
  亚文化: { meaning: '以 DIY 和非主流审美表达群体归属与个人差异', fixedForms: '错位拼贴、补丁式色层、暴露手工边缘、徽章式小焦点和不对称重心', symbolRule: '可用原创别针轮廓、胶带切片、断裂环或自创徽记；禁止具体社群、政治、乐队与品牌标志' },
  丧系: { meaning: '表达疲惫、疏离、停顿和温和的自我接纳', fixedForms: '低重心水平带、下坠曲线、被擦除的边缘、未闭合轮廓与大面积安静留白', symbolRule: '符号可选；只用原创雨线、缺口圆、微弱星点或下弧，不出现自伤、血腥、死亡和悲情文字' },
  日系: { meaning: '在日常、克制与细节关怀中建立耐看和个人选择', fixedForms: '非对称小比例、充足留白、精确边界，以及侘寂旧感或轻盈可爱二选一的清楚分支', symbolRule: '可用原创季节点、圆日、微小花瓣或生活器物抽象轮廓；禁止直接使用日文、家纹、神社或传统纹样' },
  美式: { meaning: '表达直接、自信、运动归属和公路式自由', fixedForms: '宽幅运动条带、学院式大块比例、号码牌式轮廓或沿鞋身前进的公路线势', symbolRule: '可用原创盾形、弧形字章轮廓、速度星或道路标记；禁止国旗、大学、球队、车标和可读品牌文字' },
  街头: { meaning: '强调被看见、个人态度、城市移动和穿搭身份', fixedForms: '大尺度单一手势、不对称低重心、城市切片、层叠遮罩和前后呼应的小标记', symbolRule: '可用原创箭头、路线、贴纸边框或抽象城市徽记；禁止潮牌、球队、艺术家签名和随机乱码' },
  工业: { meaning: '把制造、秩序、耐用和机械节奏转成表面视觉', fixedForms: '模块栅格、警示斜区、校准线、装配节点和材料表面之间的哑亮反差', symbolRule: '可用原创警示框、刻度、连接节点和非语义编号感短杠；禁止虚假功能说明、真实新增五金和机械结构' },
  重金属: { meaning: '表达力量、反叛、舞台存在感和音乐群体归属', fixedForms: '尖锐放射、厚重暗色主场、尖拱曲率、金属旧化高光与徽记式中心', symbolRule: '可用原创闪电折角、放射星芒、抽象翼形或荆棘节奏；禁止乐队 Logo、专辑图案、宗教符号、血腥内容和危险实体件' },
  哥特: { meaning: '以暗浪漫、精致克制、脆弱与力量并存的气质表达个人审美，不依赖具象物件或固定颜色', fixedForms: '细长曲线、尖柔对照、垂坠节奏、局部对称、密与疏的装饰层级；可向浪漫、朋克、甜酷或未来方向转译', symbolRule: '符号完全可选；需要时只选一个容易用颜料完成的抽象家族：点阵颗粒、短线断线、缺口圆弧、折角三角、交叉连接节点或简单色块边框。禁止花叶藤蔓、荆棘、翅膀羽毛、泪滴缎带链节、火焰月牙、镜框钥匙孔、宝石、星星、十字、教堂、彩窗、墓碑和宗教标志，也禁止复杂写实手绘与多组符号堆叠。' },
};

export function styleExpressionDna(styleName: string) {
  return styleExpressionDnaLibrary[styleName];
}

export const gothicMotifLibrary: readonly StyleMotifSeed[] = [
  { name: '点阵与颗粒', forms: '大小不同的圆点、短点列、稀疏颗粒或由密到疏的点阵', placement: '只在一个焦点或主形末端形成疏密变化，保留大片干净区域', forbidden: '不平均撒满整鞋，不组成花朵、眼睛、星座或可识别物件' },
  { name: '短线与断线', forms: '粗细变化短杠、断续线、平行错位线或一组节奏刻痕', placement: '沿一个原裁片方向或主形走势排列，在接缝前收束', forbidden: '不写文字、不形成植物枝条或机械刻度说明' },
  { name: '缺口圆弧', forms: '半圆弧、断环、双层缺口弧或不闭合的弧线片段', placement: '作为一个次级焦点或 Logo 外围的留白呼应', forbidden: '不组成月牙、眼睛、镜框、光环或宗教图形' },
  { name: '折角与三角', forms: '开放三角、单折角、连续锯齿或方向一致的尖柔转折', placement: '集中在一条结构边或一个小尺度节奏区，不与主构图争抢', forbidden: '不组成翅膀、火焰、山峰、箭头文字或危险标志' },
  { name: '交叉与连接节点', forms: 'X、T、Y形简化交点、两点一线或少量连接节点', placement: '用于主形终点、转折处或近看细节，节点数量保持克制', forbidden: '不组成十字宗教符号、电路图、链条或虚假功能标记' },
  { name: '色块与边框', forms: '小型实心块、开口方框、窄边带或不闭合的简单外框', placement: '落在一个完整可设计裁片内，或用来衬托非金属 Logo', forbidden: '不组成镜框、宝石、家徽、建筑窗形或满版方格' },
] as const;

export function pickOptionalGothicMotif(
  activeStyleNames: readonly string[],
  randomIndex: (length: number) => number,
) {
  if (!activeStyleNames.includes('哥特')) return undefined;
  // One third of eligible Gothic drafts intentionally use no added motif so the
  // style can be carried by silhouette, rhythm, proportion and surface contrast.
  if (randomIndex(3) === 0) return undefined;
  const raw = randomIndex(gothicMotifLibrary.length);
  const index = Number.isInteger(raw) ? Math.max(0, Math.min(gothicMotifLibrary.length - 1, raw)) : 0;
  return gothicMotifLibrary[index];
}

const curatedStyleReferenceDna: Readonly<Record<string, string>> = {
  暗黑: '参考组显示有效暗黑不是纯黑平涂：以黑上黑材质明暗为大底，只在一条路径、Logo轮廓或局部擦痕使用骨白、暗红或旧银建立可读层级。',
  机能: '参考组常以鞋帮受力方向为骨架，将粗细线、节点和分区集中在一条主路径；只能做表面视觉，不能新增扣件、开孔或功能结构。',
  赛博: '参考组以深底承托紫蓝、青绿或洋红冷光路径，发光色应集中成连续回路并留出大片暗区，不能退化为随机霓虹换色。',
  做旧: '参考组的磨蚀集中在裁片边缘、折弯区或单一主色域，保留原材料纹理和干净留白；禁止均匀撒脏和伪造真实破损。',
  废土: '参考组以沙土、烟灰、锈棕和灰粉形成不规则补丁式层级，一块残损感主场配少量路径呼应；所有残损只用表面色层表达。',
  山系: '参考组把地貌纹理或等高路径沿前掌至后腰延伸，土色主场配一处冷色或高可视点，不能仅把鞋换成棕绿色。',
  森系: '参考组使用苔藓、树皮和暗绿的局部密度变化，前后形成同一自然纹理节奏，中腰保留呼吸区。',
  涂鸦: '参考组以一处大手势或连续喷绘带作为主场，再用少量原创符号回应；不能用平均小图标、随机文字或满鞋贴纸代替构图。',
  朋克: '新增同鞋定制对照显示，高层级朋克设计先建立远看身份，再安排近看巧思：可用黑底与完整金色包围、统一金色鞋带形成炫耀焦点，并以少量原创微型符号和原 Logo 高反差收尾；也可用黑白横向手绘主势、叶片或翼形微型回声和白鞋带形成独一性。只借大小层级和联动关系，不复制参考中的品牌花纹、文字或鞋底装饰。',
  国风: '参考组显示可把水墨浓淡、飞白和金色小点沿运动鞋结构现代化分段，Logo保持原形并可用对比色突出。',
  甜酷: '参考组以黑或灰压住大面积粉色、冰蓝或银色，圆润甜感曲线与锋利折线必须同时出现，形成明显软硬冲突。',
  甜美: '参考组使用奶油白和粉彩作为整片主色，以圆润色带、轻柔渐变或稀疏趣味图形建立快乐感，保留足够白地。',
  撞色: '参考组以两个完整大色区承担主辅关系，并用中性色隔开；彩虹只沿一条连续带或一组对应部位出现，禁止逐裁片平均上色。',
  鸳鸯: '参考组的左右鞋互换主辅色或明暗角色，同时保持相同图形语法、Logo策略和前后呼应，不能成为两双无关鞋。',
  二次元: '参考组以清楚外轮廓、速度线和少量高纯色块表达动画感，使用原创抽象图形，不复制角色、服装或文字。',
  泼墨: '参考组以单一方向的大尺度泼洒或油画色流覆盖一至两块主裁片，细小飞溅只作收尾，不能平均撒点。',
  街头: '参考组强调一条横贯外侧的大手势、喷绘层或繁花主场，并在鞋头或后跟做同语言回声；不是随机文字集合。',
  极简主义: '参考组以原鞋大面积留白、一条精确描边或一个低对比完整色区完成设计，细节数量少但比例必须明确。',
  高街: '参考组常用放大但不变形的原 Logo、低重心大块面和手绘覆盖建立远距离识别；Logo不能跨入保护区。',
  户外: '参考组把地貌、路径和材料分区组织成连续鞋帮骨架；看似绳索的线条默认仅为表面图形，只有绑带四条件全通过才可实体包绕。',
  硬核: '参考组以黑灰大底、粗重对角骨架和古金或骨白的小面积断点形成力量，必须保留鞋型与原有结构。',
  幻彩: '参考组在暗底上保留大片黑区，以一条紫蓝青变彩路径穿过可设计裁片，色带宽度和亮度随曲面变化。',
  多巴胺: '参考组将两至四种快乐色集中为大面积主辅区，再用原白缓冲；图形可活泼但不能遮盖 Logo 或变成满版贴纸。',
  千禧: '参考组使用银灰、粉紫或冰蓝的流线切片与镜面感高光，形成偏心速度构图，避免随机字母和伪结构。',
  浪漫: '参考组把粉灰、旧白或酒红的柔边晕染集中在一块主场，以少量花瓣感笔触向前后变疏。',
  繁花: '参考组以一处高密度抽象花群作为主视觉，向鞋头和后腰逐渐减密；深底需保留暗区，浅底需保留白区。',
};

export function styleReferenceDna(styleName: string) {
  return curatedStyleReferenceDna[styleName] || '';
}

function shuffled<T>(items: readonly T[], randomIndex: (length: number) => number) {
  const result = [...items];
  for (let end = result.length - 1; end > 0; end--) {
    const raw = randomIndex(end + 1);
    const index = Number.isInteger(raw) ? Math.max(0, Math.min(end, raw)) : 0;
    [result[end], result[index]] = [result[index], result[end]];
  }
  return result;
}

export function buildBatchStylePlan(
  count: number,
  randomIndex: (length: number) => number,
  excludedStyleNames: ReadonlySet<string> = new Set(),
) {
  const total = Math.max(0, Math.floor(count));
  if (!total) return [];

  // Small review batches should expose the breadth of the library immediately.
  // Larger batches may repeat a style, but still keep most of the batch distinct.
  const distinctTarget = total <= 10
    ? total
    : Math.min(designStyleThemes.length, Math.max(8, Math.ceil(total * 0.7)));
  const unused = designStyleThemes.filter(theme => !excludedStyleNames.has(theme.name));
  const alreadyUsed = designStyleThemes.filter(theme => excludedStyleNames.has(theme.name));
  const selectionPool = unused.length >= distinctTarget
    ? unused
    : [...unused, ...shuffled(alreadyUsed, randomIndex)];
  const selected = shuffled(selectionPool, randomIndex).slice(0, distinctTarget);
  const result: DesignStyleTheme[] = [];
  while (result.length < total) {
    result.push(...shuffled(selected, randomIndex).slice(0, total - result.length));
  }
  return shuffled(result, randomIndex);
}
