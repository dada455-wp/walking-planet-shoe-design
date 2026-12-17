import type { DesignHypothesis, DesignLayer } from './design-hypothesis';

const graphicForms = new Set(['pixel-figure-grammar', 'logo-symbol-focal']);
const paintCarrier = /^region:(?:toe|forefoot|midfoot|quarter|heel|sidewall)$/;
const marker = 'GRAPHIC_COMPOSITION_V1';

export const graphicMainRelationship = `${marker}：主图可大可小，先适配真实裁片与遮挡再定姿态；可依附原Logo周围并借其遮挡局部显露，以配色和点缀突出原标；Logo仍是独立原标，不变成角色肢体，原覆条、留白参与图底。`;
export const graphicResponseRelationship = '周边绘制：从主体特征提取少量相关小图或局部色块，以原裁片方向、转折或负形承接主体，色组一致、面积和对比从属。没有结构或题材关系处留白；不为填满撒碎像素、字母表情或逐缝描线。只落获准相容面，网面低覆盖，不向保护区补画。';

export type GraphicPlacementPlan = {
  version: 1;
  /** Regions are search scopes, never detected panels or a merged canvas. */
  candidateResourceIds: string[];
  carrierMode: 'alternative-real-surfaces';
  relation: 'structure-reveal' | 'panel-adaptive';
  evidence: 'structure-hint' | 'image-confirmation-required';
  rendering: 'pixel' | 'selected-nonpixel';
  shoeIntegration?: { direction:string; grouping:string; placement:'existing-carrier-first' };
};
export type GraphicPlacementContext = {
  shoeIntegrated?: boolean;
  layered?: boolean;
  structureProfile?: { evidence: string; familyIds: readonly string[] };
};

function placementPlan(primary: DesignLayer, context: GraphicPlacementContext, hypothesis:DesignHypothesis): GraphicPlacementPlan {
  const layered = context.layered || context.structureProfile?.evidence === 'user-confirmed'
    && context.structureProfile.familyIds.some(id => ['mesh_with_discrete_overlays_or_guides','fine_cord_cage','extended_side_lattice'].includes(id));
  return {version:1, candidateResourceIds:[...new Set(primary.resourceIds.filter(id => paintCarrier.test(id)))],
    carrierMode:'alternative-real-surfaces', relation:layered?'structure-reveal':'panel-adaptive',
    evidence:layered?'structure-hint':'image-confirmation-required',
    rendering:primary.formKey==='pixel-figure-grammar'?'pixel':'selected-nonpixel',
    ...(context.shoeIntegrated?{shoeIntegration:{placement:'existing-carrier-first' as const,
      direction:hypothesis.bodyPlan?.direction || '按原鞋长向和原裁片转折',grouping:hypothesis.bodyPlan?.grouping || '按真实可绘裁片组织主次'}}:{})};
}

export function graphicPlacementPrompt(plan: GraphicPlacementPlan): string {
  if(plan.shoeIntegration) return `STRUCTURE_GRAPHIC_V1：候选=${plan.candidateResourceIds.join('|')}，是择面范围而非拼接画布。先看当前鞋再设计图画；原图若有覆条，优先借真实覆条遮挡形成局部显露。依本稿鞋身分组与走向选择真实载体；先扣除原标、接缝及保护区，随裁片长宽、鞋体曲率调整姿态、比例及透视。核心识别部位落在同一相容可绘面，头身及关键负形清楚，真实覆件可遮挡局部，图画遇缝停笔或按实物分层接续，不穿越网窗硬拼身体。不改原鞋结构或把Logo变成角色器官。放不下就同题特写／局部显露，明确全身才找足够的获准面；均不成立则撤回这处图画，不硬塞另一个贴纸。颜色取本稿色组并与鞋身主色、肌理和明暗相接；不附白色贴纸底、厚描边徽章、悬浮投影或未经授权的贴布。没有结构或题材关系处留白；正常整鞋看整体主次，再放大查遮挡、笔触和材质。`;
  const approach = plan.relation === 'structure-reveal'
    ? '层叠线索：优先借真实覆条遮挡形成探出／局部显露。'
    : '核实连续表面：顺宽面组织主形，遇分隔采用局部显露。';
  return `STRUCTURE_GRAPHIC_V1：候选=${plan.candidateResourceIds.join('|')}，是择面范围而非拼接画布。${approach}先扣除全部原标占位，再让核心识别部位落在同一相容可绘面；姿态顺形，不强求全身。放不下可用同题特写或换获准位置；明确全身须另找相容落位，不把印字面当空白。分层与接续遵守SURFACE CONTACT。`;
}

function excludesResponse(hypothesis: DesignHypothesis) {
  const raw = hypothesis.intentContract?.raw ?? hypothesis.intent;
  return /(?:不要|不加|取消|禁止|不需要)(?:任何|额外|其他)?(?:周边|辅助|小图|小符号|配套|手绘|绘制)|(?:只要|只画|仅画|只保留)(?:一个|一只|一枚)?(?:主图|主体|主角)|(?:其他|周围|周边|其余)(?:区域|位置)?(?:都|全部|均)?(?:留白|保持原样|不画)/u.test(raw);
}

/** Bind only newly selected graphic-led drafts, before they are saved.
 * No new palette, theme, location, process material, or random draw is chosen.
 * Existing saved drafts never call this compiler during retry or view transfer.
 */
export function compileSurfaceGraphicComposition(hypotheses: readonly DesignHypothesis[], context: GraphicPlacementContext = {}): DesignHypothesis[] {
  return hypotheses.map(hypothesis => {
    const layers = hypothesis.layers;
    if (!layers || layers.some(layer => layer.instruction.includes(marker))) return hypothesis;
    const primary = layers.find(layer => layer.role === 'primary' && layer.medium === 'surface'
      && graphicForms.has(layer.formKey || '') && layer.resourceIds.some(id => paintCarrier.test(id)))
      || (context.shoeIntegrated ? layers.find(layer=>layer.medium==='surface' && layer.illustratedSubject
        && graphicForms.has(layer.formKey || '') && layer.resourceIds.some(id=>paintCarrier.test(id))) : undefined);
    if (!primary) return hypothesis;
    const graphicPlacement = placementPlan(primary, context, hypothesis);
    const mainRelationship = context.shoeIntegrated ? `${marker}：插画随鞋构成。` : graphicMainRelationship;
    const next = layers.map(layer => layer === primary ? {...layer, instruction: `${layer.instruction}；${mainRelationship}；${graphicPlacementPrompt(graphicPlacement)}`} : layer);
    if (excludesResponse(hypothesis)) return {...hypothesis, graphicPlacement, layers: next};
    // Reuse an already planned graphic response, rather than doubling its marks.
    const response = next.find(layer => layer.id!==primary.id && layer.medium === 'surface' && ['support','discovery'].includes(layer.role)
      && (graphicForms.has(layer.formKey || '') || layer.formKey === 'related-original-motif')
      && layer.resourceIds.some(id => paintCarrier.test(id)));
    if (response) {
      return {...hypothesis, graphicPlacement, layers: next.map(layer => layer === response ? {
        ...layer, dependsOn: [...new Set([...layer.dependsOn, primary.id])],
        instruction: `${layer.instruction}；${graphicResponseRelationship}`,
      } : layer)};
    }
    // A shoe-integrated illustration needs no automatic decorative entourage.
    // Existing planned responses remain; additional ones require an express request.
    if (context.shoeIntegrated && !/(?:增加|添加|需要|要有|配合|加).{0,5}(?:周边|配套|辅助小图|相关小图形)/u.test(hypothesis.intentContract?.raw ?? hypothesis.intent))
      return {...hypothesis,graphicPlacement,layers:next};
    const resourceIds = [...new Set(layers.filter(layer => layer.medium === 'surface').flatMap(layer => layer.resourceIds).filter(id => paintCarrier.test(id)))];
    let id = 'graphic-painted-response';
    while (next.some(layer => layer.id === id)) id += '-related';
    const added: DesignLayer = {id, role:'support', medium:'surface', dependsOn:[primary.id], resourceIds,
      formKey:'related-original-motif', craftKey:'line-illustration', conditional:true, instruction:graphicResponseRelationship};
    const surfaceParticipation = hypothesis.surfaceParticipation ? {...hypothesis.surfaceParticipation,
      groups: hypothesis.surfaceParticipation.groups.map(group => ({...group,
        layerIds: [...new Set([...group.layerIds, ...(group.resourceIds.some(resource => resourceIds.includes(resource)) ? [id] : [])])],
      })),
    } : undefined;
    return {...hypothesis, graphicPlacement, layers:[...next, added], ...(surfaceParticipation ? {surfaceParticipation} : {})};
  });
}
