/** Display naming evidence only. Never changes a layer or supplies new image content. */
export function designNameColours(palette?: { colors?: string; structuredColors?: readonly { role: string; name: string; percent: number }[] }): string[] {
  const colours = [...(palette?.structuredColors || [])];
  if (colours.length) return colours.sort((a,b) => {
    const main = (role: string) => /^(?:主色|主要色|主导色|primary|dominant|main)(?:色|\s+colou?r)?$/iu.test(role.trim()) ? 1 : 0;
    return main(b.role) - main(a.role) || b.percent - a.percent;
  }).map(item => item.name);
  return (palette?.colors || '').split(/[＋+、,，/]/u).map(value => value.trim()).filter(Boolean);
}

type NamingLayer = { medium: string; role: string; instruction: string; pixelSubject?: {motif: string};illustratedSubject?:{motif:string};supportingSymbol?:{motif:string} };
export function executedDesignNameMotifs(layers: readonly NamingLayer[] = []): string[] {
  const motifs: string[] = [];
  const surface = layers.filter(layer => layer.medium === 'surface').sort((a,b) => Number(b.role === 'primary') - Number(a.role === 'primary'));
  for (const layer of surface) {
    const plannedOverlay=layer.instruction.match(/^PANEL_ACCENT_V1：原创非像素图形：([^；。]+)/u)?.[1];
    if(plannedOverlay){motifs.push(plannedOverlay.trim());continue;}
    if (layer.pixelSubject?.motif) { motifs.push(layer.pixelSubject.motif); continue; }
    if (layer.illustratedSubject?.motif) { motifs.push(layer.illustratedSubject.motif); continue; }
    if (layer.supportingSymbol?.motif) { motifs.push(layer.supportingSymbol.motif); continue; }
    // Source observations, choices not yet made, metaphor and prohibitions do
    // not establish an executed subject. Keep ambiguous plans abstractly named.
    const execution = layer.instruction.split(/单源变体|来源观察|单源观察|源案例|参考观察/u)[0];
    for (const clause of execution.split(/[；;。\n]/u)) {
      if (/禁止|不要|不得|不能|未执行|不增加|不画|不采用|不使用|无图案|可选|只从|任选|或者|或|例如|如同|好像|参考|来源|原鞋|原标|Logo/iu.test(clause)) continue;
      const match = clause.match(/(?:图案|图样|主形|主体|符号|纹样)(?:为|是|采用|选用|=|：)\s*(?:原创|一个|一只|一枚)?([\p{Script=Han}]{1,10}?)(?=图案|图样|剪影|轮廓|形象|纹样|，|,|$)/u);
      const motif = match?.[1]?.replace(/^(?:完整|可读|原创)/u, '');
      if (motif && !/色场|色面|像素|方块|单元|主体|符号|图形|轮廓|构图|保留|保持|不|形成|建立|组织|承担/u.test(motif)) motifs.push(motif);
    }
  }
  return [...new Set(motifs)];
}

/** Only an affirmative naming instruction overrides automatic product naming. */
export function explicitDesignName(intent: string): string | undefined {
  for (const clause of intent.split(/[，,。；;\n]/u)) {
    if (/不要|别|禁止|避免|不许|不必|无需|不用|不想|不叫|不取|不命名/u.test(clause)) continue;
    const name = clause.match(/(?:命名为|取名为|名字叫|名称为)\s*[“「『"]?([^”」』"。，,；;\n]{2,16})/u)?.[1]?.trim();
    if (name) return name;
  }
  return undefined;
}
