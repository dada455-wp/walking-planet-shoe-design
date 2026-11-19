'use client';
import {useState} from 'react';
import {researchDna,researchDnaSelection,setResearchDnaSelection} from '../lib/research-dna';
export function ResearchDnaLibrary({intent,onChange}:{intent:string;onChange:(value:string)=>void}){
 const [q,setQ]=useState(''),[theme,setTheme]=useState(''),[source,setSource]=useState('');const s=researchDnaSelection(intent);
 const rows=researchDna.rows.filter(r=>(!theme||r.theme===theme)&&(!source||r.sourceType===source)&&JSON.stringify(r).toLowerCase().includes(q.toLowerCase()));
 return <details style={{padding:16,margin:'16px 0',border:'1px solid #91b7aa',borderRadius:12}}><summary style={{cursor:'pointer',fontWeight:700}}>资料设计 DNA · 59 张已逐图核读 · 46 方法 / 42 来源项目{s&&<span style={{display:'block',marginTop:8,color:'#244fe8'}}>本批已选：{researchDna.rows.find(row=>row.reconstruction.methodId===s.id)?.reconstruction.name} · 构图 {s.axis+1}</span>}</summary>
 <p>原图包 29 + 30 张，59 个独立文件已校验。照片事实与独立设计步骤分开记录；原图仅在本地研究，不上传或作为生成图片输入。以下 138 个构图变体是可调用的条件提案，尚非出图或实物验收。</p>
 <input aria-label="搜索资料DNA" placeholder="搜索构图、纹样、工艺" value={q} onChange={e=>setQ(e.target.value)} />{' '}<select aria-label="资料主题" value={theme} onChange={e=>setTheme(e.target.value)}><option value="">全部主题</option>{[...new Set(researchDna.rows.map(r=>r.theme))].map(t=><option key={t}>{t}</option>)}</select>{' '}<select aria-label="资料类型" value={source} onChange={e=>setSource(e.target.value)}><option value="">全部来源类型</option>{[...new Set(researchDna.rows.map(r=>r.sourceType))].map(t=><option key={t}>{t}</option>)}</select>
 <p>当前：{s?`${s.id} / 构图 ${s.axis+1}`:'自动按鞋型、材质与选区匹配（包含资料 DNA）'} <button type="button" onClick={()=>onChange(setResearchDnaSelection(intent,''))}>恢复自动匹配</button></p>
 <div style={{overflow:'auto',maxHeight:650}}><table style={{minWidth:1500,width:'100%',tableLayout:'fixed',overflowWrap:'anywhere',borderCollapse:'collapse'}}><thead><tr>{['来源鞋款','原图核读','配色关系','纹样方法','构图与调用','工艺与迁移'].map(t=><th key={t} style={{textAlign:'left',padding:8}}>{t}</th>)}</tr></thead><tbody>{rows.map(r=><tr key={r.id} style={{borderTop:'1px solid #ccd8d0',verticalAlign:'top'}}>
 <td style={{padding:8}}>{r.id}<p>{r.brand}</p><a href={r.source.url} target="_blank" rel="noreferrer">来源页面</a><p>{r.source.author} · {r.source.date_visible}</p><small>{r.source.rights}</small></td>
 <td style={{padding:8}}>{r.images.map(i=><details key={i.index}><summary>图 {i.index} · {i.width}×{i.height} · {i.role}</summary><p>{i.fact}</p><small>{i.nativeLimit}<br/>SHA256 {i.sha256}</small></details>)}<small>原图留在本地研究，链接为来源页面。</small></td>
 <td style={{padding:8}}>观察：{r.observation.palette}<p>提案：{r.reconstruction.variants.map(v=>v.palette.instruction).join('；')}</p></td>
 <td style={{padding:8}}>观察：{r.observation.motifs}<p>独立方法：{r.reconstruction.name} — {r.reconstruction.construction}</p><details><summary>视觉执行补充（独立提案）</summary><p>{r.reconstruction.executionDetail.geometry}</p><p>{r.reconstruction.executionDetail.coverage}</p><p>核对：{r.reconstruction.executionDetail.check}</p><small>A为当前获准相容可绘面，生成时按目标鞋重新布局；不是来源照片测量。</small></details></td>
 <td style={{padding:8}}>观察：{r.observation.layout}{r.reconstruction.variants.map((v,i)=><p key={v.id}>{v.instruction}<br/><button type="button" aria-pressed={s?.id===r.reconstruction.methodId&&s.axis===i} onClick={()=>onChange(setResearchDnaSelection(intent,r.reconstruction.methodId,i))}>{s?.id===r.reconstruction.methodId&&s.axis===i?'本批已选':'下一批使用'}构图 {i+1}</button></p>)}</td>
 <td style={{padding:8}}>{r.reconstruction.craftLimits.join('；')}<p>{r.reconstruction.logoExclusion}</p><small>独立重构；不复制原画。完整模块需相容实体可绘面，材质不适配时停止，不缩成细线。工艺由实际材质、选区和禁用要求筛选。</small></td>
 </tr>)}</tbody></table></div></details>;
}
