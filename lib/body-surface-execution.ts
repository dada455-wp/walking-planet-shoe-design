import { resolveEligibleIntentSurfaces } from './design-intent-contract.ts';
import { allowsBroadSurfaceDesign, surfaceMaterialCapability, scopedSurfaceMaterials } from './surface-material-capability.ts';
import type { DesignIntentContract, IntentCoverage, IntentRegion, IntentScope } from './design-intent-contract.ts';
import type { DesignSurfaceId, ShoeDesignOpportunity } from './shoe-design-opportunity';

/** Resource bindings, not image segmentation, material detection or production approval. */
export type BodySurfaceExecution = {
  version: 1;
  coverage: IntentCoverage;
  scale: 'local' | 'complete-primary' | 'linked-field' | 'all-compatible';
  eligibleResourceIds: string[];
  primaryResourceIds: string[];
  /** Continuations are part of the same primary field, not a second decoration. */
  continuationResourceIds: string[];
  echoResourceIds: string[];
  /** Disjoint from primaryResourceIds; only explicitly warranted subordinate nodes. */
  supportResourceIds: string[];
  untouchedResourceIds: string[];
  limitedMaterial: boolean;
  rationale: string;
  instruction: string;
};
export type BodySurfaceExecutionInput = {
  authorizedSurfaces: readonly DesignSurfaceId[];
  selectedMaterials: readonly string[];
  surfaceMaterials?: Record<string,readonly string[]>;
  intentContract: DesignIntentContract;
  opportunity: ShoeDesignOpportunity;
};
const bodySurfaces: readonly DesignSurfaceId[] = ['toe', 'forefoot', 'midfoot', 'quarter', 'heel', 'sidewall'];
// “主要鞋面” deliberately excludes the independently authorized toe, heel and sidewall.
const upper: readonly DesignSurfaceId[] = ['forefoot', 'midfoot', 'quarter'];
const unique = <T,>(items: readonly T[]): T[] => [...new Set(items)];
const resource = (surface: DesignSurfaceId) => `region:${surface}`;
const resources = (surfaces: readonly DesignSurfaceId[]) => surfaces.map(resource);
const targetsMaster = (scope: IntentScope) => scope.side !== 'inner' && scope.foot !== 'right';
const regionMatches = (region: IntentRegion, surface: DesignSurfaceId) => region === surface || region === 'upper' && upper.includes(surface);
const matches = (scope: IntentScope, surface: DesignSurfaceId) => targetsMaster(scope) && (!scope.regions.length || scope.regions.some(region => regionMatches(region, surface)));
const specificity = (scope: IntentScope, surface: DesignSurfaceId) => (scope.regions.includes(surface as IntentRegion) ? 4 : scope.regions.length ? 2 : 0) + (scope.side === 'outer' ? 1 : 0) + (scope.foot === 'left' ? 1 : 0);

/** Planning breadth only. Execution still intersects every scope and permission. */
export function effectiveBodyCoverage(contract: DesignIntentContract): IntentCoverage {
  const values = [contract.coverage, ...contract.scopedDirectives.filter(item => item.coverage
    && bodySurfaces.some(surface => matches(item.scope, surface))).map(item => item.coverage!)];
  return values.includes('all-eligible') ? 'all-eligible' : values.includes('broad') ? 'broad' : values.includes('local') ? 'local' : 'open';
}

function coverageFor(contract: DesignIntentContract, surface: DesignSurfaceId): IntentCoverage {
  const matching = contract.scopedDirectives.filter(item => item.coverage && matches(item.scope, surface));
  if (!matching.length) return contract.coverage;
  const rank = Math.max(...matching.map(item => specificity(item.scope, surface)));
  const values = unique(matching.filter(item => specificity(item.scope, surface) === rank).map(item => item.coverage!));
  // A contradictory contract must be rejected by the caller. Do not widen it here.
  return values.includes('local') ? 'local' : values.includes('all-eligible') ? 'all-eligible' : values[0];
}
function broadAllowed(contract: DesignIntentContract, surface: DesignSurfaceId) {
  return !contract.exclusions.some(item => item.kind === 'coverage' && item.value === 'broad' && matches(item.scope, surface));
}
function localAllowed(contract: DesignIntentContract, surface: DesignSurfaceId) {
  return !contract.exclusions.some(item => item.kind === 'coverage' && item.value === 'local' && matches(item.scope, surface));
}
/** Coarse relationship only; instructions still require the source image's real boundaries. */
function sharesPrimaryCarrier(main: DesignSurfaceId, candidate: DesignSurfaceId) {
  if (main === candidate) return true;
  if (upper.includes(main)) return upper.includes(candidate);
  if (main === 'toe') return candidate === 'forefoot';
  if (main === 'heel') return candidate === 'quarter';
  return false;
}

/**
 * Compile text coverage and an opportunity into actual body-layer resource IDs.
 * This stage chooses primary carriers, not equal coverage for every subregion.
 * The final participation compiler must execute every effective selected UI group.
 * Material permissions remain conditional on image-confirmed material per carrier.
 */
export function resolveBodySurfaceExecution(input: BodySurfaceExecutionInput): BodySurfaceExecution {
  const { authorizedSurfaces, selectedMaterials, intentContract: contract, opportunity } = input;
  const authorized = unique(authorizedSurfaces).filter(surface => bodySurfaces.includes(surface));
  const materialsFor=(surface:string)=>scopedSurfaceMaterials(selectedMaterials,surface,input.surfaceMaterials);
  const materialEligible = authorized.filter(surface => surfaceMaterialCapability(materialsFor(surface), surface) !== 'none');
  const scoped = resolveEligibleIntentSurfaces(contract, materialEligible);
  const canBeBroad = (surface: DesignSurfaceId) => allowsBroadSurfaceDesign(materialsFor(surface), surface) && broadAllowed(contract, surface);
  const eligible = scoped.filter(surface => {
    const coverage = coverageFor(contract, surface);
    return coverage === 'broad' || coverage === 'all-eligible' ? canBeBroad(surface) : canBeBroad(surface) || localAllowed(contract, surface);
  });
  const explicitCoverage = contract.scopedDirectives.filter(item => item.coverage && targetsMaster(item.scope) && bodySurfaces.some(surface => matches(item.scope, surface)));
  const broadScopes = explicitCoverage.filter(item => item.coverage === 'broad' || item.coverage === 'all-eligible');
  // An upper/toe coverage request must not become a global “all” merely because
  // other regions are authorized. Other explicit scopes can still have their role.
  const locatedBroadScopes = broadScopes.filter(item => item.scope.regions.length);
  const dominantScopes = broadScopes.some(item => item.coverage === 'all-eligible' && !item.scope.regions.length)
    ? broadScopes : locatedBroadScopes.length ? locatedBroadScopes : broadScopes.length ? broadScopes : contract.coverage === 'open' ? explicitCoverage : [];
  const domain = dominantScopes.length
    ? eligible.filter(surface => dominantScopes.some(item => matches(item.scope, surface)))
    : eligible;
  const declaredContinuation = unique(opportunity.continuationSurfaceIds || []).filter(surface => domain.includes(surface));
  const declaredEcho = unique(opportunity.echoSurfaceIds || []).filter(surface => domain.includes(surface));
  const order = unique([
    ...(opportunity.mainSurfaceId ? [opportunity.mainSurfaceId] : []),
    ...declaredContinuation, ...declaredEcho,
    'midfoot', 'quarter', 'forefoot', 'toe', 'heel', 'sidewall',
  ] as DesignSurfaceId[]);
  const broadDemand = domain.filter(surface => ['broad', 'all-eligible'].includes(coverageFor(contract, surface)));
  const main = order.find(surface => (broadDemand.length ? broadDemand : domain).includes(surface));
  const coverage = main ? coverageFor(contract, main) : contract.coverage;
  const limitedMaterial = Boolean(main && surfaceMaterialCapability(materialsFor(main), main) === 'limited');
  const local = coverage === 'local' || limitedMaterial || Boolean(main && !broadAllowed(contract, main));
  const all = !local && coverage === 'all-eligible';
  const expand = !local && (coverage === 'broad' || all || ['sectional', 'linked', 'panoramic'].includes(opportunity.coverageMode));
  let primary: DesignSurfaceId[] = main ? [main] : [];
  if (main && expand) {
    const related = domain.filter(surface => coverageFor(contract, surface) !== 'local' && canBeBroad(surface) && (
      all || sharesPrimaryCarrier(main, surface) && (coverage === 'broad' || declaredContinuation.includes(surface))
    ));
    primary = unique([main, ...related]);
  }
  // A selected main-upper group includes an actual midfoot design duty. A
  // front/rear subpanel alone must not stand in for the central usable panel.
  // This is one continuous main relationship, not full paint on every subpanel.
  if (main && upper.includes(main) && domain.includes('midfoot') && !local
    && coverageFor(contract, 'midfoot') !== 'local' && canBeBroad('midfoot')) {
    primary = unique([...primary, 'midfoot']);
  }
  // All-compatible scopes are binding even when another scoped broad carrier is
  // the opportunity's main. A narrower local scope never becomes a broad fill.
  if (!local) primary = unique([...primary, ...domain.filter(surface => coverageFor(contract, surface) === 'all-eligible' && canBeBroad(surface))]);
  const continuation = primary.filter(surface => surface !== main);
  const explicitLocal = eligible.filter(surface => explicitCoverage.some(item => item.coverage === 'local' && matches(item.scope, surface)));
  const supports = (local ? explicitLocal : unique([
    ...declaredEcho,
    // An explicitly active lower mass can support an upper field, but material
    // selection alone and “inspect” never demand a sidewall decoration.
    ...(opportunity.sidewallDuty === 'active' && declaredContinuation.includes('sidewall') && expand ? ['sidewall' as const] : []),
    // A separate explicit local request stays a low-area subordinate treatment.
    ...explicitLocal,
  ])).filter(surface => !primary.includes(surface) && (coverageFor(contract, surface) !== 'local' || localAllowed(contract, surface)));
  const echoes = supports.filter(surface => declaredEcho.includes(surface));
  const used = new Set([...primary, ...supports]);
  const untouched = authorized.filter(surface => !used.has(surface));
  const scale: BodySurfaceExecution['scale'] = local ? 'local' : all ? 'all-compatible' : primary.length > 1 ? 'linked-field' : 'complete-primary';
  const rationale = !main
    ? '没有满足当前区域与材料权限的鞋身载体；不得把主形转移到原标、鞋带、网面大涂层或未授权面。'
    : local
      ? '明确局部范围或受限材料只承担局部表达；不扩展为整鞋覆盖。'
      : all
        ? '全部覆盖已编译到当前意图范围内的相容实体资源；不是全部勾选位置无条件填满。'
        : primary.length > 1
          ? '主形以同一方向、面积层级或连续轮廓落实到相关实体载体；连续部分属于同一鞋身主场。'
          : '完整鞋身主形可由一个足够的实体载体、原结构和负形共同成立；不为凑第二装饰区而补画。';
  const instruction = [
    `BODY_SURFACE_EXECUTION_V1：主场=${primary.join('+') || '无相容载体'}；从属=${supports.join('+') || '无需补画'}。`,
    local ? '仅点名局部形成主次，不扩为整鞋覆盖。' : '完整主形、大色面、真实体量或长轮廓与负形承担鞋身第一阅读；连续面共用主形，不逐片加装饰，单面也可完整。',
    '其余面原样。材料勾选不是材质证明，逐层核验边界；复合鞋面中的相容实体覆片可完整设计，开放网面／针织／绒面只局部低覆盖，未知层原样；'+(input.surfaceMaterials?.sidewall?.includes('leather')?'侧墙皮革仅限独立圈选并确认的非接地嵌片，周围材料分别授权。':'侧墙须已选泡棉或橡胶。')+'原标按独立授权，保护区不开放。',
  ].join(' ');
  return { version: 1, coverage, scale, eligibleResourceIds: resources(eligible), primaryResourceIds: resources(primary), continuationResourceIds: resources(continuation), echoResourceIds: resources(echoes), supportResourceIds: resources(supports), untouchedResourceIds: resources(untouched), limitedMaterial, rationale, instruction };
}
