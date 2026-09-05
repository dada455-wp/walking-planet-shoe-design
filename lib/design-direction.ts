export const directionOptions = {
  emotion: ['自动', '自信', '冷静', '自由', '热烈', '疗愈', '神秘', '探索', '归属'],
  colorLanguage: ['自动', '同色层次', '低饱和', '高对比', '冷暖碰撞'],
  composition: ['自动', 'Block', 'Flow', 'Gradient', 'Interrupt', 'Fade', 'Edge', 'Layer', 'Spray', 'Raw Paint'],
  graphic: ['自动', '无图形', '单一原创符号', '抽象线面', '少量手绘'],
  logo: ['自动', '保留原色原形', '同色调', '色彩突出'],
  risk: ['Safe', 'Fresh', 'Bold', 'Experimental'],
} as const;
export type DesignDirection = { [K in keyof typeof directionOptions]: (typeof directionOptions)[K][number] } & { trendWeight: number };
export const defaultDirection: DesignDirection = { emotion: '自动', colorLanguage: '自动', composition: '自动', graphic: '自动', logo: '自动', risk: 'Fresh', trendWeight: 0.5 };
type Candidate = { id: string; status: string; category: string; creativeRisk: number; trendScore: number; emotion: string[]; designDna?: { colorTension: number; colorRelation: string } };
const riskTargets = { Safe: 0.2, Fresh: 0.45, Bold: 0.7, Experimental: 0.9 };

// All levels share the same production rules; this only changes inspiration preference.
export function directionWeight(entry: Candidate, direction: DesignDirection) {
  if (entry.status !== 'active' || entry.category === 'rule') return 0;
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
  const logos = { 自动: '遵循参考Logo色彩关系及原鞋边界', 保留原色原形: 'Logo保持原颜色、位置、大小与形态', 同色调: 'Logo仅改为同色调，保持位置、大小、形态与识别性', 色彩突出: 'Logo仅通过强调色与背景色差突出，保持位置、大小、形态与识别性' };
  const risk = { Safe: '小幅变异，成熟比例，单一焦点', Fresh: '适度变异强调色位置或构图重心', Bold: '允许更强颜色反差与非惯常比例，但保持整体平衡', Experimental: '探索非惯常颜色关系与表达组合，所有制作及原鞋保护规则仍然有效' };
  return `本批设计方向（控制抽象参考的转译，非额外装饰）：情绪=${direction.emotion}；颜色语言=${colors[direction.colorLanguage]}；构图=${direction.composition}；图形=${graphics[direction.graphic]}；Logo=${logos[direction.logo]}；创造风险=${direction.risk}：${risk[direction.risk]}。Color第一，Color Composition第二，再看整体平衡与Logo；Color Collision不等于Color Chaos。鞋头配色服务整体。自检尺度：3米看整体颜色，1米看构图，30厘米看细节；这只是生成自检要求，不代表通过独立视觉审稿。`;
}
