export type DesignStyleTheme = {
  name: string;
  visualLanguage: string;
  paletteDirection: string;
  craftDirection: string;
  forbidden: string;
};

export const designStyleThemes: readonly DesignStyleTheme[] = [
  { name: '甜酷', visualLanguage: '甜感曲线与锋利切角并存，以软硬反差形成主视觉', paletteDirection: '糖果粉、黑、银或高饱和冷色形成强反差', craftDirection: '光泽喷色、硬边遮罩与少量金属感描边', forbidden: '禁止只做粉黑换色，必须同时出现甜美曲线和冷硬结构节奏' },
  { name: '甜美', visualLanguage: '圆润轮廓、轻盈层次与细腻小尺度呼应', paletteDirection: '奶油色、浅粉、淡紫、柔蓝或低对比邻近色', craftDirection: '柔边渐变、细小点绘与轻柔透明叠色', forbidden: '禁止粗重工业符号、脏污做旧和攻击性尖角' },
  { name: '废土', visualLanguage: '风蚀、补丁感分区与不规则残损边缘构成生存感', paletteDirection: '沙土、锈棕、灰绿、煤黑配少量警示色', craftDirection: '干擦、斑驳喷染、仿风化色层；只做表面视觉，不伪造破损', forbidden: '禁止真的破坏鞋体、增加危险尖锐件或把污渍平均铺满' },
  { name: '军旅', visualLanguage: '克制分区、方向标记和耐用秩序体现装备感', paletteDirection: '军绿、卡其、黑、灰与少量识别色', craftDirection: '哑光分色、模板喷绘和规整功能线', forbidden: '禁止复制军徽、部队标识、迷彩制式或增加虚假功能结构' },
  { name: '工装', visualLanguage: '材料分区、加固视觉与清楚车线节奏突出耐用感', paletteDirection: '靛蓝、卡其、棕、炭灰配铜色或橙色强调', craftDirection: '遮罩分色、磨旧边缘和缝线式表面描绘', forbidden: '禁止伪造新增口袋、铆钉、缝片或改变真实接缝' },
  { name: '山系', visualLanguage: '地形层级、户外路径与留白表现轻量探索感', paletteDirection: '岩灰、苔绿、土棕、天空蓝配醒目户外强调色', craftDirection: '等高线、柔边地貌渐变和局部反光感色层', forbidden: '禁止复制户外品牌图形或添加不存在的功能部件' },
  { name: '做旧', visualLanguage: '时间磨蚀、局部褪色和保留区形成真实使用层次', paletteDirection: '褪色原色、烟灰、旧白与低饱和强调色', craftDirection: '干刷、擦染、海绵拍染和受控边缘褪色', forbidden: '禁止覆盖 Logo、接缝和材质纹理，禁止把整鞋处理成均匀脏污' },
  { name: '森系', visualLanguage: '叶脉、林间光影和自然非对称关系形成安静生命感', paletteDirection: '森林绿、苔藓、木棕、雾白与柔和花果色', craftDirection: '植物脉络、低密度喷染和透气留白', forbidden: '禁止直接贴花素材、满版卡通植物或塑料感荧光平涂' },
  { name: '复古油滑风', visualLanguage: '流线轮廓、复古运动比例与光滑色带形成精致怀旧感', paletteDirection: '奶油白、酒红、焦糖、墨绿或复古蓝配亮面强调', craftDirection: '顺滑渐变、细边滚色和漆面感喷层', forbidden: '禁止油污脏感、现代数字故障或堆叠过多装饰' },
  { name: '波西米亚风', visualLanguage: '自由曲线、手工节奏与多层抽象纹样形成漫游感', paletteDirection: '陶土、靛蓝、暖黄、绿松石与自然米色', craftDirection: '手绘线纹、晕染与非文化挪用的原创重复节奏', forbidden: '禁止复制特定民族宗教图腾、服饰纹样或神圣符号' },
  { name: '朋克', visualLanguage: '破格斜线、冲突标记和强烈手势形成反叛张力', paletteDirection: '黑、红、银、荧光绿或高对比无彩色', craftDirection: '喷字感抽象笔触、撕裂式遮罩和金属色描边', forbidden: '禁止新增尖钉链条等危险结构，禁止复制乐队文字和商标' },
  { name: '暗黑', visualLanguage: '深色层次、低照度纹理与隐现轮廓制造压迫和神秘感', paletteDirection: '黑、煤灰、深紫、暗红配少量冷光', craftDirection: '黑上黑叠层、哑光亮光反差和低密度暗纹', forbidden: '禁止纯黑一涂到底，必须有可读层次且不使用血腥内容' },
  { name: '赛博', visualLanguage: '数字断片、发光路径和精密节点形成未来城市感', paletteDirection: '深底配电蓝、紫、洋红、酸性绿或银色', craftDirection: '扫描线、错位遮罩、冷光渐变和节点描边', forbidden: '禁止随机乱码、型号文字、虚假屏幕或改变鞋体结构' },
  { name: '哥特', visualLanguage: '尖拱曲率、纵向秩序和精细暗纹形成庄重戏剧感', paletteDirection: '黑、骨白、酒红、深紫与旧银', craftDirection: '对称线饰、深浅叠色和细密轮廓描绘', forbidden: '禁止直接复制宗教标志、墓碑图像或血腥恐怖内容' },
  { name: '极简主义', visualLanguage: '单一主形、大留白和精确比例建立安静秩序', paletteDirection: '一至两种主色配极少强调色', craftDirection: '干净硬边、单段渐变或材质光泽差异', forbidden: '禁止多符号、满版纹样、零散点缀和逐裁片平均换色' },
  { name: '鸳鸯', visualLanguage: '左右鞋采用不同主色或互补构图，但共享同一视觉语法', paletteDirection: '左右明确异色，强调色彼此交换形成成对关系', craftDirection: '镜像错位、颜色角色互换和同工艺不同落位', forbidden: '禁止把两只鞋做成无关主题；五视图必须维持左右对应关系' },
  { name: '日系', visualLanguage: '克制留白、精细小比例和自然日常感形成耐看层次', paletteDirection: '米白、雾灰、藏蓝、鼠尾草绿或低饱和暖色', craftDirection: '细边分色、柔和材质对比和简洁小面积图形', forbidden: '禁止把日系等同动漫、直接使用日文或复制日本传统纹样' },
  { name: '简约', visualLanguage: '清楚主辅关系和少量连续线面，适合日常穿着', paletteDirection: '基础色配一个明确强调色', craftDirection: '整洁分色、克制描边和局部轻喷', forbidden: '禁止没有设计变化的普通换色，也禁止无层级装饰堆叠' },
  { name: '撞色', visualLanguage: '大面积色块以明度、冷暖或互补关系产生直接冲击', paletteDirection: '两至三种高辨识色建立主辅与强调比例', craftDirection: '硬边遮罩、跨裁片对位与少量过渡缓冲', forbidden: '禁止每块裁片平均一种颜色或只给 Logo 换色' },
  { name: '涂鸦', visualLanguage: '原创自由线条、喷绘节奏和层叠手势形成街头画面', paletteDirection: '高饱和多色或黑白底上的强强调色', craftDirection: '喷绘、马克笔感轮廓、飞溅和受控叠写', forbidden: '禁止复制艺术家作品、现成角色、商标、文字口号或随机乱码' },
  { name: '二次元', visualLanguage: '原创动画感速度、清楚色块和角色化情绪构成视觉叙事', paletteDirection: '明快高纯度主色配清楚阴影色和高光色', craftDirection: '赛璐璐式硬边分层、速度线与原创抽象表情符号', forbidden: '禁止复制任何动漫角色、IP服装、名称或标志' },
  { name: '国风', visualLanguage: '以山水气韵、书画留白和传统色关系进行当代抽象转译', paletteDirection: '墨黑、宣纸白、朱砂、黛青、石绿或赭色', craftDirection: '水墨浓淡、飞白、印色小点和现代几何收束', forbidden: '禁止复制古画、书法文字、朝代纹样或不明含义传统符号' },
  { name: '泼墨', visualLanguage: '大尺度墨色流向、飞白和浓淡爆发形成唯一主势', paletteDirection: '墨黑灰阶配一个高强度彩墨色', craftDirection: '受控泼洒、晕染、干湿边界和留白', forbidden: '禁止平均小喷点、无方向污渍或让墨色覆盖保护区' },
  { name: '机能', visualLanguage: '模块信息、路径节点和视觉加固区形成精确装备感', paletteDirection: '黑灰、军绿、砂色配高可视橙黄或冷光色', craftDirection: '结构描边、功能分区、反光感色层和方向节奏', forbidden: '禁止新增虚假扣具、拉链、绑带、开孔或印刷功能说明' },
  { name: '乳腺癌公益关怀', visualLanguage: '以粉红丝带的抽象曲线、拥抱关系和希望节奏表达支持与关怀', paletteDirection: '粉红、柔白、暖灰配少量坚定深色', craftDirection: '柔和渐变、连续关怀曲线和克制高光描边', forbidden: '禁止病理图像、身体器官图像、戏谑表达、医疗承诺或募捐文字' },
  { name: '街头', visualLanguage: '大尺度手势、城市切片和不对称重心形成鲜明态度', paletteDirection: '黑白基础、球场色或高饱和城市霓虹色', craftDirection: '喷绘、遮罩、粗线和局部磨旧叠层', forbidden: '禁止复制球队、潮牌、艺术家签名或把街头简化为随机文字' },
  { name: '美式', visualLanguage: '复古运动、学院色块或公路动势形成宽松直接的视觉感', paletteDirection: '海军蓝、红、奶油白、森林绿、棕或做旧原色', craftDirection: '宽条带、复古包边、块面喷色与轻磨旧', forbidden: '禁止复制大学、球队、国旗或品牌徽章' },
  { name: '法式', visualLanguage: '优雅比例、克制曲线和精细留白形成轻松高级感', paletteDirection: '黑、象牙白、海军蓝、酒红或低饱和粉色', craftDirection: '细边分色、柔和漆感、少量手绘曲线和材质反差', forbidden: '禁止直接堆砌文字、铁塔等符号或过量华丽装饰' },
] as const;

function shuffled<T>(items: readonly T[], randomIndex: (length: number) => number) {
  const result = [...items];
  for (let end = result.length - 1; end > 0; end--) {
    const raw = randomIndex(end + 1);
    const index = Number.isInteger(raw) ? Math.max(0, Math.min(end, raw)) : 0;
    [result[end], result[index]] = [result[index], result[end]];
  }
  return result;
}

export function buildBatchStylePlan(count: number, randomIndex: (length: number) => number) {
  const total = Math.max(0, Math.floor(count));
  if (!total) return [];

  // Small review batches should expose the breadth of the library immediately.
  // Larger batches may repeat a style, but still keep most of the batch distinct.
  const distinctTarget = total <= 10
    ? total
    : Math.min(designStyleThemes.length, Math.max(8, Math.ceil(total * 0.7)));
  const selected = shuffled(designStyleThemes, randomIndex).slice(0, distinctTarget);
  const result: DesignStyleTheme[] = [];
  while (result.length < total) {
    result.push(...shuffled(selected, randomIndex).slice(0, total - result.length));
  }
  return shuffled(result, randomIndex);
}
