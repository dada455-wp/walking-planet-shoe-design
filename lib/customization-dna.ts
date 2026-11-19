export type CustomizationDna = {
  name: string;
  consumerDesire: string;
  heroMove: string;
  closeDetails: string;
  brandMove: string;
  coherence: string;
  forbidden: string;
};

export const customizationDnaLibrary: readonly CustomizationDna[] = [
  {
    name: '黑金炫耀焦点',
    consumerDesire: '远看就能看出价值感和定制身份，适合希望鞋款更显眼、更有高级感的消费者',
    heroMove: '以黑色为稳定底，在一个完整皮革主片或前后包围关系上使用醒目金属金色，形成清楚的大面积焦点',
    closeDetails: '在同一允许区域加入一至三个原创小花形、星芒或铆钉感平面符号；普通鞋带可整条染色或换成同规格金色新鞋带，任何快速鞋带都保持原样',
    brandMove: '原 Logo 不改形，可用更粗但不侵入字形的对比外描边、金属色表面或高反差背景增强识别',
    coherence: '金色主形、鞋带、小符号与 Logo 对比必须使用同一金属色温和边缘语言，细节服务主焦点',
    forbidden: '禁止复制参考图中的品牌花纹、英文句子或商标；禁止把金色平均涂满所有裁片',
  },
  {
    name: '黑白手势身份',
    consumerDesire: '用强烈手作感表达独一无二，适合希望同款鞋看起来完全不像量产配色的消费者',
    heroMove: '在一个允许的外侧主区域建立一条有方向、有粗细和收尾的黑白手绘或喷绘主势',
    closeDetails: '在主势附近安排一至三个原创叶片、翼形、环形或小型记号，并让普通鞋带通过整条染色或换新统一选择黑或白；任何快速鞋带都保持原样',
    brandMove: '原 Logo 保持原样和位置，通过周围留白、反差底色或克制粗描边使其成为可发现的身份点',
    coherence: '主笔触、小符号、鞋带与外后跟可见延续共享同一黑白比例和手势方向',
    forbidden: '禁止复制参考图中的品牌字样、花纹或文字；禁止把手绘变成没有方向的平均涂抹',
  },
  {
    name: '品牌高识别主场',
    consumerDesire: '让品牌身份更醒目，满足消费者希望别人一眼认出鞋款与定制差异的需求',
    heroMove: '围绕原 Logo 所在完整裁片建立强反差主色面或留白框架，让品牌成为远看焦点',
    closeDetails: '在 Logo 邻近允许区域加入一至两个与其外轮廓方向呼应的原创小符号或短色块',
    brandMove: '原 Logo 可保持尺寸或按既有规则等比放大；小 Logo 可加粗外描边，但字形、比例、方向和组成绝不改变',
    coherence: '背景色面、描边和小符号共同把视线导向同一个原 Logo，不建立第二个竞争焦点',
    forbidden: '禁止复制其他品牌符号、增加假 Logo、改写字母或让装饰遮住原 Logo',
  },
  {
    name: '原色翻新反差',
    consumerDesire: '直接改善消费者不满意的原鞋颜色，同时保留原鞋本身的优点和识别度',
    heroMove: '选出最影响观感的一块原色主片，使用与原鞋明暗、冷暖或饱和度反差明显的新色完整翻新',
    closeDetails: '在同一主片内加入一条克制边缘变化或一至两个原创微型符号，周围大面积保持原样',
    brandMove: '原 Logo 用新主色的对比色描边或背景衬托，禁止改变 Logo 内容',
    coherence: '用新主片与原色留白的比例建立整体感，小细节只证明这是有意定制而非普通换色',
    forbidden: '禁止逐片平均换色、只有色卡差异、没有主焦点或把所有原色全部消除',
  },
  {
    name: '近看发现彩蛋',
    consumerDesire: '让消费者在社交和近距离观看时不断发现细节，形成专属感和谈资',
    heroMove: '用一个清楚但不过量的完整色面、渐变或大尺度主形确定远看轮廓',
    closeDetails: '在同一故事下布置二至四个原创微型符号，采用主符号、缩小、裁切和疏密变化，避免平均贴满',
    brandMove: '原 Logo 作为其中一个身份节点，以对比描边或留白保持显眼，但不与小符号混成新商标',
    coherence: '所有彩蛋共享一种几何母形、线宽或色彩，只在允许外侧区域形成有顺序的发现路径',
    forbidden: '禁止随机数字、日期、乱码、无意义小贴纸、现成 IP 或其他品牌花纹',
  },
  {
    name: '鞋带联动亮点',
    consumerDesire: '通过穿着时最容易被看到的鞋带和鞋面关系提升精致度与个性',
    heroMove: '选择外侧中腰、后腰或鞋帮作为主设计，让普通鞋带通过整条离鞋染色或整条换新使用同一强调色；鞋头只作辅助，任何快速鞋带都保持上传原样',
    closeDetails: '在鞋眼附近加入一至三个小型节奏点、短描边或原创符号，保持真实鞋眼和穿带路线',
    brandMove: '原 Logo 可使用与鞋带同色的完整描边或与鞋带形成冷暖反差',
    coherence: '鞋带、鞋眼细节与主色面形成稳定三角关系，其他区域可完全保留原样',
    forbidden: '禁止局部染色普通鞋带或让鞋带悬空；新增鞋眼只按明确授权动作设置并须落在适合承力的闭合鞋面上，双鞋带共用原孔时不得打新孔；任何快速鞋带禁止改色、替换、改变锁扣或画成普通扁鞋带',
  },
  {
    name: '单片艺术展台',
    consumerDesire: '把一块鞋面变成个人艺术表达，让同款鞋拥有明确的收藏和展示感',
    heroMove: '只选择一个面积合适的完整外侧裁片，以整片渐变、原创图形或受控笔触成为唯一艺术展台',
    closeDetails: '主片内部安排一个主形和一至两个微型回声，其他裁片保持原样作为画框和留白',
    brandMove: '原 Logo 若位于主片内，必须完整保留并通过负形或对比色清楚显现',
    coherence: '所有设计动作集中在同一裁片内部，通过大小层级形成完整作品，不强制跨部位装饰',
    forbidden: '禁止把一个主片拆成杂乱素材拼贴，禁止越过接缝污染相邻保护区',
  },
  {
    name: '前后身份呼应',
    consumerDesire: '从侧面和走动后的背面都能被认出，满足动态展示和拍照需求',
    heroMove: '在外侧中腰、后腰或独立外后跟建立远看主焦点，并在鞋头用明显更小、更低对比的缩小或裁切版本形成辅助回声',
    closeDetails: '加入一至两个沿前后方向排列的小符号、边缘色点或材质光泽变化',
    brandMove: '原 Logo 保持清楚并与后跟记忆点共享同一强调色，不在后跟伪造第二 Logo',
    coherence: '侧面主焦点与外后跟只共享一个母形、颜色或收尾方式，内侧主体保持原图',
    forbidden: '禁止为了呼应而改变后跟结构、鞋口、内里或把外侧图案包满内侧',
  },
  {
    name: '低调奢华细节',
    consumerDesire: '满足希望高级但不喧闹的消费者，让定制价值来自材质、比例与精细细节',
    heroMove: '用一个深浅接近但光泽不同的完整主片建立低调远看层级，再设置一个小面积高质感强调色',
    closeDetails: '加入一至三个精确小符号、双层细边或局部金属色节点，边缘必须干净',
    brandMove: '原 Logo 以相邻色阶和略粗对比描边显现，不改变尺寸时也要保持可读',
    coherence: '主片光泽、微型符号和 Logo 描边共享统一精度与材质感',
    forbidden: '禁止堆满金色、平均撒亮点、伪造珠宝五金或让低调变成没有设计',
  },
  {
    name: '个性符号主张',
    consumerDesire: '让鞋成为个人性格的外显标志，满足拍照、社交和与他人区分的需求',
    heroMove: '用一个原创且无品牌含义的大尺度抽象主形或强色面表达明确态度',
    closeDetails: '从主形中提取一至三个微型符号，以大小、旋转、裁切或疏密变化形成个人签名感',
    brandMove: '原 Logo 继续保持唯一品牌身份，可通过主形留白或高反差描边突出',
    coherence: '远看主形与近看签名符号必须来自同一视觉母题，颜色和线宽关系明确',
    forbidden: '禁止直接使用文字口号、随机字母数字、现成纹身图、IP角色或其他品牌符号',
  },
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

export function buildBatchCustomizationPlan(count: number, randomIndex: (length: number) => number) {
  const total = Math.max(0, Math.floor(count));
  const result: CustomizationDna[] = [];
  while (result.length < total) {
    result.push(...shuffled(customizationDnaLibrary, randomIndex).slice(0, total - result.length));
  }
  return result;
}

export function customizationDnaPrompt(dna: CustomizationDna) {
  return `消费者定制价值 DNA：${dna.name}；购买动机：${dna.consumerDesire}；远看主焦点：${dna.heroMove}；近看巧思：${dna.closeDetails}；品牌显眼度：${dna.brandMove}；整体连接：${dna.coherence}；禁止退化：${dna.forbidden}。验收时必须同时回答“远看为什么显眼”和“近看为什么专属”；不能只改变颜色名称或落位。`;
}
