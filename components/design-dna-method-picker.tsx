'use client';
import {researchDna,researchDnaSelection,setResearchDnaSelection} from '../lib/research-dna';
import {openStyleReferences,openStyleSelection,setOpenStyleSelection} from '../lib/open-style-plan';
import {replaceReferenceChoice} from '../lib/visual-reference-policy';

const researchMethods=researchDna.rows.filter((row,index,rows)=>rows.findIndex(other=>other.reconstruction.methodId===row.reconstruction.methodId)===index);

/** Compact access to the existing execution methods; research catalogues stay out of the workbench. */
export function DesignDnaMethodPicker({intent,onChange}:{intent:string;onChange:(value:string)=>void}){
 const research=researchDnaSelection(intent),open=openStyleSelection(intent);
 const researchRow=researchMethods.find(row=>row.reconstruction.methodId===research?.id);
 const openRow=openStyleReferences.find(row=>row.method.id===open?.id);
 const name=researchRow?.reconstruction.name||openRow?.method.name;
 const value=research?`research:${research.id}`:open?`open:${open.id}`:'';
 const choose=(next:string)=>{
  if(!next){onChange(intent.replace(/【(?:开放方法|资料DNA):[^】]+】/gu,'').trim());return;}
  const [kind,id]=next.split(':');
  onChange(replaceReferenceChoice(kind==='research'?setResearchDnaSelection(intent,id):setOpenStyleSelection(intent,id,0,open?.route||'surface'),'free'));
 };
 return <details style={{marginTop:12}}>
  <summary>指定DNA方法（可选）{name?` · 当前：${name}`:''}</summary>
  <div style={{display:'flex',gap:12,flexWrap:'wrap',marginTop:10}}>
   <label>设计DNA <select aria-label="设计DNA方法" value={value} onChange={event=>choose(event.target.value)}>
    <option value="">不指定方法 · 沿用当前参考方式</option>
    <optgroup label="构图与纹样">{researchMethods.map(row=><option key={row.reconstruction.methodId} value={`research:${row.reconstruction.methodId}`}>{row.reconstruction.name}</option>)}</optgroup>
    <optgroup label="色面、肌理与图形">{openStyleReferences.map(row=><option key={row.method.id} value={`open:${row.method.id}`}>{row.method.name}</option>)}</optgroup>
   </select></label>
   {research&&researchRow&&<label>构图变化 <select aria-label="DNA构图变化" value={research.axis} onChange={event=>onChange(replaceReferenceChoice(setResearchDnaSelection(intent,research.id,Number(event.target.value)),'free'))}>{researchRow.reconstruction.variants.map((variant,index)=><option key={variant.id} value={index}>{variant.instruction}</option>)}</select></label>}
   {open&&openRow&&<>
    <label>方法变化 <select aria-label="DNA方法变化" value={open.axis} onChange={event=>onChange(replaceReferenceChoice(setOpenStyleSelection(intent,open.id,Number(event.target.value),open.route),'free'))}>{openRow.method.variant_axes.map((axis,index)=><option key={axis.id} value={index}>{axis.instruction}</option>)}</select></label>
    <label>表达方式 <select aria-label="DNA表达方式" value={open.route} onChange={event=>onChange(replaceReferenceChoice(setOpenStyleSelection(intent,open.id,open.axis,event.target.value),'free'))}><option value="surface">色面 / 肌理 / 负形</option><option value="symbol">原创符号 / 图案</option></select></label>
   </>}
   {value&&<button type="button" onClick={()=>choose('')}>取消指定方法</button>}
  </div>
  <small>指定方法后使用自由创作，按所选材质和设计范围执行；不指定时沿用上方参考方式。</small>
 </details>;
}
