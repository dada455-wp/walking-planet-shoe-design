/** Bounded numeric conflicts, not image counting or hidden-installation inference. */
export function findLaceHoleLimitConflict(text: string, limit = 5): string | undefined {
  const numeric = (raw: string): number => {
    if (/^\d+$/.test(raw)) return Number(raw);
    const digits: Record<string,number> = {零:0,一:1,二:2,两:2,三:3,四:4,五:5,六:6,七:7,八:8,九:9};
    if (raw.includes('十')) {const [tens,ones]=raw.split('十');return (tens?digits[tens]:1)*10+(ones?digits[ones]:0);}
    return digits[raw] ?? NaN;
  };
  const number = '(\\d{1,3}|[一二两三四五六七八九十]{1,3})';
  const patterns = [
    new RegExp('(?:单侧|每侧|同一侧|外侧|内侧|一侧|单面|每面|同一面).{0,12}?'+number+'\\s*(?:个|处|枚)?\\s*(?:(?:新增|新)?(?:穿透孔|穿孔|孔眼|鞋孔|孔|金属眼|金属孔|鞋眼|穿透))', 'gu'),
    new RegExp('(?:per side|each side|lateral side|medial side).{0,24}?'+number+'\\s*(?:new\\s*)?(?:holes|eyelets|penetrations)', 'giu'),
  ];
  const clauses=text.split(/[，,。；;\n]/u);
  const positive=clauses.filter(clause=>!/(?:不要|不得|不能|不可|禁止|不许|避免|拒绝)/u.test(clause)).join('；');
  const rings=positive.match(new RegExp('(?:单侧|每侧|外侧|内侧|一侧|单面|每面).{0,10}?'+number+'\\s*(?:个|处)?\\s*(?:小环|挂环|固定环|环)', 'u'));
  const perRing=positive.match(new RegExp('每(?:个)?(?:小环|挂环|固定环|环).{0,8}?'+number+'\\s*(?:个|处)?\\s*(?:新增|新)?(?:穿透孔|穿孔|孔)', 'u'));
  if(rings && perRing && numeric(rings[1])*numeric(perRing[1])>limit) return `每侧${rings[1]}个环×每环${perRing[1]}个新穿透=${numeric(rings[1])*numeric(perRing[1])}，超过每鞋每侧最多${limit}孔。请减少站位或改变安装预算；本次尚未调用生图。`;
  for (const clause of clauses) {
    // Explicit prohibitions do not become positive requests. Known original holes are exempt.
    if (/(?:不要|不得|不能|不可|禁止|不许|避免|拒绝|not\s+|never\s+|avoid\s+)/iu.test(clause)) continue;
    for (const pattern of patterns) for (const match of clause.matchAll(pattern)) {
      const beforeCount=clause.slice(0,(match.index || 0)+match[0].indexOf(match[1]));
      const lastOrigin=[...beforeCount.matchAll(/原鞋|原有|已有|现有|原孔|existing|original/giu)].at(-1)?.index ?? -1;
      const lastNew=[...beforeCount.matchAll(/新增|新加|增加|加装|打孔|改为|设置|布置|add|drill/giu)].at(-1)?.index ?? -1;
      if (lastOrigin>=0 && lastOrigin>lastNew) continue;
      if (numeric(match[1]) > limit) return `新增穿透孔要求超过每只鞋每一侧最多${limit}个：${match[0]}。5是上限，不是默认数量；请减少新增孔或重新组织独立外层路线，原有孔不计。本次尚未调用生图。`;
    }
  }
  return undefined;
}
