export type DesignDiversityFamily = {
  name: string;
  wholePanel: boolean;
  style: string;
  required: string;
  forbidden: string;
};

export const wholePanelDiversityFamilies: readonly DesignDiversityFamily[] = [
  { name: '整片色域主场', wholePanel: true, style: '整片色域：一个完整外侧大裁片承担绝对主色域，以面积、留白和边界取胜', required: '至少一块完整现有外侧裁片成为高覆盖主视觉，主辅面积清楚', forbidden: '禁止缩成细线、零散小色块或只有 Logo 换色' },
  { name: '雾化喷涂流场', wholePanel: true, style: '宇宙雾化：大面积色雾、颗粒密度和深浅云团形成纵深流场', required: '使用大面积柔边喷涂、颗粒密度变化和明确流向', forbidden: '禁止整齐硬边模块、平均分区或只有纯色平涂' },
  { name: '硬边模块对撞', wholePanel: true, style: '粗野主义模块：大体块、硬边切割和明显重量对比，画面直接有力', required: '用完整裁片和大尺度硬边色块建立不对称重量关系', forbidden: '禁止柔和雾化、细密线稿或平均大小的装饰块' },
  { name: '整片渐变纵深', wholePanel: true, style: '整片渐变：完整外侧主裁片承载清晰双色或三色渐变，并向邻接裁片延续终点色', required: '渐变必须覆盖完整主裁片并形成前后或上下方向', forbidden: '禁止只在 Logo 周围做小光晕或仅局部过渡' },
  { name: 'Logo品牌主场', wholePanel: true, style: 'Logo 中心：保持原 Logo 身份，以等比放大或强背景反差统领完整外侧构图', required: 'Logo 作为唯一主焦点，外围完整裁片用大面积色域导向品牌', forbidden: '禁止增加第二符号焦点、改变 Logo 形状或把 Logo 缩成普通点缀' },
  { name: '整片做旧擦染', wholePanel: true, style: '手工做旧：完整外侧裁片使用大面积擦染、干刷和受控褪色形成手作层次', required: '完整裁片可见方向性擦染、干刷密度和保留区', forbidden: '禁止光滑纯色块、精密工程线或均匀喷雾' },
] as const;

export const detailDiversityFamilies: readonly DesignDiversityFamily[] = [
  { name: '速度线带', wholePanel: false, style: '动势速度带：长线条连续切过外侧裁片，强调向前运动和方向感', required: '一条主速度带贯穿前掌、中腰和后腰，并有粗细节奏', forbidden: '禁止大面积整片平涂、圆形有机斑块或静态居中构图' },
  { name: '负形留白切入', wholePanel: false, style: '负形切入：大尺度原鞋留白切入主视觉，以少量高强度颜色建立边界', required: '大留白必须成为可见主形，颜色围绕负形组织', forbidden: '禁止全覆盖、满版纹样或每块裁片都有颜色' },
  { name: '有机生长网络', wholePanel: false, style: '生物有机：细胞、液态边界和自然分叉路径形成柔软流动构图', required: '使用非对称曲线、分叉节点和疏密生长关系', forbidden: '禁止直角工程网格、竞速条带或硬边模块' },
  { name: '工程信息分区', wholePanel: false, style: '工程蓝图：结构线、节点、测量节奏和材料分区形成理性技术感', required: '沿真实结构建立精确线网、节点与层级清楚的信息分区', forbidden: '禁止自由手写、雾化云团、自然斑驳或随意飞溅' },
  { name: '手势笔触叙事', wholePanel: false, style: '街头手作：原创手势笔触、粗细变化和不规则留白形成连续叙事', required: '可见连续手势、笔触方向与有意停顿，前后呼应', forbidden: '禁止精密几何、整齐模块或仅更换裁片颜色' },
  { name: '光学波纹节奏', wholePanel: false, style: '视觉波纹：原创光学条纹、疏密变化和弧线干涉形成动感', required: '用波纹疏密、弧线干涉和局部聚焦形成主次', forbidden: '禁止自由喷雾、粗野大块或叙事符号贴图' },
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
  const wholePanelCount = Math.ceil(total * 0.6);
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
