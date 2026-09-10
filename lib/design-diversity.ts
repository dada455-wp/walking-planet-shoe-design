export type DesignDiversityFamily = {
  name: string;
  wholePanel: boolean;
  style: string;
  required: string;
  forbidden: string;
};

export const wholePanelDiversityFamilies: readonly DesignDiversityFamily[] = [
  { name: '鞋头主片整色', wholePanel: true, style: '鞋头色面：只把鞋头鞋面完整裁片从边界到边界整体换色，以原色周边留白形成强对比和整体感', required: '鞋头鞋面完整原裁片独立成为高覆盖主视觉；其他区域可以保持原样或只作极少呼应', forbidden: '禁止用线条、描边、喷点、飞溅、手绘或小 Logo 换色代替完整鞋头色面' },
  { name: '中腰主片整色', wholePanel: true, style: '中腰色面：只把面积最大的外侧中腰皮革或合成革裁片整体换色，以原色前后区域衬托主色', required: '中腰主裁片必须从接缝到接缝高覆盖改色；前掌与后腰允许完整保留原样', forbidden: '禁止把主色缩到结构线、Logo 周边、渐变光晕或局部喷绘' },
  { name: '后腰后跟整色', wholePanel: true, style: '后段色面：外侧后腰或外后跟的一块完整裁片成为高辨识度后段色块，其他区域克制留白', required: '外侧后腰或外后跟至少一块完整原裁片独立改色，并与原鞋主色形成清楚对比', forbidden: '禁止只有后跟小点缀、细边滚色、文字、线稿或颗粒效果' },
  { name: '外侧鞋帮多片配色', wholePanel: true, style: '鞋帮配色：外侧鞋帮两至四块完整现有裁片分别承担主色、辅色和强调色', required: '至少两块不同位置的完整外侧鞋帮裁片从边界到边界改色，颜色面积层级必须一眼可见', forbidden: '禁止平均碎片化、只改鞋带和 Logo、只画线或只在边缘喷色' },
  { name: '前中后三段配色', wholePanel: true, style: '三段色域：鞋头鞋面、中腰、后腰或外后跟以三个完整原裁片形成前中后连续配色', required: '前、中、后三个区域各至少一块完整现有裁片改色，使用明确的主色、辅色、强调色比例', forbidden: '禁止用贯穿线、手绘轨迹或雾化背景假装覆盖三个区域' },
  { name: '皮革大色面', wholePanel: true, style: '皮革色块：识别一至三块皮革或合成革原裁片并做完整表面着色，以色面面积和光泽对比组织外侧', required: '至少一块适合着色的皮革或合成革完整原裁片整体换色，同时保留皮纹、压纹、开孔和车线', forbidden: '禁止换材、抹平皮纹、只加图案、干刷痕迹或细线描边' },
  { name: 'TPU塑件大色面', wholePanel: true, style: '塑件色块：只把原鞋已有 TPU 或塑料外覆件作为完整强调色面，周边可保持原样', required: '已有 TPU／塑料件整体改色且保留完整边界、光泽和结构；不存在合适部件时改用单块皮革主片', forbidden: '禁止新增塑料结构、只改塑件小边缘、用荧光线或喷雾代替整体着色' },
  { name: '橡胶覆片大色面', wholePanel: true, style: '橡胶色块：只把原鞋已有非接地橡胶包覆或装饰件整体换色，以材质反差形成焦点', required: '已有非接地橡胶覆片完整改色并保留颗粒与哑光质感；不存在合适部件时改用单块鞋帮主片', forbidden: '禁止改鞋底接地面、伪造橡胶件、只做橡胶描边或用飞溅遮盖纹理' },
  { name: '单区整片渐变', wholePanel: true, style: '单区渐变：在鞋头、中腰、外侧鞋帮或后腰后跟中任选一个完整原裁片承载明显渐变，其他区域留白', required: '一个选定完整原裁片从边界到边界呈现清楚的双色或三色渐变，也可再选择一块邻接裁片延续终点色', forbidden: '禁止把渐变缩成 Logo 光晕、细边、局部喷雾或同时铺满所有区域' },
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
  const wholePanelCount = Math.ceil(total * 0.5);
  return shuffled([
    ...takeAcrossShuffledCycles(wholePanelDiversityFamilies, wholePanelCount, randomIndex),
    ...takeAcrossShuffledCycles(detailDiversityFamilies, total - wholePanelCount, randomIndex),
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
