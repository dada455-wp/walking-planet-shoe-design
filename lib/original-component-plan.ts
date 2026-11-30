import type { DesignHypothesis } from './design-hypothesis';
import type {ColorDna} from './color-dna';
import {compileMaterialColorActions,validateMaterialColorActions,materialColorActionsPrompt,type MaterialColorActions} from './material-design-contract.ts';
import {isSelectedSidewallExecution,selectedSidewallExecutionPrompt,type SelectedSidewallExecution} from './selected-surface-participation.ts';

/** Semantic execution targets, NOT detected regions or a pixel mask. */
export type OriginalComponentPlan = {
  version: 1;
  evidence: 'original-image-required';
  bindings: { layerId: string; target: 'panel-surface' | 'logo-finish'; resourceIds: string[] }[];
  sidewall?:SelectedSidewallExecution;
  colorActions?:MaterialColorActions;
  partProtocol?:'material-regions-v4137'|'position-materials-v4138'|'material-regions-v4139'|'position-materials-v4139'|'position-components-v4156';
  partIntent?:string;
  partMethods?:{layerId:string;role:string;form:string;craft:string;shape?:string;coverage?:string}[];
};
const panel = /^region:(toe|forefoot|midfoot|quarter|heel|sidewall)$/;
const id = /^[a-zA-Z0-9][a-zA-Z0-9:_-]{0,95}$/;

/** Run once after the final creative compilers, never on saved retries or views. */
export function compileOriginalComponentPlan(hypothesis: DesignHypothesis,context?:{materials:readonly string[];color?:ColorDna;surfaceMaterials?:Record<string,readonly string[]>}): DesignHypothesis {
  if (hypothesis.originalComponentPlan) return hypothesis;
  const bindings: OriginalComponentPlan['bindings'] = [];
  for (const layer of hypothesis.layers || []) {
    if (layer.medium !== 'surface') continue;
    const resources = [...new Set(layer.resourceIds)];
    const logo = resources.includes('logo-action');
    if (!resources.length || resources.some(resource => !panel.test(resource) && resource !== 'logo-action')
      || logo && (resources.length !== 1 || layer.formKey && layer.formKey !== 'independent-action-state')) {
      throw new Error('设计层混用了原标或原件与绘画表面，尚未调用图片服务。');
    }
    bindings.push({layerId:layer.id, target:logo?'logo-finish':'panel-surface', resourceIds:resources});
  }
  const originalComponentPlan: OriginalComponentPlan = {version:1,evidence:'original-image-required',bindings,
    ...(context?{colorActions:compileMaterialColorActions(hypothesis,context.materials,context.color,context.surfaceMaterials)}:{}),
    ...(hypothesis.wholeShoePlan?.sidewall?{sidewall:structuredClone(hypothesis.wholeShoePlan.sidewall)}:{})};
  const issues = validateOriginalComponentPlan(originalComponentPlan, hypothesis.scope.surfaces, !hypothesis.scope.keepLogo);
  if (issues.length) throw new Error(issues.join('；'));
  return {...hypothesis, originalComponentPlan};
}

export function validateOriginalComponentPlan(value: unknown, surfaces: readonly string[], logoAuthorized: boolean, sidewallCheck?:{required:boolean;materials:readonly string[];taskCard:string;requireColors?:boolean;numbered?:boolean;scopeProtocol?:string;allowLeatherInset?:boolean}): string[] {
  const error = ['原件与设计层的分工不完整或超出本稿选区，尚未调用图片服务。'];
  if (!value || typeof value !== 'object' || Array.isArray(value)) return error;
  const plan = value as OriginalComponentPlan;
  if (Object.keys(plan).sort().join() !== ['bindings','evidence','version',...(plan.sidewall===undefined?[]:['sidewall']),...(plan.colorActions===undefined?[]:['colorActions']),...(plan.partProtocol===undefined?[]:['partProtocol','partIntent','partMethods'])].sort().join() || plan.version !== 1
    || plan.evidence !== 'original-image-required' || !Array.isArray(plan.bindings) || plan.bindings.length > 48) return error;
  const seen = new Set<string>();
  for (const binding of plan.bindings) {
    if (!binding || typeof binding !== 'object' || Object.keys(binding).sort().join() !== 'layerId,resourceIds,target'
      || typeof binding.layerId !== 'string' || !id.test(binding.layerId) || seen.has(binding.layerId)
      || !Array.isArray(binding.resourceIds) || !binding.resourceIds.length
      || binding.resourceIds.length > 6 || new Set(binding.resourceIds).size !== binding.resourceIds.length) return error;
    seen.add(binding.layerId);
    if (binding.target === 'logo-finish') {
      if (!logoAuthorized || binding.resourceIds.length !== 1 || binding.resourceIds[0] !== 'logo-action') return error;
    } else if (binding.target === 'panel-surface') {
      if (binding.resourceIds.some(resource => typeof resource !== 'string' || !panel.test(resource) || !surfaces.includes(resource.slice(7)))) return error;
    } else return error;
  }
  if (surfaces.some(surface => panel.test(`region:${surface}`)) && !plan.bindings.some(binding => binding.target === 'panel-surface')) return error;
  if(sidewallCheck?.numbered && plan.partProtocol!==(sidewallCheck.scopeProtocol||'material-regions-v4137'))return ['缺少本稿对应范围模式的设计合同，请刷新后新建设计。'];
  if(plan.partProtocol!==undefined){
    if(!['material-regions-v4137','position-materials-v4138','material-regions-v4139','position-materials-v4139','position-components-v4156'].includes(plan.partProtocol)||typeof plan.partIntent!=='string'||plan.partIntent.length>4000||!Array.isArray(plan.partMethods))return error;
    const body=plan.bindings.filter(b=>b.target==='panel-surface');
    const concreteMethods=plan.partProtocol.endsWith('v4139')||plan.partProtocol==='position-components-v4156';
    if(plan.partMethods.length!==body.length||new Set(plan.partMethods.map(m=>m.layerId)).size!==body.length||plan.partMethods.some(m=>!m||Object.keys(m).sort().join()!==['craft','form','layerId','role',...(m.shape===undefined?[]:['shape']),...(m.coverage===undefined?[]:['coverage'])].sort().join()||m.shape!==undefined&&(!concreteMethods||typeof m.shape!=='string'||m.shape.length>2400)||m.coverage!==undefined&&(!concreteMethods||typeof m.coverage!=='string'||m.coverage.length>800)||!body.some(b=>b.layerId===m.layerId)||![m.layerId,m.form,m.craft,m.role].every(v=>typeof v==='string'&&id.test(v))))return error;
  }
  if(sidewallCheck?.requireColors&&!plan.colorActions)return ['缺少本稿部件配色与原色保留安排，请刷新后新建方案；尚未调用生图。'];
  if(plan.colorActions){const issues=validateMaterialColorActions(plan.colorActions,plan.bindings.filter(b=>b.target==='panel-surface'),sidewallCheck?.materials);if(issues.length)return issues;}
  if(plan.sidewall!==undefined){
    if(!isSelectedSidewallExecution(plan.sidewall)||!surfaces.includes('sidewall')||!plan.bindings.some(b=>b.layerId===plan.sidewall!.layerId&&b.target==='panel-surface'&&b.resourceIds.includes('region:sidewall')))return ['中底侧墙具体设计与选区或实际图层不一致，尚未调用生图。'];
    if(sidewallCheck&&plan.sidewall.materials.includes('leather')&&!sidewallCheck.allowLeatherInset)return ['非接地皮革嵌片必须使用V4.142独立像素圈选记录；不能借皮革材料列表授权整段中底。'];
  }
  if(sidewallCheck?.required&&surfaces.includes('sidewall')){
    if(!sidewallCheck.materials.some(m=>m==='foam'||m==='rubber'||m==='leather'&&sidewallCheck.allowLeatherInset))return ['已选中底侧面需有泡棉、非接地橡胶或已独立圈选皮革嵌片材质，不能静默跳过；尚未调用生图。'];
    if(!plan.sidewall)return ['已选中底侧面缺少具体配色、表现与相对尺度，请刷新后新建方案；尚未调用生图。'];
    if(plan.sidewall.materials.some(m=>!sidewallCheck.materials.includes(m)))return ['中底侧墙具体设计与本稿材质选择不匹配，尚未调用生图。'];
    if(!sidewallCheck.numbered&&sidewallCheck.taskCard.split(selectedSidewallExecutionPrompt(plan.sidewall)).length!==2)return ['中底侧墙具体任务未完整且唯一进入本稿指令，尚未调用生图。'];
  }
  return [];
}

/** Owns object separation. Material, Logo appearance and lace construction retain their existing owners. */
export function originalComponentPrompt(plan: OriginalComponentPlan, regionAuthority = false): string {
  const body = plan.bindings.filter(item => item.target === 'panel-surface');
  const logo = plan.bindings.filter(item => item.target === 'logo-finish');
  if(regionAuthority) return 'ORIGINAL_COMPONENTS_V1：鞋身逐区任务是范围与落色的唯一依据。只处理每项在原鞋上对应的已选相容面，扣除原标、保护件、孔口、车线和滚边。未选部件及材料层保留原鞋。Logo与鞋带只按独立动作执行。';
  if(plan.partProtocol)return `ORIGINAL_COMPONENTS_V1：P为${plan.partProtocol==='position-components-v4156'?'所选位置内按原图辨认的可见子部件；语义名称不是像素选区':plan.partProtocol==='position-materials-v4138'?'所选位置中原图可确认的相容底面':'编号选区内真实可绘底面'}；L=${logo.map(b=>b.layerId).join('/')||'无独立原标动作'}。P扣除原标、保护件、孔口、车线及滚边；L仅处理已授权原标外观。COMPONENT_COLOR_ACTIONS_V1：本稿颜色、材质、底色动作和覆盖只执行各项具体任务；大位置的颜色记录仅作方法来源，不另作为整片改色指令。未设计部分保持原鞋各自颜色与纹理，不造裁片或新缝。`;
  if(plan.colorActions)return `ORIGINAL_COMPONENTS_V1：条件分工而非像素蒙版。P=${body.map(b=>b.layerId+'→'+b.resourceIds.join('/')).join('；')||'无'}；L=${logo.map(b=>b.layerId).join('/')||'独立Logo动作'}。P只在真实可绘底面，先扣除全部原标本体及识别边界、保护件、鞋眼／孔口、车线和装饰绳／滚边。勾选Logo也不并入P；L只处理获准原标外观，不承接P图案。主形按剩余面、真实遮挡及相邻获准面适配，放不下换同题姿态／特写，不挪标、不造片。配色比例只计获准可绘面，普通鞋带按LACING ACTION。\n${materialColorActionsPrompt(plan.colorActions)}`;
  return `ORIGINAL_COMPONENTS_V1：先从原图确认原件，以下是分工而非像素蒙版。
P绘画=${body.map(item => `${item.layerId}→${item.resourceIds.map(resource=>resource.slice(7)).join('/')}`).join('；') || '无'}：仅真实可绘底面，扣除LOGO清单中每项原标本体及识别边界、鞋眼圈／孔口、车线、装饰绳／滚边及独立保护件，勾选Logo也不并入P。
L原标=${logo.map(item => item.layerId).join('/') || '独立LOGO动作'}：只改原标外观，不承接P的图案；原标在前，P在其周围中断。
先扣原件占位再定图形姿态／尺度，不能按整块皮革面积规划后再盖字。利用剩余连续面、遮挡及相邻获准片；放不下换同题姿态／特写或其他获准落位，不挪原标或改裁片。配色比例只计获准可绘面；鞋舌、领口内里、拉环与原鞋眼不追随主题色，普通鞋带另按LACING ACTION。${plan.colorActions?'\n'+materialColorActionsPrompt(plan.colorActions):''}`;
}
