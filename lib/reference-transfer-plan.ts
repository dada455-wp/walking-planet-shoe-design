import type {DesignHypothesis} from './design-hypothesis';
import type {SourceRelationVariant} from './design-reference-program';
const reviewed = [] as unknown as ({"sourceIds":(string)[];"sha256":string;"observed":string})[];
import {sourceContinuousAdaptation} from './continuous-surface-design.ts';

export type ReferenceTransferPlan={version:1;sourceId:string;sha256:string;action:string;anchors:string[];review:string[]};
type Profile={ids:string[];program:string;action:string;anchors:string[];review:string[];crafts:Record<string,string>};
// Verified against the three user-supplied B72 output/reference comparisons.
// These preserve visual relationships, never target geometry or material rights.
const profiles:Profile[]=[
 {ids:['N064'],program:'directional-fragmentation-gradient',action:'实色主质量向碎片、细点和原色空区消散',
  anchors:['在获准主面沿一个前后轴建立有宽度的实色主质量→大碎片→细粒点→干净终止，覆盖与粒径同时衰减；连续颜色渐变不能替代碎裂',
   '适配实体覆件时利用其完整面宽组织成片变化，网面另按低覆盖处理；不是沿每根M形支架等宽铺彩带'],
  review:['能否明确指出主色质量、碎裂过渡、干净终止三个关系？','去掉颜色差异后，是否仍有从密到疏的构图？'],crafts:{mass:'opaque-brush-field',tail:'controlled-splatter'}},
 {ids:['N165'],program:'grain-field-primary',action:'原底体量上的微小亮点聚散场',
  anchors:['底色连续体量占主导，微小离散亮点按群组聚散；保留点间底色，不用浅色大片、宽彩带或描边充当点场',
   '色相可按本稿变化，主次仍是底色与微点的明度关系；只在获准相容面点绘，裸网面保持原底与孔隙，不把参考织物质感移植为目标材料'],
  review:['近看是否是离散微点，正常看是否仍读到底色体量？','是否误变成浅底彩带、宽渐变或大块斑驳？'],crafts:{grain:'controlled-splatter','material-response':'controlled-splatter'}},
 {ids:['N084','N126'],program:'minimal-continuous-edge',action:'保留大底色、少量外围长边与低位旧化的对照',
  anchors:['选少量外围连续长边和前后端比例作主关系，内层M形支架保留原样；不能逐根骨架描边，也不补成完整漫画轮廓',
   '低位有宽度的旧化仅放在已选、获准且非接地的真实侧面；原色体量主导，低位痕迹与干净长边对照，不把亮色均匀散到全鞋'],
  review:['内层骨架是否仍安静，外围长边是否少而连续？','大底色、干净长边、低位旧化是否形成主次，而非满鞋亮色描线？'],crafts:{'edge-route':'line-illustration','reviewed-low-mineral-band':'drybrush-patina','short-response':'controlled-splatter'}},
];
function profileFor(source:SourceRelationVariant|undefined,programId:string|undefined){
 if(!source)return undefined;
 if(!reviewed.some(item=>item.sha256===source.sha256 && item.sourceIds.includes(source.sourceId)))return undefined;
 return profiles.find(item=>item.program===programId && item.ids.includes(source.sourceId));
}
export function sourceLayerCraft(source:SourceRelationVariant|undefined,programId:string|undefined,layerId:string,available:readonly string[]){
 const key=profileFor(source,programId)?.crafts[layerId];
 return key && available.includes(key)?key:undefined;
}

/** New selection only. Saved cards, retries and view authority never recompile. */
export function compileReferenceTransfer(h:DesignHypothesis):DesignHypothesis {
 if(h.executionPlan || h.referenceTransfer || !h.referenceProgram || !h.referenceVariant)return h;
 const source=h.referenceVariant,program=h.referenceProgram,profile=profileFor(source,program.id);
 const primary=h.layers?.find(layer=>layer.role==='primary' && layer.medium==='surface');
 // Physical-primary sources retain their independent body/closure plan.
 if(!primary)return h;
 const action=profile?.action || '选中来源的完整主辅构图关系';
 const continuous=sourceContinuousAdaptation(source.sourceId,source.sha256);
 const anchors=profile?.anchors || (continuous?[continuous.targetTransfer]:['主次、形态尺度、方向与疏密由选中来源的完整关系和有效执行层共同决定，配色及辅助风格不得把主形换成另一构图']);
 const review=profile?.review || ['能否在参考和成图分别指出对应的主变化、安静对照及主辅关系？'];
 const transfer:ReferenceTransferPlan={version:1,sourceId:source.sourceId,sha256:source.sha256,action,anchors,review};
 const body=h.bodyPlan?{...h.bodyPlan,grouping:action,scale:'按选中来源执行层的主形尺度，不套通用形式模板',
  direction:'按选中来源的方向关系适配当前真实载体',density:program.density.instruction,
  resourceRoles:h.bodyPlan.resourceRoles.map(item=>({...item,instruction:`${item.resourceId}在原授权内承担${item.role==='lead'?'来源主关系':'同源从属或保留对照'}，不另起方向或图案`})),
  executionKey:JSON.stringify({source:source.sourceId,sha256:source.sha256,action,resources:h.bodyPlan.resourceRoles.map(item=>item.resourceId)}),
  instruction:`REFERENCE_TRANSFER_V1 ${source.sourceId}：${anchors.join('；')}。配色合同决定色相，不能改变上述形态、相对面积、明暗与疏密职责；用户明确要求、原鞋真实结构和材料许可优先。`,
  withoutLacesCheck:'审稿须能指出参考关系在当前鞋的对应位置；相同颜色或风格名称不能代替构图关系。'}:undefined;
 const oldScale=h.completion?.primary?.scaleTask;
 const scaleTask=profile?`${action}；尺度与收尾服从REFERENCE_TRANSFER_V1，不套完整漫画或成片斑驳模板`:oldScale;
 const layers=h.layers?.map(layer=>({...layer,instruction:profile && oldScale && layer.id===primary.id
  ? layer.instruction.replace(`DESIGN_COMPLETENESS_PRIMARY_V1：${oldScale}`,`DESIGN_COMPLETENESS_PRIMARY_V1：${scaleTask}`):layer.instruction}));
 const completion=profile && h.completion?.primary?{...h.completion,primary:{...h.completion.primary,scaleTask:scaleTask!},reviewQuestions:review}:h.completion;
 return {...h,referenceTransfer:transfer,bodyPlan:body,layers,completion};
}
