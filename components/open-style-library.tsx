'use client';
import {useState} from 'react';
import {openStyleReferences,openStyleSelection,setOpenStyleSelection} from '../lib/open-style-plan';
export function OpenStyleLibrary({intent,onChange,materials}:{intent:string;onChange:(text:string)=>void;materials:string[]}){
 const [query,setQuery]=useState('');const [brand,setBrand]=useState('');const [region,setRegion]=useState('');const [compatibleOnly,setCompatibleOnly]=useState(false);
 const materialCompatible=materials.some(m=>['leather','synthetic','woven','film','rubber','foam'].includes(m));
 const selected=openStyleSelection(intent);
 const choose=(id:string,axis=selected?.axis||0,route=selected?.route||'surface')=>onChange(setOpenStyleSelection(intent,id,axis,route));
 const rows=openStyleReferences.filter(r=>(!compatibleOnly||materialCompatible)&&(!brand||r.brand===brand)&&(!region||r.method.eligible_target_regions.includes(region))&&JSON.stringify([r.theme,r.palette,r.motifs,r.method]).toLowerCase().includes(query.toLowerCase()));
 return <details style={{margin:'16px 0',padding:16,border:'1px solid #b9c5bd',borderRadius:12,background:'#f7faf7'}}><summary style={{cursor:'pointer',fontWeight:700}}>非节日开放参考 / 元素 / 方法 · 10案例 · 14原图{selected&&<span style={{display:'block',marginTop:8,color:'#244fe8'}}>本批已选：{openStyleReferences.find(row=>row.method.id===selected.id)?.method.name} · 变化 {selected.axis+1}</span>}</summary>
 <p>照片仅供研究与展示，不是商业素材授权，也不作为新鞋结构输入。生成只提炼通用关系，保留你的原鞋与现有规则。</p>
 <label>搜索方法、元素或配色 <input value={query} onChange={e=>setQuery(e.target.value)} placeholder="如：纹理、宽路径、同色系" /></label>{' '}
 <label>来源鞋款 <select value={brand} onChange={e=>setBrand(e.target.value)}><option value="">全部</option>{openStyleReferences.map(r=><option key={r.id}>{r.brand}</option>)}</select></label>{' '}
 <label>候选位置 <select value={region} onChange={e=>setRegion(e.target.value)}><option value="">全部位置</option>{[...new Set(openStyleReferences.flatMap(r=>r.method.eligible_target_regions))].map(r=><option key={r}>{r}</option>)}</select></label>
 <label><input type="checkbox" checked={compatibleOnly} onChange={e=>setCompatibleOnly(e.target.checked)} />仅显示当前材质许可可候选的方法（仍须核对原图）</label><p>当前材质许可：{materials.join('、')||'尚未选择'}。宽幅方法需真实实体可绘面；纯网面不适配。实际材质与裁片仍需核对。</p>
 <p>当前：{selected?openStyleReferences.find(r=>r.method.id===selected.id)?.method.name:'沿用原平台自动方法'} <button type="button" onClick={()=>choose('')}>恢复自动方法</button></p>
 {selected&&<div><label>变化轴 <select value={selected.axis} onChange={e=>choose(selected.id,Number(e.target.value))}>{openStyleReferences.find(r=>r.method.id===selected.id)?.method.variant_axes.map((a,i)=><option key={a.id} value={i}>{a.instruction}</option>)}</select></label><label>表达路线 <select value={selected.route} onChange={e=>choose(selected.id,selected.axis,e.target.value as 'surface'|'symbol')}><option value="surface">非符号：色面 / 肌理 / 负形</option><option value="symbol">原创符号 / 图案</option></select></label></div>}
 <div style={{maxHeight:650,overflowY:'auto'}}>{rows.map(r=><details key={r.id} style={{marginTop:12,padding:12,background:'white',border:'1px solid #d9e1dc',borderRadius:8}}><summary>{r.id} · {r.method.name} · {r.theme}</summary>
 <p>{r.brand}</p><div style={{display:'flex',gap:8,flexWrap:'wrap'}}>{r.images.map(i=><a key={i.path} href={`/open-style-v483/${i.path}`} target="_blank" rel="noreferrer"><img src={`/open-style-v483/${i.path}`} alt={`${r.id} 原始研究照片`} loading="lazy" style={{width:180,height:240,objectFit:'contain'}} /></a>)}</div>
 <p><a href={r.source.url} target="_blank" rel="noreferrer">来源：{r.source.author}</a> · {r.source.date}</p><p>权利与可用范围：{r.source.rights}</p><details><summary>交接方来源核验记录</summary><p style={{whiteSpace:'pre-wrap'}}>{r.source_notes}</p></details>
 <p>配色：{r.palette}</p><p>图案：{r.motifs}</p><p>布局：{r.layout}</p><p>可提取元素：{r.method.new_element_primitives.join('、')}</p><p>独立变化：{r.migration}</p><p>边界：{r.method.hard_exclusions}</p>
 <button type="button" aria-pressed={selected?.id===r.method.id} onClick={()=>choose(r.method.id,0)}>{selected?.id===r.method.id?'本批已选此方法':'将此方法用于下一批新稿'}</button></details>)}</div><small>两条视频仅作待研究线索，不参与可调用候选。所有方法为条件计划，未验证生成效果、附着和耐折。</small>
 </details>;
}
