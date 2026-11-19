'use client';

import {POSITION_DESIGN_AREAS,designScopeChoice,changeDesignScope,positionMaterialPolicy,type PositionArea,type PositionSelection} from '../lib/position-design';
import {PART_MATERIALS} from '../lib/manual-shoe-parts';

export function PositionMaterialPicker({value,onChange}:{value:unknown;onChange:(value:unknown)=>void}) {
 const saved = designScopeChoice(value).positions as PositionSelection | undefined;
 const rows = Array.isArray(saved?.rows) ? saved.rows : [];
 const save = (next: PositionSelection['rows']) => onChange(changeDesignScope(value,'positions',{version:1,flow:'position-materials-v4138',rows:next}));

 return <section className="sf4-surface-selector" aria-label="按位置设计与材质选择">
  <div className="sf4-surface-head">
   <div>
    <b>按大位置设计</b>
    <span>每个大位置只选一种材质。同处的实体覆件和网面需要分别确认时，请使用「按原鞋部件点选」。</span>
   </div>
  </div>
  <div className="sf4-surface-grid">
   {Object.entries(POSITION_DESIGN_AREAS).map(([key,area]) => {
    const position = key as PositionArea;
    const row = rows.find(item => item.position === position);
    const issue = row && row.material !== 'unknown' ? positionMaterialPolicy(position,row.material).issue : undefined;
    const issueId = 'position-material-issue-'+position;
    const materials = Object.entries(PART_MATERIALS).filter(([id]) => !positionMaterialPolicy(position,id).issue);
    const savedLabel = row && Object.hasOwn(PART_MATERIALS,row.material) ? PART_MATERIALS[row.material as keyof typeof PART_MATERIALS] : '原保存材质';

    return <div key={position} style={{padding:14,border:row?'2px solid #245bff':'1px solid #cbd0c8',borderRadius:10,background:row?'#f0f3ff':'white'}}>
     <label style={{display:'flex',gap:10,alignItems:'center'}}>
      <input type="checkbox" checked={!!row} onChange={event => save(event.target.checked ? [...rows,{position,material:'unknown'}] : rows.filter(item => item.position !== position))} />
      <b>{area.name}</b>
     </label>
     {row && <>
      <label style={{display:'block',marginTop:12}}>
       本位置材质
       <select
        aria-label={area.name+'材质'}
        aria-invalid={issue ? true : undefined}
        aria-describedby={issue ? issueId : undefined}
        value={row.material}
        onChange={event => {
         const material = event.target.value as typeof row.material;
         if (material !== 'unknown' && positionMaterialPolicy(position,material).issue) return;
         save(rows.map(item => item.position === position ? {...item,material} : item));
        }}
        style={{display:'block',width:'100%',padding:9,marginTop:6,border:'1px solid #bdc5ba',borderRadius:7}}
       >
        <option value="unknown">请选择实际材质</option>
        {issue && <option value={row.material} disabled>{savedLabel}（请改选）</option>}
        {materials.map(([id,label]) => <option key={id} value={id}>{label}</option>)}
       </select>
      </label>
      {issue ? <small id={issueId} role="alert" style={{display:'block',marginTop:8}}>{issue}</small>
       : <small style={{display:'block',marginTop:8}}>
        {row.material==='suede'?'麂皮／反绒：不能大范围改色，可加适配鞋型的小图案、小符号，保留原底与绒毛。'
         :position==='sidewall'?'仅真实非接地中底侧面，接地外底及其包边、上翻边继续保护。皮革嵌片请独立圈选。'
          :'在原鞋可确认的相容部件内设计；鞋舌、整片领口等保护部件不开放。'}
       </small>}
     </>}
    </div>;
   })}
  </div>
  <p>已选材质决定本位置可用的工艺。实体面可用完整色面、图形或肌理；开放网面和针织只允许局部低覆盖。</p>
 </section>;
}
