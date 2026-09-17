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
  const hasFoam = /EVA|PU\s*中底|泡棉|缓震侧墙/i.test(input.materials);
  const outerUpperMethod = hasOpenMesh
    ? soft
      ? '先按材质分区：适合的皮革、合成革、TPU／塑件或非接地橡胶覆件可选择一块完整现有裁片做整片喷涂、整片渐变或大胆色域；网布、飞织和开放针织锁定上传原图底色及整体色彩分布，只有构图明确点名的小范围可做低覆盖透明薄喷或稀疏手绘，不能成为均匀整片色面'
      : '先按材质分区：适合的皮革、合成革、TPU／塑件或非接地橡胶覆件可沿完整现有裁片做分色遮罩改色；网布、飞织和开放针织锁定上传原图底色及整体色彩分布，只有构图明确点名的小范围可做低覆盖透明薄喷或稀疏手绘，禁止整片均匀遮罩改色'
    : soft
      ? '可选择一块适合的完整现有外侧裁片做整片喷涂、整片渐变或大胆高覆盖色域，也可让连续喷色跨过多个适合的现有裁片并在接缝处分段对位；局部喷涂只作为次级呼应'
      : '可沿适合的完整现有外侧裁片做整片分色遮罩改色，以一个或多个完整裁片建立主辅面积关系，再用描边、留白、飞溅、笔绘或新主题图案统一线面';
  return {
    status: '待制作评估 / 试样',
    regions: [
      ...(/麂皮|suede|反绒/i.test(input.materials) ? [{ region: '麂皮 / 反绒区域', method: suedeRule, check: '禁止将主辅色面积比例直接套成该区域整体改色；不确定材质先核对实物。' }] : []),
      ...(hasOpenMesh ? [{ region: '网布 / 飞织 / 开放针织区域', method: '锁定上传原图的网面底色、明暗、饱和度和整体色彩分布。禁止整片改色、全局综合色、统一变暗变亮、大面积渐变或因相邻骨架配色发生整体偏色；只有构图明确点名某一小范围时，才允许低覆盖透明薄喷或稀疏手绘，其余网面复制原图。', check: '生成后把每一块连续网面与对应原图核对，确认整体颜色未漂移、网孔和纤维仍清楚；实物试样确认手感、透气、附着和耐折，不预设覆盖率、涂料、层数或温度。' }] : []),
      { region: '左右外侧鞋面区域', method: outerUpperMethod, check: '保持原鞋鞋楦、接地外底结构、整体轮廓、每块裁片、接缝、网孔和材质纹理；不能新增或抹掉裁片，跨材质设计在边界处分区，左右共用镜像定位模板并核对 Logo 方向。' },
      { region: '网面外侧实体覆盖骨架', method: '若存在非金属橡胶、硅胶、TPU、塑件、皮革或合成材料支撑条／笼状覆件，全部相连条带按一组完整可设计表面计算，必须参与整体构图。可承接相邻或下方设计，也可主导设计并把同一配色、路径或图形延续到中底侧墙或其他实体裁片；骨架不能被归入保护区或有意留白，不能整组保持原色，也不能只做极少点缀。', check: '让每条主要骨架获得统一设计角色，可使用协调改色、渐变、交替配色、边缘处理或光泽反差；同时保留每条骨架原形、数量、开口、车线、厚度、边缘、重叠和材料缝隙。颜色只落在实体表面，跨空隙设计分段对位，不能填满或悬空覆盖网孔。' },
      { region: '外侧中腰中央承载面', method: '三条纹之间及后方完整可见的打孔皮革、合成革、织物或网状承载面可以改色、喷绘、笔绘、渐变或承接跨区域图形，不因打孔、条纹间隔或材料缝隙默认留白。', check: '先区分打孔闭合材料与真实开放网面；颜色只落在真实材料、纤维或实体衬底上，保留每个孔洞、条纹间隙、接缝和层叠边缘。跨缝色块、笔触或图形在空隙处断开，并在下一材料表面对位延续，不能填平或悬空跨越。' },
      ...(hasFoam ? [{ region: 'EVA / PU 中底泡棉侧墙', method: '只设计最底部接地外底上方的非接地中底侧墙，可使用与实际泡棉相容的柔性底漆和面漆进行改色、方向渐变或图形；金色、银色、珠光与电镀观感只作为柔性表面效果，不改变泡棉材质。', check: '保留泡棉轮廓、压纹、孔隙、弯折槽与缓震结构；接地外底、底纹、高磨损弯折边保持原样。同材质试样确认附着、耐折、耐磨和返工风险后再决定面积。' }] : []),
      { region: '中底外侧宽带／侧墙（设计者定义的鞋帮）', method: '先按可见厚度、高度和有效面积确定优先级：宽厚侧墙及其非金属压印／浮雕 Logo 按主风格明显设计；细薄、低矮侧墙仍可改色或承接设计，但不强制作为重点，主视觉转到上方实体鞋面、品牌条纹及周边承载面。', check: '保留中底轮廓、实际厚度、接缝、车线、纹理和 Logo 凹凸结构；不得为了扩大画布把细鞋帮画厚。只保护最底部真实接地外底与底纹，金属 Logo 不改色。' },
      { region: '条件式前掌整体绑带', method: '仅当原鞋同时为高帮、厚底、鞋底大纹路，并有可嵌入绑带的前掌连续凹槽时，才可增加包绕鞋整体前半部分的功能绑带', check: '四项条件必须从五视角全部确认；任一项缺失、遮挡或不确定就取消绑带。绑带嵌入原有鞋底凹槽，不低于接地纹路；内侧只允许显示同一绑带，不改内侧鞋面。' },
      { region: '鞋带系统', method: '普通可拆织物鞋带只能整条离鞋染色或整条更换同规格新鞋带；任何品牌的快速鞋带、细绳锁扣、弹性速系与旋钮钢索系统全部保持上传原样，禁止改色、染色、喷绘、替换或改造', check: '快速鞋带的原颜色、粗细、路径、交叉、末端、锁扣与旋钮在所有视图完全不变；不能因为存在彩色替换件就推断可更换。' },
      { region: '外侧品牌构成与 Logo', method: '外侧鞋面 Logo／文字、交叉品牌条纹、条纹之间及后方的中腰承载面、条纹周边皮革包边、中央 Logo 承载面，以及中底侧墙压印／浮雕 Logo 都是独立可设计表面。非金属条纹及周边可分别使用不同颜色、渐变、喷色、图形、描边或表面效果，并相互承接形成主辅关系；金属 Logo 保留原金属颜色、反光与表面质感。', check: '保持所有 Logo 和条纹的原形、原比例、字形、拼写、顺序、间距、方向、数量、排列、皮纹、表面纹路、车线、开孔、边缘、层叠、凹凸结构和品牌识别；材料空隙保持真实透明，禁止拉伸、压扁、替换或主动删减。' },
      { region: '整鞋可设计表面完整度', method: '先按原始左外侧图逐块列全可设计实体、限制表达材质和保护区；高帮、低帮与鞋帮厚薄只决定主次。每块有明显面积的可设计实体都安排为主视觉、辅助、连续衔接或有意支撑留白。', check: '从鞋头到后跟、从鞋面到侧墙复查；不能因漏识别留下原色孤岛。留白必须通过相邻色、边缘、明暗或材质反差服务整体，成品不能呈现只完成一部分的状态。' },
      { region: '鞋头鞋面与外后跟', method: '鞋头前包边减少设计；鞋头鞋面可增加一个独立大图案或延续主设计，外后跟沿用同一设计语言', check: '保护高磨损前包边，确认折弯区和遮罩边缘；不跨入内侧主体、鞋舌、鞋口、鞋内或鞋底。' },
      { region: '内侧主体、鞋舌、鞋内、最底部接地外底与底纹', method: '保留原样并遮护', check: '中底外侧宽带及其非金属压印 Logo 不属于本保护区；喷涂前后检查过喷和渗色，保留所有原结构。' },
    ],
    sequence: ['按原始左外侧图逐块建立完整表面地图，分清可设计实体、限制表达材质和保护区；冲突方案先重做', '在同材质试样确认颜料适配、附着、耐折、手感及纹理保留；未确认不得投产', '建立左右定位与分色模板，先做试色；让实体覆盖骨架与中底侧墙／相邻实体裁片形成同一连续构图，真实开放网面按材料表达，跨缝构图按相邻材料分段对位', '分区域遮护与改色，再完成必要笔绘和 Logo；按实际材料要求安排工序，不预设涂料或固化参数', '从鞋头到后跟、从鞋面到侧墙检查每块明显可设计实体的构图角色、原色孤岛、骨架开口、孔洞、缝隙、接缝渗色、左右复现和保护区域；出现半成品状态就返工'],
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
  const graphics = { 自动: '由本稿主风格决定、相容辅助风格补充；需要图形的风格必须真实呈现，不需要图形的风格用色面、路径、留白或表面反差完成', 无图形: '禁止图形、符号、文字、数字和装饰手绘；仅用颜色与构图', 单一原创符号: '最多一个原创符号母题，左右外侧镜像使用；不复制IP', 抽象线面: '仅用原创抽象线面辅助构图，不添加文字数字或具象IP', 少量手绘: '仅少量原创手绘辅助，不能掩盖失败配色' };
  const logos = { 自动: '非金属 Logo 跟随主风格并可接受辅助风格的配色或表面表达，以主色、强调色、渐变、边缘或表面反差清楚参与；金属 Logo 保持原金属色泽并由周围反差突出；始终保持原形、原比例和清楚识别', 保留原色原形: 'Logo保持原颜色、位置、大小、完整轮廓与比例', 同色调: '非金属 Logo 可整面喷涂为同色调，保持原形、比例、字形、方向与识别性；金属 Logo 保持原色泽', 色彩突出: '非金属 Logo 可用整面强调色、渐变、喷涂、对比描边或背景色差突出；多字母可逐字母配不同颜色；保持原形、比例、字形、拼写、顺序、间距和方向，金属 Logo 保持原色泽', 放大主视觉: '非金属 Logo 可依原Logo形状等比放大并从原位置延伸到其他外侧允许区域；鞋体结构可自然遮挡少量，但整体仍须明确可识别，禁止变形、替换、主动删减或跨入保护区；金属 Logo 不改色' };
  const risk = { Safe: '小幅变异，成熟比例，单一焦点', Fresh: '适度变异构图重心，允许一个完整现有外侧裁片承担明显主色域', Bold: '允许完整裁片大胆喷色、更强颜色反差与非惯常面积比例，但保持整体平衡', Experimental: '探索跨多个现有外侧裁片的连续色场与非惯常表达组合，所有制作及原鞋保护规则仍然有效' };
  const wearer = direction.wearer === '自动'
    ? '不根据照片猜测穿着者性别；由本稿主风格决定市场表达，辅助风格只做相容补充，不附加中性、女款或男款模板'
    : direction.wearer === '女款导向'
      ? '面向女款市场调整配色重量、细节尺度和视觉重心，但不套用粉色、花朵等性别刻板模板，也不改变鞋楦'
      : direction.wearer === '男款导向'
        ? '面向男款市场调整面积力度、对比和细节尺度，但不套用深色、粗线等性别刻板模板，也不改变鞋楦'
        : '采用中性市场表达，以风格、职业和个性主张决定颜色与符号，不使用性别刻板模板';
  const profession = {
    自动: '不凭照片猜测职业；由本稿主风格决定使用场景，辅助风格只做相容补充，不附加通勤或休闲模板',
    学生: '兼顾日常校园、活力表达和容易搭配，主视觉清楚但避免过度正式',
    创意行业: '允许更鲜明的个人署名感、非对称构图和近看细节，同时保持专业完成度',
    办公室职场: '控制高纯度色面积和符号数量，用材质层次、精确边界与一处重点提升质感',
    户外运动: '强调方向识别、耐脏色区和受力结构节奏，不伪造功能件并保护高磨损区',
    零售服务: '兼顾长时间穿着场景、识别度和整洁感，避免过密细节与难维护的大面积浅色',
    医护: '强调清爽、安定、易识别的配色关系，避免血腥、病理符号和高压迫视觉',
    教育: '保持亲和、可信和耐看，控制攻击性符号与过强视觉噪声',
    夜生活与演出: '允许更强远距离识别、反差和舞台感，但仍遵守材质、Logo与原鞋结构边界',
  }[direction.profession];
  return `可选设计偏好（只修正主风格及相容辅助风格的参数，不建立第二套构图）：穿着定位=${direction.wearer}：${wearer}；职业场景=${direction.profession}：${profession}；情绪=${direction.emotion}；颜色语言=${colors[direction.colorLanguage]}；构图=${direction.composition}；图形=${graphics[direction.graphic]}；Logo=${logos[direction.logo]}；创造风险=${direction.risk}：${risk[direction.risk]}。所有“自动”项均以本稿主风格为最高创意方向，辅助风格不得另起主题或争抢主形，不得把风格降级为普通分区配色。每稿至少包含一个清楚主视觉；允许一块或多块适配的完整现有外侧裁片承载主风格，但不能把所有裁片平均平涂成互不相关的颜色，也不强制跨部位呼应。鞋头鞋面与外后跟只服务同一语言。3米看主形，1米看色彩与构图，30厘米看必要工艺细节；这只是生成自检，不代表通过独立视觉审稿。`;
}
