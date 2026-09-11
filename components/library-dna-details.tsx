'use client';

import { libraryTiers, sourceCategories, transferBoundary, productionBoundary, type DesignDna } from '@/lib/library-dna';
import { inferDesignExecutionProfile } from '@/lib/design-execution';

export function DnaDetails({ dna: d, name, observedAt }: { dna: DesignDna; name?: string; observedAt?: string }) {
  const execution = inferDesignExecutionProfile(d, undefined, name);
  return <section className="sf-dna" aria-label="Design DNA 详情">
    <div className="sf-dna-meta"><b>{libraryTiers[d.tier]}</b><span>{d.season} · 记录 {observedAt || '未注明'}</span></div>
    <p><b>执行母 DNA</b> · {execution.parentDna} · {execution.kind === 'graphic' ? '允许 1 个完整主图形' : '无图形执行'}</p>
    <p><b>制作前置：待实鞋评估 / 试样</b> · 保留结构与材质，先确认喷涂、遮罩和绘画路径，再转译配色。</p>
    <p className="sf-dna-sources">{d.sourceCategories.join(' / ')}</p>
    <div className="sf-dna-color-bar" aria-label="建议配色比例">{d.colors.map((c,i) => <span key={i} style={{ background: c.hex, flex: c.percent }} title={`${c.role} ${c.name} ${c.percent}%`} />)}</div>
    <ul className="sf-dna-colors">{d.colors.map((c,i) => <li key={i}><i style={{ background: c.hex }} />{c.role} · {c.name} <b>{c.percent}%</b></li>)}</ul>
    <p className="sf-dna-relation"><b>Color Tension {d.colorTension} / 5</b> · {d.colorRelation}</p>
    <details><summary>展开表达、文化与转译详情</summary>
      <dl>
        {d.aliases.length > 0 && <><dt>别名</dt><dd>{d.aliases.join(' / ')}</dd></>}
        <dt>Expression / Composition</dt><dd>{d.expression}</dd>
        <dt>实际执行</dt><dd>{execution.coverage}；{execution.edgeLanguage}；必须看见：{execution.mustShow}；避免：{execution.mustAvoid}</dd>
        <dt>Logo 策略</dt><dd>{d.logoStrategy}</dd>
        <dt>Culture / Meaning</dt><dd>{d.meaning}</dd>
        <dt>可转译性</dt><dd>{d.transferability}</dd>
        <dt>制作适配</dt><dd>{d.production} {productionBoundary}</dd>
        <dt>商业 / 趋势标签</dt><dd>{d.commercialTags.join(' / ')}<p>{d.commercialEvidence}</p></dd>
        <dt>来源与证据</dt><dd>{d.sourceNote}<p>{d.evidence}</p></dd>
        <dt>统一转译边界</dt><dd>{transferBoundary}</dd>
      </dl>
    </details>
    <small>比例与屏幕色值为转译建议，按原鞋允许区域校准。</small>
  </section>;
}

const textFields = {
  season: '日期 / 季度', sourceNote: '来源说明', evidence: '证据与不确定项',
  colorRelation: '明暗 / 冷暖 / 饱和关系', expression: 'Expression / Composition',
  logoStrategy: 'Logo 策略', meaning: '文化 / 情绪意义', transferability: '可转译性',
  production: '制作适配', commercialEvidence: '商业证据（未验证请注明）',
} as const;

export function DnaEditor({ dna: d, onChange }: { dna: DesignDna; onChange: (d: DesignDna) => void }) {
  return <fieldset className="sf-dna-editor wide"><legend>Design DNA · 颜色优先</legend>
    <label><b>资料层级</b><select value={d.tier} onChange={e => onChange({ ...d, tier: e.target.value as DesignDna['tier'] })}>{Object.entries(libraryTiers).map(([v,l]) => <option key={v} value={v}>{l}</option>)}</select></label>
    <div className="sf-dna-source-options"><b>来源类别</b>{sourceCategories.map(source => <label key={source}><input type="checkbox" checked={d.sourceCategories.includes(source)} onChange={e => onChange({ ...d, sourceCategories: e.target.checked ? [...d.sourceCategories, source] : d.sourceCategories.filter(s => s !== source) })} />{source}</label>)}</div>
    <div className="sf-dna-color-editor"><b>主 / 辅 / 强调色 · 比例合计 100%</b>{d.colors.map((c,i) => <div key={i}>
      <span>{c.role}</span>
      <input aria-label={`${c.role}名称`} value={c.name} onChange={e => onChange({ ...d, colors: d.colors.map((x,j) => j === i ? { ...x, name: e.target.value } : x) })} />
      <input aria-label={`${c.role}色值`} type="color" value={c.hex} onChange={e => onChange({ ...d, colors: d.colors.map((x,j) => j === i ? { ...x, hex: e.target.value } : x) })} />
      <input aria-label={`${c.role}比例`} type="number" min="1" max="100" value={c.percent} onChange={e => onChange({ ...d, colors: d.colors.map((x,j) => j === i ? { ...x, percent: Number(e.target.value) } : x) })} /><span>%</span>
    </div>)}</div>
    <label><b>Color Tension · 1–5</b><input type="number" min="1" max="5" step="0.1" value={d.colorTension} onChange={e => onChange({ ...d, colorTension: Number(e.target.value) })} /></label>
    {Object.entries(textFields).map(([key,label]) => <label key={key}><b>{label}</b><textarea rows={2} value={d[key as keyof typeof textFields]} onChange={e => onChange({ ...d, [key]: e.target.value })} /></label>)}
    {(['aliases', 'commercialTags'] as const).map((key) => <label key={key}><b>{key === 'aliases' ? '别名' : '商业 / 趋势标签'}（顿号分隔）</b><input value={d[key].join('、')} onChange={e => onChange({ ...d, [key]: e.target.value.split(/[、，,]/).map(s => s.trim()).filter(Boolean) })} /></label>)}
  </fieldset>;
}
