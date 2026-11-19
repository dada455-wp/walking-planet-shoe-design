import {drawnRegionCount,PART_MATERIALS} from './manual-shoe-parts.ts';
import {surfaceMaterialCapability,type SurfaceMaterialCapability} from './surface-material-capability.ts';
import {parseDesignIntentContract} from './design-intent-contract.ts';

export const POSITION_DESIGN_AREAS={upper:{name:'主要鞋面',surfaces:['forefoot','midfoot','quarter']},toe:{name:'鞋头／包头',surfaces:['toe']},heel:{name:'独立后跟',surfaces:['heel']},sidewall:{name:'非接地中底侧面',surfaces:['sidewall']}} as const;
export type PositionArea=keyof typeof POSITION_DESIGN_AREAS;
export type PositionSelection={version:1;flow:'position-materials-v4138';sourceHash?:string;rows:{position:PositionArea;material:keyof typeof PART_MATERIALS|'unknown'}[]};
export type ScopeChoice={flow:'scope-choice-v4138';mode:'drawn'|'positions';drawn?:unknown;positions?:unknown};
const plain=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);

export function positionMaterialPolicy(position: PositionArea, material: unknown): {capability: SurfaceMaterialCapability; issue?: string} {
 const area = POSITION_DESIGN_AREAS[position];
 if (typeof material !== 'string' || !Object.hasOwn(PART_MATERIALS, material)) {
  return {capability:'none',issue:`${area.name}：请选择本位置的实际材质。`};
 }
 if (position === 'sidewall' && material !== 'rubber' && material !== 'foam') {
  const choice = '非接地中底侧面的材质请改选中底泡棉或非接地橡胶。';
  const inset = '皮革嵌片请切换到「候选范围／自己圈选」，独立圈选并确认实际材质。';
  return {capability:'none',issue:material==='leather' ? choice+inset : choice};
 }
 const capability = surfaceMaterialCapability([material], area.surfaces[0]);
 if (capability === 'none') {
  return {capability,issue:material==='foam'
   ? `${area.name}的材质需要改选。中底泡棉只适用于非接地中底侧面。`
   : `${area.name}与已选材质不匹配，请改选本位置的实际材质。`};
 }
 return {capability};
}

export function designScopeChoice(value:unknown):ScopeChoice{
 if(plain(value)&&value.flow==='scope-choice-v4138'){
  if(!['drawn','positions'].includes(String(value.mode)))throw Error('设计范围模式无法读取，请重新选择');
  return value as unknown as ScopeChoice;
 }
 return {flow:'scope-choice-v4138',mode:'drawn',drawn:value};
}
export function changeDesignScope(value:unknown,mode:'drawn'|'positions',...update:[unknown?]):ScopeChoice{
 const current=designScopeChoice(value);
 return {...current,mode,...(!update.length?{}:mode==='drawn'?{drawn:update[0]}:{positions:update[0]})};
}
export const activeManualPartMap=(value:unknown)=>{const scope=designScopeChoice(value);return scope.mode==='drawn'?scope.drawn:undefined;};
export function freezePositionSelection(value:unknown,sourceHash?:string):PositionSelection{
 if(!plain(value)||value.version!==1||value.flow!=='position-materials-v4138'||!Array.isArray(value.rows)||!value.rows.length||value.rows.length>4||Object.keys(value).some(k=>!['version','flow','sourceHash','rows'].includes(k)))throw Error('请在“按位置设计”中选择至少一个位置并确认其材质');
 const seen=new Set<string>();
 for(const row of value.rows){
  if(!plain(row)||Object.keys(row).sort().join()!=='material,position'||typeof row.position!=='string'||!Object.hasOwn(POSITION_DESIGN_AREAS,row.position)||seen.has(row.position))throw Error('设计位置重复或无法读取');
  seen.add(row.position);
  const {issue}=positionMaterialPolicy(row.position as PositionArea,row.material);
  if(issue)throw Error(issue);
 }
 const hash=sourceHash||value.sourceHash;
 if(hash!==undefined&&(typeof hash!=='string'||!/^[a-f0-9]{64}$/.test(hash)))throw Error('位置设计缺少有效原鞋绑定');
 if(sourceHash&&value.sourceHash&&sourceHash!==value.sourceHash)throw Error('位置任务不属于本次原鞋');
 return {version:1,flow:'position-materials-v4138',...(hash?{sourceHash:hash as string}:{}),rows:value.rows as PositionSelection['rows']};
}
export function positionMaterialScope(selection:PositionSelection){return Object.fromEntries(selection.rows.flatMap(p=>POSITION_DESIGN_AREAS[p.position].surfaces.map(s=>[s,[p.material]]))) as Record<string,string[]>;}
export function positionDesignSurfaces(selection:PositionSelection){return [...new Set(selection.rows.flatMap(p=>[...POSITION_DESIGN_AREAS[p.position].surfaces]))];}
export function positionDesignMaterials(selection:PositionSelection){return [...new Set(selection.rows.map(p=>p.material))];}
export function positionColorIntent(selection:PositionSelection,raw:string){
 const global=parseDesignIntentContract(raw);
 return selection.rows.map((p,i)=>{
  const area=POSITION_DESIGN_AREAS[p.position],surfaces=area.surfaces as readonly string[];
  const {capability,issue}=positionMaterialPolicy(p.position,p.material);
  if(issue)throw Error(issue);
  const scoped=global.scopedDirectives.filter(d=>['any','outer','both'].includes(d.scope.side)&&['any','left','both'].includes(d.scope.foot)&&(!d.scope.regions.length||d.scope.regions.some(r=>r===p.position||surfaces.includes(r))));
  const coverage=scoped.findLast(d=>d.coverage)?.coverage||global.coverage;
  if(capability==='limited'&&['broad','all-eligible'].includes(coverage))throw Error(`${area.name}：${PART_MATERIALS[p.material as keyof typeof PART_MATERIALS]}只允许小面积低覆盖，与整片填色要求冲突，尚未调用生图`);
  const local=capability==='limited'||coverage==='local',preserve=local||global.originalColorRole==='preserve'||scoped.some(d=>d.originalColorRole==='preserve');
  return {partId:p.position,number:i+1,name:area.name,material:p.material,capability,local,preserve,requested:scoped.flatMap(d=>d.colors.requestedTokens),surfaces:[...surfaces]};
 });
}
export function designInputCount(value:unknown){const scope=designScopeChoice(value);if(scope.mode!=='positions')return drawnRegionCount(scope.drawn);if(scope.positions===undefined||plain(scope.positions)&&scope.positions.flow==='position-materials-v4138'&&Array.isArray(scope.positions.rows)&&!scope.positions.rows.length)return 0;return freezePositionSelection(scope.positions).rows.length;}
export function positionPlanRequestFields(draft:{positionSelection?:PositionSelection;targetOriginalHash?:string;designHypothesis?:{concreteSurfacePlan?:{partExecution?:unknown}}}):Record<string,string>{
 return draft.positionSelection?{positionDesignSelection:JSON.stringify(draft.positionSelection),positionExecutionPlan:JSON.stringify(draft.designHypothesis?.concreteSurfacePlan?.partExecution),targetOriginalHash:draft.targetOriginalHash||''}:{};
}
