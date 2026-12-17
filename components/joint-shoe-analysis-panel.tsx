'use client';

import {PART_MATERIALS} from '../lib/manual-shoe-parts';
import type {JointShoeAnalysis,JointLayer,JointLayerRole} from '../lib/joint-shoe-analysis';

type Props={analysis?:JointShoeAnalysis;busy?:boolean;onSelect?:(partId:string)=>void};
const roleNames:Record<JointLayerRole,string>={
  'main-surface':'主体表面','overlay-frame':'覆件／骨架','exposed-textile':'露出织物／网面',
  inset:'独立嵌片',sidewall:'非接地中底侧面',surface:'已核鞋面',
  'protected-logo':'原标保护范围','protected-component':'保护部件',unclassified:'部件层级待核',
};
const materialName=(id:string)=>PART_MATERIALS[id as keyof typeof PART_MATERIALS]||'材质待核';
const rangeNames={candidate:'候选范围，待核对','user-confirmed':'范围已核对','needs-repair':'范围待修正'};
const participationNames={protected:'保护／独立设置',retained:'保留原鞋',unconfirmed:'尚未确认参与','confirmed-selected':'已选择参与'};
function layerMaterialText(layer:JointLayer){
  const value=layer.material;
  if(value.status==='protected')return '按原有保护或独立权限处理';
  if(value.status==='mixed-unresolved')return '同区多材质，需拆分或逐层核对';
  if(value.status==='user-confirmed'&&value.confirmed)return '材质已核：'+materialName(value.confirmed);
  if(value.candidates.length)return '照片候选：'+value.candidates.map(item=>materialName(item.material)).join('／')+'，待核对';
  if(value.selectedMaterial)return '已填'+materialName(value.selectedMaterial)+'，尚未核实';
  return '未获得本区可用的材质核对证据';
}

/** Evidence display only. Selecting a row locates its existing region; this
 * component cannot change material, boundaries, participation or permissions. */
export function JointShoeAnalysisPanel({analysis,busy=false,onSelect}:Props){
  const ready=new Set(analysis?.designTasks.map(task=>task.partId)||[]);
  const unresolved=analysis?.coreChecks.filter(check=>check.status!=='located')||[];
  const layers=analysis?.layerGraph.layers||[];
  const primary=layers.filter(layer=>!layer.isProtected&&!layer.isRetained).sort((a,b)=>Number(ready.has(b.partId))-Number(ready.has(a.partId))).slice(0,6);
  const displayed=new Set(primary.map(layer=>layer.partId)),remaining=layers.filter(layer=>!displayed.has(layer.partId));
  const groupedIssues=new Map<string,{message:string;parts:Set<string>;block:boolean}>();
  for(const issue of analysis?.issues||[]){
    if(issue.code==='core-component-unlocated')continue;
    const group=groupedIssues.get(issue.code)||{message:issue.message,parts:new Set<string>(),block:false};
    issue.partIds.forEach(id=>{const layer=layers.find(item=>item.partId===id);if(layer)group.parts.add(layer.number);});
    group.block ||= issue.severity==='block-region';groupedIssues.set(issue.code,group);
  }
  const table=(items:JointLayer[],label:string)=><div style={{overflowX:'auto'}}><table aria-label={label} style={{width:'100%',minWidth:540,borderCollapse:'collapse',fontSize:16,textAlign:'left'}}>
    <thead><tr><th style={{padding:8}}>部件</th><th style={{padding:8}}>范围</th><th style={{padding:8}}>材质</th><th style={{padding:8}}>本次状态</th></tr></thead>
    <tbody>{items.map(layer=><tr key={layer.partId} style={{borderTop:'1px solid #d7ddd4'}}>
      <td style={{padding:8}}>{onSelect?<button type="button" aria-label={'定位部件 '+layer.number+' '+layer.name} onClick={()=>onSelect(layer.partId)} style={{fontSize:16,textAlign:'left',padding:'5px 8px'}}>{layer.number}. {layer.name}</button>:<span>{layer.number}. {layer.name}</span>}<div>{layer.role.value==='unclassified'?'载体尚未识别':layer.role.value==='surface'?'已核鞋面，层级待核':roleNames[layer.role.value]}</div></td>
      <td style={{padding:8}}>{rangeNames[layer.boundaryStatus]}</td>
      <td style={{padding:8}} title={layer.material.reason}>{layerMaterialText(layer)}</td>
      <td style={{padding:8}}>{participationNames[layer.participation]}{ready.has(layer.partId)?' · 可参与设计':layer.participation==='confirmed-selected'?' · 本区待核对':''}</td>
    </tr>)}</tbody>
  </table></div>;
  return <section aria-label="原鞋联合核对报告" style={{fontSize:16,lineHeight:1.6,padding:'14px 0'}}>
    <h3 style={{fontSize:18,margin:'0 0 10px'}}>原鞋联合核对</h3>
    {busy&&<p role="status">正在结合原鞋照片核对材质与部件范围…</p>}
    {!analysis?<p>{busy?'本图报告尚未完成。':'尚未获得本图的材质初判与部件核对报告。'}</p>:<>
      {analysis.photoOverview.status==='not-provided'?<p>未获得本图照片的材质初判。下面的部件设置不能代替照片分析。</p>
        :analysis.photoOverview.usableProbeCount===0?<p>本图采样尚未形成可用的材质候选；七类材料仍需逐项核对。</p>
          :<p>已有本图的材料外观候选，请结合下面的实际部件核对。照片初判不等于材质已确认。</p>}
      <div aria-label="七类材质初判" style={{display:'flex',flexWrap:'wrap',gap:8}}>
        {analysis.materials.map(item=><span key={item.id} title={item.message+(item.candidates.length?' 细类：'+item.candidates.map(materialName).join('／'):'')} style={{padding:'6px 10px',border:'1px solid #cbd0c8',borderRadius:8,background:'white'}}>
          <strong>{item.label}</strong> · {item.status==='user-confirmed'?'本人已核':item.status==='initial-estimate'?'初判待核':'待判断'}
        </span>)}
      </div>
      <p>待判断只表示本图证据不足，不表示没有这种材料。</p>
      <h4 style={{fontSize:16,margin:'18px 0 8px'}}>实际部件核对</h4>
      {!layers.length?<p>未获得本图的实际部件范围。请继续提取或补圈范围；材质采样位置不会自动变成可设计部件。</p>:<>{primary.length>0&&table(primary,'主要部件与范围状态')}{remaining.length>0&&<details style={{marginTop:10}}><summary>其他范围与保护部件 · {remaining.length}</summary>{table(remaining,'其他范围与保护部件')}</details>}</>}
      {unresolved.length>0&&<div aria-label="核心部件待核对" style={{padding:12,background:'#f5f3e9',borderRadius:8}}>
        {unresolved.map(check=><p key={check.role} style={{margin:'4px 0'}}>{roleNames[check.role]}：{check.status==='located-candidate'?'已有候选，边界与层级待核对':'尚未定位，需补查或补圈'}</p>)}
        <p style={{margin:'6px 0'}}>这些待核对项不等于不能设计，也不取消其他已确认部件的设计。</p>
      </div>}
      {groupedIssues.size>0&&<details open={[...groupedIssues.values()].some(group=>group.block)} style={{marginTop:12}}><summary>本图待核对项 · {groupedIssues.size}</summary>{[...groupedIssues].map(([code,group])=><p key={code}>{group.parts.size>0?'范围 '+[...group.parts].join('、')+'：':''}{group.message}</p>)}</details>}
      <p>原标、保护部件和未选择的范围沿用各自设置；部件角色名称不能替代真实分层。</p>
    </>}
  </section>;
}
