import type { ReferenceDesignProgram } from './design-reference-program';
import type { DesignCompositionIdentity } from './design-randomization';
import { isSpecificPixelSubjectExclusion } from './pixel-subject-plan.ts';

/** These are execution families, not user-facing styles or batch targets. The
 * caller must apply all material, carrier, intent and craft eligibility first. */
export type ExpressionRoute = {
  program?: Pick<ReferenceDesignProgram, 'grammar' | 'mechanismKeys'>;
  method?: Pick<DesignCompositionIdentity, 'key' | 'baseKey'>;
};

const grammarFamilies: Readonly<Record<string, string>> = {
  'panel-color':'panel-color','existing-panel-color-map':'panel-color',
  pixel: 'pixel', 'pixel-figure-grammar': 'pixel',
  organic: 'organic', 'organic-network-field': 'organic',
  contour: 'contour', 'structural-contour-reading': 'contour',
  glyph: 'figure', 'original-figure': 'figure', 'original-hero-figure': 'figure',
  'logo-symbol-focal': 'figure', 'scale-rhythm': 'figure',
  repeat: 'pattern', 'repeated-pattern-field': 'pattern', 'tonal-shadow-pattern': 'pattern',
  'repeat-density': 'pattern',
  patina: 'texture', 'material-contrast': 'texture', 'surface-texture-field': 'texture',
  'density-field': 'texture', 'density-transition': 'texture', optical: 'texture',
  'broad-brush-field': 'gesture',
  'end-to-end-dialogue': 'narrative', 'horizontal-narrative-field': 'narrative',
  field: 'field', 'value-mass': 'field', highlight: 'field', 'figure-ground': 'field',
  'filled-color-field': 'field', 'structure-color-hierarchy': 'field',
  'panel-collage': 'field', 'connected-color-band': 'field', 'paired-color-roles': 'field',
  'material-limited-pattern': 'limited',
  'local-open-shape':'limited','localized-grain-cluster':'limited',
};
const methodFamilies: Readonly<Record<string, string>> = {
  'limited-surface-expression': 'limited', 'structural-contour': 'contour',
  'hero-graphic-canvas': 'figure', 'micro-macro-hierarchy': 'figure',
  'gesture-spray': 'gesture', 'organic-network': 'organic',
  'motif-field': 'pattern', 'carrier-pattern-inlay': 'pattern', 'registered-echo': 'pattern',
  'patina-layering': 'texture', 'material-finish-contrast': 'texture',
  'density-matrix': 'texture', 'material-density-flow': 'texture',
  'fore-rear-dialogue': 'narrative', 'sidewall-story': 'narrative',
  'panel-architecture': 'field', 'cross-panel-color-field': 'field', 'panel-inlay': 'field',
  'logo-led-identity': 'field', 'structural-cage-lead': 'field', 'cage-window-underlay': 'field',
  'directional-gradient': 'field', 'negative-space-cut': 'field', 'interlocking-modules': 'field',
  'transparent-overlap': 'field', 'shadow-relief': 'field', 'minimal-precision': 'field',
};

/** A discovery pixel does not turn its field-led program into a pixel-led one.
 * Prefer the same first executable primary node used by the hypothesis compiler. */
export function expressionRouteFamily(route: ExpressionRoute): string {
  const primary = route.program?.grammar.find(layer => layer.role === 'primary' && layer.supported !== false && layer.medium === 'surface');
  if (primary) return grammarFamilies[primary.key] || `grammar:${primary.key}`;
  const key = route.method?.baseKey || route.method?.key.split('::')[0] || route.program?.mechanismKeys[0] || 'unknown';
  return methodFamilies[key] || `method:${key}`;
}

/** Historical usage comes only from an actually compiled primary surface form.
 * Source programs, style labels, semantic cues and discovery layers do not
 * establish a main expression. Unknown legacy forms stay unclassified. */
export function executedExpressionFamily(hypothesis: {
  layers?: readonly { role: string; medium: string; formKey?: string }[];
} | undefined): string | undefined {
  const primary = hypothesis?.layers?.find(layer => layer.role === 'primary' && layer.medium === 'surface');
  const forms = new Set([
    'existing-panel-color-map', 'pixel-figure-grammar', 'organic-network-field', 'material-limited-pattern','local-open-shape','localized-grain-cluster',
    'structural-contour-reading', 'structure-color-hierarchy', 'filled-color-field',
    'broad-brush-field', 'surface-texture-field', 'tonal-shadow-pattern',
    'logo-symbol-focal', 'panel-collage', 'end-to-end-dialogue',
  ]);
  return primary?.formKey && forms.has(primary.formKey) ? grammarFamilies[primary.formKey] : undefined;
}

export type ExpressionRouteFamily<T> = {
  familyKey: string;
  usageKey: string;
  routes: T[];
  weight: number;
};

/** One soft weight per executable family regardless of uploaded/source count.
 * No candidate is removed within a family; existing resource scores and source
 * diversity choose among these original routes after the family draw. */
export function expressionRouteFamilies<T extends ExpressionRoute>(routes: readonly T[], usage: ReadonlyMap<string, number> = new Map()): ExpressionRouteFamily<T>[] {
  const groups = new Map<string, T[]>();
  for (const route of routes) {
    const key = expressionRouteFamily(route);
    const items = groups.get(key) || [];
    items.push(route);
    groups.set(key, items);
  }
  return [...groups].sort(([a], [b]) => a.localeCompare(b)).map(([familyKey, items]) => {
    const usageKey = `expression-family:${familyKey}`;
    const raw = usage.get(usageKey) || 0;
    const count = Number.isFinite(raw) ? Math.max(0, raw) : 0;
    // Capped soft pressure means an often-used valid family always remains
    // selectable. This cannot impose coverage or a minimum count on a batch.
    return { familyKey, usageKey, routes: items, weight: 1 / Math.sqrt(1 + Math.min(100, count) * .5) };
  });
}

/** Pure selection: does not mutate routes, usage or eligibility. Increment the
 * returned usageKey only when the caller accepts the resulting candidate. */
export function selectExpressionRouteFamily<T extends ExpressionRoute>(routes: readonly T[], options: {
  usage?: ReadonlyMap<string, number>;
  randomIndex: (length: number) => number;
}): ExpressionRouteFamily<T> | undefined {
  const families = expressionRouteFamilies(routes, options.usage);
  if (families.length < 2) return families[0];
  const resolution = 1_000_000;
  const draw = options.randomIndex(resolution);
  const unit = Math.max(0, Math.min(resolution - 1, Number.isFinite(draw) ? Math.floor(draw) : 0)) / resolution;
  let cursor = unit * families.reduce((total, family) => total + family.weight, 0);
  for (const family of families) {
    cursor -= family.weight;
    if (cursor < 0) return family;
  }
  return families[families.length - 1];
}

export type AnimeExpressionInput = {
  styleName?: string;
  intent?: string;
  compositionKey?: string;
  formKey?: string;
  craftKey?: string;
  /** Supply the selected node's grammar only, not all program nodes. */
  grammarKeys?: readonly string[];
  symbolMode?: 'none' | 'optional' | 'required';
};
export type AnimeExpression = {
  key: string;
  grammarKey: string;
  role: 'primary' | 'support' | 'discovery';
  resourceIds: string[];
  instruction: string;
};

const negativeClause = /(?:不要|不用|不使用|禁止|避免|不做|不画|不加|不需要|不想|不得)[^，,。；;！!？?\n]*/gu;
function negativeText(intent = ''): string { return (intent.match(negativeClause) || []).join('；'); }
export function isAnimeStyle(styleName = ''): boolean { return /二次元|动漫|动画(?:风格|感|式)|\banime\b/iu.test(styleName); }
/** Recognition only: exclusions stay with the existing intent compiler and do
 * not become positive style requests. No fixed character or rendering stack. */
export function isAnimeExpressionRequested(intent = ''): boolean {
  return isAnimeStyle(intent.replace(negativeClause, ''));
}

/** Match an actual form/craft pair, never the style label or a generic semantic
 * cue alone. Each expression refines its existing layer; none creates a layer. */
function animeExpressionSpec(input: AnimeExpressionInput): { key: string; grammarKey: string; instruction: string } | undefined {
  const { formKey: form, craftKey: craft, compositionKey, symbolMode } = input;
  const denied = negativeText(input.intent);
  const styleDenied = denied.split('；').some(clause => /^(?:不要|不用|不使用|禁止|避免|不做|不画|不加|不需要|不想|不得)\s*(?:二次元|动漫|动画|anime)(?:风格|风|感|效果|设计|图案)?\s*$/iu.test(clause));
  if (styleDenied || compositionKey === 'logo-led-identity') return undefined;
  const grammar = input.grammarKeys;
  const allows = (keys: readonly string[]) => !grammar?.length || grammar.some(key => keys.includes(key));
  if (form === 'structural-contour-reading' && craft === 'line-illustration' && allows(['contour', 'scale-rhythm', 'structural-contour-reading']) && !/轮廓|线描|线画|线稿|描线|漫画/u.test(denied)) return {
    key: 'anime:contour', grammarKey: 'contour',
    instruction: '以动画线稿的长短笔组、线宽或疏密停顿描述已确认体块转折；主线有起止与阅读方向，原底或获准新底承担纸面。线画可独立成立，不强加高光、阴影或角色。',
  };
  const pixelDenied = (input.intent?.match(negativeClause) || []).some(clause => /像素/u.test(clause) && !isSpecificPixelSubjectExclusion(clause));
  if (form === 'pixel-figure-grammar' && ['line-illustration', 'precision-mask'].includes(craft || '') && allows(['pixel', 'glyph', 'original-figure', 'pixel-figure-grammar']) && !pixelDenied) return {
    key: 'anime:pixel', grammarKey: 'pixel',
    instruction: '本层已选像素图形只取一种简单可读姿态，阶梯轮廓保留辨识特征，内部用连续大块面；不因动画风格增加复杂动作、细密纹理或背景角色。',
  };
  if (form === 'logo-symbol-focal' && symbolMode !== 'none' && ['line-illustration', 'opaque-brush-field', 'precision-mask'].includes(craft || '') && allows(['glyph', 'original-figure', 'original-hero-figure', 'scale-rhythm', 'repeat', 'logo-symbol-focal']) && !/图形|符号|图案/u.test(denied)) return {
    key: 'anime:original-graphic', grammarKey: 'original-figure',
    instruction: '以本层已选原创图形的清楚剪影、夸张动势和不对称负形建立动画式阅读；可以是抽象情绪形、动物或其他原创意象，不默认人形，不添加第二主体或现成角色。',
  };
  if (['filled-color-field', 'structure-color-hierarchy'].includes(form || '') && ['precision-mask', 'opaque-brush-field'].includes(craft || '') && allows(['field', 'value-mass', 'highlight', 'figure-ground', 'filled-color-field', 'structure-color-hierarchy', 'connected-color-band', 'paired-color-roles']) && !/硬边|色块|块面|赛璐璐/u.test(denied)) return {
    key: 'anime:flat-mass', grammarKey: 'value-mass',
    instruction: '把既定主色面组织为动画赛璐璐式清楚硬边块面，让轮廓转折、大小级差与朝向构成有动势的完整形；明暗、高光和轮廓按已编译各层协作，全部共用本稿色组，不要求人物或符号。',
  };
  if ((form === 'panel-collage' && ['precision-mask', 'collage-stitch-illusion'].includes(craft || '') && allows(['field', 'figure-ground', 'panel-collage']) || form === 'end-to-end-dialogue' && craft === 'opaque-brush-field' && allows(['end-to-end-dialogue', 'horizontal-narrative-field'])) && !/拼贴|分镜|叙事|图形/u.test(denied)) return {
    key: 'anime:abstract-narrative', grammarKey: 'figure-ground',
    instruction: '以动画分镜的推进关系组织既定抽象块面：同源形态在本层内作位移、尺度或朝向变化，负形形成阅读停顿；不添加分格线、新裁片或人物，不另开故事画面。',
  };
  if(form==='repeated-pattern-field'&&['repeat-pattern','precision-mask','opaque-brush-field'].includes(craft||'')&&allows(['repeat','repeated-pattern-field'])&&!/纹样|图案|重复/u.test(denied))return {
    key:'anime:pattern',grammarKey:'repeat',instruction:'既定原创模块采用硬边平涂与明暗分层，保持本稿构图拓扑、方向、面积、端部关系与密度；不另添加角色或改成低对比暗花。',
  };
  if (form === 'tonal-shadow-pattern' && ['repeat-pattern', 'tonal-finish'].includes(craft || '') && allows(['repeat', 'repeat-density', 'density-transition', 'density-field', 'material-contrast', 'repeated-pattern-field', 'tonal-shadow-pattern']) && !/暗花|纹样|图案|重复/u.test(denied)) return {
    key: 'anime:pattern', grammarKey: 'repeat',
    instruction: '让已选同色纹样以动画帧式的方向、尺度或疏密递变形成同源运动节奏，保持本层低对比和既定阅读距离；采用抽象单元也可成立，不增加表情、人物、文字或品牌符号。',
  };
  return undefined;
}

/** Use before choosing an explicit anime route/form/craft, and before assigning
 * anime automatically. False requires another eligible option or an honest gap. */
export function animeExpressionCompatible(input: AnimeExpressionInput): boolean {
  return Boolean(animeExpressionSpec(input));
}

/** Compile only after material/region qualification and actual layer selection.
 * A support/discovery layer stays subordinate; protected carriers are rejected. */
export function compileAnimeExpression(input: AnimeExpressionInput & {
  role: 'primary' | 'support' | 'discovery' | 'retained-anchor';
  medium: 'surface' | 'original' | 'physical-lace';
  resourceIds: readonly string[];
}): AnimeExpression | undefined {
  if (!isAnimeStyle(input.styleName) || input.medium !== 'surface' || input.role === 'retained-anchor') return undefined;
  const regions = new Set(['region:toe', 'region:forefoot', 'region:midfoot', 'region:quarter', 'region:heel', 'region:sidewall']);
  const carriers = [...new Set(input.resourceIds.filter(id => regions.has(id)))];
  if (!carriers.length || input.resourceIds.some(id => id.startsWith('region:') && !regions.has(id))) return undefined;
  const spec = animeExpressionSpec(input);
  if (!spec) return undefined;
  const role = input.role === 'primary' ? '承担本层既定主阅读' : input.role === 'discovery' ? '只作本层近看发现，不升为主场' : '只作既定从属表达，不另起主角';
  return { key: spec.key, grammarKey: spec.grammarKey, role: input.role, resourceIds: [...input.resourceIds],
    instruction: `二次元执行表达：${spec.instruction}${role}；仅在${carriers.join('、')}中确认相容的面执行，范围与配色沿用本层。保留原材料纹理、接缝和原Logo；不衍生品牌，不迁移现成动漫IP、角色服装、名称或标识。` };
}
