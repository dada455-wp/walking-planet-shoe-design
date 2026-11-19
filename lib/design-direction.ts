export const suedeRule = '麂皮禁止整体改色；仅允许小面积、低覆盖薄喷或局部笔绘，必须保留绒面。显色、附着、耐折与绒面恢复均待实物试样，不能保证效果；不预设百分比、涂料、层数或温度。';
export const directionOptions = {
  wearer: ['自动', '女款导向', '男款导向', '中性款'],
  profession: ['自动', '学生', '创意行业', '办公室职场', '户外运动', '零售服务', '医护', '教育', '夜生活与演出'],
  emotion: ['自动', '自信', '冷静', '自由', '热烈', '疗愈', '神秘', '探索', '归属'],
  colorLanguage: ['自动', '同色层次', '低饱和', '高对比', '冷暖碰撞'],
  composition: ['自动', 'Block', 'Flow', 'Gradient', 'Interrupt', 'Fade', 'Edge', 'Layer', 'Spray', 'Raw Paint', 'Interlock', 'Transparent Overlap', 'Density Matrix', 'Organic Network', 'Shadow Relief', 'Registered Echo'],
  graphic: ['自动', '无图形', '单一原创符号', '抽象线面', '几何模块', '密度点阵', '有机网络', '光影错觉', '同构套印'],
  logo: ['自动', '保留原色原形', '同色调', '色彩突出', '放大主视觉'],
  risk: ['Safe', 'Fresh', 'Bold', 'Experimental'],
} as const;
export type DesignDirection = { [K in keyof typeof directionOptions]: (typeof directionOptions)[K][number] } & { trendWeight: number };
export const defaultDirection: DesignDirection = { wearer: '自动', profession: '自动', emotion: '自动', colorLanguage: '自动', composition: '自动', graphic: '自动', logo: '自动', risk: 'Fresh', trendWeight: 0.5 };
// Keep persisted/internal values compatible; the interface only displays Chinese labels.
export const directionLabels: Record<string, string> = {
  Block: '色块分区', Flow: '流动线条', Gradient: '渐变过渡', Interrupt: '局部打断',
  Fade: '柔和褪色', Edge: '边缘强调', Layer: '层叠构图', Spray: '喷色效果', 'Raw Paint': '手绘笔触',
  Interlock: '咬合模块', 'Transparent Overlap': '透明叠色', 'Density Matrix': '密度矩阵', 'Organic Network': '有机网络', 'Shadow Relief': '光影浮层', 'Registered Echo': '套印回声',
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

export type CraftComparison = { referenceEffect: string; studioMethod: string; boundary: string };
export type ProductionPlan = { status: '待制作评估 / 试样'; regions: { region: string; method: string; check: string }[]; sequence: string[]; risks: string[]; evidence: string; craftComparisons?: CraftComparison[] };
export function makeProductionPlan(input: { expression: string; techniques: string[]; materials: string; sourceProduction?: string; rules: string[]; construction?: string; laceAction?: string }): ProductionPlan {
  const soft = /gradient|fade|spray|渐变|柔边|喷/i.test(input.expression);
  const hasOpenMesh = /网布|工程网|三明治网|单层网|flyknit|open[ -]?knit|mesh|开放针织|经编/i.test(input.materials);
  const hasFoam = /EVA|PU\s*中底|泡棉|缓震侧墙/i.test(input.materials);
  const outerUpperMethod = hasOpenMesh
    ? soft
      ? '先按原图确认材质与裁片：被构图选中且已确认适合的皮革、合成革、TPU／塑件或非接地橡胶覆件可做完整裁片喷涂、渐变或大胆色域；网布、飞织和开放针织默认保持原样，只有选中节点确实到达同一网面时才可局部透明薄喷、稀疏手绘或断续承接，原底色与网孔纹理必须占主导'
      : '先按原图确认材质与裁片：被构图选中且已确认适合的皮革、合成革、TPU／塑件或非接地橡胶覆件可沿完整现有裁片分色；网布、飞织和开放针织默认保持原样，只有选中节点确实到达同一网面时才可局部薄喷或轻画，禁止为了填空而改色'
    : soft
      ? '可选择一块适合的完整现有外侧裁片做整片喷涂、整片渐变或大胆高覆盖色域，也可让连续喷色跨过多个适合的现有裁片并在接缝处分段对位；局部喷涂只作为次级呼应'
      : '可沿适合的完整现有外侧裁片做整片分色遮罩改色，以一个或多个完整裁片建立主辅面积关系；再根据本稿主构图选用咬合模块、透明叠色、套印错位、密度矩阵、有机网络、同色明暗浮层、材质光泽反差、定向擦染、渐变路径、原创图形或精确负形中的一种主语言。描边、留白、飞溅和笔绘只在真正适配时使用，不能成为默认四件套';
  const evidenceText = `${input.expression} ${input.techniques.join(' ')} ${input.sourceProduction || ''}`;
  const craftComparisons: CraftComparison[] = [
    { referenceEffect: '完整裁片改色／硬边撞色', studioMethod: '按原裁片清洁、轻打磨与附着试样，遮罩后分多层薄涂并封护', boundary: '不跨接缝悬空，不覆盖孔洞、鞋口、接地底与金属 Logo' },
    ...(soft ? [{ referenceEffect: '喷绘、晕染或方向渐变', studioMethod: '先在同材质试片确定雾化、透明度和边缘，再按起点—过渡—终点分层薄喷', boundary: '开放网面不做整片渐变；曲面接缝防止积色和漏喷' }] : []),
    ...(/做旧|擦染|干刷|patina|distress/i.test(evidenceText) ? [{ referenceEffect: '做旧、磨蚀与斑驳', studioMethod: '用定向干刷、擦染或褪色视觉集中在一个主区域，并保留干净负形', boundary: '只制造表面视觉，不伪造破损；麂皮与网面先做低覆盖试样' }] : []),
    ...(/金属|银|金|珠光|电镀|metal|pearl/i.test(evidenceText) ? [{ referenceEffect: '金属、电镀或珠光观感', studioMethod: '使用适配基材的柔性金属／珠光色层，以哑亮和高光位置制造观感', boundary: '属于表面效果，不改变材料，表面金属漆不授权新增金属件，也不处理金属 Logo；明确鞋带动作中的局部加固孔眼另行核验' }] : []),
    ...(hasFoam ? [{ referenceEffect: '中底侧墙整段改色、渐变或图形', studioMethod: '泡棉相容清洁、附着促进、柔性底漆／面漆与封护试样后再施工', boundary: '仅非接地侧墙；压纹、弯折槽、孔洞、接地凸点和底纹保持原样' }] : []),
    ...(hasOpenMesh ? [{ referenceEffect: '网面出现综合色或图形延续', studioMethod: '只做局部透明薄喷、断续笔触或稀疏线层，并核对手感与透气', boundary: '原底色、纤维和网孔必须占主导；参考图中的整片网面改色不直接执行' }] : []),
    { referenceEffect: '鞋带、Logo 或外加装饰形成焦点', studioMethod: '普通鞋带按明确动作作整条单色替换、前后两条独立系结、原孔双带或加固孔完整第二带；非金属 Logo 可改色、渐变或描边', boundary: '快速鞋带、钢索、锁扣、金属 Logo、独立结构绑带／吊牌／鞋花不改；普通鞋带例外不能新缝承载片或改变鞋舌' },
  ];
  return {
    status: '待制作评估 / 试样',
    regions: [
      { region: '全鞋共同事实基线', method: '先逐面登记原图中的裁片、接缝、材质、底色和保护区。材质勾选只表示原图中同材质表面的可选工艺，不是自动识别或换材授权；不同材质之间只改变工艺和细微收边，共同的明确结构边界与保护区完全一致。', check: '未进入构图、材质不匹配、边界不清和所有保护区域逐项与原图核对，保持原材质、原底色、原纹理和原光泽。' },
      ...(/麂皮|suede|反绒/i.test(input.materials) ? [{ region: '麂皮 / 反绒区域', method: suedeRule, check: '禁止将主辅色面积比例直接套成该区域整体改色；不确定材质先核对实物。' }] : []),
      ...(hasOpenMesh ? [{ region: '网布 / 飞织 / 开放针织区域', method: '默认完整保留原样，不作为主画布。只有构图明确选中且图形确实到达同一块已确认开放网面时，才以小范围低覆盖透明薄喷、稀疏手绘或断续笔触承接；不能为了填补空白、统一颜色或呼应其他区域而自动改色。', check: '逐块与原图核对底色、明暗、饱和度、网孔和纤维；未选中网面必须完全一致。被选中网面仍须让原底色与纹理占主导，并以同材质试样确认手感、透气、附着和耐折。' }] : []),
      { region: '左右外侧鞋面区域', method: outerUpperMethod, check: '保持原鞋鞋楦、接地外底结构、整体轮廓、每块裁片、接缝、网孔和材质纹理；不能新增或抹掉裁片，跨材质设计在边界处分区，左右共用镜像定位模板并核对 Logo 方向。' },
      { region: '网面外侧实体覆盖骨架', method: '若存在非金属支撑条／笼状覆件，全部相连条带按一个可选实体家族计算。只有本稿介入方法选中骨架时才统一设计相关主要条带；未选中时整组复制原图。', check: '选中时可使用协调改色、渐变、交替配色、边缘处理或光泽反差；始终保留原形、数量、开口、车线、厚度、边缘、重叠和材料缝隙，不能填满或悬空覆盖网孔。' },
      { region: '外侧中腰中央承载面', method: '先确认它是打孔闭合实体还是开放网面。只有被构图选中的打孔皮革、合成革或闭合织物实体面可改色、喷绘、笔绘或渐变；开放网面执行受限规则，未选中承载面保持原底色。', check: '保留每个孔洞、条纹间隙、接缝和层叠边缘。跨缝图形在空隙处断开并在下一块已选材料表面对位；不能填平空隙、悬空覆盖或把孔洞差异误判成新材质。' },
      ...(hasFoam ? [{ region: 'EVA / PU 中底泡棉侧墙', method: '只设计最底部接地外底上方的非接地中底侧墙，可使用与实际泡棉相容的柔性底漆和面漆进行改色、方向渐变或图形；金色、银色、珠光与电镀观感只作为柔性表面效果，不改变泡棉材质。', check: '保留泡棉轮廓、压纹、孔隙、弯折槽与缓震结构；接地外底、底纹、高磨损弯折边保持原样。同材质试样确认附着、耐折、耐磨和返工风险后再决定面积。' }] : []),
      { region: '中底外侧宽带／侧墙（设计者定义的鞋帮）', method: '先用原图确认它的上下边界、真实材质及是否进入构图。只有材质匹配且被选中的非接地侧墙可按其可见厚度、高度和有效面积承接主风格；未选中、材质不明或边界不清时保持原底色。', check: '保留中底轮廓、实际厚度、接缝、车线、纹理和 Logo 凹凸结构；不得把其他部件并入侧墙、不得把细鞋帮画厚，接地外底与底纹始终保护。' },
      { region: '鞋带系统', method: input.laceAction || '本稿鞋带动作未记录，先核对当前设计；不能据此增加鞋带或打孔。快速鞋带、细绳锁扣、弹性速系与旋钮钢索系统保持上传原样', check: '新增／替换的 A／B 必须全长同色，未更换原带保留其已有花色、连续穿系且各自收尾，禁止横档或前后段假换色。仅当本稿为新增孔模式时，新增孔只落在已授权的原有闭合裁片，允许局部金属圆孔眼；厚度、承力、边距、背面间隙与耐磨须实物试样，不能仅靠照片确认；开放网面、接缝、薄软织物和保护部件不打孔。共用原孔与前后分区模式只用原孔，前掌绕带贴合鞋面且不绕入鞋底。快速系统的原颜色、粗细、路径、交叉、末端、锁扣与旋钮始终不变。' },
      { region: '外侧品牌构成与 Logo', method: '外侧鞋面原有 Logo／型号文字、品牌条纹、承载面及中底侧墙非金属压印 Logo 都是可选设计表面。选中时可使用完整改色、逐字／逐条配色、渐变、光泽反差或描边；未选中时保持原图。金属 Logo 保留原材质。', check: '保持原形、原比例、字形、文字内容、拼写、顺序、间距、方向、数量、排列、车线、开孔、层叠、凹凸结构和品牌识别；禁止改写、增删、拉伸或替换。' },
      { region: '本稿整体设计版图', method: '按介入方法从可选实体中建立一个主场明确、辅助完整的整体设计版图。除精准极简外，至少使用一个完整大裁片、多个关联裁片、完整骨架路径、宽侧墙或Logo与承载面作为醒目主场，并联动必要辅助表面；未进入构图的无关实体可以保持原图。', check: '缩略图与三米距离必须明显区别于原鞋；大图形、整片分区、跨裁片喷绘、骨架路径、Logo主导或侧墙叙事不能缩成小Logo、细描边、零散喷点或少量改色。' },
      { region: '鞋头鞋面与外后跟', method: '只有被本稿选中时才在鞋头鞋面原裁片或鞋口线以下的外后跟原裁片设计', check: '保护高磨损前包边；在第一条原接缝停止，不跨入内侧主体、鞋舌、鞋口、后跟拉环／提带、鞋口线以上延伸、鞋内或鞋底。' },
      { region: '内侧主体、鞋舌、鞋口上沿、后跟拉环、鞋内、最底部接地外底与底纹', method: '保留原样并遮护', check: '完整复制鞋舌及标签、鞋口包边与上沿、内里、后跟拉环／提带和鞋口线以上后跟延伸；喷涂前后检查过喷和渗色。' },
    ],
    sequence: ['以原图登记结构、裁片、接缝、材质和底色；自动粗分区只作找图提示', '建立互斥表面地图，先锁定保护区、未选区与边界不清区域；系带只能执行设计师授权动作', '只在材质匹配且被构图选中的表面建立主场与必要辅助面', '构图确实到达同一开放网面时才做局部低覆盖延续，否则完整保留原样', '仅当本稿明确为新增孔模式，才在适合的已选原有闭合实体面上做加固孔试样；未确认不得投产', '在同材质试样确认颜料适配、附着、耐折、手感及纹理保留；未确认不得投产', '建立左右定位与分色模板，按共同物理边界完成主辅关系、配色与细节', '逐面核对保护区、未选区与网面底色；确认没有换材、自动扩区或整体底色漂移'],
    risks: [`本款材料信息：${input.materials || '未明确，必须核对实物'}`, `参考工艺（仅线索）：${input.techniques.join(' / ') || '未注明'}`, `来源制作说明：${input.sourceProduction || '未注明，不视为已验证'}`, ...input.rules.map(rule => `必须遵守：${rule}`), '过喷、遮罩漏色、曲面翘边、接缝积色、多层涂覆与擦除返工可能损伤材料；先试样再决定面积、层次和细节', '撞色和复杂构图可以保留，但必须给出可遮罩、可绘制、可左右复现的路径；所有创造风险等级共用同一门槛'],
    evidence: `依据 A／B 组参考的视觉效果、当前鞋型结构与所选材料生成的制作预案；参考图只能证明视觉关系。${input.construction ? '本稿已加入鞋型结构画布路线。' : ''}尚无实物区域测量、颜料试样、附着或耐折结果，不是 AI 已验证可制作。`,
    craftComparisons,
  };
}
export function productionPlanPrompt(plan: ProductionPlan) {
  return `制作前置门槛：原鞋保护与喷涂/绘画可执行性先于配色和审美；本款状态=${plan.status}。${plan.regions.map(r => `${r.region}：${r.method}；检查：${r.check}`).join('；')}；参考效果与本工作室工艺对照：${(plan.craftComparisons || []).map(item => `${item.referenceEffect}→${item.studioMethod}；边界=${item.boundary}`).join('；')}；工序：${plan.sequence.join(' → ')}；风险与限制：${plan.risks.join('；')}；${plan.evidence}`;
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
  const graphics = {
    自动: '由本稿主风格决定、相容辅助风格补充；需要图形的风格必须真实呈现，不需要图形的风格用色面、路径、留白或表面反差完成',
    无图形: '禁止图形、符号、文字、数字和装饰手绘；仅用颜色与构图',
    单一原创符号: '最多一个原创符号母题，左右外侧镜像使用；不复制IP',
    抽象线面: '仅用原创抽象线面辅助构图，不添加文字数字或具象IP',
    几何模块: '使用面积悬殊的原创几何模块形成咬合、穿插或错位关系，不沿裁片平均填色',
    密度点阵: '以点、短线或微型色块的大小与间距变化形成清楚密度方向，禁止均匀撒点',
    有机网络: '使用原创主干、分支和疏密变化沿鞋身曲率生长，不伪造新增绳索、缝线或结构件',
    光影错觉: '用同色明暗、错位阴影和局部高光形成平面层次，不改变实体厚度',
    同构套印: '选择一个主轮廓，以不同尺度或轻微错位的二至三层套印形成回声，禁止复制无关商标或文字',
  };
  const logos = { 自动: '非金属 Logo 跟随主风格并可接受辅助风格的配色或表面表达，以主色、强调色、渐变、边缘或表面反差清楚参与；金属 Logo 保持原金属色泽并由周围反差突出；始终保持原形、原比例和清楚识别', 保留原色原形: 'Logo保持原颜色、位置、大小、完整轮廓与比例', 同色调: '非金属 Logo 可整面喷涂为同色调，保持原形、比例、字形、方向与识别性；金属 Logo 保持原色泽', 色彩突出: '非金属 Logo 可用整面强调色、渐变、喷涂、对比描边或背景色差突出；多字母可逐字母配不同颜色；保持原形、比例、字形、拼写、顺序、间距和方向，金属 Logo 保持原色泽', 放大主视觉: '仅在勾选Logo时，可在已选周围区域延伸与原标相似的形态，扩大视觉影响；原Logo本体保持原形、原位置和原尺寸，可配合整体改色或渐变；不复制、放大或替换原标本体，不进入保护区，金属Logo不改' };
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
