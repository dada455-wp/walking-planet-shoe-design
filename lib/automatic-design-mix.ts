import { preservesOriginalLogo } from './new-master-surface-policy.ts';
import { resolveDesignPriority, type DesignPriority } from './design-body-plan.ts';
import type { InnerDesignMode } from './design-views.ts';
import type { LaceOriginalSystem, LaceTreatment } from './lace-design.ts';
import { filterLaceActionsByNeed, type LaceDesignNeed } from './lace-design-need.ts';
import type { DesignSurfaceId } from './shoe-design-opportunity.ts';
import type { SpatialGoal, StructureProfile } from './structure-space-plan.ts';

export type AutomaticLogoTreatment = 'original' | 'recolor' | 'promote' | 'echo';
export type AutomaticMixProvenance = 'auto' | 'user' | 'config';
export type AutomaticMixValues = {
  spatialGoal: SpatialGoal;
  designPriority: DesignPriority;
  logoTreatment: AutomaticLogoTreatment;
  innerTreatment: InnerDesignMode;
  laceTreatment: LaceTreatment;
};
export type AutomaticDesignMix = AutomaticMixValues & {
  origins: Record<keyof AutomaticMixValues, AutomaticMixProvenance>;
  provenance: Record<keyof AutomaticMixValues, AutomaticMixProvenance>;
};
export type AutomaticMixHistory = Partial<AutomaticMixValues>;
export type AutomaticMixInput = {
  authorizedSurfaces: readonly DesignSurfaceId[];
  overrides?: Partial<AutomaticMixValues>;
  intentLocks?: Partial<AutomaticMixValues>;
  hasInnerOriginal?: boolean;
  logoPreference?: 'automatic' | AutomaticLogoTreatment;
  innerPreference?: 'automatic' | InnerDesignMode;
  /** open/relationship-led are the automatic defaults, not an explicit user choice. */
  spatialGoal?: 'automatic' | SpatialGoal;
  designPriority?: 'automatic' | DesignPriority;
  intent?: string;
  closureSystem?: LaceOriginalSystem;
  structureProfile?: StructureProfile;
};
export type AutomaticLaceContext = {
  preferredActions?: readonly LaceTreatment[];
  closureSystem?: LaceOriginalSystem;
  need?: LaceDesignNeed;
};

/** Starting design priors, not observed market shares, quotas, or production evidence. */
export const AUTOMATIC_MIX_WEIGHTS = {
  spatialGoal: { open: 35, 'preserve-air': 15, 'connect-motion': 20, 'shift-weight': 15, 'rhythm-contrast': 10, 'add-forefoot-volume': 5 },
  designPriority: { 'relationship-led': 0, 'body-led': 100 },
  logoTreatment: { original: 45, recolor: 35, promote: 12, echo: 8 },
  innerTreatment: { none: 25, end_wrap_only: 55, mirror_outer: 20 },
  // Relative weights normalized over the eligible pool, not batch percentages.
  laceTreatment: { original: 35, recolor: 36, 'replace-gauge': 12, 'front-back': 22, 'double-existing': 0, 'external-loops': 0, 'external-hangers': 0, 'new-eyelets': 2, 'forefoot-wrap': 0 },
} as const;

const RECENT_WINDOW = 16;
const RANDOM_STEPS = 1_000_000;
const protectedOriginalRoute = new Set<LaceTreatment>(['recolor', 'replace-gauge', 'front-back', 'double-existing', 'forefoot-wrap']);
const positiveClauses = (intent: string) => intent.split(/[，,。；;\n]/u).map(value => value.trim()).filter(value => value && !/(?:不要|不能|不可|禁止|不许|避免|无需|不需要|不想|别|不以|不让)/u.test(value));
const oneMatch = <T extends string>(values: T[]): T | undefined => new Set(values).size === 1 ? values[0] : undefined;

/** A current explicit lace-only replacement is its own bounded authorization. */
export function resolveExplicitLaceOnlyAction(intent: string, allowLaceFirst = false): LaceTreatment | undefined {
  const text=positiveClauses(intent.replace(/\s+/gu,'')).join('；');
  if (/(?:保持|保留)(?:原)?鞋带|(?:不改|不要改|不换|不要换|不更换|不要更换)(?:原)?鞋带/u.test(intent)) return undefined;
  const explicit = /(?:只|仅)(?:改|换|更换|处理|设计)(?:原)?鞋带|(?:只|仅)(?:给|把)(?:原)?鞋带.{0,8}(?:换色|改色|更换)/u.test(text);
  if (!explicit && !(allowLaceFirst && /(?:只|仅)(?:原)?鞋带(?:整根)?(?:改成|改为|换成|换为|改色|换色)/u.test(text))) return undefined;
  if (/新增|增加|第二|双带|外层|小环|挂环|打孔/u.test(text)) return undefined;
  if (/换粗|换规格|粗绳/u.test(text)) return 'replace-gauge';
  return 'recolor';
}

/** Only narrow, unambiguous wording becomes a lock; the caller retains all original text. */
function intentSelections(intent: string): Partial<AutomaticMixValues> {
  const compactIntent = intent.replace(/\s+/gu, '');
  const clauses = positiveClauses(compactIntent);
  const goals: SpatialGoal[] = [];
  for (const clause of clauses) {
    if (/(?:保留|保持)(?:轻透|通透|留白|负空间)|保留轻透与留白/u.test(clause)) goals.push('preserve-air');
    if (/(?:增加|增强|补足|补充|补)(?:前掌)(?:视觉)?(?:量感|体量)|前掌补量/u.test(clause)) goals.push('add-forefoot-volume');
    if (/(?:连接|衔接|连贯)前后(?:视觉)?(?:动势|方向|节奏)/u.test(clause)) goals.push('connect-motion');
    if (/(?:调整|重排|移动|转移|改变)视觉重心/u.test(clause)) goals.push('shift-weight');
    if (/(?:拉开|增强|调整|组织)疏密(?:节奏|对比)|拉开疏密/u.test(clause)) goals.push('rhythm-contrast');
  }
  // Reuse the existing role parser instead of inventing another role grammar.
  const priorityA = resolveDesignPriority(compactIntent, 'body-led');
  const priorityB = resolveDesignPriority(compactIntent, 'lace-led');
  const logo: AutomaticLogoTreatment[] = [];
  const inner: InnerDesignMode[] = [];
  for (const clause of compactIntent.split(/[，,。；;\n]/u).map(value => value.trim()).filter(Boolean)) {
    if (/(?:不是|并非|不要不|不能不|不想不)/u.test(clause)) continue;
    if (preservesOriginalLogo(clause)) logo.push('original');
    if (/(?:内侧|左内侧).{0,4}(?:不设计|不改|别动)|(?:不设计|不要设计|不改|不要改)左?内侧/u.test(clause)) inner.push('none');
  }
  for (const clause of clauses) {
    if (/左?内侧.{0,4}(?:保持原样|保留原样)|保留原样的左?内侧/u.test(clause)) inner.push('none');
    if (/(?:Logo|标志|原标).{0,5}(?:改色|换色|渐变)|(?:改色|换色|渐变).{0,5}(?:Logo|标志|原标)/iu.test(clause)) logo.push('recolor');
    if (/(?:以|用)周围反差突出.{0,3}(?:Logo|标志|原标)|(?:Logo|标志|原标).{0,3}以周围反差突出/iu.test(clause)) logo.push('promote');
    if (/(?:Logo|标志|原标).{0,12}(?:同构|周围.{0,4}(?:呼应|延伸|相似))|(?:同构|周围色彩呼应).{0,5}(?:Logo|标志|原标)/iu.test(clause)) logo.push('echo');
    if (!/(?:独立|不同|另起|另一套|重新设计|新配色|单独配色)/u.test(clause)) {
      if (/左?内侧.{0,5}(?:同源适配|同源沿用)左?外侧|左?内侧.{0,5}(?:适配|沿用)左?外侧同源设计|左?内侧.{0,5}镜像外侧/u.test(clause)) inner.push('mirror_outer');
      if (/左?内侧.{0,4}只延续(?:鞋头|前端)(?:和|与|、)(?:后跟|后端)/u.test(clause)) inner.push('end_wrap_only');
    }
  }
  const spatialGoal = oneMatch(goals);
  // Recolor/gradient can accompany surrounding contrast or an isomorphic echo.
  // An explicit original appearance together with edits remains contradictory.
  const logoTreatment = logo.includes('original') ? oneMatch(logo) : logo.includes('echo') ? 'echo' : logo.includes('promote') ? 'promote' : oneMatch(logo);
  const innerTreatment = oneMatch(inner);
  return {
    ...(spatialGoal ? { spatialGoal } : {}),
    ...(priorityA === priorityB ? { designPriority: priorityA } : {}),
    ...(logoTreatment ? { logoTreatment } : {}),
    ...(innerTreatment ? { innerTreatment } : {}),
  };
}

/**
 * A fresh picker belongs to one NEW candidate batch. Do not run it during restore,
 * retry, repair, or view generation: each saved Draft already owns those decisions.
 * No fact is returned or written. Confirmed facts can only affect soft preferences
 * or exclude a known-incompatible action; unknown/inferred facts stay unknown.
 */
export function createAutomaticMixPicker(input: {
  randomIndex: (length: number) => number;
  recent?: readonly AutomaticMixHistory[];
}) {
  const recent = (input.recent || []).slice(-RECENT_WINDOW).map(item => ({ ...item }));
  const laceHistory = recent.map(item => item.laceTreatment).filter((item): item is LaceTreatment => Boolean(item));

  function weighted<T extends string>(field: keyof AutomaticMixHistory, options: readonly { value: T; weight: number }[]): T {
    const valid = options.filter(option => Number.isFinite(option.weight) && option.weight > 0);
    if (!valid.length) throw new Error(`自动设计缺少可用选项：${field}`);
    if (valid.length === 1) return valid[0].value;
    const history = field === 'laceTreatment' ? laceHistory.slice(-RECENT_WINDOW) : recent.slice(-RECENT_WINDOW).map(item => item[field]);
    const weightedOptions = valid.map(option => {
      const repeats = history.filter(value => value === option.value).length;
      // Repeated choices remain possible even with a long history; no hard bans.
      return { ...option, weight: option.weight * Math.max(0.35, 1 / (1 + repeats * 0.3)) };
    });
    const total = weightedOptions.reduce((sum, option) => sum + option.weight, 0);
    const random = input.randomIndex(RANDOM_STEPS);
    if (!Number.isFinite(random) || random < 0 || random >= RANDOM_STEPS) throw new Error('自动设计随机源必须返回范围内的索引');
    let cursor = Math.floor(random) / RANDOM_STEPS * total;
    for (const option of weightedOptions) {
      cursor -= option.weight;
      if (cursor < 0) return option.value;
    }
    return weightedOptions[weightedOptions.length - 1].value;
  }
  const entries = <T extends string>(weights: Readonly<Record<T, number>>) => (Object.entries(weights) as [T, number][]).map(([value, weight]) => ({ value, weight }));

  function next(options: AutomaticMixInput): AutomaticDesignMix {
    const locks = { ...intentSelections(options.intent || ''), ...options.intentLocks };
    const overrides = options.overrides || {};
    const body = options.authorizedSurfaces.filter(surface => surface !== 'logo' && surface !== 'laces');
    const front = body.some(surface => surface === 'toe' || surface === 'forefoot');
    const rear = body.some(surface => surface === 'quarter' || surface === 'heel');
    const provenance: AutomaticDesignMix['provenance'] = { spatialGoal: 'auto', designPriority: 'auto', logoTreatment: 'auto', innerTreatment: 'auto', laceTreatment: 'auto' };
    const configuredGoal = overrides.spatialGoal || (options.spatialGoal && !['automatic', 'open'].includes(options.spatialGoal) ? options.spatialGoal as SpatialGoal : undefined);
    let spatialGoal = locks.spatialGoal || configuredGoal;
    if (spatialGoal) provenance.spatialGoal = locks.spatialGoal ? 'user' : 'config';
    else {
      const existingFrontVolume = options.structureProfile?.evidence === 'user-confirmed'
        && options.structureProfile.familyIds.includes('existing_forefoot_strap_plus_lacing');
      const goals = entries(AUTOMATIC_MIX_WEIGHTS.spatialGoal).filter(option => option.value === 'open'
        || body.length > 0 && (option.value !== 'add-forefoot-volume' || front) && (option.value !== 'connect-motion' || front && rear));
      spatialGoal = weighted('spatialGoal', goals.map(option => ({ ...option, weight: option.weight * (option.value === 'add-forefoot-volume' && existingFrontVolume ? 0.35 : 1) })));
    }
    const configuredPriority = overrides.designPriority || (options.designPriority && !['automatic', 'relationship-led'].includes(options.designPriority) ? options.designPriority as DesignPriority : undefined);
    let designPriority = locks.designPriority || configuredPriority;
    if (designPriority) provenance.designPriority = locks.designPriority ? 'user' : 'config';
    else designPriority = body.length ? 'body-led' : 'relationship-led';
    // A whole-shoe batch must keep the shoe itself as the main design. Old
    // creative controls cannot silently restore accessory-led new proposals.
    if (body.length) designPriority = 'body-led';

    let logoTreatment: AutomaticLogoTreatment;
    if (!options.authorizedSurfaces.includes('logo')) { logoTreatment = 'original'; provenance.logoTreatment = 'config'; }
    else if (locks.logoTreatment) { logoTreatment = locks.logoTreatment; provenance.logoTreatment = 'user'; }
    else if (overrides.logoTreatment) { logoTreatment = overrides.logoTreatment; provenance.logoTreatment = 'config'; }
    else if (options.logoPreference && options.logoPreference !== 'automatic') { logoTreatment = options.logoPreference; provenance.logoTreatment = 'config'; }
    else logoTreatment = weighted('logoTreatment', entries(AUTOMATIC_MIX_WEIGHTS.logoTreatment).filter(option => option.value !== 'original' && (body.length > 0 || option.value === 'recolor')));

    let innerTreatment: InnerDesignMode;
    if (options.hasInnerOriginal === false) { innerTreatment = 'none'; provenance.innerTreatment = 'config'; }
    else if (locks.innerTreatment) { innerTreatment = locks.innerTreatment; provenance.innerTreatment = 'user'; }
    else if (overrides.innerTreatment) { innerTreatment = overrides.innerTreatment; provenance.innerTreatment = 'config'; }
    else if (options.innerPreference && options.innerPreference !== 'automatic') { innerTreatment = options.innerPreference; provenance.innerTreatment = 'config'; }
    else innerTreatment = weighted('innerTreatment', entries(AUTOMATIC_MIX_WEIGHTS.innerTreatment));
    const laceTreatment = locks.laceTreatment || overrides.laceTreatment || 'automatic';
    provenance.laceTreatment = locks.laceTreatment ? 'user' : overrides.laceTreatment ? 'config' : 'auto';
    const result: AutomaticDesignMix = { spatialGoal, designPriority, logoTreatment, innerTreatment, laceTreatment, origins: { ...provenance }, provenance };
    recent.push({ spatialGoal, designPriority, logoTreatment, innerTreatment });
    if (recent.length > RECENT_WINDOW) recent.shift();
    return result;
  }

  /**
   * Call only in automatic mode AFTER structure, closure, intent, and actual
   * design-need filters. Never add original to a nonempty legal pool: a chosen
   * physical-primary reference may require its compatible complete lace entity.
   * An automatic goal or random role must never masquerade as user authorization.
   */
  function pickLace(eligible: readonly LaceTreatment[], context: AutomaticLaceContext = {}): Exclude<LaceTreatment, 'automatic'> {
    const allowed = context.need ? filterLaceActionsByNeed(eligible, context.need) : eligible;
    const candidates = entries(AUTOMATIC_MIX_WEIGHTS.laceTreatment).filter(option => allowed.includes(option.value))
      .filter(option => option.value === 'original' || context.closureSystem !== 'none'
        && (context.closureSystem === 'ordinary' || !protectedOriginalRoute.has(option.value)));
    const selected = candidates.length ? weighted('laceTreatment', candidates.map(option => ({ ...option,
      weight: option.weight * (context.preferredActions?.includes(option.value) ? 1.35 : 1),
    }))) : 'original';
    laceHistory.push(selected);
    if (laceHistory.length > RECENT_WINDOW) laceHistory.shift();
    return selected;
  }
  return { next, pickLace };
}

/** Pure per-candidate entry point. Only caller-provided history affects soft reuse. */
export function buildAutomaticDesignMix(input: AutomaticMixInput & {
  hasInnerOriginal: boolean;
  randomIndex: (length: number) => number;
  recent?: readonly AutomaticMixHistory[];
}): AutomaticDesignMix {
  return createAutomaticMixPicker({ randomIndex: input.randomIndex, recent: input.recent }).next(input);
}

/** Pure automatic action draw after the caller has applied the existing legal pool. */
export function pickAutomaticLaceAction(input: AutomaticLaceContext & {
  eligibleActions: readonly LaceTreatment[];
  randomIndex: (length: number) => number;
  recent?: readonly (AutomaticMixHistory | LaceTreatment)[];
}): Exclude<LaceTreatment, 'automatic'> {
  const recent = input.recent?.map(item => typeof item === 'string' ? { laceTreatment: item } : item);
  return createAutomaticMixPicker({ randomIndex: input.randomIndex, recent }).pickLace(input.eligibleActions, input);
}
