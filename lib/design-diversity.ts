export type DesignDiversityFamily = {
  name: string;
  wholePanel: boolean;
  style: string;
  required: string;
  forbidden: string;
};

export const wholePanelDiversityFamilies: readonly DesignDiversityFamily[] = [
  { name: '鞋头主片整色', wholePanel: true, style: '鞋头色面：只把鞋头鞋面现有皮革、合成革、TPU／塑件或非接地橡胶裁片从边界到边界换色；网面保持原底色', required: '鞋头存在适配实体原裁片时才让它成为高覆盖主视觉；若只有网布、飞织或开放针织则改选相邻适配覆件', forbidden: '禁止把网布、飞织或开放针织整片均匀改色、做大面积渐变或高覆盖喷涂' },
  { name: '中腰主片整色', wholePanel: true, style: '中腰色面：只把面积最大的外侧中腰皮革或合成革裁片整体换色，以原色前后区域衬托主色', required: '中腰主裁片必须从接缝到接缝高覆盖改色；前掌与后腰允许完整保留原样', forbidden: '禁止把主色缩到结构线、Logo 周边、渐变光晕或局部喷绘' },
  { name: '后腰后跟整色', wholePanel: true, style: '后段色面：只让外侧后腰或外后跟现有皮革、合成革、TPU／塑件或非接地橡胶裁片成为高辨识度色块', required: '存在适配实体覆件时才整片改色；后段网面保持上传原底色', forbidden: '禁止把网面或开放针织作为完整后段色块' },
  { name: '外侧鞋帮多片配色', wholePanel: true, style: '鞋帮配色：外侧鞋帮两至四块适配实体原裁片分别承担主色、辅色和强调色，网面保留原底色', required: '至少两块不同位置的皮革、合成革、TPU／塑件或非接地橡胶裁片改色；不足时减少块数', forbidden: '禁止为了达到块数强行改色网布、飞织或开放针织' },
  { name: '前中后三段配色', wholePanel: true, style: '三段色域：只在鞋头、中腰、后段各自已有适配实体裁片时形成连续配色，网面段留原色', required: '按实际材料选一至三个实体原裁片，使用明确的主色、辅色、强调色比例；缺少适配面时减少区域', forbidden: '禁止要求每一区必改并把网面强行变成均匀色块' },
  { name: '皮革大色面', wholePanel: true, style: '皮革色块：识别一至三块皮革或合成革原裁片并做完整表面着色，以色面面积和光泽对比组织外侧', required: '至少一块适合着色的皮革或合成革完整原裁片整体换色，同时保留皮纹、压纹、开孔和车线', forbidden: '禁止换材、抹平皮纹、只加图案、干刷痕迹或细线描边' },
  { name: 'TPU塑件大色面', wholePanel: true, style: '塑件色块：只把原鞋已有 TPU 或塑料外覆件作为完整强调色面，周边可保持原样', required: '已有 TPU／塑料件整体改色且保留完整边界、光泽和结构；不存在合适部件时改用单块皮革主片', forbidden: '禁止新增塑料结构、只改塑件小边缘、用荧光线或喷雾代替整体着色' },
  { name: '橡胶覆片大色面', wholePanel: true, style: '橡胶色块：只把原鞋已有非接地橡胶包覆或装饰件整体换色，以材质反差形成焦点', required: '已有非接地橡胶覆片完整改色并保留颗粒与哑光质感；不存在合适部件时改用单块鞋帮主片', forbidden: '禁止改鞋底接地面、伪造橡胶件、只做橡胶描边或用飞溅遮盖纹理' },
  { name: '单区整片渐变', wholePanel: true, style: '单区渐变：只在鞋头、中腰、外侧鞋帮或后腰后跟的皮革、合成革、TPU／塑件或非接地橡胶原裁片上承载明显渐变', required: '选定适配实体原裁片从边界到边界呈现清楚渐变；若候选是网面则改选实体覆件或取消整片渐变', forbidden: '禁止在网布、飞织或开放针织上做整片渐变、高覆盖色雾或均匀换色' },
  { name: '大Logo主视觉', wholePanel: true, style: 'Logo 主场：当外侧存在明显的大面积非金属 Logo 时，直接把 Logo 本体作为重点色面，用整面换色、渐变、喷色、描边或多字母 Logo 分色建立品牌焦点', required: '先识别 Logo 材质；皮革、合成革、TPU／塑件、非接地橡胶、闭合织物、刺绣或印刷 Logo 才可参与改色，并完整保留字形、拼写、顺序、间距、比例、方向和构成数量；没有大面积非金属 Logo 时改选一块适配实体原裁片', forbidden: '禁止绕开非金属大 Logo 只设计周边，禁止改色金属 Logo，禁止拉伸、压扁、删字、换字、错序、改方向或损坏品牌识别' },
  { name: '鞋帮图案联动', wholePanel: true, style: '鞋帮画布：把宽阔平整的外侧皮革、合成革或致密闭合织物鞋帮作为图案画布，在原裁片内部建立一个完整主图案，再让 Logo 或另一处适配外侧部位形成同语言配合', required: '先确认至少一块面积足够且可喷绘、遮罩或手绘的完整外侧鞋帮原裁片；主图案必须明显占据该裁片并保留皮纹、压纹、开孔、车线和 Logo 浮雕，再从 Logo 配色／外描边、相邻实体裁片、鞋头鞋面或外后跟中选择至少一处做同色、同形或同边缘语言的次级呼应', forbidden: '禁止只放一个孤立小图、只换底色、把图案画到网布／麂皮／鞋底／鞋舌／鞋口／内侧，或为了图案抹掉原 Logo、接缝和材质纹理' },
] as const;

export const detailDiversityFamilies: readonly DesignDiversityFamily[] = [
  { name: '速度线带', wholePanel: false, style: '动势速度带：长线条连续切过外侧裁片，强调向前运动和方向感', required: '一条主速度带贯穿前掌、中腰和后腰，并有粗细节奏', forbidden: '禁止大面积整片平涂、圆形有机斑块或静态居中构图' },
  { name: '负形留白切入', wholePanel: false, style: '负形切入：大尺度原鞋留白切入主视觉，以少量高强度颜色建立边界', required: '大留白必须成为可见主形，颜色围绕负形组织', forbidden: '禁止全覆盖、满版纹样或每块裁片都有颜色' },
  { name: '有机生长网络', wholePanel: false, style: '生物有机：细胞、液态边界和自然分叉路径形成柔软流动构图', required: '使用非对称曲线、分叉节点和疏密生长关系', forbidden: '禁止直角工程网格、竞速条带或硬边模块' },
  { name: '工程信息分区', wholePanel: false, style: '工程蓝图：结构线、节点、测量节奏和材料分区形成理性技术感', required: '沿真实结构建立精确线网、节点与层级清楚的信息分区', forbidden: '禁止自由手写、雾化云团、自然斑驳或随意飞溅' },
  { name: '手势笔触叙事', wholePanel: false, style: '街头手作：原创手势笔触、粗细变化和不规则留白形成连续叙事', required: '可见连续手势、笔触方向与有意停顿，前后呼应', forbidden: '禁止精密几何、整齐模块或仅更换裁片颜色' },
  { name: '光学波纹节奏', wholePanel: false, style: '视觉波纹：原创光学条纹、疏密变化和弧线干涉形成动感', required: '用波纹疏密、弧线干涉和局部聚焦形成主次', forbidden: '禁止自由喷雾、粗野大块或叙事符号贴图' },
  { name: '雾化喷涂流场', wholePanel: false, style: '宇宙雾化：局部色雾、颗粒密度和深浅云团形成纵深流场', required: '使用受控柔边喷涂、颗粒密度变化和明确流向', forbidden: '禁止覆盖鞋底、保护区或抹掉原材质纹理' },
  { name: '手工做旧擦染', wholePanel: false, style: '手工做旧：局部擦染、干刷和受控褪色形成手作层次', required: '可见方向性擦染、干刷密度和明确保留区', forbidden: '禁止平均覆盖整鞋、破坏原结构或把脏污当作设计' },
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

function takeAcrossShuffledCycles<T>(items: readonly T[], count: number, randomIndex: (length: number) => number) {
  const result: T[] = [];
  while (result.length < count) result.push(...shuffled(items, randomIndex).slice(0, count - result.length));
  return result;
}

export function buildBatchDiversityPlan(count: number, randomIndex: (length: number) => number) {
  const total = Math.max(0, Math.floor(count));
  if (!total) return [];
  const graphicFamily = wholePanelDiversityFamilies.find(item => item.name === '鞋帮图案联动')!;
  const colorFamilies = wholePanelDiversityFamilies.filter(item => item !== graphicFamily);
  const structuredFamilies = detailDiversityFamilies.filter(item =>
    ['速度线带', '负形留白切入', '工程信息分区', '光学波纹节奏'].includes(item.name),
  );
  const expressiveFamilies = [
    graphicFamily,
    ...detailDiversityFamilies.filter(item =>
      ['有机生长网络', '手势笔触叙事', '雾化喷涂流场', '手工做旧擦染'].includes(item.name),
    ),
  ];
  // Color and material lead the batch. A five-design review set gets two
  // color/material concepts, two structured concepts and at most one
  // expressive/graphic concept. Larger batches preserve the same balance.
  const graphicCount = total >= 5 ? Math.max(1, Math.floor(total * 0.2)) : 0;
  const colorCount = Math.min(total - graphicCount, Math.ceil(total * 0.4));
  const structuredCount = total - colorCount - graphicCount;
  return shuffled([
    ...takeAcrossShuffledCycles(colorFamilies, colorCount, randomIndex),
    ...takeAcrossShuffledCycles(structuredFamilies, structuredCount, randomIndex),
    ...takeAcrossShuffledCycles(expressiveFamilies, graphicCount, randomIndex),
  ], randomIndex);
}

export function changeMaskSimilarity(left: Uint8Array, right: Uint8Array) {
  if (left.length !== right.length || !left.length) return 0;
  let intersection = 0, union = 0;
  for (let index = 0; index < left.length; index++) {
    if (left[index] || right[index]) union++;
    if (left[index] && right[index]) intersection++;
  }
  return union ? intersection / union : 1;
}
