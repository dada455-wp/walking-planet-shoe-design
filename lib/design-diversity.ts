export type DesignDiversityKind = 'color' | 'finish' | 'structure' | 'graphic';

export type DesignDiversityFamily = {
  name: string;
  kind: DesignDiversityKind;
  wholePanel: boolean;
  graphicCount: 0 | 1;
  style: string;
  required: string;
  forbidden: string;
};

// Nine parent DNA families consolidate detailed library entries without
// deleting or rewriting any saved reference.
export const wholePanelDiversityFamilies: readonly DesignDiversityFamily[] = [
  { name: 'CLEAN TONAL｜净色同调', kind: 'color', wholePanel: true, graphicCount: 0, style: '同一色相的深浅分区与大留白，以完整裁片、Logo 对比和精确边界完成设计', required: '选择一至两块适配的完整皮革、合成革、TPU／塑件或非接地橡胶裁片，建立明确同色阶主辅关系', forbidden: '禁止花卉、文字、数字、符号、喷点、飞溅、涂鸦、手绘插画和零散贴图' },
  { name: 'SIGNAL COLOR BREAK｜信号撞色', kind: 'color', wholePanel: true, graphicCount: 0, style: '中性色大底被一个高辨识强调色切入，使用完整色面或 Logo 色彩形成直接记忆点', required: '大底色与一个信号色必须形成清楚面积差；信号色集中在一块主裁片、Logo 或一条硬边区域', forbidden: '禁止多色平均分配，禁止花卉、文字、数字、符号、喷点、飞溅和手绘图案' },
  { name: 'PASTEL PANEL SPLIT｜粉彩分片', kind: 'color', wholePanel: true, graphicCount: 0, style: '两至三种低或中饱和粉彩按原裁片分区，以原鞋中性色缓冲并保留轻盈感', required: '主辅粉彩必须落在边界完整的适配原裁片上，并以一个深色或原鞋留白稳定视觉重心', forbidden: '禁止彩虹平均铺满，禁止花卉、文字、符号、喷点、飞溅、手绘插画和甜腻贴花' },
  { name: 'TONAL LUXURY｜低调奢华', kind: 'color', wholePanel: true, graphicCount: 0, style: '低张力综合色、深浅层级、克制 Logo 与大面积原材质留白形成高级感', required: '用一至两个近色完整色面和材质明暗建立层次，强调色不超过可设计面积的约 10%', forbidden: '禁止高密度装饰、随机符号、花卉、文字、喷点、飞溅和明显手绘痕迹' },
  { name: 'HERITAGE PATINA｜复古包浆', kind: 'finish', wholePanel: true, graphicCount: 0, style: '在一块适配闭合表面上用受控擦染、褪色或干刷表现时间感，其他区域保持干净', required: '只选择一种表面效果修饰，并集中在裁片边缘、折弯区或单一主色域；必须保留材质纹理', forbidden: '禁止均匀撒脏、伪造破损、叠加第二种效果，禁止花卉、文字、符号、喷点和插画' },
  { name: 'METALLIC SURFACE｜金属表面', kind: 'finish', wholePanel: true, graphicCount: 0, style: '用银、旧金、枪灰或变彩金属漆的哑亮关系组织一个完整表面，不增加金属零件', required: '选择一块适配皮革、合成革、TPU／塑件或非接地橡胶原裁片，执行单一金属视觉效果并保留原结构', forbidden: '禁止换材、新增五金、镜面覆盖整鞋，禁止花卉、文字、符号、喷点、飞溅和手绘插画' },
] as const;

export const detailDiversityFamilies: readonly DesignDiversityFamily[] = [
  { name: 'STRUCTURAL PATH｜结构路径', kind: 'structure', wholePanel: false, graphicCount: 0, style: '沿真实接缝、受力方向或 Logo 走向建立一条主路径，以粗细、停顿和负形形成速度或工程感', required: '只能有一条主路径骨架，贯穿两个或三个允许区域；次级线仅用于解释主路径节奏', forbidden: '禁止花卉、文字、数字、符号、喷点、飞溅、涂鸦、手绘插画和多套线网' },
  { name: 'SPECTRUM FLOW｜光谱流场', kind: 'structure', wholePanel: false, graphicCount: 0, style: '一条受控渐变或幻彩流带随鞋体曲率移动，大面积区域保持安静原色或深色', required: '只允许一条连续流场，必须有明确起点、方向和收束；颜色变化服务同一条路径', forbidden: '禁止平均彩虹铺满、满版波纹、花卉、文字、符号、喷点、飞溅和独立插画' },
  { name: 'FULL CANVAS GRAPHIC｜完整画布图形', kind: 'graphic', wholePanel: true, graphicCount: 1, style: '把一块宽阔平整的外侧皮革、合成革或致密闭合织物裁片作为唯一图形画布', required: '只建立一个完整原创主图形；它必须占据主裁片并形成远看焦点，可由 Logo 或一处适配部位做低密度呼应', forbidden: '禁止第二套图形、满鞋贴花、随机文字、复制角色／品牌／艺术作品，禁止进入网布、麂皮、鞋底、鞋舌、鞋口或内侧' },
] as const;

export const designDiversityFamilies = [...wholePanelDiversityFamilies, ...detailDiversityFamilies] as const;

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
  const color = designDiversityFamilies.filter(item => item.kind === 'color');
  const finish = designDiversityFamilies.filter(item => item.kind === 'finish');
  const structure = designDiversityFamilies.filter(item => item.kind === 'structure');
  const graphic = designDiversityFamilies.filter(item => item.kind === 'graphic');
  const graphicCount = total >= 5 ? Math.max(1, Math.floor(total * 0.2)) : 0;
  const finishCount = total >= 3 ? Math.max(1, Math.floor(total * 0.2)) : 0;
  const structureCount = total >= 2 ? Math.max(1, Math.floor(total * 0.2)) : 0;
  const colorCount = total - graphicCount - finishCount - structureCount;
  return shuffled([
    ...takeAcrossShuffledCycles(color, colorCount, randomIndex),
    ...takeAcrossShuffledCycles(finish, finishCount, randomIndex),
    ...takeAcrossShuffledCycles(structure, structureCount, randomIndex),
    ...takeAcrossShuffledCycles(graphic, graphicCount, randomIndex),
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

export function changeMaskCoverage(mask: Uint8Array) {
  if (!mask.length) return 0;
  return mask.reduce((sum, value) => sum + (value ? 1 : 0), 0) / mask.length;
}

// designChangeMask is an 8 x 5 grid. The last row is mostly ground outsole;
// row 3 is the visible upper edge / non-ground-contact sidewall band.
export function changeMaskSidewallParticipation(mask: Uint8Array) {
  if (mask.length !== 40) return 0;
  let changed = 0;
  for (let column = 0; column < 8; column++) changed += mask[3 * 8 + column] ? 1 : 0;
  return changed / 8;
}

export function changeMaskLinkedZoneCount(mask: Uint8Array) {
  if (mask.length !== 40) return 0;
  const zoneChanged = (columns: number[], rows: number[]) => rows.some(row => columns.some(column => Boolean(mask[row * 8 + column])));
  return [
    zoneChanged([0, 1, 2], [1, 2, 3]),
    zoneChanged([2, 3, 4, 5], [1, 2, 3]),
    zoneChanged([5, 6, 7], [1, 2, 3]),
    zoneChanged([0, 1, 2, 3, 4, 5, 6, 7], [3]),
  ].filter(Boolean).length;
}
