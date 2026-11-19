import {openStyleReferences,openStyleSelection} from './open-style-plan.ts';
import {researchDna,researchDnaSelection} from './research-dna.ts';
import type {DesignHypothesis} from './design-hypothesis';
import type {ColorDna} from './color-dna';
export type ExecutedMethodDna={
 version:1;family:'research'|'open-style';methodId:string;methodName:string;variantId:string;sourceIds:string[];
 geometry:string;visualFormKey:string;craftKey:string;targetRegions:string[];
 palette:ColorDna;layers:{id:string;role:string;resources:string[];formKey?:string;craftKey?:string;instruction:string}[];
 review:'pending-image-review';
};
/** Read only final executed layers; never synthesize a second design instruction or color palette. */
export function executedMethodDna(h:DesignHypothesis|undefined,palette:ColorDna):ExecutedMethodDna|undefined{
 if(!h)return;
 const open=h.openStylePlan;
 const research=researchDna.rows.find(row=>row.reconstruction.variants.some(v=>h.referenceProgram?.id===row.reconstruction.methodId+'-'+v.id));
 if(open&&research)throw new Error('同一稿不能同时由两套资料方法主导；尚未调用生图。');
 if(!open&&!research)return;
 const main=h.layers?.find(l=>l.role==='primary'&&l.medium==='surface');
 if(!main||!main.formKey||!main.craftKey)throw new Error('所选资料方法缺少实际主设计层；尚未调用生图。');
 const variant=research?.reconstruction.variants.find(v=>h.referenceProgram?.id===research.reconstruction.methodId+'-'+v.id);
 if(open?!main.instruction.includes('OPEN_STYLE_V1 '+open.methodId):!main.instruction.includes('RESEARCH_DNA_V485 '+research!.reconstruction.methodId+'/'+variant!.id))
  throw new Error('资料方法与实际设计层不一致；尚未调用生图。');
 const layers=h.layers!.filter(l=>l.medium==='surface'&&l.role!=='retained-anchor'&&l.resourceIds.some(id=>id.startsWith('region:')));
 const regions=[...new Set(layers.flatMap(l=>l.resourceIds).filter(id=>id.startsWith('region:')).map(id=>id.slice(7)))];
 return {version:1,family:open?'open-style':'research',methodId:open?.methodId||research!.reconstruction.methodId,
  methodName:open?.methodName||research!.reconstruction.name,variantId:open?.axisId||variant!.id,sourceIds:open?[open.sourceId]:[research!.id],
  geometry:open?.geometry||variant!.instruction,visualFormKey:main.formKey,craftKey:main.craftKey,targetRegions:regions,
  palette:structuredClone(palette),layers:layers.map(l=>({id:l.id,role:l.role,resources:[...l.resourceIds],formKey:l.formKey,craftKey:l.craftKey,instruction:l.instruction})),review:'pending-image-review'};
}
export function selectedMethodLabel(intent:string):string{
 const o=openStyleSelection(intent),r=researchDnaSelection(intent);
 if(o){const row=openStyleReferences.find(row=>row.method.id===o.id);return row?row.method.name+' · 变化 '+(o.axis+1)+' · '+(o.route==='symbol'?'原创符号路线':'非符号路线'):'开放方法待核对';}
 if(r){const row=researchDna.rows.find(row=>row.reconstruction.methodId===r.id);return row?row.reconstruction.name+' · 构图 '+(r.axis+1):'资料 DNA 待核对';}
 return '自动匹配相容方法（包含资料 DNA）；展开下方资料可指定下一批使用的方法';
}
