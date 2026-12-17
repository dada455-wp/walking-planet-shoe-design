import {compileOpenStyle} from './open-style-plan.ts';
import type { DesignHypothesis } from './design-hypothesis';

/** Instructions compiled from the final layers, never a photo-analysis result. */
export type DesignExecutionPlan = {
  version: 1;
  evidence: 'conditional-on-original';
  imageReview: 'pending';
  primaryLayerId: string;
  action: string;
  primaryResources: string[];
  supportLayerIds: string[];
  layerOrder?:string[];
  sourceId?: string;
  actions: { layerId: string; role: string; carrier: string; task: string }[];
  steps: { title: string; task: string }[];
  review: string[];
};
const labels: Record<string,string> = {
  toe:'鞋头', forefoot:'前掌鞋面', midfoot:'中部鞋面', quarter:'后段鞋面', heel:'后跟', sidewall:'非接地中底侧墙',
  'logo-action':'原标识独立外观', closure:'完整鞋带实体',
};
const names = (resources: readonly string[]) => resources.map(id=>labels[id.replace(/^region:/,'')] || id).join('、');
const forms: Record<string,string> = {
  'existing-panel-color-map':'原裁片整块配色',
  'repeated-pattern-field':'完整原创纹样场',
  'filled-color-field':'完整色面', 'structure-color-hierarchy':'原覆件色面与明暗层级',
  'panel-collage':'原裁片分区色面', 'broad-brush-field':'有体量的主笔势',
  'surface-texture-field':'有聚散的肌理群组', 'tonal-shadow-pattern':'有明暗层级的纹样',
  'pixel-figure-grammar':'原创像素图形', 'logo-symbol-focal':'原创平面主图形',
  'structural-contour-reading':'有主次的轮廓与负形', 'organic-network-field':'有疏密的有机线网',
  'end-to-end-dialogue':'前后色面或图形对话', 'material-limited-pattern':'局部低覆盖表达',
};

/** Restored local data may predate this field or contain an unknown shape. */
export function isDesignExecutionPlan(value:unknown):value is DesignExecutionPlan {
  if(!value || typeof value!=='object') return false;
  const plan=value as DesignExecutionPlan;
  return plan.version===1 && plan.evidence==='conditional-on-original' && plan.imageReview==='pending'
    && typeof plan.action==='string' && typeof plan.primaryLayerId==='string'
    && Array.isArray(plan.actions) && plan.actions.length>0
    && plan.actions.every(action=>action && ['layerId','role','carrier','task'].every(key=>typeof action[key as keyof typeof action]==='string'))
    && Array.isArray(plan.steps) && plan.steps.length===6
    && plan.steps.every(step=>step && typeof step.title==='string' && typeof step.task==='string');
}

/** Only new selected hypotheses use this compiler. Saved cards and retries stay frozen. */
export function compileDesignExecutionPlan(hypothesis: DesignHypothesis): DesignHypothesis {
  if(hypothesis.openStyleRequest){const {intent,materials}=hypothesis.openStyleRequest; hypothesis=compileOpenStyle(hypothesis,intent,materials);const {openStyleRequest,...rest}=hypothesis;hypothesis=rest;}
  if (hypothesis.executionPlan) {
    if(!isDesignExecutionPlan(hypothesis.executionPlan)) throw new Error('已保存设计步骤格式未知，尚未调用图片服务。');
    return hypothesis;
  }
  const layers=hypothesis.layers || [];
  const primary=layers.find(layer=>layer.id===hypothesis.completion?.primary?.layerId)
    || layers.find(layer=>layer.role==='primary' && layer.medium!=='original');
  if (!primary || !primary.instruction.trim() || !primary.resourceIds.length)
    throw new Error('设计步骤缺少实际主视觉或载体，尚未调用图片服务。');
  const ids=new Set(layers.map(layer=>layer.id));
  if(ids.size!==layers.length || layers.some(layer=>layer.dependsOn.some(id=>!ids.has(id))))
    throw new Error('设计步骤的主辅依赖不完整，尚未调用图片服务。');
  const allowed=new Set(hypothesis.scope.surfaces.map(id=>`region:${id}`));
  if(!hypothesis.scope.keepLogo) allowed.add('logo-action');
  if(layers.some(layer=>layer.medium==='surface' && ((!layer.resourceIds.every(id=>id==='logo-action') && (!layer.formKey || !layer.craftKey)) || !layer.instruction.trim()
    || !layer.resourceIds.length || layer.resourceIds.some(id=>!allowed.has(id)))))
    throw new Error('设计步骤缺少明确表现方式、工艺或获准载体，尚未调用图片服务。');
  // Dependency loops cannot become an executable order.
  const visit=(id:string,path:Set<string>):boolean=>{
    if(path.has(id)) return false;
    const next=new Set(path); next.add(id);
    return (layers.find(layer=>layer.id===id)?.dependsOn || []).every(parent=>visit(parent,next));
  };
  if(layers.some(layer=>!visit(layer.id,new Set()))) throw new Error('设计步骤存在循环依赖，尚未调用图片服务。');
  const limited=primary.craftKey==='sparse-surface-trace' || primary.formKey==='material-limited-pattern';
  const action=hypothesis.openStylePlan?.methodName || hypothesis.referenceTransfer?.action || (primary.illustratedSubject?'按鞋型融合的原创非像素插画':primary.medium==='physical-lace'?'完整鞋带实体构成'
    :primary.resourceIds.every(id=>id==='logo-action')?'原标识独立外观'
      :limited?'局部透明或稀疏表达':forms[primary.formKey || ''] || '既定主形与原鞋的构成关系');
  const support=layers.filter(layer=>layer.id!==primary.id && layer.medium!=='original');
  const areas=names(primary.resourceIds);
  const color=hypothesis.decisions.find(item=>item.element==='配色')?.choice || '本稿已确定配色';
  const steps:DesignExecutionPlan['steps']=[
    {title:'核对真实载体',task:`主场候选：${areas}。按原图区分可绘面、裸露网面、覆件和原标；这是条件计划，尚未自动识别裁片。`},
    {title:'建立主要变化',task:`在${areas}完成${action}。${hypothesis.wholeShoePlan?'按整鞋计划的依赖顺序先建立所需底场，再落实主体。':''}具体形状、尺度、方向及图形题材以本稿主层为准，不能只留下风格名。`},
    {title:'安排配色与原色',task:`采用${color}；区域指定色优先。${hypothesis.originalBaseRole}`},
    {title:'落实主辅与工艺',task:hypothesis.panelAccent?.overlay
      ? `底色完成后，在同一已改色实体片叠画“${hypothesis.panelAccent.motif||hypothesis.panelAccent.name}”；形状、位置和对比按${hypothesis.panelAccent.layerId}层，不能只完成改色就交稿。其余从属层按已定顺序。`
      :support.length
      ? `${hypothesis.wholeShoePlan?'按已确定依赖顺序施工，':'主层先成立，'}${support.map(layer=>names(layer.resourceIds)).filter((v,i,a)=>a.indexOf(v)===i).join('、')}按已有从属层衔接；每层工艺与形态一起执行，不临时增加第二主角。`
      : '由主视觉与原鞋保留部分形成完整关系；不为凑层数增加符号、飞点或鞋带。'},
    {title:'按边界收束',task:limited
      ? '保持局部低覆盖，原底色、纤维与孔隙主导；不扩成整片换色。'
      : '实心覆件可在原完整边界内改色；裸露网面单独按局部低覆盖处理。跨层停笔，保留原件与真实遮挡；不把指定色面或图形缩成细描边。'},
    {title:'检查实际成图',task:`正常看图确认“${action}”真正出现，再放大检查载体、材料、全部原标及鞋带。后续视角只延续当前定稿，不能再次抽取方案。`},
  ];
  const review=[...(hypothesis.panelAccent?.review || []),...(hypothesis.wholeShoePlan?.visualDetail?.checks || []),...(hypothesis.referenceTransfer?.review || []),`主场是否确实呈现${action}，而非只在原边缘换线色？`,
    '主视觉、从属变化与保留原色是否有清楚主次？',
    '放大后是否保留全部原标、材质边界、结构与实体鞋带？'];
  const actions=layers.filter(layer=>layer.medium!=='original').map(layer=>({layerId:layer.id,
    role:layer.id===hypothesis.panelAccent?.layerId&&hypothesis.panelAccent.overlay?'改色面叠画':layer.role==='primary'?'主视觉':layer.role==='support'?'辅助':'近看细节',carrier:names(layer.resourceIds),task:layer.instruction}));
  const executionPlan:DesignExecutionPlan={version:1,evidence:'conditional-on-original',imageReview:'pending',primaryLayerId:primary.id,
    action,primaryResources:[...primary.resourceIds],supportLayerIds:support.map(layer=>layer.id),layerOrder:hypothesis.wholeShoePlan?.layerOrder,sourceId:hypothesis.openStylePlan?.sourceId || hypothesis.referenceVariant?.sourceId,steps,review,actions};
  return {...hypothesis,executionPlan};
}

/** Replaces the generic completeness prose for new cards; layer instructions own details. */
export function designExecutionPrompt(plan:DesignExecutionPlan):string {
  return `DESIGN_EXECUTION_V1：①按原图核实载体→②${plan.primaryLayerId}完成${plan.action}→③按唯一颜色合同与original层分配色役→④从属层按依赖配合→⑤在各自载体边界收束。形状、尺度、方向、密度、工艺按执行层，不以沿骨架细描边替代指定色面／图形／肌理。图像返回后另行人工核对，当前仅为计划。`;
}
