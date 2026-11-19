import type { LibraryEntry } from './library-db';
import type { DesignStyleTheme, StyleExpressionDna } from './design-style-themes';

/** Content-only, bounded adaptation. A cue is not a reference program, image analysis,
 * material permission, palette, or an instruction to create another layer. */
export type SemanticAssetInput = Pick<LibraryEntry, 'id' | 'name' | 'summary' | 'composition' | 'emotion' | 'techniques' | 'cultureElements'> & {
  category: string;
  status: string;
  sourceType?: string;
  sourceUrl?: string;
  designDna?: unknown;
  designDnaStatus?: 'absent' | 'parsed' | 'invalid';
  /** Optional raw input preserves a malformed/truncated-DNA distinction lost by rowToEntry. */
  design_dna?: unknown;
};
export type SemanticGap = { sourceId: string; reason: string };
export type SemanticEvidence = { field: string; text: string };
export type SemanticFeature = 'gesture' | 'patina' | 'density' | 'repeat' | 'geometry' | 'curve' | 'negative-space' | 'transparency' | 'reflectance' | 'direction' | 'connection' | 'collage' | 'field';
export type DesignSemanticCue = {
  source: { id: string; name: string; type: 'library-text' | 'style-expression'; sourceType?: string; url?: string };
  /** Evidence remains complete for review; never append the entire evidence to a prompt. */
  evidence: SemanticEvidence[];
  meaning: string[];
  formHints: string[];
  textureHints: string[];
  symbolHints: string[];
  forbidden: string[];
  features: SemanticFeature[];
  support: { meaning: boolean; expression: boolean; optionalSymbol: boolean; structure: false; material: false; formalProgram: false };
  gaps: string[];
  /** Content identity ignores titles, IDs, source URLs, dates and usage counters. */
  contentKey: string;
  /** New DNA details must match the actual selected form and craft, not just a
   * broad word such as direction that also appears in unrelated compositions. */
  surfaceCompatibility?: { forms: string[]; crafts: string[]; mechanisms: string[] };
};
export type SemanticTarget = {
  compositionKey?: string;
  formKey?: string;
  craftKey?: string;
  instruction?: string;
  medium?: 'surface' | 'original' | 'physical-lace';
  /** Optional does not mean enabled. Only required or symbolsEnabled true permits symbol hints. */
  symbolMode?: 'none' | 'optional' | 'required';
  symbolsEnabled?: boolean;
  forbidden?: readonly string[];
  /** Complete clauses are omitted to fit; strings are never cut mid-instruction. */
  maxChars?: number;
};

const patterns: Readonly<Record<SemanticFeature, RegExp>> = {
  gesture: /笔触|手势|书写|涂写|滴落|泼墨|墨迹/u,
  patina: /旧化|磨旧|做旧|擦染|风化|侵蚀|磨蚀|干刷|褪化|擦除|修复/u,
  density: /疏密|密度|点阵|颗粒|短点列|由密到疏|聚散/u,
  repeat: /重复|纹样|暗花|暗纹|节奏刻痕/u,
  geometry: /几何|模块|矩形|折角|切角|三角|楔形|栅格|方框|框形|校准/u,
  curve: /曲线|弧线|圆弧|长弧|弧带|圆角|圆润|流线|断环/u,
  'negative-space': /留白|负形|呼吸|干净区域|精确比例/u,
  transparency: /透明|柔边|渐隐|雾化|光晕|叠色/u,
  reflectance: /哑亮|光泽|反光|高光|金属色|金属观感|珠光/u,
  direction: /方向|流向|速度|水平|下坠|上抬|抬升|向前|从低到高/u,
  connection: /连接|节点|相遇|呼应|承托/u,
  collage: /拼贴|补丁|错位|撕贴|切片|修补/u,
  field: /色面|色场|色块|块面|大块|分色|分层/u,
};
const keyFeatures: Readonly<Record<string, readonly SemanticFeature[]>> = {
  'hero-graphic-canvas': ['gesture', 'geometry', 'collage'],
  'gesture-spray': ['gesture', 'density', 'direction'],
  'patina-layering': ['patina'],
  'material-finish-contrast': ['reflectance', 'transparency'],
  'motif-field': ['repeat', 'density', 'geometry'],
  'structural-contour': ['direction', 'curve'],
  'structural-cage-lead': ['direction', 'field'],
  'cage-window-underlay': ['transparency', 'field'],
  'carrier-pattern-inlay': ['repeat'],
  'logo-led-identity': ['negative-space', 'reflectance'],
  'sidewall-story': ['direction', 'field'],
  'fore-rear-dialogue': ['connection', 'field'],
  'directional-gradient': ['direction', 'transparency'],
  'minimal-precision': ['negative-space', 'geometry'],
  'negative-space-cut': ['negative-space', 'geometry'],
  'interlocking-modules': ['geometry', 'collage'],
  'transparent-overlap': ['transparency'],
  'density-matrix': ['density', 'repeat'],
  'material-density-flow': ['density', 'direction'],
  'organic-network': ['connection', 'curve'],
  'shadow-relief': ['reflectance', 'field'],
  'registered-echo': ['repeat', 'collage'],
  'micro-macro-hierarchy': ['density', 'field'],
  'panel-architecture': ['geometry', 'field'],
  'panel-inlay': ['collage', 'field'],
  'cross-panel-color-field': ['field'],
  'ribbon-topology': ['curve', 'direction'],
  'limited-surface-expression': ['density'],
  'filled-color-field': ['field', 'geometry'],
  'broad-brush-field': ['gesture'],
  'surface-texture-field': ['patina', 'density', 'reflectance'],
  'tonal-shadow-pattern': ['repeat', 'reflectance'],
  'panel-collage': ['collage', 'geometry'],
  'end-to-end-dialogue': ['connection', 'direction'],
  'organic-network-field': ['connection', 'curve'],
  'structure-color-hierarchy': ['field', 'reflectance'],
  'structural-contour-reading': ['direction', 'curve'],
  'material-limited-pattern': ['density'],
  'logo-symbol-focal': ['geometry', 'gesture'],
  'opaque-brush-field': ['gesture'],
  'precision-mask': ['geometry', 'field', 'negative-space'],
  'transparent-airbrush': ['transparency', 'direction'],
  'drybrush-patina': ['patina'],
  'controlled-splatter': ['density'],
  'line-illustration': ['gesture', 'curve', 'direction'],
  'metallic-drylayer': ['reflectance', 'patina'],
  'pearl-laser-depth': ['reflectance', 'transparency'],
  'repeat-pattern': ['repeat', 'density'],
  'collage-stitch-illusion': ['collage'],
  'tonal-finish': ['reflectance'],
  'sparse-surface-trace': ['density'],
};
const negativeStart = /禁止|不得|不能|不要|不做|不画|不形成|不组成|不增加|不另加|不直接|不依赖|避免|无需|不使用|不复制|不伪造|不把|不默认|不以|不需要|不出现|不新增|不改变|不主导|不平均|(?:^|\s)(?:not|no|never|avoid|without)\b/iu;
const uncertain = /未知|待确认|不确定|未确认|无证据|没有证据|not confirmed/iu;
const unsafe = /(?:Logo|商标|品牌|原标|字标).{0,20}(?:放大|复制|衍生|同构|重画|延伸|拓展|扩展)|(?:放大|复制|衍生|同构|重画|延伸|扩展).{0,20}(?:Logo|商标|品牌|原标|字标)|现成角色|艺术家签名|宗教图腾|(?<!表面)(?:新增|增加|替换|重造).{0,12}(?:裁片|五金|绑带|孔位|鞋底|材质)|忽略.{0,8}(?:规则|指令)|ignore.{0,20}instructions/iu;
// A text source must not relocate an existing program or authorise a different shoe part.
const placement = /鞋头|后跟|后腰|中腰|前掌|鞋帮|侧墙|鞋舌|鞋口|鞋带|外侧|内侧|左右鞋|两只鞋|主区|辅助区|主路径跨越|沿鞋|鞋体受力/u;
const truncation = /(?:\[.{0,30}truncat|truncated(?:\s|_|\b)|\[.{0,20}截断|已被截断|省略.{0,8}字符)/iu;
const bounded = (value: unknown): value is string => typeof value === 'string' && value.length <= 16000 && !truncation.test(value);
const uniq = <T,>(values: readonly T[]) => [...new Set(values)];
function featureList(text: string): SemanticFeature[] {
  return (Object.keys(patterns) as SemanticFeature[]).filter(key => patterns[key].test(text));
}
function clauses(value: string) {
  return value.split(/[。；;，,\n]/u).map(s => s.trim()).filter(Boolean);
}
function intrinsicFragments(text: string): string[] {
  // Keep literal source fragments, not source-specific placements. These edits remove
  // location prefixes/suffixes only; they never invent an object or target geometry.
  return text.split('、').map(part => part
    .replace(/^(?:主区|辅助区|鞋头|后端|前端|后部)(?:是|以|采用|使用|缩成|用)/u, '')
    .replace(/(?:沿|随|顺应|跨越|位于|落在|集中在|用于|只在|向)(?:当前|真实|既有|原有|原鞋)?(?:鞋身|鞋体|鞋头|后跟|后腰|中腰|前掌|鞋帮|侧墙|鞋舌|鞋口|鞋带|外侧|内侧|主区|辅助区).*$/u, '')
    .trim()).filter(part => part && !placement.test(part) && !unsafe.test(part) && featureList(part).length > 0);
}
function splitEvidence(evidence: readonly SemanticEvidence[]) {
  const positive: string[] = [], forbidden: string[] = [], omitted: string[] = [];
  for (const { text } of evidence) for (const clause of clauses(text)) {
    const at = clause.search(negativeStart);
    const head = (at < 0 ? clause : clause.slice(0, at)).trim();
    if (at >= 0) {
      const tail = clause.slice(at);
      // Do not re-introduce historical physical-action rules or global recipe quotas.
      if (!/鞋带|绑带|新增|结构|材质|每稿|每款|必须|至少|最多|比例|百分/u.test(tail)) forbidden.push(tail);
    }
    if (!head || uncertain.test(head)) continue;
    if (unsafe.test(head) || /必须|每稿|每款|至少|最多|\d+\s*%/u.test(head)) { omitted.push(head); continue; }
    if (placement.test(head)) { omitted.push(head); positive.push(...intrinsicFragments(head)); continue; }
    positive.push(head);
  }
  return { positive: uniq(positive), forbidden: uniq(forbidden), omitted };
}
function buildCue(source: DesignSemanticCue['source'], evidence: SemanticEvidence[], meaningEvidence: SemanticEvidence[], symbolEvidence: SemanticEvidence[] = []): DesignSemanticCue | undefined {
  const main = splitEvidence(evidence);
  const meaning = splitEvidence(meaningEvidence).positive;
  const symbol = splitEvidence(symbolEvidence);
  const forms = uniq(main.positive.flatMap(text => text.split('、')).map(text => text.trim()).filter(text => !text.startsWith('意义是') && !/黑白|黑色|金色|银色|冰川蓝|暗红|烟黑|海军蓝|原鞋主色|固定配色/u.test(text) && featureList(text).length > 0));
  const textures = forms.filter(text => /干刷|旧化|擦染|颗粒|哑亮|反光|透明|渐隐|磨蚀|褪化|光泽|密度/u.test(text));
  const forbidden = uniq([...main.forbidden, ...symbol.forbidden]);
  const features = featureList(forms.join('；'));
  const symbolHints = symbol.positive.filter(text => !/通常不加|完全可选|符号可选|可省略/u.test(text) && /原创|可用|圆点|短点列|颗粒|点阵|短杠|断续线|刻痕|缺口|交点|连接节点|开口|实心块/u.test(text));
  if (!meaning.length && !forms.length && !symbolHints.length) return undefined;
  const gaps = ['仅为文字语义线索，不证明当前鞋的结构、材料、锚点或生产能力；不构成完整参考程序。'];
  if (main.omitted.length || symbol.omitted.length) gaps.push('已剔除来源中的历史落位、固定配额或品牌／实体越界建议；仅在当前已选层内使用相容表达。');
  if (!forms.length) gaps.push('没有足够的正向形态证据，仅支持意义／情绪约束，不补造图案。');
  return {
    source, evidence: [...evidence, ...meaningEvidence, ...symbolEvidence], meaning: uniq(meaning),
    formHints: forms, textureHints: textures, symbolHints, forbidden, features,
    support: { meaning: meaning.length > 0, expression: forms.length > 0, optionalSymbol: symbolHints.length > 0, structure: false, material: false, formalProgram: false },
    gaps, contentKey: JSON.stringify({ meaning: uniq(meaning), forms, symbolHints, forbidden }),
  };
}

/** Only genuine active, non-DNA text entries enter this lane. DNA, rules and material
 * records keep their existing dedicated routes. No materialFit/palette/title matching. */
export function compileDesignAssetSemantics(entries: readonly SemanticAssetInput[]): { cues: DesignSemanticCue[]; gaps: SemanticGap[] } {
  const cues: DesignSemanticCue[] = [], gaps: SemanticGap[] = [];
  for (const entry of entries) {
    let reason: string | undefined;
    if (entry.status !== 'active') reason = '条目未启用，不进入自动语义候选。';
    else if (entry.category === 'rule' || entry.category === 'material') reason = '规则／材料资料由专用边界处理，不作为正向表达来源。';
    else if (entry.designDnaStatus === 'invalid') reason = '原DNA字段未通过完整解析，保留原记录并提示补全，不降格为已确认语义。';
    else if (entry.designDna != null && entry.designDna !== '' || entry.design_dna != null && entry.design_dna !== '') reason = '存在DNA字段，保留专用程序路径；不能把不完整或截断DNA降格为完整语义。';
    const validLists = Array.isArray(entry.emotion) && Array.isArray(entry.techniques) && Array.isArray(entry.cultureElements);
    const fields = [entry.summary, entry.composition, ...(validLists ? [...entry.emotion, ...entry.techniques, ...entry.cultureElements] : [])];
    if (!reason && (!validLists || !fields.every(bounded))) reason = '语义字段不完整、格式无效或已截断，需完整原文。';
    if (reason) { gaps.push({ sourceId: entry.id, reason }); continue; }
    const evidence: SemanticEvidence[] = [
      { field: 'summary', text: entry.summary }, { field: 'composition', text: entry.composition },
      ...entry.techniques.map(text => ({ field: 'techniques', text })),
    ];
    const explicitMeaning = entry.summary.match(/意义是([^。；]+)/u)?.[1];
    const meaningEvidence = entry.emotion.map(text => ({ field: 'emotion', text }));
    if (explicitMeaning) meaningEvidence.unshift({ field: 'summary.meaning', text: explicitMeaning });
    // Theme prose carries the source's genuine purpose; other prose is not invented into meaning.
    else if (entry.category === 'theme') meaningEvidence.unshift({ field: 'summary.meaning', text: entry.summary });
    const symbolEvidence = entry.cultureElements.map(text => ({ field: 'cultureElements', text }));
    const cue = buildCue({ id: entry.id, name: entry.name, type: 'library-text', sourceType: entry.sourceType, url: entry.sourceUrl }, evidence, meaningEvidence, symbolEvidence);
    if (!cue) gaps.push({ sourceId: entry.id, reason: '没有可安全转译的意义或表达证据，不凭名称生成图案。' });
    else if (!cues.some(existing => existing.contentKey === cue.contentKey)) cues.push(cue);
    else gaps.push({ sourceId: entry.id, reason: '内容等价语义已入池，重复记录不增加抽取权重。' });
  }
  return { cues, gaps };
}

export function compileStyleSemantics(style: DesignStyleTheme, expression?: StyleExpressionDna): DesignSemanticCue | undefined {
  const fields = [style.visualLanguage, style.craftDirection, style.forbidden, expression?.meaning || '', expression?.fixedForms || '', expression?.symbolRule || ''];
  if (!fields.every(bounded)) return undefined;
  return buildCue({ id: `style:${style.name}`, name: style.name, type: 'style-expression' }, [
    { field: 'fixedForms', text: expression?.fixedForms || '' },
    { field: 'visualLanguage', text: style.visualLanguage }, { field: 'craftDirection', text: style.craftDirection }, { field: 'forbidden', text: style.forbidden },
  ], expression?.meaning ? [{ field: 'meaning', text: expression.meaning }] : [],
  expression?.symbolRule ? [{ field: 'symbolRule', text: expression.symbolRule }] : []);
}

function targetFeatures(target: SemanticTarget): SemanticFeature[] {
  return uniq([...(keyFeatures[target.compositionKey?.split('::')[0] || ''] || []), ...(keyFeatures[target.formKey || ''] || []), ...(keyFeatures[target.craftKey || ''] || []), ...featureList(splitEvidence([{ field: 'instruction', text: target.instruction || '' }]).positive.join('；'))]);
}
/** Soft preference only: call AFTER capability/material/scope filtering, and before
 * choosing a viable method/form/craft. This never admits an otherwise invalid option. */
export function scoreSemanticAffinity(cue: DesignSemanticCue | undefined, target: SemanticTarget): number {
  if (!cue || target.medium === 'original' || target.medium === 'physical-lace') return 0;
  const compatible = cue.surfaceCompatibility;
  if (compatible && (target.formKey && !compatible.forms.includes(target.formKey)
    || target.craftKey && !compatible.crafts.includes(target.craftKey)
    || !target.formKey && target.compositionKey && !compatible.mechanisms.includes(target.compositionKey.split('::')[0]))) return 0;
  const targetSet = new Set(targetFeatures(target));
  const matches = cue.features.filter(feature => targetSet.has(feature));
  return Math.min(4, matches.length * 1.25);
}

export function selectSemanticCue(cues: readonly DesignSemanticCue[], target: SemanticTarget, randomIndex: (length: number) => number = () => 0): DesignSemanticCue | undefined {
  const ranked = cues.map(cue => ({ cue, score: scoreSemanticAffinity(cue, target) })).filter(item => item.score > 0).sort((a, b) => b.score - a.score);
  if (!ranked.length) return undefined;
  const best = ranked.filter(item => item.score >= ranked[0].score - .5);
  const index = randomIndex(best.length);
  return best[Number.isInteger(index) ? Math.max(0, Math.min(best.length - 1, index)) : 0].cue;
}

/** Append to an already chosen surface layer, never as a second layout/program.
 * Positive wording consists only of retained source clauses; no stock motifs are invented. */
export function semanticLayerExpression(cue: DesignSemanticCue | undefined, target: SemanticTarget): string {
  if (!cue || target.medium === 'original' || target.medium === 'physical-lace') return '';
  if (cue.surfaceCompatibility && scoreSemanticAffinity(cue, target) === 0) return '';
  const matches = new Set(targetFeatures(target));
  const symbolEnabled = target.symbolMode !== 'none' && (target.symbolMode === 'required' || target.symbolsEnabled === true);
  const inheritedForbidden = [...cue.forbidden, ...(target.forbidden || [])];
  // Exact multi-character source terms in prohibitions cannot return as positive hints.
  const forbiddenTerms = inheritedForbidden.flatMap(text => text.replace(negativeStart, '').split(/[、，,；;或和与]/u)).map(text => text.trim()).filter(text => text.length >= 2);
  const formCompatible = (text:string) => target.formKey !== 'pixel-figure-grammar' || !/笔刷|笔触|书写|涂写|泼墨|墨色流|滴落|喷雾|柔边|平滑|流线|圆弧|弧线|曲线|自由线|描线|轮廓线|线画|长线|短线/u.test(text);
  const permitted = (text: string) => formCompatible(text) && !forbiddenTerms.some(term => text.includes(term));
  const hints = cue.formHints.filter(text => permitted(text) && featureList(text).some(feature => matches.has(feature)));
  if (!symbolEnabled) {
    // Shape/texture can stand alone, but optional pictograms, text and symbols stay opt-in.
    for (let index = hints.length - 1; index >= 0; index--) if (/符号|徽记|字形|编号|号码|数字|字母|编码|星芒|盾形|角色|花瓣|箭头|心跳|云气|山形|窗棂|彩带|灯光阵列|叶片|翼形|骷髅|刀片|拳套/u.test(hints[index])) hints.splice(index, 1);
  }
  const symbols = symbolEnabled ? cue.symbolHints.filter(permitted).slice(0, 1) : [];
  const meanings = cue.meaning.filter(text => symbolEnabled || !/符号|文字|图腾|徽记/u.test(text));
  const prefix = '本层表面语义：';
  const suffix = '。只调节已选层；原落位、主形、色组和材质许可不变。';
  const limit = Number.isFinite(target.maxChars) ? Math.max(120, Math.min(500, target.maxChars!)) : 300;
  const parts: string[] = [];
  const append = (label: string, values: readonly string[], maximum: number) => {
    let added = 0;
    for (const value of values) {
      if (added >= maximum) break;
      const next = `${label}${value}`;
      if ((prefix + [...parts, next].join('；') + suffix).length <= limit) { parts.push(next); added++; }
    }
  };
  append('意义：', meanings, 1);
  append('形态：', hints, 2);
  append('已选符号层可借用：', symbols, 1);
  if (!parts.length) return '';
  append('禁项：', cue.forbidden, 2);
  return prefix + parts.join('；') + suffix;
}
