import type {DesignHypothesis} from './design-hypothesis';
import {actualSubjectKind} from './design-hypothesis.ts';

export type DesignOutcome = {kind:string;label:string;layoutKey:string;subject:string;variantOf?:number};
const labels:Record<string,string>={figure:'完整图形',pattern:'纹样群组','panel-color':'裁片配色',field:'色面与渐变',gesture:'笔触表现',texture:'材质与肌理',line:'线画',limited:'局部低覆盖',other:'其他表面表现','independent-action':'独立Logo／鞋带动作'};
/** Plan identity only. It does not compare generated pixels or judge aesthetics. */
export function describeDesignOutcome(h:DesignHypothesis):DesignOutcome {
 const lead=h.layers?.find(l=>l.role==='primary'&&l.medium==='surface');
 const regions=h.concreteSurfacePlan?.partExecution?.regions||[];
 const subject=lead?.illustratedSubject||lead?.pixelSubject;
 let kind=lead?actualSubjectKind(lead.formKey,Boolean(subject)):'independent-action';
 if(kind==='figure-candidate')kind='pattern';
 const colors=[...new Set(regions.flatMap(r=>r.colors))].sort((a,b)=>b.length-a.length);
 const neutral=(text:string)=>{let value=text;for(const color of colors)if(color)value=value.split(color).join('[色]');return value.replace(/(?:CASE_SHAPE_V1|RESEARCH_DNA_V\d+)\s*(?:N\d{3}|research-[\w/-]+)?/giu,'').replace(/#[0-9a-f]{3,8}\b/giu,'[色]').replace(/(?:浅|深|亮|暗|暖|冷)?(?:橙色|红色|蓝色|绿色|紫色|黄色|粉色|白色|黑色|灰色|棕色)/gu,'[色]').replace(/\s+/gu,' ').trim();};
 const partShapes=regions.map(r=>({part:r.partId,form:r.form,shape:neutral(r.shape||''),coverage:neutral(r.coverage),mode:r.mode,group:r.group,geometry:r.geometry})).sort((a,b)=>a.part.localeCompare(b.part));
 const layoutKey=JSON.stringify({kind,form:lead?.formKey,subject:subject?{motif:subject.motif,silhouette:subject.silhouette,construction:subject.construction}:undefined,
  parts:partShapes,placement:h.graphicPlacement?{carriers:h.graphicPlacement.candidateResourceIds,relation:h.graphicPlacement.relation}:undefined,
  ...(!partShapes.length?{carriers:lead?.resourceIds,shape:neutral(h.concreteSurfacePlan?.layers.find(l=>l.layerId===lead?.id)?.shape||'')}:{}),
  ...(!lead?{actions:h.layers?.filter(l=>!l.resourceIds.some(r=>r.startsWith('region:'))).map(l=>l.instruction),lace:h.lace?.treatment}:{}),
 });
 return {kind,label:labels[kind]||'其他表面表现',layoutKey,subject:subject?.motif||''};
}
export function selectDesignOutcomes<T extends {index:number;outcome:DesignOutcome}>(candidates:readonly T[],count:number):T[] {
 const remaining=[...candidates],selected:T[]=[];
 while(selected.length<count&&remaining.length){
  const unique=remaining.filter(c=>!selected.some(s=>s.outcome.layoutKey===c.outcome.layoutKey));
  const pool=unique.length?unique:remaining;
  const uses=(c:T)=>selected.filter(s=>s.outcome.kind===c.outcome.kind).length;
  const minimum=Math.min(...pool.map(uses));
  let next=pool.find(c=>uses(c)===minimum)!;
  // In a multi-direction batch retain a feasible concrete figure before palette/style ranking can erase it.
  if(!selected.length&&count>=4)next=pool.find(c=>c.outcome.kind==='figure')||next;
  const previous=selected.findIndex(s=>s.outcome.layoutKey===next.outcome.layoutKey);
  selected.push({...next,outcome:{...next.outcome,...(previous>=0?{variantOf:previous+1}:{})}});
  remaining.splice(remaining.findIndex(c=>c.index===next.index),1);
 }
 return selected;
}
