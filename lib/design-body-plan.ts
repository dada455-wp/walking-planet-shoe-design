import type { DesignSurfaceId, ShoeDesignOpportunity } from './shoe-design-opportunity';
import type { DesignIntentContract } from './design-intent-contract';

export type DesignPriority = 'body-led' | 'relationship-led' | 'lace-led';
export type BodyDesignPlan = {
  version: 1; primaryRegions: DesignSurfaceId[]; supportRegions: DesignSurfaceId[];
  grouping: string; scale: string; direction: string; density: string;
  resourceRoles: { resourceId: string; role: 'lead'|'response'; instruction: string }[];
  executionKey: string; instruction: string; withoutLacesCheck: string;
};
export function resolveDesignPriority(intent: string, requested: DesignPriority = 'relationship-led'): DesignPriority {
  const clauses = intent.split(/[，,。；;\n]/u).map(value=>value.trim()).filter(Boolean);
  const positive = clauses.filter(value=>!/(?:不要|不能|不可|禁止|不许|避免|不以|不让)/u.test(value)).join('；');
  if (/鞋(?:身|面).{0,12}(?:为主|主角|主设计|主导)|(?:鞋带|带子).{0,8}(?:辅助|从属|点睛)/u.test(positive)) return 'body-led';
  if (/(?:鞋带|粗绳|带子).{0,10}(?:为主|主角|主焦点|主导)|实体焦点/u.test(positive)) return 'lace-led';
  if (clauses.some(value=>/(?:不要|不能|不可|禁止|不许|避免).*(?:鞋带|粗绳|带子).{0,10}(?:为主|主角|主焦点|主导)/u.test(value))) return 'body-led';

  return requested;
}
export function buildBodyDesignPlan(input: { mechanism: string; form: string; opportunity: ShoeDesignOpportunity; surfaces: readonly DesignSurfaceId[]; primarySurfaces?: readonly DesignSurfaceId[]; lacePrimary?: boolean; intent: DesignIntentContract }): BodyDesignPlan {
  const { mechanism, form, opportunity, intent } = input;
  const surfaces: DesignSurfaceId[] = input.surfaces.filter(id => id !== 'logo' && id !== 'laces');
  const main = opportunity.mainSurfaceId && surfaces.includes(opportunity.mainSurfaceId) ? opportunity.mainSurfaceId : surfaces[0];
  const sharedField = /cross-panel|panel-architecture|directional-gradient|transparent|chromatic|light-field/.test(mechanism);
  const paired = /fore-rear|end-to-end/.test(mechanism) || form === 'end-to-end-dialogue';
  const graphic = /pixel|logo-symbol|glyph/.test(form) || !form && /hero/.test(mechanism);
  const patterned = /pattern|motif|density|grain|texture|patina/.test(form + mechanism);
  const grouping = paired ? '前后不等量对话' : sharedField ? '多个获准实体面关联同一主场，保持分层' : graphic ? '可辨主图形、真实遮挡与负空间' : patterned ? '有聚散的纹样或肌理群组' : /cage|structure/.test(mechanism) ? '原结构分组的图底层级' : '主形与相邻实体面的面积关系';
  const broad = ['broad','all-eligible'].includes(intent.coverage) || ['panoramic','linked'].includes(opportunity.coverageMode);
  const scale = intent.coverage === 'local' ? '局部主形，近看内容仍可丰富' : graphic ? '在主载体内完成正常整鞋尺寸可读的完整主图轮廓、内部结构及留白，不退成一串微小符号；按真实遮挡分层，不放大原标'
    : form === 'broad-brush-field' ? '主笔势有宽面、方向和由密到疏的收尾，保留笔刷内部肌理，不退成等宽细线'
    : ['existing-panel-color-map','filled-color-field','panel-collage','structure-color-hierarchy'].includes(form) ? '按真实可绘裁片的完整宽度组织色面、渐变或明暗分区；简单鞋用原有完整面建立主次，不新增骨架，也不只染接缝边'
    : ['surface-texture-field','tonal-shadow-pattern'].includes(form) ? '纹样或旧化成片聚散，有大尺度群组和安静对照；不平均撒小点，不靠每条接缝描边'
    : form === 'structural-contour-reading' ? '完整漫画线画有长主线、局部阴影或高光和停顿，粗细有主次；不平均描遍接缝'
    : broad ? '完整色场或大尺度主形' : '整组可读的中尺度关系';
  const direction = main === 'heel' || main === 'quarter' ? '后部起势向前承接' : main === 'toe' || main === 'forefoot' ? '前部起势向后收束' : main === 'sidewall' ? '低位横向体量与鞋面回应' : sharedField ? '跨区域统一体量，保留真实接缝' : '中段主场与两端有差别的回应';
  const density = intent.richness === 'rich' ? '同一主题的远近尺度、密集段与缓冲段协同，不能平均铺遍每个骨架单元' : intent.richness === 'quiet' ? '以面积、明暗或留白建立清楚主次，不用配件补成主设计' : patterned ? '密度随主场聚散，其他区域承担不同密度' : '主形与响应有尺度差，允许完整统一色场而非强制局部少改';
  const primaryRegions = input.primarySurfaces ? surfaces.filter(id=>input.primarySurfaces!.includes(id)) : sharedField && broad ? surfaces : main ? [main] : [];
  const supportRegions = surfaces.filter(id => !primaryRegions.includes(id));
  const resourceRoles = surfaces.map(id => ({resourceId:`region:${id}`,role:primaryRegions.includes(id)?'lead' as const:'response' as const,instruction:primaryRegions.includes(id)?`${id}承载${grouping}；${scale}`:`${id}按${direction}作同源回应，不把同一图案/旧化强度等量复制到此处`}));
  // Group identical duties without losing the identity of any actual carrier.
  // The typed per-resource records remain unchanged for execution and review.
  const groupedDuties = new Map<string, string[]>();
  for (const item of resourceRoles) {
    const surface = item.resourceId.slice(7);
    const duty = (item.instruction.startsWith(surface) ? item.instruction.slice(surface.length) : item.instruction)
      .replace(`承载${grouping}；${scale}`, '执行上述主场分组与尺度')
      .replace(`按${direction}作同源回应`, '按上述走向作同源回应');
    groupedDuties.set(duty, [...(groupedDuties.get(duty) || []), surface]);
  }
  const executionKey = JSON.stringify({primaryRegions,grouping,scale,direction,density,form,coverage:intent.coverage});
  return {version:1,primaryRegions,supportRegions,grouping,scale,direction,density,resourceRoles,executionKey,
    instruction:`鞋身构成=${grouping}；尺度=${scale}；走向=${direction}；疏密=${density}；区域职责=${[...groupedDuties].map(([duty,regions])=>`${regions.join('+')}${duty}`).join('；')}。原Logo、网孔、轮廓和未授权面保真；这些是位置职责，不是已确认材质或新裁片。`,
    withoutLacesCheck:input.lacePrimary ? '鞋带为本稿明确主焦点；鞋身以统一面积、疏密和颜色职责辅助，不另争主角。' : '暂时忽略新增鞋带后，鞋身仍须有独立可辨的主形、面积分组和重心；完整裁片配色与面积关系可以独立成立，不强制添加图形；换色不冒充另一种结构。'};
}

export function fineClosureOverlayPreset() {
  return { designPriority: 'body-led' as const, closureSystem: 'quicklace' as const, laceTreatment: 'external-loops' as const };
}
