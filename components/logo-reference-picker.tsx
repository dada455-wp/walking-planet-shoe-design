'use client';
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { LOGO_KINDS, LOGO_LOCATIONS, SHOE_LOGO_CATALOG, type LogoKind, type LogoLocation } from '../lib/shoe-logo-catalog';
import { LOGO_MARK_LIMIT, logoMarkCanEdit, parseOriginalLogoPlan, type OriginalLogoMark, type OriginalLogoPlan } from '../lib/shoe-logo-plan';

type Props={source?:{file:File;url:string};value:unknown;onChange:(value:OriginalLogoPlan|undefined)=>void;hashSource:(file:File)=>Promise<string>};
export function LogoReferencePicker({source,value,onChange,hashSource}:Props) {
 const [hash,setHash]=useState(''),[brand,setBrand]=useState('unknown'),[kind,setKind]=useState<LogoKind>('symbol'),[location,setLocation]=useState<LogoLocation>('side'),[material,setMaterial]=useState<OriginalLogoMark['material']>('unknown');
 const [message,setMessage]=useState(''),[drag,setDrag]=useState<OriginalLogoMark['box']>();
 const start=useRef<{x:number;y:number;pointerId:number}|undefined>(undefined);
 useEffect(()=>{let active=true;setHash('');setBrand('unknown');setDrag(undefined);setMessage('');start.current=undefined;if(source)void hashSource(source.file).then(h=>{if(active)setHash(h);}).catch(()=>{if(active)setMessage('原图暂时无法读取，请重新上传后圈选。');});return()=>{active=false;};},[source?.file,hashSource]);
 const parsed=parseOriginalLogoPlan(value),plan=parsed?.sourceHash===hash?parsed:undefined;
 const currentBrand=plan?.brandId||brand,reference=SHOE_LOGO_CATALOG.find(b=>b.id===currentBrand);
 const marks=plan?.marks||[];
 const save=(next:OriginalLogoMark[],brandId=currentBrand)=>{if(hash)onChange({version:1,sourceHash:hash,brandId,marks:next});};
 const point=(event:PointerEvent<SVGSVGElement>)=>{const r=event.currentTarget.getBoundingClientRect();return {x:Math.max(0,Math.min(1,(event.clientX-r.left)/r.width)),y:Math.max(0,Math.min(1,(event.clientY-r.top)/r.height))};};
 const rect=(a:{x:number;y:number},b:{x:number;y:number})=>({x:Math.min(a.x,b.x),y:Math.min(a.y,b.y),width:Math.abs(a.x-b.x),height:Math.abs(a.y-b.y)});
 function begin(event:PointerEvent<SVGSVGElement>) {
  if(event.button!==0||!hash||marks.length>=LOGO_MARK_LIMIT)return;
  start.current={...point(event),pointerId:event.pointerId};event.currentTarget.setPointerCapture(event.pointerId);setDrag(undefined);
 }
 function finish(event:PointerEvent<SVGSVGElement>) {
  if(!start.current||event.pointerId!==start.current.pointerId)return;
  const box=rect(start.current,point(event));start.current=undefined;setDrag(undefined);
  if(box.width<.005||box.height<.005){setMessage('请拖出能包住标识的范围，单击不会添加。');return;}
  save([...marks,{id:crypto.randomUUID(),kind,location,material,editable:false,box}]);setMessage('已记录原图位置。确认非金属主标后，可勾选这一项参与设计。');
 }
 const update=(id:string,patch:Partial<OriginalLogoMark>)=>save(marks.map(m=>{
  if(m.id!==id)return m;const next={...m,...patch};return {...next,editable:logoMarkCanEdit(next)&&next.editable};
 }));
 return <details className="sf4-logo-reference">
  <summary>LOGO 标识与位置核对（可选）{marks.length?` · 已圈 ${marks.length} 处`:''}</summary>
  <p>先对照品牌资料，再在本鞋左外侧原图拖框确认。常见位置只是参考，品牌选择不会自动定位或添加标识。</p>
  <label>原鞋品牌<select value={currentBrand} onChange={e=>{setBrand(e.target.value);if(plan)save(marks,e.target.value);}}><option value="unknown">未确认／其他品牌</option>{SHOE_LOGO_CATALOG.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
  {reference&&<div className="sf4-logo-reference-facts"><b>{reference.marks}</b><p>常见位置：{reference.positions}</p><p>容易混淆：{reference.confusion}</p><a href={reference.source} target="_blank" rel="noreferrer">查看官方原图与说明 ↗</a></div>}
  <details><summary>查看全部品牌与标识位置表 · {SHOE_LOGO_CATALOG.length} 个品牌</summary><div className="sf4-logo-table"><table><thead><tr><th>品牌／官方示例</th><th>标识特征</th><th>常见位置与核对提醒</th></tr></thead><tbody>{SHOE_LOGO_CATALOG.map(b=><tr key={b.id}><td><a href={b.source} target="_blank" rel="noreferrer">{b.name} ↗</a></td><td>{b.marks}</td><td>{b.positions}<br/>{b.confusion}</td></tr>)}</tbody></table></div></details>
  <div className="sf4-logo-selectors">
   <label>准备圈选的标识<select value={kind} onChange={e=>setKind(e.target.value as LogoKind)}>{LOGO_KINDS.map(k=><option key={k.id} value={k.id}>{k.label}</option>)}</select></label>
   <label>本图上的位置<select value={location} onChange={e=>setLocation(e.target.value as LogoLocation)}>{LOGO_LOCATIONS.map(k=><option key={k.id} value={k.id}>{k.label}</option>)}</select></label>
   <label>该标识的材质<select value={material} onChange={e=>setMaterial(e.target.value as typeof material)}><option value="unknown">尚未确认，保持原样</option><option value="non-metal">确认非金属</option><option value="metal">金属，保持原样</option></select></label>
  </div>
  {source?<div className="sf4-logo-canvas"><img src={source.url} alt="用于人工核对 LOGO 位置的左外侧原鞋" draggable={false}/><svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="在原图拖框添加 LOGO 查找范围" onPointerDown={begin} onPointerMove={e=>{if(start.current&&e.pointerId===start.current.pointerId)setDrag(rect(start.current,point(e)));}} onPointerUp={finish} onPointerCancel={()=>{start.current=undefined;setDrag(undefined);}}>
   {marks.map((m,i)=><g key={m.id}><rect x={m.box.x*100} y={m.box.y*100} width={m.box.width*100} height={m.box.height*100} className={m.editable?'editable':'protected'}/><text x={m.box.x*100+.5} y={m.box.y*100+2.5}>{i+1}</text></g>)}
   {drag&&<rect x={drag.x*100} y={drag.y*100} width={drag.width*100} height={drag.height*100} className="drawing"/>}
  </svg></div>:<p>上传左外侧原鞋照片后，可在这里圈定标识。</p>}
  {value!==undefined&&!plan&&hash&&<p role="status">旧标注与当前照片不匹配或暂不可读；新建标注会替换它。原记录未自动覆盖。</p>}
  {marks.map((m,i)=><div className="sf4-logo-mark-row" key={m.id}>
   <b>标识 {i+1}</b><label>类型<select value={m.kind} onChange={e=>update(m.id,{kind:e.target.value as LogoKind})}>{LOGO_KINDS.map(k=><option key={k.id} value={k.id}>{k.label}</option>)}</select></label>
   <label>位置<select value={m.location} onChange={e=>update(m.id,{location:e.target.value as LogoLocation})}>{LOGO_LOCATIONS.map(k=><option key={k.id} value={k.id}>{k.label}</option>)}</select></label>
   <label>材质<select value={m.material} onChange={e=>update(m.id,{material:e.target.value as typeof material})}><option value="unknown">未确认</option><option value="non-metal">非金属</option><option value="metal">金属</option></select></label>
   <label><input type="checkbox" checked={m.editable} disabled={!logoMarkCanEdit(m)} onChange={e=>update(m.id,{editable:e.target.checked})}/>本项参与 LOGO 设计</label><button type="button" onClick={()=>save(marks.filter(item=>item.id!==m.id))}>移除此标注</button>
  </div>)}
  <div className="sf4-logo-picker-footer"><button type="button" onClick={()=>{onChange(undefined);setMessage('已清除本次人工标注，原鞋照片保持不变。');}}>清除本次标注</button><small>最多 {LOGO_MARK_LIMIT} 处。框只帮助查找，不能给框内整块鞋面上色。金属、鞋舌、鞋口、拉环、内里和底部标识保持原样。</small></div>
  <p>勾选「本项参与 LOGO 设计」即可授权该枚原标。系统随整鞋配色自动搭配改色、渐变或表面效果。</p>
  {message&&<p role="status">{message}</p>}
 </details>;
}
