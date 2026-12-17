import {cooperativeMap,runImmediately,runCooperatively} from './cooperative-work.ts';
import {structuralPanelPrograms,panelColorLayouts,panelColorCapabilities,isPanelColorProgram,panelColorRequested,panelColorPlan,type PanelColorPlan} from './structural-panel-color.ts';
import {researchDnaSelection} from './research-dna.ts';
import {wholeShoeDesignPrompt,type WholeShoeDesignPlan} from './whole-shoe-design.ts';
import {isSupersededMaterialMethod} from './region-material-treatment.ts';
import { applyShoePhotoAnalysis, briefSurfaceMaterials, type ShoePhotoAnalysis } from './shoe-photo-analysis.ts';
import {sourceLayerCraft, type ReferenceTransferPlan} from './reference-transfer-plan.ts';
import { compileSupportingSymbol } from './design-supporting-symbols.ts';
import {styleSurfaceExecution} from './style-surface-execution.ts';
import { preservesOriginalLogo } from './new-master-surface-policy.ts';
import { ordinaryLaceColorChoices, ordinaryLaceColors } from './ordinary-lace-color.ts';
import { allowsBroadSurfaceDesign, surfaceMaterialCapability } from './surface-material-capability.ts';
import { selectExpressionRouteFamily, isAnimeExpressionRequested, isAnimeStyle, animeExpressionCompatible, compileAnimeExpression } from './design-expression-supply.ts';
import { refineSurfaceCraft } from './surface-craft-language.ts';
import { originalAccentAffinity, originalColorContext, type OriginalColorAccent } from './original-color-context.ts';
import { referenceVisualRelationship } from './reference-visual-relationship.ts';
import { wholeColorComicProgram, sourceVariantConstraints, illustratedFigureProgram } from './design-reference-program.ts';
import { compileComicLineExpression, isComicLineExpressionRequested, comicHandDrawnEligible, COMIC_HAND_DRAWN_STYLE, comicHandDrawnTreatments, comicHandDrawnProgram } from './comic-line-expression.ts';
import { isSpecificPixelSubjectExclusion, pixelPlacementRelation, type PixelSubject } from './pixel-subject-plan.ts';
import { effectiveBodyCoverage, resolveBodySurfaceExecution, type BodySurfaceExecution } from './body-surface-execution.ts';
import { compileSelectedSurfaceParticipation, selectedSurfaceParticipationSharedInstruction, synchronizeBodySurfaceExecution, validateSelectedSurfaceMaterials } from './selected-surface-participation.ts';
import { buildBatchShoeOpportunityPlan } from './shoe-design-opportunity.ts';
import { compileDesignCompleteness, designCompletenessPrompt, type DesignCompleteness } from './design-completeness.ts';
import { designExecutionPrompt, type DesignExecutionPlan } from './design-execution-plan.ts';
import type { AutomaticDesignMix } from './automatic-design-mix';
import { buildLaceEntityPlan, validLaceZones, type LaceEntityPlan, type LaceZonePlan } from './lace-entity-plan.ts';
import { dLaceAutomaticActionAllowed, dLaceSourceIds, laceMaterialActionIssue, fixedLaceMaterialContext, type LaceMaterialContext } from './d-lace-evidence.ts';
import { assessLaceDesignNeed, filterLaceActionsByNeed, laceDesignNeedPrompt, type LaceDesignNeed } from './lace-design-need.ts';
import { compileDesignAssetSemantics, compileStyleSemantics, scoreSemanticAffinity, semanticLayerExpression, type DesignSemanticCue } from './design-asset-semantics.ts';
import { paletteFingerprint, paletteRepeatPenalty, compatibleColorRelations, type PaletteComparisonInput } from './color-dna.ts';
import { validateDesignRulePolicy, type DesignRuleResolution } from './design-rule-policy.ts';
import { evaluateStructureSpace, finalizeStructureSpacePlan, structureSpacePrompt, EMPTY_STRUCTURE_PROFILE, type StructureProfile, type SpatialGoal, type StructureSpacePlan, type StructureSpaceMatrix } from './structure-space-plan.ts';
import { spatialCompositionScore, applySpatialBodyPlan, spatialBodyPrompt } from './design-spatial-composition.ts';
import { buildBodyLaceAttachment } from './lace-body-route.ts';
import { findLaceHoleLimitConflict } from './lace-hole-intent.ts';
import { compileLegacyReferencePrograms } from './legacy-reference-program.ts';
import { compileLibraryPlanningSemantics } from './library-design-application.ts';
import { parseDesignIntentContract, designIntentContractPrompt, intentCoverageCompatible, resolveEligibleIntentSurfaces, type DesignIntentContract } from './design-intent-contract.ts';
import { adaptSelectedReferenceProgram, bindReferenceProgramVariants, composeRequestedReferencePrograms, grammarFormKeys, grammarCraftKeys, requestedGrammarKeys, requestedGrammarRole, referenceProgramText, reviewedReferenceFocalCarrier, type ReferenceDesignProgram, type GrammarCapability, sourceFacetText, type SourceRelationVariant } from './design-reference-program.ts';
import { explicitLineMainRequest, lineDominantMethod, lineDominantPlan, lineDominantReferenceProgram, nonLineImageContract } from './design-visual-strategy.ts';
import type { PhotoGroupSignal } from './design-dna';
import type { ColorDna, ColorRelationKey, ShoeBaseTone } from './color-dna';
import type { DesignCompositionIdentity } from './design-randomization';
import type { DesignStyleTheme } from './design-style-themes';
import type { LibraryEntry } from './library-db';
import type { ShoeDesignOpportunity, DesignSurfaceId } from './shoe-design-opportunity';
import type { SurfaceCraftLanguage } from './surface-craft-language';
import type { VisualFormDna } from './visual-form-dna';
import { buildLaceAttachmentContract, type LaceAttachmentContract, type LaceTreatment } from './lace-design.ts';
import { buildBodyDesignPlan, resolveDesignPriority, type BodyDesignPlan, type DesignPriority } from './design-body-plan.ts';

export type ShoeResource = {
  id: string; kind: 'base-color' | 'region' | 'material-permission' | 'existing-anchor' | 'closure';
  evidence: 'coarse-measurement' | 'designer-statement' | 'needs-image-confirmation' | 'permission-only' | 'photo-analysis';
  description: string; surface?: DesignSurfaceId; editable: boolean;
};
export type RelationshipSource = {
  id: string; label: string; evidence: 'rechecked-image' | 'historical-audit' | 'library-record'; relationship: string;
  canonicalImageId?: string; sha256?: string; libraryFileId?: string; reviewedViews?: string[];
  observed?: string; interpretation?: string; unknowns?: string[];
  mechanismKeys?: string[];
};
export type DesignLayer = {
  id: string; role: 'retained-anchor' | 'primary' | 'support' | 'discovery';
  medium: 'original' | 'surface' | 'physical-lace'; dependsOn: string[]; resourceIds: string[];
  instruction: string; formKey?: string; craftKey?: string; conditional: boolean;
  craftDetailKey?: string;
  pixelSubject?: PixelSubject;
  illustratedSubject?: PixelSubject;
  /** Actual compiled visual grammar, not a style label. */
  expressionKey?: string;
  supportingSymbol?: { family: string; motif: string; sourceReviewIds: string[] };
};
export function actualSubjectKind(formKey?:string, hasConcreteFigure=false):'figure'|'figure-candidate'|'pattern'|'panel-color'|'field'|'gesture'|'texture'|'line'|'limited'|'other' {
 if (formKey==='logo-symbol-focal'||formKey==='pixel-figure-grammar') return hasConcreteFigure?'figure':'figure-candidate';
 if (['tonal-shadow-pattern','repeated-pattern-field'].includes(formKey||'')) return 'pattern';
 if (formKey==='existing-panel-color-map'||formKey==='panel-collage') return 'panel-color';
 if (formKey==='broad-brush-field') return 'gesture';
 if (formKey==='structural-contour-reading'||formKey==='organic-network-field') return 'line';
 if (formKey==='material-limited-pattern'||formKey==='local-open-shape') return 'limited';
 if (formKey==='surface-texture-field'||formKey==='localized-grain-cluster') return 'texture';
 if (formKey==='filled-color-field'||formKey==='structure-color-hierarchy') return 'field';
 return 'other';
}

/** Planning evidence only. Pixels do not identify materials or prove production feasibility. */
export type ShoeDesignBrief = {
  version: 1;
  photoAnalysis?: ShoePhotoAnalysis;
  intent: string;
  /** Original input is retained for audit only; intent is the current execution policy. */
  inputIntent?: string;
  intentContract?: DesignIntentContract;
  baseTone: ShoeBaseTone;
  baseEvidence: string;
  originalAccents?: OriginalColorAccent[];
  selectedMaterials: string[];
  surfaceMaterials?:Record<string,readonly string[]>;
  authorizedSurfaces: DesignSurfaceId[];
  observations: string[];
  unknowns: string[];
  resources: ShoeResource[];
  requestedLaceTreatment: LaceTreatment;
  designPriority?: DesignPriority;
  closureSystem?: 'ordinary'|'quicklace'|'dial'|'none'|'unknown';
  laceMaterialPolicy?: 'fixed-support-v4153';
  laceZones?:LaceZonePlan;
  requireLaceZones?:boolean;
  structureProfile?: StructureProfile;
  spatialGoal?: SpatialGoal;
  automaticMix?: AutomaticDesignMix;
  explorationMode: 'open' | 'same-color-mechanisms';
  resourceHints: { broadPanel: boolean; layered: boolean; broadSidewall: boolean; closedSurfaceAllowed: boolean };
};
export type DesignHypothesis = {
  concreteSurfacePlan?: import('./concrete-surface-execution').ConcreteSurfacePlan;
  manualReferenceAdaptation?: {sourceId:string;mainRegion:string;sourceMethodRetained:boolean;direction?:'exploration';paletteFamily?:string;transferHint?:string};
  styleExecution?:ReturnType<typeof styleSurfaceExecution>;
  wholeShoePlan?:WholeShoeDesignPlan;
  version: 1;
  openStyleRequest?: {intent:string;materials:readonly string[]};
  panelColorPlan?:PanelColorPlan;
  panelAccent?:import('./panel-color-accent').PanelAccentPlan;
  openStylePlan?: import('./open-style-plan').OpenStylePlan;
  analyzedCarriers?: {layerId:string;panelIds:string[]}[];
  premise: string;
  intent: string;
  inputIntent?: string;
  formalStrategy: string;
  surfaceIdentityLock?: true;
  originalComponentPlan?: import('./original-component-plan').OriginalComponentPlan;
  graphicPlacement?: import('./surface-graphic-composition').GraphicPlacementPlan;
  firstRead: string;
  colorContext?: string;
  supportRole: string;
  originalBaseRole: string;
  decisions: { element: string; choice: string; reason: string }[];
  sources: RelationshipSource[];
  resources?: ShoeResource[];
  layers?: DesignLayer[];
  automaticMix?: AutomaticDesignMix;
  lace?: { treatment: LaceTreatment; role: 'preserved' | 'support' | 'primary'; reason: string; unresolved: string[]; attachment?: LaceAttachmentContract; need?: LaceDesignNeed; entityPlan?: LaceEntityPlan };
  designPriority?: DesignPriority;
  bodyPlan?: BodyDesignPlan;
  bodySurfaceExecution?: BodySurfaceExecution;
  surfaceParticipation?: ReturnType<typeof compileSelectedSurfaceParticipation>['participation'];
  completion?: DesignCompleteness;
  executionPlan?: DesignExecutionPlan;
  structureSpace?: StructureSpacePlan;
  intentContract?: DesignIntentContract;
  rulePolicy?: DesignRuleResolution;
  semanticCues?: DesignSemanticCue[];
  semanticGaps?: {sourceId: string; reason: string}[];
  referenceProgram?: ReferenceDesignProgram;
  referenceVariant?: SourceRelationVariant;
  referenceTransfer?: ReferenceTransferPlan;
  libraryReferenceGaps?: { sourceId: string; reason: string }[];
  librarySurfaceApplications?: { sourceId: string; name: string; layerId: string; text: string }[];
  paired?: { mode: 'shared-master'; limitation: string };
  explorationMode?: 'open' | 'same-color-mechanisms';
  assumptions: string[];
  reviewQuestions: string[];
  consistency: { valid: boolean; score: number; checks: string[]; conflicts: string[]; scope: 'plan-only' };
  scope: { surfaces: DesignSurfaceId[]; keepLaces: boolean; keepLogo: boolean };
  selected: { composition: string; visualForm: string; craft: string; color: string; focus: string };
};
type Mechanism = {
  theory: string;
  forms: readonly string[];
  colors: readonly ColorRelationKey[];
  cases: readonly string[];
  firstRead: string;
  support: string;
};

// These are compatibility relations, not a closed set of recipes, quotas or style buckets.
// Any new composition remains eligible through its own instruction/compatible crafts.
const relations: Readonly<Record<string, Mechanism>> = {
  'organic-network': { theory: '分支生长与疏密分组', forms: ['organic-network-field'], colors: ['tonal-material-depth','unequal-contrast','neutral-accent'], cases: [], firstRead: '同一有机网络在原鞋曲面上的生长方向与群组节奏', support: '分支、节点和留白随当前体量调整，只画二维表面，不伪造结构' },
  'limited-surface-expression': { theory: '原材质与局部完整主形的图底关系', forms: ['material-limited-pattern','local-open-shape','localized-grain-cluster'], colors: ['tonal-material-depth', 'earth-muted', 'neutral-accent'], cases: ['N075','N080','N159','N165','N001'], firstRead: '局部色岛、透底负形或疏密点簇与大安静面形成整体', support: '着色局部低覆盖，完整主形与原底留白共同组织鞋体；不靠增加覆盖或细线数量证明完成' },
  'hero-graphic-canvas': { theory: '图底与尺度层级', forms: ['logo-symbol-focal', 'broad-brush-field', 'panel-collage', 'pixel-figure-grammar'], colors: ['achromatic-value', 'unequal-contrast', 'neutral-accent'], cases: ['morning-13', 'AB-A19'], firstRead: '可辨识的原创图形轮廓与原鞋体量产生尺度反差', support: '小形、留白与边缘只说明同一个主题，不另起角色' },
  'gesture-spray': { theory: '手势方向与密度节奏', forms: ['broad-brush-field', 'surface-texture-field'], colors: ['unequal-contrast', 'distressed-blend', 'directional-gradient'], cases: ['AB-A07', 'AB-A18'], firstRead: '有起止与聚散的色面手势', support: '边缘、飞溅或薄层延续主势，并在材质边界减弱' },
  'patina-layering': { theory: '材料张力与时间层次', forms: ['surface-texture-field'], colors: ['distressed-blend', 'earth-muted', 'achromatic-value'], cases: ['morning-14', 'AB-A10'], firstRead: '原有体块与局部粗细、洁净和风化表面的反差', support: '旧化集中而有方向；原黑底或原材质承担稳定视觉重量' },
  'material-finish-contrast': { theory: '同色异质与光泽层级', forms: ['surface-texture-field', 'tonal-shadow-pattern', 'filled-color-field'], colors: ['tonal-material-depth', 'metallic', 'near-white-technical'], cases: ['morning-09', 'morning-14'], firstRead: '同一结构上明暗、粗细或光泽的可见层次', support: '色彩服务材质反差，不为了丰富而追加无关图案' },
  'motif-field': { theory: '相似性分组与疏密节奏', forms: ['tonal-shadow-pattern', 'logo-symbol-focal'], colors: ['tonal-material-depth', 'achromatic-value', 'neutral-accent', 'unequal-contrast'], cases: ['morning-08', 'morning-09'], firstRead: '原创单元在真实裁片内形成有重心的群组', support: '用密度、尺度和对比调节阅读层级，不平均贴满或复制品牌花纹' },
  'structural-contour': { theory: '轮廓描述与知觉闭合', forms: ['structural-contour-reading'], colors: ['achromatic-value', 'neutral-accent', 'near-white-technical', 'unequal-contrast', 'pastel-multi', 'earth-muted', 'dark-luminous'], cases: ['morning-10', 'morning-11', 'morning-12'], firstRead: '线的走向解释原有体块、凸起和裁片转折', support: '短笔组描述局部，原鞋色面保持重量；不把所有边等粗描一遍' },
  'structural-cage-lead': { theory: '既有结构放大与连续性', forms: ['structure-color-hierarchy', 'filled-color-field'], colors: ['unequal-contrast', 'neutral-accent', 'tonal-material-depth', 'metallic'], cases: ['morning-15', 'AB-A11'], firstRead: '原有覆条或骨架作为整组关系被看见', support: '相邻实体面用明暗或面积托住结构，不另造骨架或品牌衍生图形' },
  'cage-window-underlay': { theory: '框架与底图的图底切换', forms: ['panel-collage', 'surface-texture-field'], colors: ['unequal-contrast', 'tonal-material-depth', 'directional-gradient'], cases: ['AB-A21'], firstRead: '真实框架与窗口中的从属表面形成前后层级', support: '窗口只有在确认闭合材质时承载色面，开放网面保留原底' },
  'carrier-pattern-inlay': { theory: '裁片容器与纹样尺度', forms: ['tonal-shadow-pattern', 'panel-collage'], colors: ['tonal-material-depth', 'earth-muted', 'neutral-accent'], cases: ['morning-08'], firstRead: '原创纹样被真实非品牌裁片边界组织', support: '原Logo只按已授权动作处理；不在其内部套纹样或扩展商标结构' },
  'logo-led-identity': { theory: '原识别锚点与周围反差', forms: ['structure-color-hierarchy'], colors: ['neutral-accent', 'achromatic-value', 'unequal-contrast'], cases: ['morning-15'], firstRead: '原有标志借周围色面、负形和明暗关系获得层级', support: '保持标志本体原轮廓与尺寸；外观与周围相似形态按独立Logo授权处理' },
  'sidewall-story': { theory: '低重心与长幅节奏', forms: ['filled-color-field', 'surface-texture-field', 'broad-brush-field'], colors: ['unequal-contrast', 'directional-gradient', 'earth-muted'], cases: ['AB-A25'], firstRead: '真实宽厚非接地侧墙成为有重量的主场', support: '上方实体面提供从属关系；不把薄侧墙画厚，不改接地底' },
  'fore-rear-dialogue': { theory: '远距平衡与视觉问答', forms: ['end-to-end-dialogue'], colors: ['fore-aft-temperature', 'unequal-contrast', 'earth-muted'], cases: ['AB-A18', 'morning-15'], firstRead: '前后体量形成有主次的同源关系', support: '中段以原结构、留白或弱层次连接，不强画一根贯穿线' },
  'directional-gradient': { theory: '方向连续与色彩重心', forms: ['filled-color-field', 'surface-texture-field'], colors: ['directional-gradient', 'dark-luminous', 'fore-aft-temperature'], cases: ['AB-A18'], firstRead: '有方向和体量的渐变主场', support: '颜色变化解释主形，不让每块裁片各自渐变' },
  'minimal-precision': { theory: '比例张力与精确边界', forms: ['filled-color-field', 'structure-color-hierarchy'], colors: ['tonal-material-depth', 'achromatic-value', 'near-white-technical', 'neutral-accent'], cases: ['AB-A16', 'AB-A28'], firstRead: '少量但足够有力的比例、明暗或边界关系', support: '细节只在有理由处出现；这是可选方法，不是所有鞋的默认答案' },
};
const formCrafts: Readonly<Record<string, readonly string[]>> = {
  'existing-panel-color-map':['precision-mask','opaque-brush-field'],
  'pixel-figure-grammar': ['line-illustration', 'precision-mask'],
  'organic-network-field': ['line-illustration'],
  'material-limited-pattern': ['sparse-surface-trace'],
  'local-open-shape': ['sparse-surface-trace'],
  'localized-grain-cluster': ['sparse-surface-trace'],
  'filled-color-field': ['opaque-brush-field','precision-mask', 'transparent-airbrush', 'tonal-finish', 'metallic-drylayer', 'pearl-laser-depth'],
  'broad-brush-field': ['opaque-brush-field', 'transparent-airbrush'],
  'surface-texture-field': ['drybrush-patina', 'controlled-splatter', 'metallic-drylayer', 'pearl-laser-depth', 'transparent-airbrush'],
  'tonal-shadow-pattern': ['repeat-pattern', 'tonal-finish'],
  'repeated-pattern-field':['repeat-pattern','precision-mask','opaque-brush-field'],
  'logo-symbol-focal': ['line-illustration', 'repeat-pattern', 'opaque-brush-field', 'precision-mask'],
  'panel-collage': ['precision-mask', 'collage-stitch-illusion'],
  'end-to-end-dialogue': ['opaque-brush-field', 'transparent-airbrush', 'drybrush-patina', 'controlled-splatter'],
  'structural-contour-reading': ['line-illustration'],
  'structure-color-hierarchy': ['opaque-brush-field','precision-mask', 'tonal-finish', 'metallic-drylayer'],
};
const genericRelation: Mechanism = { theory: '面积、图底与分组关系', forms: ['panel-collage', 'filled-color-field', 'surface-texture-field'], colors: ['unequal-contrast', 'neutral-accent', 'tonal-material-depth', 'earth-muted'], cases: ['morning-15', 'AB-A17'], firstRead: '由当前实体裁片组织的非平均形态关系', support: '颜色、边缘与细节强化同一构图，允许丰富或克制的不同密度' };
const caseEvidence: Readonly<Record<string, { label: string; relationship: string }>> = {
  'morning-08': { label: '上午参考08 · 暗花与鞋带', relationship: '黑底稳定体块，低对比小单元被几块真实表面分组，鞋带色连接分区；只迁移关系，不复制纹样或Logo处理' },
  'morning-09': { label: '上午参考09 · 暗花', relationship: '同色隐现、疏密不对称与黑色识别锚点构成层次' },
  'morning-10': { label: '上午参考10 · 浅色厚底手绘', relationship: '长轮廓回应既有凸起，短笔组从属，浅底成为纸面' },
  'morning-11': { label: '上午参考11 · 高帮手绘', relationship: '已有黄色底边稳定色彩锚点，黑白轮廓组织高帮裁片' },
  'morning-12': { label: '上午参考12 · 低帮手绘', relationship: '黑色原标记与鞋口提供重量，线画疏密适应更简单的鞋体' },
  'morning-13': { label: '上午参考13 · 主图形与小注记', relationship: '大轮廓与小注记形成尺度层级；角色、文字与商标不可迁移' },
  'morning-14': { label: '上午参考14 · 废土与覆层鞋带', relationship: '原黑底稳定重量，灰褐鞋面、粗糙鞋头与完整粗绳形成触感对比；不从图片断言真实工艺' },
  'morning-15': { label: '上午参考15 · 原结构与色彩角色', relationship: '原交叉覆条成为构图，青/深蓝/奶油形成主辅，微小信号从属；不复制标志、标签或未授权位置' },
};
const baseKey = (composition: DesignCompositionIdentity) => composition.baseKey || composition.key.split('::')[0];
const normalized = (text: string) => text.trim().replace(/\s+/gu, ' ').slice(0, 600);

export function resolveIntentScope(intent: string, allowedSurfaces: readonly DesignSurfaceId[], independentLaceTreatment?: LaceTreatment) {
  const surfaceTerms: readonly [RegExp, readonly DesignSurfaceId[]][] = [
    [/鞋头|包头/u, ['toe']], [/前掌/u, ['forefoot']], [/中腰/u, ['midfoot']], [/后腰/u, ['quarter']],
    [/后跟/u, ['heel']], [/侧墙|中底/u, ['sidewall']], [/主要鞋面|整个鞋面|鞋身/u, ['forefoot','midfoot','quarter']],
    [/Logo|logo|标志/u, ['logo']], [/鞋带/u, ['laces']],
  ];
  const narrow = explicitIntentConstraints(intent).positiveText.match(/(?:只改|只设计|仅设计|只处理|只在|仅在)([^，。；]{1,36})/u)?.[1];
  const requested = narrow ? [...new Set(surfaceTerms.filter(([pattern]) => pattern.test(narrow)).flatMap(([, ids]) => [...ids]))] : [];
  const permitted = [...allowedSurfaces, ...(independentLaceTreatment && independentLaceTreatment !== 'original' ? ['laces' as const] : [])];
  if (requested.some(surface => !permitted.includes(surface))) throw new Error('文字指定的设计部位尚未勾选授权，请先核对设计位置；本次尚未调用生图。');
  const explicitOverlay = /(?:新增|增加|加|独立|第二|外层|覆层).{0,12}(?:鞋带|粗绳|圆绳|带)|小环|挂环/u.test(explicitIntentConstraints(intent).positiveText);
  const keepLaces = !explicitOverlay && /(?:保持|保留)(?:原)?鞋带|不(?:更换|改动|改|设计)(?:原)?鞋带/u.test(intent) || Boolean(requested.length && !requested.includes('laces'));
  const keepLogo = preservesOriginalLogo(intent) || Boolean(requested.length && !requested.includes('logo'));
  const surfaces = (requested.length ? requested : [...allowedSurfaces]).filter(surface => !(keepLaces && surface === 'laces') && !(keepLogo && surface === 'logo'));
  return { surfaces, keepLaces, keepLogo };
}
function scopeOpportunity(opportunity: ShoeDesignOpportunity, surfaces: readonly DesignSurfaceId[]) {
  const continuationLabels = opportunity.continuationLabels.filter((_, index) => opportunity.continuationSurfaceIds?.[index] && surfaces.includes(opportunity.continuationSurfaceIds[index]));
  const echoLabels = opportunity.echoLabels.filter((_, index) => opportunity.echoSurfaceIds?.[index] && surfaces.includes(opportunity.echoSurfaceIds[index]));
  if (continuationLabels.length === opportunity.continuationLabels.length && echoLabels.length === opportunity.echoLabels.length) return opportunity;
  const supportLabel = [...continuationLabels, ...echoLabels].join('、') || '无独立从属节点';
  return { ...opportunity, key: `${opportunity.mainSurfaceId}:${opportunity.coverageMode}:intent-scope:${surfaces.join('+')}`, continuationLabels, echoLabels, supportLabel,
    completionLabel: `${opportunity.coverageLabel}；只在文字和选区共同授权面完成本稿关系`,
    instruction: `主形=${opportunity.mainLabel}；其他仍获准位置=${supportLabel}。未获当前意图授权的部位全部保持原样，不为完整性补画。`,
  };
}

export function buildShoeDesignBrief(input: { surfaceMaterials?:Record<string,readonly string[]>; photoAnalysis?: ShoePhotoAnalysis; signal?: PhotoGroupSignal; baseTone: ShoeBaseTone; baseEvidence: string; originalAccents?: OriginalColorAccent[]; selectedMaterials: readonly string[]; authorizedSurfaces: readonly DesignSurfaceId[]; intent?: string; materialTreatments?: boolean; requestedLaceTreatment?: LaceTreatment; designPriority?: DesignPriority; closureSystem?: 'ordinary'|'quicklace'|'dial'|'none'|'unknown'; laceMaterialPolicy?: 'fixed-support-v4153'; structureProfile?: StructureProfile; spatialGoal?: SpatialGoal }): ShoeDesignBrief {
  const inputIntent = input.intent || '';
  const scopedInput = resolveIntentScope(inputIntent,input.authorizedSurfaces,input.requestedLaceTreatment || 'original');
  if (scopedInput.surfaces.some(surface=>!['logo','laces'].includes(surface)) && resolveDesignPriority(inputIntent,'body-led')==='lace-led') {
    const executable = inputIntent.split(/[，,。；;\n]/u).map(clause=>{
      if (/(?:不要|不能|禁止|不以|不让)/u.test(clause)) return clause;
      if (/鞋带|粗绳|带子/u.test(clause)) return clause.replace(/第一阅读|主阅读|主焦点|主角|主导/gu,'辅助点睛');
      if (/鞋身|鞋面|表面/u.test(clause)) return clause.replace(/背景|辅助|从属/gu,'独立主场');
      return clause;
    }).join('；');
    input={...input,intent:executable};
  }
  const { signal } = input;
  const closureStatements=(input.intent || '').split(/[，,。；;\n]/u).filter(clause=>!/(?:不是|没有|并非|不属于|不采用|不要|不需要|禁止)/u.test(clause)).join('；');
  const statedClosure: ShoeDesignBrief['closureSystem'] = (input.intent || '').split(/[，,。；;\n]/u).some(clause=>!/(?:不是|并非|不要|不需要|如果|假如)/u.test(clause) && /(?:原鞋|本鞋|这双|当前鞋).{0,12}(?:没有鞋带|无鞋带|不带鞋带)/u.test(clause)) ? 'none' : /(?:原鞋|本鞋|这双|当前鞋|原系统).{0,14}(?:旋钮|钢索)/u.test(closureStatements) ? 'dial' : /(?:原鞋|本鞋|这双|当前鞋|原系统|原有).{0,14}(?:Quicklace|快速系带|快系系统|细闭合)|(?:保留|保持).{0,8}(?:原细闭合|Quicklace|快速系带)/iu.test(closureStatements) ? 'quicklace' : /(?:原鞋|本鞋|这双|当前鞋|原系统|原有)/u.test(input.intent || '') && /(?:普通|可拆).{0,4}鞋带/u.test(closureStatements) ? 'ordinary' : 'unknown';
  const holeConflict = findLaceHoleLimitConflict(input.intent || '');
  if (holeConflict) throw new Error(holeConflict);
  const intentContract = parseDesignIntentContract(input.intent || '',input.materialTreatments);
  if (intentContract.conflicts.length) throw new Error(`设计要求冲突：${intentContract.conflicts.join('；')}；本次尚未调用生图。`);
  const isInnerInheritance=(raw:string)=>/(?:左?内侧).{0,8}(?:(?:同源)?适配(?:左?外侧)|沿用左?外侧同源|镜像外侧|只延续(?:鞋头|前端)(?:和|与|、)(?:后跟|后端))/u.test(raw) && !/单独|独立|换色|改色|黑色|白色|蓝色|红色|像素|主图/u.test(raw);
  const requestsEdit = (item:DesignIntentContract['scopedDirectives'][number]) => Boolean(item.colors.requestedTokens.length || item.coverage || item.richness || requestedGrammarKeys(item.raw).length || /画|绘|图案|图形|主图|纹样|改色|换色|设计|添加|新增|做旧|渐变/u.test(item.colors.positiveText) || input.materialTreatments && /喷色|喷涂|喷漆|喷绘|薄喷|旧化|风化|干刷|磨蚀/u.test(item.colors.positiveText));
  if (intentContract.scopedDirectives.some(item => item.scope.side === 'inner' && requestsEdit(item) && !isInnerInheritance(item.raw) || item.scope.foot === 'right' && (requestsEdit(item) || /右(?:脚|鞋).{0,5}(?:保持|保留)原样/u.test(item.raw)))) throw new Error('当前不支持独立内侧或右脚设计母版；分侧、分脚要求不能套到左外侧或用镜像冒充。本次尚未调用生图。');
  for (const item of intentContract.scopedDirectives.filter(requestsEdit)) {
    for (const region of item.scope.regions) {
      const allowed=region==='upper' ? input.authorizedSurfaces.some(id=>['toe','forefoot','midfoot','quarter','heel'].includes(id)) : region==='laces' ? Boolean(input.requestedLaceTreatment && input.requestedLaceTreatment!=='original') : input.authorizedSurfaces.includes(region as DesignSurfaceId);
      if (!allowed || region==='sidewall' && surfaceMaterialCapability(input.surfaceMaterials?.sidewall||input.selectedMaterials.filter(id=>id!=='leather'),'sidewall')==='none') throw new Error(`区域要求与授权或保护合同冲突：${item.raw}。请核对选区、材料和独立动作菜单；本次尚未调用生图。`);
    }
  }
  if (/(?:新增|添加|加装|实体|真实).{0,5}(?:薄纱|链条|贴布|挂件|金属附件)/u.test(input.intent || '')) throw new Error('当前不支持新增薄纱、链条、贴布或挂件的真实固定与制作合同；不能用二维图形冒充该实体动作，本次尚未调用生图。');
  const resolvedScope = resolveIntentScope(input.intent || '', input.authorizedSurfaces, input.requestedLaceTreatment);
  const intentScope = {...resolvedScope,surfaces:resolveEligibleIntentSurfaces(intentContract,resolvedScope.surfaces)};
  if (/(?:左右脚|两只脚|左右两只).{0,14}(?:不同|不一样|一边|分别)|鸳鸯/u.test(explicitIntentConstraints(input.intent || '').positiveText)) {
    throw new Error('左右脚独立设计需要分别确认两只脚的母版；当前流程只确认左外侧并迁移同源设计，不能把镜像当作鸳鸯稿。本次尚未调用生图。');
  }
  const resources: ShoeResource[] = [
    { id: 'base', kind: 'base-color', evidence: signal ? 'coarse-measurement' : 'needs-image-confirmation', description: input.baseEvidence || '原色待核对', editable: false },
    ...intentScope.surfaces.filter(surface => !['logo','laces'].includes(surface)).map(surface => {
      const region = signal?.regions?.find(item => item.region === surface);
      return { id: `region:${surface}`, kind: 'region' as const, surface, evidence: region ? 'coarse-measurement' as const : 'needs-image-confirmation' as const,
        description: region ? `${surface}粗采样覆盖${Math.round(region.coverage)}%，边缘${region.edgeDensity.toFixed(2)}；需原图确认实体边界` : `${surface}已授权，实体面积、边界与材质未知`, editable: true };
    }),
    ...input.selectedMaterials.map(material => ({ id: `material:${material}`, kind: 'material-permission' as const, evidence: 'permission-only' as const, description: `${material}是工艺许可，不证明任何裁片具有该材质`, editable: true })),
    { id: 'original-anchor', kind: 'existing-anchor', evidence: /原(?:有)?(?:Logo|logo|标志|骨架|覆条)|大(?:Logo|logo)|已有/u.test(input.intent || '') ? 'designer-statement' : 'needs-image-confirmation', description: '原标志、覆条、已有图案或材质反差可作为保留锚点；先核对原图是否存在和位置，不以参考代替原鞋事实', editable: false },
    ...(intentScope.surfaces.includes('logo') ? [{ id: 'logo-action', kind: 'existing-anchor' as const, evidence: 'permission-only' as const, surface: 'logo' as const, description: '独立Logo外观许可，可改色、渐变和表面处理；本体形状与尺寸、金属及保护区标识保持；周围相似形态另需该实体面授权', editable: true }] : []),
    { id: 'closure', kind: 'closure', evidence: 'needs-image-confirmation', surface: 'laces', description: '普通可拆鞋带、原孔容量与闭合路径待原图核实；承力、背面空间和耐用性待实物试样', editable: Boolean(input.requestedLaceTreatment && input.requestedLaceTreatment !== 'original') && !intentScope.keepLaces },
  ];
  const broadPanel = Boolean(signal?.regions?.some(region => ['midfoot', 'quarter', 'forefoot'].includes(region.region) && region.coverage >= 14 && region.edgeDensity <= .35));
  const layered = signal?.silhouette?.candidate === 'technical_layered';
  const observations = [
    `底色采样线索：${input.baseEvidence || '没有可靠采样；生成时读取原图'}`,
    ...(signal?.silhouette ? [`低分辨率轮廓候选：${signal.silhouette.candidate}；不是鞋型或裁片识别结论`] : []),
    ...(signal?.regions || []).filter(region => input.authorizedSurfaces.includes(region.region as DesignSurfaceId)).map(region => `${region.region}粗分区约${Math.round(region.coverage)}%，边缘密度${region.edgeDensity.toFixed(2)}；不是实体边界或材质标签`),
  ];
  return applyShoePhotoAnalysis({
    version: 1, intent: normalized(input.intent || ''), inputIntent: inputIntent !== input.intent ? inputIntent : undefined, intentContract, structureProfile:input.structureProfile || EMPTY_STRUCTURE_PROFILE, spatialGoal:input.spatialGoal || 'open', baseTone: input.baseTone, baseEvidence: input.baseEvidence, originalAccents:input.originalAccents,
    selectedMaterials: [...input.selectedMaterials], surfaceMaterials:input.surfaceMaterials, authorizedSurfaces: intentScope.surfaces, observations, resources,
    requestedLaceTreatment: intentScope.keepLaces ? 'original' : input.requestedLaceTreatment || 'original',
    designPriority: resolveDesignPriority(input.intent || '', input.designPriority),
    closureSystem: statedClosure !== 'unknown' ? statedClosure : input.closureSystem || 'unknown',
    laceMaterialPolicy: input.laceMaterialPolicy,
    explorationMode: /(?<!不)同(?:一|组|样)?配色|同色组|锁定配色|配色不变/u.test(explicitIntentConstraints(input.intent || '').positiveText.replace(/不同配色/gu, '')) || explicitIntentConstraints(input.intent || '').onlyColors ? 'same-color-mechanisms' : 'open',
    unknowns: [...(!signal ? ['没有可靠原鞋分析数据；当前没有任何自动确认的结构或裁片结论'] : []), '自动像素统计不能确认材料、真实裁片拓扑、品牌身份或生产工艺', '文字规则只核对已识别的明确限制，未解析意图仍须按完整要求人工核对', '主焦点和纹样落位仍须对照当前原图确认；不存在自动审美看图验收'],
    resourceHints: { broadPanel, layered, broadSidewall: Boolean(signal?.regions?.some(region => region.region === 'sidewall' && region.coverage >= 14)), closedSurfaceAllowed: intentScope.surfaces.some(surface => allowsBroadSurfaceDesign(input.surfaceMaterials?.[surface]||input.selectedMaterials, surface)) },
  }, input.photoAnalysis);
}

export function compositionResourceFit(composition: DesignCompositionIdentity, brief: ShoeDesignBrief) {
  const key = baseKey(composition);
  const allowed = brief.authorizedSurfaces;
  const checks: string[] = [], conflicts: string[] = [];
  let score = 0;
  if (!allowed.length) conflicts.push('没有获准的设计面');
  if (key === 'logo-led-identity' && !allowed.some(id => ['forefoot','midfoot','quarter','heel'].includes(id))) conflicts.push('围绕原标志的关系缺少周围实体面许可');
  if (key === 'logo-led-identity' && brief.photoAnalysis && !brief.photoAnalysis.facts.marks.some(m=>m.views.includes('left_outer') && !m.protectedSmall)) conflicts.push('当前外侧未识别到可依附的主体原标，不凭空安排Logo主场');
  if (key === 'logo-led-identity') checks.push('原标保持也是可用锚点；存在性、轮廓和周围空间须读原图，外观与周围形态按独立Logo授权执行');
  if (key === 'sidewall-story' && (!allowed.includes('sidewall') || surfaceMaterialCapability(briefSurfaceMaterials(brief,'sidewall'),'sidewall')==='none')) conflicts.push('侧墙主场缺少区域或材料许可');
  if (key === 'fore-rear-dialogue' && !(allowed.some(id => ['toe', 'forefoot'].includes(id)) && allowed.some(id => ['quarter', 'heel'].includes(id)))) conflicts.push('前后对话缺少一端许可');
  if (['structural-cage-lead', 'cage-window-underlay'].includes(key)) {
    const confirmedCage = brief.photoAnalysis?.facts.structure === 'layered' && brief.photoAnalysis.facts.panels.some(panel=>panel.shape==='narrow' && panel.views.includes('left_outer'))
      || brief.structureProfile?.evidence === 'user-confirmed' && brief.structureProfile.familyIds.includes('extended_side_lattice')
      || brief.intent.split(/[，,。；;\n]/u).some(clause=> !/(?:没有|不是|并非|不具备|并无|假如|如果|参考)/u.test(clause)
        && /(?:原鞋|本鞋|这双|当前鞋|原有).{0,10}(?:有|具有|是).{0,6}(?:骨架|镂空覆条|连续覆件)/u.test(clause));
    if (!confirmedCage) conflicts.push('缺少当前原鞋骨架的正面证据，不由材料许可或粗像素猜测骨架');
    if(brief.photoAnalysis && brief.photoAnalysis.facts.structure==='simple-panels') conflicts.push('原鞋分析为简单裁片，不能凭空套入骨架窗口构图');
    if (!allowed.some(id => ['midfoot', 'quarter', 'forefoot'].includes(id))) conflicts.push('结构主场缺少鞋面区域许可');
    if (!brief.selectedMaterials.some(id => ['film', 'rubber', 'synthetic', 'leather', 'composite'].includes(id))) conflicts.push('结构主场缺少实体覆件材料许可');
    score += brief.resourceHints.layered ? 1.5 : 0;
    checks.push('骨架与窗口是否存在仍须回看原图，不能由材质选项推断');
  }
  if (['hero-graphic-canvas', 'panel-inlay', 'cross-panel-color-field', 'panel-architecture'].includes(key)) score += brief.resourceHints.broadPanel ? .75 : 0;
  if (key === 'sidewall-story') score += brief.resourceHints.broadSidewall ? 1.5 : 0;
  if (!brief.resourceHints.closedSurfaceAllowed) checks.push('没有确认的高覆盖实体材料；开放网面仅可在获准局部承载完整低覆盖主形，原底/孔隙/纤维主导，不执行整片换色');
  checks.push('选区和材料许可分别核对，任何方法均不能扩大许可');
  return { valid: !conflicts.length, score, checks, conflicts };
}


type IntentConstraints = {
  neutralOnly: boolean; tonalPattern: boolean; lowContrast: boolean; noSymbols: boolean;
  forbiddenColors: string[]; forbiddenTokens: string[]; requiredColors: string[];
  requestedTokens: string[]; onlyColors: boolean; primaryTokens: string[];
  positiveText: string; negativeClauses: string[];
};
function sourceColorRoles(text: string) {
  text=text.replace(/留白/gu,'__SPACE__').replace(/空白/gu,'__BLANK__').replace(/黑(?:色)?/gu,'__DARK__').replace(/白(?:色)?高光|白微高光/gu,'__LIGHT__高光').replace(/米白|奶油白|白(?:色)?/gu,'__LIGHT__');
  return text.replace(/金属/gu,'__METALLIC__').replace(/灰阶/gu,'指定色组明度阶').replace(/(?:原)?(?:奶油白|香槟金|古铜金|朱砂红|玫红|洋红|粉红|藏蓝|靛蓝|钴蓝|橄榄绿|绿松石|(?:荧光|电光|亮|浅|深|暗|正|暖|冷|墨)?[蓝绿红紫橙粉黄棕灰黑白青银金](?:色)?)/gu,'本稿色阶').replace(/(?:本稿色阶){2,}/gu,'本稿色阶').replace(/__METALLIC__/gu,'金属').replace(/__SPACE__/gu,'留白').replace(/__BLANK__/gu,'空白').replace(/__DARK__/gu,'本稿暗部').replace(/__LIGHT__/gu,'本稿亮部');
}
const colorTokenPattern = /奶油白|焦糖(?:棕)?|咖啡(?:色)?|卡其(?:色)?|香槟金|古铜(?:金)?|朱砂(?:红)?|玫红|洋红|粉红|藏蓝|靛蓝|钴蓝|橄榄绿|绿松石|(?:荧光|电光|亮|浅|深|暗|正|暖|冷|墨)?[蓝绿红紫橙粉黄棕灰黑白青银金](?:色)?/gu;
function colorTokens(text: string) { return [...new Set(text.match(colorTokenPattern) || [])]; }
function tokenFamily(token: string) {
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
  return 'black';
}
export function explicitIntentConstraints(intent: string): IntentConstraints {
  const negativeClauses = intent.match(/(?:不要|不用|不使用|取消|不加|禁止|避免|不做|不想)[^，。；、]{0,36}/gu) || [];
  const positiveText = negativeClauses.reduce((text, clause) => text.replace(clause, ''), intent);
  const parsed = parseDesignIntentContract(intent);
  const colors = parsed.globalColors;
  return {
    ...colors, positiveText, negativeClauses,
    tonalPattern: /暗花|黑上黑|同色纹样/u.test(positiveText),
    lowContrast: /低对比|黑上黑|低调暗花/u.test(positiveText),
    // A ban on one subject (e.g. pixel motifs), or one region, is not a
    // global ban on all drawings and symbols.
    noSymbols: parsed.globalNegativeClauses.some(clause => /^(?:不要|不用|不使用|取消|不加|禁止|避免|不做|不想)(?:再|添加|增加|绘制|画|任何|所有|额外|独立|小|的|\s)*(?:图案|图形|符号|装饰)(?:类|设计)?(?:[和与及、]|$)/u.test(clause)),
  };
}
function paletteHexFamily(hex:string) {
  const channels = [1,3,5].map(start=>parseInt(hex.slice(start,start+2),16)/255);
  const max=Math.max(...channels),min=Math.min(...channels),delta=max-min;
  if(!delta||delta/Math.max(max,.01)<.16)return max<.28?'black':min>.82?'white':'gray';
  const [r,g,b]=channels;
  const hue=((max===r?(g-b)/delta:max===g?2+(b-r)/delta:4+(r-g)/delta)*60+360)%360;
  return hue<20||hue>=345?'red':hue<45?(max<.7?'brown':'orange'):hue<70?'yellow':hue<165?'green':hue<200?'cyan':hue<260?'blue':hue<310?'purple':'pink';
}
const referenceHexes=(color:ColorDna)=>color.sourceKey?.startsWith('selected-board:')?color.colors.match(/#[\da-f]{6}/giu)||[]:[];
const exactColorSet=(color:ColorDna)=>[...new Set((color.structuredColors?.map(swatch=>swatch.hex)||color.colors.match(/#[\da-f]{6}/giu)||[]).map(hex=>hex.toUpperCase()))].sort().join('/');
function paletteFamilies(color: ColorDna) {
  if (color.structuredColors?.length) return new Set(color.structuredColors.map(entry=>paletteHexFamily(entry.hex)));
  const sampled=referenceHexes(color);
  if(sampled.length)return new Set(sampled.map(paletteHexFamily));
  const families: string[] = colorTokens(color.colors).map(tokenFamily);
  if (/光谱|彩虹|多色/u.test(color.colors)) families.push('multiple');
  return new Set(families);
}
function chromaticFamilies(color: ColorDna) { return new Set([...paletteFamilies(color)].filter(family => !['black', 'gray', 'white'].includes(family))); }
function tonalPaletteCompatible(color: ColorDna) { return chromaticFamilies(color).size <= 1 && !/电光|荧光|亮橙|亮黄|彩虹|光谱/u.test(color.colors); }
export function colorMeetsExplicitIntent(color: ColorDna, intent: string) {
  const constraints = explicitIntentConstraints(intent), families = paletteFamilies(color);
  if (constraints.neutralOnly && chromaticFamilies(color).size > 0) return false;
  if (constraints.onlyColors && constraints.requiredColors.length && [...families].some(family => !constraints.requiredColors.includes(family))) return false;
  if (constraints.tonalPattern && chromaticFamilies(color).size > 1) return false;
  if (constraints.lowContrast && constraints.requiredColors.includes('black') && /白|银|亮黄|荧光/u.test(color.colors)) return false;
  if (constraints.forbiddenColors.some(key => families.has(key))) return false;
  if (constraints.forbiddenTokens.some(token => color.colors.includes(token))) return false;
  if (constraints.requiredColors.some(key => !families.has(key))) return false;
  return true;
}
function explicitPalette(brief: ShoeDesignBrief, constraints: IntentConstraints): ColorDna | undefined {
  if (!constraints.requestedTokens.length) return undefined;
  const colors = constraints.requestedTokens.join('＋');
  const families = constraints.requiredColors.filter(family => !['black', 'white', 'gray'].includes(family));
  return {
    name: `设计师指定 · ${colors}`, base: brief.baseTone === 'black' ? 'black' : 'white', colors,
    ratio: constraints.primaryTokens.length ? `${constraints.primaryTokens.join('／')}承担主色，其余明确指定色作辅助；面积依原结构安排` : '只按明确指定的颜色和本鞋主次关系安排面积',
    placement: '颜色落在已授权相容实体面，未授权区域保留原图；不得用颜色要求扩大权限', finish: '按本稿工艺与原材质确定',
    relationKey: families.length > 1 ? 'unequal-contrast' : families.length === 1 && constraints.requiredColors.length > 1 ? 'neutral-accent' : 'tonal-material-depth',
    sourceKey: `explicit-intent:${colors}`, colorRelation: `${constraints.onlyColors ? '设计区只使用' : '设计区采用'}${colors}，原鞋保护区完全保留`,
  };
}

function permittedReferencePalette(palette:ColorDna,intent:string):ColorDna|undefined {
  if(colorMeetsExplicitIntent(palette,intent))return palette;
  const samples=referenceHexes(palette);
  const build=(colors:string[]):ColorDna=>({...palette,structuredColors:undefined,colors:colors.join('、'),
    colorRelation:'采用手选参考中符合当前要求的色彩，实际落位按目标鞋功能相近的获准部位。'});
  const retained=samples.filter(sample=>colorMeetsExplicitIntent(build([sample]),intent));
  if(!retained.length)return undefined;
  const filtered=build(retained);
  return colorMeetsExplicitIntent(filtered,intent)?filtered:build(retained.slice(0,1));
}
export function opportunityResourceFit(opportunity: ShoeDesignOpportunity, brief: ShoeDesignBrief) {
  const surface = opportunity.mainSurfaceId;
  if (!surface || !brief.authorizedSurfaces.includes(surface)) return false;
  // Laces have a separate entity-based action contract, never a generic paint canvas.
  if (surface === 'laces' || surface === 'logo') return false;
  return surfaceMaterialCapability(briefSurfaceMaterials(brief,surface), surface) !== 'none';
}

export function validateDesignLayers(layers: readonly DesignLayer[], resources: readonly ShoeResource[]) {
  const conflicts: string[] = [];
  const ids = new Set(layers.map(layer => layer.id));
  if (ids.size !== layers.length) conflicts.push('层标识重复');
  if (layers.filter(layer => layer.role === 'primary').length !== 1) conflicts.push('整体必须有一个明确第一阅读职责');
  const visiting = new Set<string>(), visited = new Set<string>();
  const visit = (id: string) => {
    if (visiting.has(id)) { conflicts.push('表达层依赖成环'); return; }
    if (visited.has(id)) return;
    visiting.add(id);
    const layer = layers.find(item => item.id === id);
    for (const dependency of layer?.dependsOn || []) {
      if (!ids.has(dependency)) conflicts.push(`缺少依赖层${dependency}`); else visit(dependency);
    }
    visiting.delete(id); visited.add(id);
  };
  for (const layer of layers) {
    visit(layer.id);
    if (layer.resourceIds.some(id => !resources.some(resource => resource.id === id))) conflicts.push(`层${layer.id}引用未知资源`);
    if (layer.medium !== 'original' && layer.resourceIds.some(id => resources.find(resource => resource.id === id)?.editable === false)) conflicts.push(`层${layer.id}越过保留资源边界`);
  }
  return { valid: !conflicts.length, conflicts };
}

/** Derive subordinate axes from the same premise, with randomness only among close viable alternatives. */
function* coherentDesignSteps(input: {
  brief: ShoeDesignBrief;
  candidateBriefs?: readonly ShoeDesignBrief[];
  pickAutomaticLaceAction?: (eligible:readonly LaceTreatment[], context?:{preferredActions?:readonly LaceTreatment[];closureSystem?:ShoeDesignBrief['closureSystem']}) => LaceTreatment;
  styles: readonly DesignStyleTheme[];
  styleOptions?: readonly DesignStyleTheme[];
  supportingStyles: readonly (readonly DesignStyleTheme[])[];
  styleMeaning: (name: string) => string;
  preferredCompositions: (name: string) => readonly string[];
  compositions: readonly DesignCompositionIdentity[];
  opportunities: readonly ShoeDesignOpportunity[];
  forms: readonly VisualFormDna[];
  crafts: readonly SurfaceCraftLanguage[];
  colors: readonly ColorDna[];
  references: readonly (LibraryEntry | undefined)[];
  relationshipSources?: readonly RelationshipSource[];
  referencePrograms?: readonly ReferenceDesignProgram[];
  manualReference?: {source:SourceRelationVariant;palette:ColorDna;diversify?:true};
  includeEstablishedMethods?: boolean;
  sourceVariants?: readonly SourceRelationVariant[];
  grammarCapabilities?: Readonly<Record<string, GrammarCapability>>;
  structureMatrix?: StructureSpaceMatrix;
  recentPalettes?: readonly PaletteComparisonInput[];
  /** Recent actual primary expression families from this same shoe, newest first. */
  recentExpressionFamilies?: readonly string[];
  rulePolicy?: DesignRuleResolution;
  semanticLibrary?: readonly LibraryEntry[];
  /** New planning only. Frozen drafts never re-enter this compiler. */
  libraryPlanning?: 'surface-dna-v4153';
  subjectPlanning?: 'actual-subject-v4168';
  styleExpression?: (name: string) => {meaning: string; fixedForms: string; symbolRule: string} | undefined;
  randomIndex: (length: number) => number;
}) {
  const usage = new Map<string, number>();
  for(const family of (input.recentExpressionFamilies || []).slice(0,32)) {
    const key=family==='anime-expression'||family==='ordinary-expression'?family:`expression-family:${family}`;
    usage.set(key,(usage.get(key)||0)+1);
  }
  const selectedPalettes: PaletteComparisonInput[] = [];
  const recentPaletteFingerprints = (input.recentPalettes || []).map(item => 'swatches' in item ? item : paletteFingerprint(item));
  const paletteCache = new Map<ColorDna, ReturnType<typeof paletteFingerprint>>();
  const fingerprintFor = (color: ColorDna) => { let result=paletteCache.get(color); if(!result) {result=paletteFingerprint(color);paletteCache.set(color,result);} return result; };
  const paletteFamilyFor=(color:ColorDna)=>{
    const swatches=fingerprintFor(color).swatches;
    return (swatches.find(swatch=>swatch.role==='main'&&swatch.family!=='achromatic')
      ||swatches.find(swatch=>swatch.family!=='achromatic'))?.family||'achromatic';
  };
  function leastUsed<T>(items:readonly T[],key:(item:T)=>string){
    const uses=(item:T)=>usage.get(key(item))||0;
    const least=Math.min(...items.map(uses));
    return items.filter(item=>uses(item)===least);
  }
  function pick<T>(items: readonly T[], key: (item: T) => string, score: (item: T) => number) {
    if (!items.length) throw new Error('本鞋缺少相容设计资源，请核对所选材质和设计面。');
    const ranked = items.map(item => ({ item, score: score(item) - Math.min(6, (usage.get(key(item)) || 0) * .7) })).sort((a, b) => b.score - a.score);
    const band = ranked.filter(item => item.score >= ranked[0].score - 1.5);
    const selected = band[Math.max(0, Math.min(band.length - 1, input.randomIndex(band.length)))]?.item || ranked[0].item;
    usage.set(key(selected), (usage.get(key(selected)) || 0) + 1);
    return selected;
  }
  const { brief } = input;
  const manualReference=brief.authorizedSurfaces.some(surface=>!['logo','laces'].includes(surface))?input.manualReference:undefined;
  const exploreReference=manualReference?.diversify===true;
  const sourceProgram=(program:ReferenceDesignProgram)=>Boolean(manualReference&&program.variantSourceIds?.includes(manualReference.source.sourceId));
  function contextForBrief(brief:ShoeDesignBrief) {
  const laceContext: LaceMaterialContext | undefined = brief.laceMaterialPolicy === 'fixed-support-v4153' ? fixedLaceMaterialContext(brief.structureProfile, brief.closureSystem) : undefined;
  // New whole-shoe proposals are body-led. A saved menu/reference may not turn
  // a newly planned shoe into an accessory showcase. Narrow lace-only requests
  // retain their independent action branch below; saved Drafts never run here.
  const hasBodyCanvas = brief.authorizedSurfaces.some(surface => !['logo','laces'].includes(surface));
  const requestedPriority = hasBodyCanvas ? 'body-led' : resolveDesignPriority(brief.intent, brief.designPriority);
  const positiveLaceIntent = explicitIntentConstraints(brief.intent).positiveText;
  const requestedLace: LaceTreatment = brief.requestedLaceTreatment === 'original' ? 'original'
    : /原孔.{0,12}(?:换粗|粗绳|换规格)|(?:换粗|粗绳).{0,12}原孔/u.test(positiveLaceIntent) ? 'replace-gauge'
    : /小环|U形环|固定环/u.test(positiveLaceIntent) ? 'external-loops'
    : /挂环|挂绳环/u.test(positiveLaceIntent) ? 'external-hangers'
    : brief.requestedLaceTreatment;
  if (requestedLace !== 'automatic' && requestedLace !== 'original' && requestedLace !== 'front-back' && !dLaceSourceIds(requestedLace, brief.structureProfile).length)
    throw new Error('本次鞋带动作缺少 D 组可追溯的照片方法依据；请改选已有 D 组方法，本次尚未调用生图。');
  const materialIssue = laceMaterialActionIssue(requestedLace, brief.selectedMaterials, laceContext);
  if (materialIssue) throw new Error(materialIssue);
  // A known protected closure does not ban an independently authorized overlay.
  // It does exclude replacement/shared-hole actions that would alter that original mechanism.
  const spaceOptions = evaluateStructureSpace({profile:brief.structureProfile || EMPTY_STRUCTURE_PROFILE,goal:brief.spatialGoal || 'open',requestedTreatment:requestedLace,closureSystem:brief.closureSystem || 'unknown',priority:requestedPriority,sourceMatrix:input.structureMatrix});
  const priority = requestedPriority === 'relationship-led' ? spaceOptions.recommendedPriority : requestedPriority;
  const spatialScore=(key:string,surface?:DesignSurfaceId)=>spatialCompositionScore(brief.spatialGoal || 'open',key,surface)+(brief.structureProfile?.evidence==='user-confirmed' && brief.structureProfile.familyIds.includes('existing_forefoot_strap_plus_lacing') && brief.spatialGoal==='add-forefoot-volume' ? surface==='midfoot'?2.5:['toe','forefoot'].includes(surface || '')?-1.5:0 : 0);
  if (brief.closureSystem === 'unknown' && !['automatic','original','external-loops','external-hangers','new-eyelets'].includes(requestedLace))
    throw new Error('尚未确认原鞋闭合类型，不能把速开细绳当作普通鞋带换色。请在原鞋照片下选择普通可拆鞋带，或保留原系统；本次尚未调用生图。');
  if(brief.requireLaceZones && requestedLace==='front-back' && !validLaceZones(brief.laceZones))
    throw new Error('前后双鞋带须先确认目标鞋原孔总排数和前段排数；不能从侧图猜孔或给同一根带分段换色。尚未调用生图。');
  const actionFitsClosure = (action: LaceTreatment) => brief.closureSystem === 'ordinary'
    || action === 'original' || brief.closureSystem !== 'none' && ['external-loops','external-hangers','new-eyelets'].includes(action);
  const laceActionAllowed = (action: LaceTreatment) => action !== 'automatic' && spaceOptions.eligibleActions.includes(action) && actionFitsClosure(action)
    && (action!=='front-back' || !brief.requireLaceZones || validLaceZones(brief.laceZones))
    && !laceMaterialActionIssue(action, brief.selectedMaterials, laceContext)
    && (requestedLace !== 'automatic' || action !== 'new-eyelets' || brief.closureSystem === 'ordinary')
    && (requestedLace !== 'automatic' || dLaceAutomaticActionAllowed(action, brief.structureProfile, brief.selectedMaterials, laceContext))
    && !explicitIntentConstraints(brief.intent).negativeClauses.some(clause => /新孔|新增孔|打孔/u.test(clause) && action==='new-eyelets' || /第二|双带|外层|覆层/u.test(clause) && ['double-existing','front-back','new-eyelets','forefoot-wrap','external-loops','external-hangers'].includes(action));
  const effectiveLace: LaceTreatment = requestedLace !== 'automatic' && !laceActionAllowed(requestedLace) ? 'original' : requestedLace;
  const roleCompatibleProgram = (program: ReferenceDesignProgram): ReferenceDesignProgram => {
    if (priority !== 'body-led' || program.closure.role !== 'primary') return program;
    // A role change must not turn an unsupported defining physical operation
    // into a supposedly supported reference. Leave it ineligible as before.
    if (program.grammar.some(layer=>layer.role==='primary' && layer.supported===false)) return program;
    const firstSurface = program.grammar.find(layer => layer.medium==='surface' && layer.supported!==false && layer.role==='primary')
      || program.grammar.find(layer => layer.medium==='surface' && layer.supported!==false && !layer.optional)
      || program.grammar.find(layer => layer.medium==='surface' && layer.supported!==false);
    if (!firstSurface) return program;
    const physicalIds = new Set(program.grammar.filter(layer=>layer.medium==='physical').map(layer=>layer.id));
    const smallResponse = ['surface-support','cross-medium-color-echo','surface-reflectance','low-color-echo'].includes(firstSurface.key);
    const supportingPhysical = (value:string) => value.replace(/第一阅读|主阅读|主焦点|主角/gu,'从属阅读').replace(/成为主体/gu,'辅助鞋身主体');
    const bodyInstruction = smallResponse
      ? '在获准鞋身用完整色场建立独立面积、明暗、方向和负形关系，远看主场可辨；原参考的跨材质色彩/表面反差只用于这组关系，不能缩成回应鞋带的短笔或小符号。'
      : `${firstSurface.instruction}；本表面语法承担独立鞋身主场，保留来源的形态、密度和工艺差异，尺度不退成附件点缀；带层只辅助。`;
    return {...program,palette:{...program.palette,spatialRoles:program.palette.spatialRoles.map(item=>item.region==='laces'
      ? {...item,role:'supporting-lace',instruction:'使用本稿色组承接鞋身主色场，完整带体从属，不以带体体积取代鞋身主设计。'}
      : smallResponse && ['surface-support','surface-response'].includes(item.role)
        ? {...item,role:'body-primary',instruction:'在本稿实际获准载体形成完整鞋身色场；来源的小回声在此按新主次重编译，不冒称原案例本就如此。'} : item)},closure:{...program.closure,role:'support',instruction:`独立带只辅助本稿鞋身主场，不减少鞋身主形；${supportingPhysical(program.closure.instruction)}`},grammar:program.grammar.map(layer=>({...layer,
      role:layer.id===firstSurface.id?'primary':layer.medium==='physical'?'support':layer.role,
      ...(layer.medium==='physical'?{instruction:supportingPhysical(layer.instruction)}:{}),
      ...(layer.id===firstSurface.id ? {key:smallResponse?'field':layer.key,optional:false,instruction:bodyInstruction} : {}),
      dependsOn:layer.medium==='surface'?layer.dependsOn.filter(id=>!physicalIds.has(id)):layer.dependsOn,
    }))};
  };
    return {requestedPriority, requestedLace, spaceOptions, priority, spatialScore, laceActionAllowed, effectiveLace, roleCompatibleProgram};
  }
  const {effectiveLace}=contextForBrief(brief);
  const programForms = (key:string) => key==='panel-color'?panelColorCapabilities['panel-color'].formKeys:input.grammarCapabilities ? input.grammarCapabilities[key]?.formKeys || [] : grammarFormKeys[key] || [];
  const programCrafts = (key:string) => key==='panel-color'?panelColorCapabilities['panel-color'].craftKeys:input.grammarCapabilities ? input.grammarCapabilities[key]?.craftKeys || [] : grammarCraftKeys[key] || [];
  const layerResources = (layer:ReferenceDesignProgram['grammar'][number], main?:DesignSurfaceId, primaryResources?:readonly string[]) => {
    const roles=layer.carrierRoles || (layer.id === 'lower-mass' ? ['sidewall'] : layer.id === 'upper-mass' ? ['upper'] : ['main']);
    return brief.resources.filter(item => item.kind === 'region' && item.editable && item.surface && (allowsBroadSurfaceDesign(briefSurfaceMaterials(brief,item.surface),item.surface) || surfaceMaterialCapability(briefSurfaceMaterials(brief,item.surface),item.surface)==='limited' && programCrafts(layer.key).includes('sparse-surface-trace')) && roles.some(role => role==='upper' ? item.surface!=='sidewall' : role==='sidewall' ? item.surface==='sidewall' : role==='front' ? ['toe','forefoot'].includes(item.surface!) : role==='rear' ? ['quarter','heel'].includes(item.surface!) : role==='main' ? primaryResources ? primaryResources.includes(item.id) : intentContract.coverage==='all-eligible' || !main || item.surface===main : false)).map(item=>item.id);
  };
  const intentContract = brief.intentContract || parseDesignIntentContract(brief.intent);
  const bodyCoverage = effectiveBodyCoverage(intentContract);
  if (intentContract.conflicts.length) throw new Error(`设计要求冲突：${intentContract.conflicts.join('；')}`);
  const constraints = explicitIntentConstraints(brief.intent);
  const handDrawnRequested = constraints.positiveText.includes(COMIC_HAND_DRAWN_STYLE);
  const craftExclusions = constraints.negativeClauses.filter(clause => !/^(?:不要|不用|不使用|禁止|避免|不做|不画|不加|不需要|不想|不得)\s*漫画手绘(?:风格|效果|设计)?\s*$/u.test(clause));
  if (handDrawnRequested && !comicHandDrawnEligible(brief, true)) throw new Error('漫画手绘需要已选中的大面积连续皮革或合成革鞋面；当前网面、窄骨架或选区不适配。请改选适合的鞋款或设计方向，本次尚未调用生图。');
  const preserveOriginalLace = /(?:保留[^，；。]{0,12}(?:原|现有)[^，；。]{0,12}(?:鞋带|带体)|(?:原|现有)[^，；。]{0,12}鞋带[^，；。]{0,8}保留)/u.test(constraints.positiveText);
  const specifiedPalette = explicitPalette(brief, constraints);
  const referencePalette=!specifiedPalette&&manualReference&&!exploreReference?permittedReferencePalette(manualReference.palette,brief.intent):undefined;
  if(manualReference&&!exploreReference&&!specifiedPalette&&!referencePalette)throw Error('手选参考的色组与明确限制冲突。请指定可用的替代颜色，尚未调用生图。');
  const compatibleColors = specifiedPalette ? [specifiedPalette].filter(color => colorMeetsExplicitIntent(color, brief.intent)) : referencePalette?[referencePalette]:input.colors.filter(color => colorMeetsExplicitIntent(color, brief.intent));
  const sourceColorSet=exploreReference&&!specifiedPalette&&manualReference?exactColorSet(manualReference.palette):'';
  const alternateColors=sourceColorSet?compatibleColors.filter(color=>exactColorSet(color)!==sourceColorSet):[];
  const intentColors=alternateColors.length?alternateColors:compatibleColors;
  if (!intentColors.length) throw new Error('当前配色无法同时满足已识别的明确颜色要求，请检查颜色指定和排除条件；本次尚未调用生图。');
  const independentOnly = (brief.authorizedSurfaces.length > 0 || brief.requestedLaceTreatment !== 'original') && brief.authorizedSurfaces.every(surface => ['logo','laces'].includes(surface));
  if (independentOnly) {
    const logo = brief.authorizedSurfaces.includes('logo');
    const lacingRequested = effectiveLace !== 'original';
    if (!logo && !lacingRequested) throw new Error('当前仅授权独立动作，但动作设为保持原样；请确认要改变的动作，本次尚未调用生图。');
    const style: DesignStyleTheme = { name: '独立动作', visualLanguage: '仅执行已授权的原标或完整鞋带动作', paletteDirection: '服从唯一配色', craftDirection: '不新增通用绘画层', forbidden: '不扩大选区' };
    return yield* cooperativeMap(input.styles,(_,index) => {
      const brief=input.candidateBriefs?.[index] || input.brief;
      const {spaceOptions,priority,laceActionAllowed,effectiveLace}=contextForBrief(brief);
      const selectedColor = intentColors[brief.explorationMode === 'same-color-mechanisms' ? 0 : input.randomIndex(intentColors.length)];
      const color: ColorDna = { ...selectedColor, sourceKey: `explicit-intent:independent-action:${selectedColor.sourceKey || selectedColor.name}`, colorRelation: '色组只供获准独立动作使用，周围表面完全保留；无需把每种候选色都用上，每条新增或替换鞋带仍为完整单色', ratio: '颜色面积由原Logo轮廓或完整鞋带实体决定，不形成周围主辅色场' };
      const need=assessLaceDesignNeed({requestedTreatment:effectiveLace,priority:!logo?'lace-led':priority,spatialGoal:brief.spatialGoal,decisionEvidence:brief.automaticMix?'planning-only':undefined,bodyFocus:logo?'获准原标':'独立鞋带',bodyRelationship:'只改变点名实体，不扩大周围表面'});
      const laceColorChoices = ordinaryLaceColorChoices(color,intentContract.scopedDirectives.filter(item=>item.scope.regions.includes('laces')).flatMap(item=>item.colors.requestedTokens));
      const permittedActions = filterLaceActionsByNeed((['recolor','double-existing','front-back','external-loops'] as LaceTreatment[]).filter(laceActionAllowed),need);
      const laceTreatment: LaceTreatment = !lacingRequested ? 'original' : effectiveLace === 'automatic' ? input.pickAutomaticLaceAction ? input.pickAutomaticLaceAction(permittedActions,{preferredActions:spaceOptions.preferredActions,closureSystem:brief.closureSystem}) : permittedActions[input.randomIndex(permittedActions.length)] || 'original' : effectiveLace;
      const lacing=laceTreatment!=='original';
      const actionSurfaces=[...new Set([...brief.authorizedSurfaces.filter(surface=>surface!=='laces' || lacing),...(lacing?['laces' as const]:[])])];
      if(!logo && laceTreatment==='original') throw new Error('当前原闭合类型没有相容的获准独立鞋带动作；本次尚未调用生图。');
      const attachment=buildLaceAttachmentContract(laceTreatment,logo?'support':'primary',{approvedPhotoRoute:laceTreatment==='new-eyelets',originalHoleRows:brief.laceZones?.totalPairs,blackCordFixing:laceTreatment==='new-eyelets',originalSystem:brief.closureSystem,authorized:true,sourceIds:dLaceSourceIds(laceTreatment,brief.structureProfile,laceTreatment==='new-eyelets'),metalEyelets:laceTreatment==='new-eyelets',...(laceTreatment==='new-eyelets'?{path:{visualShape:'continuous-return-arcs' as const}}:{})});
      if (!logo && laceTreatment === 'recolor' && constraints.requiredColors.length > 1) throw new Error('单条鞋带整条替换不能同时使用多种指定色；请选一个颜色或明确两条独立鞋带动作，本次尚未调用生图。');
      const action = [logo ? '只按独立Logo菜单，在原图确认的非金属原标轮廓内改色、渐变或表面处理；原字形、大小、位置、负形与拓扑保持，其他未授权表面完全不改' : '', lacing ? `只执行完整鞋带动作，${logo ? '鞋面和底部不改，原标仅执行其独立获准动作' : '鞋面、原标和底部完全不改'}；原系统不可更换时仅执行独立获准外层，不替换原细闭合；可见载体不成立则保持原样` : ''].filter(Boolean).join('；');
      const composition: DesignCompositionIdentity = { key:'independent-actions-only',name:'限定独立动作',interventionFamily:'独立动作',instruction:action,fallback:'原图条件不成立时保留原样，不转移到周围面补设计',allowsColorOnly:true,symbolMode:'none' };
      const opportunity: ShoeDesignOpportunity = { key:`independent:${brief.authorizedSurfaces.join('+')}`,mainSurfaceId:logo?'logo':'laces',mainLabel:logo?'原Logo独立动作':'完整鞋带独立动作',supportLabel:'无额外表面',continuationLabels:[],continuationSurfaceIds:[],echoLabels:[],echoSurfaceIds:[],intentionalSpaceLabels:['全部未点名表面'],completionLabel:'仅完成明确独立动作',sidewallScale:'unselected',sidewallDuty:'none',coverageMode:'pinpoint',coverageLabel:'独立动作',protectedLabels:['全部未点名表面'],originalColorRole:'除获准动作外保留全部原色',instruction:action };
      const visualForm: VisualFormDna = {key:'independent-action-state',name:'原形与实体状态',libraryTags:[],instruction:action,mustShow:'获准动作可读；全部未点名部位与原图一致',forbiddenFallback:'没有表面主图形，不增图案或附件，不放大、复制或衍生商标'};
      const surfaceCraft: SurfaceCraftLanguage = {key:'authorized-independent-action',name:'原轮廓或完整实体动作',compatible:['independent-actions-only'],instruction:action,boundary:'仅为概念动作；原图未知保持，承力与耐久须实物试样'};
      const layers: DesignLayer[] = [{id:'original',role:'retained-anchor',medium:'original',dependsOn:[],resourceIds:['base','original-anchor'],instruction:'全部未点名表面和原设计保持原样',conditional:true}];
      if (logo) layers.push({id:'logo-action',role:'primary',medium:'surface',dependsOn:['original'],resourceIds:['logo-action'],instruction:action,conditional:true});
      if (lacing) layers.push({id:'closure',role:logo?'support':'primary',medium:'physical-lace',dependsOn:['original'],resourceIds:['closure'],instruction:'仅完整鞋带独立动作，不新增表面绘画层',conditional:true});
      const layerCheck = validateDesignLayers(layers, brief.resources);
      if (!layerCheck.valid) throw new Error(layerCheck.conflicts.join('；'));
      const hypothesis: DesignHypothesis = {version:1,automaticMix:brief.automaticMix?{...brief.automaticMix,laceTreatment}:undefined,intent:brief.intent || action,premise:action,formalStrategy:'限定独立动作，不生成周围表面主场',firstRead:logo?'原标轮廓内的获准变化':'完整鞋带实体状态',supportRole:'无额外绘画或装饰层',originalBaseRole:'所有未点名区域完整保留原色、原材质与原设计',decisions:[{element:'独立动作',choice:logo?'原标原轮廓内变化':'完整鞋带状态',reason:'独立菜单和文字共同限定；不借动作许可打开周围区域'}],sources:[],resources:brief.resources,layers,lace:{treatment:laceTreatment,attachment,need,entityPlan:buildLaceEntityPlan(laceTreatment,{zones:brief.laceZones,selectedColor:ordinaryLaceColors(laceTreatment,laceColorChoices,preserveOriginalLace),preserveOriginalA:laceTreatment==='double-existing' && preserveOriginalLace,originalSystem:brief.closureSystem,attachment,role:laceTreatment==='original'?'preserved':logo?'support':'primary'}),role:!lacing?'preserved':logo?'support':'primary',reason:!lacing?'保持原鞋带':'完整实体执行已授权动作，不设计鞋面',unresolved:['普通可拆系统、完整路径与容纳空间需原图核对；承力与耐久需实物试样']},structureSpace:finalizeStructureSpacePlan(spaceOptions,laceTreatment),paired:{mode:'shared-master',limitation:'独立左右设计需分别确认母版'},explorationMode:brief.explorationMode,assumptions:brief.unknowns,reviewQuestions:['是否只改变明确点名的独立动作？','其余表面、原标身份和完整鞋带路径是否保持真实？'],consistency:{valid:true,score:90,checks:['独立许可未转成通用绘画许可','表达层资源与依赖检查通过'],conflicts:[],scope:'plan-only'},scope:resolveIntentScope(brief.intent,actionSurfaces,brief.requestedLaceTreatment),selected:{composition:composition.key,visualForm:visualForm.key,craft:surfaceCraft.key,color:`${color.sourceKey || color.name}:${color.relationKey || ''}`,focus:opportunity.key}};
      return {style,supportingStyles:[],composition,opportunity,visualForm,surfaceCraft,color,reference:undefined,laceTreatment,hypothesis};
    });
  }
  const effectiveSelectedSurfaces=resolveEligibleIntentSurfaces(intentContract,brief.authorizedSurfaces);
  const selectedMaterialCheck=validateSelectedSurfaceMaterials(effectiveSelectedSurfaces,brief.selectedMaterials,brief.surfaceMaterials);
  if(!selectedMaterialCheck.valid) throw new Error(`${selectedMaterialCheck.errors.join('；')}；本次尚未调用生图。`);
  const focusClauses=constraints.positiveText.split(/[，,。；;\n]/u);
  const explicitRearFocus=focusClauses.some(clause=>/(?:后跟|后腰|后部|后端).{0,8}(?:主焦点|主场|第一阅读|为主|主角)|(?:主焦点|主场|第一阅读).{0,8}(?:后跟|后腰|后部|后端)/u.test(clause));
  const explicitFrontFocus=focusClauses.some(clause=>/(?:鞋头|前掌|前部|前端).{0,8}(?:主焦点|主场|第一阅读|为主|主角)|(?:主焦点|主场|第一阅读).{0,8}(?:鞋头|前掌|前部|前端)/u.test(clause));
  const focusPool=(explicitRearFocus || explicitFrontFocus || bodyCoverage !== 'open') ? [...input.opportunities,...buildBatchShoeOpportunityPlan(12,undefined,brief.selectedMaterials,[],'structure-led',brief.authorizedSurfaces,brief.surfaceMaterials)] : input.opportunities;
  const opportunities = focusPool.filter(item => item && opportunityResourceFit(item, brief) && (!explicitRearFocus || explicitFrontFocus || ['heel','quarter'].includes(item.mainSurfaceId || '')) && (!explicitFrontFocus || explicitRearFocus || ['toe','forefoot'].includes(item.mainSurfaceId || ''))).map(item => scopeOpportunity(item, brief.authorizedSurfaces.filter(surface => !['laces','logo'].includes(surface)))).map(item => {
    if (bodyCoverage === 'open') return item;
    const all = brief.authorizedSurfaces.filter(surface => !['laces','logo'].includes(surface) && surfaceMaterialCapability(briefSurfaceMaterials(brief,surface),surface)!=='none');
    const coverageMode = bodyCoverage === 'local' ? 'focused' as const : bodyCoverage === 'broad' ? 'linked' as const : 'panoramic' as const;
    return { ...item, key: `${item.key}:${intentContract.coverage}`, coverageMode, coverageLabel: intentContract.coverage,
      continuationSurfaceIds: intentContract.coverage === 'all-eligible' ? all.filter(id => id !== item.mainSurfaceId) : item.continuationSurfaceIds,
      continuationLabels: intentContract.coverage === 'all-eligible' ? all.filter(id => id !== item.mainSurfaceId) : item.continuationLabels,
      supportLabel: intentContract.coverage === 'all-eligible' ? all.filter(id => id !== item.mainSurfaceId).join('、') : item.supportLabel,
      intentionalSpaceLabels: intentContract.coverage === 'all-eligible' ? [] : item.intentionalSpaceLabels,
      originalColorRole: intentContract.originalColorRole === 'replace-selected' ? '全部获准相容实体面可替换底色，保护区保持' : item.originalColorRole,
      instruction: intentContract.coverage === 'all-eligible' ? `完整覆盖节点=${all.join('、')}；每个节点在原图确认为获准相容实体面后${intentContract.originalColorRole === 'replace-selected' ? '完成底色替换及同一画面关系，不缩为点缀或留原底' : '完成同一画面关系；是否保留原色另按原色合同，不缩为局部少数节点'}。遇不适配材质则该处保留原状，不向其他区域补画。` : intentContract.coverage === 'broad' ? `大面积跨获准实体面组织${item.mainLabel}及${item.supportLabel}，不缩为局部小点；原接缝和保护区仍保留。` : '局部表达，在获准位置形成有理由的有限面积；丰富度另行决定，不扩成全鞋。' };
  }).filter(item => intentCoverageCompatible({...intentContract,coverage:bodyCoverage},item.coverageMode))
    .filter(item => resolveBodySurfaceExecution({authorizedSurfaces:brief.authorizedSurfaces,selectedMaterials:brief.selectedMaterials,surfaceMaterials:brief.surfaceMaterials,intentContract,opportunity:item}).primaryResourceIds.includes(`region:${item.mainSurfaceId}`));
  if (!opportunities.length) throw new Error('当前范围与材料无法完成所要求的覆盖。网面可局部低覆盖改色，整片色场须落在已选相容实体面；请核对选区和覆盖要求。');
  const allowedStyles = (input.styleOptions || input.styles).filter(style => (style.name !== COMIC_HAND_DRAWN_STYLE || handDrawnRequested && comicHandDrawnEligible(brief, true)) && style.name !== '鸳鸯' && !constraints.negativeClauses.some(clause => clause.includes(style.name)));
  if (!allowedStyles.length) throw new Error('当前风格池都与你明确排除的风格冲突，请调整意图或添加允许的风格。');
  const surfaceDna = input.libraryPlanning === 'surface-dna-v4153';
  const semanticAssets = surfaceDna ? compileLibraryPlanningSemantics(input.semanticLibrary || []) : compileDesignAssetSemantics(input.semanticLibrary || []);
  const legacyReferences = compileLegacyReferencePrograms(input.references, { separatePhysical: surfaceDna });
  const researchSelection=researchDnaSelection(input.brief.intent);
  // Text-only library programs cannot replace the actual image board in auto.
  // Their compatible surface expression can still refine its already chosen layer.
  const libraryPrograms = surfaceDna && !input.includeEstablishedMethods && !manualReference ? [] : legacyReferences.programs;
  const boundBasePrograms=bindReferenceProgramVariants([...(input.referencePrograms || []), ...libraryPrograms, ...(input.includeEstablishedMethods||manualReference?structuralPanelPrograms:[])],input.sourceVariants || []);
  let comparisonPalette: ColorDna | undefined;
  return yield* cooperativeMap(input.styles,(_, index) => {
    const brief=input.candidateBriefs?.[index] || input.brief;
    const {requestedLace, spaceOptions, priority, spatialScore, laceActionAllowed, effectiveLace, roleCompatibleProgram}=contextForBrief(brief);
    const namedStyle = allowedStyles.find(style => constraints.positiveText.includes(style.name) && !(style.name==='做旧' && /(?:加|增加|叠加|点缀|一点|少量|局部).{0,6}(?:做旧|旧化)/u.test(constraints.positiveText))) || (isAnimeExpressionRequested(brief.intent) ? allowedStyles.find(style=>isAnimeStyle(style.name)) : undefined);
    // A randomly proposed style may guide compatible methods before selection;
    // it is never allowed to reopen a material or a protected shoe component.
    const proposedStyle=namedStyle || allowedStyles.find(style=>style.name===input.styles[index]?.name);
    const proposedCue=proposedStyle && compileStyleSemantics(proposedStyle,input.styleExpression?.(proposedStyle.name));
    const animeRequested = Boolean(namedStyle && isAnimeStyle(namedStyle.name));
    // Line-led hand drawing is an explicit choice. Automatic comic keeps its full color/value layers.
    const grammarRequest = requestedGrammarKeys(brief.intent);
    const boundPrograms=boundBasePrograms.filter(p=>!researchSelection || p.id===researchSelection.programId).map(roleCompatibleProgram).map(program=>wholeColorComicProgram(program,isComicLineExpressionRequested(brief.intent) && grammarRequest.length<2)).map(program=>handDrawnRequested ? comicHandDrawnProgram(program) : program)
      .map(program=>sourceProgram(program)?adaptSelectedReferenceProgram(program,layer=>layerResources(layer).length>0,grammarRequest,!['original','automatic'].includes(requestedLace)&&effectiveLace!=='original'):program);
    const animeCompatible = (formKey:string,craftKey:string,compositionKey:string,grammarKeys?:string[]) => animeExpressionCompatible({formKey,craftKey,compositionKey,grammarKeys,intent:brief.intent,symbolMode:constraints.noSymbols?'none':input.compositions.find(item=>baseKey(item)===compositionKey)?.symbolMode});
    // Automatic style is assigned AFTER the resource/relation pair. Only an explicit style is an intent constraint.
    const namedPreferred = namedStyle ? input.preferredCompositions(namedStyle.name) : [];
    const primaryStyleCraftAllowed=(key:string)=>!namedStyle || namedStyle.name===COMIC_HAND_DRAWN_STYLE || Boolean(styleSurfaceExecution(namedStyle.name,key));
    const permittedCraft = (item: SurfaceCraftLanguage) => (!/(?:只用|仅用|只做)手绘/u.test(constraints.positiveText) || ['line-illustration','opaque-brush-field','drybrush-patina','sparse-surface-trace','repeat-pattern'].includes(item.key)) && !craftExclusions.some(clause =>
      (/(?:喷绘|喷漆|喷涂)/u.test(clause) && item.key === 'transparent-airbrush') ||
      (/(?:做旧|风化|磨蚀)/u.test(clause) && ['drybrush-patina', 'metallic-drylayer'].includes(item.key)) ||
      (/(?:线画|轮廓|漫画)/u.test(clause) && item.key === 'line-illustration') ||
      (/(?:涂鸦|泼墨)/u.test(clause) && ['opaque-brush-field', 'controlled-splatter'].includes(item.key)));
    const forbiddenMethod = (item: DesignCompositionIdentity) => craftExclusions.some(clause =>
      (/(?:做旧|风化|磨蚀)/u.test(clause) && baseKey(item) === 'patina-layering') ||
      (/(?:线画|轮廓|漫画)/u.test(clause) && baseKey(item) === 'structural-contour') ||
      (/(?:涂鸦|喷绘|泼墨)/u.test(clause) && baseKey(item) === 'gesture-spray') ||
      (/(?:暗花|纹样)/u.test(clause) && ['motif-field', 'carrier-pattern-inlay'].includes(baseKey(item))));
    const forbiddenGrammar = new Set(constraints.negativeClauses.flatMap(clause => [
      ...(/像素/u.test(clause) && !isSpecificPixelSubjectExclusion(clause) ? ['pixel'] : []), ...(/有机网络|分支网络/u.test(clause) ? ['organic'] : []),
    ]));
    // New automatic figures default to illustration. A later explicit pixel
    // request remains an intentional user choice, never an automatic fallback.
    if (!grammarRequest.includes('pixel')) forbiddenGrammar.add('pixel');
    if (grammarRequest.some(key => forbiddenGrammar.has(key))) throw new Error('同一画面语法同时被要求和排除，请核对文字要求；本次尚未调用生图。');
    const requestedRoleFits = (layer:ReferenceDesignProgram['grammar'][number]) => {
      if (!grammarRequest.includes(layer.key) || !['pixel','organic','contour','original-figure'].includes(layer.key)) return true;
      const statedRole=requestedGrammarRole(brief.intent,layer.key);
      const role=statedRole==='unspecified' && (['pixel','original-figure'].includes(layer.key) || layer.key==='contour' && isComicLineExpressionRequested(brief.intent)) ? 'primary' : statedRole;
      return role==='unspecified' || role==='primary' && layer.role==='primary' || role==='discovery' && layer.role==='discovery' || role==='background' && layer.role==='support';
    };
    const primaryRequestedGrammar=grammarRequest.find(key=>requestedGrammarRole(brief.intent,key)==='primary') || grammarRequest.find(key=>!['background','discovery'].includes(requestedGrammarRole(brief.intent,key)));
    const fixedPalette=comparisonPalette||(manualReference&&!exploreReference?intentColors[0]:undefined);
    const formAllowed=(key:string)=>!((forbiddenGrammar.has('pixel') || primaryRequestedGrammar==='original-figure' && !grammarRequest.includes('pixel')) && key==='pixel-figure-grammar' || forbiddenGrammar.has('organic') && key==='organic-network-field') && (!fixedPalette || key!=='tonal-shadow-pattern' || tonalPaletteCompatible(fixedPalette)) && (!constraints.tonalPattern || key==='tonal-shadow-pattern') && !(constraints.noSymbols&&['local-open-shape','localized-grain-cluster'].includes(key)) && !(key==='localized-grain-cluster'&&constraints.negativeClauses.some(clause=>/点|颗粒|斑|纹理|纹样/u.test(clause))) && !(key==='local-open-shape'&&constraints.negativeClauses.some(clause=>/负形|图形|图案/u.test(clause)));
    const eligible = input.compositions.filter(item => !(brief.resourceHints.closedSurfaceAllowed && bodyCoverage !== 'local' && baseKey(item)==='limited-surface-expression') && !(['broad','all-eligible'].includes(bodyCoverage) && ['minimal-precision','limited-surface-expression'].includes(baseKey(item))) && !(intentContract.richness === 'rich' && baseKey(item)==='minimal-precision') && !forbiddenMethod(item) && (!['pixel','original-figure'].includes(primaryRequestedGrammar || '') || baseKey(item) === 'hero-graphic-canvas') && (primaryRequestedGrammar!=='contour' || baseKey(item) === 'structural-contour') && (primaryRequestedGrammar!=='organic' || baseKey(item) === 'organic-network') && (brief.resourceHints.closedSurfaceAllowed || baseKey(item) === 'limited-surface-expression') && compositionResourceFit(item, brief).valid && opportunities.some(opportunity=>(baseKey(item)==='limited-surface-expression' || allowsBroadSurfaceDesign(briefSurfaceMaterials(brief,opportunity.mainSurfaceId || ''),opportunity.mainSurfaceId || '')) && (baseKey(item)==='sidewall-story'?opportunity.mainSurfaceId==='sidewall':['structural-cage-lead','cage-window-underlay'].includes(baseKey(item))?['forefoot','midfoot','quarter'].includes(opportunity.mainSurfaceId || ''):baseKey(item)==='logo-led-identity'?['forefoot','midfoot','quarter','heel'].includes(opportunity.mainSurfaceId || ''):true)) && (!constraints.noSymbols || item.symbolMode !== 'required') && (!constraints.tonalPattern || ['motif-field', 'material-finish-contrast'].includes(baseKey(item))) && input.forms.some(form => formAllowed(form.key) && (!comparisonPalette || form.key !== 'tonal-shadow-pattern' || tonalPaletteCompatible(comparisonPalette)) && (relations[baseKey(item)] || genericRelation).forms.includes(form.key) && (!constraints.tonalPattern || form.key === 'tonal-shadow-pattern') && input.crafts.some(craft => craft.compatible.includes(baseKey(item)) && permittedCraft(craft) && primaryStyleCraftAllowed(craft.key) && formCrafts[form.key]?.includes(craft.key))));
    const animeEligible = (method:DesignCompositionIdentity) => input.forms.some(form=>formAllowed(form.key) && (relations[baseKey(method)] || genericRelation).forms.includes(form.key) && input.crafts.some(craft=>craft.compatible.includes(baseKey(method)) && permittedCraft(craft) && formCrafts[form.key]?.includes(craft.key) && animeCompatible(form.key,craft.key,baseKey(method))));
    // A source relationship is chosen BEFORE its composition/form/craft/color. Changing this
    // input changes the executable candidate space, rather than only its citation afterwards.
    const figurePrograms = grammarRequest.includes('pixel') ? boundPrograms : boundPrograms.map(illustratedFigureProgram);
    const uniquePrograms = [...new Map([...figurePrograms,...composeRequestedReferencePrograms(figurePrograms,grammarRequest,brief.intent)].map(program => [JSON.stringify({mechanisms:program.mechanismKeys,grammar:program.grammar,palette:program.palette,coverage:program.coverage,density:program.density,closure:program.closure}),program])).values()];
    const panelOnly=!researchSelection && !grammarRequest.length && panelColorRequested(brief.intent);
    const viablePrograms = uniquePrograms.filter(program => (!panelOnly || isPanelColorProgram(program.id)) && (!isPanelColorProgram(program.id) || intentContract.originalColorRole!=='preserve') && (!handDrawnRequested || program.id==='comic-volume-render') && program.selectable !== false && (bodyCoverage === 'open' || program.coverage.allowed.includes(bodyCoverage)) && (!((intentContract.originalColorRole === 'replace-selected') && program.coverage.baseRole === 'preserve')) && !(intentContract.originalColorRole === 'preserve' && program.coverage.baseRole === 'replace') && (intentContract.richness === 'open' || program.density.kind === 'flexible' || program.density.kind === intentContract.richness) && program.capabilityStatus !== 'unsupported-workflow'
      && !program.grammar.some(layer => layer.supported !== false && layer.medium === 'surface' && forbiddenGrammar.has(layer.key))
      && (!program.grammar.some(layer=>layer.key==='end-to-end-dialogue') || brief.authorizedSurfaces.some(id=>['toe','forefoot'].includes(id)) && brief.authorizedSurfaces.some(id=>['quarter','heel'].includes(id)))
      && program.grammar.every(layer => layer.role !== 'primary' || layer.supported !== false)
      && (!animeRequested || program.grammar.filter(layer=>layer.role==='primary' && layer.medium==='surface').some(layer=>programForms(layer.key).some(form=>formAllowed(form) && input.forms.some(item=>item.key===form) && programCrafts(layer.key).some(craft=>input.crafts.some(item=>item.key===craft && permittedCraft(item)) && formCrafts[form]?.includes(craft) && program.mechanismKeys.some(key=>animeCompatible(form,craft,key,[layer.key]))))))
      && program.grammar.filter(layer=>layer.role==='primary' && layer.medium==='surface').every(layer=>opportunities.some(opportunity=>layerResources(layer).includes(`region:${opportunity.mainSurfaceId}`)))
      && program.grammar.filter(layer => layer.medium === 'surface' && layer.supported !== false && !layer.optional).every(layer => layerResources(layer).length > 0)
      && program.grammar.filter(layer => layer.medium === 'surface' && layer.supported !== false && !layer.optional).every(layer => programForms(layer.key).some(form=>input.forms.some(item=>item.key===form) && programCrafts(layer.key).some(key => formCrafts[form]?.includes(key) && input.crafts.some(craft => craft.key === key && permittedCraft(craft) && (layer.role!=='primary'||primaryStyleCraftAllowed(key))))))
      && program.mechanismKeys.some(key => eligible.some(item => baseKey(item) === key && (!program.grammar.some(layer=>layer.role==='primary' && layer.medium==='surface') || input.forms.some(form => programForms(program.grammar.find(layer => layer.role === 'primary' && layer.medium === 'surface')?.key || '').includes(form.key)))))
      && grammarRequest.every(key => program.grammar.some(layer => layer.key === key && layer.supported !== false && requestedRoleFits(layer)))
      && (program.closure.role !== 'primary' || effectiveLace !== 'original' && program.closure.compatibleActions.some(laceActionAllowed))
      && (effectiveLace !== 'automatic' || !program.grammar.some(layer=>layer.medium==='physical' && layer.supported!==false) || spaceOptions.preferredActions.some(action=>action!=='original' && program.closure.compatibleActions.includes(action) && laceActionAllowed(action)))
      && (!program.grammar.some(layer=>layer.medium==='physical' && layer.supported!==false) || ['automatic','original'].includes(effectiveLace) || program.closure.compatibleActions.includes(effectiveLace)));
    if((grammarRequest.length>1 || grammarRequest.some(key=>requestedGrammarRole(brief.intent,key)!=='unspecified' && !(key==='original-figure' && primaryRequestedGrammar===key && requestedGrammarRole(brief.intent,key)==='primary'))) && !viablePrograms.length) throw new Error('所要求的多种画面语法目前没有同时满足覆盖、材料与工艺的完整组合，不能忽略其中一项；本次尚未调用生图。');
    if(panelOnly && !viablePrograms.length)throw new Error('原裁片整片改色不适配当前材料、范围或保留原色要求；本次尚未调用生图。');
    if(researchSelection && !viablePrograms.length) throw new Error('指定资料 DNA 不适配当前材质、选区或禁用要求，请核对或重选；尚未调用生图。');
    const pairsFor=(program?:ReferenceDesignProgram,sourceMethods?:readonly string[])=>{
      const primarySurface=program?.grammar.find(layer=>layer.role==='primary' && layer.medium==='surface');
      const sourcePrimaryForms=program?programForms(primarySurface?.key||''):undefined;
      const sourceEligible=sourceMethods?.length?eligible.filter(item=>sourceMethods.includes(baseKey(item))):eligible;
      if(sourcePrimaryForms?.length&&!input.forms.some(form=>sourcePrimaryForms.includes(form.key)
        && (!manualReference||formAllowed(form.key)) && input.crafts.some(craft=>permittedCraft(craft)&&formCrafts[form.key]?.includes(craft.key))))return [];
      return sourceEligible.filter(composition=>!animeRequested||program||animeEligible(composition)).flatMap(composition=>opportunities.filter(opportunity=>{
        const surface=opportunity.mainSurfaceId||'';
        if(explicitRearFocus&&!explicitFrontFocus&&!['heel','quarter'].includes(surface))return false;
        if(explicitFrontFocus&&!explicitRearFocus&&!['toe','forefoot'].includes(surface))return false;
        if(primarySurface&&!layerResources(primarySurface).includes('region:'+surface))return false;
        const key=baseKey(composition);
        // A generic complete layout prefers the upper when it is actually editable.
        const genericCarrier=!program||!primarySurface?.carrierRoles?.length||primarySurface.carrierRoles.some(role=>role==='main'||role==='upper');
        const wholeUpper=genericCarrier&&bodyCoverage!=='local'&&intentContract.richness!=='quiet'&&!explicitRearFocus&&!explicitFrontFocus&&key!=='sidewall-story';
        if(wholeUpper&&!['forefoot','midfoot','quarter'].includes(surface)&&opportunities.some(item=>
          ['forefoot','midfoot','quarter'].includes(item.mainSurfaceId||'')&&allowsBroadSurfaceDesign(briefSurfaceMaterials(brief,item.mainSurfaceId||''),item.mainSurfaceId||'')
          &&(!primarySurface||layerResources(primarySurface).includes('region:'+item.mainSurfaceId))))return false;
        if(key!=='limited-surface-expression'&&!allowsBroadSurfaceDesign(briefSurfaceMaterials(brief,surface),surface))return false;
        if(key==='sidewall-story')return surface==='sidewall';
        if(key==='logo-led-identity')return ['forefoot','midfoot','quarter','heel'].includes(surface);
        if(['structural-cage-lead','cage-window-underlay'].includes(key))return ['forefoot','midfoot','quarter'].includes(surface);
        return true;
      }).map(opportunity=>({composition,opportunity})));
    };
    const semanticCue = semanticAssets.cues.length ? pick(semanticAssets.cues, cue => `semantic:${cue.contentKey}`, () => 0) : undefined;
    const routeOptions: {program?:ReferenceDesignProgram;method?:DesignCompositionIdentity}[] = [
      ...viablePrograms.map(program=>({program})),
      ...((input.includeEstablishedMethods||manualReference) && !panelOnly && !researchSelection && !grammarRequest.length ? eligible.filter(method=>!animeRequested || animeEligible(method)).map(method=>({method})) : []),
    ];
    const explicitLineMain = primaryRequestedGrammar === 'contour' || explicitLineMainRequest(brief.intent);
    // Remove automatic line/cage routes, rather than reserving every fifth slot.
    // Final genome selection also checks the actual compiled main form.
    const nonLineRoutes = routeOptions.filter(item => item.program
      ? !lineDominantReferenceProgram(item.program)
      : !lineDominantMethod(item.method?.key || ''));
    let outcomeRoutes = explicitLineMain ? routeOptions : nonLineRoutes;
    const referenceMechanisms=exploreReference?new Set(boundPrograms.filter(sourceProgram).flatMap(program=>program.mechanismKeys)):undefined;
    const mechanismUsage=(item:typeof routeOptions[number])=>`manual-reference-mechanism:${item.method?baseKey(item.method):item.program?.mechanismKeys[0]||''}`;
    if(manualReference){
      const canUse=({program,method}:typeof routeOptions[number])=>pairsFor(program,program?.mechanismKeys||(method?[baseKey(method)]:undefined)).length>0;
      if(exploreReference){
        const target=outcomeRoutes.filter(item=>(item.method||item.program?.sourceKind==='target-structure'||surfaceDna&&item.program?.sourceKind==='historical-library')&&canUse(item));
        const viable=target.length?target:outcomeRoutes.filter(canUse);
        outcomeRoutes=leastUsed(viable,mechanismUsage);
      }else{
        const exact=outcomeRoutes.filter(item=>item.program&&sourceProgram(item.program)&&canUse(item));
        const target=exact.length?[]:outcomeRoutes.filter(item=>item.method&&canUse(item));
        outcomeRoutes=exact.length?exact:target.length?target:outcomeRoutes.filter(canUse);
      }
    }
    if(input.subjectPlanning==='actual-subject-v4168'&&!namedStyle&&!grammarRequest.length&&!manualReference){
      const available=outcomeRoutes.filter(item=>pairsFor(item.program,item.program?.mechanismKeys||(item.method?[baseKey(item.method)]:undefined)).length>0);
      const types=(item:typeof outcomeRoutes[number])=>{
        const main=item.program?.grammar.find(l=>l.role==='primary'&&l.medium==='surface');
        const forms=main?programForms(main.key):item.method?(relations[baseKey(item.method)]||genericRelation).forms:[];
        return [...new Set(forms.filter(f=>formAllowed(f)&&input.forms.some(x=>x.key===f)&&input.crafts.some(c=>permittedCraft(c)&&formCrafts[f]?.includes(c.key)&&(main?programCrafts(main.key).includes(c.key):c.compatible.includes(baseKey(item.method!))))).map(f=>actualSubjectKind(f)==='figure-candidate'&&!(main?.key==='original-figure'||item.method&&baseKey(item.method)==='hero-graphic-canvas')?'pattern':actualSubjectKind(f)))];
      };
      const all=[...new Set(available.flatMap(types))];
      if(all.length){const minimum=Math.min(...all.map(k=>usage.get('actual-subject:'+k)||0));const wanted=all.includes('figure-candidate')&&!(usage.get('actual-subject:figure-candidate')||0)?['figure-candidate']:all.filter(k=>(usage.get('actual-subject:'+k)||0)===minimum);const limited=available.filter(r=>types(r).some(k=>wanted.includes(k)));if(limited.length)outcomeRoutes=limited;}
    }
    const expressionFamily = !namedStyle && !grammarRequest.length && input.subjectPlanning!=='actual-subject-v4168' ? selectExpressionRouteFamily(outcomeRoutes,{usage,randomIndex:input.randomIndex}) : undefined;
    const balancedRoutes = expressionFamily?.routes || outcomeRoutes;
    if(expressionFamily) usage.set(expressionFamily.usageKey,(usage.get(expressionFamily.usageKey)||0)+1);
    const route = balancedRoutes.length ? pick(balancedRoutes,item=>item.program ? `program:${item.program.id}` : `method:${baseKey(item.method!)}`,item => {
      const keys=item.program?.mechanismKeys || [baseKey(item.method!)];
      const resourceScore=Math.max(0,...keys.map(key=>{const method=eligible.find(item=>baseKey(item)===key);return method ? compositionResourceFit(method,brief).score : 0;}));
      const completeBodyPrior = intentContract.coverage !== 'local' && intentContract.richness !== 'quiet' && !grammarRequest.length && keys.some(key=>['cross-panel-color-field','panel-architecture','hero-graphic-canvas','gesture-spray','directional-gradient','motif-field','panel-inlay','interlocking-modules','fore-rear-dialogue'].includes(key)) ? .8 : 0;
      const referencePrior=index%3===0&&keys.some(key=>referenceMechanisms?.has(key)) ? .75 : 0;
      return resourceScore + completeBodyPrior + referencePrior + Math.max(...keys.map(key=>spatialScore(key))) + Math.max(...keys.map(key=>scoreSemanticAffinity(semanticCue,{compositionKey:key}))) * .5 + Math.max(...keys.map(key=>scoreSemanticAffinity(proposedCue,{compositionKey:key}))) + (namedStyle && keys.some(key=>namedPreferred.includes(key)) ? 3 : 0);
    }) : undefined;
    if(exploreReference&&route){const key=mechanismUsage(route);usage.set(key,(usage.get(key)||0)+1);}
    const selectedProgram=route?.program;
    // Execution-equivalent historical aliases are one route, not extra weight.
    // Cite one actual available record instead of spraying every alias into a draft.
    const legacySourceId = selectedProgram?.sourceKind === 'historical-library'
      ? input.references.filter((item): item is LibraryEntry => Boolean(item && selectedProgram.sourceIds.includes(item.id))).map(item => item.id).sort()[0] : undefined;
    const exactSourceId=selectedProgram&&sourceProgram(selectedProgram)?manualReference?.source.sourceId:legacySourceId;
    const program = selectedProgram && exactSourceId ? { ...selectedProgram, sourceIds: [exactSourceId],
      evidence: selectedProgram.evidence ? { ...selectedProgram.evidence, sourceRefs: selectedProgram.evidence.sourceRefs.filter(source => source.sourceId === exactSourceId) } : undefined } : selectedProgram;
    const establishedMethod=route?.method;
    const variantPool=program ? [...new Map((input.sourceVariants || []).filter(item=>item.programIds.includes(program.id) && (!program.variantSourceIds || program.variantSourceIds.includes(item.sourceId))).map(item=>[item.canonicalImageId,item])).values()] : [];
    const referenceVariant=manualReference ? (!exploreReference&&program&&sourceProgram(program)?manualReference.source:undefined)
      : variantPool.length ? pick(variantPool,item=>`variant:${item.canonicalImageId}`,()=>0) : undefined;
    const usableSources = (input.relationshipSources || []).filter(source => source.mechanismKeys?.some(key => eligible.some(item => baseKey(item) === key)));
    const leadingSource = !manualReference && !program && !establishedMethod && usableSources.length ? pick(usableSources, item => `source:${item.canonicalImageId || item.id}`, item =>
      (namedStyle && item.mechanismKeys?.some(key => namedPreferred.includes(key)) ? 3 : 0)) : undefined;
    const sourceMethods = program?.mechanismKeys || (establishedMethod ? [baseKey(establishedMethod)] : leadingSource?.mechanismKeys);
    const pairs = pairsFor(program,sourceMethods);
    const referenceRoles=manualReference?new Set(boundPrograms.filter(sourceProgram).flatMap(item=>item.grammar
      .filter(layer=>layer.role==='primary'&&layer.medium==='surface').flatMap(layer=>layer.carrierRoles||[]))):undefined;
    const reviewedCarrier=manualReference&&reviewedReferenceFocalCarrier(manualReference.source);
    const pair = pick(pairs, item => `relation:${baseKey(item.composition)}:${item.opportunity.mainSurfaceId}:${item.opportunity.coverageMode}`, ({ composition, opportunity }) => {
      const key = baseKey(composition);
      let score = compositionResourceFit(composition, brief).score + spatialScore(key,opportunity.mainSurfaceId);
      const surface=opportunity.mainSurfaceId||'';
      const referencePlacementWeight=exploreReference?(index%3===0?2:0):3;
      if(referenceRoles && (surface==='sidewall'?referenceRoles.has('sidewall')
        : ['toe','forefoot'].includes(surface)&&referenceRoles.has('front')
        || ['quarter','heel'].includes(surface)&&referenceRoles.has('rear')
        || ['forefoot','midfoot','quarter'].includes(surface)&&referenceRoles.has('upper')))score+=referencePlacementWeight;
      if(reviewedCarrier==='front'&&['toe','forefoot'].includes(surface) || reviewedCarrier==='rear'&&['quarter','heel'].includes(surface)
        || reviewedCarrier==='sidewall'&&surface==='sidewall')score+=referencePlacementWeight*2;
      const resource = brief.resources.find(item => item.surface === opportunity.mainSurfaceId && item.kind === 'region');
      if (resource?.evidence === 'coarse-measurement') score += .5;
      // Relative clues only. A broad plane supports local rhythm, material contrast and narrative as well as color fields.
      // No generic preference for local/minimal work; scope is an independent intent contract.
      if (key === 'sidewall-story' && brief.resourceHints.broadSidewall) score += .5;
      if (namedPreferred.includes(key)) score += 4;
      if (/暗花|同色|低对比/u.test(constraints.positiveText) && ['motif-field', 'material-finish-contrast', 'shadow-relief'].includes(key)) score += 12;
      if (/轮廓|漫画|线画/u.test(constraints.positiveText) && key === 'structural-contour') score += 12;
      if (/做旧|风化|磨蚀/u.test(constraints.positiveText) && key === 'patina-layering') score += 12;
      if (/主图形|大图形|主角/u.test(constraints.positiveText) && key === 'hero-graphic-canvas') score += 4;
      if (/原(?:有)?(?:Logo|logo|标志).{0,10}(?:锚|中心|周围)|围绕.{0,5}(?:Logo|logo|标志)/u.test(constraints.positiveText) && key === 'logo-led-identity') score += 12;
      if (/鞋带.{0,8}(?:主角|主焦点)|粗绳|实体焦点/u.test(constraints.positiveText) && ['material-finish-contrast','patina-layering','minimal-precision'].includes(key)) score += 12;
      return score;
    });
    const selectedComposition = isPanelColorProgram(program?.id)?{...pair.composition,name:panelColorLayouts.find(p=>`target-panel-color:${p.id}`===program?.id)?.name || '原裁片整块配色',allowsColorOnly:true,symbolMode:'none' as const}:pair.composition;
    const routePrimary = program?.grammar.find(layer=>layer.role==='primary' && layer.medium==='surface');
    const animeAvailable = input.forms.some(form=>(routePrimary?programForms(routePrimary.key):(relations[baseKey(selectedComposition)]||genericRelation).forms).includes(form.key) && formAllowed(form.key) && input.crafts.some(craft=>permittedCraft(craft) && (program?programCrafts(routePrimary?.key||'').includes(craft.key):craft.compatible.includes(baseKey(selectedComposition))) && formCrafts[form.key]?.includes(craft.key) && animeCompatible(form.key,craft.key,baseKey(selectedComposition),routePrimary?[routePrimary.key]:undefined)));
    const geometryOwned=Boolean(program?.id.startsWith('research-') || isPanelColorProgram(program?.id));
    const primaryCraftOptions=routePrimary?programCrafts(routePrimary.key):input.crafts.filter(c=>c.compatible.includes(baseKey(selectedComposition))).map(c=>c.key);
    const sourcePrimaryCraft=routePrimary && program && sourceLayerCraft(referenceVariant,program.id,routePrimary.id,primaryCraftOptions);
    const primaryCraftKeys=sourcePrimaryCraft?[sourcePrimaryCraft]:primaryCraftOptions;
    const potentialForms=geometryOwned && routePrimary?.key==='repeat'?[constraints.tonalPattern?'tonal-shadow-pattern':'repeated-pattern-field']:routePrimary?programForms(routePrimary.key):(relations[baseKey(selectedComposition)]||genericRelation).forms;
    const candidateStyles = allowedStyles.filter(item=>(item.name!==COMIC_HAND_DRAWN_STYLE || baseKey(selectedComposition)==='structural-contour') && (item.name===COMIC_HAND_DRAWN_STYLE || potentialForms.some(form=>formAllowed(form) && input.forms.some(f=>f.key===form) && primaryCraftKeys.some(key=>formCrafts[form]?.includes(key) && input.crafts.some(c=>c.key===key && permittedCraft(c)) && styleSurfaceExecution(item.name,key)))));
    const compatibleStyles = candidateStyles.filter(item => input.preferredCompositions(item.name).includes(baseKey(selectedComposition)) && (!isAnimeStyle(item.name)||animeAvailable));
    const stylePool = (compatibleStyles.length ? compatibleStyles : candidateStyles).filter(item=>!isAnimeStyle(item.name)||animeAvailable);
    const animeStyles = candidateStyles.filter(item=>isAnimeStyle(item.name)&&animeAvailable);
    const ordinaryStyles = stylePool.filter(item=>!isAnimeStyle(item.name));
    // A soft execution opportunity, not a batch quota: compatible anime can
    // recur or be absent. Source count and the number of style names do not bury it.
    const animeWeight=animeStyles.length ? 1/Math.sqrt(1+(usage.get('anime-expression')||0)*.5) : 0;
    const ordinaryWeight=ordinaryStyles.length ? 3/Math.sqrt(1+(usage.get('ordinary-expression')||0)*.5) : 0;
    const chooseAnime=!namedStyle && animeWeight>0 && input.randomIndex(1000000)/1000000 < animeWeight/(animeWeight+ordinaryWeight);
    const proposedCompatible=proposedStyle && stylePool.find(item=>item.name===proposedStyle.name);
    const style = namedStyle || proposedCompatible || pick(chooseAnime?animeStyles:ordinaryStyles.length?ordinaryStyles:animeStyles, item => `style:${item.name}`, () => 0);
    const expressionUsage=isAnimeStyle(style.name)?'anime-expression':'ordinary-expression';
    usage.set(expressionUsage,(usage.get(expressionUsage)||0)+1);
    const selectedKey = baseKey(selectedComposition);
    const composition = selectedKey === 'logo-led-identity' ? { ...selectedComposition,
      instruction: '保持原Logo本体的位置、尺寸、比例、笔画、负形、方向与拓扑，外观执行独立授权。用周围获准实体面的明暗、负形和面积关系组织整体；同构处理是在周围延伸相似形态，不放大或替换原标本体。',
      fallback: '未获Logo改色许可或原图无法准确辨认时，Logo完全保留，只设计获准的周围非品牌实体面。',
    } : selectedKey === 'carrier-pattern-inlay' ? { ...selectedComposition,
      instruction: '在非品牌实体裁片内建立原创纹样与边界关系，原Logo和品牌条纹只按独立已授权动作处理，不向其内部填入纹样，不复制或扩展标志。纹样尺度与本鞋实体裁片和原底色共同决定。',
      fallback: '没有适配的非品牌闭合裁片时保留原样，不借Logo或开放网面充当新画布。',
    } : { ...selectedComposition };
    const key = baseKey(composition), mechanism = relations[key] || genericRelation;
    const styleCue = compileStyleSemantics(style, input.styleExpression?.(style.name));
    const relationalExecution: Partial<Record<string, { instruction: string; fallback: string }>> = {
      'structural-cage-lead': { instruction: '只利用原图真实存在的覆条、骨架与邻接面建立图底关系；可亮结构暗底，也可保暗结构而让获准闭合底面更亮，或将多个原分片统一为一个体量。先按本鞋原色和重心决定角色，不逐条强制换色；品牌几何保持，不造新骨架。', fallback: '原图无法确认结构时，不虚构覆条或窗口，转到已确认的获准实体面以明暗体量表达同一关系。' },
      'cage-window-underlay': { instruction: '确认原骨架与真实间隙，按原色、体量决定框架或底图承担视觉重量；两者可明暗互换。底图只有在原图确认闭合且工艺获准的面上才可成片处理；开放网孔保持孔隙和底色，不把参考网窗观感当作涂覆许可。', fallback: '开放网面或窗口不明时保留原样，只在已确认的获准实体覆件或相邻面执行关系。' },
      'panel-architecture': { instruction: '按原鞋上下体量、相邻裁片和已有色差组织主辅。可以合并多个原裁片的颜色成为一个色面，也可以利用有意义的分界；不要求逐片提亮或固定三级面积。只使用本稿色组，接缝和原纹理仍可读。', fallback: '裁片少或边界未知时，按清楚的获准实体体量建立比例关系，不补造切片。' },
      'cross-panel-color-field': { instruction: '将原图确认相邻且工艺相容的获准实体面组织成一个色场，跨真实接缝分开并对位。边缘与疏密服从鞋体和同一意图；平衡可用原色、明度或留白，不强添反色或固定数量小回声。', fallback: '连续实体不足时，在可确认的获准面分开表达同一色组和方向，不越过保护区补桥。' },
      'panel-inlay': { instruction: '在获准非品牌实体面中，用嵌入形与原材质边界建立面积、套色或负形关系。是否保留边框、另设色区及面积取决于本鞋，不要求第二色；全部服从本稿唯一配色。', fallback: '裁片过窄时改变嵌入形的比例和疏密，不为了完整性越界或复制品牌轮廓。' },
      'fore-rear-dialogue': { instruction: '按本稿第一阅读位置建立前后有主次的同源关系，另一端提供面积、明暗或材料回应；允许前重后轻或后重前轻，不固定后跟为主角。中段可用原结构或留白连接，未授权端保持原样。', fallback: '两端空间不足时在现有获准实体面压缩同一关系，不能扩展到鞋口、拉环或内里。' },
      'registered-echo': { instruction: '只选原创非品牌主形作尺度或套印节奏。主轮廓与从属回声共享同一配色和方向；不能提取、复制、放大、裁切或派生原Logo和品牌条纹。', fallback: '面积不足时减少原创单元，不借品牌标识充当画布。' },
      'micro-macro-hierarchy': { instruction: '建立远看主关系与近看发现层，二者共享意图、色组和资源。大体量可以由原色、材料、色场或原创图形承担；近看层服从主层而不另立主题。', fallback: '可用面积不足时缩减近看层，只在获准非品牌实体面制作，不将细节转入Logo内部。' },
    };
    if (relationalExecution[key]) Object.assign(composition, relationalExecution[key]);
    const opportunity = pair.opportunity;
    let bodySurfaceExecution = resolveBodySurfaceExecution({authorizedSurfaces:brief.authorizedSurfaces,selectedMaterials:brief.selectedMaterials,surfaceMaterials:brief.surfaceMaterials,intentContract,opportunity});
    const secondaryEnd = explicitRearFocus && !explicitFrontFocus ? ['region:toe','region:forefoot'] : explicitFrontFocus && !explicitRearFocus ? ['region:quarter','region:heel'] : [];
    if (secondaryEnd.length) {
      bodySurfaceExecution.primaryResourceIds = bodySurfaceExecution.primaryResourceIds.filter(id=>!secondaryEnd.includes(id));
      bodySurfaceExecution.continuationResourceIds = bodySurfaceExecution.continuationResourceIds.filter(id=>!secondaryEnd.includes(id));
    }
    const compatibleCrafts = input.crafts.filter(item => primaryCraftKeys.includes(item.key) && permittedCraft(item) && (style.name===COMIC_HAND_DRAWN_STYLE || Boolean(styleSurfaceExecution(style.name,item.key))));
    const primaryGrammar = program?.grammar.find(layer => layer.role === 'primary' && layer.medium !== 'physical' && layer.medium !== 'original');
    const allowedSourceForms = geometryOwned && primaryGrammar?.key==='repeat' ? [constraints.tonalPattern?'tonal-shadow-pattern':'repeated-pattern-field'] : primaryGrammar ? programForms(primaryGrammar.key) : primaryRequestedGrammar==='pixel' ? ['pixel-figure-grammar'] : primaryRequestedGrammar==='original-figure' ? ['logo-symbol-focal'] : primaryRequestedGrammar==='organic' ? ['organic-network-field'] : undefined;
    const allowedForms=input.forms.filter(item => formAllowed(item.key) && (!allowedSourceForms?.length || allowedSourceForms.includes(item.key)) && (!comparisonPalette || item.key !== 'tonal-shadow-pattern' || tonalPaletteCompatible(comparisonPalette)) && (program ? !allowedSourceForms?.length || allowedSourceForms.includes(item.key) : mechanism.forms.includes(item.key)) && (!constraints.tonalPattern || item.key === 'tonal-shadow-pattern') && compatibleCrafts.some(craft => formCrafts[item.key]?.includes(craft.key) && (!isAnimeStyle(style.name) || animeCompatible(item.key,craft.key,key,primaryGrammar?[primaryGrammar.key]:undefined))));
    const formUsage=(item:VisualFormDna)=>'manual-reference-form:'+item.key;
    const formSubject=(item:VisualFormDna)=>actualSubjectKind(item.key)==='figure-candidate'&&!(primaryGrammar?.key==='original-figure'||!program&&key==='hero-graphic-canvas')?'pattern':actualSubjectKind(item.key);
    const subjectForms=input.subjectPlanning==='actual-subject-v4168'&&!namedStyle&&!grammarRequest.length&&!manualReference?((!(usage.get('actual-subject:figure-candidate')||0)&&allowedForms.some(item=>formSubject(item)==='figure-candidate'))?allowedForms.filter(item=>formSubject(item)==='figure-candidate'):leastUsed(allowedForms,item=>'actual-subject:'+formSubject(item))):allowedForms;
    const form=pick(exploreReference?leastUsed(subjectForms,formUsage):subjectForms,item=>`form:${item.key}`,item=>scoreSemanticAffinity(styleCue,{compositionKey:key,formKey:item.key})+scoreSemanticAffinity(semanticCue,{compositionKey:key,formKey:item.key})*.5);
    if(input.subjectPlanning==='actual-subject-v4168'){const subjectKey='actual-subject:'+formSubject(form);usage.set(subjectKey,(usage.get(subjectKey)||0)+1);}
    if(exploreReference){const key=formUsage(form);usage.set(key,(usage.get(key)||0)+1);}
    const craft = pick(compatibleCrafts.filter(item => formCrafts[form.key]?.includes(item.key) && (!isAnimeStyle(style.name) || animeCompatible(form.key,item.key,key,primaryGrammar?[primaryGrammar.key]:undefined)) && (!primaryGrammar || !programCrafts(primaryGrammar.key).length || programCrafts(primaryGrammar.key).includes(item.key))), item => `craft:${item.key}`, item => {
      if (form.key === 'tonal-shadow-pattern') return item.key === 'repeat-pattern' ? 10 : item.key === 'tonal-finish' ? 8 : -5;
      if (form.key === 'broad-brush-field') return item.key === 'opaque-brush-field' ? 10 : item.key === 'transparent-airbrush' ? 6 : 0;
      if (form.key === 'structural-contour-reading') return item.key === 'line-illustration' ? 10 : -5;
      if (key === 'patina-layering') return item.key === 'drybrush-patina' ? 10 : 0;
      if (form.key === 'panel-collage') return ['precision-mask', 'collage-stitch-illusion'].includes(item.key) ? 6 : 0;
      return scoreSemanticAffinity(semanticCue,{compositionKey:key,formKey:form.key,craftKey:item.key}) * .5;
    });
    const reference = program ? [...(input.semanticLibrary || []), ...input.references].find(item => item && (referenceVariant ? [referenceVariant] : program.evidence?.sourceRefs || []).some(source => source.libraryFileId === item.id || source.sourceId === item.id) && (item.imageKey || item.analysis?.designKeys?.length))
      : leadingSource ? input.references.find(item => item?.id === leadingSource.libraryFileId || item?.id === leadingSource.id) : undefined;
    const palettePool = form.key === 'tonal-shadow-pattern' ? intentColors.filter(tonalPaletteCompatible) : intentColors;
    if (!palettePool.length) throw new Error('当前暗花方案缺少相容的同色配色，请补充同色深浅色种或调整明确配色要求。');
    if (comparisonPalette && !palettePool.includes(comparisonPalette)) throw new Error('锁定配色与候选形态冲突，不能为比较而违反同色/对比要求；本次尚未调用生图。');
    const preferredColorRelations = program?.palette.relationKeys?.length ? program.palette.relationKeys : mechanism.colors;
    const colorUsage=(item:ColorDna)=>'manual-reference-color:'+paletteFamilyFor(item);
    const colorsForDraft=exploreReference?leastUsed(palettePool,colorUsage):palettePool;
    let color = comparisonPalette || (manualReference&&!exploreReference?palettePool[0]:undefined) || pick(colorsForDraft, item => `color:${fingerprintFor(item).key}`, item => {
      let score = item.relationKey && preferredColorRelations.includes(item.relationKey) ? 2.5 : 0;
      if(exploreReference&&index%3===0&&item.relationKey===manualReference?.palette.relationKey)score+=1;
      if (intentContract.originalColorRole === 'preserve' && brief.baseTone !== 'other' && item.base === brief.baseTone) score += 1;
      score -= paletteRepeatPenalty(fingerprintFor(item), [...selectedPalettes, ...recentPaletteFingerprints], 9);
      const hueKey=(palette:ReturnType<typeof paletteFingerprint>)=>[...new Set(palette.swatches.filter(s=>s.family!=='achromatic').map(s=>s.family))].sort().join('+')||'achromatic';
      const family=hueKey(fingerprintFor(item));
      score-=Math.min(2.5,selectedPalettes.filter(p=>hueKey(p as ReturnType<typeof paletteFingerprint>)===family).length*.65);
      score-=Math.min(1.5,recentPaletteFingerprints.filter(p=>hueKey(p)===family).length*.15);
      if (reference?.id && item.sourceId === reference.id) score += .5;
      const accentAffinity=originalAccentAffinity(brief.originalAccents,fingerprintFor(item).swatches);
      score += intentContract.originalColorRole==='preserve'?accentAffinity:Math.min(.5,accentAffinity);
      if (form.key === 'tonal-shadow-pattern') score += item.relationKey === 'tonal-material-depth' ? 14 : item.relationKey === 'achromatic-value' ? 8 : -10;
      if (brief.intent && [item.name, ...(item.structuredColors || []).map(entry => entry.name)].some(name => name.length > 1 && constraints.positiveText.includes(name))) score += 15;
      return score;
    });
    if(exploreReference){const key=colorUsage(color);usage.set(key,(usage.get(key)||0)+1);}
    selectedPalettes.push(fingerprintFor(color));
    if (brief.explorationMode === 'same-color-mechanisms') comparisonPalette = color;
    if(isPanelColorProgram(program?.id))color={...color,placement:'按当前鞋原裁片主辅分组落色，整片配色而非新增路径；区域指定色优先',finish:'相容实体面薄层实色，保留原材质；不自动追加笔触、纹样或颗粒'};
    const regionalColors = intentContract.scopedDirectives.filter(item => item.colors.requestedTokens.length && item.scope.regions.length);
    if (regionalColors.length&&!manualReference) {
      const bindings = regionalColors.map(item => `${item.scope.regions.join('/')}=${item.colors.requestedTokens.join('＋')}，只能用于该获准区域`).join('；');
      color = {...color,colors:[...new Set([...color.colors.split('＋'),...regionalColors.flatMap(item=>item.colors.requestedTokens)])].join('＋'), sourceKey:`explicit-intent:spatial:${color.sourceKey || color.name}`,colorRelation:`区域颜色有明确绑定：${bindings}。未指定区域才使用其余候选色，不将局部颜色升级为全鞋限制。`,placement:bindings,ratio:'先履行各区域颜色绑定，再在各区内部按本稿明暗职责安排；区域大小由原鞋和许可决定'};
    }
    const resource = compositionResourceFit(composition, brief);
    const colorCompatible = Boolean(color.sourceKey?.startsWith('explicit-intent:') || color.relationKey && compatibleColorRelations(color).includes(color.relationKey));
    const supportingStyles = (style.name===COMIC_HAND_DRAWN_STYLE ? [] : input.supportingStyles[index] || []).filter(item => item.name !== COMIC_HAND_DRAWN_STYLE && item.name !== style.name && input.preferredCompositions(item.name).includes(key));
    const meaning = input.styleMeaning(style.name) || style.visualLanguage;
    const originalBaseRole = intentContract.originalColorRole === 'replace-selected' ? '本稿获准覆盖范围内替换原底色，新的底色场承担画面；覆盖范围独立按局部/大面积/全部合同，不因换底色自动扩区。原接缝、纹理、轮廓和受保护原标保真。' : intentContract.originalColorRole === 'preserve' ? '按明确要求保留原底色；新增内容与原色组织关系，不能以全改覆盖。' : program?.coverage.baseRole === 'replace' ? '可统一或大范围替换获准实体面原色，原几何与材料纹理继续作为结构依据。' : form.key === 'structural-contour-reading' ? '底色可取保留原色或获准重建的统一新色面；线用本稿色组的明度反差解释原体量，不固定白底黑线，不改变材料和品牌几何'
      : form.key === 'tonal-shadow-pattern' ? '原鞋底色承担暗花的对比基准；按明度和光泽安排显隐，不强加额外彩色'
        : key === 'patina-layering' ? '让原底色或原材质从受控旧化层中显露，保留洁净对照；未授权原色完全保留'
          : `根据原底色线索“${brief.baseTone}”决定托底、反差或替换；${color.colorRelation || color.ratio}，不预设必须保留或必须覆盖的比例`;
    const manualSource=manualReference?.source;
    const sources: DesignHypothesis['sources'] = manualSource ? [(!exploreReference&&input.relationshipSources?.find(item=>item.id===manualSource.sourceId))
      || {id:manualSource.sourceId,label:'手选完整参考',evidence:'rechecked-image',relationship:'参考配色与目标鞋可执行的功能位置',canonicalImageId:manualSource.canonicalImageId,sha256:manualSource.sha256,libraryFileId:manualSource.libraryFileId}]
      : program ? (referenceVariant ? [referenceVariant.sourceId] : program.sourceIds).map(id => {
      const source = input.relationshipSources?.find(item => item.id === id);
      const evidence = referenceVariant?.sourceId===id ? referenceVariant : program.evidence?.sourceRefs.find(item => item.sourceId === id);
      return source || { id, label: `关系程序 ${program.id}`, evidence:program.sourceKind === 'historical-library' ? 'historical-audit' as const : 'rechecked-image' as const, relationship: program.palette.instruction,
        canonicalImageId:evidence?.canonicalImageId,sha256:evidence?.sha256,libraryFileId:evidence?.libraryFileId,observed:program.evidence?.observed,interpretation:program.evidence?.interpretation,unknowns:program.unknowns };
    }) : leadingSource ? [{ ...leadingSource }] : mechanism.cases.map(id => ({ id, label: caseEvidence[id]?.label || `A/B历史审计 ${id.replace('AB-', '')}`, evidence: id.startsWith('morning-') ? 'rechecked-image' as const : 'historical-audit' as const, relationship: caseEvidence[id]?.relationship || '依据既有逐图审计的结构、面积和色彩关系；本轮未重新取得原图' }));
    if (!manualReference&&reference && !sources.some(source => source.id === reference.id)) sources.push({ id: reference.id, label: reference.name, evidence: 'library-record', relationship: program ? program.grammar.filter(layer=>layer.role==='primary').map(layer=>layer.instruction).join('；') : (reference.designDna?.expression || reference.composition || reference.summary).slice(0, 200) });
    const closurePrimary = priority !== 'body-led' && effectiveLace !== 'original' && (priority === 'lace-led' || program?.closure.role === 'primary' || /鞋带.{0,8}(?:主角|主焦点)|粗绳|实体焦点/u.test(constraints.positiveText) || ['material-finish-contrast','patina-layering'].includes(key) && input.randomIndex(3) === 0);
    const sourceLaceActions = program?.closure.compatibleActions.filter(action => action !== 'automatic' && laceActionAllowed(action));
    const lacePool: LaceTreatment[] = sourceLaceActions?.length ? sourceLaceActions : closurePrimary ? ['double-existing','forefoot-wrap','new-eyelets']
      : ['material-finish-contrast','patina-layering','fore-rear-dialogue'].includes(key) ? ['original','recolor','double-existing','front-back'] : ['original','recolor'];
    const matchedSpaceActions=spaceOptions.preferredActions.filter(action=>laceActionAllowed(action) && (!program || !program.grammar.some(layer=>layer.medium==='physical' && layer.supported!==false) || program.closure.compatibleActions.includes(action) || action==='original' && program.closure.role!=='primary'));
    const spatialLacePool = brief.spatialGoal && brief.spatialGoal!=='open' || brief.structureProfile?.familyIds.length ? matchedSpaceActions.length ? matchedSpaceActions : lacePool.filter(laceActionAllowed) : lacePool.filter(laceActionAllowed);
    const laceColorChoices = ordinaryLaceColorChoices(color,intentContract.scopedDirectives.filter(item=>item.scope.regions.includes('laces')).flatMap(item=>item.colors.requestedTokens));
    const hasRequiredPhysicalLayer = Boolean(program?.grammar.some(layer=>layer.medium==='physical' && layer.supported!==false));
    // Spatial preference is not permission to suppress ordinary color matching.
    // Defining physical reference actions still own their compatible route pool.
    const ordinaryColorActions: LaceTreatment[] = ['original','recolor',...(laceColorChoices.length>=2 && brief.spatialGoal!=='preserve-air'?['front-back' as const]:[])];
    const candidateLacePool = (hasRequiredPhysicalLayer ? spatialLacePool
      : [...new Set([...spatialLacePool,...ordinaryColorActions.filter(laceActionAllowed),...(['new-eyelets'] as LaceTreatment[]).filter(laceActionAllowed)])])
      .filter(action=>effectiveLace!=='automatic' || action!=='front-back' || laceColorChoices.length>=2 && brief.spatialGoal!=='preserve-air');
    const laceNeed = assessLaceDesignNeed({requestedTreatment:effectiveLace,priority,spatialGoal:brief.spatialGoal,decisionEvidence:brief.automaticMix?.provenance.spatialGoal==='auto'?'planning-only':undefined,
      bodyFocus:opportunity.mainLabel,bodyRelationship:mechanism.theory,
      referencePhysicalInstruction:hasRequiredPhysicalLayer ? '用本稿完整带体的跨舌体量、连续路径与配色呼应鞋身；实体动作和固定方式只由本稿连接合同决定' : undefined,
      ordinaryColorPair:!hasRequiredPhysicalLayer && candidateLacePool.includes('front-back') && laceColorChoices.length>=2});
    const eligibleLacePool = effectiveLace==='automatic' ? filterLaceActionsByNeed(candidateLacePool,laceNeed) : candidateLacePool;
    const laceTreatment: LaceTreatment = effectiveLace === 'automatic' ? input.pickAutomaticLaceAction ? input.pickAutomaticLaceAction(eligibleLacePool,{preferredActions:spaceOptions.preferredActions,closureSystem:brief.closureSystem}) : eligibleLacePool.length ? eligibleLacePool[input.randomIndex(eligibleLacePool.length)] : 'original' : effectiveLace;
    const laceRole = laceTreatment === 'original' ? 'preserved' : closurePrimary && (priority==='lace-led' || program?.closure.role === 'primary' || ['double-existing','forefoot-wrap','new-eyelets','external-loops','external-hangers','replace-gauge'].includes(laceTreatment)) ? 'primary' : 'support';
    const laceReason = laceRole === 'primary' ? `用本稿完整鞋带的立体体量、交叉节奏与原鞋软硬关系成为触感焦点；${mechanism.theory}转为背景支撑，不能再争主角`
      : laceRole === 'support' ? `沿用本稿同一配色，鞋带为${mechanism.theory}提供连接或配重，不独立追加主题` : '原鞋带作为既有资源保留；不为增加变化而改动作';
    const subordinateSurface = (value: string) => laceRole === 'primary' ? value.replace(/主焦点|主锚点|第一阅读|主角/gu, '表面辅助节点').replace(/主场/gu, '从属色场').replace(/主形/gu, '从属形态') : value;
    const craftEvidence=sourceFacetText(referenceVariant?.analystVariantRelations?.structuredLayerNotes?.formal_grammar || reference?.techniques);
    let executionCraft = craft.key === 'metallic-drylayer' ? { ...craft, name: '本稿色组的薄层金属观感', instruction: '仅在既定配色内，以干刷高点、微反光和哑光缓冲建立表面层级，保留原纹理；不额外加入银、金或黑。' }
      : craft.key === 'pearl-laser-depth' ? { ...craft, instruction: '仅在既定配色内用同色深浅、透明度与微反光强调真实体量；不另加冷银、白色或彩虹色。' }
        : craft.key === 'sparse-surface-trace' && (constraints.negativeClauses.some(clause => /喷绘|喷漆|喷涂/u.test(clause)) || /只用手绘/u.test(constraints.positiveText)) ? { ...craft, instruction: craft.instruction.replace('薄喷或', '') } : refineSurfaceCraft(craft,craftEvidence,input.randomIndex);
    if (craft.key==='opaque-brush-field' && ['filled-color-field','structure-color-hierarchy'].includes(form.key)) executionCraft={...executionCraft,name:'手绘实色层',instruction:'以手绘不透明薄层完成本稿色面和明暗职责，边缘与面积服从指定画面语法；不自动增加宽笔刷、泼墨或固定色块数量。'};
    if (program) executionCraft = {...executionCraft, instruction:'按层图逐层执行各自工艺、明暗与密度；层间共享同一色组，具体边缘和覆盖服从该层语法，不继承单工艺模板的固定数量与只许局部规则。',boundary:'原材质未知、保护区与开放网孔不获得额外许可；制作仍需附着耐折试样。'};
    const executionForm = { ...form, instruction: subordinateSurface(form.instruction), mustShow: subordinateSurface(form.mustShow), forbiddenFallback: subordinateSurface(form.forbiddenFallback) };
    if (program) { executionForm.instruction = program.grammar.filter(layer => layer.medium === 'surface' && layer.supported !== false && layer.role === 'primary').map(layer => layer.instruction).join('；'); executionForm.mustShow = '完整执行已编译的画面语法与层依赖，主辅、密度和颜色职责共同成立。'; executionForm.forbiddenFallback = '不恢复旧模板的固定元素数、原色留白比例或局部限制；不复制图稿、原标和角色。'; }
    else if (intentContract.originalColorRole === 'replace-selected') { executionForm.instruction = executionForm.instruction.replace('原底色作为体量与纸面','获准区域的新底色作为体量与纸面').replace('保留一个原材质或原色缓冲区','保留真实材质纹理，在本稿新色组中设缓冲区'); executionForm.forbiddenFallback = executionForm.forbiddenFallback.replace('不为增加色数破坏原色作用','不破坏本稿颜色职责'); }
    const executionComposition = { ...composition, instruction: subordinateSurface(composition.instruction), fallback: subordinateSurface(composition.fallback) };
    if (program) { executionComposition.instruction = `按已选择关系的层图编排获准表面，载体必须由当前原图确认；层数、尺度、密度和颜色职责来自本程序与用户意图，不继承旧构图的元素数量或默认原色保留。`; }
    const executionOpportunity = { ...opportunity, instruction: subordinateSurface(opportunity.instruction), completionLabel: subordinateSurface(opportunity.completionLabel) };
    const allPaintResources = bodySurfaceExecution.eligibleResourceIds;
    const paintResources = bodySurfaceExecution.primaryResourceIds;
    const layers: DesignLayer[] = [{ id:'original',role:'retained-anchor',medium:'original',dependsOn:[],resourceIds:['base','original-anchor'],instruction:`${originalBaseRole}；保留真实几何、纹理、接缝和受保护标志；原底采样是依据，不是强制保留原色`,conditional:true }];
    if (program) {
      const omitted = new Set<string>();
      const surfaceGrammar = program.grammar.filter(layer => layer.medium === 'surface' && layer.supported !== false);
      for (const layer of surfaceGrammar) {
        if (layer.optional && intentContract.richness !== 'rich' && !grammarRequest.includes(layer.key) && input.randomIndex(3) === 0) { omitted.add(layer.id); continue; }
        const carrierResources = layerResources(layer,layer.carrierRoles?.includes('main') || !layer.carrierRoles?.length ? opportunity.mainSurfaceId : undefined,paintResources)
          .filter(id=>layer.role!=='primary' || !secondaryEnd.includes(id));
        if (!carrierResources.length) { if (layer.optional) {omitted.add(layer.id);continue;} throw new Error(`参考关系${layer.id}缺少获准且材质相容的载体；本次尚未调用生图。`); }
        const availableCrafts = input.crafts.filter(item => programCrafts(layer.key).includes(item.key) && permittedCraft(item) && programForms(layer.key).some(form=>formCrafts[form]?.includes(item.key)));
        if (!availableCrafts.length) { if (layer.optional) { omitted.add(layer.id); continue; } throw new Error(`参考关系的${layer.key}层没有满足材料/明确工艺要求的实现，本次尚未调用生图。`); }
        const sourceCraft=sourceLayerCraft(referenceVariant,program.id,layer.id,availableCrafts.map(item=>item.key));
        const evidenceCraft=refineSurfaceCraft(layer.role === 'primary' && availableCrafts.some(item => item.key === craft.key) ? craft : availableCrafts[input.randomIndex(availableCrafts.length)],craftEvidence+'；'+layer.instruction,input.randomIndex,true);
        const selectedCraft = sourceCraft ? availableCrafts.find(item=>item.key===sourceCraft)! : evidenceCraft;
        const selectedForm = layer.role === 'primary' ? form.key : programForms(layer.key).find(key => input.forms.some(item => item.key === key) && formCrafts[key]?.includes(selectedCraft.key)) || `grammar:${layer.key}`;
        let instruction = layer.instruction;
        if(input.subjectPlanning==='actual-subject-v4168'&&layer.role==='primary'&&layer.key==='original-figure'&&selectedForm==='logo-symbol-focal') instruction='ILLUSTRATED_FIGURE_V1：'+instruction;
        if(selectedCraft.detailKey) instruction += `；工艺落图=${selectedCraft.name}：${selectedCraft.instruction}`;
        if (constraints.onlyColors) instruction = sourceColorRoles(instruction);
        instruction += `；色型只用本稿${color.colors}，区域明确颜色优先，原图不能确认材质或载体时该处保留原状，不移到保护区补画`;
        layers.push({id:`program:${layer.id}`,role:layer.role === 'primary' && laceRole === 'primary' ? 'support' : layer.role,medium:'surface',dependsOn:layer.dependsOn.map(id => program.grammar.find(item => item.id === id)?.medium === 'original' ? 'original' : `program:${id}`),resourceIds:!layer.carrierRoles?.length && !['lower-mass','upper-mass'].includes(layer.id) && intentContract.coverage === 'all-eligible' ? paintResources : carrierResources,formKey:selectedForm,craftKey:selectedCraft.key,craftDetailKey:selectedCraft.detailKey,instruction:subordinateSurface(instruction),conditional:true});
      }
      // When an optional node is omitted, depend on its actual retained ancestors.
      for (const layer of layers) layer.dependsOn = [...new Set(layer.dependsOn.flatMap(id => layers.some(item => item.id === id) ? [id] : ['original']))];
      if (!layers.some(layer => layer.role === 'primary') && laceRole !== 'primary') throw new Error('参考层图缺少可执行主职责；本次尚未调用生图。');
    } else {
      layers.push({ id:'surface-primary',role:laceRole === 'primary'?'support':'primary',medium:'surface',dependsOn:['original'],resourceIds:paintResources,formKey:form.key,craftKey:craft.key,instruction:`${input.subjectPlanning==='actual-subject-v4168'&&key==='hero-graphic-canvas'&&form.key==='logo-symbol-focal'?'ILLUSTRATED_FIGURE_V1：':''}${subordinateSurface(mechanism.firstRead)}；${executionForm.instruction}`,conditional:true });
      const backgroundCraft = ['opaque-brush-field','precision-mask','transparent-airbrush'].find(key => input.crafts.some(item => item.key === key && permittedCraft(item)));
      if ((intentContract.originalColorRole === 'replace-selected') && backgroundCraft) { layers.splice(1,0,{id:'replacement-field',role:'support',medium:'surface',dependsOn:['original'],resourceIds:intentContract.coverage==='all-eligible'?allPaintResources:paintResources,formKey:'filled-color-field',craftKey:backgroundCraft,instruction:'在本稿获准覆盖范围内替换原底色，组织本稿色场；原纹理和保护标志保真，不保原色充当默认留白',conditional:true}); layers.find(layer=>layer.id==='surface-primary')!.dependsOn.push('replacement-field'); }
      if (/背景(?:场|色)|远看色场/u.test(constraints.positiveText) && backgroundCraft && brief.resourceHints.closedSurfaceAllowed && !layers.some(layer=>layer.id==='replacement-field')) { layers.splice(1,0,{id:'background-field',role:'support',medium:'surface',dependsOn:['original'],resourceIds:paintResources,formKey:'filled-color-field',craftKey:backgroundCraft,instruction:'按明确要求用同一色组建立背景场，服务上层信息；层级是同一主题关系，不增加独立主角。',conditional:true}); layers.find(layer=>layer.id==='surface-primary')!.dependsOn.push('background-field'); }

    }
    if (program && (intentContract.originalColorRole === 'replace-selected')) {
      const replacementCraft = input.crafts.find(item=>['precision-mask','opaque-brush-field','transparent-airbrush'].includes(item.key) && permittedCraft(item));
      if (!replacementCraft) throw new Error('完整换底色缺少获准工艺；本次尚未调用生图。');
      layers.splice(1,0,{id:'replacement-field',role:'support',medium:'surface',dependsOn:['original'],resourceIds:intentContract.coverage==='all-eligible'?allPaintResources:paintResources,formKey:'filled-color-field',craftKey:replacementCraft.key,instruction:'先在本稿获准覆盖范围内替换原底色作为新画面底层，再执行上层关系；不强制露原色，不涉及保护区或开放网面。',conditional:true});
      for (const layer of layers.filter(item=>item.id.startsWith('program:') && item.medium==='surface')) layer.dependsOn=[...new Set([...layer.dependsOn,'replacement-field'])];
    }
    if (laceRole !== 'preserved') layers.push({id:'closure',role:laceRole==='primary'?'primary':'support',medium:'physical-lace',dependsOn:['original'],resourceIds:['closure'],instruction:`${laceReason}；完整带体、固定方式与走线仅执行本稿LACING ACTION及LACE_ENTITY_PLAN_V1，来源鞋带描述只作设计职责依据，不能再追加另一套固定件或穿法。`,conditional:true});
    if (layers.some(layer => layer.craftKey && !permittedCraft({ key: layer.craftKey } as SurfaceCraftLanguage))) throw new Error('从属层工艺与明确要求冲突；本次尚未调用生图。');
    if (referenceVariant) {
      const primary=layers.find(layer=>layer.role==='primary');
      const relationship=referenceVisualRelationship(referenceVariant,sourceColorRoles);
      if(primary && relationship) primary.instruction += `；${relationship}`;
    }
    const semanticCues: DesignSemanticCue[] = [];
    const semanticGaps = [...semanticAssets.gaps];
    const expressionLayer = layers.find(layer => layer.medium === 'surface' && layer.role === 'primary') || layers.find(layer => layer.medium === 'surface');
    if (expressionLayer && !geometryOwned) {
      const target = { compositionKey: key, formKey: expressionLayer.formKey, craftKey: expressionLayer.craftKey, medium: 'surface' as const, symbolMode: constraints.noSymbols ? 'none' as const : composition.symbolMode, forbidden: [...constraints.negativeClauses, ...(styleCue?.forbidden || [])] };
      // Style owns one concrete finish contract below, not another layout hint.
      for (const cue of [semanticCue]) {
        if (!cue) continue;
        if (cue.features.length && scoreSemanticAffinity(cue, target) === 0) { semanticGaps.push({sourceId:cue.source.id,reason:'该语义与本稿已选形态不相容，本稿未执行，不强加第二套构图。'}); continue; }
        const expression = semanticLayerExpression(cue,target);
        if (!expression) continue;
        expressionLayer.instruction += `；${expression}`;
        semanticCues.push(cue);
      }
      // A supporting style may only refine an existing compatible secondary surface layer.
      const supportLayer = layers.find(layer => layer.medium === 'surface' && ['support','discovery'].includes(layer.role));
      if (supportLayer && supportingStyles.length) {
        const supportCue = compileStyleSemantics(supportingStyles[0], input.styleExpression?.(supportingStyles[0].name));
        const supportTarget = {...target,formKey:supportLayer.formKey,craftKey:supportLayer.craftKey};
        if (scoreSemanticAffinity(supportCue,supportTarget)>0) {
          const expression=semanticLayerExpression(supportCue,supportTarget);
          if(expression && supportCue) {supportLayer.instruction += `；从属风格只调节本层：${expression}`;semanticCues.push(supportCue);}
        }
      }
    }
    for (const cue of semanticCues.filter(cue=>cue.source.type==='library-text')) sources.push({id:cue.source.id,label:cue.source.name,evidence:'library-record',relationship:[...cue.formHints,...cue.meaning].join('；'),unknowns:cue.gaps});
    if(isAnimeStyle(style.name)) {
      const lead=layers.find(layer=>layer.medium==='surface' && layer.role==='primary');
      const expression=lead && compileAnimeExpression({...lead,styleName:style.name,intent:brief.intent,compositionKey:key,grammarKeys:primaryGrammar?[primaryGrammar.key]:undefined,symbolMode:constraints.noSymbols?'none':composition.symbolMode});
      if(!lead || !expression) throw new Error('二次元风格没有相容且已落实的画面语法，本次尚未调用生图。');
      lead.expressionKey=expression.key;
      lead.instruction+=`；${geometryOwned?'二次元执行表达：只对既定模块用硬边平涂与两阶明暗分层，模块形状、倾角、端部关系、尺度、密度与配色职责沿用本稿，不另起速度楔形、角色或符号':expression.instruction}`;
    }
    // Source-owned geometry does not prohibit a subordinate painted accent. An
    // explicitly selected source and clean-color route keep their own contract.
    const allowAccent=!researchSelection && !isPanelColorProgram(program?.id) && (/(?:符号|点睛)/u.test(constraints.positiveText) || input.randomIndex(3)<2);
    const accentedLayers=compileSupportingSymbol({layers,authorizedSurfaces:effectiveSelectedSurfaces,materials:brief.selectedMaterials,intentContract,
      compositionKey:key,styleEvidence:style.name,positiveIntent:constraints.positiveText,forbiddenText:[...intentContract.globalNegativeClauses,...(styleCue?.forbidden||[])].join('；'),
      symbolMode:constraints.noSymbols || !allowAccent?'none':'optional',quiet:intentContract.richness==='quiet',tonalPattern:constraints.tonalPattern,onlyColors:constraints.onlyColors,
      allowedCrafts:input.crafts.filter(permittedCraft).map(item=>item.key),randomIndex:input.randomIndex});
    layers.splice(0,layers.length,...accentedLayers);
    const handDrawnTreatment=style.name===COMIC_HAND_DRAWN_STYLE?comicHandDrawnTreatments[input.randomIndex(comicHandDrawnTreatments.length)]:undefined;
    const lineLayers=program && program.id!=='comic-volume-render' && !isComicLineExpressionRequested(brief.intent) ? layers
      : compileComicLineExpression(layers,{authorizedSurfaces:brief.authorizedSurfaces,selectedMaterials:brief.selectedMaterials,coverage:intentContract.coverage,originalColorRole:intentContract.originalColorRole,baseRole:program?.coverage.baseRole,explicitRequested:isComicLineExpressionRequested(brief.intent),handDrawnTreatment});
    layers.splice(0,layers.length,...lineLayers);
    const participationInput={authorizedSurfaces:effectiveSelectedSurfaces,selectedMaterials:brief.selectedMaterials,surfaceMaterials:brief.surfaceMaterials,allowedCraftKeys:input.crafts.filter(permittedCraft).map(item=>item.key),coverage:intentContract.coverage};
    const selectedPlan=compileSelectedSurfaceParticipation({layers,...participationInput});
    if(!selectedPlan.participation.valid) throw new Error(`${selectedPlan.participation.errors.join('；')}；本次尚未调用生图。`);
    layers.splice(0,layers.length,...selectedPlan.layers);
    const completePlan=compileDesignCompleteness({layers,authorizedSurfaces:effectiveSelectedSurfaces,selectedMaterials:brief.selectedMaterials,coverage:intentContract.coverage,limitedMaterial:bodySurfaceExecution.limitedMaterial,mechanism:key,programId:program?.id,mainSurface:opportunity.mainSurfaceId,designIntent:meaning,originalBaseRole,randomIndex:input.randomIndex});
    if(!completePlan.completion.valid) throw new Error(`设计命题尚未成立：${completePlan.completion.gaps.join('；')}；本次尚未调用生图。`);
    layers.splice(0,layers.length,...completePlan.layers);
    const finalParticipation=compileSelectedSurfaceParticipation({layers,...participationInput});
    layers.splice(0,layers.length,...finalParticipation.layers);
    const surfaceParticipation=finalParticipation.participation;
    if(!surfaceParticipation.valid) throw new Error(`${surfaceParticipation.errors.join('；')}；本次尚未调用生图。`);
    bodySurfaceExecution=synchronizeBodySurfaceExecution(bodySurfaceExecution,layers,brief.authorizedSurfaces);
    const surfaceLayers = layers.filter(layer=>layer.medium==='surface');
    const bodySurfaces = brief.authorizedSurfaces.filter(id=>surfaceLayers.some(layer=>layer.resourceIds.includes(`region:${id}`)));
    const primarySurfaces = bodySurfaces.filter(id=>surfaceLayers.some(layer=>layer.role==='primary' && layer.resourceIds.includes(`region:${id}`)));
    const bodyPlan = applySpatialBodyPlan(buildBodyDesignPlan({mechanism:key,form:form.key,opportunity,surfaces:bodySurfaces,primarySurfaces,lacePrimary:laceRole==='primary',intent:intentContract}),brief.spatialGoal || 'open',brief.structureProfile?.evidence==='user-confirmed'?brief.structureProfile.familyIds:[]);
    const structureSpace=finalizeStructureSpacePlan(evaluateStructureSpace({profile:brief.structureProfile || EMPTY_STRUCTURE_PROFILE,goal:brief.spatialGoal || 'open',requestedTreatment:requestedLace,closureSystem:brief.closureSystem || 'unknown',priority,bodyPrimaryRegions:bodyPlan.primaryRegions,sourceMatrix:input.structureMatrix}),laceTreatment);
    const laceAttachment = buildBodyLaceAttachment(laceTreatment, laceRole, {bodyPlan,originalHoleRows:brief.laceZones?.totalPairs,originalSystem:brief.closureSystem || 'unknown',sourceIds:dLaceSourceIds(laceTreatment,brief.structureProfile,laceTreatment==='new-eyelets'),spatialGoal:brief.spatialGoal,structureFamilyIds:brief.structureProfile?.evidence==='user-confirmed'?brief.structureProfile.familyIds:[],metalEyelets:laceTreatment==='new-eyelets'});
    if (laceRole !== 'primary') {
      const primarySurface = layers.find(layer=>layer.role==='primary' && layer.medium==='surface');
      // The support layer cannot dictate the independent body's main design.
      const closureLayer=layers.find(layer=>layer.id==='closure');
      if(closureLayer) closureLayer.dependsOn=primarySurface?[primarySurface.id]:['original'];
    }
    const layerCheck = validateDesignLayers(layers, brief.resources);
    if (!layerCheck.valid) throw new Error(`表达层资源冲突：${layerCheck.conflicts.join('；')}；本次尚未调用生图。`);
    const executedPrimary=layers.find(l=>l.medium==='surface' && l.role==='primary');
    const styleExecution=executedPrimary && styleSurfaceExecution(style.name,executedPrimary.craftKey||'');
    if(executedPrimary && style.name!==COMIC_HAND_DRAWN_STYLE && !styleExecution)throw new Error(`${style.name}与本层工艺${executedPrimary.craftKey}不相容，尚未调用生图。`);
    if(styleExecution && executedPrimary)executedPrimary.instruction+='；'+styleExecution.instruction;
    const hypothesis: DesignHypothesis = {
      styleExecution,
      ...(manualSource?{manualReferenceAdaptation:{sourceId:manualSource.sourceId,mainRegion:opportunity.mainLabel,sourceMethodRetained:Boolean(referenceVariant),
        ...(manualSource.programIds.some(id=>id.startsWith('f-reference-'))?{transferHint:sourceFacetText(manualSource.observedFacets.visual?.source_evidence)}:{}),
        ...(exploreReference?{direction:'exploration' as const,paletteFamily:paletteFamilyFor(color)}:{})}}:{}),
      version: 1,
      intent: brief.intent || `${meaning}；在当前鞋体上形成可识别且有理由的变化`, inputIntent: brief.inputIntent,
      premise: `${meaning}。${laceRole === 'primary' ? '以完整鞋带的立体体量为第一阅读，获准表面为它提供背景' : `以${opportunity.mainLabel}为第一阅读位置`}，采用${mechanism.theory}，利用原鞋${brief.resourceHints.layered ? '多层轮廓线索' : brief.resourceHints.broadPanel ? '较宽主面线索' : '实际裁片与体量'}组织设计。`,
      formalStrategy: `${composition.name}：${mechanism.theory}${laceRole === 'primary' ? '，服务实体鞋带焦点' : ''}`,
      automaticMix: brief.automaticMix?{...brief.automaticMix,designPriority:priority,laceTreatment}:undefined, designPriority: priority, bodyPlan, bodySurfaceExecution, surfaceParticipation, completion:completePlan.completion, structureSpace, intentContract, rulePolicy: input.rulePolicy, semanticCues, semanticGaps, referenceProgram: program, referenceVariant, resources: brief.resources, layers, explorationMode: brief.explorationMode,
      lace: { treatment: laceTreatment, role: laceRole, reason: laceReason, attachment:laceAttachment, need:laceNeed, entityPlan:buildLaceEntityPlan(laceTreatment,{zones:brief.laceZones,selectedColor:ordinaryLaceColors(laceTreatment,laceColorChoices,preserveOriginalLace),preserveOriginalA:laceTreatment==='double-existing' && preserveOriginalLace,originalSystem:brief.closureSystem,attachment:laceAttachment,role:laceRole}), unresolved: ['普通可拆系统及完整路线须读原图；未知固定点不补造', '孔容量、受力、材料与穿着安全须实物试样'] },
      paired: { mode: 'shared-master', limitation: '当前确认左外侧母版，仅迁移同源设计；各脚原标独立保真。独立鸳鸯设计需另行确认右脚母版，不能由镜像冒充' },
      firstRead: laceRole === 'primary' ? '完整覆层鞋带的实体体量与原鞋体块反差；表面层退为同一触感主题的背景' : `${opportunity.mainLabel}：${primaryGrammar?.instruction || mechanism.firstRead}`,
      supportRole: `${laceRole === 'primary' ? '表面颜色、肌理与图形退为鞋带的背景，不得再争第一阅读；' : ''}${subordinateSurface(mechanism.support)}；其余已选面=${opportunity.supportLabel}，强弱由本稿方法决定，不要求处处等量。`,
      originalBaseRole,
      decisions: [
        { element: '构图', choice: composition.name, reason: `先以${opportunity.mainLabel}与材料许可筛选关系，再匹配${style.name}的语义；${resource.checks.join('；')}` },
        { element: '形态', choice: form.name, reason: `从${mechanism.theory}推导；只执行构图中的同一视觉关系，不另立主创作层` },
        { element: '配色', choice: color.name, reason: `${colorCompatible ? '颜色关系支持' : '开放变体，须人工核对颜色关系是否支持'}${mechanism.theory}；依据原底与主辅面积选择，不按色数加分` },
        { element: '工艺', choice: executionCraft.name, reason: `相容于${composition.name}并执行${form.name}；只在原图确认的获准同材质面制作，附着和耐折待试样` },
      ],
      sources,
      libraryReferenceGaps: legacyReferences.gaps,
      assumptions: [...brief.unknowns, ...(referenceVariant ? [`单源${referenceVariant.sourceId}的观察不是目标鞋事实；所用为关系片段，不代表原案例全部附加物/各面已经支持`,sourceFacetText(referenceVariant.sourceUnknowns).slice(0,240)] : []), ...(program?.grammar.filter(layer=>layer.supported===false).map(layer=>`未支持、未执行参考能力：${layer.id}/${layer.medium}。不以二维绘画替代实体动作。`) || []), ...(program?.sideRoles.filter(item=>!item.supported).map(item=>`未支持、未执行独立分侧：${item.side}，需要该侧母版与确认。`) || []), ...resource.checks.filter(check => /仍须|没有确认/u.test(check))],
      reviewQuestions: [`缩略图第一眼是否读到“${laceRole === 'primary' ? '完整鞋带的实体体量与原鞋体块反差' : mechanism.firstRead}”？`, `每项细节是否强化“${meaning}”，还是来自另一套无关主题？`, '换成另一双不同结构的鞋后是否仍可原封不动套用？若是，说明逐鞋适配仍不足。', '颜色、纹理、线条和鞋带是否分担同一主次？原材质和保护区是否仍真实？'],
      consistency: { valid: resource.valid && colorMeetsExplicitIntent(color, brief.intent), score: (resource.valid ? 40 : 0) + 15 + (colorCompatible ? 15 : 0) + 20, checks: [...resource.checks, '构图与工艺相容', '视觉形态由构图派生', colorCompatible ? '配色关系与构图相容' : '配色关系作为开放变体待人工核对'], conflicts: resource.conflicts, scope: 'plan-only' },
      scope: resolveIntentScope(brief.intent, brief.authorizedSurfaces),
      selected: { composition: composition.key, visualForm: form.key, craft: craft.key, color: `${color.sourceKey || color.name}:${color.relationKey || ''}`, focus: opportunity.key },
    };
    const panelMap=panelColorPlan(hypothesis);
    if(panelMap){hypothesis.panelColorPlan=panelMap;if(hypothesis.bodyPlan){hypothesis.bodyPlan={...hypothesis.bodyPlan,grouping:panelMap.name,executionKey:JSON.stringify({panelLayout:panelMap.layoutId,groups:panelMap.groups}),withoutLacesCheck:'原裁片整色、面积主次与现有结构即可成立，不要求新增图形或纹理。'};}}
    if (input.rulePolicy) {
      const conflicts = validateDesignRulePolicy({ closureSystem: brief.closureSystem, closureChanged: ['recolor','replace-gauge','front-back','double-existing'].includes(laceTreatment) && ['quicklace','dial'].includes(brief.closureSystem || '') }, input.rulePolicy);
      if (conflicts.length) throw new Error(conflicts.join('；'));
      hypothesis.consistency.checks.push('当前启用规则已在规划前解析；未知管理员原文仍需核对');
    }
    hypothesis.colorContext=originalColorContext(brief.originalAccents);
    return { style, supportingStyles, composition: executionComposition, opportunity: executionOpportunity, visualForm: executionForm, surfaceCraft: executionCraft, color, reference, laceTreatment, hypothesis };
  });
}

export function buildCoherentDesignCandidates(input:Parameters<typeof coherentDesignSteps>[0]){return runImmediately(coherentDesignSteps(input));}
export function buildCoherentDesignCandidatesAsync(input:Parameters<typeof coherentDesignSteps>[0]){return runCooperatively(coherentDesignSteps(input));}

export { laceDesignNeedPrompt };

export function designHypothesisPrompt(hypothesis: DesignHypothesis, byRegionOnly = false) {
  const partExecution=hypothesis.concreteSurfacePlan?.partExecution;
  const numbered= ['material-regions-v4137','position-materials-v4138','material-regions-v4139','position-materials-v4139','position-components-v4156'].includes(partExecution?.version||'');
  const namedRegions=partExecution?.materialTreatment?partExecution.regions.filter(region=>region.namedTreatment):[];
  const numberedExecution=Boolean(partExecution) && (byRegionOnly||namedRegions.length>0);
  const automaticRegions=numberedExecution?partExecution!.regions.filter(region=>!region.namedTreatment):[];
  const allNamed=namedRegions.length>0&&!automaticRegions.length;
  const suppressedMethods=new Set((hypothesis.originalComponentPlan?.partMethods||[])
    .filter(method=>isSupersededMaterialMethod(partExecution,method.layerId)).map(method=>method.layerId));
  const layers=hypothesis.layers?.filter(layer=>!suppressedMethods.has(layer.id));
  const dependencies=(layer:DesignLayer)=>layer.dependsOn.filter(id=>!suppressedMethods.has(id)).join('+');
  const automaticNumbers=(layerId:string)=>automaticRegions.filter(region=>region.layerIds.includes(layerId)).map(region=>'#'+region.number);
  const carrier=(layer:DesignLayer)=> {
    const numbers=automaticNumbers(layer.id);
    return numbers.length?numbers.join('/') : layer.resourceIds.join('+');
  };
  const numberedScope=numberedExecution?{automatic:automaticRegions.map(region=>region.number),suppressedMethods}:undefined;
  const primarySuppressed=Boolean(hypothesis.completion?.primary?.layerId&&suppressedMethods.has(hypothesis.completion.primary.layerId));
  const executionText = primarySuppressed
    ? 'DESIGN_COMPLETENESS_V1 image-review=pending；主设计按逐区任务与实际覆盖核对；留白按获准范围，逐处核对原鞋保真。'
    : hypothesis.executionPlan
    ? [designExecutionPrompt(hypothesis.executionPlan), ...(hypothesis.completion?.gaps.length ? [`局部限制=${hypothesis.completion.gaps.join('；')}`] : [])].join('\n')
    : hypothesis.completion ? designCompletenessPrompt(hypothesis.completion,true) : '';
  const text = (value: string, max = 420) => value.length <= max ? value : `${value.slice(0, max - 1)}…`;
  // A compiled graphic primary + completeness contract already owns the clear
  // main shape, scale and subordinate relationship; avoid a second generic copy.
  const compiledGraphic = hypothesis.completion?.valid && hypothesis.layers?.some(layer=>layer.role==='primary' && layer.medium==='surface' && ['pixel-figure-grammar','logo-symbol-focal'].includes(layer.formKey || '') && layer.instruction.includes('GRAPHIC_COMPOSITION_V1'));
  const imageContract = allNamed || hypothesis.wholeShoePlan || hypothesis.openStylePlan || hypothesis.referenceTransfer || compiledGraphic || lineDominantPlan(hypothesis, hypothesis.selected.composition) ? '' : nonLineImageContract(hypothesis);
  // Factor identical per-layer constraints once; preserve each layer's unique
  // grammar, semantic cue, resources and dependencies without tail truncation.
  const sharedLayerRules = [...new Set((layers || []).flatMap(layer =>
    layer.instruction.match(/色型只用本稿[^；。\n]*，区域明确颜色优先，原图不能确认材质或载体时该处保留原状，不移到保护区补画/gu) || []))];
  // Same automatic per-region duty is serialized once. Each layer retains its
  // unique action ID, numbered carriers, method and unabridged drawing task.
  const activeDuty='逐区材质、覆盖和局部要求独立；整鞋可辨；原结构或原色体量不得代替设计。';
  if(hypothesis.concreteSurfacePlan?.partExecution?.version==='numbered-actions-v4135'
    &&(hypothesis.layers||[]).some(layer=>layer.instruction.includes(activeDuty)))sharedLayerRules.push(activeDuty);
  const semanticBoundary='只调节已选层；原落位、主形、色组和材质许可不变。';
  if((layers || []).some(layer=>layer.instruction.includes(semanticBoundary))) sharedLayerRules.push(semanticBoundary);
  const layerInstruction = (instruction: string,id?:string) => {
    let value = sharedLayerRules.reduce((value, rule) => value.replaceAll(`；${rule}`, '').replaceAll(rule,''), instruction);
    // The new structural graphic plan owns placement and readable scale. Keep
    // the typed completeness record, but do not repeat its same duties in text.
    // Saved V4.59/60 cards lack graphicPlacement and remain unchanged.
    if (hypothesis.graphicPlacement && instruction.includes('STRUCTURE_GRAPHIC_V1')) {
      value = value.replace(`；${pixelPlacementRelation}`, '');
      const scale = hypothesis.completion?.primary?.scaleTask;
      if (scale) value = value.replace(`；DESIGN_COMPLETENESS_PRIMARY_V1：${scale}`, '');
    }
    const method=numbered?hypothesis.originalComponentPlan?.partMethods?.find(m=>m.layerId===id):undefined;
    if(method&&partExecution?.materialTreatment){
      const numbers=automaticNumbers(method.layerId);
      return method.shape?.startsWith('SUBJECT168:')
        ? `REGION_METHOD_V1 ${method.layerId}[${method.form}/${method.craft}]：主体对象与落位以逐区任务为准。`
        : `REGION_METHOD_V1 ${method.layerId}[${method.form}/${method.craft}]：${numbers.length?'构图只用于编号'+numbers.join('/')+'；':''}构图参考=${method.shape||method.form}。具体形状、覆盖与工艺以逐区任务为准。`;
    }
    return method?`REGION_METHOD_V1 ${method.layerId}[${method.form}/${method.craft}]：${value}`:value;
  };
  // The enclosing task card owns the complete palette. Keep its role priority
  // and carrier gate here, rather than restating the same color list per layer.
  const sharedExecutionRules=[...new Set(sharedLayerRules.map(rule=>rule.startsWith('色型只用本稿')
    ? '各层共用颜色合同，区域指定色优先；材质或载体不明处原样，不向保护区补画。' : rule))];
  const selectedGroups=byRegionOnly?undefined:hypothesis.surfaceParticipation?.groups.map(group=>group.label).join('、');
  const referenceScope=automaticRegions.length?'参考构图只服务编号'+automaticRegions.map(region=>'#'+region.number).join('/')+'。':'';
  const variant=hypothesis.referenceVariant;
  const program=hypothesis.referenceProgram;
  const manual=hypothesis.manualReferenceAdaptation;
  const manualTarget=manual ? [`手选参考=${manual.sourceId}；本鞋主区域=${manual.mainRegion}；${manual.direction==='exploration'?'取参考的主辅、留白和相近功能关系，本稿按独立色组和形状执行':manual.sourceMethodRetained?'相容的来源关系按本鞋实际载体重排':'本鞋可执行形态承接参考的配色关系'}。${allNamed?'各区明确形状及工艺由编号任务确定。':''}`] : [];
  const fHint=manual?.transferHint || (variant?.programIds.some(id=>id.startsWith('f-reference-')) ? sourceFacetText(variant.observedFacets.visual?.source_evidence) : '');
  if(fHint) manualTarget.push(`F来源观察：${fHint} 仅借鉴表现关系，按本稿逐区任务与材质权限转译；区域指定颜色、保护范围优先，不照搬参考鞋型或标识。`);
  if (program) return [
    'SHOE_HYPOTHESIS_V1',
    ...manualTarget,
    ...(hypothesis.wholeShoePlan ? [wholeShoeDesignPrompt(hypothesis.wholeShoePlan,numbered,numberedScope)] : []),
    ...(hypothesis.colorContext ? [hypothesis.colorContext] : []),
    ...(selectedGroups ? [`本稿必参与位置=${selectedGroups}；${selectedSurfaceParticipationSharedInstruction}`] : []),
    ...(executionText ? [executionText] : []),
    hypothesis.intentContract ? designIntentContractPrompt(hypothesis.intentContract) : `完整要求：${hypothesis.intent}`,
    ...(imageContract ? [`主画面执行：${imageContract}`] : []),
    ...(hypothesis.intentContract?.raw === hypothesis.intent ? [] : [`设计意义=${hypothesis.intent}。`]),
    ...(!allNamed&&!hypothesis.completion ? [`第一阅读=${hypothesis.firstRead}；原色职责见original层。`] : []),
    `执行层图：${layers?.map(layer => `${layer.id}[${layer.role}/${layer.medium}/${layer.formKey || ''}/${layer.craftKey || ''}]载体=${carrier(layer)}；依赖=${dependencies(layer)}；${layerInstruction(layer.instruction,layer.id)}`).join('\n')}`,
    ...(sharedExecutionRules.length ? [`各执行层共同约束：${sharedExecutionRules.join('；')}`] : []),
    manual&&!manual.sourceMethodRetained
      ? ''
      : allNamed
      ? `参考关系=${program.id}；源=${program.sourceIds.join('/')}${variant?'；单源变体='+variant.sourceId+'/'+variant.canonicalImageId:''}。只借用与本稿色组相容的色彩主次和留白；具体表现按各编号任务。`
      : referenceScope+referenceProgramText(program,!namedRegions.length&&(!hypothesis.wholeShoePlan || !program.id.startsWith('research-'))),
    ...(!allNamed&&variant ? [sourceVariantConstraints(variant)] : []),
    ...(hypothesis.structureSpace && !hypothesis.concreteSurfacePlan ? [structureSpacePrompt(hypothesis.structureSpace)] : []),
    ...(!allNamed&&!hypothesis.wholeShoePlan && hypothesis.bodyPlan ? hypothesis.structureSpace?.goal && hypothesis.structureSpace.goal!=='open' ? [spatialBodyPrompt(hypothesis.bodyPlan)] : [hypothesis.bodyPlan.instruction,hypothesis.bodyPlan.withoutLacesCheck] : []),
  ].join('\n');
  return [
    'SHOE_HYPOTHESIS_V1',
    ...manualTarget,
    ...(hypothesis.wholeShoePlan ? [wholeShoeDesignPrompt(hypothesis.wholeShoePlan,numbered,numberedScope)] : []),
    ...(hypothesis.colorContext ? [hypothesis.colorContext] : []),
    ...(selectedGroups ? [`本稿必参与位置=${selectedGroups}；${selectedSurfaceParticipationSharedInstruction}`] : []),
    ...(executionText ? [executionText] : []),
    ...(hypothesis.intentContract ? [designIntentContractPrompt(hypothesis.intentContract)] : []),
    ...(imageContract ? [`主画面执行：${imageContract}`] : []),
    ...(hypothesis.structureSpace && !hypothesis.concreteSurfacePlan ? [structureSpacePrompt(hypothesis.structureSpace)] : []),
    ...(!allNamed&&!hypothesis.wholeShoePlan && hypothesis.bodyPlan ? hypothesis.structureSpace?.goal && hypothesis.structureSpace.goal!=='open' ? [spatialBodyPrompt(hypothesis.bodyPlan)] : [hypothesis.bodyPlan.instruction,hypothesis.bodyPlan.withoutLacesCheck] : []),
    ...(hypothesis.intentContract?.raw !== hypothesis.intent || !hypothesis.completion ? [`逐鞋设计命题：${hypothesis.intentContract?.raw === hypothesis.intent ? '' : hypothesis.intent}${!hypothesis.completion ? `；${hypothesis.premise}` : ''}`] : []),
    ...(!namedRegions.length?[`统一形式关系：${hypothesis.formalStrategy}。${!hypothesis.completion ? `第一阅读=${hypothesis.firstRead}；` : ''}从属关系=${hypothesis.supportRole}`]:[]),
    ...(layers ? [`有依赖的表达层：${layers.map(layer => `${layer.id}[${layer.role}/${layer.medium}${layer.craftKey ? '/' + layer.craftKey : ''}]依赖${dependencies(layer) || '原图'}：${layerInstruction(layer.instruction,layer.id)}`).join('；')}。任何从属层不得另起主角或颜色，必要位置不适配则该处保留原状，不转到保护区补画。`] : []),
    ...(sharedExecutionRules.length ? [`各执行层共同约束：${sharedExecutionRules.join('；')}`] : []),
    ...(hypothesis.lace ? [`鞋带在命题中的职责：${hypothesis.lace.role}；${hypothesis.layers?.some(layer=>layer.medium==='physical-lace' && layer.instruction.includes(hypothesis.lace!.reason)) ? '' : `${hypothesis.lace.reason}；`}动作=${hypothesis.lace.treatment}，全程遵守独立实体与路径合同。`] : []),
    ...(hypothesis.paired ? [`左右脚能力边界：${hypothesis.paired.limitation}`] : []),
    `${hypothesis.layers?.some(layer=>layer.medium==='original' && layer.instruction.includes(hypothesis.originalBaseRole)) ? '' : `原鞋底色职责：${text(hypothesis.originalBaseRole)}。`}原有Logo、原设计与材料是资源和边界，不能被风格词或参考图覆盖。`,
    // Planning rationale remains in the saved hypothesis; selected composition,
    // shape, palette and craft already have their executable owners in the card.
    allNamed
      ? `来源=${hypothesis.sources.slice(0,3).map(source=>source.id+(source.canonicalImageId?'/'+source.canonicalImageId:'')).join('；')}。只借用相容的色彩主次和留白。`
      : `${referenceScope}案例只提供关系：${hypothesis.sources.slice(0, 3).map(source => `${source.id}${source.canonicalImageId ? '/' + source.canonicalImageId : ''} ${source.label}：${text(source.relationship, 140)}`).join('；')}。不迁移角色、字标、商标花纹、Logo衍生形或原参考的保护区改动。`,
    `条件核实：${hypothesis.assumptions.map(item => text(item, 130)).join('；')}。任何必要载体不成立时，不虚构结构；在已有授权面内保留同一设计意图并重新选择相容落位。`,
  ].join('\n');
}
