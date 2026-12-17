import type {DesignHypothesis,DesignLayer} from './design-hypothesis';
import {continuousCanvasAdaptation,continuousPanelAdaptation,localSurfaceGeometry} from './continuous-surface-design.ts';

/** Designer-authored conditional specifications, never measured shoe masks. */
export type VisualExecutionDetail={version:1;basis:'conditional-on-target';geometry:string;layout:string;coverage:string;adaptation:string;craft:string;checks:string[]};
export function isVisualExecutionDetail(v:unknown):v is VisualExecutionDetail{
 if(!v||typeof v!=='object')return false;const p=v as VisualExecutionDetail;
 return p.version===1&&p.basis==='conditional-on-target'&&['geometry','layout','coverage','adaptation','craft'].every(k=>typeof p[k as keyof VisualExecutionDetail]==='string')&&Array.isArray(p.checks)&&p.checks.every(s=>typeof s==='string');
}
export function visualExecutionDetail(h:DesignHypothesis,primary:DesignLayer,mode:string,research?:{geometry:string;check:string;coverage:string},layout?:string):VisualExecutionDetail|undefined{
 if(h.panelColorPlan)return {version:1,basis:'conditional-on-target',
  geometry:`先读当前原图：有独立裁片则整片落色；无片边的闭合织物/皮革宽面执行：${h.panelColorPlan.continuousField?.shape||'完整宽色域'}。绘画分界不造片缝，保留原纹理与原标`,
  layout:h.panelColorPlan.name,coverage:`只计本稿获准、材质相容的可绘面，扣除原标及保护件。${h.panelColorPlan.continuousField?.area||'完整原片按本鞋面积分主辅'}；这是设计提案而非测量，区域指定色优先。开放网面不套此面积，也不能把色面降成细条；网面另按局部低覆盖原底/孔隙主导`,
  adaptation:continuousPanelAdaptation,
  craft:h.panelAccent?.overlay?'完整薄层实色先完成，再在同一改色片上叠画已选panel:accent；保留底色环绕图形及原材质，不追加其他纹样':h.panelAccent?'完整薄层实色保留，局部点睛只按保存的panel:accent层执行，不再追加其他纹样':'完整薄层实色，皮纹/原材质与边缘保留；本稿未安排额外条纹、纹样、喷点或做旧',checks:[...h.panelColorPlan.review,...h.panelAccent?.review||[]]};
 // Other reviewed sources keep the actual compiled shape; never replace it with a new template.
 const existing=!!research;
 if(!research){
  const field=primary.formKey||'';
  const target=field==='broad-brush-field'?'主笔腹、起笔和收笔均可辨，宽腹先于飞白':field==='surface-texture-field'?'密区、过渡区、安静区分别可辨':field==='panel-collage'?'完整模块之间的咬合/错位和大小级差可辨':field==='logo-symbol-focal'?'既定主体有完整外轮廓与内部负形，原标与新图形分离':'既定主层的实形、负形与边界可辨';
  research={geometry:'主轮廓、内部结构和端部执行本稿既定主层及其来源关系，不由风格名另造流线',check:target+'；条纹只有在本稿明确选为主体时才承担主形',coverage:'面积按既定来源/主层的主次分配，颜色面积不等于图形覆盖；在A内安排主体、辅助和安静面，不把各选区都平均刷成同款斜条。'};
 }
 const restricted=mode==='local'||mode==='limited';
 const local=primary.craftKey==='sparse-surface-trace'?localSurfaceGeometry(primary.formKey||''):undefined;
 const geometry=local&&!existing?local.geometry:research.geometry;
 return {version:1,basis:'conditional-on-target',geometry,layout:layout||(local?`${local.name}；方法借鉴=${local.sourceIds.join('、')}`:''),
  coverage:restricted?`本稿局部/低覆盖许可优先，${local?'原底色、网孔与纤维仍占主导；':''}不使用宽面面积目标；保持已定形态身份，放不下不拉成细条。`:research.coverage+' 这是可调整提案，服从本稿覆盖、区域色及材料许可；色组比例与图形覆盖分开核对。',
  adaptation:continuousCanvasAdaptation,
  craft:`使用本稿主层${primary.craftKey}，边缘/透明度服从该工艺；${existing?'模块轮廓':'既定形态'}与色役不随工艺改成另一纹样。`,
  checks:[local&&!existing?local.check:research.check,'按当前鞋核对主形面积、安静区与遮挡；颜色相近也须读出形状。','这些是待看图核对项，不是已自动验收；不自动付费重画。']};
}
export function visualExecutionPrompt(p:VisualExecutionDetail):string{
 return `VISUAL_EXECUTION_V1：形状=${p.geometry}；面积=${p.coverage}；适配=${p.adaptation}；${p.craft}；成图辨识=${p.checks[0]}`;
}
