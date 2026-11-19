import type { BodyDesignPlan } from './design-body-plan';
import type { DesignSurfaceId } from './shoe-design-opportunity';
import type { SpatialGoal } from './structure-space-plan';

export type { SpatialGoal } from './structure-space-plan';

/** Relative preferences within already eligible candidates, never eligibility or quotas. */
export function spatialCompositionScore(goal: SpatialGoal, mechanism: string, mainSurface?: DesignSurfaceId): number {
  if (goal === 'open') return 0;
  const key = mechanism.split('::')[0];
  let method = 0;
  let placement = 0;
  switch (goal) {
    case 'preserve-air':
      if (/negative-space|structural-contour|cage-window|transparent-overlap/.test(key)) method = 2;
      else if (/panel-inlay|material-finish|micro-macro|cross-panel|structure/.test(key)) method = 1;
      // Readable figure/ground is compatible with rich or fully recolored surfaces.
      break;
    case 'add-forefoot-volume':
      if (/panel-architecture|cross-panel|shadow-relief|fore-rear/.test(key)) method = 2;
      else if (/hero-graphic|interlocking|transparent-overlap|material-finish/.test(key)) method = 1;
      placement = mainSurface === 'forefoot' ? 1.5 : mainSurface === 'toe' ? 1 : 0;
      break;
    case 'connect-motion':
      if (/directional|material-density-flow|structural-contour|organic-network/.test(key)) method = 2;
      else if (/cross-panel|fore-rear|gesture|structural-cage/.test(key)) method = 1;
      placement = mainSurface === 'midfoot' ? 1 : ['forefoot', 'quarter', 'sidewall'].includes(mainSurface || '') ? .5 : 0;
      break;
    case 'shift-weight':
      if (/fore-rear|sidewall-story|hero-graphic|panel-architecture/.test(key)) method = 2;
      else if (/material-finish|negative-space|micro-macro|directional/.test(key)) method = 1;
      placement = ['forefoot', 'heel', 'sidewall'].includes(mainSurface || '') ? .5 : 0;
      break;
    case 'rhythm-contrast':
      if (/density|motif|registered-echo|micro-macro|interlocking/.test(key)) method = 2;
      else if (/gesture|structural-contour|carrier-pattern|material-finish/.test(key)) method = 1;
      break;
    default:
      return 0;
  }
  return method + placement;
}

const bodyRegionLabels: Partial<Record<DesignSurfaceId, string>> = {
  toe: '鞋头获准面', forefoot: '前掌获准面', midfoot: '中腰获准面',
  quarter: '后腰获准面', heel: '独立后跟获准面', sidewall: '非接地侧墙获准面',
};
const spatialContainment = '仅在此资源原有获准范围与适配工艺内执行；原图材质、边界或承载关系未知时保留并待核对';

type SpatialTreatment = {
  grouping: string;
  scale: string;
  direction: string;
  density: string;
  role: (surface: DesignSurfaceId, lead: boolean) => string;
  review: string;
};

/**
 * Refines the actual surface plan after carrier selection. This function has no
 * authority to select new surfaces, reassign layer carriers, add physical volume,
 * recognize materials, or change the coverage/richness/color intent contract.
 */
export function applySpatialBodyPlan(bodyPlan: BodyDesignPlan, goal: SpatialGoal, structureFamilyIds: readonly string[] = []): BodyDesignPlan {
  if (goal === 'open') return bodyPlan;
  const regionIds = new Set([...bodyPlan.primaryRegions, ...bodyPlan.supportRegions]);
  const regionFor = (resourceId: string): DesignSurfaceId | undefined => {
    if (!resourceId.startsWith('region:')) return undefined;
    const surface = resourceId.slice(7) as DesignSurfaceId;
    return regionIds.has(surface) && bodyRegionLabels[surface] ? surface : undefined;
  };
  const actualSurfaces = bodyPlan.resourceRoles.map(item => regionFor(item.resourceId)).filter((id): id is DesignSurfaceId => Boolean(id));
  if (!actualSurfaces.length) return bodyPlan;
  const hasFront = actualSurfaces.some(id => id === 'forefoot' || id === 'toe');
  const hasMidfoot = actualSurfaces.includes('midfoot');
  const occupiedForefoot = structureFamilyIds.includes('existing_forefoot_strap_plus_lacing');
  const main = bodyPlan.primaryRegions.find(id => actualSurfaces.includes(id));
  const mainLabel = main ? bodyRegionLabels[main]! : '既有鞋身从属面';
  const treatments: Record<Exclude<SpatialGoal, 'open'>, SpatialTreatment> = {
    'preserve-air': {
      grouping: '以主形与可读间隙组织图底，原廓形与既有开口持续可辨',
      scale: '主形可宽大或细密，尺度与原鞋长宽和开口成比例，不用小面积替代空间可读性',
      direction: '顺原廓形与真实裁片边界组织走向，在真实空隙处分段对位，不用色面补桥封口',
      density: '把密集内容组织在主形内，邻接边缘有清楚层次；缓冲可用新底色或对比，不强制露原色、减色或极简',
      role: (surface, lead) => `${bodyRegionLabels[surface]}${lead ? '承载完整主形并保持周边间隙可读' : '用边缘与主场分级，不封闭真实开口'}；已授权的整片换色和丰富细节继续执行`,
      review: '廓形、真实开口和主场之间能否分清？若密集装饰糊成一团，调整边缘和图底层级，不自动删去已要求的丰富度或改色面积。',
    },
    'add-forefoot-volume': {
      grouping: occupiedForefoot
        ? '核对既有前掌宽带占位，以现有量感与上方承接分组，避免前掌重复堆重'
        : hasFront ? '前部获准色面聚合为可读视觉体块，与原中后部建立比例关系' : '在现有鞋身主从关系内调整前向阅读，前部无载体时不伪造前掌设计',
      scale: occupiedForefoot
        ? '若原图确认前掌已被宽带占据，保持其现有体量，不再用重复宽块或厚感把前掌压短'
        : '同一前部区域内合并零碎视觉信息，使用相对完整的形与明暗体块；保持原鞋实体厚度和轮廓',
      direction: occupiedForefoot
        ? hasMidfoot ? '若原图证实宽带占位，可在已获准中腰实体面朝鞋喉方向组织上方承接；遇鞋舌、闭合系统或保护边界即停止' : '前掌若已有宽带，不重复向其叠量；本稿没有获准中腰承接面，保持现有落位，不向鞋喉补造载体'
        : hasFront ? '前部获准面聚合后向现有中后部收束，跨缝只在已有设计载体内分段回应' : '前掌未进入本稿可执行资源，只调整已有面内部的朝前方向，不越界填空',
      density: occupiedForefoot ? '现有前掌体块与周边细节形成不同密度，已有宽带不再重复加重' : '前部内容由聚合到收束，后部按原主次回应；聚合不是增加颜料厚度或制造实体鼓包',
      role: (surface, lead) => occupiedForefoot
        ? surface === 'forefoot' || surface === 'toe'
          ? `${bodyRegionLabels[surface]}先核对原宽带占位；若已形成量感，只以边界和同源色彩组织现有体块，不重复堆重`
          : surface === 'midfoot'
            ? '仅在本已获准且原图确认的中腰实体面形成向鞋喉的上方承接，鞋舌与闭合系统保持原样'
            : `${bodyRegionLabels[surface]}按现有${lead ? '主' : '辅'}职责平衡前部，不能借此向前掌新增载体`
        : surface === 'forefoot' || surface === 'toe'
          ? `${bodyRegionLabels[surface]}在现有${lead ? '主' : '辅'}职责内通过完整色形、尺度或明暗聚合视觉量感，保持实际厚度`
          : `${bodyRegionLabels[surface]}保留现有${lead ? '主' : '辅'}职责，以面积和对比回应前向量感，不能冒充新增前掌层`,
      review: '前部视觉量感是否与后部更连贯，还是被压得短重？二维分组不等于新增实体体积；需要离面层时另走明确授权的实体合同及固定、屈曲、压脚验证。',
    },
    'connect-motion': {
      grouping: '现有主形、相邻节点和两端形成同向承接，保留真实分区',
      scale: '主势与回声有宽窄及长短变化，连接可以由大色面或细节完成，不把所有表达缩成一根细线',
      direction: `沿${mainLabel}已有主势连接实际获准节点；单一载体在面内形成起止，多面在接缝处分段对位，未获准间隙不补桥`,
      density: '密度沿同一动势聚散，转折和收尾有停顿，不把每一裁片独立做同样渐变',
      role: (surface, lead) => `${bodyRegionLabels[surface]}${lead ? '确立本稿主势与明确起止' : '沿同源方向作有长短差的承接或回声'}，遇真实空隙停止，不通过新增绳、缝线或裁片实现连接`,
      review: '第一阅读能否沿既有主形到达真实节点？若只增加一条无关横线或越过保护区，撤回该连接。',
    },
    'shift-weight': {
      grouping: '现有主读区与响应区以不等量面积、明暗和表面反差重新分配视觉重量',
      scale: `${mainLabel}维持现有职责，调整其内部主形与邻近回应的相对尺度；不要求前后各加一件才能平衡`,
      direction: `第一阅读落在${mainLabel}的既定层级，再沿现有响应面或同面细节转移；不预设必须前重或后重`,
      density: '焦点与回声使用不等量密度和对比，避免小块高反光意外压过主形；仅用已经许可的表面工艺',
      role: (surface, lead) => `${bodyRegionLabels[surface]}${lead ? '以主形尺度、明暗或获准光泽组织主要视觉重量' : '降低与主读区竞争的同级对比，保留已要求的覆盖和细节'}；没有实体质量、支撑或稳定性结论`,
      review: '第一眼是否落在既定重点，后续阅读是否清楚？视觉重心不等于物理重心；不能从色块或光泽推断支撑、安全或舒适。',
    },
    'rhythm-contrast': {
      grouping: '在同一主题内组织大小节拍与密疏对照，让已有结构与表面内容分级',
      scale: '宽块与细节、长段与短段采用有差别的相对尺度，不机械复制同宽、等距、等量单元',
      direction: '节拍顺原鞋裁片或原有闭合的可见方向变化，停顿与转折由真实边界决定，不重排原孔位或闭合路径',
      density: '相邻组形成快慢、疏密和强弱关系；丰富内容可在密集组内继续展开，不按固定件数、层数或色数配额删减',
      role: (surface, lead) => `${bodyRegionLabels[surface]}${lead ? '建立可辨的大节拍与内部细节差' : '以不同间距、尺度或对比回应主节拍'}；只改此面已有设计关系，不凭节奏要求增加孔、环或实体带`,
      review: '去掉风格名称后，能否仍看出大小、宽窄、疏密的关系？若每个单元等量争焦点，先重排现有内容，不自动增加第三种配件。',
    },
  };
  const treatment = treatments[goal];
  if (!treatment) return bodyPlan;
  // Preserve the independent scope, richness and base-color requirements carried
  // by the original fields; refine their spatial execution rather than replacing them.
  const grouping = `${bodyPlan.grouping}；空间组织=${treatment.grouping}`;
  const scale = `${bodyPlan.scale}；相对尺度=${treatment.scale}`;
  const direction = treatment.direction;
  const density = `${bodyPlan.density}；空间节奏=${treatment.density}`;
  const resourceRoles = bodyPlan.resourceRoles.map(item => {
    const surface = regionFor(item.resourceId);
    return surface ? { ...item, instruction: `${item.instruction}；空间职责=${treatment.role(surface, item.role === 'lead')}；${spatialContainment}` } : { ...item };
  });
  const executionKey = JSON.stringify({ source: bodyPlan.executionKey, spatialGoal: goal,
    primaryRegions: bodyPlan.primaryRegions, supportRegions: bodyPlan.supportRegions,
    grouping, scale, direction, density, resourceRoles });
  return {
    ...bodyPlan, primaryRegions: [...bodyPlan.primaryRegions], supportRegions: [...bodyPlan.supportRegions],
    grouping, scale, direction, density, resourceRoles, executionKey,
    instruction: `鞋身构成=${grouping}；尺度=${scale}；走向=${direction}；疏密=${density}；区域职责=${resourceRoles.map(item => item.instruction).join('；')}。位置、覆盖、原色职责、丰富度和明确区域色继续服从原合同；空间目标不授权新材质、新载体、开孔或实体体积。原Logo、纹理、网孔、廓形和未授权面保持真实，未知材质不因空间目标变为已确认。`,
    withoutLacesCheck: `${bodyPlan.withoutLacesCheck} 空间检查：${treatment.review}`,
  };
}

/** Lossless grouping of repeated duties for the bounded generation task card. */
export function spatialBodyPrompt(bodyPlan: BodyDesignPlan): string {
  const duties = new Map<string, { role: string; resourceIds: string[]; instruction: string }>();
  for (const item of bodyPlan.resourceRoles) {
    const surface = item.resourceId.startsWith('region:') ? item.resourceId.slice(7) as DesignSurfaceId : undefined;
    let instruction = item.instruction.replace(`；${spatialContainment}`, '');
    // Region identity is retained beside each group. Removing only its repeated
    // label permits identical duties to share one instruction, without slicing.
    if (surface && bodyRegionLabels[surface]) {
      if (instruction.startsWith(surface)) instruction = instruction.slice(surface.length);
      instruction = instruction.replaceAll(bodyRegionLabels[surface]!, '本组');
    }
    // The four headers below already own these exact descriptions. Keep every
    // resource and its additional spatial duty, referring only the duplicate.
    const grouping = bodyPlan.grouping.split('；空间组织=')[0];
    const scale = bodyPlan.scale.split('；相对尺度=')[0];
    const direction = bodyPlan.direction.split('；方向组织=')[0];
    instruction = instruction.replace(`承载${grouping}；${scale}`, '执行上述分组与尺度')
      .replace(`按${direction}作同源回应`, '按上述走向作同源回应');
    const key = `${item.role}:${instruction}`;
    const group = duties.get(key);
    if (group) group.resourceIds.push(item.resourceId);
    else duties.set(key, { role: item.role, resourceIds: [item.resourceId], instruction });
  }
  return [
    `鞋身分组=${bodyPlan.grouping}`,
    `尺度=${bodyPlan.scale}`,
    `走向=${bodyPlan.direction}`,
    `疏密=${bodyPlan.density}`,
    `资源职责=${[...duties.values()].map(item => `${item.resourceIds.join('+')}(${item.role === 'lead' ? '主' : '辅'}):${item.instruction}`).join('；')}`,
    `边界=${spatialContainment}。覆盖、原色职责、丰富度及区域色服从原合同，不授权新材质、新载体、开孔或实体体积；原Logo、纹理、网孔、廓形与未授权面保真`,
    `检查=${bodyPlan.withoutLacesCheck}`,
  ].join('。');
}
