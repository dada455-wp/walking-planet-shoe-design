'use client';
import type {HistoricalMaterialInput} from '../lib/material-learning-store';
import {SmartShoePartPicker} from './smart-shoe-part-picker';
import {useEffect,useState,type PointerEvent} from 'react';
import {PART_SURFACES,partSurfaceName,PART_MATERIALS,PROTECTED_PART_KINDS,parseManualPartMap,validPartPolygon,polygonArea,type ManualPartMap,type ManualShoePart,type PartPoint} from '../lib/manual-shoe-parts';
type Props={source?:{file:File;url:string};value:unknown;onChange:(map:ManualPartMap|undefined)=>void;hashSource:(file:File)=>Promise<string>;materials?:readonly string[];accountId?:string;learningHistory?:HistoricalMaterialInput};
function LegacyManualShoePartPicker({source,value,onChange,hashSource}:Props){
 const [hash,setHash]=useState(''),[drawing,setDrawing]=useState(false),[editingId,setEditingId]=useState<string|undefined>(),[points,setPoints]=useState<PartPoint[]>([]),[message,setMessage]=useState('');
 const [name,setName]=useState(''),[surface,setSurface]=useState<ManualShoePart['surface']>('midfoot'),[kind,setKind]=useState<ManualShoePart['kind']>('surface'),[material,setMaterial]=useState<ManualShoePart['material']>('unknown');
 useEffect(()=>{let live=true;setHash('');setPoints([]);setDrawing(false);setEditingId(undefined);setMessage('');if(source)void hashSource(source.file).then(h=>{if(live)setHash(h);}).catch(()=>{if(live)setMessage('原图读取失败，尚未记录分区。');});return()=>{live=false;};},[source?.file,hashSource]);
 const parsed=parseManualPartMap(value),map=parsed?.sourceHash===hash?parsed:undefined,parts=map?.parts||[];
 const save=(items:ManualShoePart[])=>{if(!hash)return;const next={version:1 as const,sourceHash:hash,parts:items};if(!parseManualPartMap(next)){setMessage('部件名称不能为空，轮廓不能交叉；当前分区仍保留。');return;}onChange(next);};
 const update=(id:string,patch:Partial<ManualShoePart>)=>save(parts.map(p=>p.id===id?{...p,...patch,selected:patch.kind&&patch.kind!=='surface'||patch.material==='unknown'?false:patch.selected??p.selected}:p));
 const addPoint=(e:PointerEvent<SVGSVGElement>)=>{if(!drawing||!hash||e.button!==0||points.length>=64)return;const r=e.currentTarget.getBoundingClientRect();setPoints(p=>[...p,{x:Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),y:Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))}]);};
 const finish=()=>{if(!validPartPolygon(points)){setMessage('请沿真实部件边缘点出至少3个角点；轮廓不能交叉。');return;}const piece:ManualShoePart={id:editingId||crypto.randomUUID(),name:name.trim()||(kind==='surface'?partSurfaceName(surface):PROTECTED_PART_KINDS[kind]),kind,surface,material,selected:kind==='surface'&&material!=='unknown'&&(editingId?!!parts.find(p=>p.id===editingId)?.selected:true),points};save(editingId?parts.map(p=>p.id===editingId?piece:p):[...parts,piece]);setEditingId(undefined);setPoints([]);setDrawing(false);setName('');setMessage('部件已保存。点击蓝／灰区域或列表开关，选择是否参与设计。');};
 const toggle=(p:ManualShoePart)=>{if(p.kind!=='surface'){setMessage('这是固定或独立权限部件，不能用鞋面选区开放。');return;}if(p.material==='unknown'){setMessage('先确认该部件的实际材质，再选择参与设计。');return;}update(p.id,{selected:!p.selected});};
 return <details className="sf4-surface-selector sf4-part-picker" style={{margin:'16px 0'}}>
  <style>{`.sf4-part-picker .part-fields label{display:flex;flex-direction:column;gap:6px;font-size:13px}.sf4-part-picker input:not([type=checkbox]),.sf4-part-picker select{border:1px solid #bbc5ba;border-radius:6px;background:white;padding:8px;min-width:0;color:#1b2b20}.sf4-part-picker .part-fields input,.sf4-part-picker .part-fields select{width:100%}.sf4-part-picker button{border:1px solid #aebca9;border-radius:6px;padding:7px 11px;background:#f8faf5;cursor:pointer}.sf4-part-picker button:disabled{opacity:.45;cursor:default}.sf4-part-picker input:focus-visible,.sf4-part-picker select:focus-visible,.sf4-part-picker button:focus-visible{outline:2px solid #245bff;outline-offset:2px}`}</style>
  <summary style={{fontWeight:700,cursor:'pointer'}}>原鞋部件分区与点选{parts.length?` · ${parts.length}片，已选${parts.filter(p=>p.selected).length}片`:''}</summary>
  <p>在左外侧原图沿真实部件边缘依次点出轮廓，保存一次后反复点选。蓝色参与设计，灰色保留原鞋，红色为固定／独立权限。分区不是自动识别，材质仍需按实鞋确认。</p>
  <div className="part-fields" style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))',gap:8}}>
   <label>部件名称<input value={name} maxLength={40} onChange={e=>setName(e.target.value)} placeholder="例如：侧面独立皮片"/></label>
   <label>部件类别<select value={kind} onChange={e=>setKind(e.target.value as ManualShoePart['kind'])}><option value="surface">可设计实体／表面</option>{Object.entries(PROTECTED_PART_KINDS).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
   {kind==='surface'&&<><label>本片位置<select value={surface} onChange={e=>setSurface(e.target.value as ManualShoePart['surface'])}>{Object.entries(PART_SURFACES).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label><label>本片实际材质<select value={material} onChange={e=>setMaterial(e.target.value as ManualShoePart['material'])}><option value="unknown">尚未确认</option>{Object.entries(PART_MATERIALS).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label></>}
  </div>
  <div style={{display:'flex',gap:8,flexWrap:'wrap',margin:'12px 0'}}>
   <button type="button" disabled={!hash||parts.length>=40} onClick={()=>{setEditingId(undefined);setDrawing(true);setPoints([]);setMessage('沿部件边缘点击角点，然后点“保存这片”。');}}>新增部件轮廓</button>
   {drawing&&<><button type="button" disabled={points.length<3} onClick={finish}>保存这片（{points.length}点）</button><button type="button" disabled={!points.length} onClick={()=>setPoints(p=>p.slice(0,-1))}>撤回一个点</button><button type="button" onClick={()=>{setDrawing(false);setEditingId(undefined);setPoints([]);}}>取消画轮廓</button></>}
  </div>
  {source?<div style={{position:'relative',width:'100%',background:'white',touchAction:drawing?'none':'auto'}}>
   <img src={source.url} alt="用于人工划分真实部件的原鞋" draggable={false} style={{display:'block',width:'100%',height:'auto'}}/>
   <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-label="原鞋部件选区图" style={{position:'absolute',inset:0,width:'100%',height:'100%',cursor:drawing?'crosshair':'pointer'}} onPointerDown={addPoint}>
    {parts.map((p,i)=>({p,i})).sort((a,b)=>Number(a.p.kind!=='surface')-Number(b.p.kind!=='surface')).map(({p,i})=><g key={p.id}><polygon role={p.kind==='surface'?'checkbox':'img'} aria-label={`${p.name}，${p.kind!=='surface'?'固定或独立权限':p.selected?'参与设计':'保留原鞋'}`} aria-checked={p.kind==='surface'?p.selected:undefined} tabIndex={drawing?-1:0} points={p.points.map(q=>`${q.x*100},${q.y*100}`).join(' ')} fill={p.kind!=='surface'?'#d24b4333':p.selected?'#245bff33':'#77848820'} stroke={p.kind!=='surface'?'#d24b43':p.selected?'#245bff':'#697780'} strokeWidth=".35" onPointerDown={e=>{if(!drawing)e.stopPropagation();}} onClick={()=>{if(!drawing)toggle(p);}} onKeyDown={e=>{if(!drawing&&['Enter',' '].includes(e.key)){e.preventDefault();toggle(p);}}}/><text x={p.points[0].x*100} y={p.points[0].y*100} fontSize="2.7" fill={p.kind!=='surface'?'#ac2b25':'#1747d3'} paintOrder="stroke" stroke="white" strokeWidth=".55" style={{pointerEvents:'none'}}>{i+1}</text></g>)}
    {points.length>0&&<polyline points={points.map(p=>`${p.x*100},${p.y*100}`).join(' ')} fill="#cfaa1625" stroke="#be8b00" strokeWidth=".4"/>}
    {points.map((p,i)=><circle key={i} cx={p.x*100} cy={p.y*100} r=".5" fill="#be8b00"/>)}
   </svg>
  </div>:<p>上传左外侧原鞋照片后可以分区。</p>}
  {value!==undefined&&!map&&hash&&<p role="alert">保存的分区不属于当前照片或格式不可读。请清除旧分区后重新划分；旧数据没有自动覆盖。</p>}
  {parts.map((p,i)=><div key={p.id} style={{padding:10,borderBottom:'1px solid #d7ddd4',display:'flex',gap:10,alignItems:'center',flexWrap:'wrap'}}>
   <b>{i+1}</b><input aria-label={`部件${i+1}名称`} value={p.name} maxLength={40} onChange={e=>update(p.id,{name:e.target.value})}/>
   {p.kind==='surface'?<select aria-label={`${p.name}所在位置`} value={p.surface} onChange={e=>update(p.id,{surface:e.target.value as ManualShoePart['surface']})}>{Object.entries(PART_SURFACES).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select>:<span>{PROTECTED_PART_KINDS[p.kind]}</span>}
   {p.kind==='surface'?<><select aria-label={`${p.name}实际材质`} value={p.material} onChange={e=>update(p.id,{material:e.target.value as ManualShoePart['material']})}><option value="unknown">材质未确认</option>{Object.entries(PART_MATERIALS).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select><label><input type="checkbox" disabled={p.material==='unknown'} checked={p.selected} onChange={()=>toggle(p)}/>参与设计</label></>:<b style={{color:'#ac2b25'}}>固定／独立权限</b>}
   <small>照片轮廓面积约{(polygonArea(p.points)*100).toFixed(1)}%，非实物面积</small><button type="button" onClick={()=>{setEditingId(p.id);setName(p.name);setKind(p.kind);setSurface(p.surface);setMaterial(p.material);setDrawing(true);setPoints([]);setMessage('重新沿该片边缘点选；保存前仍保留原轮廓。');}}>重画轮廓</button><button type="button" onClick={()=>save(parts.filter(q=>q.id!==p.id))}>删除这片</button>
  </div>)}
  <button type="button" style={{marginTop:10}} onClick={()=>{onChange(undefined);setDrawing(false);setEditingId(undefined);setPoints([]);}}>清除本图分区，恢复普通位置选择</button>
  <p>存在分区时，所选部件决定鞋身设计位置和材质；不再依赖上方大区域开关。Logo与鞋带继续使用各自的独立选择。保护件与未选部件保持原鞋，分区边缘不会被画成装饰线。</p>
  {message&&<p role="status">{message}</p>}
 </details>;
}

export function ManualShoePartPicker(props:Props){return <SmartShoePartPicker {...props} legacy={<LegacyManualShoePartPicker {...props}/>}/>;}
