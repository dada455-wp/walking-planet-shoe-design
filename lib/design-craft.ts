import type { DesignCompositionIdentity } from './design-randomization';

export type DesignCraftContract = {
  key: string;
  name: string;
  primaryAction: string;
  supportAction: string;
  forbiddenFallback: string;
  symbolPolicy: string;
};

const craftByComposition: Readonly<Record<string, DesignCraftContract>> = {
  'hero-graphic-canvas': { key: 'coherent-graphic', name: '完整主图形', primaryAction: '用遮罩、手绘或喷笔完成一个轮廓完整、远看可识别的原创主图形；先画整体剪影和内部层级，再处理跨缝对位', supportAction: '只允许一处缩小、裁切或反相回声；所有线面都必须属于同一图形系统', forbiddenFallback: '禁止用斜向乱刷、飞溅点、星芒或几条速度线代替主图形', symbolPolicy: '符号只有在它构成主图形时使用，不额外贴通用小图标' },
  'gesture-spray': { key: 'directed-paint-gesture', name: '定向喷画手势', primaryAction: '用喷、画、涂、撒中的一种建立唯一主手势，明确起点、终点、粗细、干湿和聚散；飞溅只能跟随主势收尾', supportAction: '可用一种不同的低密度颜料动作补充近看层级，但面积不得超过主手势', forbiddenFallback: '禁止多条互不相关的斜刷平均铺开，禁止把星芒当作默认完成标记', symbolPolicy: '默认不加独立符号；若风格确实需要，只允许一个与主手势同方向的原创简符' },
  'panel-architecture': { key: 'masked-panel-blocking', name: '遮罩色面构成', primaryAction: '用涂色或遮罩喷色建立完整大中小色面、套色、包边或非平均切分，边界清楚并服从真实裁片', supportAction: '只用窄边、错位层或一处哑亮反差连接色面', forbiddenFallback: '禁止自动加入泼墨、飞溅、干刷、速度线或星芒；不能逐片平均换色', symbolPolicy: '通常不用符号，设计证据来自色面比例和边界关系' },
  'logo-led-identity': { key: 'logo-carrier-identity', name: 'Logo与承载面设计', primaryAction: '用完整改色、逐字逐条配色、对比描边、受控渐变或哑亮反差设计原有非金属Logo，并同步组织其承载面', supportAction: '在相邻实体面或侧墙建立一个托举Logo的安静色场或边界回声', forbiddenFallback: '禁止远离Logo另画通用泼墨主图，禁止改写文字或新增假Logo', symbolPolicy: 'Logo本身就是识别符号，不再追加星形、徽记或随机文字' },
  'structural-cage-lead': { key: 'segmented-structure-path', name: '结构路径分段上色', primaryAction: '以涂色、遮罩、方向渐变或局部图形把真实骨架组织成连续路径，并让各条带有主次变化', supportAction: '骨架外只建立一个色面或低覆盖网面回声，避免全鞋同节奏', forbiddenFallback: '禁止每根骨架同色描边，禁止用飞溅和斜刷掩盖结构关系', symbolPolicy: '结构路径承担图形作用，默认不增加独立符号' },
  'sidewall-story': { key: 'sidewall-narrative', name: '侧墙连续叙事', primaryAction: '在非接地侧墙上用连续色带、分段节奏、渐变、原创图形或受控点层完成一个横向故事', supportAction: '上方鞋面只保留一处与侧墙同语言的清楚回声', forbiddenFallback: '禁止把上方鞋面和侧墙都画成同样的斜向乱刷或平均喷点', symbolPolicy: '符号必须嵌入侧墙叙事，不作为散落贴纸' },
  'patina-layering': { key: 'patina-rub-layering', name: '擦染做旧叠层', primaryAction: '用擦、涂、干刷或海绵拍染建立底色、磨蚀层与残留层，按受力位置和边缘形成真实不均匀变化', supportAction: '保留一块干净对照区，并以一处旧金属感或深浅反差收束', forbiddenFallback: '禁止泼墨飞溅、星芒、漫画速度线和均匀脏化', symbolPolicy: '默认无符号，时间痕迹和表面层次就是视觉语言' },
  'material-finish-contrast': { key: 'finish-contrast', name: '哑亮与透明表面反差', primaryAction: '用涂层厚薄、透明叠色、珠光/金属视觉、哑光与亮光形成两至三档表面层级，保持原材质纹理', supportAction: '用一处极细边界或微型色面证明层级关系', forbiddenFallback: '禁止用泼墨、飞溅和大笔刷冒充材质反差', symbolPolicy: '默认无独立符号，反射与光泽差就是主视觉' },
  'directional-gradient': { key: 'controlled-gradient', name: '受控方向渐变', primaryAction: '用薄层喷色建立一个有起止、宽度和转折的连续渐变，综合色过渡干净且按真实表面分段对位', supportAction: '只允许一条硬边或一个远端纯色锚点稳定渐变', forbiddenFallback: '禁止叠加飞溅、乱刷、星芒和满鞋综合色', symbolPolicy: '默认无符号，渐变路径本身承担识别' },
  'motif-field': { key: 'stencil-motif-system', name: '模板符号系统', primaryAction: '用画或遮罩制作一个原创简符家族，以大小、旋转、裁切和疏密形成主簇与回声', supportAction: '最多增加一条连接线或一个安静底色面，不能再叠第二套图形语言', forbiddenFallback: '禁止默认使用星星、星芒、闪电或墨迹；禁止平均贴满和复制现成图案', symbolPolicy: '符号必须由本稿风格意义重新生成，并在任务卡中说明形态，不能从通用菜单随手挑选' },
  'fore-rear-dialogue': { key: 'paired-end-dialogue', name: '前后双焦呼应', primaryAction: '用涂色、遮罩、手绘或渐变分别建立鞋头主焦点与外后跟次焦点，两端共享一个形态规则但面积明显不同', supportAction: '中腰最多用一条低密度连接或保持原底留白', forbiddenFallback: '禁止在整个中腰铺斜刷、飞溅或重复小符号来凑完整度', symbolPolicy: '需要符号时仅在两端使用同源的大小变体' },
  'negative-space-cut': { key: 'negative-mask-cut', name: '负形遮罩切片', primaryAction: '先把原鞋底色规划成明确负形，再用硬边涂色、遮罩喷色或错位套色围合和切入', supportAction: '只加一条轮廓边或一个错位色层强化负形', forbiddenFallback: '禁止加入泼墨、飞溅、干刷、星芒或无关符号破坏负形', symbolPolicy: '通常不用符号，负形轮廓就是主图形' },
  'micro-macro-hierarchy': { key: 'macro-field-micro-detail', name: '大场与微细节双层', primaryAction: '先用涂色、遮罩、图形或Logo关系完成一个远看大主场，再用画笔补充同主题的近看细节', supportAction: '微细节集中在一处边缘、Logo邻域或小裁片，尺度至少比主场小四倍', forbiddenFallback: '禁止只有零散小图标、喷点和细线，禁止让细节抢走大主场', symbolPolicy: '符号可作为微层级，但必须从大主场的形态中派生' },
  'minimal-precision': { key: 'precision-finish', name: '精准边界与比例', primaryAction: '用干净涂色、精确遮罩、完整Logo关系或单段表面反差完成克制设计', supportAction: '至多一条细边或一个小比例强调色', forbiddenFallback: '禁止喷点、飞溅、随机笔刷和装饰符号', symbolPolicy: '不使用独立符号' },
};

export function craftContractForComposition(composition: Pick<DesignCompositionIdentity, 'key' | 'baseKey'>) {
  const baseKey = composition.baseKey || composition.key.split('::')[0];
  return craftByComposition[baseKey] || craftByComposition['hero-graphic-canvas'];
}

export function craftContractPrompt(contract: DesignCraftContract) {
  return `主工艺合同=${contract.name}：${contract.primaryAction}。辅助工艺=${contract.supportAction}。图形规则=${contract.symbolPolicy}。禁止回退=${contract.forbiddenFallback}。本稿只能执行这套工艺合同；不得从通用工艺菜单另加笔刷、泼墨、飞溅、星芒、速度线或随机符号。`;
}
