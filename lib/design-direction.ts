export const suedeRule = '麂皮禁止整体改色；仅允许小面积、低覆盖薄喷或局部笔绘，必须保留绒面。显色、附着、耐折与绒面恢复均待实物试样，不能保证效果；不预设百分比、涂料、层数或温度。';
export const directionOptions = {
  wearer: ['自动', '女款导向', '男款导向', '中性款'],
  profession: ['自动', '学生', '创意行业', '办公室职场', '户外运动', '零售服务', '医护', '教育', '夜生活与演出'],
  emotion: ['自动', '自信', '冷静', '自由', '热烈', '疗愈', '神秘', '探索', '归属'],
  colorLanguage: ['自动', '同色层次', '低饱和', '高对比', '冷暖碰撞'],
  composition: ['自动', 'Block', 'Flow', 'Gradient', 'Interrupt', 'Fade', 'Edge', 'Layer', 'Spray', 'Raw Paint'],
  graphic: ['自动', '无图形', '单一原创符号', '抽象线面', '少量手绘'],
  logo: ['自动', '保留原色原形', '同色调', '色彩突出', '放大主视觉'],
  risk: ['Safe', 'Fresh', 'Bold', 'Experimental'],
} as const;
export type DesignDirection = { [K in keyof typeof directionOptions]: (typeof directionOptions)[K][number] } & { trendWeight: number };
export const defaultDirection: DesignDirection = { wearer: '自动', profession: '自动', emotion: '自动', colorLanguage: '自动', composition: '自动', graphic: '自动', logo: '自动', risk: 'Fresh', trendWeight: 0.5 };
// Keep persisted/internal values compatible; the interface only displays Chinese labels.
export const directionLabels: Record<string, string> = {
  Block: '色块分区', Flow: '流动线条', Gradient: '渐变过渡', Interrupt: '局部打断',
  Fade: '柔和褪色', Edge: '边缘强调', Layer: '层叠构图', Spray: '喷色效果', 'Raw Paint': '手绘笔触',
  Safe: '稳妥设计', Fresh: '适度创新', Bold: '大胆探索', Experimental: '实验创作',
};
export function directionLabel(value: string) { return directionLabels[value] || value; }
type Candidate = { id: string; status: string; category: string; creativeRisk: number; trendScore: number; emotion: string[]; techniques?: string[]; designDna?: { colorTension: number; colorRelation: string } };

// This checks stated techniques, not physical feasibility or the contents of a photo.
export function productionEligibility(entry: { techniques?: string[] }) {
  const unsupported = (entry.techniques || []).filter(method => /换材|缝制|拆解|结构重构|刺绣|热转印|丝网印刷|数码印刷|电镀|注塑|贴膜|sewing|embroidery|printing|plating/i.test(method)
    && !/^(禁止|不使用|无需|避免|不做|no\b|without\b)/i.test(method.trim()));
  return { eligible: unsupported.length === 0, unsupported, status: unsupported.length ? '不纳入生成：工艺超出当前能力' : '待制作评估 / 试样' };
}

export type ProductionPlan = { status: '待制作评估 / 试样'; regions: { region: string; method: string; check: string }[]; sequence: string[]; risks: string[]; evidence: string };
export function makeProductionPlan(input: { expression: string; techniques: string[]; materials: string; sourceProduction?: string; rules: string[] }): ProductionPlan {
  const soft = /gradient|fade|spray|渐变|柔边|喷/i.test(input.expression);
  const hasOpenMesh = /网布|工程网|三明治网|单层网|flyknit|open[ -]?knit|mesh|开放针织|经编/i.test(input.materials);
  const outerUpperMethod = hasOpenMesh
    ? soft
      ? '先按材质分区：适合的皮革、合成革、TPU／塑件或非接地橡胶覆件可选择一块完整现有裁片做整片喷涂、整片渐变或大胆色域；网布、飞织和开放针织保持原底色为主，只在局部做低覆盖、低密度薄喷或稀疏手绘，不能成为均匀整片色面'
      : '先按材质分区：适合的皮革、合成革、TPU／塑件或非接地橡胶覆件可沿完整现有裁片做分色遮罩改色；网布、飞织和开放针织保持原底色为主，只允许局部低覆盖薄喷或稀疏手绘，禁止整片均匀遮罩改色'
    : soft
      ? '可选择一块适合的完整现有外侧裁片做整片喷涂、整片渐变或大胆高覆盖色域，也可让连续喷色跨过多个适合的现有裁片并在接缝处分段对位；局部喷涂只作为次级呼应'
      : '可沿适合的完整现有外侧裁片做整片分色遮罩改色，以一个或多个完整裁片建立主辅面积关系，再用描边、留白、飞溅、笔绘或新主题图案统一线面';
  return {
    status: '待制作评估 / 试样',
    regions: [
      ...(/麂皮|suede|反绒/i.test(input.materials) ? [{ region: '麂皮 / 反绒区域', method: suedeRule, check: '禁止将主辅色面积比例直接套成该区域整体改色；不确定材质先核对实物。' }] : []),
      ...(hasOpenMesh ? [{ region: '网布 / 飞织 / 开放针织区域', method: '保留上传原鞋的网面底色，只允许局部低覆盖、低密度薄喷或稀疏手绘，让原网孔和纤维明显透出；禁止整片、均匀、高覆盖改色及大面积渐变', check: '实物试样确认手感、透气、附着和耐折；不能用图片效果证明网面不会发硬，也不预设覆盖率、涂料、层数或温度。' }] : []),
      { region: '左右外侧及外侧鞋帮', method: outerUpperMethod, check: '保持原鞋鞋楦、鞋底、整体轮廓、每块裁片、接缝、网孔和材质纹理；不能新增或抹掉裁片，跨材质设计在边界处分区，左右共用镜像定位模板并核对 Logo 方向。' },
      { region: '条件式前掌整体绑带', method: '仅当原鞋同时为高帮、厚底、鞋底大纹路，并有可嵌入绑带的前掌连续凹槽时，才可增加包绕鞋整体前半部分的功能绑带', check: '四项条件必须从五视角全部确认；任一项缺失、遮挡或不确定就取消绑带。绑带嵌入原有鞋底凹槽，不低于接地纹路；内侧只允许显示同一绑带，不改内侧鞋面。' },
      { region: '鞋带系统', method: '普通可拆织物鞋带只能整条离鞋染色或整条更换同规格新鞋带；任何品牌的快速鞋带、细绳锁扣、弹性速系与旋钮钢索系统全部保持上传原样，禁止改色、染色、喷绘、替换或改造', check: '快速鞋带的原颜色、粗细、路径、交叉、末端、锁扣与旋钮在所有视图完全不变；不能因为存在彩色替换件就推断可更换。' },
      { region: '图形与 Logo', method: '先判断 Logo 本体材质。皮革、合成革、TPU／塑件、非接地橡胶、闭合织物、刺绣或印刷 Logo 都是可设计表面；大 Logo 可作为主视觉整面改色、渐变、喷色或增加外描边，多字母 Logo 可按原字母逐个配不同颜色。金属 Logo 保留原金属颜色、反光与表面质感，只用周围底色和外部反差突出', check: '所有 Logo 都保持原形、原比例、原字形、拼写、顺序、间距、方向、构成数量和品牌识别，禁止拉伸、压扁、替换或主动删减。放大 Logo 可被原鞋结构、接缝或允许的外侧结构自然遮挡少量，但整体必须清楚可识别，且不能跨入保护区。' },
      { region: '鞋头鞋面与外后跟', method: '鞋头前包边减少设计；鞋头鞋面可增加一个独立大图案或延续主设计，外后跟沿用同一设计语言', check: '保护高磨损前包边，确认折弯区和遮罩边缘；不跨入内侧主体、鞋舌、鞋口、鞋内或鞋底。' },
      { region: '内侧主体、鞋舌、鞋内、鞋底及无需改色区域', method: '保留原样并遮护', check: '喷涂前后检查过喷和渗色；保留所有网孔、绒面与纤维，不堵孔、不磨平、不换材。' },
    ],
    sequence: ['核对原鞋实物区域、材质分区、当前用户限制和遮罩可达性；冲突方案先重做', '在同材质试样确认颜料适配、附着、耐折、手感及纹理保留；未确认不得投产', '建立左右定位与分色模板，先做试色；网布与开放针织只规划局部低覆盖薄喷，其他适配实体裁片再确认大面积主辅色域关系', '分区域遮护与改色，再完成必要笔绘和 Logo；按实际材料要求安排工序，不预设涂料或固化参数', '拆罩检查接缝、渗色、网面柔软与透气表现、左右复现及保护区域，再决定返工或淘汰'],
    risks: [`本款材料信息：${input.materials || '未明确，必须核对实物'}`, `参考工艺（仅线索）：${input.techniques.join(' / ') || '未注明'}`, `来源制作说明：${input.sourceProduction || '未注明，不视为已验证'}`, ...input.rules.map(rule => `必须遵守：${rule}`), '过喷、遮罩漏色、曲面翘边、接缝积色、多层涂覆与擦除返工可能损伤材料；先试样再决定面积、层次和细节', '撞色和复杂构图可以保留，但必须给出可遮罩、可绘制、可左右复现的路径；所有创造风险等级共用同一门槛'],
    evidence: '依据文字与所选材料生成的制作预案；尚无实物区域测量、颜料试样、附着或耐折结果，不是 AI 已验证可制作。',
  };
}
export function productionPlanPrompt(plan: ProductionPlan) {
  return `制作前置门槛：原鞋保护与喷涂/绘画可执行性先于配色和审美；本款状态=${plan.status}。${plan.regions.map(r => `${r.region}：${r.method}；检查：${r.check}`).join('；')}；工序：${plan.sequence.join(' → ')}；风险与限制：${plan.risks.join('；')}；${plan.evidence}`;
}
const riskTargets = { Safe: 0.2, Fresh: 0.45, Bold: 0.7, Experimental: 0.9 };

// All levels share the same production rules; this only changes inspiration preference.
export function directionWeight(entry: Candidate, direction: DesignDirection) {
  if (entry.status !== 'active' || entry.category === 'rule' || !productionEligibility(entry).eligible) return 0;
  const risk = Number.isFinite(entry.creativeRisk) ? Math.max(0, Math.min(1, entry.creativeRisk)) : 0.5;
  const score = Number.isFinite(entry.trendScore) ? Math.max(0, Math.min(10, entry.trendScore)) / 10 : 0;
  const trend = Math.max(0, Math.min(1, direction.trendWeight));
  const fit = Math.max(0.15, 1 - Math.abs(risk - riskTargets[direction.risk]));
  const emotion = direction.emotion !== '自动' && entry.emotion.some(e => e.includes(direction.emotion)) ? 2 : 1;
  const tension = entry.designDna?.colorTension;
  const color = (direction.colorLanguage === '高对比' && tension != null && tension >= 4)
    || (direction.colorLanguage === '同色层次' && tension != null && tension <= 2)
    || (direction.colorLanguage === '低饱和' && entry.designDna?.colorRelation.includes('低饱和'))
    || (direction.colorLanguage === '冷暖碰撞' && entry.designDna?.colorRelation.includes('冷暖')) ? 2 : 1;
  return fit * emotion * color * (1 + trend * 3 * score);
}

export function chooseDirectionReference<T extends Candidate>(entries: readonly T[], direction: DesignDirection, random = Math.random): T | undefined {
  const eligible = entries.map(entry => ({ entry, weight: directionWeight(entry, direction) })).filter(x => x.weight > 0);
  if (!eligible.length) return undefined;
  const sample = random();
  let cursor = Math.max(0, Math.min(1 - Number.EPSILON, Number.isFinite(sample) ? sample : 0)) * eligible.reduce((sum, x) => sum + x.weight, 0);
  for (const item of eligible) { cursor -= item.weight; if (cursor < 0) return item.entry; }
  return eligible[eligible.length - 1].entry;
}

export function mutateColorRatios<T extends { percent: number }>(colors: readonly T[], risk: DesignDirection['risk'], random = Math.random): T[] {
  const result = colors.map(color => ({ ...color }));
  const limit = { Safe: 0, Fresh: 2, Bold: 5, Experimental: 8 }[risk];
  if (!limit || colors.length < 2) return result;
  const sample = () => { const n = random(); return Math.max(0, Math.min(1 - Number.EPSILON, Number.isFinite(n) ? n : 0)); };
  const donor = Math.floor(sample() * result.length);
  const recipient = (donor + 1 + Math.floor(sample() * (result.length - 1))) % result.length;
  const delta = Math.min(limit * sample(), Math.max(0, result[donor].percent - 1));
  const rounded = Math.round(delta * 100) / 100;
  result[donor].percent = Math.round((result[donor].percent - rounded) * 100) / 100;
  result[recipient].percent = Math.round((result[recipient].percent + rounded) * 100) / 100;
  return result;
}

export function directionPrompt(direction: DesignDirection) {
  const colors = {
    自动: '以参考DNA的主辅强调色与比例为准',
    同色层次: '将参考色系转译为同色深浅层次，以明度与比例建立秩序',
    低饱和: '降低参考色的饱和度，保留主辅关系，强调色只占小面积',
    高对比: '增强主辅色与强调色反差，保留中性色缓冲和清晰视觉重心',
    冷暖碰撞: '保留参考色关系并建立一个冷暖对比焦点，用面积比例控制冲撞',
  };
  const graphics = { 自动: '图形可选且服务配色', 无图形: '禁止图形、符号、文字、数字和装饰手绘；仅用颜色与构图', 单一原创符号: '最多一个原创符号母题，左右外侧镜像使用；不复制IP', 抽象线面: '仅用原创抽象线面辅助构图，不添加文字数字或具象IP', 少量手绘: '仅少量原创手绘辅助，不能掩盖失败配色' };
  const logos = { 自动: '先识别 Logo 本体材质；非金属 Logo 可参与设计并按本款随机策略或参考关系处理，金属 Logo 保持原金属色泽；始终保持原形、原比例和清楚识别', 保留原色原形: 'Logo保持原颜色、位置、大小、完整轮廓与比例', 同色调: '非金属 Logo 可整面喷涂为同色调，保持原形、比例、字形、方向与识别性；金属 Logo 保持原色泽', 色彩突出: '非金属 Logo 可用整面强调色、渐变、喷涂、对比描边或背景色差突出；多字母可逐字母配不同颜色；保持原形、比例、字形、拼写、顺序、间距和方向，金属 Logo 保持原色泽', 放大主视觉: '非金属 Logo 可依原Logo形状等比放大并从原位置延伸到其他外侧允许区域；鞋体结构可自然遮挡少量，但整体仍须明确可识别，禁止变形、替换、主动删减或跨入保护区；金属 Logo 不改色' };
  const risk = { Safe: '小幅变异，成熟比例，单一焦点', Fresh: '适度变异构图重心，允许一个完整现有外侧裁片承担明显主色域', Bold: '允许完整裁片大胆喷色、更强颜色反差与非惯常面积比例，但保持整体平衡', Experimental: '探索跨多个现有外侧裁片的连续色场与非惯常表达组合，所有制作及原鞋保护规则仍然有效' };
  const wearer = direction.wearer === '自动'
    ? '不根据照片猜测穿着者性别；使用适配原鞋楦与尺码观感的中性方案，必要时由设计师选择女款或男款导向'
    : direction.wearer === '女款导向'
      ? '面向女款市场调整配色重量、细节尺度和视觉重心，但不套用粉色、花朵等性别刻板模板，也不改变鞋楦'
      : direction.wearer === '男款导向'
        ? '面向男款市场调整面积力度、对比和细节尺度，但不套用深色、粗线等性别刻板模板，也不改变鞋楦'
        : '采用中性市场表达，以风格、职业和个性主张决定颜色与符号，不使用性别刻板模板';
  const profession = {
    自动: '先按日常通勤与休闲穿着处理，不凭照片猜测职业',
    学生: '兼顾日常校园、活力表达和容易搭配，主视觉清楚但避免过度正式',
    创意行业: '允许更鲜明的个人署名感、非对称构图和近看细节，同时保持专业完成度',
    办公室职场: '控制高纯度色面积和符号数量，用材质层次、精确边界与一处重点提升质感',
    户外运动: '强调方向识别、耐脏色区和受力结构节奏，不伪造功能件并保护高磨损区',
    零售服务: '兼顾长时间穿着场景、识别度和整洁感，避免过密细节与难维护的大面积浅色',
    医护: '强调清爽、安定、易识别的配色关系，避免血腥、病理符号和高压迫视觉',
    教育: '保持亲和、可信和耐看，控制攻击性符号与过强视觉噪声',
    夜生活与演出: '允许更强远距离识别、反差和舞台感，但仍遵守材质、Logo与原鞋结构边界',
  }[direction.profession];
  return `本批设计方向（控制抽象参考的转译，非额外装饰）：穿着定位=${direction.wearer}：${wearer}；职业场景=${direction.profession}：${profession}；情绪=${direction.emotion}；颜色语言=${colors[direction.colorLanguage]}；构图=${direction.composition}；图形=${graphics[direction.graphic]}；Logo=${logos[direction.logo]}；创造风险=${direction.risk}：${risk[direction.risk]}。严格按此顺序决策：先根据照片与所选材质确定可修改区域，再确定这些区域真实可执行的工艺；之后设定风格及其意义、消费者个性主张、主要更改部位，再选择与风格意义一致的主色并完善主辅强调色，最后判断是否需要原创符号并给方案命名。后一步不得推翻前一步的材质、工艺与保护边界。允许一块或多块适配的完整现有外侧裁片整片改色、整片喷涂或整片渐变，并优先使用清楚大胆的面积关系。每款至少包含一个清楚主视觉；一个完整色面、材质光泽关系或精确渐变可以独立完成设计，不强制跨部位呼应。只有分配到结构或图形方案时才增加必要的次级关系；整片设计不能把所有裁片平均平涂成互不相关的颜色。鞋头鞋面与外后跟只服务同一语言。自检尺度：3米看整体主形，1米看色彩和构图关系，30厘米看必要工艺细节；这只是生成自检要求，不代表通过独立视觉审稿。`;
}
