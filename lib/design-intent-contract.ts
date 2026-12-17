/**
 * Bounded, evidence-preserving text contract. This is not semantic understanding,
 * a material classifier, a view-policy override, or permission to edit a surface.
 * No runtime imports: usable by the planner and direct Node strip-types tests.
 */
export type IntentCoverage = 'open' | 'local' | 'broad' | 'all-eligible';
export type IntentOriginalColorRole = 'open' | 'preserve' | 'replace-selected';
export type IntentRichness = 'open' | 'quiet' | 'rich';
export type IntentRegion = 'upper' | 'toe' | 'forefoot' | 'midfoot' | 'quarter' | 'heel' | 'sidewall' | 'logo' | 'laces' | 'tongue' | 'collar' | 'lining' | 'pull-tab' | 'sole';
export type IntentScope = {
  side: 'any' | 'outer' | 'inner' | 'both';
  foot: 'any' | 'left' | 'right' | 'both';
  regions: IntentRegion[];
};
export type IntentColorDirectives = {
  requestedTokens: string[];
  primaryTokens: string[];
  forbiddenTokens: string[];
  requiredColors: string[];
  forbiddenColors: string[];
  onlyColors: boolean;
  neutralOnly: boolean;
  positiveText: string;
  negativeClauses: string[];
};
export type ScopedIntentDirective = {
  raw: string;
  scope: IntentScope;
  coverage?: Exclude<IntentCoverage, 'open'>;
  originalColorRole?: Exclude<IntentOriginalColorRole, 'open'>;
  richness?: Exclude<IntentRichness, 'open'>;
  colors: IntentColorDirectives;
  /** Only an explicit "只改/仅设计/只在" restricts all other edit locations. */
  restrictEdits: boolean;
};
export type IntentExclusion = {
  raw: string;
  scope: IntentScope;
  kind: 'coverage' | 'richness' | 'color' | 'expression' | 'surface';
  value: string;
};
export type DesignIntentContract = {
  version: 1;
  raw: string;
  coverage: IntentCoverage;
  originalColorRole: IntentOriginalColorRole;
  richness: IntentRichness;
  globalColors: IntentColorDirectives;
  scopedDirectives: ScopedIntentDirective[];
  exclusions: IntentExclusion[];
  conflicts: string[];
  unknowns: string[];
  unparsedClauses: string[];
  /** Global fragments only; useful to retire legacy global-regex selectors. */
  globalPositiveText: string;
  globalNegativeClauses: string[];
};

const unique = <T,>(values: readonly T[]): T[] => [...new Set(values)];
const isGlobal = (scope: IntentScope) => scope.side === 'any' && scope.foot === 'any' && scope.regions.length === 0;
const colorPattern = /奶油白|焦糖(?:棕)?|咖啡(?:色)?|卡其(?:色)?|香槟金|古铜(?:金)?|朱砂(?:红)?|玫红|洋红|粉红|藏蓝|靛蓝|钴蓝|橄榄绿|绿松石|(?:荧光|电光|亮|浅|深|暗|正|暖|冷|墨)?[蓝绿红紫橙粉黄棕灰黑白青银金](?:色)?/gu;
const negativePattern = /(?:不要|不用|不加|禁止|避免|不做|不想|不得|不能|不准|不需要|不保留|不保持|不改动|不改变|不改|不换|不设计|不处理)[^，,。；;！!？?\n]*/gu;
const regionTerms: readonly [RegExp, IntentRegion][] = [
  [/主要鞋面|整个鞋面|鞋身|鞋面/u, 'upper'], [/鞋头|包头/u, 'toe'], [/前掌/u, 'forefoot'],
  [/中腰|中足|(?:鞋身|鞋面|鞋)?中部(?:鞋面)?|足弓/u, 'midfoot'], [/后腰/u, 'quarter'], [/后跟|鞋跟/u, 'heel'], [/侧墙|中底/u, 'sidewall'],
  [/logo|标志|原标/iu, 'logo'], [/鞋带/u, 'laces'], [/鞋舌/u, 'tongue'], [/鞋口|领口/u, 'collar'],
  [/内里|内衬/u, 'lining'], [/拉环|提带/u, 'pull-tab'], [/接地|外底|鞋底(?!色)|底纹/u, 'sole'],
];
const regionLabels: Record<IntentRegion, string> = { upper: '主要鞋面', toe: '鞋头', forefoot: '前掌', midfoot: '中腰', quarter: '后腰', heel: '后跟', sidewall: '非接地中底侧墙', logo: '原Logo', laces: '完整鞋带', tongue: '鞋舌', collar: '鞋口', lining: '内里', 'pull-tab': '拉环', sole: '接地外底' };
const localPattern = /局部|点睛|小范围|少量点缀|只改|仅改|只设计|仅设计|只处理|仅处理|只在|仅在/u;
const broadPattern = /大面积|大范围|跨区|跨裁片|大片|大色面|整片(?:改色|换色|设计)|(?:多个|多块|多区域).{0,18}(?:合并|连续主色场|连续色场)/u;
const materialBroadPattern = /(?:整片|整块|整段|整体|全幅|满版)(?:[^，,。；;]{0,14})?(?:喷色|喷涂|喷漆|做旧|渐变|涂实|填色|图案|图形|覆盖)/u;
const allPattern = /(?:全部|所有)(?:已)?(?:获准|授权|选中|勾选)(?:的)?(?:区域|面|位置)(?:都)?(?:换色|改色|覆盖|设计)?|全改色|全部改色|全(?:鞋|面|部|域|表面)(?:都)?(?:换色|改色|覆盖|设计)|整(?:双|鞋|体)(?:都)?(?:换色|改色|改成|设计)|全(?:部)?可(?:设计|施工|改色)(?:区域|面)|所有可(?:设计|施工|改色)(?:区域|面)/u;
const preservePattern = /(?:保留|保持|沿用|不改动?|不改变)(?:原鞋)?(?:原有)?(?:底色|原底色|原色|原配色)|(?:原色|原底色|原配色)(?:保留|不变|为主|保持)/u;
const replacePattern = /全改色|全部改色|替换(?:原)?(?:底色|原色)|不保留(?:原鞋)?(?:底色|原色)|(?:换掉|改变|更换)(?:原鞋)?(?:底色|原色)|(?:全|整|选中|已选|指定|可施工).{0,10}(?:改色|换色|改成)/u;
const quietPattern = /克制|简洁|简约|极简|安静|低调|清爽|留白多|低密度|少细节/u;
const richPattern = /丰富|密集|高密度|繁复|繁密|多层次|层次多|细节多|浓密/u;
const expressionTerms = ['符号', '图案', '图形', '文字', '涂鸦', '做旧', '线画', '描边', '泼墨', '喷点', '渐变', '暗花', '纹样', '手绘'] as const;
const treatmentExclusions = ['喷色','喷涂','喷漆','喷绘','薄喷','旧化','风化','干刷','磨蚀'] as const;

export function intentColorFamily(token: string): string {
  if (/粉|玫红|洋红/u.test(token)) return 'pink';
  if (/棕|焦糖|咖啡|卡其|古铜/u.test(token)) return 'brown';
  if (/红|朱砂/u.test(token)) return 'red';
  if (/橙/u.test(token)) return 'orange';
  if (/黄|金/u.test(token)) return 'yellow';
  if (/松石|青/u.test(token)) return 'cyan';
  if (/绿|橄榄/u.test(token)) return 'green';
  if (/蓝|靛|钴/u.test(token)) return 'blue';
  if (/紫/u.test(token)) return 'purple';
  if (/白/u.test(token)) return 'white';
  if (/灰|银/u.test(token)) return 'gray';
  if (/黑/u.test(token)) return 'black';
  return 'unknown';
}
function colorTokens(value: string) {
  // These are visual/technical words, not color assignments.
  const text = value.replace(/留白|白描|金属|黑暗|黑科技|蓝牙|红外|黄金比例/gu, '');
  return unique(text.match(colorPattern) || []);
}
function emptyColors(): IntentColorDirectives {
  return { requestedTokens: [], primaryTokens: [], forbiddenTokens: [], requiredColors: [], forbiddenColors: [], onlyColors: false, neutralOnly: false, positiveText: '', negativeClauses: [] };
}
function scopeFor(text: string,materialTreatments=false): IntentScope {
  const outer = /外侧|外面/u.test(text), inner = /内侧|里面/u.test(text);
  const left = /左(?:脚|鞋)/u.test(text), right = /右(?:脚|鞋)/u.test(text);
  return { side: /内外侧|内外两侧/u.test(text) || outer && inner ? 'both' : outer ? 'outer' : inner ? 'inner' : 'any',
    foot: /左右(?:脚|鞋)|两只(?:脚|鞋)/u.test(text) || left && right ? 'both' : left ? 'left' : right ? 'right' : 'any',
    regions: regionTerms.filter(([pattern, region]) => {
      if(materialTreatments&&region==='sole')return pattern.test(text.replace(/非接地/gu,''));
      if(materialTreatments&&region==='sidewall'&&/非接地鞋帮/u.test(text))return true;
      return pattern.test(region === 'upper' ? text.replace(/(?:鞋身|鞋面)?中部(?:鞋面)?/gu, '') : region === 'midfoot' ? text.replace(/(?:后跟|鞋跟|鞋头|前掌|后腰|鞋带|鞋舌|中底|侧墙|鞋底|鞋口|拉环|Logo|标志)(?:的)?中部/giu, '') : text);
    }).map(([, region]) => region),
  };
}
/** Split on explicit new locations only after an action; region lists stay together. */
function clausesFor(raw: string): string[] {
  const result: string[] = [];
  for (const sentence of raw.split(/[，,。；;！!？?\n]+|但是|但|而且/u)) {
    const locations = [...sentence.matchAll(/(?:左脚|右脚|左鞋|右鞋)?(?:外侧|内侧|鞋头|后跟|前掌|中腰|后腰|鞋带|鞋舌|鞋口|中底|Logo|logo)/gu)];
    let start = 0;
    for (const location of locations) {
      const at = location.index;
      const before = sentence.slice(start, at);
      if (at > start && (colorTokens(before).length > 0 || quietPattern.test(before) || richPattern.test(before) || preservePattern.test(before) || allPattern.test(before))) {
        result.push(before.trim()); start = at;
      }
    }
    if (sentence.slice(start).trim()) result.push(sentence.slice(start).trim());
  }
  return result.filter(Boolean);
}
function colorsFor(raw: string, scoped: boolean, materialTreatments = false): IntentColorDirectives {
  const colors = emptyColors();
  colors.negativeClauses = raw.match(negativePattern) || [];
  colors.positiveText = colors.negativeClauses.reduce((value, clause) => value.replace(clause, ''), raw).trim();
  // A negated exclusivity request is not a ban on that color.
  colors.forbiddenTokens = unique(colors.negativeClauses.filter(clause => !/^(?:不要|不用|避免|不想)(?:再)?(?:只|仅)/u.test(clause)).flatMap(colorTokens));
  const requested = colors.positiveText.match(/(?:只用|仅用|仅保留|只保留|使用|用|采用|保留|换成|改成|改为|换为|主色(?:为|是|用)?)[^，。；]+|[^，。；]+(?:为主|作主色|做主色)/gu) || [];
  colors.primaryTokens = colorTokens((colors.positiveText.match(/[^，。；]{0,18}(?:为主|作主色|做主色)|主色[^，。；]{0,18}/gu) || []).join(' '));
  colors.requestedTokens = unique([...colors.primaryTokens, ...colorTokens(requested.join(' '))]);
  if (materialTreatments && /渐变|过渡/u.test(colors.positiveText)) {
    const endpoints = colors.positiveText.match(new RegExp(`(${colorPattern.source})\\s*(?:渐变到|过渡到|到|至|→)\\s*(${colorPattern.source})`, 'u'));
    if (endpoints) colors.requestedTokens = unique([endpoints[1], endpoints[2], ...colors.requestedTokens]);
  }
  if (materialTreatments && !colors.requestedTokens.length) {
    const motif = colors.positiveText.match(/(?:画|绘制|加|点缀)\s*[^，,。；;]{1,30}(?:图案|图形|符号|星星|皇冠|蝴蝶|叶形|花形|爱心)/u);
    if (motif) colors.requestedTokens = colorTokens(motif[0]);
  }
  // "内侧黑色" is a direct scoped assignment; unscoped metaphor/color mentions stay unparsed.
  if (scoped && !colors.requestedTokens.length) {
    let remainder = colors.positiveText.replace(/左脚|右脚|左鞋|右鞋|内外侧|外侧|内侧|外面|里面/gu, '');
    for (const [pattern] of regionTerms) remainder = remainder.replace(pattern, '');
    // R2 sidewall assignment: accept a direct "中底侧墙局部蓝色设计" label.
    // Unrelated motif/metaphor words still prevent this narrow color inference.
    if(/中底|侧墙/u.test(colors.positiveText))remainder=remainder.replace(/中底|侧墙|局部|小范围|大面积|整片|设计|改色/gu,'');
    const tokens = colorTokens(remainder);
    for (const token of tokens) remainder = remainder.replace(token, '');
    if (/^[\s、和与及为是的以:：+＋]*$/u.test(remainder)) colors.requestedTokens = tokens;
  }
  colors.onlyColors = /只用|仅用|仅保留|只保留|纯黑|全黑|纯白|全白/u.test(colors.positiveText);
  if (!colors.requestedTokens.length && /纯黑|全黑/u.test(colors.positiveText)) colors.requestedTokens = ['黑色'];
  if (!colors.requestedTokens.length && /纯白|全白/u.test(colors.positiveText)) colors.requestedTokens = ['白色'];
  // "只保留原色" has no named color set. It cannot create an empty-palette restriction.
  colors.onlyColors &&= colors.requestedTokens.length > 0;
  colors.requiredColors = unique(colors.requestedTokens.map(intentColorFamily));
  colors.forbiddenColors = unique(colors.forbiddenTokens.filter(token => /^[红橙黄绿蓝青紫粉棕黑白灰](?:色)?$/u.test(token)).map(intentColorFamily));
  colors.neutralOnly = colors.onlyColors && colors.requiredColors.every(family => ['black', 'gray', 'white'].includes(family));
  return colors;
}
function mergeColors(items: readonly IntentColorDirectives[]): IntentColorDirectives {
  return { requestedTokens: unique(items.flatMap(item => item.requestedTokens)), primaryTokens: unique(items.flatMap(item => item.primaryTokens)), forbiddenTokens: unique(items.flatMap(item => item.forbiddenTokens)), requiredColors: unique(items.flatMap(item => item.requiredColors)), forbiddenColors: unique(items.flatMap(item => item.forbiddenColors)), onlyColors: items.some(item => item.onlyColors), neutralOnly: items.some(item => item.onlyColors) && items.flatMap(item => item.requiredColors).every(family => ['black', 'gray', 'white'].includes(family)), positiveText: items.map(item => item.positiveText).filter(Boolean).join('，'), negativeClauses: items.flatMap(item => item.negativeClauses) };
}
const sameScope = (a: IntentScope, b: IntentScope) => a.side === b.side && a.foot === b.foot && [...a.regions].sort().join('|') === [...b.regions].sort().join('|');
const regionOverlap = (a: IntentRegion, b: IntentRegion) => a === b || a === 'upper' && ['forefoot', 'midfoot', 'quarter'].includes(b) || b === 'upper' && ['forefoot', 'midfoot', 'quarter'].includes(a);
function scopesOverlap(a: IntentScope, b: IntentScope) {
  return (a.side === 'any' || a.side === 'both' || b.side === 'any' || b.side === 'both' || a.side === b.side)
    && (a.foot === 'any' || a.foot === 'both' || b.foot === 'any' || b.foot === 'both' || a.foot === b.foot)
    && (!a.regions.length || !b.regions.length || a.regions.some(region => b.regions.some(other => regionOverlap(region, other))));
}
function colorAllowedByOnly(token: string, colors: IntentColorDirectives) {
  return colors.requestedTokens.some(allowed => /^[红橙黄绿蓝青紫粉棕黑白灰](?:色)?$/u.test(allowed)
    ? intentColorFamily(allowed) === intentColorFamily(token)
    : allowed.replace(/色$/u, '') === token.replace(/色$/u, ''));
}
function colorForbidden(token: string, colors: IntentColorDirectives) {
  return colors.forbiddenColors.includes(intentColorFamily(token)) || colors.forbiddenTokens.some(forbidden => forbidden.replace(/色$/u, '') === token.replace(/色$/u, ''));
}
export function parseDesignIntentContract(raw: string, materialTreatments = false): DesignIntentContract {
  const directives: ScopedIntentDirective[] = [], exclusions: IntentExclusion[] = [], unparsedClauses: string[] = [], conflicts: string[] = [];
  const broad = (text: string) => broadPattern.test(text) || materialTreatments && materialBroadPattern.test(text);
  for (const clause of clausesFor(raw)) {
    const scope = scopeFor(clause,materialTreatments), colors = colorsFor(clause, !isGlobal(scope), materialTreatments);
    const positive = colors.positiveText;
    const coverages: Exclude<IntentCoverage, 'open'>[] = [
      ...(allPattern.test(positive) ? ['all-eligible' as const] : []),
      ...(broad(positive) ? ['broad' as const] : []),
      ...(localPattern.test(positive) ? ['local' as const] : []),
    ];
    const richnesses: Exclude<IntentRichness, 'open'>[] = [...(quietPattern.test(positive) ? ['quiet' as const] : []), ...(richPattern.test(positive) ? ['rich' as const] : [])];
    // Preserve can be a negative edit instruction; "不保留原色" is instead replacement.
    const negatedPreserve = /(?:不要|不用|不)(?:保留|保持)(?:原鞋)?(?:底色|原底色|原色|原配色)/u.test(clause);
    const ambiguousNegation = /(?:不要|不用|不能|不必)(?:再)?不/u.test(clause);
    const preserve = !ambiguousNegation && !negatedPreserve && (preservePattern.test(positive) || /(?:不改动?|不改变)(?:原鞋)?(?:底色|原底色|原色|原配色)|(?:原色|原底色|原配色)不变/u.test(clause));
    const replace = !ambiguousNegation && (replacePattern.test(positive) || negatedPreserve);
    const originalRoles: Exclude<IntentOriginalColorRole, 'open'>[] = [...(preserve ? ['preserve' as const] : []), ...(replace ? ['replace-selected' as const] : [])];
    if (coverages.includes('local') && coverages.some(value => value !== 'local')) conflicts.push(`覆盖要求冲突：${clause}`);
    if (richnesses.length > 1) conflicts.push(`丰富度要求冲突：${clause}`);
    if (originalRoles.length > 1) conflicts.push(`原色职责冲突：${clause}`);
    for (const negative of colors.negativeClauses) {
      if (/^(?:不要|不用|避免|不想)(?:再)?(?:只|仅)/u.test(negative)) continue;
      if (localPattern.test(negative)) exclusions.push({ raw: negative, scope, kind: 'coverage', value: 'local' });
      if (allPattern.test(negative)) exclusions.push({ raw: negative, scope, kind: 'coverage', value: 'all-eligible' });
      if (broad(negative)) exclusions.push({ raw: negative, scope, kind: 'coverage', value: 'broad' });
      if (quietPattern.test(negative)) exclusions.push({ raw: negative, scope, kind: 'richness', value: 'quiet' });
      if (richPattern.test(negative)) exclusions.push({ raw: negative, scope, kind: 'richness', value: 'rich' });
      for (const token of colorTokens(negative)) exclusions.push({ raw: negative, scope, kind: 'color', value: token });
      const terms=materialTreatments?[...expressionTerms,...treatmentExclusions]:expressionTerms;
      for (const token of terms.filter(term => negative.includes(term))) exclusions.push({ raw: negative, scope, kind: 'expression', value: token });
      if (/不(?:改动?|改变|换|设计|处理)/u.test(negative)) for (const region of scope.regions) exclusions.push({ raw: negative, scope, kind: 'surface', value: region });
    }
    // Keeping a named whole surface unchanged is a scope exclusion, unlike
    // merely preserving its colour, grain or material while adding artwork.
    for (const [term, region] of regionTerms) {
      if (!scope.regions.includes(region)) continue;
      const match = term.exec(positive);
      if (match && /^(?:的)?(?:整个|整片|部位|区域|裁片)?(?:保持|保留)?(?:原样|不变)/u.test(positive.slice(match.index + match[0].length)))
        exclusions.push({ raw: clause, scope: { ...scope, regions: [region] }, kind: 'surface', value: region });
    }
    const directive: ScopedIntentDirective = { raw: clause, scope, coverage: coverages[0], originalColorRole: originalRoles[0], richness: richnesses[0], colors, restrictEdits: /只改|仅改|只设计|仅设计|只处理|仅处理|只在|仅在/u.test(positive) && !isGlobal(scope) };
    directives.push(directive);
    if (!directive.coverage && !directive.originalColorRole && !directive.richness && !colors.requestedTokens.length && !colors.forbiddenTokens.length && !exclusions.some(item => item.raw && clause.includes(item.raw))) unparsedClauses.push(clause);
  }
  const globals = directives.filter(item => isGlobal(item.scope));
  function globalValue<K extends 'coverage' | 'originalColorRole' | 'richness'>(key: K): NonNullable<ScopedIntentDirective[K]> | 'open' {
    const values = unique(globals.flatMap(item => item[key] ? [item[key]!] : []));
    const compatibleBreadth = key === 'coverage' && values.length === 2 && values.includes('broad' as NonNullable<ScopedIntentDirective[K]>) && values.includes('all-eligible' as NonNullable<ScopedIntentDirective[K]>);
    if (values.length > 1 && !compatibleBreadth) conflicts.push(`全局${key}存在相互冲突的要求，请核对原文`);
    return compatibleBreadth ? 'all-eligible' as NonNullable<ScopedIntentDirective[K]> : values.length === 1 ? values[0] : 'open';
  }
  for (let i = 0; i < directives.length; i++) {
    const current = directives[i];
    for (const other of directives.slice(i + 1)) {
      if (!scopesOverlap(current.scope, other.scope)) continue;
      for (const key of ['coverage', 'originalColorRole', 'richness'] as const) {
        // Side-specific aesthetics may override a broad aesthetic, but two requests
        // for the same scope, and preserve-vs-replace on overlapping scopes, require review.
        if ((sameScope(current.scope, other.scope) || key === 'originalColorRole') && current[key] && other[key] && current[key] !== other[key]) {
          if (key === 'coverage' && [current[key], other[key]].every(value => value !== 'local')) continue;
          conflicts.push(`重叠范围的${key}要求冲突：${current.raw}；${other.raw}`);
        }
      }
    }
    for (const other of directives.filter(item => scopesOverlap(item.scope, current.scope))) {
      for (const token of current.colors.requestedTokens) {
        if ((!isGlobal(current.scope) || isGlobal(other.scope) || current.colors.onlyColors) && colorForbidden(token, other.colors)) conflicts.push(`颜色要求与排除冲突：${current.raw}；${other.raw}`);
        if (other !== current && (!isGlobal(current.scope) || isGlobal(other.scope)) && other.colors.onlyColors && !colorAllowedByOnly(token, other.colors)) conflicts.push(`限定色组与区域颜色冲突：${current.raw}；${other.raw}`);
      }
    }
    for (const exclusion of exclusions.filter(item => scopesOverlap(item.scope, current.scope))) {
      if (exclusion.kind === 'coverage' && exclusion.value === current.coverage || exclusion.kind === 'richness' && exclusion.value === current.richness) conflicts.push(`正向要求与排除冲突：${current.raw}；${exclusion.raw}`);
    }
  }
  const globalColors = mergeColors(globals.map(item => item.colors));
  return { version: 1, raw, coverage: globalValue('coverage'), originalColorRole: globalValue('originalColorRole'), richness: globalValue('richness'), globalColors,
    scopedDirectives: directives.filter(item => !isGlobal(item.scope)), exclusions, conflicts: unique(conflicts), unparsedClauses,
    unknowns: ['仅解析有限的明确中文范围、原色、丰富度与颜色指令；未识别语义保留原文供人工核对', '文字不证明材料、裁片、脚别、内外侧权限或生产可行性；保护区和材料门禁始终优先', ...unparsedClauses.map(clause => `尚未结构化：${clause}`)],
    globalPositiveText: globalColors.positiveText, globalNegativeClauses: globalColors.negativeClauses };
}

/** Global palette selectors must use this instead of matching the whole input. */
export function parseGlobalColorDirectives(raw: string): IntentColorDirectives {
  return parseDesignIntentContract(raw).globalColors;
}
export function intentScopeLabel(scope: IntentScope): string {
  const foot = { any: '', left: '左脚', right: '右脚', both: '双脚' }[scope.foot];
  const side = { any: '', outer: '外侧', inner: '内侧', both: '内外侧' }[scope.side];
  return [foot, side, scope.regions.map(region => regionLabels[region]).join('、')].filter(Boolean).join('') || '全局设计范围';
}
function scopedValue<K extends 'coverage' | 'richness' | 'originalColorRole'>(contract: DesignIntentContract, key: K, scope?: IntentScope): DesignIntentContract[K] {
  if (!scope) return contract[key];
  const values = unique(contract.scopedDirectives.filter(item => scopesOverlap(item.scope, scope)).flatMap(item => item[key] ? [item[key]!] : []));
  return (values.length === 1 ? values[0] : contract[key]) as DesignIntentContract[K];
}
export function intentCoverageCompatible(contract: DesignIntentContract, mode: 'pinpoint' | 'focused' | 'sectional' | 'linked' | 'panoramic', scope?: IntentScope): boolean {
  const coverage = scopedValue(contract, 'coverage', scope);
  const modes: Record<Exclude<IntentCoverage, 'open'>, readonly string[]> = { local: ['pinpoint', 'focused', 'sectional'], broad: ['sectional', 'linked', 'panoramic'], 'all-eligible': ['sectional', 'linked', 'panoramic'] };
  if (coverage !== 'open' && !modes[coverage].includes(mode)) return false;
  return !contract.exclusions.some(item => item.kind === 'coverage' && (isGlobal(item.scope) || scope && scopesOverlap(item.scope, scope)) && (item.value === 'local' ? ['pinpoint', 'focused'].includes(mode) : item.value === 'all-eligible' ? mode === 'panoramic' : ['linked', 'panoramic'].includes(mode)));
}
export function intentRichnessCompatible(contract: DesignIntentContract, richness: Exclude<IntentRichness, 'open'>, scope?: IntentScope): boolean {
  const required = scopedValue(contract, 'richness', scope);
  return (required === 'open' || required === richness) && !contract.exclusions.some(item => item.kind === 'richness' && item.value === richness && (isGlobal(item.scope) || scope && scopesOverlap(item.scope, scope)));
}
/** Every primary/support/discovery layer can pass the same exclusion gate. */
export function intentExclusionCompatible(contract: DesignIntentContract, candidateText: string, scope?: IntentScope): boolean {
  const positive = (candidateText.match(negativePattern) || []).reduce((value, clause) => value.replace(clause, ''), candidateText);
  const tokens = colorTokens(positive);
  return !contract.exclusions.some(item => {
    if (!isGlobal(item.scope) && !(scope && scopesOverlap(item.scope, scope))) return false;
    if (item.kind === 'expression') return positive.includes(item.value);
    if (item.kind === 'color') return tokens.some(token => colorForbidden(token, colorsFor(`不要${item.value}`, false)));
    if (item.kind === 'richness') return (item.value === 'rich' ? richPattern : quietPattern).test(positive);
    if (item.kind === 'coverage') return (item.value === 'local' ? localPattern : item.value === 'broad' ? broadPattern : allPattern).test(positive);
    return false;
  });
}
/**
 * Intersection only. Callers supply already authorized AND material-eligible IDs.
 * A side/foot request is not convertible into outer-only IDs; pass the actual
 * target scope for such filtering. This helper never opens a medial view policy.
 */
export function resolveEligibleIntentSurfaces<T extends string>(contract: DesignIntentContract, eligibleSurfaces: readonly T[], targetScope: IntentScope = { side: 'outer', foot: 'left', regions: [] }): T[] {
  const restricted = contract.scopedDirectives.filter(item => item.restrictEdits);
  const expanded = (regions: readonly IntentRegion[]) => regions.flatMap(region => region === 'upper' ? ['forefoot', 'midfoot', 'quarter'] : [region]);
  return unique(eligibleSurfaces).filter(surface => {
    const surfaceScope = { ...targetScope, regions: [surface as IntentRegion] };
    if (restricted.length && !restricted.some(item => scopesOverlap(item.scope, surfaceScope) && (!item.scope.regions.length || expanded(item.scope.regions).includes(surface)))) return false;
    return !contract.exclusions.some(item => item.kind === 'surface' && scopesOverlap(item.scope, surfaceScope) && expanded([item.value as IntentRegion]).includes(surface));
  });
}
export function designIntentContractPrompt(contract: DesignIntentContract): string {
  const coverage: Record<IntentCoverage, string> = { open: '覆盖范围开放，不推断为局部或全改', local: '局部范围，不扩展成全鞋设计', broad: '大面积／跨区，但只在获准且材质适配的区域', 'all-eligible': '覆盖全部可施工区域；仅指已授权且材质适配的实体面，不打开未选区、保护区、开放网面或内侧权限' };
  const original: Record<IntentOriginalColorRole, string> = { open: '原色职责开放，不强制保留原色作锚点', preserve: '按明确要求保留原色／原底色', 'replace-selected': '获准选区可替换原底色；未选区和保护区仍保留原样' };
  const richness: Record<IntentRichness, string> = { open: '丰富度开放', quiet: '克制、安静的视觉层级；不自动缩小覆盖面积', rich: '丰富、密集的视觉层级；不自动扩大覆盖面积' };
  const colorLine = (colors: IntentColorDirectives) => [colors.requestedTokens.length ? `${colors.onlyColors ? '只用' : '使用'}${colors.requestedTokens.join('、')}` : '', colors.primaryTokens.length ? `${colors.primaryTokens.join('、')}为主色` : '', colors.forbiddenTokens.length ? `排除${colors.forbiddenTokens.join('、')}` : ''].filter(Boolean).join('；');
  return [
    'DESIGN_INTENT_CONTRACT_V1：覆盖范围、原色职责、丰富度、区域颜色分别执行，不互相推导。',
    `全局：${coverage[contract.coverage]}；${original[contract.originalColorRole]}；${richness[contract.richness]}${colorLine(contract.globalColors) ? `；${colorLine(contract.globalColors)}` : ''}。`,
    // The complete raw request below owns all unparsed details. Do not repeat
    // each clause beside its parsed scope, especially empty Logo/lace clauses.
    ...contract.scopedDirectives.flatMap(item => {
      const rules = [item.coverage && coverage[item.coverage], item.originalColorRole && original[item.originalColorRole], item.richness && richness[item.richness], colorLine(item.colors), item.restrictEdits && '其余未点名范围保持原样'].filter(Boolean);
      return rules.length ? [`限定范围【${intentScopeLabel(item.scope)}】：${rules.join('；')}。`] : [];
    }),
    ...contract.exclusions.map(item => `排除【${intentScopeLabel(item.scope)}】：${item.raw}`),
    ...(contract.conflicts.length ? [`待解决冲突：${contract.conflicts.join('；')}；不得自行选边或把冲突标为已理解。`] : []),
    `完整要求原文（保留未解析内容）：${contract.raw}`,
    '以上仅为有限文字规则识别；所有区域仍须与真实裁片、选区、材质及视图许可取交集，不构成自动视觉或生产验收。',
  ].join('\n');
}
