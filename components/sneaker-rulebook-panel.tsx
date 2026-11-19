import {SNEAKER_RULEBOOK_VERSION,SNEAKER_RULES,SNEAKER_RULE_CHANGE_PROCESS,SNEAKER_PENDING_RULE_CHANGES} from '../lib/sneaker-rulebook';
export function SneakerRulebookPanel(){
  const groups=[...new Set(SNEAKER_RULES.map(rule=>rule.group))];
  return <details className="sf4-surface-selector" style={{marginBottom:16}}>
    <summary style={{cursor:'pointer',fontWeight:700}}>球鞋设计统一规则 · {SNEAKER_RULEBOOK_VERSION} 已锁定</summary>
    <p style={{fontSize:13,lineHeight:1.7}}>{SNEAKER_RULE_CHANGE_PROCESS}</p>
    {groups.map(group=><div key={group}><h4>{group}</h4>{SNEAKER_RULES.filter(rule=>rule.group===group).map(rule=><p key={rule.id} style={{fontSize:13,lineHeight:1.7}}><b>{rule.name}：</b>{rule.boundary}</p>)}</div>)}
    {SNEAKER_PENDING_RULE_CHANGES.map(item=><p key={item} style={{fontSize:12}}>{item}</p>)}
    <p style={{fontSize:12}}>规则与请求检查通过不等于成图已验收。每稿仍按当前原鞋适配，允许范围内的创作无需重新确认规则。</p>
  </details>;
}
