import type { LaceTreatment } from './lace-design';
import type { DesignPriority } from './design-body-plan';
import type { SpatialGoal } from './structure-space-plan';

const additions = new Set<LaceTreatment>(['front-back','double-existing','new-eyelets','external-loops','external-hangers','forefoot-wrap']);
export type LaceDesignNeed = {
  version: 1;
  basis: 'explicit-action' | 'explicit-lace-role' | 'spatial-goal' | 'integrated-reference-layer' | 'ordinary-color-pair' | 'ordinary-zoned-color-pair' | 'no-addition-case';
  permitsAdditionalEntity: boolean;
  objective: string;
  bodyRelation: string;
  withoutAddition: string;
  acceptance: string;
  evidence: 'designer-request' | 'reference-relationship' | 'planning-only';
};

/** A design hypothesis, not detected empty space or a mechanical assessment. */
export function assessLaceDesignNeed(input: {
  requestedTreatment: LaceTreatment; priority?: DesignPriority; spatialGoal?: SpatialGoal;
  decisionEvidence?: 'planning-only'|'designer-request'; bodyFocus: string; bodyRelationship: string; referencePhysicalInstruction?: string;
  ordinaryColorPair?: boolean;
}): LaceDesignNeed {
  const goal = input.spatialGoal || 'open';
  const objectives: Partial<Record<SpatialGoal,string>> = {
    'add-forefoot-volume':'在确实到达前掌的独立绳层增加离面量感，不把上方小段假称填满鞋头',
    'connect-motion':'用可辨的独立跨舌路线连接前后视觉动势，不沿鞋眼片边或鞋底边描线',
    'shift-weight':'在指定主辅关系中改变立体视觉重心，不能用第二配件抵消已有争焦',
    'rhythm-contrast':'以完整绳体的跨度、交叉和停顿形成尺度反差，不逐骨架转折排满',
  };
  const explicit = input.requestedTreatment !== 'automatic' && input.requestedTreatment !== 'original';
  const laceLed = input.priority === 'lace-led';
  const integrated = Boolean(input.referencePhysicalInstruction?.trim());
  const meaningfulGoal = Boolean(objectives[goal]);
  const colorPair = input.ordinaryColorPair && goal !== 'preserve-air';
  const permitsAdditionalEntity = Boolean(explicit || laceLed || meaningfulGoal || integrated && goal !== 'preserve-air' || colorPair);
  const basis: LaceDesignNeed['basis'] = explicit ? 'explicit-action' : laceLed ? 'explicit-lace-role' : meaningfulGoal ? 'spatial-goal' : integrated && goal !== 'preserve-air' ? 'integrated-reference-layer' : colorPair ? 'ordinary-zoned-color-pair' : 'no-addition-case';
  return {
    version:1, basis, permitsAdditionalEntity,
    objective: explicit ? `执行用户明确选择的${input.requestedTreatment}，以完整可辨形体回应当前鞋身；选择只授权动作，不证明原图有空缺或锚点`
      : laceLed ? `${input.decisionEvidence==='planning-only'?'本稿尝试让':'用户明确让'}完整鞋带实体成为第一焦点，鞋身围绕其量感与节奏组织`
        : meaningfulGoal ? objectives[goal]!
          : integrated && goal !== 'preserve-air' ? input.referencePhysicalInstruction!
            : colorPair ? '两根完整单色普通鞋带以前后独立区段呼应鞋身两色；沿原孔分区，不交错占孔，不新增承载结构'
            : '没有明确的新实体空间目标或相容参考实体关系，自动模式不靠随机增加带件制造差异',
    bodyRelation:`本稿${input.bodyFocus}承担${input.bodyRelationship}；新增形体必须与该关系共同成立，不遮盖或延伸原标`,
    withoutAddition:'保留原闭合或调整普通原带整条颜色/规格，鞋身仍用完整主形、色面、尺度和疏密完成设计；留白不等于缺东西',
    acceptance:'只沿原鞋眼片边、品牌轮廓或鞋底边贴一根装饰线不能算新增鞋带设计；须能说明完整带体、可见承接、空间跨度和对本稿的实际视觉改变。隐藏背面安装未知不否决合理概念；无可见收益或侵占保护区则重规划为不加方案。',
    evidence: explicit || laceLed ? 'designer-request' : meaningfulGoal ? input.decisionEvidence || 'designer-request' : integrated ? 'reference-relationship' : 'planning-only',
  };
}
export function filterLaceActionsByNeed(actions: readonly LaceTreatment[], need: LaceDesignNeed): LaceTreatment[] {
  const result=actions.filter(action=>validateLaceDesignNeedAction(need,action));
  return result.length ? [...new Set(result)] : ['original'];
}
export function laceDesignNeedPrompt(need: LaceDesignNeed): string {
  return `LACE_DESIGN_NEED_V1 basis=${need.basis}：${need.objective}。${need.bodyRelation}。不加对照=${need.withoutAddition}。${need.acceptance}。这是设计命题，不是原图空缺识别或实物验证。`;
}

export function parseLaceDesignNeed(value: unknown): LaceDesignNeed | undefined {
  if(!value || typeof value!=='object') return undefined;
  const item=value as Record<string,unknown>;
  if(item.version!==1 || !['explicit-action','explicit-lace-role','spatial-goal','integrated-reference-layer','ordinary-color-pair','ordinary-zoned-color-pair','no-addition-case'].includes(String(item.basis)) || typeof item.permitsAdditionalEntity!=='boolean'
    || !['designer-request','reference-relationship','planning-only'].includes(String(item.evidence))) return undefined;
  for(const key of ['objective','bodyRelation','withoutAddition','acceptance']) if(typeof item[key]!=='string' || !item[key].length || item[key].length>1600) return undefined;
  if(item.basis==='no-addition-case' && item.permitsAdditionalEntity || item.basis!=='no-addition-case' && !item.permitsAdditionalEntity) return undefined;
  return {version:1,basis:item.basis as LaceDesignNeed['basis'],permitsAdditionalEntity:item.permitsAdditionalEntity,objective:item.objective as string,bodyRelation:item.bodyRelation as string,withoutAddition:item.withoutAddition as string,acceptance:item.acceptance as string,evidence:item.evidence as LaceDesignNeed['evidence']};
}
export function validateLaceDesignNeedAction(need:LaceDesignNeed,treatment:LaceTreatment):boolean {
  if (need.basis==='ordinary-zoned-color-pair') return !additions.has(treatment) || treatment==='front-back';
  // Saved pre-V4.69 cards retain their original meaning.
  if (need.basis==='ordinary-color-pair') return !additions.has(treatment) || treatment==='double-existing';
  return need.permitsAdditionalEntity || !additions.has(treatment);
}
