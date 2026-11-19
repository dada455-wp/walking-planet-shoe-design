import { allowsBroadSurfaceDesign } from './surface-material-capability.ts';
/** A plan compiler only: no image inspection, material detection or production approval. */
export type CompletenessLayer = {
  id: string;
  role: 'retained-anchor' | 'primary' | 'support' | 'discovery';
  medium: 'original' | 'surface' | 'physical-lace';
  formKey?: string;
  craftKey?: string;
  resourceIds: string[];
  dependsOn: string[];
  instruction: string;
  conditional: boolean;
};
export type CompletenessGrammar = 'pixel' | 'color-field' | 'pattern' | 'gesture' | 'contour' | 'form' | 'physical';
export type DesignCompleteness = {
  version: 1;
  status: 'blocked' | 'local-decoration-concept' | 'whole-shoe-design-plan';
  valid: boolean;
  scope: 'plan-only';
  imageReview: 'pending';
  state: 'image-review-pending';
  proposition: string;
  originalBaseRole: string;
  primary: {
    layerId: string;
    medium: 'surface' | 'physical-lace';
    resourceIds: string[];
    grammar: CompletenessGrammar;
    scaleTask: string;
    wholeReadTask: string;
  } | null;
  response: {
    mode: 'compiled' | 'existing' | 'not-required' | 'local-preserved' | 'unavailable';
    layerIds: string[];
    resourceIds: string[];
    instruction: string;
  };
  originalRoles: { resourceIds: string[]; supportsLayerId: string; instruction: string }[];
  gaps: string[];
  instruction: string;
  reviewQuestions: string[];
  executionKey: string;
};
export type DesignCompletenessInput = {
  layers: readonly CompletenessLayer[];
  authorizedSurfaces: readonly string[];
  selectedMaterials: readonly string[];
  coverage: 'open' | 'local' | 'broad' | 'all-eligible';
  mechanism: string;
  programId?: string;
  mainSurface?: string;
  designIntent?: string;
  originalBaseRole?: string;
  limitedMaterial?: boolean;
  randomIndex?: (length: number) => number;
};
const front = ['toe', 'forefoot'];
const rear = ['quarter', 'heel'];
const body = new Set([...front, 'midfoot', ...rear, 'sidewall']);
const primaryMarker = 'DESIGN_COMPLETENESS_PRIMARY_V1';
const localMarker = 'DESIGN_COMPLETENESS_LOCAL_V1';
const opposite = (surface: string | undefined) => front.includes(surface || '') ? rear : rear.includes(surface || '') ? front : [];
const regionOf = (resource: string) => resource.startsWith('region:') ? resource.slice(7) : undefined;
const unique = <T>(items: readonly T[]): T[] => [...new Set(items)];

function grammarFor(layer: CompletenessLayer): CompletenessGrammar {
  if (layer.medium === 'physical-lace') return 'physical';
  const form = layer.formKey || '';
  if (/pixel/.test(form)) return 'pixel';
  if (/pattern|motif|density|texture|grain|network/.test(form)) return 'pattern';
  if (/brush|gesture/.test(form)) return 'gesture';
  if (/contour|line|rhythm/.test(form)) return 'contour';
  if (/field|color|chromatic|dialogue|mass/.test(form)) return 'color-field';
  return 'form';
}
function primaryTasks(grammar: CompletenessGrammar, local: boolean) {
  const scale: Record<CompletenessGrammar, string> = {
    pixel: '以简单可辨剪影或符合原结构遮挡的局部形象建立主图，像素阶梯主要表现外缘；内部少量连续色面与必要特征，不以碎像素密度代替主形，不为全身完整覆盖原结构。',
    'color-field': '以完整主色场组织获准体量，承担本稿主体视觉面积、方向与明暗；不能退成细边、窄条或几处点染。按真实接缝对位，不均分每片，不以固定覆盖率判完成。',
    pattern: '把纹样或肌理组织成有轮廓、聚散和密度梯度的主群组；其整体面积关系先于近看单元，不能平均贴满或只有零散小纹样。',
    gesture: '用有起势、展开与收束的主笔势建立可辨体量；长短、宽窄与疏密服务同一方向，碎笔只从属于它。',
    contour: '以原有体量、主轮廓与负形的比例建立清楚阅读；允许克制，但不能把所有接缝平均描边代替构图，也不得延伸品牌轮廓。',
    form: '让可辨识原创主形与原结构共同形成轮廓、面积和负空间的第一阅读；真实遮挡允许局部显露，不为完整全身跨层补画，也不按元素数量判断完整。',
    physical: '依照既有独立实体合同组织完整带体的跨度、体量、交叉与收尾；不新增实体、孔位或路线，不以局部装饰线冒充完整带体。',
  };
  return {
    scaleTask: `${local ? '在明确局部范围内执行：' : ''}${scale[grammar]}`,
    wholeReadTask: local
      ? '本稿只承担已指定局部的主次阅读；其余原鞋保持，不宣称完成整鞋或前后双端设计。'
      : '以整鞋缩略图检验主场是否可辨，并让原色、原标、原结构和留白托住它；整体关系不等于处处填满，主场、响应与原资产的实际成图效果仍待看图核验。',
  };
}
function responseTask(grammar: CompletenessGrammar): string {
  const tasks: Record<CompletenessGrammar, string> = {
    pixel: '从主图形提取少量完整的大阶梯块或负形作从属回应，减少对比与面积并保留空白；不铺细碎马赛克背景，不另起第二主角。',
    'color-field': '从主色场已有色役、明暗或色温取不等量的从属回应；面积和对比明显次于主场，不重复整片相同渐变，不新增配色。',
    pattern: '用主纹样或肌理的尺度变化、疏密差与间隔形成同主题响应；保留阅读缓冲，不等量复制主群组，不变成另一套花纹。',
    gesture: '以主笔势的同向或有意收束的短势、断续边缘和密度变化回应；尺度与对比退后，不复制整组主笔触。',
    contour: '按另一端真实体量用从属的边界、负形或短节奏回应主场比例；不能复制品牌形、延伸原标或机械描遍所有边。',
    form: '取原创主形的轮廓方向、尺度或负形关系形成不同的从属片段；共享同一主题和色组，不复制完整图形，不另添故事。',
    physical: '已有实体主场按其独立合同执行；本编译器不凭视觉空白添加鞋带或孔位。',
  };
  return tasks[grammar];
}
function cloneLayer(layer: CompletenessLayer): CompletenessLayer {
  return { ...layer, resourceIds: [...layer.resourceIds], dependsOn: [...layer.dependsOn] };
}
function linkedTo(layer: CompletenessLayer, primaryId: string, layers: readonly CompletenessLayer[], seen = new Set<string>()): boolean {
  if (seen.has(layer.id)) return false;
  seen.add(layer.id);
  return layer.dependsOn.some(id => id === primaryId || Boolean(layers.find(item => item.id === id && linkedTo(item, primaryId, layers, seen))));
}

/** Run after executable layers exist, before deriving bodyPlan and serializing the final prompt. */
export function compileDesignCompleteness(input: DesignCompletenessInput): { layers: CompletenessLayer[]; completion: DesignCompleteness } {
  const layers = input.layers.map(cloneLayer);
  const allowed = new Set(input.authorizedSurfaces);
  const gaps: string[] = [];
  const unauthorized = layers.filter(layer => layer.medium === 'surface').flatMap(layer => layer.resourceIds.filter(id => {
    const region = regionOf(id);
    return region ? !body.has(region) || !allowed.has(region) : id !== 'logo-action' || !allowed.has('logo');
  }));
  if (unauthorized.length) gaps.push(`执行层引用未授权或非表面载体：${unique(unauthorized).join('、')}；不能由完整性编译扩大许可。`);
  if (unique(layers.map(layer => layer.id)).length !== layers.length) gaps.push('执行层 ID 重复，不能确认唯一主场及依赖。');
  const primaries = layers.filter(layer => layer.role === 'primary' && layer.instruction.trim() && (
    layer.medium === 'surface' && layer.resourceIds.length > 0 && Boolean(layer.formKey && layer.craftKey)
      || layer.medium === 'physical-lace' && layer.resourceIds.includes('closure')
  ));
  const primary = primaries.find(layer => layer.resourceIds.includes(`region:${input.mainSurface}`)) || primaries[0];
  if (!primary) gaps.push('没有真实可执行的表面或实体主层；发现层和小装饰不能自动晋升主设计。');
  const blocked = !primary || gaps.length > 0;
  const key = input.mechanism.split('::')[0];
  const relational = ['fore-rear-dialogue', 'rear-anchor-toe-echo', 'end-to-end-dialogue'].includes(key)
    || ['fore-rear-color-ballast', 'legacy:fore-rear-dialogue'].includes(input.programId || '')
    || primary?.formKey === 'end-to-end-dialogue';
  // These relationships can use the existing original anchor and deliberate empty space.
  // They are not rejected or padded merely because only one new surface is painted.
  const originalAssetRelation = primary?.formKey==='existing-panel-color-map' || ['minimal-precision', 'limited-surface-expression', 'logo-led-identity', 'structural-contour', 'structural-cage-lead', 'cage-window-underlay', 'carrier-pattern-inlay'].includes(key) && !relational;
  const primaryRegions = primary?.resourceIds.map(regionOf).filter((id): id is string => Boolean(id)) || [];
  const main = primaryRegions.includes(input.mainSurface || '') ? input.mainSurface : primaryRegions.find(id => opposite(id).length);
  const otherEnd = opposite(main);
  const endpointLed = Boolean(primary?.medium === 'surface' && otherEnd.length && !originalAssetRelation);
  const wantsResponse = primary?.medium === 'surface' && Boolean(relational || endpointLed);
  const localRequested = input.coverage === 'local';
  const compatibleCarrier = otherEnd.some(surface => allowsBroadSurfaceDesign(input.selectedMaterials, surface));
  const candidates = otherEnd.filter(surface => allowed.has(surface) && compatibleCarrier);
  const grammar = primary ? grammarFor(primary) : 'form';
  let response: DesignCompleteness['response'] = { mode: 'not-required', layerIds: [], resourceIds: [], instruction: '由主场与原资产、负形及留白建立关系；不强制新增端点或装饰。' };
  let local = localRequested || Boolean(input.limitedMaterial) || primary?.medium === 'physical-lace';

  if (!blocked && primary && wantsResponse && !localRequested) {
    const present = layers.filter(layer => layer.medium === 'surface' && (layer.id === primary.id || linkedTo(layer, primary.id, layers))
      && layer.resourceIds.some(id => otherEnd.includes(regionOf(id) || '')));
    if (present.length) {
      response = { mode: 'existing', layerIds: present.map(layer => layer.id), resourceIds: unique(present.flatMap(layer => layer.resourceIds.filter(id => otherEnd.includes(regionOf(id) || '')))), instruction: '既有执行层已绑定另一端；沿现有主辅关系完成，不重复补层或扩大主层。' };
    } else if (primary.medium === 'surface' && candidates.length && primary.formKey && primary.craftKey) {
      const pick = input.randomIndex?.(candidates.length) || 0;
      const target = candidates[Math.max(0, Math.min(candidates.length - 1, Number.isFinite(pick) ? Math.floor(pick) : 0))];
      let id = 'completion:endpoint-response';
      while (layers.some(layer => layer.id === id)) id += ':next';
      const instruction = `${responseTask(grammar)}只在 ${target} 已授权原实体面执行，主场仍是 ${primary.id}；不以低强度解释为完全漏做，也不要求完整覆盖该裁片。仅当前原图确认该面材质与已选材料及本层工艺相容时执行，材料未知、不适配、开放网孔、原 Logo、车线及保护区保持原样并记为待完成，不能移位补画。`;
      layers.push({ id, role: 'support', medium: 'surface', dependsOn: [primary.id], resourceIds: [`region:${target}`], formKey: primary.formKey, craftKey: primary.craftKey, instruction, conditional: true });
      response = { mode: 'compiled', layerIds: [id], resourceIds: [`region:${target}`], instruction };
    } else {
      local = true;
      const reason = !otherEnd.length ? '当前主场未绑定可判定的前后端载体'
        : !otherEnd.some(surface => allowed.has(surface)) ? '另一端没有区域授权'
          : !compatibleCarrier ? '另一端缺少相容的已选实体材料许可，不能把侧墙泡棉或受限网面当作鞋头实体材料'
            : '当前主语法不能在另一端安全执行';
      gaps.push(`${reason}；只保留合法局部计划，不宣称整鞋或前后双端关系已经完成。`);
      response = { mode: 'unavailable', layerIds: [], resourceIds: [], instruction: `${reason}。未授权端保持原样；不自动加带、打孔或填满其他区域来补偿。` };
    }
  }
  if (!blocked && primary?.medium === 'surface' && otherEnd.length && !otherEnd.some(surface => allowed.has(surface)) && !local) {
    local = true;
    gaps.push('当前端点范围没有另一端授权；保留原资产的局部构成合法，但不标为本次整鞋或双端方向完成。');
  }
  if (localRequested) {
    response = { mode: 'local-preserved', layerIds: [], resourceIds: [], instruction: '明确局部意图优先；只执行已有授权局部层，其余原资产保留，不补前后端。' };
    gaps.push('明确局部范围：这是局部装饰概念计划，不作为整鞋设计完成或双端对话完成证明。');
  }
  if (input.limitedMaterial) gaps.push('当前材料许可仅支持局部低覆盖；所选位置仍须参与，但不把局部试样语言标成整鞋主场完成。');
  const tasks = primaryTasks(grammar, local);
  if (!blocked && primary && !primary.instruction.includes(primaryMarker)) primary.instruction += `；${primaryMarker}：${tasks.scaleTask}`;
  // One explicitly global scope rule instead of repeating it in every layer.
  // Individual grammar, carriers and dependencies remain fully serialized.
  if (!blocked && local && primary && !primary.instruction.includes(localMarker)) {
    primary.instruction += `；${localMarker}：所有新增层分别只在各自明确 resourceIds 内作为局部语言执行；前后、贯穿或整鞋措辞不扩大范围，不代表另一端或整鞋已完成，未绑定部位保留原样。`;
  }
  const activeResources = new Set(layers.filter(layer => layer.medium !== 'original').flatMap(layer => layer.resourceIds));
  const retained = unique(layers.filter(layer => layer.medium === 'original').flatMap(layer => layer.resourceIds));
  const unused = input.authorizedSurfaces.filter(surface => body.has(surface) && !activeResources.has(`region:${surface}`)).map(surface => `region:${surface}`);
  const originalBaseRole = input.originalBaseRole?.trim() || '原底色、原结构和原材质按已锁定底色合同决定保留、负形或新色背景职责；不默认强制保留原色，也不扩大换底范围。';
  const proposition = input.designIntent?.trim() || (primary ? `以 ${primary.id} 的${grammar}关系组织${main || '已绑定载体'}的主次阅读，让已有资产、从属变化与留白说明同一意图。` : '缺少可执行主设计命题。');
  const originalRoles = primary ? [
    { resourceIds: retained.length ? retained : ['base', 'original-anchor'], supportsLayerId: primary.id, instruction: `原图的既有结构、原标、材质和明暗是待回看原图的资产，服务主场 ${primary.id} 的图底与视觉重量；底色职责=${originalBaseRole} 受保护身份不变，不凭文字声称已检测到某种原资产。` },
    ...(unused.length ? [{ resourceIds: unused, supportsLayerId: primary.id, instruction: '这些未执行的组内子区保留为负空间，不冒充新增回应；每个已选位置组必须另有实际执行层，缺整组参与不能当作完成。' }] : []),
  ] : [];
  const status: DesignCompleteness['status'] = blocked ? 'blocked' : local ? 'local-decoration-concept' : 'whole-shoe-design-plan';
  const instruction = status === 'blocked' ? '主设计计划未放行：先修正主层或资源缺口，不能把小装饰、命名或参考标签当作完整方案。'
    : status === 'local-decoration-concept' ? '这是局部概念计划，执行限定载体内的主次与保留职责；不宣称整鞋或双端设计完成。'
      : '这是整鞋关系的可执行计划，主场、从属响应与原资产须共同成立；不要求多处填满，不按层数、面积或色数机械判断完成。';
  const completion: DesignCompleteness = {
    version: 1, status, valid: !blocked, scope: 'plan-only', imageReview: 'pending', state: 'image-review-pending', proposition, originalBaseRole,
    primary: primary ? { layerId: primary.id, medium: primary.medium as 'surface' | 'physical-lace', resourceIds: [...primary.resourceIds], grammar, ...tasks } : null,
    response, originalRoles, gaps, instruction,
    reviewQuestions: ['实际成图的主形、尺度和视觉重心是否可辨，而非只有名称或几处小贴图？', '主场、实际端点回应和有意留白是否同主题、有主次，且保持原鞋结构与区域材料边界？', '计划层实际出现在对应载体了吗？当前尚未看图验收，也未验证制作或多视图一致性。'],
    executionKey: JSON.stringify({ status, primary: primary?.id, primaryResources: primary?.resourceIds, grammar, responseResources: response.resourceIds }),
  };
  return { layers, completion };
}
export function designCompletenessPrompt(completion: DesignCompleteness, inLayerGraph = false): string {
  if(inLayerGraph) return [
    `DESIGN_COMPLETENESS_V1 status=${completion.status}；image-review=pending；主设计=${completion.primary?.layerId || '缺失'}；另一端=${completion.response.mode}/${completion.response.resourceIds.join('+') || '原样'}。`,
    '主层尺度与响应按执行层；原资产服务主场图底，底色按original层；未执行区承担有意留白，不冒充新增回应。层数／面积／色数不证明完成，须看图核验主形、主辅、负形、整体关系和原鞋保真。',
    ...(completion.gaps.length ? [`局部限制=${completion.gaps.join('；')}`] : []),
  ].join('\n');
  return [
    `DESIGN_COMPLETENESS_V1 status=${completion.status}；image-review=pending。${completion.instruction}`,
    `命题=${completion.proposition}；主设计=${completion.primary?.layerId || '缺失'}；载体=${completion.primary?.resourceIds.join('+') || '无'}；另一端=${completion.response.mode}/${completion.response.resourceIds.join('+') || '原样'}。主形尺度与响应任务按对应执行层落实。`,
    `原资产服务主场的图底和视觉重量，底色职责=${completion.originalBaseRole}；未执行区=${completion.originalRoles.slice(1).flatMap(role=>role.resourceIds).join('+') || '按已有层图'}，作为阅读缓冲和负空间，不冒充已经执行的回应。原标身份与原结构保真。`,
    ...(completion.gaps.length ? [`缺口=${completion.gaps.join('；')}`] : []),
    '实际成图完整性与审美、原鞋保真和制作安全仍待核验；看图核对主形、主辅、负形与跨部位关系。',
  ].join('\n');
}
