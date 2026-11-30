'use client';
import {reviewSelectedRegionImage,type RegionImageReview} from '@/lib/selected-region-review';
import {imageDimensions} from '@/lib/mask-png';
import {partMaskTransportMode,decodePartEditMask} from '@/lib/part-edit-mask';
import {DeferredDetails} from '@/components/deferred-details';
import {SneakerRulebookPanel} from '@/components/sneaker-rulebook-panel';
import {selectedSidewallExecutionPrompt} from '@/lib/selected-surface-participation';
import {lockedLiveRuleReferences} from '@/lib/sneaker-rulebook';
import {ORIGINAL_PART_RESTORE_FORMAT,AUTOMATIC_PROTECTED_RESTORE_SIZE,prepareMeasuredProtectedRestore,compositeMeasuredProtectedRestore,protectedRestoreBase,protectedRestoreOriginal,reportProtectedRestore,getProtectedRestoreNotice,PROTECTED_RESTORE_RULE_TEXT} from '@/lib/protected-restore';
import {ProtectedRestoreStatus} from '@/components/protected-restore-status';
import {compilePanelAccentsBatch,isPanelAccentPlan} from '@/lib/panel-color-accent';
import {isPanelColorProgram,isPanelColorPlan} from '@/lib/structural-panel-color';
import {isVisualExecutionDetail} from '../lib/visual-execution-detail';
import {compileWholeShoeDesign,isWholeShoeDesignPlan} from '@/lib/whole-shoe-design';
import {laceMaterialActionIssue,laceMaterialPolicyLabel,laceTreatmentLabels,fixedLaceMaterialContext,laceSettingsHelp} from '@/lib/d-lace-evidence';
import {executedMethodDna,selectedMethodLabel,type ExecutedMethodDna} from '@/lib/executed-method-dna';
import {researchDnaPrograms,researchDnaProgramLabel,researchDnaCapabilities} from '@/lib/research-dna';

import {openStyleIntentText,replaceOpenStyleIntentText} from '@/lib/open-style-plan';
import {DESIGN_REQUEST_REVISION,ORIGINAL_ONLY_MASTER_REVISION,RELATIONSHIP_ONLY_REFERENCE_POLICY,VISUAL_REFERENCE_POLICY,referenceChoice,referenceIntentText,replaceReferenceChoice,visualReferenceSources,selectedReferencePalette,visualReferenceFields,newMasterSourceFields,validateOriginalOnlyMasterInput,visualReferenceInstruction} from '@/lib/visual-reference-policy';
import {SINGLE_REGION_AUTHORITY_REVISION} from '@/lib/design-request-revision';
import {VisualReferencePicker} from '@/components/visual-reference-picker';
import {DesignDnaMethodPicker} from '@/components/design-dna-method-picker';
import {compileOriginalLaceMethod} from '@/lib/original-lace-method';
import {ORIGINAL_LACE_SOURCES} from '@/lib/original-lace-data';
import {imageRequestQueue} from '@/lib/image-request-queue';
import {parseRegionDesignIntent} from '@/lib/region-design-intent';
import {scopeGraphicContinuation} from '@/lib/region-material-treatment';
import { prepareReferenceImagePlan, prepareSelectedReferenceImagePlan, preparedReferenceFile, validateReferenceImagePlan, type ReferenceImagePlan } from '@/lib/reference-image-plan';
import {compileReferenceTransfer} from '@/lib/reference-transfer-plan';
import { materialDesignContract } from '@/lib/material-design-contract';
import { RelayDiagnostics } from '@/components/relay-diagnostics';
import { emptyRelay, readRelayProfiles, serializeRelayProfiles, type RelaySlot } from '@/lib/relay-profiles';
import { classifyGenerationFailure, failureKindLabel, generationFailureGuidance, imagePlaceholder, isTransientRelayFailure, RelayGenerationError, type GenerationFailureKind } from '@/lib/generation-failure';
import { hasRevisedMaster, masterRevisionOf, revisionSurfaceState, viewMasterDesignFields, revisionMaterialRequestFields } from '@/lib/revised-master-authority';
import { designExpressionSummary } from '@/lib/design-presentation';
import { createAutomaticMixPicker, resolveExplicitLaceOnlyAction, type AutomaticDesignMix, type AutomaticMixHistory } from '@/lib/automatic-design-mix';
import {validLaceZones, type LaceEntityPlan, type LaceZonePlan} from '@/lib/lace-entity-plan';
import type { LaceDesignNeed } from '@/lib/lace-design-need';

import { OriginalDetailReviewDialog, type DetailReviewInput } from '@/components/original-detail-review';
import { detailEvidenceHash, reviewDisposition, reviewRepairInstruction, type OriginalDetailReview } from '@/lib/original-detail-review';
import { prepareOriginalDetailEvidence } from '@/lib/original-detail-evidence';
import { prepareLaceMethodGuide } from '@/lib/lace-method-guide';
import { APPROVED_LACE_PHOTO_URL } from '@/lib/lace-photo-reference';

import { safeDesignName } from '@/lib/design-export';

import { useEffect, useRef, useState, useMemo } from 'react';
import {readWorkspace,readOtherWorkspaces,writeWorkspace,forgetWorkspaceWriter} from '@/lib/workspace-storage';
import {capturePageLeftImages,savePageLeftImages,clearSavedPageLeftImages,leftExportFolderName,pageLeftExportBlockReason,type DirectoryPickerWindow,type PendingPageLeftExport} from '@/lib/page-left-export';
import {WorkspaceTransferDialog} from '@/components/workspace-transfer-dialog';
import {mergeTransferredWorkspace,type TransferWorkspace} from '@/lib/workspace-transfer';
import {newLibraryReadState,readLibrary} from '@/lib/library-refresh';
import {designPage,locateDesign} from '@/lib/draft-pagination';
import {DesignThumbnail} from '@/components/design-thumbnail';
import {
  BookOpen,
  Check,
  CheckCircle2,
  Database,
  Download,
  Eye,
  EyeOff,
  FileImage,
  FolderDown,
  ImagePlus,
  LoaderCircle,
  LogOut,
  Maximize2,
  MessageSquareText,
  Pause,
  Play,
  Plus,
  Settings2,
  ShieldCheck,
  Sparkles,
  Square,
  Trash2,
  UploadCloud,
  UserRoundCheck,
  Users,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { zipSync } from 'fflate';
import { DesignLibrary } from '@/components/design-library';
import { makeProductionPlan, suedeRule, type ProductionPlan } from '@/lib/design-direction';
import {
  InternalAccessGate,
  UserManagementDialog,
  logoutInternalAccount,
  type AccountInfo,
} from '@/components/internal-access';
import type { LibraryEntry } from '@/lib/library-db';
import { analysisSha256, parseShoePhotoAnalysis, type ShoePhotoAnalysis } from '@/lib/shoe-photo-analysis';
import { uploadLibraryPhotos, analyzeLibraryPhotos, analyzeTargetShoeStructure, readJsonResponse } from '@/lib/library-client';
import { targetShoeStructureEvidence, type PhotoGroupSignal } from '@/lib/design-dna';
import { originalViews, finishedViews, validOriginalSet, validMasterOriginalSet, uploadedViewId, snapshotOriginals, snapshotMasterOriginals, fiveViewOriginalsNotice, supplementMasterOriginals, planDesignImages, planBatchUploads, boundaryNotice, VIEW_CONTRACT_VERSION, draftViewLabels, isCurrentDraft, canUpgradeFiveViewDraft, resetBoundaryChecks, leftInnerNeedsRendering, innerSourceKey, innerAuthorityRevisionCurrent, readyInnerDesign, viewSourcesStillCurrent, settleViewRun, revisionSourcesStillCurrent, buildRevisionInstruction, type BoundaryCheck, type OriginalViewId, type OriginalPhoto } from '@/lib/design-views';
import { compareSilhouettes, foregroundSilhouette } from '@/lib/design-geometry';
import { designStyleThemes, buildBatchStylePlan, buildBatchSupportingStylePlan, decideOptionalStyleSymbol, designCreationMode, pickDesignEmergenceAxis, pickOptionalGothicMotif, styleCombinationKey, styleExpressionDna, type DesignStyleTheme } from '@/lib/design-style-themes';
import { resolveDesignRulePolicy, assertDesignRuleRequest } from '@/lib/design-rule-policy';
import { parseDesignIntentContract } from '@/lib/design-intent-contract';
import { yieldToInterface } from '@/lib/cooperative-work';
import { buildBatchColorPlan, buildBatchColorPlanAsync, colorDnaLibrary, paletteFingerprint, colorChromaticFamilyCount, colorDnaFamilyKey, colorRelationFamilies, compactColorDnaPrompt, type ColorDna, type PaletteEvidence, type ShoeBaseTone } from '@/lib/color-dna';
import { designCompositionIdentities, buildBatchCompositionPlan, buildBatchReferencePlan, compositionMakingTranslation, referenceLedComposition, referenceSemanticKey, styleMeaningCompositionKeys, type DesignCompositionIdentity, type OptionalSidewallLogoRelation } from '@/lib/design-randomization';
import { designNameColours, executedDesignNameMotifs, explicitDesignName } from '@/lib/design-name-evidence';
import { LogoReferencePicker } from '@/components/logo-reference-picker';
import {MATERIAL_LEARNING_EVENT,readSamples,mergeMaterialLearningSamples,previewMaterialLearningSamples,type MaterialLearningSample} from '@/lib/material-learning-store';
import {CONFIRMED_SHOE_REGIONS_EVENT,readConfirmedShoeRegions,mergeConfirmedShoeRegions,previewConfirmedShoeRegions,type ConfirmedShoeRegions} from '@/lib/confirmed-shoe-regions-store';
import {ManualShoePartPicker} from '@/components/manual-shoe-part-picker';
import {assertManualPartSource,freezeManualPartMap,selectedPartMask,manualPartSelection,manualPartMaterialScope,manualPartColorIntent,PART_MATERIALS,manualPartExecutionIssues,drawnRegionCount,manualPartDetailGuide,withManualPartEvidence,parseManualPartMap,type ManualPartMap} from '@/lib/manual-shoe-parts';
import {PositionMaterialPicker} from '@/components/position-material-picker';
import {designScopeChoice,changeDesignScope,activeManualPartMap,freezePositionSelection,positionMaterialScope,positionDesignSurfaces,positionDesignMaterials,positionColorIntent,semanticPositionPlanningIntent,designInputCount,positionPlanRequestFields,type PositionSelection} from '@/lib/position-design';
import {compileConcreteSurfaceExecution,sourceExecutionFor} from '@/lib/concrete-surface-execution';
import { assertLogoPlanSource, logoPlanRequestFields, parseOriginalLogoPlan, type OriginalLogoPlan } from '@/lib/shoe-logo-plan';
import { buildDesignNaming, buildDistinctDesignName } from '@/lib/design-naming';
import { normalizeNameHistory, mergeNameHistory } from '@/lib/design-name-history';
import { constructionCraftBrief } from '@/lib/construction-craft';
import { sampleOriginalAccents, type OriginalColorAccent } from '@/lib/original-color-context';
import { buildBatchShoeOpportunityPlan, defaultDesignSurfaceIds, designSurfaceCatalog, type DesignSurfaceId, type ShoeDesignOpportunity } from '@/lib/shoe-design-opportunity';
import { executedExpressionFamily } from '@/lib/design-expression-supply';
import { primaryDesignCoreKey, primaryVisualFamilyKey, surfaceLayerExecutionKey, classifyCreativeFreedom, creativeCreationTrack, creativeFreedomPrompt, selectDesignGenomeCandidates, type CreativeFreedom, type DesignGenomeCandidate } from '@/lib/design-genome';
import { isExecutedComicHandDrawn } from '@/lib/comic-line-expression';
import { explicitLineMainRequest, lineDominantPlan } from '@/lib/design-visual-strategy';
import { designChangeSignature, designChangeSimilarity, isRepeatedThumbnailComposition, type DesignChangeSignature } from '@/lib/design-image-review';
import { surfaceCraftLanguages, buildBatchSurfaceCraftPlan, surfaceCraftPrompt, type SurfaceCraftLanguage } from '@/lib/surface-craft-language';
import { visualFormDnaLibrary, buildBatchVisualFormPlan, visualFormPrompt, type VisualFormDna } from '@/lib/visual-form-dna';
const referenceProgramsData = {"schemaVersion":"","buildStage":"","generatedAt":"","programs":[],"grammarCapabilities":{},"sourceMapping":[],"completeSourceCoverage":false,"sourceCoverageCount":0,"distinctSourceImageCount":0,"programCount":0,"programsAreNotSourceTemplates":false,"semanticCapabilityComplete":false,"implementationVerificationPending":false,"policy":{"noFrequencyWeights":false,"sourceColorNamesAreEvidenceNotMandatoryPalette":false,"observedFactsVsTransferInferenceSeparate":false,"coverageAllowedDescribesExtentBaseRoleDescribesVisibleOriginalColor":false,"unsupportedRelationsMustNotBeSilentlyDeleted":false,"physicalLayersNeedIndependentActionContract":false,"unknownKeyFailsClosed":false,"sourceIdNeverProvesExecution":false,"actualImageValidation":false},"schemaNotes":{"grammarCapabilities":"","carrierRoles":"","sourceBindings":"","optional":"","unsupported":"","variantEvidence":"","primaryRoleCompatibility":"","programBindings":""},"dataFrozenAt":"","remainingVariantChecks":[]} as unknown as {"schemaVersion":string;"buildStage":string;"generatedAt":string;"programs":({"id":string;"sourceIds":(string)[];"mechanismKeys":(string)[];"grammar":({"id":string;"key":string;"role":string;"dependsOn":any[];"instruction":string;"medium":string;"supported":boolean;"optional":boolean;"requiredWhen":any[];"carrierRoles":(string)[]} | {"id":string;"key":string;"role":string;"dependsOn":(string)[];"instruction":string;"medium":string;"supported":boolean;"optional":boolean;"requiredWhen":any[];"carrierRoles":(string)[]})[];"palette":{"relationKeys":(string)[];"spatialRoles":({"region":string;"role":string;"instruction":string})[];"instruction":string};"coverage":{"allowed":(string)[];"sourceObserved":string;"baseRole":string};"density":{"kind":string;"instruction":string};"closure":{"role":string;"compatibleActions":(string)[];"instruction":string};"carrierConditions":(string)[];"sideRoles":any[];"unknowns":any[];"exclusions":(string)[];"evidence":{"observed":string;"interpretation":string;"sourceRefs":({"sourceId":string;"canonicalImageId":string;"sha256":string;"libraryFileId":string})[];"notMarketProof":boolean;"visualEvidenceAttribution":string};"capabilityStatus":string;"schemaVersion":string;"selectable":boolean;"compiledExecutionVerified":boolean;"unsupportedRelations":any[];"activationPolicy":string;"sourceBindings":({"sourceId":string;"canonicalImageId":string;"mappingIndex":number;"selectionRule":string;"primaryRoleCompatibilityReview":string})[];"programKind":string})[];"grammarCapabilities":Record<string, any>;"sourceMapping":({"sourceId":string;"canonicalImageId":string;"sha256":string;"libraryFileId":string;"programIds":(string)[];"observedFacets":{"base_and_palette_roles":{"source_evidence":{"base":string;"field":string;"accent":string;"coverage":string};"source_locator":string;"runtime_summary_status":string;"selection_status":string;"image_execution_status":string;"prompt_status":string};"placement_area_and_face_roles":{"source_evidence":{"grouping":string;"direction":string;"negative_space":string;"medial_lateral":string;"heel_closure":string};"source_locator":string;"runtime_summary_status":string;"selection_status":string;"image_execution_status":string;"prompt_status":string};"rendering_grammar":{"source_evidence":{"method":string;"scale":string;"density":string};"source_locator":string;"runtime_summary_status":string;"selection_status":string;"image_execution_status":string;"prompt_status":string};"material_lace_interaction":{"source_evidence":{"translatable":string;"order":string;"unknowns":string;"tests":string};"source_locator":string;"runtime_summary_status":string;"selection_status":string;"image_execution_status":string;"prompt_status":string}};"fit":string;"notCompleteCaseReproduction":boolean;"sourceSpecificExclusions":{"case_specific":{"baseline":string;"case_specific":string};"global":(string)[]};"sourceUnknowns":{"explicit_production_and_ip_unknowns":any;"verbatim_notes":any;"evidence_confidence":{"confirmed":string;"likely":string;"unknown":string}};"currentExecutionGaps":string;"registryPointer":string;"sourceFrequencyWeight":any;"observedVariantFacts":{"originalResources":{"silhouette":string;"panels":string;"base_color":string;"material_as_visible":string;"branding":string;"sole":string};"visibleChanges":(string)[];"evidenceType":string};"analystVariantRelations":{"structuredLayerNotes":{"hierarchy":{"first_read":string;"second_read":string};"composition":{"grouping":string;"direction":string;"negative_space":string;"medial_lateral":string;"heel_closure":string};"palette_roles":{"base":string;"field":string;"accent":string;"coverage":string};"formal_grammar":{"method":string;"scale":string;"density":string}};"verbatimLayerNotes":any;"transferRelation":{"rule":string;"shoe_dependency":string;"platform_change":string};"counterexample":{"reference_failure_seen":boolean;"theoretical_failure_mode":string};"status":string};"observedFacetsAreAnalystSynthesis":boolean;"actualReviewedViews":(string)[];"programBindings":({"programId":string;"roleOverrides":{"physical-color-carrier":string;"surface-color-response":string};"closureRole":string;"evidence":string;"grammarOverrides":{"surface-color-response":{"key":string;"instruction":string};"physical-color-carrier":{"key":string;"instruction":string}};"bindingEvidenceType":string})[]} | {"sourceId":string;"canonicalImageId":string;"sha256":string;"libraryFileId":string;"programIds":(string)[];"observedFacets":{"base_and_palette_roles":{"source_evidence":{"base":string;"structure":string;"accent":string;"coverage":string};"source_locator":string;"runtime_summary_status":string;"selection_status":string;"image_execution_status":string;"prompt_status":string};"placement_area_and_face_roles":{"source_evidence":{"grouping":string;"direction":string;"negative_space":string;"medial_lateral":string};"source_locator":string;"runtime_summary_status":string;"selection_status":string;"image_execution_status":string;"prompt_status":string};"rendering_grammar":{"source_evidence":{"method":string;"line_logic":string;"material_relation":string};"source_locator":string;"runtime_summary_status":string;"selection_status":string;"image_execution_status":string;"prompt_status":string};"material_lace_interaction":{"source_evidence":{"translatable":string;"order":string;"unknowns":string;"tests":string};"source_locator":string;"runtime_summary_status":string;"selection_status":string;"image_execution_status":string;"prompt_status":string}};"fit":string;"notCompleteCaseReproduction":boolean;"sourceSpecificExclusions":{"case_specific":{"baseline":string;"case_specific":string};"global":(string)[]};"sourceUnknowns":{"explicit_production_and_ip_unknowns":any;"verbatim_notes":any;"evidence_confidence":{"confirmed":string;"likely":string;"unknown":string}};"currentExecutionGaps":string;"registryPointer":string;"sourceFrequencyWeight":any;"observedVariantFacts":{"originalResources":{"silhouette":string;"panels":string;"base_color":string;"material_as_visible":string;"branding":string;"sole":string};"visibleChanges":(string)[];"evidenceType":string};"analystVariantRelations":{"structuredLayerNotes":{"hierarchy":{"first_read":string;"second_read":string};"composition":{"grouping":string;"direction":string;"negative_space":string;"medial_lateral":string};"palette_roles":{"base":string;"structure":string;"accent":string;"coverage":string};"formal_grammar":{"method":string;"line_logic":string;"material_relation":string}};"verbatimLayerNotes":any;"transferRelation":{"rule":string;"shoe_dependency":string;"platform_change":string};"counterexample":{"reference_failure_seen":boolean;"theoretical_failure_mode":string};"status":string};"observedFacetsAreAnalystSynthesis":boolean;"actualReviewedViews":(string)[];"programBindings":any[]})[];"completeSourceCoverage":boolean;"sourceCoverageCount":number;"distinctSourceImageCount":number;"programCount":number;"programsAreNotSourceTemplates":boolean;"semanticCapabilityComplete":boolean;"implementationVerificationPending":boolean;"policy":{"noFrequencyWeights":boolean;"sourceColorNamesAreEvidenceNotMandatoryPalette":boolean;"observedFactsVsTransferInferenceSeparate":boolean;"coverageAllowedDescribesExtentBaseRoleDescribesVisibleOriginalColor":boolean;"unsupportedRelationsMustNotBeSilentlyDeleted":boolean;"physicalLayersNeedIndependentActionContract":boolean;"unknownKeyFailsClosed":boolean;"sourceIdNeverProvesExecution":boolean;"actualImageValidation":boolean};"schemaNotes":{"grammarCapabilities":string;"carrierRoles":string;"sourceBindings":string;"optional":string;"unsupported":string;"variantEvidence":string;"primaryRoleCompatibility":string;"programBindings":string};"dataFrozenAt":string;"remainingVariantChecks":(string)[]};
import type { ReferenceDesignProgram, GrammarCapability, SourceRelationVariant } from '@/lib/design-reference-program';
const referenceRelationshipsV420 = {"schemaVersion":"","sourceRegistry":"","sourceScope":"","representativeSourceCount":0,"evidenceMeaning":"","usageConstraints":[],"relationships":[]} as unknown as {"schemaVersion":string;"sourceRegistry":string;"sourceScope":string;"representativeSourceCount":number;"evidenceMeaning":string;"usageConstraints":(string)[];"relationships":({"id":string;"label":string;"evidence":string;"canonicalImageId":string;"sha256":string;"libraryFileId":string;"reviewedViews":(string)[];"observed":string;"interpretation":string;"relationship":string;"unknowns":(string)[];"mechanismKeys":(string)[]})[]};
import type { DesignPriority } from '@/lib/design-body-plan';
import type { LaceAttachmentContract } from '@/lib/lace-design';
import { EMPTY_STRUCTURE_PROFILE, STRUCTURE_FAMILY_OPTIONS, SPATIAL_GOAL_OPTIONS, parseStructureProfile, parseSpatialGoal, type StructureProfile, type SpatialGoal, type StructureFamilyId } from '@/lib/structure-space-plan';
import { resolveIntentScope, buildShoeDesignBrief, buildCoherentDesignCandidates, buildCoherentDesignCandidatesAsync, designHypothesisPrompt, type DesignHypothesis, type RelationshipSource } from '@/lib/design-hypothesis';
import { compileDesignExecutionPlan, isDesignExecutionPlan } from '@/lib/design-execution-plan';
import { compilePixelSubjects, compileIllustratedSubjects } from '@/lib/pixel-subject-plan';
import { compileSurfaceGraphicComposition } from '@/lib/surface-graphic-composition';
import { compileOriginalComponentPlan } from '@/lib/original-component-plan';
import {materialColorActionLines} from '@/lib/material-design-contract';
import { appendImageEditFidelity } from '@/lib/image-edit-fidelity';
import { conflictsWithOriginalLogo, replacesOriginalLogo } from '@/lib/new-master-surface-policy';
import { laceTreatmentChangesSurface, laceTreatmentPrompt, migrateLaceTreatment, hasLaceTransfer, instructionChangesLacing, type LaceTreatment } from '@/lib/lace-design';

type Upload = { file: File; url: string; name: string; viewId?: OriginalViewId; assignedBy?: 'name' | 'order' | 'manual' };
type Status = 'waiting' | 'generating' | 'ready' | 'error';
type RunState = 'idle' | 'running' | 'paused' | 'ended';
type LiveUpdateMode = 'rule' | 'paired' | 'design_only';
type InnerDesignMode = 'mirror_outer' | 'end_wrap_only';
type LogoTreatment = 'original' | 'recolor' | 'promote' | 'echo';
type InnerTreatment = 'none' | InnerDesignMode;
type RevisionSnapshot = { imageUrl: string; instruction: string; createdAt: string; restoreVersion?:string; laceEdited?: boolean; revised?: boolean; revisionDesignSurfaceIds?: string[]; revisionScopeStatus?: 'recorded-edits' | 'legacy-review-required' };
type Draft = {
  executedDesignDna?: ExecutedMethodDna;
  id: string;
  name: string;
  generationTheme?: string;
  dna: string;
  fingerprint: string;
  diversityKey?: string;
  regionImageReview?: RegionImageReview;
  thumbnailReview?: { status: 'distinct' | 'similar' | 'unchecked'; matchedName?: string };
  designStyle?: string;
  primaryStyle?: string;
  supportingStyles?: string[];
  designPalette?: string;
  designComposition?: string;
  designFocus?: string;
  completionFocus?: string;
  focusKey?: string;
  visualFormKey?: string;
  visualFormName?: string;
  sidewallScale?: ShoeDesignOpportunity['sidewallScale'];
  colorSourceKey?: string;
  paletteContract?: ColorDna;
  targetOriginalHash?: string;
  colorFamilyKey?: string;
  colorRelationKey?: string;
  compositionKey?: string;
  referenceKey?: string;
  referenceImageKey?: string;
  referenceImagePlan?: ReferenceImagePlan;
  referenceInputPolicy?: 'relationship-only-v482'|'visual-reference-v4139';
  styleDirective?: string;
  designHypothesis?: DesignHypothesis;
  shoeAnalysis?: ShoePhotoAnalysis;
  laceAttachment?: LaceAttachmentContract;
  automaticMix?: AutomaticDesignMix;
  laceDesignNeed?: LaceDesignNeed;
  laceEntityPlan?: LaceEntityPlan;
  clientBuild?: string;
  laceMaterialSelections?: string[];
  materialDirective?: string;
  nonce: string;
  batch: number;
  status: Status;
  imageUrl?: string;
  leftOuterDownload?:{savedAt:string;folderName:string;files:{name:string;bytes:number;sha256:string}[]};
  protectedRestoreAttempt?: { imageUrl:string; sourceImage:string; sourceRevision:number; format:string; createdAt:string; status:'returned'|'applied'|'rejected'|'unchanged'; reason?:string };
  views: Array<string | undefined>;
  viewStatus: Array<Status>;
  viewFailureMessages?: Array<string | undefined>;
  viewVersion?: string;
  boundaryChecks?: BoundaryCheck[];
  originalDetailReviews?: Array<OriginalDetailReview | undefined>;
  leftInnerMode?: 'original' | 'generated';
  innerDesignSourceKey?: string;
  innerDesignMode?: InnerDesignMode;
  logoTreatment?: LogoTreatment;
  originalPartMap?: ManualPartMap;
  positionSelection?:PositionSelection;
  originalLogoPlan?: OriginalLogoPlan;
  laceTreatment?: LaceTreatment;
  laceEdited?: boolean;
  innerTreatment?: InnerTreatment;
  designSurfaceIds?: DesignSurfaceId[];
  revised?: boolean;
  masterRevision?: number;
  revisionDesignSurfaceIds?: string[];
  revisionScopeStatus?: 'recorded-edits' | 'legacy-review-required';
  revisionHistory?: RevisionSnapshot[];
  designDna?: LibraryEntry['designDna'];
  sourceDnaIds?: string[];
  productionPlan?: ProductionPlan;
  failureKind?: GenerationFailureKind;
  failureMessage?: string;
  // In-memory original evidence is fixed per design; never borrow later uploads.
  originals?: OriginalPhoto<File>[];
};
function draftInnerPolicy(draft: Pick<Draft, 'innerDesignMode' | 'innerTreatment'>) {
  return draft.innerDesignMode === 'mirror_outer' ? 'mirror_outer' : draft.innerTreatment === 'none' ? 'none' : 'end_wrap_only';
}

function invalidateOriginalDetailReviews(previous: Draft, next: Draft): Draft {
  const masterChanged = masterRevisionOf(previous) !== masterRevisionOf(next) || previous.imageUrl !== next.imageUrl || previous.views[0] !== next.views[0] || previous.viewStatus[0] !== 'generating' && next.viewStatus[0] === 'generating';
  const innerChanged = previous.views[1] !== next.views[1] || previous.viewStatus[1] !== 'generating' && next.viewStatus[1] === 'generating';
  const policyChanged = draftInnerPolicy(previous) !== draftInnerPolicy(next) || previous.viewVersion !== next.viewVersion;
  const originalChanged = (index: number) => previous.originals?.find(photo => photo.viewId === finishedViews[index].id)?.file !== next.originals?.find(photo => photo.viewId === finishedViews[index].id)?.file;
  const sourceChanged = masterChanged || originalChanged(0) || originalChanged(1) || policyChanged;
  const invalid = finishedViews.map((_, index) => sourceChanged || index >= 1 && innerChanged || previous.views[index] !== next.views[index] || previous.viewStatus[index] !== 'generating' && next.viewStatus[index] === 'generating' || originalChanged(index));
  if (!invalid.some(Boolean)) return next;
  return { ...next,
    regionImageReview: (masterChanged||originalChanged(0))&&next.regionImageReview===previous.regionImageReview?undefined:next.regionImageReview,
    originalDetailReviews: finishedViews.map((_, index) => invalid[index] ? undefined : next.originalDetailReviews?.[index]),
    boundaryChecks: finishedViews.map((_, index) => invalid[index] ? 'pending' : next.boundaryChecks?.[index] || 'pending'),
  };
}
async function detailImageBlob(image: string) {
  const response = await fetch(image);
  if (!response.ok) throw new Error('无法读取当前图片，细节核对保持未完成。');
  return response.blob();
}
async function draftDetailReviewBinding(draft: Draft, index: number) {
  const target = finishedViews[index].id;
  const original = draft.originals?.find(photo => photo.viewId === target)?.file;
  const result = draft.views[index];
  if (!original || !result || draft.viewStatus[index] !== 'ready') throw new Error('该角度缺少可读原图或生成尚未完成，不能核对。');
  const [originalHash, resultHash, masterHash, innerHash, originalMasterHash, originalInnerHash] = await Promise.all([
    detailEvidenceHash(original), detailImageBlob(result).then(detailEvidenceHash),
    draft.imageUrl ? detailImageBlob(draft.imageUrl).then(detailEvidenceHash) : Promise.resolve('missing'),
    index >= 2 && draft.views[1] ? detailImageBlob(draft.views[1]).then(detailEvidenceHash) : Promise.resolve('not-applicable'),
    draft.originals?.find(photo => photo.viewId === 'left_outer')?.file ? detailEvidenceHash(draft.originals.find(photo => photo.viewId === 'left_outer')!.file) : Promise.resolve('missing'),
    index >= 1 && draft.originals?.find(photo => photo.viewId === 'left_inner')?.file ? detailEvidenceHash(draft.originals.find(photo => photo.viewId === 'left_inner')!.file) : Promise.resolve('not-applicable'),
  ]);
  return { protocol: VIEW_CONTRACT_VERSION, target, originalHash, resultHash,
    authorityKey: JSON.stringify({ masterHash, innerHash, originalMasterHash, originalInnerHash, policy: draftInnerPolicy(draft), protocol: draft.viewVersion, revision: masterRevisionOf(draft) }),
  };
}
function detailGateSnapshotCurrent(snapshot: Draft, current: Draft | undefined) {
  return Boolean(current && current.imageUrl === snapshot.imageUrl && current.views[1] === snapshot.views[1]
    && masterRevisionOf(current) === masterRevisionOf(snapshot)
    && current.viewVersion === snapshot.viewVersion && draftInnerPolicy(current) === draftInnerPolicy(snapshot)
    && [0, 1].every(index => current.viewStatus[index] === snapshot.viewStatus[index]
      && current.boundaryChecks?.[index] === snapshot.boundaryChecks?.[index]
      && current.originalDetailReviews?.[index] === snapshot.originalDetailReviews?.[index]
      && current.originals?.find(photo => photo.viewId === finishedViews[index].id)?.file === snapshot.originals?.find(photo => photo.viewId === finishedViews[index].id)?.file));
}
function hasRecordedDetailReview(draft: Draft, index: number) {
  const review = draft.originalDetailReviews?.[index];
  if (!review || review.protocol !== VIEW_CONTRACT_VERSION || draft.viewVersion !== VIEW_CONTRACT_VERSION || index > 0 && !innerAuthorityRevisionCurrent(draft.innerDesignSourceKey, masterRevisionOf(draft))) return false;
  try { return JSON.parse(review.authorityKey).revision === masterRevisionOf(draft); } catch { return false; }
}
async function upstreamOriginalDetailGate(draft: Draft, currentDraft?: () => Draft | undefined): Promise<string | undefined> {
  for (const index of [0, 1]) {
    const label = finishedViews[index].label;
    if (draft.viewStatus[index] !== 'ready') return `${label}尚未完成`;
    if (draft.boundaryChecks?.[index] === 'failed') return `${label}已明确标记细节不一致`;
    // A missing or uncertain human review is not a generation failure. Old drafts
    // have no review record; they may continue, while their images stay unverified.
    if (!draft.originalDetailReviews?.[index]) continue;
    try {
      const binding = await draftDetailReviewBinding(draft, index);
      if (currentDraft && !detailGateSnapshotCurrent(draft, currentDraft())) return '来源或细节核对记录已经变化';
      const verdict = reviewDisposition(draft.originalDetailReviews?.[index], binding);
      if (verdict === 'failed') return `${label}存在已记录、尚未修复的细节错误`;
    } catch { return `${label}的原图或结果无法读取，无法确认已有问题是否修复`; }
  }
}

type RecoveryWorkspace = {
  materialLearningSamples?:MaterialLearningSample[];
  confirmedShoeRegions?:ConfirmedShoeRegions[];
  originalPartMap?: unknown;
  originalLogoPlan?: unknown;
  shoeAnalysis?: ShoePhotoAnalysis;
  version: 1 | 2 | 3;
  designNameHistory?: unknown;
  savedAt: string;
  drafts: Draft[];
  uploads: Array<Omit<Upload, 'url'> | undefined>;
  selectedMaterials: string[];
  selectedDesignSurfaces?: DesignSurfaceId[];
  logoTreatment?: LogoTreatment;
  laceTreatment?: LaceTreatment;
  innerTreatment?: InnerTreatment;
  designIntent?: string;
  designPriority?: DesignPriority;
  closureSystem?: 'ordinary'|'quicklace'|'dial'|'none'|'unknown';
  laceZones?:LaceZonePlan;
  structureProfile?: StructureProfile;
  spatialGoal?: SpatialGoal;
  batch: number;
  amount: number;
  activeId: string;
};
function providedViewIndexes(draft?: Pick<Draft, 'originals' | 'viewVersion'>) {
  if (!draft || !draft.originals || !canUpgradeFiveViewDraft(draft.viewVersion, draft.originals)) return finishedViews.map((_, index) => index);
  const ids = new Set(draft.originals.map(photo => photo.viewId));
  return finishedViews.flatMap((view, index) => ids.has(view.originalId) ? [index] : []);
}
async function recordDiversityUsage(entries: Array<{ dimension: string; key?: string }>) {
  const valid = entries.filter((item): item is { dimension: string; key: string } => Boolean(item.key));
  if (!valid.length) return;
  await fetch('/api/diversity', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ entries: valid }),
  }).catch(() => undefined);
}

async function readRecoveryWorkspace(userId: string) { return await readWorkspace(userId) as RecoveryWorkspace | undefined; }
async function readOtherRecoveryWorkspaces(userId: string) { return await readOtherWorkspaces(userId) as Array<{storageKey:string;workspace:RecoveryWorkspace}>; }
async function writeRecoveryWorkspace(userId: string, workspace: RecoveryWorkspace) { await writeWorkspace(userId, workspace); }

type MaterialSystem = {
  id: string;
  name: string;
  examples: string;
  traits: string;
  designLogic: string;
};
type MaterialPresentation = {
  group: 'soft' | 'panel' | 'special' | 'structure' | 'mixed' | 'custom';
  label: string;
  recognition: string;
  action: string;
};
const designSurfaceGroups: readonly {
  id: string;
  name: string;
  help: string;
  surfaceIds: readonly DesignSurfaceId[];
}[] = [
  { id: 'upper', name: '主要鞋面', help: '鞋头之后的前掌、中腰和后腰实体鞋面；不含最前端鞋头盖片。', surfaceIds: ['forefoot', 'midfoot', 'quarter'] },
  { id: 'toe', name: '鞋头顶面／包头', help: '包括朝上的鞋头面和前端包头；选鞋头只开放位置，能否改色仍按该处真实材质判断。', surfaceIds: ['toe'] },
  { id: 'heel', name: '后跟', help: '鞋口下方、与领口分开的独立后跟表面；左外侧主稿设计到端部时，五视图按真实后跟结构延续。', surfaceIds: ['heel'] },
  { id: 'sidewall', name: '中底侧面', help: '中底上方可见的非接地泡棉／橡胶侧墙，不包含接地外底、底纹或鞋帮裁片。', surfaceIds: ['sidewall'] },
  { id: 'logo', name: 'Logo', help: '勾选可改非金属原标颜色、渐变及表面细节，用已选周围区域的图形突出它；整排字标和独立图标都保留，不覆盖、替换或改形。金属、鞋舌、鞋口和拉环小标识保持原样。', surfaceIds: ['logo'] },
] as const;
// Every design location requires an explicit user opt-in. Empty means no
// surface is authorized; Logo additionally requires a concrete treatment.
const initialDesignSurfaceIds: DesignSurfaceId[] = [];

function expandDesignSurfaceGroups(ids: readonly DesignSurfaceId[]) {
  const expanded = new Set(ids);
  for (const group of designSurfaceGroups)
    if (group.surfaceIds.some(id => expanded.has(id))) group.surfaceIds.forEach(id => expanded.add(id));
  return defaultDesignSurfaceIds.filter(id => expanded.has(id));
}
const uploadAngles = originalViews.map(view => view.label);
const laceClosureOptions = {
  unknown: "未确认，保留原鞋带",
  ordinary: "普通可拆鞋带，可安排整根换色",
  quicklace: "速开细绳／锁扣，保留原色与路线",
  dial: "旋钮／钢索，保留原系统",
  none: "无鞋带",
} as const;
const laceSupportOptions = {
  unknown: "未确认，不安排新增打孔",
  leather: "原鞋眼邻近的皮革补强片",
  synthetic: "原鞋眼邻近的合成革补强片",
  mesh: "网面，禁止打孔",
  knit: "针织，禁止打孔",
  woven: "布面，禁止打孔",
} as const;
const RESTORE_TONGUE_COLLAR_PROMPT = '仅在当前稿左外侧图片原位置恢复这些部位，其他内容保持当前设计：1）完整鞋舌，包括舌面、标签、边缘、包边和车线；特别恢复鞋舌顶部向上凸出的织带／提环及其品牌织标小片（图中位于鞋舌后端、独立凸起的标签/织带），按原鞋图恢复其原色、形状、文字或标识、缝线和方向，不得沿用当前稿改过的颜色，也不能只恢复标签文字而漏掉织带本体；2）完整鞋口边缘与包边；3）上沿直接围成鞋口的整片领口包裹皮片／合成革片，从前端原接缝沿鞋口至后跟原接缝，恢复原鞋的颜色、皮质纹理、磨损、文字、Logo、车线和形状；它与下方由独立接缝分开的后跟裁片不是同一部位，下方后跟设计保留当前稿；4）原鞋图中真实存在的后跟拉环／提带；5）只恢复原鞋图中真实存在的快速鞋带系统及其细绳、锁扣和固定点，按原图逐件还原，不改普通鞋带、不增加旋钮或新零件；6）可见鞋内里；7）完整接地外底，包括底纹、凸齿、侧面可见外底边圈及上翻边，恢复其原色与分界；8）原有装饰细绳、交叉缝绳、固定细带、彩色滚边和对比色车线，恢复原色、可见段数量、穿孔走向和立体遮挡；它们不属于普通鞋带，图案从其下面或周围经过。所有恢复细节必须来自对应左外侧原鞋图。除以上区域外，当前设计稿中的颜色、图案、构图、Logo、材质表现、鞋带和外后跟裁片都保持不变；中底侧墙不属于接地外底，保持当前稿。输出一张与当前稿同角度、同鞋型、同画幅的图片，原位替换当前左外侧图，不新增修改稿。';
const generationCounts = [1, 3, 5, 10, 15, 20, 30];
const CLIENT_DESIGN_TIMEOUT_MS = 16 * 60 * 1000;
const QUICK_RELAY_RETRY_MAX_MS = 45 * 1000;
const RELAY_PRESSURE_COOLDOWN_MS = 30 * 1000;
const RELAY_PRESSURE_STAGGER_MS = 12 * 1000;
let relayPressureUntil = 0;
let relayNextSlotAt = 0;
const materialSystems: MaterialSystem[] = [
  {
    id: 'mesh',
    name: 'Mesh 网布类',
    examples: '工程网布、提花网布、三明治网、单层网布',
    traits: '轻、透气、运动感强',
    designLogic:
      '按原图确认开放网面。获准小范围可用低覆盖色形、小图案或小符号，轮廓清楚，原底、网孔和纤维可见。网面不整片换色、不大面积渐变或密集填孔。',
  },
  {
    id: 'knit',
    name: 'Knit 针织类',
    examples: 'Flyknit 类针织、经编、袜套针织',
    traits: '柔软、连续、包裹感强',
    designLogic:
      '已选针织可作小范围低覆盖色形、小图案或小符号，轮廓清楚，原底、织纹和柔软感可见。',
  },
  {
    id: 'woven',
    name: 'Woven / Textile 织物类',
    examples: 'Ripstop、尼龙、涤纶、Canvas、Cordura 类织物',
    traits: '更平整、户外与机能感强',
    designLogic:
      '完整现有织物裁片可承担整片综合色、分区、渐变、模板图形或结构路径；具体制作方式由本稿构图后置决定，并保留织纹、折痕与纤维吸收感。',
  },
  {
    id: 'synthetic',
    name: 'Synthetic 合成革类',
    examples: 'PU、超纤、Synthetic Leather',
    traits: '表面完整、易做颜色与纹理、稳定性高',
    designLogic:
      '适合用完整现有裁片承担大胆色场、跨裁片连续构图、清晰硬边分区、方向渐变、Logo关系或原创图形；具体制作方式由本稿构图后置决定。',
  },
  {
    id: 'leather',
    name: 'Natural Leather 天然皮革',
    examples: '光面牛皮、Nappa',
    traits: '自然、高级、有厚度与质感',
    designLogic:
      '可把完整现有皮革裁片作为大面积主视觉，承担整片综合色、嵌色、负形、Logo关系、渐变或原创图形；顺应原皮纹、不换材，具体制作方法在构图完成后确定，颜料适配、附着和耐折仍需实物试样。',
  },
  {
    id: 'suede', name: '麂皮 / 反绒', examples: 'Suede、反绒皮', traits: '绒面必须保留；禁止整体改色', designLogic: suedeRule,
  },
  {
    id: 'film',
    name: 'Film / TPU 薄膜类',
    examples: 'TPU Film、PU Film、热熔膜、透明膜',
    traits: '薄、现代、科技感，可做透明效果',
    designLogic:
      '原图确认的塑料／TPU／薄膜覆件，包括附着在网面上的实体层，可在已选区域按设计整片改色、渐变或承载图案；下方网面仅作小范围低覆盖处理。保留覆件形状、厚度、开口、纹理与贴合结构。',
  },
  {
    id: 'rubber',
    name: 'Rubber / Silicone 橡胶覆盖类',
    examples: 'Rubber Skin、Silicone Print、橡胶贴片',
    traits: '防护、立体、耐磨、视觉冲击强',
    designLogic:
      '已选非接地橡胶／硅胶覆件或中底侧墙可整区或局部喷色、做旧、渐变、绘制图案，保留原浮雕、凹槽、厚度和边界。',
  },
  {
    id: 'foam',
    name: 'EVA / PU 中底泡棉',
    examples: 'EVA 中底、PU 泡棉、外露缓震侧墙',
    traits: '轻、可压缩、经常位于鞋面下方与接地外底上方',
    designLogic:
      '已选且确认的非接地泡棉侧墙可用相容柔性涂层整区或局部喷色、做旧、渐变、绘制图案，保留泡孔、压纹、弯折槽和缓震结构。',
  },
  {
    id: 'composite',
    name: 'Composite 复合鞋面',
    examples: '网布 + TPU、织物 + 热熔膜、皮革 + 网布、多层贴合',
    traits: '按不同材料分区解决结构、颜色与支撑',
    designLogic:
      '在已选位置按原图逐层确认：皮革、合成革、闭合织物、塑料／TPU／薄膜及非接地橡胶实体覆片可按相容工艺完整设计；网布、开放针织和绒面按各自局部低覆盖限制处理，未知层保留。多材质组合不将各层混成一张画布，也不因网面存在而缩小上方实体覆片；保留边界、孔隙、纹理、厚度和层叠。',
  },
];
const materialGroupOrder = [
  { id: 'soft', name: '透气软面', help: '能看到孔洞或连续织纹，通常需要保留柔软和透气。' },
  { id: 'panel', name: '可上色实体面', help: '表面连续、裁片边界清楚，适合承担主要色面和图形。' },
  { id: 'special', name: '特殊绒面', help: '摸起来有明显绒毛，制作限制比普通皮面更多。' },
  { id: 'structure', name: '塑胶与橡胶覆盖件', help: '较硬、较厚或有反光，常用于支撑、包边和外侧骨架。' },
  { id: 'mixed', name: '复合鞋面', help: '同一双鞋有多种材料时逐层设计；已知具体材质可分别补选。' },
  { id: 'custom', name: '其他材质', help: '由管理员新增的特殊材质。' },
] as const;
const materialPresentationById: Readonly<Record<string, MaterialPresentation>> = {
  mesh: { group: 'soft', label: '网布', recognition: '能看到开放网孔、织眼或柔软透气织面；不能只凭孔洞判断为皮革。', action: '小面积低覆盖，可加轮廓清楚的小图案或小符号，保留原底与网孔。' },
  knit: { group: 'soft', label: '飞织 / 针织', recognition: '像袜面或毛衣织纹，表面连续、有弹性。', action: '小面积低覆盖，可加轮廓清楚的小图案或小符号，保留原底与织纹。' },
  woven: { group: 'panel', label: '布面 / 帆布 / 尼龙', recognition: '表面较平整、没有开放网孔，可看到细密布纹。', action: '可整片薄喷、渐变或模板图形，并保留布纹。' },
  synthetic: { group: 'panel', label: '合成革', recognition: '表面连续均匀，常见于大块鞋身裁片。', action: '可整片改色、喷绘、渐变和清楚分色。' },
  leather: { group: 'panel', label: '天然皮革', recognition: '有自然皮纹、厚度和柔韧感，纹理不完全一致。', action: '可作为大面积主视觉，保留皮纹并先做附着试样。' },
  suede: { group: 'special', label: '麂皮 / 反绒', recognition: '表面有短绒，顺逆方向颜色深浅会变化。', action: '禁止整体改色，只允许小面积、低覆盖处理。' },
  film: { group: 'structure', label: 'TPU / 塑料覆件', recognition: '较硬或有反光，常形成条带、框架和支撑骨架。', action: '已选实体覆件可按设计整片改色或渐变，包括网面上方的覆件；保留形状、厚度、纹理和开口，网面另按低覆盖规则处理。' },
  rubber: { group: 'structure', label: '橡胶 / 硅胶覆件', recognition: '有弹性、较厚、通常呈哑光或立体覆盖。', action: '已选非接地覆件和中底侧墙可整区或局部喷色、做旧、渐变、绘制图案，保留浮雕、凹槽与厚度。' },
  foam: { group: 'structure', label: 'EVA / PU 中底泡棉', recognition: '轻且可压缩，通常是鞋面下方、接地外底上方的中底侧墙。', action: '已选非接地侧墙可用柔性涂层整区或局部喷色、做旧、渐变、绘制图案，保留泡孔、压纹与弯折槽。' },
  composite: { group: 'mixed', label: '多材质组合', recognition: '同一鞋面同时有网布、皮面、TPU或橡胶等不同区域。', action: '已选位置逐层设计：相容实体覆片可完整改色、渐变或绘图；网面可适当局部改色，不整片换色或填孔；无法确认的层保留。' },
};
function materialPresentation(material: MaterialSystem): MaterialPresentation {
  return materialPresentationById[material.id] || {
    group: 'custom',
    label: material.name,
    recognition: material.examples || material.traits,
    action: material.traits || '按管理员填写的内部制作规则处理。',
  };
}
const artisticNamesByStyle: Readonly<Record<string, readonly string[]>> = {
  甜酷: ['糖霜锋芒', '软刺玫瑰', '甜味铠甲', '温柔有刃', '生来耀眼', '主角登场'], 甜美: ['奶油花园', '云朵糖纸', '柔光花信', '被爱包围', '柔软发光', '今日晴甜'],
  废土: ['荒原余温', '风沙遗迹', '锈色旅人', '余烬重生', '逆风存活', '向荒野生长'], 军旅: ['旷野行军', '沙盘路径', '静默装备', '坚定坐标', '无畏前行', '守住锋芒'],
  工装: ['靛蓝作坊', '铜扣旧梦', '耐行日记', '认真生活', '可靠同行', '把路走宽'], 山系: ['山雾行迹', '苔原小径', '岩层晴空', '奔赴山海', '自在呼吸', '向野而生'],
  做旧: ['旧日余温', '时间擦痕', '褪色纪行', '岁月有声', '故事未完', '旧梦新生'], 森系: ['林间呼吸', '苔光漫步', '木影新芽', '自然醒来', '万物生长', '与风相拥'],
  复古油滑风: ['酒红旧梦', '丝路回眸', '焦糖年代', '经典正当时', '昨日新章', '优雅回场'], 波西米亚风: ['旷野织梦', '陶土漫游', '自由花毯', '灵魂漫游', '不被定义', '随心而往'],
  朋克: ['反骨金边', '黑夜宣言', '撕裂花火', '拒绝设限', '天生反骨', '做自己主场'], 暗黑: ['深夜隐纹', '黑曜余烬', '暮色暗语', '暗夜自持', '沉默锋芒', '独行有光'],
  赛博: ['霓虹梦游', '冷光迷城', '紫电幻境', '未来已来', '穿越边界', '点亮未知'], 哥特: ['断线夜曲', '缺口回声', '冷光节点', '冷艳盛放', '夜色永恒', '孤傲成诗'],
  极简主义: ['一线留白', '静面之间', '无声比例', '少即丰盛', '内心有序', '自在留白'], 鸳鸯: ['双生异色', '左右成诗', '两面同心', '不同同频', '双向心动', '成双出彩'],
  日系: ['日常微光', '风铃小径', '留白手札', '平凡闪光', '慢慢欢喜', '好日常在'], 简约: ['一抹成形', '清简日常', '轻线相逢', '轻装出发', '刚好自在', '从容日常'],
  撞色: ['色面交锋', '冷暖相遇', '两色宣言', '一眼心动', '大胆出彩', '碰撞新生'], 涂鸦: ['墙面来信', '街角手势', '自由落笔', '表达无界', '自在发声', '把态度穿上'],
  二次元: ['跃动分镜', '晴空速度', '幻想开场', '热爱开场', '次元出发', '梦想加速'], 国风: ['山水入履', '朱砂行云', '墨色远游', '东方新生', '心有山河', '自成风骨'],
  泼墨: ['墨浪初开', '飞白踏歌', '一笔山河', '落笔生风', '自在成章', '气韵出场'], 机能: ['路径装备', '城市行装', '模块远征', '掌控节奏', '随时出发', '城市行动派'],
  乳腺癌公益关怀: ['粉色守望', '拥抱微光', '希望相伴', '温柔力量', '为爱同行', '向光而生'], 街头: ['巷口主场', '城市步调', '街面态度', '我的主场', '热爱上场', '走出自己'],
  美式: ['公路午后', '球场旧梦', '自由看台', '自由上路', '青春不散场', '公路正当时'], 法式: ['左岸微光', '酒红漫步', '象牙午后', '优雅由我', '松弛入场', '浪漫日常'],
  高街: ['秀场宣言', '焦点出场', '廓形主角', '气场全开', '天生焦点', '现在我登场'], 户外: ['越野行记', '山径坐标', '旷野同行', '去往更远', '探索无界', '天地作伴'],
  硬核: ['重力宣言', '铁灰锋线', '强音落点', '力量觉醒', '迎难而上', '强者无界'], 幻彩: ['虹光游弋', '变彩浮影', '流光折面', '追光而行', '每步生辉', '万象流光'],
  多巴胺: ['快乐色场', '晴日跳糖', '彩色心情', '快乐满格', '好运发生', '今天要发光'], 千禧: ['千禧闪片', '银蓝旧梦', '偏心流光', '闪耀回潮', '青春重启', '高光时刻'],
  浪漫: ['柔雾情书', '花影慢舞', '暮粉絮语', '心动未央', '浪漫有约', '爱意随行'], 繁花: ['花群盛放', '枝叶成诗', '春色行走', '热烈盛放', '步步生花', '好事花生'],
  亚文化: ['边缘来信', '自制徽记', '异色同盟', '同类相遇', '我自成群', '拒绝被定义'], 丧系: ['低空散步', '未完句点', '雾灰停顿', '允许慢一点', '疲惫也自由', '和自己和解'],
  工业: ['铸影秩序', '工场构成', '钢灰节拍', '秩序之上', '精准前行', '稳稳掌控'], 重金属: ['黑银轰鸣', '尖拱强音', '暗金舞台', '热血不熄', '为热爱轰鸣', '声浪登场'],
};
const developmentLog = [
  {version:'V4.164',date:'2026-11-27',title:'恢复设计稿卡片的一键恢复入口',items:['「一键恢复锁定区」移到已生成主图的卡片上，点击后在该稿显示恢复进度。','仍使用本款左外侧原鞋和现有锁定区恢复规则。']},
  {version:'V4.163',date:'2026-11-27',title:'恢复单款设计稿删除入口',items:['设计稿卡片直接显示「删除本款」，与五视图按钮同排。','删除仍作用于当前这款设计稿。']},
  {version:'V4.162',date:'2026-11-27',title:'强化部件选择与鞋带菜单',items:['两种部件选择方式使用加粗边框、选中底色和勾选标记。','鞋带类型、支撑材质与同组下拉使用实色底板；左内侧与五视图移到设置页上方。','统一规则移入开发日志，保留原有生成协议与锁定版本。']},
  {version:'V4.161',date:'2026-11-27',title:'按操作顺序整理设计工作台',items:['左侧只展开主图必需的原鞋上传，其他角度和批量上传按需展开。','设计设置、设计稿和成品视图按顺序常驻导航；生成数量和开始按钮合并到一处。','稿件操作、下载、批次及迁移按使用场景归位；单款修改、查看五视图提前，设计依据可展开。']},
  {version:'V4.160',date:'2026-11-27',title:'合并选区、底色和鞋带指令',items:['新主图以实际选区和逐区任务为准，整鞋构图只协调已选区，去掉重复的大位置授权。','相容部件可整片换明确底色再画指定图案，低覆盖材质与固定保护沿用原规则。','合并重复鞋带类型入口，移除已停用小环预设，文字与选区冲突在规划前提示。','R29锁定；65项专项与249条主图、15条视图双路审计通过；实际成图仍须对照原鞋。']},
  {version:'V4.159',date:'2026-11-24',title:'借鉴设计并保留原鞋鞋型',items:['自动与手选参考只传配色、主辅构图、留白和工艺；新主图只发本款原鞋及它的细节和选区。','新稿和同版重试发送前核对原鞋绑定，并沿原鞋真实裁片、网窗、接缝和底型落位。','两条发送路径经离线验证；以实际成图核对结构。']},
  {version:'V4.158',date:'2026-11-23',title:'自动复查复合鞋面边界',items:['机器先按整鞋找部件，再在疑似混合的大范围原图上自动取点、放大复查接缝，独立边界可点选。','混合大范围与疑似保护边缘留待核对，边界核对后才供材质分析。','XA原图已分出后侧网窗和侧面字标底条，跨鞋面的完整骨架仍待核对。']},
  {version:'V4.157',date:'2026-11-21',title:'原图细节材质模型候选',items:['编号部件读取当前工作区原鞋细节，由新本机材质模型给出待确认候选；材质仍可在编号处更改。','同图已确认材质优先；广义合成材料不冒称合成革，织物候选不替你决定具体织法。','首次加载显示进度，失败保留原稿与手工选择；原鞋不上传，不新增收费识别。','结构边界、保护部件、LOGO、鞋带、五视图与原下载规则保持。模型跨鞋判断仍需核对，候选不自动成为设计权限。','78项专项及49项实际网页运行检查通过；程序与运行检查不代表材质判断正确率。']},
  {version:'V4.156',date:'2026-11-21',title:'通用部件直接设计与边界纠错复用',items:['同侧骨架覆件、露出网面、主体表面和独立嵌片分别设置材质与要求，按本鞋实际结构生成；无需先完成像素分割。','已确认边界与材质一起保存，精确同原图预览、应用及撤销；换鞋不套旧边界。','修正后片覆盖一个检查点便跳过中部补查的条件。自动联合识别未通过实图验收，本次不启用；无新增识别调用。']},
  {version:'V4.155',date:'2026-11-20',title:'编号材质建议与纠错学习',items:['在原鞋编号部件上显示可修改的材质候选，确认后记入本机样本。','ABC原鞋细节作为外观候选来源，历史材质先核对；同原鞋范围复用本人确认记录。','在网页内比较纹理，无新增识别调用。跨鞋结果仍需核对，未知类别显示待判断。']},
  {version:'V4.154',date:'2026-11-19',title:'锁定区原鞋取色与逐区图案',items:['一键恢复先逐件定位，直接从本款原鞋取色。已定位件不能对应或越界时点名提示，保留当前设计。','逐区明确图案独立写入形状、颜色、底色和覆盖，其他选区按自己的构图。麂皮、网面和针织继续执行小面积低覆盖。','双路离线检查覆盖双色原部件、漏定位、越界和逐区小图案。规则重新锁定 R23，实际成图仍需看图核对。']},
  {version:'V4.153',date:'2026-11-16',title:'设计库、返修与鞋带规则贯通',items:['返修继承本款材质与保护边界，允许明确点名新增范围；未点名设计继续保持。','D库按实际表面能力参与规划，配色、构图与实体改造分开判断，并显示可用范围和未支持原因。','打孔只看实际固定支撑，原孔双带单独判断；菜单与生成统一黑绳固定环规则，网面针织仍禁止打孔。','保留旧稿冻结与五视图自动接续；187项联合回归、228主图及15五视图指令审计通过，规则重新锁定R22。程序验证不等于成图验收。']},
  {version:'V4.152',date:'2026-11-13',title:'按原鞋部件点选材质',items:['按位置设计优先从原图提候选，点选后每片确认材质和是否参与。相邻覆件和网面分别处理。','可以框选补充，或改用「按大位置设计」；已有设置可切回。确认后的部件进入逐区生成与成图核对。']},
  {version:'V4.150',date:'2026-11-13',title:'素材表 V10 接入设计库',items:['同步羊年、新春、季节鞋款、符号和117组配色研究，保留来源、版权及待核标记。','配色去重并排除明确限制后，101组候选与6条原创符号方向接入现有DNA；开始新设计实时读取，旧稿不改变。','原图只供研究，不作为生成模板；新增素材参考入口。原结构、材质、Logo和R20规则不变。未调用收费生图。']},
  {version:'V4.149',date:'2026-11-12',title:'手选参考后的独立设计',items:['手选参考提炼设计方式、配色关系与相近部位，生图使用原鞋及同鞋细节。','逐稿安排新色系与构图，按材质匹配原创主形、小图案或点缀。明确指定色优先。','原鞋结构、选区和保护规则继续适用。可在设计稿查看参考来源。']},
  {version:'V4.148',date:'2026-11-12',title:'手选参考按配色和相近位置适配',items:['固定发送手选图片。相近鞋型可用，按原鞋已选位置和材质迁移主辅配色与相近落位。','缺少对应部件时，按可用区域转译配色关系；明确指定色优先。']},
  {version:'V4.147',date:'2026-11-11',title:'主鞋面补查与材质工艺',items:['主鞋面缺失时补查真实边界，复测恢复样鞋前掌和鞋侧中部。','网面与针织可做清楚的小图案或小符号；已选非接地橡胶、硅胶与泡棉可整区或局部喷色、做旧、渐变、绘制图案。','按位置的中底选项与生成校验一致，独立皮革嵌片用圈选。']},
  {version:'V4.146',date:'2026-11-11',title:'鞋帮分类与材质入口',items:['误标为接地外底的区域可直接更正为非接地鞋帮，再核对边界、选材质、确认参与。','保护区单独查看，材质列表使用「橡胶」，鞋帮或鞋面覆件由部位确认。']},
  {version:'V4.145',date:'2026-11-11',title:'原图编号与单区高亮',items:['图上编号落在对应范围内，图上和列表可点选，同一区使用同一颜色。','点选后只显示当前范围，查看全部编号可回到总览。','单区旁列出实际相交的编号，方便逐个核对边界。']},
  {version:'V4.144',date:'2026-11-11',title:'样鞋结构复查与锁定范围排除',items:['用多种样鞋核对完整裁片、相邻覆片和中底边界，重查嵌套与交叠，未能分清的范围先修边。','已标保护和保留范围先从未确认鞋身选区扣除，锁定部位不再询问鞋身材质。','同范围多材质可借用已有内片边界或圈出一块，分别确认，选择需要设计的子区。']},
  {version:'V4.143',date:'2026-11-11',title:'连续鞋面候选与厚底边界核对',items:['自动分区随实际部件调整搜索范围，保留超出初始框的完整鞋面，遗漏时补查。','厚底候选若疑似合并围条、侧面或接地底齿，会提示拆分或修边，完成后再逐区确认。','麂皮小图案、固定保护、Logo与鞋带规则继续适用。用原鞋照片复查分区，验证不调用付费生图。']},
  {version:'V4.142',date:'2026-11-11',title:'按整部件提取与本鞋已核8区',items:['默认从整块结构范围提取再细化边界，密集网格只作高级辅助；按实际结构数显示，不再固定截成6块。','这张已认可原鞋可应用已核8区，增加黑色非接地橡胶大身和独立皮革嵌片，逐区确认参与；已有分区需明确替换，可撤销。','非接地皮革嵌片贯通规划和两路生成，必须有本款已确认像素范围；不把鞋面皮革或无框材质授权整侧墙。','原图身份、接地外底、原标、鞋带和旧稿保持；新增模型真实照片检查及指令、类型与构建验证，不调用付费生图。']},
  {version:'V4.141',date:'2026-11-10',title:'主要候选去重与确认时处理范围重叠',items:['六类位置仅归组，边界沿每双鞋真实裁片；默认最多6个主要不重复候选，其他轮廓收进高级备选，连续鞋面不强拆。','材质逐区确认，多材质拆1A/1B；确认时检查冲突并提供减去重叠或相容联动处理，不等到开始生成才报错。','已确认范围和旧稿保留，LOGO与鞋带仍独立；完成回归、指令、类型及构建后锁定R14并更新原站。']},
  {version:'V4.140',date:'2026-11-10',title:'资料展示并入简洁设计DNA入口',items:['移除资料设计DNA和非节日开放参考两块资料展示，已有方法合并到设计参考中的简洁DNA选项。','保留构图变化、色面与原创符号选择及取消入口；方法仍进入实际任务，原生成候选、保护规则和历史稿保持。']},
  {version:'V4.139',date:'2026-11-10',title:'参考驱动、候选材质子区与原始黑绳打孔方式',items:['先提候选编号，你确认实际材质；混材拆为1A/1B并分别授权，修边与细位置放高级。','新主稿实际发送冻结视觉参考，保留不同主形和工艺；修复保留原色、局部指定颜色与独立分区的冲突。','一张左外侧可先设计；补齐同一双原鞋角度后生成五视图，原稿与下载保存方式保持。','新打孔方案恢复早期独立黑固定细绳连接，撤销全站强制金属眼扣、固定站数与统一回程；历史稿保持。','两条发送路径、来源摘要、原图/子区、长度、类型与构建逐项核对；不调用付费模型，成图质量仍待人工验收。']},
  {version:'V4.138',date:'2026-11-10',title:'新增按位置设计，无需画框',items:['增加“按位置设计”入口，由你逐项选择位置和材质，网站按原鞋真实结构安排设计；圈选入口及两边设置保留。','每个所选位置保存实际底色、图形／工艺和覆盖任务并进入两种发送路径；不把位置名称当成精确遮罩，不自动切换模式。','包含本次逐编号填色与麂皮小图案修正；固定保护、Logo／鞋带独立权限、旧稿与费用边界保持，确认后锁定R12。']},
  {version:'V4.137',date:'2026-11-10',title:'逐编号填色与材质设计落实',items:['每个圈选编号分别保存底色、形状、材质、覆盖及联动／单独任务；相容实体面先完整填色，再按本稿安排图形或工艺，不再共用旧底侧比例。','麂皮／反绒不能大范围改色，可增加适配鞋型的小图案、小符号并保留原色与绒毛；明确整片填色冲突会指出编号并在调用前停止。','卡片逐区显示实际底色与形状；保护件、接地外底、Logo／鞋带独立权限、旧稿和收费边界保持，确认后锁定R11。']},
  {version:'V4.136',date:'2026-11-10',title:'修复设计指令超长导致无法出图',items:['缩短逐区动作的重复说明，共同约束只发送一次；各编号的具体绘画动作、材质和覆盖范围完整保留。','保留5900字符检查、原保护边界和R10规则，不截断用户要求，不自动追加生图；原保存稿保持。','增加5911字符边界及两种发送路径回归；新生成使用精简后的指令。']},
  {version:'V4.135',date:'2026-11-10',title:'修复已选区域被消极模板替代',items:['逐编号绑定可见绘画动作，移除旧模板以原结构体量代替设计及一律弱化从属区的要求；原DNA观察与历史稿保持。','调用前检查实际动作进入指令，只有图层编号而无动作或仍带旧冲突任务会拦截。','新稿出图后本机逐区比较：未见明确变化提示疑似未落实，无法对齐／光线不可靠记无法判断；像素有变化不代表设计已验收。','不自动增加收费修图，继续允许相容区满涂、局部或留白，原保护／材料和独立Logo鞋带保持；按本次要求锁定R10。']},
  {version:'V4.134',date:'2026-11-10',title:'逐区落实设计与放大定位',items:['每双鞋各编号分别保存颜色、表现、覆盖和实际图层；已确认独立中底按本区执行，下方未选外底仍保护。','同原鞋查找图增加逐编号放大定位；结合接缝、轮廓和材质交界判断，相容实体面可整块涂满，也可局部或留白，联动与单独要求保持。','卡片列出每区待核对内容并可放大查看定位；独立Logo／鞋带及历史稿保持，未自动验收图片或追加收费生图。','按本次确认重新锁定R9；取消拖入保存文件夹，保留原下载、核验清理和迁移。']},
  {version:'V4.133',date:'2026-11-10',title:'大体积设计迁移分段读写',items:['修复准备迁移文件时报Invalid string length：逐段写入一个完整迁移文件，不再把全部图片拼成一个超大字符串。','夸克导入也逐段读取并校验；显示逐图片进度，缺段、乱序、损坏或未下载完整的文件不导入。','保持原图、五视图、历史和名称；仍是普通文件下载，Edge原稿保留，原目录保存及R8设计规则保持。','74稿约621MB文件已通过大体积导出与导入回归；真实Edge到夸克的迁移仍需用户重试，两边须刷新至本版。']},
  {version:'V4.132',date:'2026-11-10',title:'Edge 与夸克之间迁移设计',items:['设计页新增跨浏览器迁移：普通下载一个迁移文件，在另一浏览器选择该文件核对后导入，不依赖目录选择器。','携带全部现存原图、五视图、名称、修改记录和原鞋，图片去重并核验；不携带中转站密钥，不清理来源浏览器。','目标已有设计时追加保留，同稿跳过、同编号不同稿另编号；存储提交成功后沿用原恢复流程重新载入。','保留V4.131性能调整及R8规则；夸克目录授权仍须用户独立检查，不能因迁移通过就认定保存故障已解决。']},
  {version:'V4.131',date:'2026-11-10',title:'开始全部不再集中阻塞页面',items:['复用重复配色比较，把候选准备拆成小段，开始后立即显示准备进度；计算期间仍可操作页面。','同一原图与分区的查找图、遮罩只处理一次，范围变化自动重做；设计规则、候选和随机结果保持。','准备期间也可暂停/结束，旧任务不会覆盖新批次的状态；原保存目录及核验后清理方式保持。','配色及完整方案与改动前基准一致，浏览器已验证计算中的点击响应；测试不调用付费生图。']},
  {version:'V4.130',date:'2026-11-10',title:'拖入目录直接保存',items:['增加拖入目标文件夹的目录入口，仍直接建立北京时间文件夹、按设计名保存本页原图。','拖入后点击写入授权，再复用V4.120的写入、关闭、读回核对和核验后清理，不增加压缩包。','仅取得用户拖入的目录句柄，不遍历或上传目标目录已有文件，不绕过浏览器授权；原选择文件夹入口保留。','Edge 157.0.4341.42的原生选择器中止原因尚未确定；新入口的实际用户端效果仍需验证。']},
  {version:'V4.129',date:'2026-11-10',title:'独立保存检查',items:['同网站新增独立保存检查页，分别核对原生目录选择、写入授权、时间目录与测试文件读回。','检查页不读取设计历史、不清理设计图片，原账号访问范围和V4.120保存方式保持。','H盘普通NTFS目录及D盘对照均被用户报告相同AbortError；尚不能认定浏览器故障或网站交互是唯一原因，须通过独立页面继续核对。']},
  {version:'V4.128',date:'2026-11-09',title:'修复选区图片发送顺序与下载授权',items:['修复原鞋细节图与选区图追加顺序不一致导致整批发送前被拦的问题；保留原有严格角色核对。','选择保存目录与写入授权分开，需授权时显示继续保存按钮；获准后建立北京时间文件夹，按设计名写入当前页原图并读回核对。','不再将目录拒绝、写文件或本机事务中止一律显示为用户取消；失败显示真实阶段，未核对成功不清理图片。','专项包含实际页面细节图追加环节，双路检查不调用付费生图；浏览器原生保存尚待实际验证，规则保持R8。']},
  {version:'V4.127',date:'2026-11-09',title:'逐区圈选与文件夹保存反馈',items:['圈出完整区域后独立编号，逐块确认位置和材质，再画下一块；取消鞋身大区域开关。','实际生成按每区材质落实，含三块三材质及同位置皮革/网面组合；Logo和鞋带仍独立，确认后重锁R8。','保存继续V4.120的命名、时间目录和核对后清理；新增权限/建目录/写文件/核对阶段提示和超时错误，结果留在下载按钮旁。','未调用付费生图；本轮浏览器操作被地址识别保护中止，原生文件夹保存未完成实测，实际磁盘保存和离线请求按检查记录验证。']},
  {version:'V4.126',date:'2026-11-09',title:'修复下载按钮的忙碌状态',items:['设计提前退出或报错后统一释放忙碌状态；五视图、重试和修改结束时刷新按钮。','下载按钮旁直接显示暂不可用原因；全部结束且本页有图片时恢复可用。','保留先保存、读回核对、再清理的顺序；取消或失败不清理。设计规则与生成协议保持R7。']},
  {version:'V4.125',date:'2026-11-09',title:'直接画选区与逐区设计任务',items:['直接画笔或圈选多个范围，按照片边缘保守小幅修正，支持补减、撤销；无需先寻找候选。','每区可联动或独立设计，分组和具体要求随本稿保存并进入实际生成；独立鞋带、Logo选择继续执行。','新稿内侧由选择确定：勾选适配外侧设计，未勾选只延续实际到达的鞋头和后跟；五视图保留真实结构与已确认鞋带。','修复通用口令清理误删具体要求，补齐PNG完整性、原图尺寸和选区像素校验；经本次确认重锁R7，历史稿保留原协议。']},
  {version:'V4.124',date:'2026-11-09',title:'本机候选分区与可修正的原鞋选区',items:['原图本机寻找边界候选，点选后确认位置与材质；框选补选/减选、加减点及画笔修边，支持合并、拆分、撤销和复用。','已确认部件进入实际任务；鞋身单独设计另发透明PNG编辑遮罩，含独立Logo或鞋带动作时明确沿用部件查找图模式。','分区模型按需加载并在后台运行，鞋图不交给额外识别服务；不调用付费生图。候选不等于可靠部件或材质识别，成图仍需核对。','本次按用户确认重锁R6，固定保护区、材质、Logo尺寸和鞋带边界保持，旧稿不自动重做。']},
  {version:'V4.123',date:'2026-11-09',title:'按原鞋部件点选与具体主形执行',items:['原图人工画部件轮廓，保存后反复点选；所选部件进入生成指令，未选片和固定保护件保留原鞋。','新稿去掉自动追加的通用方向口令；按具体部件、形状、着色范围和本稿色组执行。','补充152条ABCD既有分析的部件、边界、主形、面积关系与工艺；来源观察与目标提案分开，经确认重锁R5。','指令与选区检查独立于成图核对，不自动重做旧稿；验证不调用付费生图。']},
  {version:'V4.122',date:'2026-11-06',title:'完整鞋舌分界与原色保护',items:['鞋舌根部至顶部、鞋带间露出面、舌侧包边及全部标签织带按原鞋保护，改色和做旧不得进入。','明确要求设计鞋舌时先提示冲突；普通鞋带和相容鞋身设计权限保留。','生成、派生及主动恢复共用细化边界，经确认重锁R4；指令通过与成图核对分开，旧稿不自动重做。']},
  {version:'V4.121',date:'2026-11-06',title:'设计任务切换减负',items:['关闭的设计库和开发日志不再随任务切换构建完整列表。','卡片中的长篇只读详情改为展开后渲染，保留原内容、选区和设计规则。','原图、保存记录及下载后清理流程保留；实际设备切换耗时仍需观察。']},
  {version:'V4.120',date:'2026-11-05',title:'当前页左外侧原图下载后清理',items:['当前页一键选择保存位置，按北京时间建文件夹、按设计名称保存原图；重名自动加序号。','全部文件关闭并读回核对成功后，才清理本页对应左外侧图片；其他视图和设计资料保留。','取消、写入失败、保存核对失败或本机记录保存失败时不清理；不支持文件夹保存的浏览器明确提示。设计规则保持R3。']},
  {version:'V4.119',date:'2026-11-05',title:'逐部件原色与设计范围落实',items:['每稿保存鞋身具体配色与效果绑定，未安排设计的部件和落笔范围外保持原鞋各自颜色。','生成与主动恢复共用完整保护件动作清单，领口皮件仍保护，不统一改成主题色。','已授权非金属独立底侧圆章勾标可改色，圆章及周围外底保留；经确认重锁R3。旧稿不自动重做，成图仍待核对。']},
  {version:'V4.118',date:'2026-11-05',title:'已选中底侧墙具体执行',items:['每稿为已选中底侧面绑定本稿色组、表现、相对尺度与非接地边界。','两种传输核对具体任务与实际设计层一致；已知材质冲突不静默跳过。','经用户明确确认调整并重锁R2；接地外底及其他保护范围保持，旧稿不自动重做。成图仍待核对。']},
  {version:'V4.117',date:'2026-11-05',title:'统一设计规则并锁定',items:['归并原鞋分析、部位权限、材质、Logo、鞋带及恢复边界，页面可查看同一套R1规则。','新请求鞋带由一个编译入口输出，固定保护部件与恢复共用清单；历史稿保持冻结路径。','规则及执行文件校验后锁定，后续更改须先展示差异并取得明确确认；检查通过不等于成图验收。']},
  {version:'V4.116',date:'2026-11-04',title:'一根完整新增带与孔位局部认可',items:['新增粗带B按唯一首端到唯一尾端追踪，每个中间回弯归属同一根带，不增减根数、不补短段或中间绳头。','只改走线的返修保留当前已认可孔位、孔数及其他设计，接回中段与后端同一根B。','图5仅认可本鞋孔位，图6、7为待修走线，继续使用完整正确参考。请求检查不替代成图验收。']},
  {version:'V4.115',date:'2026-11-04',title:'修复已有双鞋带回程顺序',items:['找回已确认方案及旧版两路跨舌、前端连通代码，修复被逐排遍历替换的走线。','原孔原带独立保留，新孔排有清楚皮面间隔；新增带始终在原带上方，隐藏侧按视角遮挡。','旧页面新建打孔稿会在调用前要求刷新，已保存稿重试继续原记录。实际成图仍待核对。']},
  {version:'V4.114',date:'2026-11-04',title:'按认可实物照片执行新增鞋带',items:['新打孔外层带改用用户认可照片的真实走线及固定点裁切，检查照片校验与双传输发送。','孔数依据原孔排与系带区条件规划，取消按鞋身绘画面积决定孔数；固定环处回弯，粗带在原带上方形成宽弧。新设计菜单撤下旧独立挂扣及前掌绕带。','卡片可查看认可原照。旧稿保留原协议，实际成图仍须看图核对。']},
  {version:'V4.113',date:'2026-11-04',title:'新增鞋带固定与连续走线',items:['新增打孔方案随请求发送按本稿站位生成的连接示意图，细黑绳环承接一整根跨脚背外层带。','固定点限定原系带区，取消只加挂件、沿鞋侧绕后跟的表达；来源穿法不再覆盖本稿连接方案。自动新增使用已确认的打孔外层带或原孔前后双带方法。','检查双传输、历史稿兼容及构建，实际成图待核对。']},
  {version:'V4.112',date:'2026-11-03',title:'英文与轮廓原标分型上色',items:['侧面与鞋头英文原标可统一填色、整排渐变或逐字配色。','圈选新增空心轮廓／斜纹原标类型，原轮廓保留纹理，内部按授权安排色面或留空。核对实际生成请求。']},
  {version:'V4.111',date:'2026-11-03',title:'适度提高局部点睛比例',items:['一般合格候选的局部点睛目标由约一半调为约六成，优先安排符号与图形。','保留干净配色稿，按材质、区域和用户要求筛选。审计核对生成请求。']},
  {version:'V4.110',date:'2026-11-03',title:'原标加入整鞋配色与构图',items:['逐枚原标使用本稿配色，侧标可做整排渐变，小标与侧标呼应。','部分有相容侧面长字标的方案加入沿鞋结构落位的原创小角色。实际成图待核对。']},
  {version:'V4.109',date:'2026-11-03',title:'逐枚原标放大比对',items:['主图发送已勾选原标的编号放大裁切，旧颜色作为比对。','独立保护部件按原鞋核对，一键恢复沿用当前轮廓和纹理。','检查双传输与图像角色，实际成图待核对。']},
  {version:'V4.108',date:'2026-11-03',title:'圈选原标直接设计',items:['逐枚勾选参与后直接安排设计，自动搭配改色、渐变或表面效果。','核对原图归属和双传输请求，成图待实际查看。']},
  {version:'V4.107',date:'2026-11-03',title:'选项绑定到实际设计',items:['Logo 下拉动作进入批量请求，混合设计包含独立原标层，要求可编辑原标有可见外观变化。','Logo 周围延伸缺少选区，以及指定鞋带动作无法落实时，在生图前说明。四组鞋身位置按实际执行层核对。','核对最终请求与位置保护，成图待实际查看。']},
  {version:'V4.106',date:'2026-11-01',title:'配色发散与风格实际执行',items:['扩展有明确色值的主辅配色组合，最近配色跨鞋款、跨批次避重；明确指定色和保留原色仍优先。','相容的资料方法可参与辅助符号设计，符号明确轮廓、对比和落位；纯色、禁图案及未选位置保持各自权限。','风格按实际表面工艺筛选并写入执行层，资料构图与风格细节分别负责；原鞋结构、原标和材质保护保持。功能和指令检查以发布记录为准，未付费生图，成图仍需人工核对。']},
  {version:'V4.105',date:'2026-10-30',title:'连续鞋面宽形与构图落色',items:['修复整块配色的两层过度偏置：候选权重由8降为2，最终筛选取消80%先只看配色类；明确只做配色仍按用户要求执行。','连续闭合织物与皮革不再只有抽象裁片标签：每稿保存具体宽形、面积提案及主辅色落位；真实多裁片整片上色，网面仍按局部低覆盖许可，不扩大范围。','整鞋计划统一负责面积与落位，配色合同只给认证色种和颜色关系；旧黑底比例、走向与星芒等不再成为第二套构图。核心功能、范围、指令审计及类型构建检查通过；旧稿保留，未付费生图，计划与实际成图分开核对。']},
  {version:'V4.104',date:'2026-10-30',title:'ABCD借鉴与连续鞋面构图',items:['核对四组171份文件、152张去重原图，补充12款完成图的放大复核与逐鞋执行分析，保留原观察；学习主形、图底、聚散与留白，目标图案和轮廓重新创作，不复制参考鞋型或Logo。','连续皮革宽面按一张画布组织既定色域和图形，前掌、中腰、后腰标签不再暗示新增裁片；绘画分界与真实结构缝分开。整片配色、指定区域色和局部点睛继续遵守原合同。','开放网面增加局部透明色岛、透底负形、疏密点簇三种可执行形态，原底、孔隙和纤维占主导，不扩大改色面积。卡片显示实际所选形状与方法借鉴，旧稿不重规划；测试不调用付费生图。']},
  {version:'V4.103',date:'2026-10-30',title:'恢复按钮取消特殊定位图要求',items:['修正返回成功却因八色部件图格式被拒绝的问题：直接发送当前设计照片及本款原鞋，按完整锁定清单局部恢复原色；不要求手选或特殊定位图。','返回照片只提供稳定颜色变化，回填到当前照片纹理；当前轮廓、背景与未改变颜色的位置保持，不拼接生成鞋片。明显移位或大范围改动仍保留原稿。','服务返回图在处理前保存在本稿，未采用时可查看和下载；无变化、范围拒绝与接口失败分开提示，不自动追加生图。离线验证不冒称真实图片服务已通过，未调用付费生图。']},
  {version:'V4.102',date:'2026-10-30',title:'完整锁定区与原鞋原色恢复',items:['完整鞋舌及原标、整片领口与内衬、拉环、原速开系统、原眼圈与金属件、原装饰绳与滚边车线、完整接地外底统一锁定；新设计和派生在全部创作与鞋带指令之后执行同一边界。','快速恢复自动定位当前设计与本款原鞋的对应部件，直接读取原鞋颜色回填；不再要求模型猜精确原色。当前轮廓、纹理、普通鞋带及范围外设计保持，不拼接生成鞋片，不要求手选。','遗漏关键部件、定位不成对、偏移及旧协议明确报错；无变化不记恢复成功，保留原图、撤销和迟到结果保护。单模型单次请求；验证不调用付费生图，实际定位质量仍需逐图核对。']},
  {version:'V4.101',date:'2026-10-30',title:'历史设计与保存提速',items:['历史稿每页12款，可按批查看；列表按需显示缩略图，放大、下载和生成保留完整原图。原有设计和资料不删除。','本机保险箱分开保存稿件、图片与页面信息；切换只写小索引，改名只写该稿，重复图片复用。旧记录原子升级，未知记录、缺图与保存失败不覆盖。','设计库每60秒检查一次，生成时跳过定时刷新；相同内容不重传、不重绘，开始设计仍完整读取最新资料。已完成500款合成稿浏览器保存/恢复验证，无付费生图。','当前长期规则与交接已精简，完整历史另存归档；系统级聊天压缩需要在支持的输入框执行/compact，不冒称自动完成。检查、构建与原站发布以最终记录为准。']},
  {version:'V4.100',date:'2026-10-29',title:'修复设计库读取阻断',items:['系统参考只补缺失记录，不在每次读取时重复批量写入；补齐失败时仍读取实时已有资料，并明确提示。真正读取失败继续在生图前停止，不用空库或旧缓存冒充成功。','保留设计库的具体错误信息；读取失败不再空增批次，空闲错误提示不显示持续生成图标。原鞋、设计方法、恢复原色与既有数据规则保持。','按实际接口模拟写入失败、读取失败、权限、缺项补齐及已有资料保留；审计、类型、构建及原站发布以最终记录为准，未调用付费生图。']},
  {version:'V4.99',date:'2026-10-29',title:'固定原色规则与边缘误拦截修正',items:['界面和恢复指令共同使用用户确认的原文：只恢复列出的固定部件原色，保留当前外侧的轮廓、纹理、普通鞋带及其他设计；不翻转、不换外侧。整片领口包括原有网布与针织材料。','返回图白色背景不再当作恢复区域；少量贴近当前鞋边的溢出自动裁掉，背景不改、不平移鞋片；明显错位、过度越界及整鞋涂色仍拦截。','88项相关检查及用户照片离线边缘回归通过，未调用付费生图；没有取得两次原始返回图，不冒称实际自动定位已验收。审计、类型、构建和发布以最终工具记录为准。']},
  {version:'V4.98',date:'2026-10-29',title:'旧稿恢复兼容与按钮旁进度',items:['恢复只需本款保存的左外侧原鞋，不再要求升级为新版四视图；旧稿只有主图时也可恢复，不借用其他鞋款原图。','按钮旁显示读取、等待计时、核对、采用结果或具体未采用原因；返回无变化时保留原图和原视图，不计为恢复成功。空闲旧暂停标记不会卡住主动恢复。','82项相关检查、类型及浏览器状态反馈检查通过；未调用付费生图。实际颜色恢复仍沿用V4.97，真实成图效果待核对；指令审计、构建和发布以最终记录为准。']},
  {version:'V4.97',date:'2026-10-29',title:'恢复原色，保留当前设计轮廓',items:['修正旧恢复造成的重影：删除双帧鞋片拼接，只恢复规定保护部件的原鞋颜色，保留当前照片的轮廓、纹理、孔隙和其他设计。','原鞋颜色从本稿冻结原图核对；恢复图偏入背景、非局部颜色图或出现不相容颜色时保留当前稿。紧接旧版恢复且仍有历史记录时，自动从恢复前设计重新处理，无需框选。','相关检查和用户图片离线颜色回归已执行；不调用付费生图。自动部件定位和实际新生图效果尚未验收；指令审计、构建及发布以最终记录为准。']},
  {version:'V4.96',date:'2026-10-29',title:'一键自动恢复规定的保护部件',items:['取消手动框选、画笔和选区步骤；点击一键恢复后自动按本款原鞋恢复规定不能设计的部件。','同一次图片编辑自动定位保护部件并恢复，网站仅回填部件范围；普通鞋带、独立后跟设计片、中底和其他设计保留当前稿，支持撤回。','69项相关检查、类型和指令审计通过；浏览器验证一键无选区、范围外像素保留及异常不替换。无付费生图测试，真实部件定位和恢复仍需看图；发布以Sites为准。']},
  {version:'V4.95',date:'2026-10-29',title:'圈定锁定区恢复，保留圈外设计',items:['恢复前可框选、画笔标记、擦除和对照原鞋；只恢复圈内锁定部件。','网站将恢复结果仅回填到标记范围，圈外直接使用当前设计像素；范围绑定当前图，失败不替换，保留撤回，不触发整鞋轮廓自动重生。','67项相关检查、类型与指令审计通过；浏览器框选、画笔、擦除和撤回验证圈外像素不变。未调用付费生图，圈内恢复质量仍需看图；发布以Sites为准。']},
  {version:'V4.94',date:'2026-10-28',title:'跨鞋型图形落位与诗意命名',items:['图形叠画接入其他相容色面方法，部分稿增加清楚符号或图形，做旧另计；不再只依赖原裁片配色入口。','让当前图片模型从已绑定改色面中选择一处合格宽面，窄条不挤图形、不添彩边；重复细笔束不作为默认主表达，保留单一图片模型。','名称换成诗意短名和意境词库，去掉日常口语，继续随机避重；旧名旧图保留。72项相关检查、指令审计和类型通过，成图待核对；发布以Sites为准，无付费生图。']},
  {version:'V4.93',date:'2026-10-28',title:'在已改色面上落实叠画',items:['选中点睛后先完成整片改色，再在同一实体片上画出已选符号、图形或磨耗效果；移除主层的禁装饰冲突。','图形可取本稿已有其他片面的颜色，与承载底色形成对比；优先合格鞋身面，原标与结构继续避让。','简约不再自动等于禁止符号，明确只做配色或禁装饰仍保持；仅部分稿安排点睛，旧稿不重编译。34项相关检查、指令审计和类型通过，实际成图待核对；发布以Sites为准，无付费生图。']},
  {version:'V4.92',date:'2026-10-28',title:'扩大随机命名与调回已有符号图形',items:['扩大完整名称与自然句式储备，显示命名单独随机；已有名字和图片生成身份保持。','点睛接回A/B/C辅助符号、已有非像素轮廓词汇和工艺细分；相容批次部分安排可辨符号/图形，做旧擦痕不冒充图形。','卡片显示计划使用的具体形状和原总结依据，仍需看成图核对。119项相关检查和指令审计通过，实际成图待核对；发布以Sites为准，无付费生图。']},

  {version:'V4.91',date:'2026-10-28',title:'部分整片配色增加点睛',items:['保留整片配色主体，部分新方案增加一处原创小符号、局部做旧或短促刮蹭；其余保持干净。','点睛只在本稿已有可绘面，沿用既定色组，避让原标和原件；不铺满、不增加第二主视觉。','明确纯色、简洁与禁用要求继续优先，历史稿及重试冻结。28项相关检查和指令审计通过，实图待核对；发布以Sites为准，无付费生图。']},

  {version:'V4.90',date:'2026-10-28',title:'利用原鞋结构整片配色',items:['自动设计优先原裁片整块配色；颜色沿原片边界落位，绗缝不逐格分色，减少额外条纹和纹样。','增加前后/中央配重与同色明暗等整片安排，保留现有色组；整片配色即可成为完整设计，不强制补图形。','明确资料方法、图形、局部和材质要求仍优先；历史稿冻结，无付费生图。46项相关检查、指令审计与构建通过，实图待核对；发布以Sites记录为准。']},

  {version:'V4.89',date:'2026-10-28',title:'逐鞋视觉执行细节',items:['在原46项资料分析中补充轮廓、开口、端部、大小关系、面积建议及辨识要点，不照搬参考鞋比例。','最终主层按当前鞋可绘面安排尺度、密度和裁切；卡片可展开查看实际发送的视觉执行细节。','保留原鞋、材质、Logo、鞋带及五视图边界；历史稿冻结，不调用付费生图。验证与发布以本版记录为准。']},

  {version:'V4.88',date:'2026-10-27',title:'资料方法进入实际设计DNA与实心鞋带菜单',items:['文字要求编辑保留已选资料方法；资料DNA与开放方法每批只设一个主方法。','按实际最终设计层保存方法、构图、工艺、区域及同一配色，卡片名称与DNA血缘不再沿用被替换的候选。','修正开放方法工艺映射与逐选区材料校验；鞋带菜单实心白底与中文当前项。121项相关检查、指令审计及构建通过，未做付费出图验收。']},
  {version:'V4.87',date:'2026-10-27',title:'逐选区执行与鞋带材质规则',items:['主要鞋面按前掌、中足、后腰逐处安排可见主辅变化；未勾选区保持原样，材质冲突不再静默跳过。','选网面、布面、飞织即禁打孔和新增鞋带，混合皮面也一样；普通鞋带整根换色保留，全皮面可按实际支撑打孔加带。','鞋带动作移到常用区且直接生效，新增选区安排可查；无付费出图或实物验收。']},
  {version:'V4.86',date:'2026-10-27',title:'整鞋构图先行与指令职责统一',items:['收紧描边主导筛选，侧底少量肌理不能掩盖主视觉仍是线条。','整鞋计划统一基底、主体、辅助、留白和具体色役落位；完整构图先匹配鞋身载体，再执行图层。','移除重复全局工艺和通用构图的二次控制；保留原鞋、材质、原标与独立鞋带合同，旧稿和五视图不重规划。']},
  {version:'V4.85',date:'2026-10-27',title:'59张资料逐图核读与可调用设计DNA',items:['两包29+30张已校验；46方法、42来源项目，逐图事实与独立设计步骤分开。','138个构图变体接入实际候选与材质筛选，支持指定方法和构图；不是仅换色改名。','原图仅本地研究，禁止作为生图参考输入；未调用付费生图，出图和实物效果待验收。']},
  {version:'V4.84',date:'2026-10-27',title:'原鞋 LOGO 资料与逐项位置核对',items:['整理13品牌、7类标识与8类位置，附官方参考和结构混淆提醒。','可选在左外侧原图圈选，逐项确认材质与设计权限；换图清除标注，方案及重试保留各自记录。','金属与小标识继续保护；框只辅助模型查找，尚无自动识别或像素蒙版，未调用付费出图验收。']},
  {version:'V4.83',date:'2026-10-26',title:'非节日开放参考与原创方法接入',items:['新增10案例14原图、10种方法及30条变化轴，可筛选查看出处与权利范围。','选中的方法、变量和作用区域进入实际任务卡，随稿保存；原图只供研究展示。','不调用付费生图；实图效果与实体耐久仍未验收。']},
  { version:'V4.82', date:'2026-10-26', title:'移除完整参考鞋输入，防止换鞋与外来品牌混入', items:[
    '新方案仍保留完整来源构图、主辅、尺度与工艺分析；实际生图只发送本款原鞋及其局部证据，不再把另一整只参考鞋当图片编辑输入。',
    '原品牌身份只来自上传原鞋；勾选Logo只授权本鞋原标外观，不允许新增参考鞋的勾形、箭头徽记、字标、签名、型号或编号。',
    '卡片明确显示来源图仅供设计分析，未作为生图图片。新稿保存输入策略，重试沿用；历史稿与旧图保留，不自动重画。',
  ]},
  { version:'V4.81', date:'2026-10-22', title:'通用皮面黑环外层带与原孔双鞋带', items:[
    '新增孔方法适用于有合格皮革或合成革支撑面的鞋款，不限Dunk；金属孔只穿细黑绳固定环，完整外层带经黑环形成连续大弧线、前端跨接与回弯，不直接穿孔、不画成常规短X。',
    '按本鞋结构规划锚点，四锚点不再作为所有鞋款固定模板；网面、针织禁止新增打孔，原孔与原闭合独立保留，原鞋型及品牌结构继续锁定。',
    '不打孔双鞋带仍区分原孔共用及确认孔排后的前后独立双带；主图、重试和五视图保存各自实体身份，旧图不自动重画。',
  ]},
  { version:'V4.80', date:'2026-10-22', title:'生图参考只迁移设计，锁定上传原鞋', items:[
    '原鞋身份优先于参考相似度：保留鞋帮高度、鞋头、鞋底与缓震结构、原裁片及Logo位置，不能把原鞋生成成参考款。',
    '参考主辅构图重新适配原鞋已有获准表面；缺少的参考载体不能靠换鞋、加高鞋帮、补裁片或换底实现。',
    '主图直连与转发共用同一原鞋身份合同；保留V4.79鞋带修正，旧图不自动重画，实际成图仍需对照原鞋检查。',
  ]},
  { version:'V4.79', date:'2026-10-22', title:'新增孔黑绳环固定与双鞋带原孔分区', items:[
    '按A组四张参考核对：新增孔先穿小黑绳形成独立固定环，外层粗带只穿黑环，不直接穿孔；实体路线绑定每个黑环身份。',
    '普通鞋新增原孔总排数与前段排数选择，前后两根鞋带各占连续原孔区段，各自穿系收尾；未知计数不自动安排前后双带，换原图清除旧计数。',
    '服务端检查黑环连接与孔排合同，五视图保留身份；旧稿不自动重画。原速开系统、材料、原标与每鞋每侧新增穿透≤5继续保留。',
  ]},
  { version:'V4.78', date:'2026-10-22', title:'参考构图统一主导与B72三款偏差修正', items:[
    '参考方案由来源关系统一决定主次、尺度、方向和疏密，不再叠加另一套通用鞋身构图；没有证据的工艺细分不随机补入。',
    'N064明确实色向碎裂消散，N165保留底色与微点场，N084/N126保留外围少量长边和低位旧化；卡片列出对应审稿问题。',
    '只用于新方案，不自动改写B72成图。流程验证不等于实图已通过；原鞋结构、材料、原标、鞋带和五视图权限保留。',
  ]},
  { version:'V4.77', date:'2026-10-22', title:'完成稿整鞋与原像素局部参考', items:[
    'A/B/C/D参考按来源和原文件摘要锁定完成帧，使用整鞋大图与同稿局部，不再整张长图缩小。',
    '新方案保存实际参考图并可展开查看；主图重试沿用同一图，读取或校验失败时先停止生图。旧稿不自动重画。',
    '参考只迁移选中设计关系，原鞋结构、材质、鞋带、原标与五视图边界继续生效；实图仍须人工审稿。',
  ]},
  { version:'V4.76', date:'2026-10-22', title:'动物卡通改为随鞋型融合的非像素插画', items:[
    '新自动方案的动物、卡通图画采用自然连续轮廓和手绘插画；参考图中的像素主体只转译主体与负形关系，不照搬像素表现。',
    '先按当前鞋的裁片、长向和转折安排姿态、尺度、透视及真实遮挡；空间不足用同题特写或局部显露，不能硬塞贴纸、改造原标或抹平结构。',
    '颜色、明暗和肌理随鞋身主场，默认不自动追加周边小图；保留明确要求及已有呼应。旧稿与五视图不重编译，没有新增分析模型或付费重试。',
  ]},
  { version:'V4.75', date:'2026-10-22', title:'A/B/C/D逐图复核与鞋型、鞋带适配', items:[
    '逐张放大复核152张去重设计图，区分原款、完成稿、内外侧和不同方案；整片色面、主图、笔刷、肌理分别落实主场尺度，不强制多色或满版。',
    '未确认鞋带类型时保留原系统；普通可拆带确认后可整根换色，左右鞋A/B共享颜色身份，速开细绳与新增绳分别处理。',
    '没有当前鞋骨架证据不抽骨架路线；新增孔先对齐原孔排与实面支撑，跨视角保持孔身份。保留当前五视图流程，不增加独立分析或付费审美重试。',
  ]},
  { version:'V4.74', date:'2026-10-22', title:'整鞋设计方法落实为逐款执行步骤', items:[
    '新方案按真实载体、主要变化、配色与原色、主辅工艺、边界收束和成图检查六步保存；每卡可展开查看，生成后仍需人工看图。',
    '步骤由最终图层编译并进入实际主图请求，缺主层、越界或依赖错误在调用前停止；完整色面、图形及肌理不得压成骨架细描边。',
    '保留最新五视图、前后分区双色带、原标和材料规则；历史稿及旧请求不改写，不增加独立分析或自动付费审美重试。',
  ]},
  { version:'V4.73', date:'2026-10-21', title:'左内侧自动接续五视图', items:[
    '五视图左内侧生成后自动校验当前主图、来源版本和状态，直接接续后跟、45°、俯视；不新增手动确定步骤。',
    '单独重新生成左内侧时，在同一轮自动更新有原图的依赖视角，避免清除旧图后还要再次点击继续。',
    '页面将原鞋细节人工核对明确标为生成后的可选检查；自动来源检查不冒充图像细节验收。已运行流程回归、类型检查、构建和提示词审计；上线状态以 Sites 发布记录为准。',
  ]},
  { version:'V4.72', date:'2026-10-21', title:'旧设计五视图续生成', items:[
    '旧设计缺少新版人工核对记录时，左内侧完成后继续生成尚缺的后跟、45°和俯视图；已明确标记失败的来源图仍先修复。',
    '继续生成会复用与当前主图一致的左内侧定稿，不因缺少核对记录重复生成。单张失败展示具体错误，并可重试未完成角度。',
    '人工核对仍用于标明概念图是否已检查，不会把未核对的结果误标为通过。已运行五视图回归、类型检查、构建和指令审计；上线状态以 Sites 发布记录为准。',
  ]},
  { version:'V4.71', date:'2026-10-21', title:'五视图双画布与核对返修', items:[
    '左外侧为主画布、左内侧为第二画布；未勾选适配时在真实相连的鞋头和鞋跟表面延续已有设计，不再强制缩成窄端点。',
    '后跟、45°、俯视各用上传的对应原图做画布，外侧读取左外侧定稿，内侧读取左内侧定稿；右内侧只镜像已批准设计层。',
    '人工核对衍生视角发现不一致且写明部位后，直接依据本角度原鞋与两侧定稿返修，返修后重新核对；左外侧主图问题仍在设计阶段调整。',
    '上传提示明确左右侧必传，其他三个角度最多缺一张；缺失角度不生成。',
  ]},
  { version:'V4.70', date:'2026-10-20', title:'自然命名与单独换名', items:[
    '按“落日余温、薄荷假日、白昼之外、未央”的方向，以完整、自然、有画面的名称替换颜色、口号和术语的生硬拼接，长短有变化。',
    '结合本稿配色、实际图案与风格选名；检查同批与本账号当前浏览器的历史名称，并减少换色套名、相似词尾和连续同字数。',
    '设计调整区新增“换个名字”，已有设计可单独更名并保存，图片和已定方案不变；手动输入的名称继续优先。',
    '验证连续10批100个名称、换名保存、历史兼容与主图双传输/五视图指令；不增加模型调用，不堆积生图要求。',
  ]},
  { version:'V4.69', date:'2026-10-20', title:'双色鞋带按前后孔区独立穿系', items:[
    '自动双色改为前后两根完整单色鞋带：鞋头前3排原孔为一区，后3或4排为另一区，按实际孔数适配；不交替穿色或共享同排。',
    '增加前后分区手动选项；每根独立收尾、不新增孔、不改变鞋眼结构。原孔不够分区时使用单根整色方案；快速、旋钮和无带闭合仍保护。',
    '修正旧参考案例门禁，分区与逐根配色存入方案；五视图继续继承当前批准主图，不从旧记录重新配色或穿系。',
    '核对主图双传输、历史合同、五视图和请求长度；精简重复说明，不提高字符上限。已保存图片不自动重画，成图仍需对照原鞋验收。',
  ]},
  { version:'V4.68', date:'2026-10-19', title:'单一图片模型设计，取消独立分析前置', items:[
    '按用户确认取消独立看图调用、自动分析等待与分析模型设置；原鞋照片和材质、位置就绪后即可安排新设计。',
    '原鞋及局部细节图继续进入实际生图请求；保留全部原标、结构、材料分区、普通鞋带和接地外底边界，不把粗采样称为结构识别完成。',
    '新稿、重试与五视图不再依赖另一个模型；历史稿的已保存方案和有效观察记录保留。五视图继续只迁移已批准设计。',
    '中底侧面缺相容材质时保持原样，其他相容选区继续设计；文字明确要求改中底时提示核对材质。',
    '持续检查多选、请求长度和重复指令，不新增收费分析或自动出图验收；最终 LOGO、结构和细节仍需人工对照。',
  ]},
  { version:'V4.67', date:'2026-10-19', title:'先看图分析原鞋，再按真实载体设计', items:[
    '照片和材质就绪后先调用独立看图分析，记录整体结构、真实裁片、材质候选、全部可见原标及原装细节；失败不退回粗采样直接生成。',
    '设计规划使用实际裁片与分层证据；每层对应具体载体，网面与覆件分别处理。换照片或材质后旧分析失效，同组照片复用；历史稿继续保存自己的状态。',
    '五视图复用对应角度观察，只转移已批准设计，不重抽风格或用原色观察覆盖批准改色。中转站需另填支持看图的分析模型。',
    '观察事实只发送一次，替换冗长的通用看图要求；主图、五视图及多选指令持续执行长度、重复与冲突检查。看图分析仍需核对，不是像素蒙版或实物制作验收。',
  ]},
  { version:'V4.66', date:'2026-10-19', title:'保留全部原标，围绕Logo组织设计', items:[
    '逐项保留整排品牌字标、独立图标、组合徽记及品牌条纹，平面印字也属于原标；不能只保留徽记而抹去品牌字。',
    '图形依附原标周围，借遮挡、空隙、配色和少量点缀突出Logo；原字形、笔画和辨识度保持，勾选仍允许非金属原标改色及渐变。',
    '新主图先扣除原标本体再安排姿态与落位，清理旧纹样载体文案；五视图及局部修改共用原标边界，不继续传播漏标。',
    '主稿与五视图指令审计通过，未提高长度上限；检查记录区分新增回归与历史测试失败。本轮未调用真实生图，最终效果仍须对照原鞋核验。',
  ]},
  { version:'V4.65', date:'2026-10-19', title:'补足辅助符号设计，减少名称雷同', items:[
    "对照A/B/C成稿提炼辅助符号，按主题、主次、材质和已选位置使用；D组按用户要求跳过。",
    "符号明确到具体形态与绘制位置，复用本稿配色；已有主图或纹样不重复叠加，留白与原Logo、原件结构保持。",
    "名称增加真实构图表达，结合近期词头、词尾及近似模板去重；旧稿名称和用户指定名称保留。",
    "104项相关检查通过，136款主稿与15组五视图指令审计通过；未调用付费生图，实际视觉效果仍需出图核对。正式发布以Sites结果为准。",
  ]},
  { version:'V4.64', date:'2026-10-19', title:'精简重复设计指令，修复字符超限', items:[
    '确认提示来自单款设计指令的5900字符检查，触发时尚未调用图片服务。合并重复的区域原文、形态、主次与空间职责，设计理由留在保存记录中。',
    '保留用户完整原文、分区颜色、材质与原件保护；来源置信度不再充当绘图指令，独立限制完整保留。已有图形落位不再追加冲突的大图形模板。',
    '不提高长度上限、不截断指令、不新增付费重试；真正超长时显示实际字符数。旧稿重试和五视图继续沿用已保存方案及批准图片。',
    '720个模拟方案无字符超限，复现稿由5901缩至5588字符；127项相关检查通过。检查见docs/prompt-length-v464.md，未进行真实付费生图，正式发布以Sites结果为准。',
  ]},
  { version:'V4.63', date:'2026-10-19', title:'恢复普通鞋带整根改色与双色双带搭配', items:[
    '普通整根鞋带改色重新独立参与搭配；双色双带明确为两根完整单色鞋带，一根一种颜色，共用适配的原鞋孔，不把同一根分段换色。',
    '鞋带颜色从本稿配色或明确点名颜色中选择，作为鞋身设计的呼应；提高单色和双色搭配的选择机会，不设每批固定名额。',
    '快速鞋带、旋钮和无鞋带系统保持原样；双带不授权改孔、加环或改变原标与鞋身结构。旧稿重试保持原计划，五视图逐根迁移已批准图中的鞋带。',
    '相关176项检查通过，另有9项历史测试失败已在V4.62复现；精简重复表述而不放宽请求长度。检查见docs/ordinary-lace-color-v463.md；未做真实生图验收，发布以Sites结果为准。',
  ]},
  { version:'V4.62', date:'2026-10-18', title:'原件与绘画分工，保留Logo与鞋眼细节', items:[
    '新稿先区分原件与可绘鞋面：图案绕开原Logo、鞋眼圈、孔口、车线及装饰绳，利用剩余真实裁片和遮挡安排姿态，不为放下图案重画原件。',
    '勾选Logo只允许原标改色、渐变及表面效果；保留字形、负形、尺寸与浮雕，图案不能替换原标。主题配色不联动鞋舌、领口内里、拉环或原鞋眼。',
    '五视图只迁移获准变化，不把删标、改孔或重画裁片当作设计。新稿分工随保存与重试冻结，像素与非像素共用，不增加自动付费重试。',
    '核对新稿、保存后重试、双传输、多选与五视图，并精简重复指令；兼容模型使用高输入保真。检查见docs/original-components-v462.md；尚未做真实生图验收，发布以Sites结果为准。',
  ]},
  { version:'V4.61', date:'2026-10-18', title:'图案顺应原鞋结构，像素与非像素共用落位规则', items:[
    '先按真实裁片与遮挡安排图案，再定姿态与尺度；网面、凸起覆条和空隙不作为一块拼接画布，不为画全主体抹平原结构。',
    '鼓励借原结构形成探出、局部显露、负形与同题周边绘制；核心特征落在相容可绘面，无结构或题材关系处留白，不靠满鞋小图案补齐。',
    '像素只是一种画法；平涂、手绘、几何或漫画图形沿用所选表达。五视图保留原遮挡与图案中断，不补画隐藏部位。',
    '核对双传输、多材质多选、图形风格和五视图；合并重复职责，不提高请求长度上限。真实成图效果仍须看图核验。',
  ]},
  { version:'V4.60', date:'2026-10-18', title:'新增漫画手绘：连续皮革面、统一笔触与多色尝试', items:[
    '新增漫画手绘风格：疏朗线稿、局部强调色、反差墨线三种处理，以原鞋体量、转折短笔和留白形成整体，可彩底彩线，不固定黑白黄。',
    '按大面积连续皮革或合成革鞋面适配，网面、针织与窄骨架不套用。自动批次与其他完整风格共同择优，不预留名额；设计要求填写“漫画手绘”可集中尝试。',
    '原标只按独立授权设计，鞋舌等小标、外底、原细绳和未选区域继续保留；五视图沿用批准的笔触与颜色。含V4.59平面主图与同题周边绘制。',
    '核对真实请求组装、材质组合和五视图；本地请求测试不替代真实成图效果验收。',
  ]},
  { version:'V4.59', date:'2026-10-17', title:'平面主图形与同题周边绘制，按真实鞋面组合', items:[
    '图形直接绘制在真实材质上，服从曲率、透视、纹理和遮挡；不生成贴片、悬浮剪贴、厚黑底板或立体像素块。',
    '图形主导方案落实主图与同题周边绘制，原有裁片和色面参与构图；小图形与符号从属于主体，不是满鞋描线。已有辅助图层复用，不重复堆加。',
    '明确要求原创平面剪影时实际选择图形表达；图形可大可小，不靠放大单个动物撑满鞋面。周边留白或仅改Logo等明确要求继续优先。',
    '五视图沿用当前主图及其周边图案，不再创作；材质、选区、原标、原鞋细绳及外底保护保留。请求检查不替代真实成图验收。',
  ]},
  { version:'V4.58', date:'2026-10-17', title:'多选不挤占创意任务卡，精简主图与五视图指令', items:[
    '修复材质和位置多选时重复材料说明触发长度错误：每稿独立保存材质合同，首发和重试完整发送；不提高原长度上限，不删设计关系或保护条件。',
    '材质逐层适用，网面局部改色与实体覆片完整设计互不牵制；材质不相容的位置仍明确提示，不能用多选扩大真实权限。',
    '五视图只迁移当前批准图，去掉重复来源和新增鞋带选项；局部返修不自动还原未点名部件，不因未使用的旧创意文字过长而阻止派生。',
    '核对全选、31种位置组合、三种内侧策略和双传输；检查记录随版本保存。未调用真实图片服务，不把指令测试当作成图验收。',
  ]},
  { version:'V4.57', date:'2026-10-17', title:'按真实材料分层设计，修复复合鞋面被压成局部改色', items:[
    '统一材质与位置判断：多材质组合中的相容实体覆片可完整设计，不再整体限制成局部低覆盖；原图逐层核对，未知层保留。',
    '网面允许根据设计适当局部改色，保留原底色、网孔和纤维；不整片换色或密集涂满。只选网布也能进行受限局部设计。',
    '完整色面、渐变、图形与做旧按所选位置和相容材料组织；中底、Logo、鞋带与保护部件的独立权限继续有效，旧稿不自动改写。',
    '发布前检查多材质、多位置及真实指令准备与转发的一致性，并复查长度和重复；检查记录见项目文档，实际成图仍需审稿。',
  ]},
  { version:'V4.56', date:'2026-10-17', title:'LOGO勾选即开放外观设计，同构只延伸周围形态', items:[
    "勾选LOGO后，非金属标识可随整体设计改色、渐变或处理表面；不勾选保持原样。全选包含LOGO，不再被隐藏的原样动作覆盖。",
    "同构是在已选周围区域延伸相似形态，原LOGO本体形状、尺寸、位置及文字身份不变；金属标识以及鞋舌、鞋口、拉环上的小标识仍保持原样。",
    "初次生成、补视图和局部修改统一外观与形状边界；补视图沿用当前母版已批准的LOGO效果，不重放旧颜色。历史任务卡保留。",
    "47项针对性检查通过；28份实际双传输指令审计无重复和超长问题，未提高限制或增加生图次数。旧测试夹具的既有问题另记，真实成图仍需同条件核对。",
  ]},
  { version:'V4.55', date:'2026-10-17', title:'完整设计关系与整鞋上色，减少线条和擦痕重复', items:[
    '新稿将所选参考的主次、构图留白、色彩角色与迁移条件一起用于出图；同批按实际主形平衡选择，宽笔触和做旧擦痕归为相近类型，不靠换颜色或来源名冒充不同设计。',
    '二次元整鞋上色由完整色面、轮廓、阴影和高光共同执行；相容工艺可以分层配合，补充海绵拍染、干擦褪色、遮罩分色和颗粒渐变的具体表现。',
    '原鞋底缘显色另作粗配色依据，原外底、装饰细绳和滚边的颜色计入整体关系；保护要求继续有效，不将粗采样当作部件识别。',
    '检查多鞋型批次、全选位置和实际双传输指令，合并重复配色与图层约束；不增加生图次数。旧稿沿用原任务，新生成稿使用本版；实图效果仍需同条件验证。',
  ]},
  { version:'V4.54', date:'2026-10-17', title:'保留原鞋细绳与外底原色，简化像素图形', items:[
    '原鞋照片在2400像素内保留原文件，超出时等比缩小并无损编码；细节证据图提高分辨率，减少细绳和边缘颜色的信息损失。',
    '初次生图、补视图和返修明确保护原装饰绳、彩色滚边及完整接地外底原色；外底侧边不误当作可改色中底。锁定区恢复也覆盖这些细节。',
    '像素主图先形成简单可辨识剪影，阶梯轮廓配少量连续色面，去掉鼓励细密马赛克和碎像素背景的描述。',
    '验证上传、像素任务卡、双传输请求与构建；实际成图仍需原鞋同条件复核，不把模拟检查当作实图验收。',
  ]},
  { version:'V4.53', date:'2026-10-15', title:'区分网面与上方实体覆件改色', items:[
    '取消塑料、TPU、薄膜默认保原色限制；已选且相容的实际覆件可按设计局部或整片改色，包括贴合在网面上的覆件。',
    '网面本体可小范围低覆盖改色，原底色、网孔与纤维占主导；禁止大范围统一换色，不把覆件和网面混成同一层。',
    '材料界面、创意任务卡及最终双传输指令同步修正，原鞋结构、未选区、Logo及五视图保护继续有效。',
  ]},
  { version:'V4.52', date:'2026-10-15', title:'恢复同鞋参考的完整设计关系', items:[
    '复核昨日萨洛蒙11份文件、10份不同设计，补回整面渐变、块面、上下肌理与侧墙主场；完整覆片设计保留，自动不再预留单纯骨架描边名额。',
    '修复选中参考后误取同类其他图片的问题，实际附图严格匹配当前所选来源；无同源图时保留文字参考，不拿兄弟案例代替。',
    '保留原鞋、网面、Logo、鞋带与视角约束。计划和请求验证不等于真实成图审美通过，旧稿不自动重编译。',
  ]},
  { version:'V4.51', date:'2026-10-15', title:'保留原中转站并增加新站切换', items:[
    '中转站设置增加原中转站、新中转站两套独立配置，原有地址、密钥和模型自动保留。',
    '选择配置后保存并启用，后续设计与返修使用该站；配置仅保存在本浏览器，保存不代表连接测试成功。',
    '基于Sites279最新官方源码；配置迁移、切换、类型、提示词审计和构建验证以发布记录为准。',
  ]},
  { version:'V4.50', date:'2026-10-15', title:'统一参考照片输入并增加实测诊断', items:[
    '设计库参考照片按真实JPEG编码、白底及最长边2400像素处理；重试主图恢复同一参考照片，避免首次和重试输入不一致。',
    '中转设置新增单图与三图两次基础调用对照；已保存配置不再显示为已连接。诊断结果仅代表当次测试，不等同于原鞋任务已经恢复。',
  ]},
  { version:'V4.49', date:'2026-10-15', title:'修复失败状态与上游错误重试', items:[
    '生成失败、排队和暂停分别显示真实状态，失败稿不再假显示创作中；已保存的旧错误也能识别。',
    '404 upstream_error 纳入45秒内最多一次快速重试；477任务失败或需审核停止自动重试并提示按请求编号核查。避免队列重复叠加服务重试，原设计方案保留。',
  ]},
  { version:'V4.48', date:'2026-10-15', title:'显示图片服务失败状态', items:[
    '图片生成失败时在原有提示后显示中转站 HTTP 状态及其返回的错误类型或代码，便于单张测试定位问题。',
    '不改变生图模型、提示词、原鞋上传、设计方案与自动重试次数；不在提示中显示中转站密钥。',
  ]},
  { version:'V4.47', date:'2026-10-15', title:'减少线条换色，优先完整设计成图', items:[
    '普通批次在调用图片服务前优先挑选有完整色面、图形、肌理或拼接关系的方案；骨架换色和线描主导不再占据大部分名额。明确要求线描时仍可使用。',
    '相容的设计库参考图会随其对应的参考方案送入生图；非线条主方案明确要求画出主色面或成片视觉效果，去掉自动附加的无关近看细线。',
    '设计卡片去掉大段设计理由与制作预案，以图片为主；原鞋、材质、Logo、鞋带和五视图边界继续保留。成图效果以实际图片复核。',
  ]},
  { version:'V4.46', date:'2026-10-14', title:'合并生图指令并保留完整设计层次', items:[
    '参考稿的主层与从属层按已编译的同一关系一起执行；不再用“只迁移一种关系”误导模型省掉工艺和层次。',
    '左内侧策略只在五视图使用；新主图重复的品牌、材质保护由服务端统一持有。鞋带新版本门槛按版本顺序承接，不逐版复制判断。',
    '保留原鞋结构、Logo、选区、材质和完整鞋带合同；用真实请求装配、指令审计、类型和构建复查。图片审美与实体制作仍须看图核对。',
  ]},
  { version:'V4.45', date:'2026-10-14', title:'修复全选位置时的设计说明超长', items:[
    '全选设计位置且没有额外文字要求时，部分五稿批次会在生图前被内部说明长度拦截；合并参考关系稿重复的范围、载体、主形和鞋带角色句，不要求取消选区。',
    '保留每个有效选中组、实际执行层、区域颜色、材料与保护边界；复测完整五稿批次并检查指令冲突。未调用真实图片服务，成图仍需目视核对。',
  ]},
  { version:'V4.44', date:'2026-10-14', title:'D组新增孔材质边界', items:[
    '按D组实拍区分外层鞋带的可见路线与实际可打孔载体：网布、针织不能打新增孔，不能把外层绳跨过网面误解成孔打在网面。',
    '新稿只有选择皮革或合成革，并在原鞋眼邻近逐孔核对到真实实体补强裁片时，才保留新增孔概念；纯网布／针织鞋自动改用不打孔方案，明确选择新增孔时在生成前提示。',
    '新主图请求再次核对材质选择并明确禁止孔落在网面；旧稿、原图、五视图和设计库不迁移，实物边距与承力仍需打样核验。',
  ]},
  { version:'V4.43', date:'2026-10-14', title:'新增孔位规律与拉绳固定', items:[
    '新增孔默认沿原鞋眼邻近的既有闭合补强边缘，以前中段与后中段的少量内外对应站位安排；不随构图在鞋侧空白任意打孔。',
    '常规新增孔用一根连续、整色辅助拉绳固定；金属眼扣不再默认出现，只有明确要求且当前鞋结构与材料条件相容才作为局部选项。',
    '新稿生成前检查孔位、对称、孔数与完整绳路；旧稿和五视图保持保存的连接状态。成图仍须逐鞋目视核对，效果图不代表实体承力已验证。',
  ]},
  { version:'V4.42', date:'2026-10-13', title:'D组鞋带方法、整色与对称孔位', items:[
    '新设计的鞋带方法按D组照片审阅记录核对；自动增加外层鞋带须有对应可见案例和已确认的本鞋结构，不能凭想象补新穿法。',
    '每只鞋分别追踪完整鞋带；新增或替换的每根整色，偶尔可整根均匀染色。当前方案最多两根；新增孔在同一只鞋内外两侧按站位成对且孔数相同。',
    '修正外层绳路与锚点对应，并对新主图进行指令复查。成图仍需人工核对，照片不能证明隐藏固定、染色牢度或实物强度；旧稿和五视图不迁移。',
  ]},
  { version:'V4.41', date:'2026-10-13', title:'生图指令冲突与长度复查', items:[
    '主图任务合并重复画布、保护区和鞋带边界；材质未知时只要求对应部位保留原状，不再要求只返回图片的模型另写未完成说明。设计主形、配色和必要保护不裁切。',
    '新增每次网站更新前必跑的主图指令审计：用实际准备及转发链路检查章节重复、图像输出冲突和长度，并包含已审核规则快照。20个本地模拟请求均通过，正式图片仍需目视核对。',
    '该审计不把图片服务排队或上版相似稿补生误判为站点文字处理；线上等待时间仍需结合实际生图服务判断。无数据库、旧稿或五视图迁移。',
  ]},
  { version:'V4.40', date:'2026-10-13', title:'同批主形拉开与缩略图重复复核', items:[
    '五款选稿优先使用不同的主视觉形态家族；换配色、换来源或细小修边不再单独占用独立主设计名额，适配候选不足时允许诚实复用。',
    '生成后对照同一原鞋，检查改动落位是否与本批已完成图过近；发现高相似时，最多用另一主形方案补生一次，并保留更有差异的结果。仍接近的卡片明确提示人工审稿。',
    '只影响新批次；现有五张图片、历史设计库、账号、材质与五视图不迁移或覆盖。已通过定向规划、重复检测与工作流测试及类型检查；真实图片效果仍需同鞋重新生成目视验证。',
  ]},
  { version:'V4.39', date:'2026-10-13', title:'中足真实参与与表达供给、主构图避重', items:[
    '主要鞋面选中时，获准可设计的中足裁片实际承担色场、主形或同源构成；不再只以前后边缘满足整组。明确中部保留、仅鞋头或后跟及材质限制仍优先，Logo保护不扩大为整片中足弃用。',
    '默认先在合格主语法家族间软抽样，再选来源关系；近期同鞋已执行表达参与软平衡。二次元按相容形态编译线描、原创图形、块面、叙事等具体表达，像素近看仍从属；不设每批必出名额。',
    '新稿按真实主形、主要载体、工艺与主构成优先避重；辅助层、空间标签、来源或换色不单独算新主构图。合法候选不足时诚实标复用，不改历史母版。',
    '仅有限纯规划、实际本地任务卡、状态保护、类型及构建验证；未运行受限HTTP模拟、整套回归或实际网站生图。原Logo/材质、鞋带辅助、连续返修五视图及独立命名保持，无数据库与历史图片迁移。',
  ]},
  { version:'V4.38', date:'2026-10-13', title:'设计语义命名与跨批避重', items:[
    '名称依据本稿实际主色与配色关系、已执行图案意象和风格语气生成，简短表达积极寓意；不强行拼齐全部字段，未执行的动物或符号不借来命名。当前为语义构词，不新增文字模型服务。',
    '同批同步预留名称，跨批在当前账号、当前浏览器工作区保存最近1024个规范化名称，优先避开近似模板；不是跨设备永久去重。手动名称优先，旧名称不自动重写。',
    '展示名与原生成身份分开保存，所有生图/返修/五视图沿用原生成身份；候选、配色、构图、随机与母版不因商品名改变。无数据库或历史图片迁移。',
    '有限纯函数、实际本地任务卡、并发/恢复与类型构建复核；未运行受限HTTP模拟、整套回归或新成图，不能据命名测试宣称审美或销售效果。',
  ]},
  { version:'V4.37', date:'2026-10-13', title:'连续返修母版权威与独立保护件', items:[
    '每款对话基于该款最新主图连续修改；旧快照、旧撤销、初稿重生和迟到任务不能覆盖最新修稿，已确认修稿不按初始描述重生。',
    '五视图读取当前主图和有效内侧定稿，累计修改范围取代初始选区；历史记录不足时标待核对，不以旧鞋带或旧选区复活撤掉的设计。旧派生仍可查看下载，下一次继续时按当前母版权威更新。',
    '鞋舌Logo原色与原形独立保护，鞋带改色不联动；后跟拉环保原色，不因后跟选中而开放。塑料默认尽量避免整片覆色，明确部件和相容工艺才条件允许，已批准处理不因无关返修或派生重置。',
    '有限纯状态、字符串组装、本地任务卡、类型与构建检查；未运行受限HTTP模拟、整套回归或真实生图，未做自动像素保护及生产验证。无DB、历史图片迁移和权限变更。',
  ]},
  { version:'V4.36', date:'2026-10-13', title:'像素形象结合原鞋落位', items:[
    '像素小形象在既定载体内，按原图可见的裁片边、车缝、覆片转折、材质方向、空隙或Logo外围留白安排姿态和起止。',
    '按本稿关系择用，不要求全部互动或逐边描线；不改原缝线、材质或Logo，也不借结构联动扩大选区。',
    '只补实际像素层的落位指令，不改题材选择、颜色、主次、其他风格或历史母版；图片效果仍需人工核对。',
  ] },
  { version:'V4.35', date:'2026-10-13', title:'开放像素题材与轮廓', items:[
    '像素仍是表达方式：实际像素层可采用动物、原创小形象、符号或简单原创图样，明确题材优先，不默认重复恐龙。',
    '既定选稿后补充主体剪影和构造，同批优先不同轮廓；近看层仍从属，不提高像素比例或强制每稿有角色。',
    '按本次明确要求，所有新图案保原材质纹理、Logo完整原样；获准改底色及合法鞋带照旧。其他选择和历史母版不改。',
    '验收限纯规划、本地任务卡和正式构建，未进行新的图片或制作验证。',
  ] },
  { version:'V4.34', date:'2026-10-13', title:'精简重复生成指令', items:[
    '仅整理新主图文字：重复的主读、载体、底色职责与动作说明合并；独特层图、配色、材质和来源关系完整保留。',
    '新稿逐根鞋带与连接合同继续独立完整传递，创意卡不再附一份被逐段截断的重复副本；旧稿与重试保持原卡。',
    '不改变候选、权重、随机、区域、覆盖、颜色或数据库；保每个所选位置、鞋身主导、Logo、鞋带孔数与五视图权威。',
    '验证限纯规划、本地任务卡与构建；受限HTTP及整套回归未跑，成图效果仍需目视核对。',
  ] },
  { version:'V4.33', date:'2026-10-13', title:'恢复所选位置实际参与', items:[
    '按确认的十项范围修复：每个勾选位置在新稿中都有真实主场或同源辅助层，主要鞋面组不要求每片满涂；文字明确不改某处优先。',
    '材料或工艺不能满足的位置在规划时明确提示，不再静默漏选；局部受限材料如实标局部概念，保持鞋身主设计和原有自由表达。',
    '主辅、载体和未执行记录按最终层图核对；清理重复收域和候选化指令，旧隐藏鞋带选区不再冒充新任务授权。',
    '保自动搭配、鞋带修正、新风格、品牌材质与五视图保护；旧稿与数据库不迁移。本版为有限纯规划验证，成图仍需人工检查。',
  ] },
  { version:'V4.32', date:'2026-10-13', title:'鞋身主设计与真实面积落位', items:[
    '新整鞋稿先完成鞋身主色场和完整主形，鞋带只作辅助；旧动作控件或参考不能把鞋身降成背景。',
    '大面积与跨裁片范围绑定实际相容区域，丰富请求不随机删从属层；明确局部、连续线描和合理留白仍可成立。',
    '同鞋近期已执行构成参与新候选选择，避免只换名字或鞋带；历史稿、重试与五视图不重新规划。',
    '验证为纯规划和本地任务卡，不代表新成图审美或制作已通过；受限HTTP模拟与整套回归未运行。本轮无数据库改动。',
  ] },
  { version:'V4.31', date:'2026-10-13', title:'实际表达与整鞋关系计划', items:[
    '结果卡展示已执行层图中的主形、辅助与近看表现；常规解释移除全库累计未执行列表，底层资料与制作提醒保留。',
    '二次元明确体积需求编排轮廓、明暗和高光；漫画线描可独立成立，原底或获准整体改底均开放。像素主形与近看层分开，明确排除时不执行。',
    '主设计、原资产、留白与前后响应绑定实际获准载体；局部权限诚实显示局部概念，不凭层数或标签宣称成图完成。',
    '本版通过纯规划、本地任务卡、类型与构建检查；受限的模拟请求及整套HTTP回归未复跑，图像效果仍需实际目视验收。',
  ] },
  { version:'V4.30', date:'2026-10-13', title:'新稿自动适配与软比例混合', items:[
    '常规生成不再逐项选择七组动作；系统从相容候选中加权变化空间、主次、Logo、鞋带与内侧延续，并软避重、随机排序。',
    '文字要求优先，未知构造保持未知；没有硬配额，不为凑比例加带打孔，也不随机改变五视图映射。',
    '每稿保存实际选定方案，重试、已确认母版和五视图不重抽；历史创意菜单不会隐形锁住新自动批次。',
    '保留可留空的文字要求和可选专业覆盖；程序测试不代表返回图已通过审美或制作验收。',
  ] },
  { version:'V4.29', date:'2026-10-13', title:'完整鞋带实体与设计需要', items:[
    '每根鞋带独立编号与连续路线；整根替换覆盖横档、斜交、入孔、回折和结尾，不保留旧色碎段。',
    '自动新增带体先有具体空间用途或相容实体参考；保留原带仍能完成完整鞋身设计。',
    '小环与新缝制承载片分开，禁止借原品牌条折环或修改鞋结构；保留多种合理独立穿带方法。',
    '计划校验不代表成图已合格，仍须逐根目视核对；历史稿与批准图权威保留。',
  ] },
  { version:'V4.28', date:'2026-10-13', title:'既有设计资产与规则、配色统一执行', items:[
    '在最新五视图与返修版本上整合：旧规则按身份和适用范围解析，两条已被后续要求取代的禁带／固定家族规则可恢复停用；Logo、材质与原图保护保留。',
    '启用的文字主题、文化和风格资料提供有证据的表达线索，先影响相容选择，再落实到实际层；来源不足与不适配明确列出，不补造结构。',
    '原色职责先于配色选择，开放全库相容色种；实际色值和角色决定关系，近期同鞋色组软避重，不设高饱和或多色配额。',
    '恢复读取失败、未知版本或不完整工作区不允许自动保存覆盖；没有修改历史数据或证明已找回旧稿。',
    '既有设计资产与最新五视图合同共同执行；程序回归不等于新成图审美或生产验收。',
  ]},
  { version:'V4.27', date:'2026-10-12', title:'结构证据与空间关系共同选择设计方法', items:[
    '当前原图构造与空间目标进入候选、鞋身构成及实际鞋带路线；比较保留、调整原有与新增，而非见空就加带。',
    '参考矩阵覆盖60来源、54张独立图、11类关系；结构确认与参考推断分开，未知保持条件概念，不宣称自动识别锚点。',
    '空间目标允许丰富或克制、局部或全改色；原孔换带、原宽带与独立外层区分，未支持底腔／整鞋包绕等不冒充实现。',
    '保留逐鞋逐侧≤5、配对跨舌、原Logo材质及五视图合同；新增选择保存并随换鞋清除，实际生图仍须人工审查。',
  ] },
  {
    version: 'V4.26', date: '2026-10-12', title: '换鞋后清除本鞋外层动作预设',
    items: [
      '成功换入或移除原鞋照片后，鞋带动作与原闭合确认、设计主次一起回到按新鞋判断；上一鞋的小环外层预设不再带到下一鞋。解码失败与已保存旧稿不变。',
      '一般任务仍按完整设计关系自动选择，鞋带只是可选方法；不适配可保持原带并完成鞋身设计。明确保持原样或明确鞋带主角继续受到尊重。',
    ],
  },
  {
    version: 'V4.25', date: '2026-10-12', title: '鞋带造型先行与逐鞋逐侧孔数上限',
    items: [
      '先完成鞋身构成，再确定外层鞋带造型与空间路线，最后派生必要的内外配对支撑点；不同主体位置得到不同实际站位，不先排固定四环或五孔。',
      '每只鞋每一侧新增穿透最多5个，原孔不计、一环多穿透逐孔计、同孔跨视图只计一次；背面未知保留有限安装额度，不能当0孔，也不阻碍合理概念设计。',
      '同一鞋鞋舌两侧按功能站位配对跨舌，保护原细闭合；N016的4个可见承接点是来源观察，不等于4个实际穿孔，不套成所有鞋模板。',
      '新预算随计划、Draft、恢复、重试及五视图共同保存；已知超限或相冲突的明确请求在调用前提示。出图仍须人工检查实际孔数和独立承接，本轮未新增付费生图。',
    ],
  },
  {
    version: 'V4.24', date: '2026-10-12', title: '鞋身构成与独立外层鞋带协同修复',
    items: [
      '本鞋可一键选择鞋身主设计、原细闭合保留和小环外层辅助；普通任务仍按设计关系选择，明确鞋带主角与历史稿保持有效。材料、作用面和改色范围不被预设重置。',
      '区分原孔换粗细、小环、独立挂环和新增局部加固孔；保存可见锚点、独立完整路径与原系统合同，隐藏背面固定由制作者落实，不作为概念出图阻碍。',
      'N016的鞋身色场、轮廓和低位回应与外层带共同编排；候选按实际鞋身构成和实体路径避重，局部、全改色、丰富与留白仍开放。',
      '真实计划→Draft→两种请求路径及原五视图/细节保护回归通过后同步发布；未另行收费生图，新的实际成图效果和实体承力尚未验证。',
    ],
  },
  {
    version: 'V4.23', date: '2026-10-12', title: '参考设计能力与左外侧附件合同修复',
    items: [
      '左外侧迁移仅使用实际发送的原图和批准母版，不再引用未发送的当前稿；修改与返修继续保留当前图片权威，禁止重新设计。',
      '完整接续V4.20–V4.22参考关系、旧库安全转译和范围合同；用户确认先发布当前成果，另一侧未取得的五视图代码不包含在本版。',
      '全量386/386、类型、目标lint、1/3/5/10/15/20/30队列和正式构建通过；没有新图片生成或视觉验收。后续修改须基于本版最新源码融合。',
    ],
  },
  {
    version: 'V4.22', date: '2026-10-12', title: '修复材料合同冲突并接续旧行为回归（本地检查点）',
    items: [
      '逐项调查28个旧失败：16项静态文案检查、8项过时要求、3项涉及同一材料合同冲突、1项旧参考库因果断点；未修问题保留红项，没有删测试或跳过假绿。',
      '鞋头闭合皮革规则不再误压获准侧墙；其他材料仍须已选位置、原图材质确认和相容工艺，未知、不适配及保护区保持原样。自动橡胶侧墙不再被写成泡棉。',
      '安全关系编译接通旧库：52条历史记录45条形成19组去重语法，7条不相容关系明确提示；新来源和原27方法仍开放。旧库语法实际改变构图与层，不靠末尾拼文案。五视图API边缘缺图引用等待另一任务核对。',
      '本地全量386项385通过，原28项已处理，新增五视图API边缘问题1项待协调；类型、lint、队列和构建通过。没有推送、发布或真实图片生成，图像质量与生产可行性仍待验证。',
    ],
  },
  {
    version: 'V4.21', date: '2026-10-12', title: '参考关系编译为可执行能力（本地检查点）',
    items: [
      '完整上传171来源对应152图像，整理42组开放关系与逐源观察；参考关系先约束语法、颜色职责、分层与鞋带，来源不是市场或制作证明。',
      '局部、大面积、全部可施工区域和原色保留／替换分别选择，丰富度独立；区域颜色绑定，不把内侧颜色应用到整鞋。',
      '漫画轮廓、阴影和高光可协同；像素主角与像素发现层分开，有机网络可执行。原27种相容方法仍参与开放探索，不是42模板白名单。',
      '本地专项128/128、22项实际请求反事实、类型、队列和构建通过；全量377项349通过、28个原有失败。未发布或真实生图，不宣称171变体均已完整实现或图片质量已提高。',
      '五视图、原细节哈希与完整鞋带安全合同保留；独立内侧、鸳鸯与未支持实体动作明确提示能力边界。',
    ],
  },
  {
    version: 'V4.20', date: '2026-10-12', title: '原鞋资源、主辅表达层与案例关系（本地检查点）',
    items: [
      '完成171来源、152不同图像哈希的逐图资料核对，45条代表关系进入生成流程；重复图和拼图不当独立市场样本，案例原图事实、分析解释和未知工艺分别保留。',
      '先选原鞋可用区域和相容关系，再匹配风格；保留原Logo也能组织周围构图。支持相依的背景、主层、近看层，鞋带可作实体主角，骨架明暗与分片合并由本鞋决定。',
      '明确颜色、禁用工艺、只改某部位和保持鞋带贯穿实际请求。锁定配色可比较不同方法，没有全局极简、色数、符号或线条配额。',
      '原鞋粗采样不能确认真实裁片、材质和标志；原细节、完整鞋带与五视图来源闸门保留。独立鸳鸯设计需要两只脚母版，当前不以镜像冒充支持。',
      '本地专项106/106、类型、队列和构建通过；全量337项309通过、28个既有失败。未发布，未调用真实生图，尚无新成图质量或生产可行性的证明。',
    ],
  },
  {
    version: 'V4.20', date: '2026-10-12', title: '返修窗口改为不透明，并让纠错与内侧来源真正进入生成',
    items: [
      '成品返修采用独立不透明白底窗口，选择具体已生成视图，再写明错误部位与正确结果；不再把返修默认解释为增加、加粗或补色。点名问题作为明确验收条件，原位置替换且只改指定范围。',
      '鞋头轮廓、鞋头盖片接缝、孔位、缝线、覆盖层、网面、鞋带起点和材质边界按对应角度原鞋锁定。恢复细节只由同角度原鞋提供。',
      '后跟、45°和俯视返修同时发送当前左内侧定稿和对应左内侧原图；右鞋内侧只把获批左内侧设计层按解剖方向映射到右鞋自身可见且适配的裁片。缺少有效内侧定稿则停止返修并提示补齐。',
      '验证与发布：返修与五视图来源回归、类型检查和生产构建完成后记录；Sites 部署完成后更新结果。',
    ],
  },
  {
    version: 'V4.19', date: '2026-10-12', title: '逐鞋保留原细节证据，拦住未核对来源继续扩散',
    items: [
      '主图、五视图与返修请求都增加一张目标原鞋四区放大证据板；两只原鞋的不同小字、Logo 与所在裁片独立保留，只镜像新增设计。',
      '新增原鞋／结果独立放大对照、逐项观察与一致／不一致／无法判断记录。主图与生成内侧未完成细节核对时暂停后跟、45°和俯视，返修与草稿下载仍可用。',
      '人工核对绑定原图、结果、母版、内侧、策略与协议；改图、撤销、重生或撤回核对会使相关记录失效，在途旧结果不能继续传播。ZIP 附概念级与细节核对状态。',
      '验证：专项55/55、类型、生成队列和生产构建通过；全量313项通过285项，28项与基线同名，无新增失败。未调用真实生图。预览受网络接口错误阻断，浏览器交互未验收。证据板不是保护蒙版，仍需人工核对。',
    ],
  },
  {
    version: 'V4.18', date: '2026-10-12', title: '按完整实体鞋带修正穿系、打孔与五视图',
    items: [
      '新增前后分区两条独立鞋带；每条新增鞋带整条同色、完整穿系并独立收尾，禁止按横档或前后段伪造换色。',
      '保留原带加完整覆层带可按原裁片定位新增孔及局部金属孔眼；不另造鞋眼片，孔位承力须实物核验。无鞋带与快速系统保持原样。',
      '局部改鞋带状态随保存与撤销同步；五视图从当前主图延续同一穿法，未设计内侧也只迁移必要可见鞋带。保持原样选项刷新后不再被改为自动。',
      '验证：专项45/45、TypeScript、生成队列与生产构建通过；全量294项通过266项，28项为原有失败，无新增失败。未调用真实付费生图，仍需人工检查效果与实物工艺。',
    ],
  },
  {
    version: 'V4.17', date: '2026-10-12', title: '固定五视图脚别、内外侧与同源设计依赖',
    items: [
      '脚别、内外侧与照片方向独立；左内侧只沿自身结构适配，右内侧只镜像设计层并保留目标原鞋细节。',
      '45°、俯视和后跟统一使用当前有效内侧定稿；失败、旧版本或母版变化会阻止下游继续，避免缓存混用。',
      '原位返修不再引用未发送的内侧图片；鞋头／后跟按真实可见端点延续。当前输出明确为概念效果图。',
      '验证：新增29项专项回归、类型检查、生产构建与队列检查通过；全量282项通过254项，28项为既有失败，未新增失败。输出仍为概念效果图。',
    ],
  },
  {
    version: 'V4.16', date: '2026-10-12', title: '扩展鞋带结构设计并强化暗花星空表达',
    items: [
      '普通鞋带新增自动多样化、整条换色、双鞋带共用原孔、新增加固孔及前掌绕带；每款保留明确动作，批次自动分散动作类型。',
      '新增孔只用于经图像确认结实且闭合的授权鞋面，双鞋带不打新孔；快速鞋带、钢索和旋钮系统保护，遇到不适合的材质自动跳过该项并继续生成。',
      '设计语言加入同色暗花／原创符号纹样与暗底星空高低对比；主色块或渐变先成立，符号点缀可选，不让细线或随机星点盖过主设计。',
      '验证：专项测试、类型检查和生产构建待完成；尚未发布。',
    ],
  },
  {
    version: 'V4.15', date: '2026-10-10', title: '打破线条主导与保守配色，扩展设计命名',
    items: [
      '候选筛选把多彩配色直接纳入批次配额：条件允许时至少六成方案组合两个以上综合色家族；路径型构图与丝带式空间动作合并计入线条主导，并限制在约15%。',
      '主图任务把完整色面、异形色块、拼贴、宽笔触和肌理场明确放在细线、描边之前；参考库中的窄路径和单一强调色不再覆盖本稿的综合色场主形。',
      '商品名扩展为大规模色彩意象与潮流场景组合，并继续在当前稿件中避重；名称只描述成品，不影响设计指令。',
      '验证与发布：设计相关回归48/48通过，TypeScript检查和生产构建通过；全量247项中217项通过、30项未通过，涉及其他现有流程断言；Sites版本242已部署。',
    ],
  },
  {
    version: 'V4.14', date: '2026-10-10', title: '让主题主形和符号真正进入成稿',
    items: [
      '最终候选选择确保每批至少30%采用原创符号场；线条主导构图在存在其他适配候选时最多占25%，主风格优先匹配相容构图。',
      '每稿将主风格意义转成远看可辨的主形，并在另一处已选且材质适配区域加入同源回声；只有一个可设计面时在本区域内做尺度呼应。',
      '涂鸦／街头符号优先形成原创粗笔刷徽记，短字仅作可选从属层；辅助风格贡献同源形状或综合色回声。',
    ],
  },
  {
    version: 'V4.13', date: '2026-10-10', title: '补齐鞋舌顶部织带和织标恢复',
    items: [
      '把鞋舌后端凸出的顶部织带／提环及其品牌织标作为独立部件，连同本体颜色、形状、方向、缝线与标识一起按左外侧原鞋图恢复。',
      '避免只恢复标签文字而漏掉织带本体或沿用设计稿改色；其他恢复边界和未点名设计保持原规则。',
    ],
  },
  {
    version: 'V4.12', date: '2026-10-10', title: '锁定区恢复范围与原图对齐',
    items: [
      '“恢复左外侧锁定区”明确逐项从左外侧原鞋图恢复鞋舌、鞋舌顶部凸出的织带／提环与品牌织标、鞋口与整片领口包裹皮片、后跟拉环、快速鞋带系统、可见内里、接地外底和底纹；普通鞋带与独立后跟裁片不误纳入。',
      '恢复任务把当前设计稿作为唯一画布、原鞋图作为局部细节来源；恢复区域外（含中底侧墙和全部鞋身设计）保留当前稿，并在左外侧原位替换。',
    ],
  },
  {
    version: 'V4.11', date: '2026-10-10', title: '旧设计稿安全追加恢复',
    items: [
      '设计稿恢复后即使当前没有完整原鞋照片也会显示，可查看和下载；补齐原图后再继续修改或生成五视图。',
      '只读扫描当前浏览器其他账号的本机保险箱，设计师手动选择后将旧稿追加到当前列表；当前新稿和源保险箱记录均保留，不自动导入或覆盖。',
    ],
  },
  {
    version: 'V4.10', date: '2026-10-10', title: '修复第3版设计保险箱无法恢复',
    items: [
      '设计保险箱此前已保存第3版工作区，但恢复入口只接受第1、2版，导致刷新后整批设计被跳过。',
      '恢复入口现在接受第1、2、3版记录，兼容并恢复原有设计稿与上传资料；不清除或覆盖保险箱内容。',
    ],
  },
  {
    version: 'V4.09', date: '2026-10-10', title: '鞋头区域授权与材质权限分开',
    items: [
      '“鞋头”明确包含朝上的鞋头面与前端包头，但选择位置不等于允许改色；改色权限仍由该处实际材质决定。',
      '透气网布、针织与透气织物保留底色，只允许构图到达时小范围低覆盖延续；只有实图确认且已选材质的闭合皮革／合成革可大面积改色。',
      '提示词禁止仅凭小孔把织面判作皮革，避免误改鞋头顶面底色。',
    ],
  },
  {
    version: 'V4.08', date: '2026-10-10', title: '提示词去重与设计授权对齐',
    items: [
      '整理主图、五视图、返修与保护区指令，删除重复的位置授权、Logo 规则、结构锁定和多层重复审查。',
      '设计范围内每个已选位置都有对应设计节点；未选位置和未授权 Logo 继续保持原样，避免“必须覆盖每项”与“只选少数重点”互相冲突。',
      '五视图只在共用规则中记录一次主稿差异和结构保护；角度专属部分仅保留该视图独有的迁移要求。',
    ],
  },
  {
    version: 'V4.07', date: '2026-10-10', title: '五视图沿用主稿位置授权',
    items: [
      '五视图生成与重试都携带左外侧主稿的设计位置和 Logo 授权；只迁移主稿中已实际完成的允许设计，不从参考、DNA 或角度提示另起设计。',
      '后跟位置授权只涵盖独立后跟实体片，不含鞋口、内里、拉环或提带；未选后跟时，侧面端点和参考图不能使它自动出现设计。',
      '未授权 Logo 在左内侧、后跟、45°和俯视中保持原稿；已授权 Logo 仅精确延续主稿差异，不新增、复制或重绘。',
    ],
  },
  {
    version: 'V4.06', date: '2026-10-10', title: '设计位置逐项授权与后跟、Logo锁定',
    items: [
      '所有设计位置默认未选；未勾选的位置不参与生成，后跟需要单独勾选。',
      'Logo 必须同时勾选 Logo 位置并选择具体动作才允许修改；默认保持原样，后跟拉环始终保护。',
      '旧版自动全选状态迁移为空选择，避免历史默认勾选被误认为用户授权。',
      '生图接口增加服务端位置白名单硬约束，风格、参考图、构图和设计 DNA 不能越过未选位置。',
    ],
  },
  {
    version: 'V4.05', date: '2026-10-10', title: 'Logo 默认锁定与设计位置硬授权',
    items: [
      'Logo 不再包含在默认可设计位置，默认动作改为保持原样；旧版本地恢复设置自动迁移为不设计 Logo。',
      'Logo 必须同时被选为设计位置并选择非“保持原样”动作，才进入候选表面和构图；未满足双条件时不作为主视觉或辅助设计面。',
      '左外侧主图生图接口收到独立的设计面与 Logo 动作字段，并在最终提示中执行服务端硬锁；通用风格、参考、DNA 和 Logo 主导构图不能覆盖未授权状态。',
      '已选设计位置继续作为构图候选与任务卡合同，未选位置按原图保留。',
    ],
  },
  {
    version: 'V4.04', date: '2026-10-10', title: '开放色面与多样设计优先',
    items: [
      '取消空白画布默认保留最大原色留白、鞋头不能做主场及自动点睛覆盖模式；批次候选改为单区、成组、联动与全景多档探索。',
      '提升开放创作进入候选和优选的概率，完整裁片改色、大色场、强边界分色可成为设计主形，不再被两色碰撞或细线限制压低。',
      '天然皮革、合成革的配色提示改为优先探索整片改色和大色场；原鞋颜色只作分析证据，保留与替换均可。',
      '鞋型、真实裁片接缝、未选部位、材质不匹配表面和明确保护区仍作为唯一硬边界。',
    ],
  },
  {
    version: 'V4.03', date: '2026-10-10', title: '未勾选镜像时隔离内侧生成图',
    items: [
      '镜像未勾选时，45°、俯视和后跟请求把左内侧原图同时作为内侧基准，不再把可能误生的左内侧图传作设计来源。',
      '明确仅镜像选项开启时才传递左内侧定稿；首次生成和逐角度重新生成共用同一输入策略。',
      '镜像关闭时，下游只按外侧主稿与原鞋视图核对真实鞋头／后跟接缝延续，未设计的内侧保持原样。',
    ],
  },
  {
    version: 'V4.02', date: '2026-10-09', title: '五视图内侧镜像授权与端点校验',
    items: [
      '镜像未勾选时，左内侧和后续角度禁止复制外侧图案、Logo、鞋头标记或综合色块；只允许原图证实跨缝的窄端点延续。',
      '45°、俯视和后跟生成前按左内侧策略复核原图与定稿差异，误生内侧内容不得作为后续角度设计来源。',
      '勾选镜像时，每个内侧变化必须对应外侧真实设计，禁止新增补偿装饰或独立图形。',
    ],
  },
  {
    version: 'V4.01', date: '2026-10-09', title: '视觉形态 DNA 与首屏设计面硬合同',
    items: [
      '首屏确认的材质和设计位置现在进入每张候选 DNA 的硬合同：主锚点、连续面和回声只能从已选区域产生。',
      '把 A/B/C 中的完整色场、宽笔触、肌理密度、Logo/符号焦点、裁片拼贴和前后端叙事整理成可调取视觉形态库。',
      '手绘、涂鸦、泼墨和图案参考不再默认转成细线工艺；候选择优额外避开重复视觉形态。',
    ],
  },
  {
    version: 'V4.00', date: '2026-10-09', title: '综合色彩命名与产品情绪提升',
    items: [
      '设计名称优先读取成稿的主色、综合色彩关系与强调色，生成更有画面感和购买欲的中文产品名。',
      '颜色命名只影响产品标题，不改变设计颜色、风格、结构或生成规则；颜色未识别时继续使用原有艺术化名称。',
    ],
  },
  {
    version: 'V3.99', date: '2026-10-09', title: '叠加式多次返修与锁定区恢复',
    items: [
      '二次、三次、四次及后续修改默认只增加、加粗、补色或小范围增强，不删除或重做已有设计。',
      '左外侧返修以原鞋作为鞋舌、鞋口、领口、拉环／提带、快速鞋带、内里和接地外底的锁定恢复证据。',
      '“恢复左外侧锁定区”可恢复近期误改的后跟拉环等保护部位，同时保留设计区内容。',
    ],
  },
  {
    version: 'V3.98', date: '2026-10-09', title: '主图修改历史与撤销',
    items: [
      '每次左外侧主图修改前保存上一版主图，最多保留 5 版。',
      '设计卡新增撤销上次修改并恢复上一版的按钮。',
      '恢复后清除依赖旧主图的五视图，后续修改继续保留新的历史记录。',
    ],
  },
  {
    version: 'V3.97', date: '2026-10-09', title: '局部修改反馈与指令收紧',
    items: [
      '主图生成中时，修改按钮显示主图生成中并给出原因提示。',
      '提交局部修改后立即显示状态；空白要求或旧稿原鞋证据不足时明确说明。',
      '修改要求统一限定为当前主图的点名变化，未点名区域和结构保持原样。',
    ],
  },
  {
    version: 'V3.96', date: '2026-10-09', title: '局部修改集中到设计卡',
    items: [
      '移除左侧单款细节修改／新设计面板，避免修改要求走新设计流程。',
      '每张设计卡的“修改本款设计稿”成为唯一局部修改入口。',
      '增加符号、局部换色、增加颜色模板，并明确只替换当前主图，五视图按需生成。',
    ],
  },
  {
    version: 'V3.95', date: '2026-10-08', title: '单款细节修改入口',
    items: [
      '新增单款细节修改／新设计面板，可选择已有鞋款原位修改左外侧主图。',
      '提供增加符号、局部换色、增加颜色三个快速填写模板，也可直接写明部位和颜色。',
      '局部修改只作用于点名区域，未点名区域、鞋型、Logo和保护区保持不变。',
    ],
  },
  {
    version: 'V3.94', date: '2026-10-08', title: '选中设计面强制形成可见重点',
    items: [
      '已选实体面不再只是允许候选；每稿至少一个已选面必须成为主锚点或连续节点并出现清楚设计变化。',
      '选中的非接地中底侧面在点睛和单区稿中不再默认保持原样，只有材质或边界证据不确定时才延后核验。',
      '不同设计位置组合写入机会指纹，避免不同选区被当成同一设计逻辑。',
    ],
  },
  {
    version: 'V3.93', date: '2026-10-08', title: '鞋带选项合并，避免重复控制',
    items: [
      '移除“选择要设计的位置”中的重复普通鞋带勾选项，鞋带只在“设计动作与五视图延续”中设置。',
      '保留普通鞋带的唯一动作入口：保持原样或整条换色；不新增绑带、快速鞋带、钢索、锁扣或旋钮。',
      '鞋带动作仍会写入设计 DNA，旧记录中的鞋带字段继续兼容。',
    ],
  },
  {
    version: 'V3.92', date: '2026-10-08', title: '材质区紧凑布局与高对比下拉菜单',
    items: [
      '压缩材质选择卡片的高度、间距、字号和说明行数，让下面的设计位置区域更早出现。',
      'Logo、普通鞋带、左内侧与五视图下拉菜单改为纯白不透明背景、深色文字和清晰悬停状态，选项更容易辨认。',
      '已通过 234 项功能与队列测试、类型检查，并准备发布到原网站。',
    ],
  },
  {
    version: 'V3.91', date: '2026-10-08', title: '按鞋结构明确设计动作',
    items: [
      '主要鞋面按真实前部、中部、后部裁片执行，原鞋已有外侧骨架／覆条随真实边界落位；中底侧面明确为非接地泡棉／橡胶侧墙。',
      'Logo 独立提供保持原样、改色／表面效果、突出或等比放大、同构回声四种动作；金属 Logo、位置、字形和识别保持锁定。',
      '普通鞋带只允许保持原样或整条换色，明确不增加绑带、快速鞋带、钢索、锁扣和旋钮。',
      '左内侧与五视图提供不设计、只延续鞋头和后跟、镜像左外侧三种策略；不设计时复用左内侧原图作为结构证据。',
      '已通过 234 项功能与队列测试、类型检查，并准备发布到原网站。',
    ],
  },
  {
    version: 'V3.90', date: '2026-10-07', title: '按成品案例简化设计位置',
    items: [
      '根据 A／B／C 成品案例的实际改动方式，把前掌、中腰、后腰等结构分析词收成主要鞋面、鞋头、后跟、中底侧面、Logo和普通鞋带六个直接选项。',
      '“主要鞋面”在界面上一次选择，生成时仍按真实前部、中部、后部、外侧骨架、覆条、品牌条纹、裁片、接缝和材质分别落位，不会把不同材质涂成一整块。',
      '选择说明改为“勾选可以改色、加图案或调整表面效果的位置”；未勾选位置保持原样，勾选也不代表每一稿都必须修改。',
      '页面直接列出鞋子始终不变的内容：鞋型、裁片结构、接缝孔洞、原材质、鞋舌鞋口、内里拉环、接地外底和金属件；Logo位置、形状、文字和比例不变。',
      '已通过234项功能与队列测试、类型检查和正式构建，并发布到原网站。',
    ],
  },
  {
    version: 'V3.89', date: '2026-10-07', title: '结构先行与设计维度解锁',
    items: [
      '生成顺序改为先确认本鞋可设计表面，再独立抽取主风格、辅助风格、参考关系、构图、覆盖强度、配色、工艺与符号；风格和参考不再提前决定设计区域。',
      '页面新增本鞋可设计区域选择，鞋头、前掌、中腰、后腰、外后跟、非接地侧墙、非金属Logo和普通鞋带可逐项开放；未开放区域继续原样保护。',
      '40种风格不再压缩到少数构图组；一双鞋可使用一种主风格和零至两种相容辅助风格，辅助风格只贡献明确的从属形态或表面层次。',
      '认证参考改为设计可能性，只迁移一种相容的形态、尺度、方向、疏密、边缘或连续关系；不再锁定构图、覆盖范围、配色和工艺。',
      '参考图与参考配色完全解耦；配色重新只根据原鞋底色、独立综合色彩关系与当前构图选择，同一参考可产生多套配色。',
      '点睛、单区、局部分组、方向联动和长幅全景与构图类型解绑；A／B／C中的主场与覆盖方式可在不同鞋型和不同设计语言之间重新组合。',
    ],
  },
  {
    version: 'V3.88', date: '2026-10-07', title: '单一视觉主导与单向设计合同',
    items: [
      '主图流程收敛为原鞋事实、可设计表面、唯一视觉主导、覆盖范围、单一配色、可选符号、相容工艺和最终核验；后一步不得重新决定前一步。',
      '参考主导稿直接从参考DNA确定构图家族和工艺语言，主风格只调节情绪与边缘气质；自由风格稿才独立选择构图和工艺，删除同一稿中的双构图与双工艺竞争。',
      '参考图颜色不再自动覆盖配色方案；每稿只有一份综合色彩合同，参考、风格和工艺均不得提供第二套颜色。',
      '构图候选改为按图形、色面、结构、表面、渐变、符号、层级和光学等干预家族平衡，不再固定一半候选为大色场。',
      '符号只在所选构图需要时出现，不再为批次数量强制配额；一旦选用，就作为具体主形或从属识别层执行。物理结构、材质、Logo和五视图迁移保护保持不变。',
      '已通过233项功能测试、类型检查、1—30款队列并发检查和正式构建，并发布到原网站。',
    ],
  },
  {
    version: 'V3.87', date: '2026-09-30', title: '参考图进入实际生图链',
    items: [
      '修复A／B／C参考鞋只被压缩成文字DNA、主图模型实际看不到参考设计的问题；有设计图的启用资料现在会随原鞋一起进入主图生成。',
      '原鞋左外侧仍是唯一编辑画布；参考图只提供主图形家族、轮廓、尺度、疏密、留白、边缘、纹样、笔绘、做旧、拼贴和表面质感。',
      '禁止从参考图迁移鞋型、裁片、材质、Logo、品牌文字和结构，未选区域与保护区域继续严格保留原样。',
      '删除会把参考设计削弱为普通换色的“不得复制具体图案”表述，改为保留视觉机制并排除品牌、文字、鞋型和结构复制。',
      '设计库视觉图片读取失败时自动退回文字DNA，不阻塞整批任务；五视图和局部返修不会再次读取参考图，避免二次重新设计。',
    ],
  },
  {
    version: 'V3.86', date: '2026-09-30', title: '覆盖强度与独立工艺组合',
    items: [
      '设计范围改为点睛、聚焦、局部分组、跨区联动和长幅全景五种覆盖强度；单一区域也可以成为完整方案，不再强制每稿修改至少三个表面。',
      '未进入主锚点、连续节点或回声节点的区域成为明确保护区，必须保留原材质、底色、纹理、光泽、Logo与结构边界。',
      '工艺从构图中拆为独立变量，新增十类表面表达；同一构图可组合不同工艺，同一工艺也不会反向扩大设计范围或改变材料。',
      '候选基因组同时平衡覆盖强度、构图、配色、工艺、符号与风格，不再用修改表面越多作为优先标准。',
      '原鞋颜色成为主色、对比底、留白或负形角色；选中泡棉等材质只开放匹配表面的工艺权限，不代表该区域每稿必须改色。',
    ],
  },
  {
    version: 'V3.85', date: '2026-09-30', title: '原鞋事实基线与材质权限解耦',
    items: [
      '原图成为鞋型、裁片、接缝、材质身份、底色和保护区的唯一事实来源；自动轮廓与数值分区只用于寻找区域，不再被表述为结构或材质识别结论。',
      '材质选择只定义原图中已确认同材质、并已进入构图的表面可采用什么工艺；不再根据泡棉、网面、薄膜等选项反推鞋型、扩大设计面或替换材料。',
      '所有材质共用同一套明确结构边界与保护区；材质之间只保留真实工艺、纹理和细微收边差异，未选中、材质不匹配或边界不清的区域完整保留原底色。',
      '开放网面改为默认保持原样；只有构图明确到达同一块已确认网面时才允许小范围低覆盖延续，删除为了避免留白而自动改色的旧要求。',
      '泡棉侧墙、中腰承载面和空白画布配色都增加逐面确认门槛，防止综合色彩比例越过未选区、保护区或材质不明区。',
    ],
  },
  {
    version: 'V3.84', date: '2026-09-30', title: '设计与五视图流程去伪存真',
    items: [
      '主设计收敛为五步：读取原鞋结构与材料、确认可设计面、提炼视觉语言、完成主辅端面联动、按原色与风格落地配色／Logo／工艺并校验。',
      '任务卡只保留意图、视觉语言、参考证据、颜色、单一构图、辅助层和材料；完成标准并入构图，保护边界只在服务端表面图出现一次。',
      '五视图只执行定格迁移：先锁定左外侧，再按原始内侧结构生成左内侧，最后由双主稿生成后跟、45°和俯视；不再重新选风格或构图。',
      '删除已被新版协议提前截断、实际永远不会执行的旧内侧／后跟／45°／俯视分支，以及重复的五视图保护段和错误的主稿参考描述。',
      '主设计、派生迁移和局部返修各自只有一个入口：主设计不虚构DESIGN_MASTER，派生图不读设计任务卡，返修不重新迁移整套设计。',
    ],
  },
  {
    version: 'V3.83', date: '2026-09-29', title: '符号语言恢复为可见设计层',
    items: [
      '原创符号场不再被大片色场候选持续淘汰：五款批次至少两款、十款批次至少三款使用真正的符号主导构图。',
      '单款不强制符号；普通可用构图约一半启用符号层，仍保留纯色、渐变、结构、材质和极简方案。',
      '一旦符号层被选中，必须实际画出一组统一、清楚、可识别的从属符号，不能只写在说明里或退化成随机散点。',
      '符号根据风格选择文字编号、编码路径、情绪图形、手工痕迹、重复纹样、Logo同构或氛围微记之一，并服从主构图与既定配色。',
      '符号仅限允许的实体表面，不进入鞋舌、鞋口、接地外底、金属Logo或开放网面，不新增实体配件，也不复制品牌、IP或现成作品。',
    ],
  },
  {
    version: 'V3.82', date: '2026-09-29', title: '旧款升级与跨视图细节锁定',
    items: [
      '已保存左内侧及至少四个原鞋角度的V3.4—V3.80旧款可自动升级，保留左外侧设计主稿与原图证据，清除旧派生图后按当前双主稿流程重生。',
      '旧右外侧协议和无法确认第二侧身份的早期旧稿继续隔离，禁止把右外侧误当左内侧生成。',
      '生成前分别登记大色块、细描边、窄包边、渐细线、中底连续线、小Logo、材质效果和端点；细节与大色块具有同等迁移优先级。',
      '后跟可保留真实可见的侧肩短线段但不得擅自延伸到中心；45°逐面核对所有可见细线、宽度和终点。',
      '新上传原图最长边提升至2400像素，JPEG质量提升至92%，降低细线和材质纹理在输入阶段的损失。',
    ],
  },
  {
    version: 'V3.81', date: '2026-09-29', title: '五视图依赖与返修解耦',
    items: [
      '左内侧失败或删除后仍可直接选择重试；重新生成后跟、45°或俯视而缺少左内侧时，系统自动先补左内侧，不再进入不可重试状态。',
      '删除、返修或重新生成左侧任一定格主稿时，所有依赖它的旧角度自动清除，防止新旧主稿与旧派生图混用。',
      '首次视图迁移与原位返修使用两套独立指令；返修只编辑当前图片点名区域，不再重新执行外侧到内侧的设计迁移。',
      '移除俯视图“变化不够大就强制重生”的旧检查；侧面设计在俯视不可见时允许保留原图，避免无依据新增图形和额外等待。',
      '五视图说明精简为生成顺序、画布来源、双主稿依赖、结构适配和保护区五项，删除已经失效的旧边界描述。',
    ],
  },
  {
    version: 'V3.80', date: '2026-09-29', title: '左内侧多视图结构迁移',
    items: [
      '左内侧生成除读取左右侧原图和左外侧设计稿外，也读取已上传的后跟、45°与俯视原图，用来判断鞋头、鞋跟的真实转折、接缝连接和内外侧结构差异。',
      '鞋头与鞋跟允许为了整鞋美观把左外侧设计自然延续到内侧，并可按内侧真实裁片调整边界、比例和落位；视觉语言、颜色顺序、方向和工艺效果必须同源。',
      '结构适配不能变成重新设计：不得新增独立图形、配色、包头、后跟焦点或Logo处理，内侧特有的裁片、接缝和细节保持原图。',
    ],
  },
  {
    version: 'V3.79', date: '2026-09-29', title: '左内侧端点拓印',
    items: [
      '未勾选内外侧同设计时，左内侧只允许沿鞋头或鞋跟真实转折边做窄幅端点拓印；相同颜色不再被视为延续。',
      '端点延续必须保持外侧源图在边缘处的颜色顺序、边界高度、线宽、方向、密度和材质层，禁止生成独立包头、后跟色块或呼应图形。',
      '旧协议稿继续生成时会清除左内侧及后三个派生角度，避免保留由旧规则产生的重新设计。',
    ],
  },
  {
    version: 'V3.78', date: '2026-09-29', title: '左右侧双定格主稿',
    items: [
      '五视图改为两张并列定格主稿：先锁定左外侧最终图和左内侧最终图，再生成双脚后跟、整双鞋45°和俯视图。',
      '后三个角度都同时读取左外侧与左内侧的原图／最终图对照；后跟不再只依据左外侧，两个侧面的端点状态必须在真实后跟结构上准确汇合。',
      '旧角度协议稿点击继续生成时自动保留左外侧主图、清除旧派生图并升级到双定格协议；新任务必须包含左外侧与左内侧原图。',
    ],
  },
  {
    version: 'V3.77', date: '2026-09-28', title: '左内侧镜像选项与方向硬锁',
    items: [
      '每张左外侧主稿在生成五视图前可选择“左内侧与左外侧同设计（镜像）”；默认不选择。',
      '选择后只把左外侧设计按鞋体中轴映射到对应内侧表面，左内侧仍严格使用上传的左内侧原图画布，不翻转照片、不替换成外侧视角。',
      '不选择时左内侧主体保持原鞋，只允许真实设计到鞋头或鞋跟端点的内容自然包绕；45°和俯视图统一继承最终左内侧状态。',
    ],
  },
  {
    version: 'V3.76', date: '2026-09-28', title: '左内侧单一真值与组合视图继承',
    items: [
      '五视图改为有依赖的生成顺序：先完成左内侧，再生成整双鞋45°和俯视图；后两者不再独立判断内侧设计。',
      '45°与俯视图同时读取左内侧原图和左内侧最终图，只复制两者之间真实存在的内侧变化；左内侧未改变的区域在两个组合视图中都不得添加。',
      '左内侧生成失败时暂停45°与俯视图，避免两个角度生成不同内侧；双脚后跟仍可独立按左外侧端点生成。',
    ],
  },
  {
    version: 'V3.75', date: '2026-09-28', title: '五视图差异遮罩与内侧禁创作',
    items: [
      '左内侧、整双鞋45°和俯视图同时接收目标角度原图、原始左外侧与设计主稿；先比较原始左外侧和主稿，只把真实新增设计识别为可转移差异。',
      '鞋头与鞋跟延续改为端点复制：只有设计差异实际触及物理端点才延续，并保持端点颜色、边界顺序、笔触方向和表面效果，不再重新解释成另一套图案。',
      '45°内侧禁止新增鞋头强调、镜像线条和同色补画；俯视图用鞋带中线区分内外侧，内侧除真实端部包绕外完整保持原图。',
    ],
  },
  {
    version: 'V3.74', date: '2026-09-28', title: '情绪价值商品命名',
    items: [
      '每种风格的商品名由三个扩展到六个基础标题，新增勇气、自由、热爱、陪伴、松弛、希望、成长和自我表达等可感知的情绪价值。',
      '名称先表达画面和人物状态，再考虑避重扩展；不再依赖同一批月、雾、序曲、回响式词尾制造表面差异。',
      '名称仍与设计风格对应，同时避开工艺、部位和执行术语，让客户看到的是可以认同、记住并愿意购买的主题。',
    ],
  },
  {
    version: 'V3.73', date: '2026-09-28', title: '主图双通道与拥堵自动降速',
    items: [
      '主图批次不再因自定义中转站固定为单张串行；在有等待任务时最多同时发送两张，第一张等待期间第二张可以继续生成。',
      '图片服务返回拥堵或限流时继续启用冷却、错峰与单次自动续跑，避免用无上限并发换取表面速度。',
      '内部DNA组合、结构分析和设计库读取不增加图片请求；主图完成后五视图仍保持按需生成。',
    ],
  },
  {
    version: 'V3.72', date: '2026-09-28', title: '主图优先与五视图按需并行',
    items: [
      '批量设计只生成左外侧主图并立即展示，不再自动生成其余成品角度；只有设计师主动点击“生成／继续五视图”时才开始派生。',
      '五视图派生在图片服务允许时最多同时生成两张；配置自定义中转站时继续自动降为单张，避免并发拥堵和长期卡住。',
      '设计卡片把主图放大检查、查看五视图和生成五视图分开，查看页面本身不会产生图片请求。',
    ],
  },
  {
    version: 'V3.71', date: '2026-09-28', title: '完整设计基因组与空白画布模式',
    items: [
      '每批成图前，系统先在内部组合至少16套由结构落位、1—3种风格、构图、参考、配色、Logo角色、工艺与符号组成的参数候选，再按本鞋适配度、整鞋联动和组合差异筛选；这些候选不是16张鞋图，最终只生成你选择数量的实际设计图。',
      '普通单色、低对比原鞋进入空白画布模式：原色只作材质证据、负形或间隔，优先选择大胆主形、开放演化和至少三个表面的联动。',
      '历史使用次数只在成图成功后记录，不再排除风格、配色、参考或构图；删除近期颜色禁用和历史成图负面描述。',
      '相似度不再触发保持同一DNA的小幅变异；只有字节完全相同的图片重生一次，避免越生成越趋同。',
    ],
  },
  {
    version: 'V3.70', date: '2026-09-28', title: '批次完成状态与原鞋保护修正',
    items: [
      '图片返回后立即把卡片更新为完成；设计保险箱改为后台合并保存，不再让大批次存储队列把成图长期卡在“设计中”。',
      '自定义中转站改为单张顺序发送，其余稿件保持等待状态，避免两个长任务同时占用中转服务。',
      '主图明确为表面设计：鞋型、裁片、接缝、孔洞和原材质身份不可改变；轮廓自动纠正仍失败的图片直接退回。',
      '非金属Logo改色只适用于任务卡明确选中的外侧可设计实体面；鞋舌标、鞋口软包标、内里标和拉环标始终保持原样。',
    ],
  },
  {
    version: 'V3.69', date: '2026-09-28', title: '设计指令解锁与精简',
    items: [
      '配色选择删除风格色相偏好，只依据原鞋底色、认证色种、当前构图和长期少用关系；历史百分比只表示主辅强调层级，不再作为固定配额',
      '每双鞋统一为1—3种风格，辅助风格最多两种且每种只承担一个从属职责',
      'C组参考、动态配色和开放演化取消固定每第五稿位置，改为少用优先的随机选择，降低批次模板感',
      '主图任务卡与服务端删除重复的面积、反退化、跨视图和完成度说明，只保留一条创作主线、一张构图关系图、一套材质覆盖规则和一套物理边界',
    ],
  },
  {
    version: 'V3.68', date: '2026-09-26', title: '生成流程去重与七段任务卡',
    items: [
      '修复实时规则在草稿DNA与发送阶段使用不同标题、导致同一规则重复附加的Bug；发送前统一删除旧副本，只保留最多4条、每条限长的补充例外',
      '任务卡合并重复的动态关系图与空间落位，删除不参与当前创作的款型性别推断、重复配色范围和重复跨视图说明；无单款意图时不再发送空白说明',
      '最终任务卡收敛为设计师意图（可选）、创作核心、认证参考、认证配色、单一构图、辅助语言、材料与完成门槛；生产边界继续只在服务端保留一份',
      '认证配色摘要缩短为原鞋底色、认证色种、关系、目标比例、允许微调和节点映射，避免同一颜色规则被三种语言重复解释',
      '服务端把结构DNA限制在6000字符，避免历史规则或异常长资料重新压过当前任务卡',
    ],
  },
  {
    version: 'V3.67', date: '2026-09-26', title: '线上设计库自修复与主图创意任务卡重构',
    items: [
      '直接读取正式站点D1后确认V3.66部署包虽然包含C组迁移，但线上数据库实际为0条C记录；设计库读取现改为自动校验并幂等补齐12套C组DNA，不再依赖托管迁移是否执行',
      '最终生图提示删除重复流程、保护和完成度说明，收敛为一张按创意核心、认证参考、配色、关系图、辅助风格、材料和完成门槛排序的任务卡，每段限制长度并把认证参考放在截断前端',
      '认证参考的表达不再被主风格覆盖；参考主形完整保留，主风格只追加边缘、方向、尺度、疏密和情绪转译',
      '主图明确要求主锚点占可设计可见实体面的约35%—70%，先形成远看明确的大场、图形、Logo关系或长路径，禁止退化为逐片换色、普通描边和零散小点',
      '服务端主图保护规则压缩为一套边界，继续锁定鞋舌、鞋口、拉环、快速鞋带、金属Logo和接地外底，同时降低重复禁令对创意执行的压制',
    ],
  },
  {
    version: 'V3.66', date: '2026-09-26', title: 'A/B/C参考DNA执行链与C组正式入库',
    items: [
      '复查确认V3.65只增加了静态构图与颜色常量，C组43张对照图没有形成可被批次抽取的数据库记录；现按12种可复用视觉机制正式写入完整Design DNA，同构色稿合并而不重复加权',
      '认证参考不再只发送名称、含义和一句构图说明；实际生成同时读取形态与密度、区域关系、Logo关系、主辅色面积级差、方向、留白和跨部位呼应',
      '参考主导稿由参考DNA确定唯一主构图，主风格只负责边缘、方向、尺度、疏密和情绪转译，辅助风格冲突时删除，解决两个主形互相覆盖后退化成普通换色的问题',
      '五款以上批次每五稿安排一稿轮换C组新机制，20款至少四稿会真实获得C组完整DNA；其余稿件继续使用A、B及原有认证资料，避免新资料垄断设计',
      '骨架窗口构图补充底图与骨架一主一辅的执行层级，禁止两个层面都留白；C组实体绑带、坠饰、蝴蝶结和扣件继续只转译为二维表面关系，不改变鞋体结构',
      '209项自动测试、生成队列验证、类型检查和正式生产构建全部通过',
    ],
  },
  {
    version: 'V3.65', date: '2026-09-26', title: 'C组设计语言、颜色种子与鞋型转译扩充',
    items: [
      '按43张原始像素设计前后对照提炼新增能力，不增加近义主风格，避免把黑、蓝、紫泼墨等同构色稿误算成不同风格',
      '新增材料密度流、骨架窗口底图和品牌载体纹样三种构图DNA，实体面、网面、骨架、Logo与品牌条纹按材料形成清楚主次',
      '新增前后冷暖对话、同色材质层级、暗底发光色和近白技术层次四种配色关系，并补充星尘银蓝、青橙赛车、地升紫、酒红烟灰、近白银灰镭射和美拉德等认证颜色种子',
      '骨架鞋在骨架主导与窗口底图主导之间二选一；宽厚泡棉侧墙作为连续节点时保持有效视觉强度，网面低覆盖表示透明或稀疏参与而非自动留白',
      '参考中的链条、吊坠、额外绑带、扣件和蝴蝶结不进入设计能力，鞋舌、鞋口、金属Logo、快速鞋带与接地外底继续保持原样',
      '206项自动测试、生成队列验证、类型检查和正式生产构建全部通过，V3.65已发布到正式站点',
    ],
  },
  {
    version: 'V3.64', date: '2026-09-26', title: '泡棉鞋帮参与、保护边界与白鞋表达修正',
    items: [
      '选择中底泡棉后，每款先目测鞋帮高度、厚度、长度和有效面积；低像素、阴影、裁切或自动漏检不能再直接判成细薄或无需设计',
      '宽厚鞋帮每稿完整参与；中等及低置信度鞋帮在大批次中至少约三分之二获得主动参与任务，确认细薄时才降为长衔接或有意原色空间且不人为画厚',
      '鞋舌、鞋舌包边与车线、鞋口边缘、滚边、内里及完整领口包裹片按真实接缝锁定，边界不清时在可设计侧保留窄缓冲',
      '图形、色场、材质层级、Logo、负形和模块构图不得退化成通用线条、普通描边、简单两色碰撞或逐片换色；白色原鞋只承担一种配色角色',
      '20款鞋帮参与配额已加入自动验证；204项测试、生成队列、类型检查和正式构建均已通过，已发布到正式站点',
    ],
  },
  {
    version: 'V3.63', date: '2026-09-26', title: '可选符号语言与主题化文字编号',
    items: [
      '符号明确为与色块、渐变、路径和材质层次并列的可选设计语言；只有真正选择“原创符号场”时才必须使用符号，大图形、喷绘手势和远近层级不再被强制追加符号',
      '新增文字标记、编码路径、情绪图形、手工痕迹、重复纹样、品牌衍生和氛围微记七类风格匹配语言，使用时只选一个统一语系并服从主构图',
      'AI可自动创作有明确主题含义的短句、日期、数字和编号；文字必须完整可读，不得生成乱码、仿冒品牌信息或虚假功能说明',
      '骷髅、刀片轮廓和拳套徽记只在暗黑、朋克、废土、重金属或硬核风格中低频出现，限定为非血腥的扁平表面图形，不成为固定公式或实体配件',
      '202项测试、生成队列、类型检查和正式构建均已通过',
    ],
  },
  {
    version: 'V3.62', date: '2026-09-25', title: '独立设计对话与三款比较',
    items: [
      '左侧新增“独立设计对话”，替代原有实时规则输入位置；可按主色、重点部位或主题新生成3款，也可选择已有设计原位增减和调整元素',
      '独立对话与自动批次使用不同入口和任务锁；新生成的3款不改变批次数量，修改时只替换所选设计主图',
      '指定主色时以其承担综合色彩主导角色，并从认证颜色种子选择相容辅色与强调色；指定部位时优先纳入主锚点或连续节点',
      '单款想法随设计保险箱保存并在意外关闭后恢复；整组换成新鞋照片时自动清空，防止跨鞋串用',
    ],
  },
  {
    version: 'V3.61', date: '2026-09-25', title: '动态构图关系与完整度解锁',
    items: [
      '解除固定一个主表面加一个从属表面的数量上限，改为每稿一张动态关系图：1个主锚点、0–2个连续节点、1–3个回声节点，并按鞋型在3–6个结构触点间变化',
      '每个肉眼明显的大面积可设计实体面都必须被归类为主锚点、连续节点、回声节点或有明确作用的原色空间，避免无理由留白形成半成品',
      '宽厚鞋帮必须成为主锚点或连续节点；低像素、阴影和裁切造成覆盖率偏低时，强制回看可见厚度、高度、长度和有效面积',
      '配色角色与动态关系图同步落位，保留认证种子的综合色彩比例级差，并以1／5／10／30稿批次检查结构完整度和组合多样性',
    ],
  },
  {
    version: 'V3.60', date: '2026-09-25', title: 'Logo可见性锁定与意外关闭恢复',
    items: [
      '所有原鞋可识别Logo与文字标识必须继续存在、清晰可读并保持原位置；未被本稿选中时完整保持原图，选中改色时必须保留明度、色相、边缘或凹凸反差',
      '主稿、重新设计和衍生视图统一禁止覆盖、抹除、替换Logo，或让Logo与承载面同色后视觉消失',
      '设计保险箱改为350毫秒合并中间状态，只保存最新快照，避免大批次反复写入整批大图形成长队',
      '每张主图、五视图、返修图和重新生成图在标记完成前先写入保险箱；页面进入后台或意外关闭时立即刷新最新快照',
      '并行生成时使用串行成图落盘，避免两个同时完成的任务互相覆盖恢复记录',
    ],
  },
  {
    version: 'V3.59', date: '2026-09-25', title: '长期多样性调度与真实避重',
    items: [
      '主风格、辅助风格组合、构图、参考血缘、配色来源、色彩家族和配色关系改为按账号长期统计；两台电脑共享使用记录，不再在候选池用完后整体重置',
      '每稿仍以认证风格、认证配色和参考图为创作种子；主风格参与认证配色相容排序，照片承担构图时继续绑定其原始主辅色、比例、方向与留白',
      '认证照片的配色关系锁定为资料真实关系，排重不得重新贴错标签；成功显示的成品才计入长期使用次数，失败稿与中止稿不占用种子',
      '当前批次已完成稿立即进入后续稿避重；完全重复、构图高度相似或配色分布高度相似时自动重生一次',
      '修复内部指纹碰撞只改编号、不改设计的问题；碰撞时必须实际改变主形尺度、推进方向、负形或综合色彩角色落位',
    ],
  },
  {
    version: 'V3.58', date: '2026-09-25', title: '艺术化产品命名独立层',
    items: [
      '设计名称从风格、构图、区域和工艺说明中完全拆开，只保留可直接作为产品名使用的艺术化标题',
      '名称以主风格和相容辅助风格对应的诗意词库为种子，不再拼接喷涂、渐变、路径、鞋帮、侧墙、Logo等执行术语',
      '增加月汐、晨雾、薄暮、星屿、序曲、回响、来信、余韵等艺术化扩展，在批次与历史稿件间继续避重',
      '设计风格与配色关系仍由卡片另外两项准确展示，产品名只负责表达意境、情绪和主题',
    ],
  },
  {
    version: 'V3.57', date: '2026-09-25', title: '连续表面家族与冲突清理',
    items: [
      '对照A、B两组89张原尺寸参考图，确认旧流程把鞋头、中腰、后跟和鞋帮拆成多个独立任务，模型为同时满足清单而缩小每处设计，形成只有配色、缺少整体主形的半成品',
      '七段式区域改为分析证据，不再直接充当编辑遮罩；生成前用全部上传视图建立锁定层、实体可设计层、条件参与层和连续关系层',
      '每稿只执行一个连续主表面家族和一个从属家族；鞋头、后包、骨架、Logo承载面与鞋帮按真实材料、部件和接缝自然延续，不再额外叠加FRONT、REAR、LOWER小任务',
      '宽厚鞋帮必须成为主家族或唯一从属家族；中薄鞋帮按构图自然衔接，侧墙叙事选中时薄鞋帮也可以成为完整长路径，不再把可选误解为刻意避开',
      '开放网面与致密闭合针织分开处理；跨材料构图按真实缝隙分段对位，不填平孔洞、车线和层叠',
      '归档与新四层表面地图重复或冲突的旧实时边界规则，保留认证风格、配色种子、禁止新增附件及核心结构保护',
    ],
  },
  {
    version: 'V3.56', date: '2026-09-25', title: '颜色种子与风格语言贯通',
    items: [
      '审计正式设计库：固定认证配色25种、独立配色关系8类、认证风格40种；动态资料只有具备完整HEX、角色、比例和配色关系的结构化DNA才可作为颜色种子',
      '每五稿四稿优先使用动态认证颜色；参考照片承担构图时，同一照片的主辅色、比例、方向与留白同步绑定到该稿，不再拆成两条随机来源',
      '修复概念词与模糊palette被误当具体颜色的情况，并恢复线上遗漏的B组认证参考DNA，减少中性色与少数固定配方反复出现',
      '照片分析保留小面积高综合色彩强调色，避免白、灰、黑和阴影把蓝、橙、红、紫等关键关系挤出前六色',
      '照片Design DNA升级为V5；管理员打开设计库后会自动顺序重析既有V4照片记录，让新综合色彩提取真正进入现有资料库',
      'V3.49主风格形态语法升级为成图可见的执行合同；空间落位只决定主形放在哪些真实裁片，不能再用通用色块、渐变或模板覆盖风格语言',
    ],
  },
  {
    version: 'V3.55', date: '2026-09-25', title: '设计卡片信息精简',
    items: [
      '设计稿卡片只保留设计名称、设计风格和配色关系三项，删除主设计区、整鞋关系与构图身份的界面展示',
      '配色关系只显示综合色彩关系名称，旧稿中附带的资料来源、参考名称和时间不再出现在卡片上',
      '主设计区、构图、结构分析与制作数据继续在后台参与生成，不因界面精简而丢失',
      '设计名称继续根据主风格、辅助风格、构图特点与趋势线索生成，并在当前批次和历史稿件中避重',
    ],
  },
  {
    version: 'V3.54', date: '2026-09-24', title: '主风格加0–3相容风格与配色解锁',
    items: [
      '找到新稿过度简单的直接锁点：辅助风格计划和任务卡都把数量强制截成0或1种',
      '每稿改为1个主风格配合0–3个互相相容的辅助风格，同批轮换0、1、2、3种辅助数量',
      '每个辅助风格只承担次级形态、表面层次、构图反差或Logo近看细节中的一项，主风格继续控制主题和主形',
      '无辅助风格的稿件也必须完成远看主形、中距离主辅关系和近看细节，禁止退化为普通换色',
      '修复照片Design DNA原始配色关系被综合色彩分类名覆盖的问题，原始冷暖、比例和方向关系完整传入生图',
      '配色比例适配放宽到每个角色约±12个百分点，必要时只从种子关系推导一个不超过12%的过渡色',
      '189项自动检查、类型检查和正式构建全部通过',
    ],
  },
  {
    version: 'V3.53', date: '2026-09-24', title: '完整参考图分帧与综合色彩关系保真',
    items: [
      '逐张放大核对 A／B 文件夹 89 条记录、75 个去重案例，并同时比较外侧、内侧、俯视、后跟、成对视图及定制前后状态',
      '修复超长参考图按最长边缩成窄小图片的问题：现在保持有效宽度，自动拆分长图中的多个画面，并分别保持比例分析',
      '资料库 DNA 改为汇总全部画面，记录跨视图主辅色、重点部位和延续关系，不再只用第一张压扁画面代表整双鞋',
      'Design DNA 升级为 V4，管理员打开设计库时旧版照片记录会自动重新分帧解构',
      '认证参考的构图、主辅色面积级差、方向、留白及跨材料连续关系现在作为一套创作种子保留，综合色彩家族只作核对，不再随机覆盖来源关系',
      '生成左外侧主稿前新增整鞋视图计划：预先确定外侧主叙事、前端衔接、俯视边缘、后跟收口、鞋帮连续关系和允许区域内的内侧弱响应',
      '继续维持每五稿四稿沿认证资料重组、一稿沿单一方向渐进演化，避免大部分稿件脱离已验证设计重新起步',
      '189 项自动检查、类型检查和正式构建全部通过',
    ],
  },
  {
    version: 'V3.52', date: '2026-09-24', title: '宽厚鞋帮识别与强制完整设计',
    items: [
      '找到厚底仍只有少量设计元素的直接原因：大鞋帮成为MAIN或SUPPORT后，专属的大面积必做说明曾被省略，只剩通用主辅描述',
      '大鞋帮现在始终获得独立SIDEWALL必做职责，即使同时是MAIN或SUPPORT，也必须覆盖可见长度的大部分，不能用小色块、短线、细边或Logo点缀交差',
      '原鞋结构分析由224×168提高到448×336，增强泡棉侧墙、鞋面与接地外底的垂直边界信息',
      '手动选择中底泡棉后，原始左外侧实图成为厚度最终依据；肉眼明显宽厚连续时可覆盖中薄数值判断并按大鞋帮执行',
      '真正细薄的鞋帮仍可只作轻量衔接，不会为了满足规则被画厚；接地外底继续保持原样',
    ],
  },
  {
    version: 'V3.51', date: '2026-09-24', title: '单一创作主线与真实资料配色',
    items: [
      '认证风格、主题、配色和参考图继续作为主要创作来源：每五稿四稿沿资料血缘重组，一稿只沿一个创意轴逐步演化',
      '每稿收敛为一个主风格、最多一个辅助风格和一个空间动作；删除重复的视觉重心、边缘、节奏、联动语法和配色落位指令',
      '配色直接保留每日趋势与资料库中的真实色相，再选择一种兼容的配色关系适配原鞋底色；不再被通用固定色谱覆盖',
      '区域任务改为按鞋动态分配：MAIN与SUPPORT必做，前端或后端按稿选择；大鞋帮必须参与，中薄鞋帮只在主构图自然经过时衔接',
      '成图后只对完全相同的图片自动重生一次；构图或颜色相似只提示人工判断，不再用固定面积和跨区数量反向推翻设计',
    ],
  },
  {
    version: 'V3.50', date: '2026-09-24', title: '原鞋底色驱动的八类独立配色关系',
    items: [
      '综合色彩从风格系统中完全拆出：风格只决定形态与构图，不能指定、否决或追加颜色',
      '新增八类配色关系库：无彩明度、中性底单强调、不等面积撞色、定向邻近渐变、低饱和土色、金属体系、粉彩多色和做旧综合色',
      '先识别原鞋深底、浅底或有色底，再按适配权重随机选择；同批优先轮换不同关系，避免十款趋同',
      '执行顺序改为先完成可设计面与整鞋联动构图，再把主色、辅助色、点睛色和留白分配到既定表面',
      '删除辅助风格的配色延伸职责、风格综合色域输入和先选色后构图旧逻辑，保留原鞋色作为可辨锚点',
    ],
  },
  {
    version: 'V3.49', date: '2026-09-24', title: '四十种风格形态语法与一至三风格组合',
    items: [
      '为全部40种风格补齐意义、固定形态语法和原创符号边界；风格不再只提供颜色与一句气质描述',
      '每稿可采用1种、2种或3种相容风格：一个主风格决定整鞋骨架，零至两个辅助风格各自只承担一种从属职责',
      '固定形态说明进入实际生图任务；主风格控制形态、方向、尺度、边缘和密度，辅助风格只补充次级形态、构图反差、配色或近看层级',
      '设计流程统一为原鞋分析、可设计面确认、风格主辅、形态语法、主辅端面、整鞋联动，最后确定配色、Logo、细节与工艺',
      '组合风格必须共用一个主题和一套联动构图；发生冲突时删除辅助风格，不为凑足数量堆叠图案',
    ],
  },
  {
    version: 'V3.48', date: '2026-09-24', title: '风格驱动的整鞋联动与鞋帮实检',
    items: [
      '生成顺序改为先从主风格提炼形态、路径、边缘、密度和节奏，再按本鞋真实结构选择2—4组可设计表面承载同一视觉骨架',
      '除精准极简外，联动设计覆盖约三分之一至二分之一的可设计外侧表面；鞋头、中部、后部和已选鞋帮按主次协作，相同颜色重复不再算联动',
      '修复非接地中底侧墙与接地外底共用同一区域编号的冲突；鞋帮可以设计，接地外底继续锁定',
      '选择EVA／PU后，大、中、薄鞋帮只要可见就必须按体量参与；薄鞋帮可轻量处理但不能整块原样',
      '新增成图区域验收：检查已选鞋帮是否实际变化，以及设计是否覆盖足够的前、中、后、下方联动区域；缺失时自动重做并标记未完整稿',
    ],
  },
  {
    version: 'V3.47', date: '2026-09-24', title: '扩展视觉语言并取消新增绑带',
    items: [
      '修复制作预案把鞋帮方法缩成描边、留白、飞溅和笔绘四项的问题；这些方法改为按构图需要选用，不再成为默认收尾',
      '新增咬合模块、透明叠色、密度矩阵、有机网络、光影浮层和套印回声六类主构图，并扩展硬边嵌色、错位套色、材质光泽、定向擦染和渐变路径等制作语言',
      '每稿制作语言直接跟随本稿主构图，避免所有风格最后都收敛成描边、喷点或手绘笔触',
      '完全取消新增绑带能力；任何鞋型都不得生成原鞋不存在的绑带、包绕带或外附件，参考中的带状关系只转译为原表面二维色带或图形',
      '历史绑带准入规则归档，现有鞋楦、裁片、鞋带路径和所有保护边界继续保持',
    ],
  },
  {
    version: 'V3.46', date: '2026-09-24', title: '生成指令收敛与冲突消除',
    items: [
      '生图指令收敛为两层：任务卡只给一份本鞋结构方案，服务端物理边界表只判断哪里能做；不再重复选择主路线或反复下达鞋头、鞋帮与Logo任务',
      '删除“所有可见区域都必须参与／不得有原色孤岛”与“未选实体可以保持原样”的冲突；结构方案外的合格实体可作为有意留白',
      'MAIN、SUPPORT、FRONT、REAR、LOWER、LOGO成为唯一必做角色表；大EVA／PU鞋帮职责继续保留，但不会扩展到未选材质或保护区',
      '辅助风格由最多两种收敛为最多一种；实时规则按名称与内容去重并以最新版本为准，避免旧规则重复进入每稿',
      '验证：自动测试、批量队列模拟、类型检查和正式构建全部通过',
    ],
  },
  {
    version: 'V3.45', date: '2026-09-24', title: '结构自适应整鞋闭环与 Logo 点睛',
    items: [
      '每稿在主设计区之外按当前鞋型与材质完成前端回应、后端收口和下方承托，解决中部有设计而鞋头、后跟或鞋帮像半成品的问题',
      '已选EVA／PU且实图占比达到大鞋帮级别时，每稿都必须让鞋帮本身参与；中等鞋帮承担承托或主动负形，薄鞋帮只需轻量处理，规则不会套用到所有鞋型',
      '闭合实体鞋头可完整作低强度回应，开放网面只作低覆盖延伸；有独立外后跟就在该裁片收口，没有则在最后一个合格后腰裁片结束',
      '非金属Logo增加点睛、主视觉和同构放大三种角色；鞋头或后跟小Logo改色可完成小面积端部职责，但不能替代大鞋帮或大块空白裁片',
      '验证：181项自动测试、批量队列模拟、类型检查和正式构建全部通过',
    ],
  },
  {
    version: 'V3.44', date: '2026-09-24', title: '按鞋分析主设计区与 Logo 同构设计',
    items: [
      '撤下固定12种视觉概念抽签；每款先读取实际材质、原色、Logo、裁片面积、接缝和视觉重心，再决定主设计区与辅助区',
      '主设计优先落在外侧中腰、后腰、独立外后跟、非接地鞋帮或非金属Logo；鞋头始终辅助，但闭合实体鞋头可在原裁片接缝内完整设计',
      '非金属Logo可整体改色、手绘、喷绘、渐变、描边或逐字母配色；Logo主导时允许在外侧实体面形成等比例同构放大、裁切或低透明回声',
      '金属Logo、高磨损前包边、开放网面和接地外底继续按真实材料与物理边界处理；设计卡片直接显示本鞋主设计区',
      '验证：180项自动测试、批量队列模拟、类型检查和正式构建全部通过',
    ],
  },
  {
    version: 'V3.43', date: '2026-09-24', title: '核心概念与设计灵魂生成器',
    items: [
      '每款先生成独立核心概念，再决定主风格、主构图和配色；概念包含视觉命题、主签名、隐藏线索与禁止退化条件',
      '新增12种可执行的视觉事件，包括静场破口、内层显影、形态迁徙、偏心引力、修补记忆与借界成形；都只改变表面视觉，不新增鞋体结构',
      '主构图改为核心概念的空间实现，去掉颜色后仍须能由独特形态关系、空间关系或视觉事件辨认，普通改色、渐变和线条不再算完整设计',
      '辅助风格从每稿强制一至三种改为零至两种，并在设计卡片显示核心概念，避免主风格被混合稀释',
      '验证：180项自动测试、批量队列模拟、类型检查和正式构建全部通过',
    ],
  },
  {
    version: 'V3.42', date: '2026-09-23', title: '设计指令去重与单一边界表',
    items: [
      '主稿指令收成“创意执行＋唯一物理边界表”两层，鞋头、网面、鞋帮、鞋口和接地底不再在多个优先级块中重复定义',
      '任务卡固定区分结构、主风格、主构图、配色、辅助风格、必做项、可选项和制作表面；REQUIRED必须完成，OPTIONAL可以不用',
      '结构候选只保留名称与主画布，工作室施工方法继续留在制作预案，不再塞入图片生成提示；骨架只在被选为主构图时出现',
      '删除旧顺序字符串替换、互相冲突的鞋头表述及五段未实际发送的旧视图提示，并增加指令清晰度回归测试',
      '177项自动测试、批量队列模拟、类型检查和正式构建全部通过',
    ],
  },
  {
    version: 'V3.41', date: '2026-09-23', title: 'A／B参考按鞋型结构与本工作室工艺重构',
    items: [
      '复核 A 组51张与 B 组38张：共89个文件、75组独立视觉证据；跨组13组重复，B组内部1组重复，重复图不再增加抽取权重',
      '设计顺序新增鞋型结构与画布识别，按板鞋平面裁片、多层跑鞋、网面骨架、厚泡棉侧墙、袜套针织、户外围包、模压洞洞鞋／拖鞋及Logo鞋带辅助路线执行',
      '制作预案新增“参考效果与本工作室工艺对照”，把整片改色、喷绘渐变、做旧、金属观感、泡棉侧墙、网面延伸和鞋带Logo分别转译为实际可试样工艺与保护边界',
      '设计库新增8条鞋体结构工艺卡；参考图中的接地底改色、整片开放网面染色和新增绑带／吊牌／鞋花继续只作视觉启发，不直接执行',
    ],
  },
  {
    version: 'V3.40', date: '2026-09-23', title: '所选中底泡棉进入批量硬配额',
    items: [
      '修复选择 EVA／PU 中底泡棉只代表允许、十款仍可能全部跳过鞋帮的问题；材质选择现在会生成实际参与计划',
      '选择该材质后，五款固定约两款、十款固定约四款、单款固定一款必须明显设计非接地鞋帮，其余方案保持构图自由',
      '强制鞋帮稿分别覆盖整段色场、方向渐变、连续长路径和结构分段；最终检查要求侧墙真实变化，不能用 Logo、鞋头或上方鞋面代替',
    ],
  },
  {
    version: 'V3.39', date: '2026-09-23', title: '鞋头三分区实际执行',
    items: [
      '主图先强制区分高磨损前包边、其上方鞋头鞋面与底部接地外底；前包边和接地底复制原图，不能再被外侧综合色误涂',
      '小型冲孔皮革仍判定为闭合实体鞋头鞋面；五款约两款、十款约四款明确要求在该原裁片内完成整片色场、完整构图或方向渐变',
      '开放网面锁定改为每张主稿最终执行，并把鞋头／网面／接地底检查放到提示词最后，覆盖前面可能扩大范围的创意描述',
    ],
  },
  {
    version: 'V3.38', date: '2026-09-23', title: '风格特色命名与鞋头完整画布',
    items: [
      '名称改为组合主风格、潮流线索与本稿核心构图特点，并主动避开已有名称，不再反复抽取少量通用后缀',
      '禁止把整只鞋面或全部可设计实体统一换成一种综合色；大色面也必须保留明确的原鞋主色锚点',
      '明确区分高磨损鞋头前包边与其上方鞋头鞋面：闭合实体鞋头鞋面可按原裁片完整改色、喷绘、渐变或承载完整图形',
    ],
  },
  {
    version: 'V3.37', date: '2026-09-23', title: '鞋帮与Logo变色改为高频可选关系',
    items: [
      '补充提炼宽厚非接地鞋帮／中底侧墙与外侧非金属Logo的综合色联动，可使用同色族、明暗反差或强调色回声',
      '五款和十款批次分别为约六成方案提供这一辅助关系候选，其余方案不预设；候选方案也可按主风格、主形和材料判断完全不用',
      '鞋帮与Logo可以联动、只使用其中一个或全部保持原样；金属Logo、细薄侧墙、接地外底及保护区规则不变',
    ],
  },
  {
    version: 'V3.36', date: '2026-09-22', title: 'B组38份鞋类参考视觉解构入库',
    items: [
      '逐份拆解38份定制对照图的主视觉落位、形状组织、配色关系和跨材质延续；识别并合并一组完全重复图片',
      '将侧墙主场、原有骨架贯通、Logo焦点、旧化边框、鸳鸯金银等18种不同视觉机制写入可抽取的Design DNA',
      '将网面整片改色、接地大底、外加绑带等参考效果转为符合现有原鞋保护与材料规则的设计语言',
    ],
  },
  {
    version: 'V3.35', date: '2026-09-22', title: '解除风格与配色重复锁定',
    items: [
      '开放创作不再被旧版资料重组指令覆盖；历史避重只参考同一原鞋最近已完成的设计，不限制未生成方案',
      '配色资料改为可变的色彩证据，主风格与一项辅助配色贡献共同决定色域；每批另分配不同色彩关系动作',
      '喷、画、涂、撒及遮罩等方法改为设计完成后的可选制作转译，保留原鞋材质和五视图边界',
    ],
  },
  {
    version: 'V3.34', date: '2026-09-21', title: '主图放大与五视图入口分开',
    items: [
      '设计列表保留紧凑小卡片，点击主图直接放大当前设计稿供人工检查',
      '每款卡片保留独立“查看五视图”按钮，只有点击该按钮才进入对应鞋款的成品视图',
      '点击卡片其他位置只选中当前设计，不自动跳转；修改、开始、暂停和删除继续独立操作',
    ],
  },
  {
    version: 'V3.33', date: '2026-09-21', title: '恢复紧凑设计卡片并一键查看五视图',
    items: [
      '设计稿列表恢复原有三列小卡片布局，移除卡片内占空间的五视图缩略图',
      '点击任一已生成的设计卡片或主图，直接打开该鞋的成品视图页面，无需再点右上角入口',
      '开始、暂停、删除和本款主图修改继续留在卡片内，彼此操作不触发视图跳转',
    ],
  },
  {
    version: 'V3.32', date: '2026-09-21', title: '每款设计稿直接显示自身五视图',
    items: [
      '设计稿列表改为每双鞋一张完整卡片，主图下方直接显示该鞋本次实际提供的四张或五张成品视图',
      '每个角度在原卡片内显示等待、生成中、失败或已完成状态，已完成图片可直接点击放大检查',
      '每款卡片提供独立的五视图管理入口，自动切换到对应鞋款，不再需要先在页面上方选择设计稿',
    ],
  },
  {
    version: 'V3.31', date: '2026-09-21', title: '五视图侧别、比例与后跟延续修正',
    items: [
      '左内侧与双鞋角度移除重复左外侧原图，只保留目标画布和设计主稿，避免模型切回外侧',
      '主稿与五视图发现鞋体比例、位置或画幅变化时自动按原画布纠正重做一次',
      '后跟按主稿实际到达的外后跟端部、独立后跟裁片和连续中底侧墙延续，不再只认一种后跟结构',
    ],
  },
  {
    version: 'V3.30', date: '2026-09-21', title: '四至五视角高精度鞋体结构地图',
    items: [
      '每个已上传角度分别分析轮廓、区域、颜色与纹理强度，再以左外侧作为主设计画布汇总',
      '结构分析由96×72提升到224×168，工作图最长边由1400提升到1800像素',
      '设计端只读取一份精简结构证据和一份材质分区，避免重复边界互相覆盖',
    ],
  },
  {
    version: 'V3.29', date: '2026-09-21', title: '原鞋立体纹路成为可设计结构语言',
    items: [
      '修复只有抽到“骨架路径主导”才会考虑原鞋浮雕纹路的问题；重复凸条、锯齿、沟槽、模压带和实体骨架会先作为一个结构特色家族识别。',
      '每稿随机采用纹路主导、纹路辅助或纹路导向：可以沿凸起实体表面喷、画、分段配色或做渐变，也可以保留原色但让主构图回应其方向、疏密与节奏。',
      '纹路设计只落在真实凸起表面，保留凹槽、缝隙、交叠、厚度及下方网面，禁止把立体纹路抹平成普通色块。',
    ],
  },
  {
    version: 'V3.28', date: '2026-09-20', title: '鞋舌、拉环与整块领口皮片不可修改遮罩',
    items: [
      '整片鞋舌（含标签、边缘与车线）、所有后跟拉环／提带／顶部延伸，以及直接构成鞋口的整块软包领口皮片统一为不可修改遮罩。',
      '保护属性不再按位置判断：拉环即使位于后跟上方、领口软包即使占据后腰外侧，也不能被“外后跟可设计”规则覆盖。',
      '只有位于领口软包下方、并由原鞋清楚接缝分开的独立外后跟裁片可以参与设计；主设计和重新设计共用同一条最终遮罩。',
    ],
  },
  {
    version: 'V3.27', date: '2026-09-20', title: '生成指令去重与缩短',
    items: [
      '主设计任务卡只保留风格意义、构图、开放配色、辅助风格、可选细节与制作转译，不再重复解释完成度和设计哲学。',
      '材质说明改为短边界标签；Logo、保护区、网面和鞋体结构规则统一由服务端生产边界维护，不在前端任务卡重复发送。',
      '只有确实存在开放网面时才附加网面规则；主稿不再同时叠加三套相同的保护区与画布规则。',
    ],
  },
  {
    version: 'V3.26', date: '2026-09-20', title: '风格意义驱动亮点与开放配色',
    items: [
      '亮点重新定义为由风格意义与构图产生的视觉记忆点、空间关系或主题巧思，禁止把泼墨、渐变、金属感等制作效果本身当成设计亮点。',
      '主风格意义现在参与构图方法匹配；同一构图池仍保持批次分流，但会优先选择能表达当前风格意义的空间方法。',
      '配色从固定综合色、固定比例、固定落位和单色／双色／多色模式中解锁；资料色只作为色样证据，可按风格意义保留、替换、拆分、混合或扩展。',
      '辅助风格只增加次级形态、构图反差、配色延伸或结构细节，不再提前引入制作质感；细节从鞋体结构、综合色彩和主构图中生长，制作转译最后执行。',
    ],
  },
  {
    version: 'V3.25', date: '2026-09-20', title: '大片构图恢复与泼墨门控',
    items: [
      '找到设计趋同的根因：公共提示词向每稿重复提供喷绘、笔触、飞溅等完成手段，模型会用同一种斜刷泼墨补足不同构图。',
      '泼墨、飞溅、斜向扫刷、星芒、速度线与随机喷点改为门控表达，只允许喷绘手势构图或以泼墨、涂鸦为主风格的稿件使用。',
      '新增跨裁片整片色场与整片嵌色构成；五款至少三款、十款至少五款继续使用大片方案，并允许凭面积、边界、负形、Logo、光泽或渐变完成设计，不再被迫追加装饰笔刷。',
      '制作方式继续位于构图和配色之后，不恢复单一主工艺；每种构图只获得与自身视觉机制相符的后置制作转译。',
    ],
  },
  {
    version: 'V3.24', date: '2026-09-20', title: '版本显示自动同步',
    items: [
      '修复页面标题旁版本号独立写死为 V3.21，导致功能已更新但界面仍显示旧版本的问题。',
      '版本显示改为自动读取最新开发日志记录，后续发布时随版本记录同步更新。',
    ],
  },
  {
    version: 'V3.23', date: '2026-09-20', title: '移除主工艺前置锁定',
    items: [
      '移除构图绑定唯一主工艺的机制，避免完整主图形、色面、Logo、渐变、做旧等方案被各自工艺合同再次限制成单一画法',
      '自动设计顺序调整为材质边界、风格意义、构图、配色、辅助风格、可选细节；喷、画、涂、撒只在整体设计完成后按不同部位转译为可制作方式',
      '同一款可根据皮革、合成革、实体骨架、侧墙、网面等真实材料组合多种相容制作方式，不设置全鞋统一的主工艺，也不为了丰富而随机叠加工艺',
      '继续保留整体设计和反趋同要求：工艺不能改变已经确定的构图、综合色彩、主次关系与风格意义，星芒、斜刷、飞溅和速度线也不作为通用收尾',
    ],
  },
  {
    version: 'V3.22', date: '2026-09-20', title: '主工艺互斥合同与视觉范式去重',
    items: [
      '确认趋同根因不是风格和颜色数量不足，而是构图完成后又统一追加喷、画、涂、撒、喷点、笔触和通用符号菜单，导致色块、Logo、渐变、做旧等不同方案最终都被模型翻译成斜向大笔刷、飞溅点和星芒',
      '十四种主设计介入分别绑定独立工艺合同：完整主图形、定向喷画、遮罩色面、Logo与承载面、结构路径、侧墙叙事、擦染做旧、表面反差、受控渐变、模板符号、前后双焦、负形切片、大场微细节和精准边界，不再共享同一收尾画法',
      '只有明确抽到定向喷画的少数方案允许把笔刷和飞溅作为主语言；其他方案禁止自动追加泼墨、斜刷、星芒、速度线或随机小符号，辅助风格只能改变已选主工艺的厚薄、光泽、边缘或密度',
      '边缘语法按主设计方法兼容分配：色块、Logo、负形、符号和表面反差不会再随机抽到笔刷软边；风格决定情绪，构图决定空间，工艺决定画法，配色最后服务整体且不能覆盖前面选择',
      '成稿要求改为一个完整、可解释的主视觉系统；每一道色、线、点和边缘都必须属于同一系统，避免为显得丰富而随意画或用通用装饰补救不完整构图',
    ],
  },
  {
    version: 'V3.21', date: '2026-09-20', title: 'Design DNA 增量供给连接',
    items: [
      '外部候选可通过受认证保护的供给入口，按配色比例、落位、构图、表达、表面与文化情绪查重后进入现有设计库',
      '已有 DNA 只补趋势证据与权重，近似变体附到原记录；重复批次不会重复新增，管理员停用状态保留',
      '每批返回分类、写入记录和 Creator 读取验证；测试资料有专门标记及限定清理入口',
      '沿用现有数据库和 Creator 读取方式，原鞋边界、制作规则、审稿与生成流程不变；本地接口和回归验证通过',
    ],
  },
  {
    version: 'V3.20', date: '2026-09-20', title: '整块领口皮片保护与原位恢复',
    items: [
      '根据白色皮鞋实测确认：旧规则只保护鞋口包边、靠内里的上沿和鞋口线以上延伸，模型会把边缘下方整块带填充的外侧领口皮片误判为可设计外后跟，造成整片青色或酒红色改色',
      '新增整块领口皮片负遮罩：凡上边直接构成鞋口并包住领口填充物的皮革或合成革裁片，从前端接缝沿鞋口到后跟接缝全部保持原图，包括原有文字、Logo、颜色、纹理与车线',
      '外后跟只允许设计位于领口皮片下方且由清楚接缝分开的独立裁片；领口皮片不能因为同时位于后腰或后跟区域而获得设计权限',
      '“恢复鞋舌与领口皮片”现在会在原位置恢复这整块皮片，同时保持鞋身花卉、线条、中底侧墙等其他现有设计不变；五视图也继承同一保护范围',
    ],
  },
  {
    version: 'V3.19', date: '2026-09-20', title: '跨批撞稿拦截与综合色系解锁',
    items: [
      '根据同一原鞋连续批次实测确认：旧逻辑每开一批都会清空成图构图与颜色特征，因此不同批次之间即使重复龙骨改色也无法识别；现在按原鞋文件身份载入最近二十四张历史成图参与比较',
      '配色排重从资料名称和记录编号升级为实际综合色系家族；军绿／橄榄、橙色、金色等即使来自不同名称或不同资料记录，也会被识别为相同视觉关系并优先避开',
      '构图相似阈值与颜色分布阈值收紧，重复稿最多进行两次有上限的差异化重做；第二次仍接近时明确标记为不可当作独立设计采用',
      '新增外置骨架角色锁：只有骨架路径主导方案可以把整组支撑条作为主视觉，其他构图禁止默认逐条改色、描边；主亮点必须落到骨架之外的实体面、侧墙、Logo关系或受限网面延伸',
      '参考图、风格与颜色库被明确降为可拆解的创作基础，不能作为必须复现的成品模板；开放创作继续允许产生库中没有的新主形、空间关系与配色关系',
    ],
  },
  {
    version: 'V3.18', date: '2026-09-20', title: '解除风格、色盘与网面参与的底层锁定',
    items: [
      '根据龙骨网面鞋实测确认V3.17只拆开了构图组合，辅助风格仍只有名称和通用职责，配色仍只读取主风格并锁在单一资料色盘，网面限制又重复出现，模型因此继续收敛为浅色鞋身、龙骨描边和少量金色',
      '辅助风格现在携带自己的形态、综合色彩方向、工艺与禁区进入任务卡，并按次级形态、配色延伸、工艺层或Logo细节承担一项真实可见贡献；每稿总风格数随机为二至四种，避免每稿都被三四种风格平均稀释',
      '最终色域由主风格与全部辅助风格共同推导；开放稿可在资料色基础上增加综合色、反差色或过渡色，并随机重排主色、辅助色、强调色、缓冲色和原鞋留白角色，不再把原鞋白色或黑色固定为最大背景',
      '开放创作比例由每五稿三稿提高到四稿，只有一稿保留较强资料血缘，避免整批继续长成参考库的近似变体',
      '网面从通用可选权限改为六种可执行低覆盖参与方案；选择网面、针织或复合鞋面时，至少一块相关网面必须明显承接薄喷、断续笔触、偏心色岛、边缘渗化或负形关系，同时继续保留原底色、孔隙与纤维为主',
      '开放稿不再继承参考DNA的主形、区域、尺度、边缘、节奏和配色，只读取消费者意义、材料经验与工艺风险；五视图独立锁定规则不变',
    ],
  },
  {
    version: 'V3.17', date: '2026-09-20', title: '自由构图语法与单项撞稿重做',
    items: [
      '确认风格已经随机但成品仍像同一范式的根因：每稿仍抽取一张写死落位、比例和收尾方式的完整构图卡，认证参考与单一配色关系又把不同风格压回相似版式',
      '构图改为独立组合设计方法、空间拓扑、视觉重心、边缘语言、疏密节奏和配色空间角色；同一风格再次出现时也不会自动复用同一中腰、鞋头和后跟布局',
      '每五稿三稿进入开放创作，在认证风格和材料经验基础上同时改变两个创意维度，允许生成资料库没有出现过的新主形、新空间关系和新节奏',
      '构图落位相似或综合色彩分布相似任一项成立便自动重做一次；五视图继续使用独立锁定合同，不读取本次自由构图规则',
      '143项回归测试、30款构图指纹检查、队列测试、类型检查和正式构建通过',
    ],
  },
  {
    version: 'V3.16', date: '2026-09-18', title: '主设计任务卡、整体构图配额与弱稿重做',
    items: [
      '确认设计退化的根因是主设计请求重复叠加风格、配色、九步流程、材质、结构和保护边界；模型优先执行多次出现的保守限制，主设计动作反而被埋没',
      '主设计改为短任务卡：只保留消费者情绪、唯一主设计动作、远看主亮点、辅助关系、近看细节、统一配色和颜料工艺；生产边界只由服务端维护一份',
      '批次构图比例固定为五款至少三款、十款至少五款采用完整大色面／长路径构图；五款不再抽取精准极简，十款最多一款',
      '成图变化过小，或与同批稿同时出现构图和配色近似时，自动重做一次；重做失败保留首稿，避免设计丢失或无限等待',
    ],
  },
  {
    version: 'V3.15', date: '2026-09-18', title: '五视图独立锁定合同与角度角色固化',
    items: [
      '根因是五视图请求仍叠加通用完整转移、可编辑表面和主设计构图说明；多个宽窄不同的规则使图片模型偶尔把左外侧主稿当成画布，或把整体设计延伸到45°内侧中腰',
      '主设计与五视图提示彻底分流：五视图不再读取或执行风格、配色、DNA、整体构图、介入方法、创意强度或大胆设计规则，只转移主稿已经存在的表面效果',
      '左内侧永久锁定上传左内侧画布，只允许主稿真实到达鞋头端或鞋跟端时在两端延续；整双鞋45°逐鞋划分互斥外侧与内侧，内侧中腰、Logo承载面、鞋眼、鞋带、鞋舌和侧墙中段保持原图',
      '发送给图片服务的每张输入图改用INPUT序号与明确角度角色命名；角度协议升级，测试阻止主设计构图语言重新进入五视图请求',
    ],
  },
  {
    version: 'V3.14', date: '2026-09-18', title: '大胆整体构图与保守遮罩纠偏',
    items: [
      '确认 V3.12 的一至三个表面限制与反复强调未选区域保持原图，让生图模型把大图形、整片分区、跨裁片喷绘、骨架路径和侧墙叙事缩成小点缀',
      '取消固定表面数量，改为按介入方法建立整体设计版图；非精准极简必须包含一个完整大主场或长路径，并联动必要辅助表面',
      '非极简稿必须在缩略图和三米距离明显区别于原鞋，禁止只增加小Logo、细描边、零散喷点、几块小色块或少量颜色变化交稿',
      '结构、鞋舌鞋口、内侧、接地外底和网面低覆盖边界继续保留；边界用于限制落位，不再被解释为尽量少改',
    ],
  },
  {
    version: 'V3.13', date: '2026-09-18', title: '网面辅助延伸与空白断点修正',
    items: [
      '网布、工程网布、飞织与开放针织从近似保护区改为受限辅助延伸面；可以用局部透明薄喷、稀疏手绘、断续笔触或轻微呼应承接相邻主设计',
      '网面不占一至三个主设计表面名额，也不能成为主画布；原底色、明暗、饱和度、网孔和纤维必须明显占主导',
      '禁止整片换色、统一综合色、密集填满和大面积渐变，同时禁止因材质规则把连续构图硬切成突兀空白',
      '五视图只转移主稿已经存在的局部网面延伸，不重新创造网面图案或扩大覆盖范围',
    ],
  },
  {
    version: 'V3.12', date: '2026-09-18', title: '设计遮罩收口与保护区冲突清理',
    items: [
      '删除所有可设计表面、骨架和非金属Logo必须同时参与的冗余完成度指令；每稿只选择一至三个有关联实体表面，未选区域保持原图不算遗漏',
      '鞋舌、鞋舌标签、鞋口上沿、内里、后跟拉环／提带及鞋口线以上的后跟延伸加入最高优先级保护遮罩，鞋头与外后跟设计必须在原接缝处停止',
      '开放网面默认完整保持原图底色与综合色彩，自动风格、配色、构图或完成度检查不能授权网面改色；只有设计师明确点名的小范围才允许低覆盖薄喷',
      '原有非金属Logo、型号文字和品牌条纹改为可选设计面；可随整体改色、逐字配色、渐变、光泽反差或描边，也可以保持原样，文字内容与几何始终锁定',
      '141项测试、类型检查和正式构建通过，V3.12已发布到原站点',
    ],
  },
  {
    version: 'V3.11', date: '2026-09-18', title: '设计介入方法随机化与创意层级扩充',
    items: [
      '把批次随机单位从区域配色构图升级为大图形、喷绘手势、Logo主导、骨架主导、侧墙叙事、做旧色层、材质反差、方向渐变等设计介入方法',
      '五款至少覆盖四类方法，十款至少覆盖七类；精准极简以外的方案不允许只换颜色或做均匀渐变交稿',
      '辅助风格必须贡献可见的次级形态、工艺层、Logo关系或近看细节，删除只写风格名称而不落图的限制',
      '取消对安全原创视觉语言的 blanket 禁止，允许按主题使用一组原创图形或符号，同时保留版权、品牌、结构和材质边界',
      '参考DNA按Logo、侧墙、骨架、喷绘、符号、表面反差和左右关系细分，避免不同案例被压缩成同一种配色方案',
    ],
  },
  {
    version: 'V3.10', date: '2026-09-17', title: '五视图画布冲突清理与角度映射收口',
    items: [
      '拆开左外侧主图规则与衍生五视图规则，移除五视图中会把左外侧误当输出画布的冲突指令',
      '左内侧严格维持上传原图的方向、镜头和左脚内侧身份，只允许主稿真实存在的鞋头端与鞋跟端延续',
      '主稿确实设计外后跟时，同一设计必须按左右鞋解剖关系延续到两只后跟，不能返回未设计后跟',
      '俯视逐鞋识别鞋带中心线与小脚趾侧，把主稿可见外侧、鞋头与鞋跟设计映射到双鞋，同时锁定内侧中腰',
    ],
  },
  {
    version: 'V3.09', date: '2026-09-17', title: '网面原图底色锁定与流程优先级整理',
    items: [
      '修复综合色彩、大色面和复合鞋面规则把整块开放网面一起改色的问题；网面底色、明暗、饱和度与整体色彩分布现在锁定为上传原图',
      '网面禁止整片改色、全局综合色、统一变暗变亮和大面积渐变；只有构图明确点名的小范围才允许低覆盖透明薄喷或稀疏手绘',
      '复合鞋面本身不再自动开启大色面权限，必须同时确认皮革、合成革、闭合织物、TPU、橡胶或非接地泡棉等实体材料',
      '流程优先级统一为保护区与网面底色锁定、骨架和非金属Logo参与、实体表面构图、风格配色、颜料工艺、最终冲突复查',
    ],
  },
  {
    version: 'V3.08', date: '2026-09-17', title: '外置骨架不再被留白规则排除',
    items: [
      '修复综合色系与负形留白规则把萨洛蒙式外置骨架误判为有意留白，导致周边已设计而整组骨架仍保持原色的问题',
      '非金属橡胶、硅胶、TPU、塑件、皮革或合成材料骨架统一按一组完整可设计表面计算，多条骨架不会消耗多个构图表面名额',
      '整组骨架不能被列为保护区或整体中性留白；每条主要条带必须通过协调改色、渐变、交替配色、边缘或光泽关系参与同一设计',
      '继续保留骨架原形、数量、开口、车线、厚度、层叠和网孔空隙，只改变允许的实体表面效果',
    ],
  },
  {
    version: 'V3.07', date: '2026-09-17', title: '风格综合色系优先与非具象符号规则',
    items: [
      '风格先确定主色系、明暗、冷暖、饱和度和综合色彩关系，再从认证配色中增加相容辅助色与强调色；风格名称不再直接转换成固定图案',
      '山系改为岩灰、苔绿、土棕、沙色、雾蓝与户外强调色的多色层级，明确禁止默认生成山峰、山脉、等高线、地貌和路径图',
      '同步梳理森系、国风、户外、浪漫、繁花与公益关怀等容易被具象化的风格，改为综合色系和整体气质优先',
      '每稿根据构图判断是否需要符号；多数稿不加符号，允许时也只使用一组简单抽象细节，禁止把风格名称画成对应物件',
    ],
  },
  {
    version: 'V3.06', date: '2026-09-17', title: '抽象符号、三至四风格与颜料工艺流程',
    items: [
      '将哥特素材从花叶、翅膀、泪滴、火焰、钥匙孔和宝石等具象图案，替换为点阵颗粒、短线断线、缺口圆弧、折角三角、交叉节点和简单色块边框',
      '每稿总风格数调整为三至四种：一个主风格加二至三个彼此相容的辅助风格；辅助风格继续缩小权重，不为凑数堆积图案',
      '制作流程统一为喷、画、涂、撒四种颜料基本动作；每稿随机选择一种主方法，可选一种不同的辅助方法，并继续服从材质与保护边界',
      '旧哥特素材记录原位升级，防止新旧规则同时生效；哥特仍保持开放配色，符号仍可随机不使用',
    ],
  },
  {
    version: 'V3.05', date: '2026-09-17', title: '哥特形态语言与二至四风格融合',
    items: [
      '哥特从教堂、尖拱和固定暗色模板中解放出来，改为细长曲线、锐柔对照、垂坠节奏、局部对称与精细装饰构成的开放形态语言',
      '哥特不再锁定黑、红、紫、银；颜色继续由原鞋主色、综合色彩资料、主风格情绪和相容辅助风格共同决定，可使用深色、浅色、粉彩、自然色、珠宝色或高纯度强调色',
      '新增暗花花苞、叶片藤蔓、荆棘枝条、蛾翼蝙蝠翼、羽毛、泪滴、火焰、月牙弧、钥匙孔、镜框、缎带结、链节和宝石切面等哥特素材家族；每个合格稿随机不用或只用一个家族',
      '每稿总风格数调整为二至四种：一个主风格加一至三个彼此相容的辅助风格，继续共用一个构图、一套配色与一种最终工艺',
    ],
  },
  {
    version: 'V3.04', date: '2026-09-17', title: '一至四种风格随机融合与原鞋主色锚定',
    items: [
      '每款随机采用一至四种风格：一个主风格加零至三个相容辅助风格；每四稿打乱一次风格数量，兼顾单一纯粹与多重融合',
      '所有辅助风格必须与主风格及彼此相容，并分别只承担形态呼应、配色延伸或近看细节中的一个职责；发生冲突时直接删除辅助线索，不为凑数堆积',
      '原鞋主色成为完整配色的强制锚点，可承担主色、辅助色、缓冲色或留白底色，再以同色、邻近、对比或强调中的一种关系延伸认证颜色',
      '生成顺序固定为材料边界、主风格、唯一构图、随机风格数量、完整配色、设计层级、单一工艺和冲突检查，防止多风格、多配色与制作规则互相覆盖',
    ],
  },
  {
    version: 'V3.03', date: '2026-09-16', title: '45°外侧设计保留与内侧双端边界',
    items: [
      '整双鞋45°先逐鞋、逐可见面识别左外侧、左内侧、右外侧和右内侧，外侧与内侧遮罩互不重叠',
      '所有可见左右外侧必须完整保留并延续左外侧主设计，禁止被内侧保护遮罩恢复成45°原鞋或丢失设计',
      '所有可见左右内侧只允许主稿真实设计到达的鞋头端与鞋跟端延续，并在第一条朝向内侧中腰的接缝停止',
      '左右内侧其余部分保持45°原图，包括中腰、Logo、鞋眼片、鞋带、鞋舌、鞋口及内侧中段侧墙；内侧不延续绑带',
    ],
  },
  {
    version: 'V3.02', date: '2026-09-16', title: '左内侧仅鞋头与鞋跟可变',
    items: [
      '左内侧成品图的完整可修改范围固定为两个独立可选遮罩：鞋头端与鞋跟端',
      '只有左外侧主稿真实设计到对应物理端部时才生成该端遮罩，并在朝向内侧中腰的第一条原鞋接缝处停止',
      '两个端部遮罩之外全部复制上传的左内侧原图，包括内侧中腰、Logo、鞋眼片、鞋带、鞋舌、鞋口、内侧中段侧墙及其他表面',
      '左内侧不再延续或新增绑带；主稿未设计鞋头和鞋跟时，左内侧直接保持整张原图',
    ],
  },
  {
    version: 'V3.01', date: '2026-09-16', title: '左内侧最终负遮罩与双内侧统一保护',
    items: [
      '左内侧单图增加最终负遮罩：内侧中腰、足弓、鞋眼片中段、Logo及承载面、内侧中段中底侧墙严格使用左内侧原图',
      '鞋头或外后跟只有在左外侧主稿真实变化到达对应物理端部时才允许短距离包裹，并在第一条原鞋接缝停止',
      '整双鞋45°的最终保护从右内侧扩展为所有可见左右内侧，两个内侧中段执行相同边界，不影响已经正确的外侧设计',
      '内侧负遮罩位于所有通用鞋帮、Logo、材质和整体延续规则之后，避免后续规则再次覆盖内侧保护',
    ],
  },
  {
    version: 'V3.00', date: '2026-09-16', title: '整双鞋 45°右内侧负遮罩校正',
    items: [
      '整双鞋 45°先识别右脚内侧，再建立从鞋头包裹终点到后跟包裹起点之间的独立保护遮罩',
      '右内侧中腰、内侧鞋眼片中段、足弓裁片、Logo及承载面、内侧中段中底侧墙全部使用45°原图，不能继承外侧配色或图案',
      '只有左外侧主稿的真实变化明确到达鞋头或外后跟端部时，才允许在对应端部短距离包裹；邻近外侧裁片改色不能自动触发包裹',
      '右内侧保护作为整个生图提示的最后规则，覆盖通用的鞋帮、Logo和整体延续规则，不改变已经正确的外侧、镜头和摆位',
    ],
  },
  {
    version: 'V2.99', date: '2026-09-16', title: '五视图角度参考隔离与方向锁定',
    items: [
      '每个衍生角度只接收对应上传原图作为画布，并仅附带左外侧主设计和原左外侧对照；其他无关角度不再进入同一次生图，避免模型换错画布',
      '左外侧与左内侧严格保持各自原图的鞋头朝向和水平摆位，禁止镜像、内外侧互换或生成成右脚鞋',
      '双脚后跟固定为两只鞋的正后视图，并在主稿确实设计外后跟时延续同一元素；整双鞋 45°固定为可见侧墙的斜向三分之四视角，禁止变成俯视图',
      '返修和重新生成沿用同一最小参考集；已生成的其他正确角度继续保留，只需删除并补回发生错误的角度',
    ],
  },
  {
    version: 'V2.98', date: '2026-09-16', title: '五视图单张删除、返修与重新生成保护',
    items: [
      '每张衍生五视图增加“删除此角度”，只清除当前错误图片，左外侧主设计和其他已生成角度全部保留',
      '设计调整区可删除一张或多张所选错误角度；删除后保持角度选中，可立即使用“重新生成所选角度”补回原位置',
      '已删除或生成失败的衍生角度仍可选择并重新生成；只有存在当前图片时才允许按文字要求进行原位返修',
      '左外侧主设计不能从成品视图删除；整款设计稿删除继续与单张角度删除明确分开，避免误删已有设计成果',
    ],
  },
  {
    version: 'V2.97', date: '2026-09-16', title: '后跟、右内侧与俯视图设计延续校正',
    items: [
      '派生角度改为“固定原图画布并完成可见设计转移”，不再把保护鞋型的原位编辑误解为尽量不改图',
      '双脚后跟先比较主稿与原左外侧；主稿真实设计外后跟时，左右后跟按镜像关系延续到后视可见的同一鞋跟裁片，并在进入内侧中段前停止',
      '整双鞋45°逐鞋识别内外侧；右内侧与左内侧执行同一边界，只允许鞋头、鞋跟包裹，内侧中腰、Logo承载片和鞋眼片中段保持原图',
      '俯视图以鞋带中心线和小脚趾方向识别两只鞋的外侧半区，必须在两只鞋可见的外侧鞋面延续主稿，同时锁定内侧中段',
    ],
  },
  {
    version: 'V2.96', date: '2026-09-16', title: '五视图鞋头鞋跟包裹与内侧中段锁定',
    items: [
      '左内侧改为以对应上传原图生成边界检查稿：先比较左外侧主稿与原左外侧，只延续主稿实际设计的鞋头鞋面、外后跟或合格前掌绑带',
      '左内侧鞋中间、内侧Logo、承载裁片、内侧鞋眼片中段及其他内侧主体保持原图，鞋头和鞋跟的包裹设计在原接缝进入内侧中段前停止',
      '整双鞋45°和俯视图分别建立外侧、鞋头包裹、鞋跟包裹三套物理遮罩，按真实左右鞋映射，不能把外侧设计铺到内侧中间',
      '主稿没有设计鞋头或鞋跟时，对应角度保持该部位原样；五视图只转移主稿已经存在的设计，不根据风格文字新增图案',
    ],
  },
  {
    version: 'V2.95', date: '2026-09-16', title: '大色面权限与非金属Logo主动设计',
    items: [
      '修复只要选择皮革等实体材质就让每一稿获得大色面权限的问题；现在只有当前构图明确需要时才允许一至两块实体裁片形成大色域',
      '普通构图保留原鞋主色和呼吸区，禁止把全鞋、全部皮革或所有可设计裁片统一换成同一底色',
      '缝制、凸起、压印、刺绣、印刷和覆片式非金属Logo全部作为必须参与设计的独立表面，不得被保护或留白语义绕开',
      '品牌条纹可逐条改色、渐变、改变明暗或完整描边，同时严格保留原形、数量、比例、交叠、车线和方向；只有金属Logo保持原材质',
    ],
  },
  {
    version: 'V2.94', date: '2026-09-16', title: '51组参考DNA与材质工艺分层升级',
    items: [
      '为原有九条51组参考补齐完整 Design DNA，使其真正进入设计参考抽取；另外增加十三条缺失的独立子DNA',
      '视觉参考按本稿主风格优先匹配，并继续按语义参考簇避重，保留原有四十种风格、配色DNA和全部历史资料',
      '批次构图只负责空间落位，参考DNA只提供主形与视觉语言，配色DNA只管颜色；辅助风格不能新增第二套构图，每稿只选择一种表面工艺',
      '新增 EVA／PU 中底泡棉内部材质规则；金银、电镀观感、珠光、渐变、做旧和泼墨明确属于工艺，不替换原鞋材质',
    ],
  },
  {
    version: 'V2.93', date: '2026-09-15', title: '材质分类与说明简化',
    items: [
      '材质选择页按透气软面、可上色实体面、特殊绒面、塑胶与橡胶覆盖件、复合鞋面五个直观大组展示',
      '每张材质卡片只显示“怎么看”和“能怎么做”，移除页面上的长篇专业制作说明',
      '网布、针织、布面、合成革、天然皮革、麂皮、TPU、橡胶和复合鞋面仍在系统内部保持独立制作边界',
      '完整专业规则继续随所选材质进入生成流程，不因页面说明简化而减少保护限制',
    ],
  },
  {
    version: 'V2.92', date: '2026-09-15', title: '主风格与相容辅助风格融合',
    items: [
      '每稿保留一个主风格决定主题、情绪、主形和远看识别，同时随机加入一至两个相容辅助风格',
      '辅助风格分别只补充形态关系、配色关系或表面表达，不能另起主题、平均分权或覆盖主构图',
      '生成顺序调整为鞋型与材料分析、主风格与情绪、构图与制作边界、辅助风格、完整配色、设计层级、适配工艺和最终冲突检查',
      '配色选择同时参考主风格和辅助风格的常用色彩关系，扩大综合色彩选择，同时保留主辅色及面积比例',
      '设计卡片直接显示主风格和辅助风格，方便检查每款的融合关系',
    ],
  },
  {
    version: 'V2.91', date: '2026-09-15', title: '语义去重与随机构图身份',
    items: [
      '确认随机函数正常，重复主要来自不同历史记录使用相同通用构图描述，以及参考抽取过去只按资料编号避重',
      '视觉参考改为优先使用具有完整 Design DNA 的历史、趋势与文化资料；材质说明和空结构资料不再作为随机主构图参考',
      '相同或近似构图资料先归入同一参考簇，同一批最多抽取其中一条，保留原资料和证据，不删除设计库内容',
      '每稿新增独占构图身份，与主风格、配色来源、色彩数量和参考簇共同组成一次性设计身份；五款和十款优先使用不同构图',
      '实时趋势配色改为在合格候选中随机抽取；认证配色优先匹配本稿风格，减少固定头部颜色反复出现和风格配色不协调',
      '设计卡片新增“构图身份”，批次避重提示同时携带实际风格、构图、配色和参考簇；返回成图继续全部保存并显示',
    ],
  },
  {
    version: 'V2.90', date: '2026-09-12', title: '鞋舌鞋口强保护与局部恢复',
    items: [
      '母版生成末尾增加鞋舌、鞋舌标签、鞋口包边、靠近内里的上沿及内里最终负向遮罩，禁止邻近配色和图形延伸进入',
      '“恢复鞋舌与鞋口边缘”改为独立局部恢复模式，只发送当前设计稿与对应原鞋，不再混入设计母版和其他角度',
      '当前设计稿始终作为唯一输出画布，原鞋只作为指定保护区的颜色与纹理取样源，遮罩外必须保留现有设计',
      '恢复操作禁止整鞋替换、重新渲染或清除鞋帮、Logo、鞋面、鞋头和后跟已经完成的设计',
    ],
  },
  {
    version: 'V2.89', date: '2026-09-12', title: '趋势配色进入生成与开放重组',
    items: [
      '每日趋势和已启用设计资料中的结构化颜色正式进入批量选色，不再只作为随机视觉参考；资料越丰富，后续可用配色候选会自动增加',
      '每稿先分析原鞋主色，再从趋势资料与认证配色库中选择兼容的一种或多种颜色；同批轮换单一强调、双色关系和多色层级',
      '取消风格与固定配色的硬绑定，风格、配色、主题和参考图作为独立认证种子交叉重组，同时保留清楚的资料来源',
      '常规稿完整使用资料库中的现成要素进行新组合；每第五稿只允许一次相邻综合色、主辅或明暗变化，逐步扩充而不大幅重做',
      '批次同时避开重复配色来源、色彩数量关系、风格和参考构图，降低多次生成出现相同方案与整体趋同的概率',
      '修复方案指纹曾包含随机码而无法识别重复的问题，并记录每稿配色来源；再次生成时优先避开近期已经用过的配色资料',
    ],
  },
  {
    version: 'V2.88', date: '2026-09-12', title: '认证设计为主与渐进衍生比例',
    items: [
      '批量设计调整为约八成直接完整执行现有认证风格、认证配色、主题和参考关系，约两成在同一认证体系内只做一次相关衍生',
      '单款、三款等小批量默认先展示认证方案；每第五款才进入渐进衍生，避免整批变成 AI 自由重做',
      '认证配色必须保留原有色系身份与综合色彩关系，普通稿只按鞋型调整比例和落位；渐进稿才允许一次综合色、主辅互换或明暗变化',
      '成稿必须具备主形、辅助呼应、Logo 或鞋帮联动及近看细节层级；只有裁片换色、普通渐变或颜色搭配明确视为未完成设计',
      '旧设计稿继续使用原先选定的认证组合，不再被强制追加新主题或重新发明整套设计',
    ],
  },
  {
    version: 'V2.87', date: '2026-09-12', title: '边界稳定与 AI 涌现创作链',
    items: [
      '重新审计从原鞋照片到成品的完整链路，将多层重复指令收束为一条创意链和一块生产边界，避免同一要求反复争夺优先级',
      '风格、颜色、主题和设计库参考改为创作种子，不再作为必须复刻的封闭 DNA 模板；AI 必须针对当前鞋型推导新的子主题、构图或颜色关系',
      '每款只采用尺度、路径、色彩、表面、边界或意义中的一个演化方向，在保持整体性的同时扩大同一基础上的变化空间',
      '固定配色比例和固定落位改为可变起点，允许调整主辅比例、推导综合色、交换明暗角色和重新分配设计位置',
      '材料、左外侧、保护区、鞋帮、Logo、骨架和物理缝隙只留在统一生产边界中；表达方式仍在设计完成后选择，不参与风格筛选',
    ],
  },
  {
    version: 'V2.86', date: '2026-09-12', title: '完整表面地图与成稿完整性复查',
    items: [
      '设计第一步固定为读取原始左外侧图并逐块建立完整表面地图，先分清可设计实体、限制表达材质和保护区，再决定风格落位',
      '高帮、低帮与鞋帮厚薄只影响主次，不再改变可设计资格；所有明显可见的实体裁片、品牌构成和非金属覆件都进入同一设计判断',
      '每块有明显面积的可设计实体都必须被安排为主视觉、辅助、连续衔接或有意支撑留白，杜绝因漏识别留下原色孤岛造成半成品感',
      '有意留白仍然允许，但必须通过相邻色、边缘、明暗或材质反差服务整体，不能等同于没有设计',
      '把鞋帮、骨架、品牌条纹、Logo与中央承载面规则合并进一条表面地图流程，最后统一执行完整性复查，减少后置规则互相覆盖',
    ],
  },
  {
    version: 'V2.85', date: '2026-09-12', title: '按鞋帮厚度自适应主设计位置',
    items: [
      '取消每双鞋都强制把中底外侧宽带作为主画布：先判断其可见厚度、高度和有效面积，宽厚时重点设计，细薄时允许不作为重点',
      '低帮薄侧墙鞋把主视觉上移到实体鞋面、交叉品牌条纹、条纹周边及后方承载面、皮革包边和其他非金属结构覆件',
      '品牌条纹及其周边都可分别改色、渐变、承接图形或形成主辅关系，同时保留皮纹、表面纹路、车线、边缘、层叠和原条纹结构',
      '胶类／TPU 覆盖骨架继续必须参与整体构图；鞋帮厚度判断只改变主次优先级，不会把骨架、Logo或中腰中央区域重新变成保护区',
      '旧稿补充规则与新稿统一使用自适应实体表面逻辑，删除“一律强制鞋帮”造成的上方设计压缩冲突',
    ],
  },
  {
    version: 'V2.84', date: '2026-09-12', title: '胶类覆盖骨架加入整体主设计',
    items: [
      '覆盖在网面外侧的非金属橡胶、硅胶、TPU、塑件或合成材料支撑骨架明确为主要可设计实体表面，不能整组保持原色',
      '整体构图采用一种连续关系：相邻或下方设计延续到骨架，或者骨架成为主视觉并把配色、路径或图形延续到中底侧墙或其他实体裁片',
      '网面作为衬底按材料特性处理，不能只设计网面或下方侧墙却刻意绕开覆盖骨架；小面积骨架点缀不能替代完整骨架参与',
      '跨材料表达保留骨架条带、开口、车线、厚度、重叠与缝隙，颜色只落在真实表面，不悬空填满网孔',
      '新要求已并入结构识别、单一设计顺序、材质边界和制作说明，没有增加第二套风格或 DNA 控制器',
    ],
  },
  {
    version: 'V2.83', date: '2026-09-12', title: '开放中腰中央承载面并保护材料缝隙',
    items: [
      '三条纹之间及后方完整可见的中腰中央承载面列为可设计区域，不再因打孔、条纹间隔或材料缝隙被刻意留白',
      '打孔闭合皮革、合成革或织物不会仅因看见孔洞被误判为不可设计网面；真实开放网面也可按材料特性接受局部颜色或图形',
      '颜色、色块、笔触和图形只落在真实材料、纤维或实体衬底上；保留孔洞与物理空隙，跨缝表达在空隙处断开并于下一表面对位延续',
      '中腰中央承载面、三条纹、外侧 Logo、周围皮革裁片和中底侧墙可分别使用不同颜色与表达，同时保持原层叠、开孔、接缝和品牌结构',
      '将新增规则并入单一自动设计顺序和统一材质边界，避免“中央可设计”与旧网面保护规则互相覆盖',
    ],
  },
  {
    version: 'V2.82', date: '2026-09-12', title: '按实图重新定义鞋帮为中底外侧宽带',
    items: [
      '根据设计者标注实图，鞋帮在本平台特指鞋面下方、接地外底上方的整条中底外侧宽带／侧墙，不再指中腰或后腰鞋面裁片',
      '白色、米色及其他颜色的中底外侧宽带可整面改色、渐变、喷绘、画图和做表面效果；保留原轮廓、厚度、接缝与压纹结构',
      '中底侧墙上的 alo、adidas 等压印或浮雕非金属 Logo 可以改色、描边、渐变或强化对比；只锁定原字形、拼写、比例、方向和凹凸结构',
      '外侧鞋面上的品牌 Logo／文字、三条纹等原有品牌构成、中央 Logo 承载面及周围皮革包边也全部列为可设计表面，可分别使用不同颜色、渐变、描边、图形和表面效果',
      '鞋底保护范围缩小为最底部真实接地的外底、底纹和结构；金属 Logo 仍是唯一不可改色的 Logo',
    ],
  },
  {
    version: 'V2.81', date: '2026-09-12', title: '锁定左外侧唯一画布并明确侧帮位置',
    items: [
      '新主稿只向图片模型发送已绑定的左外侧原图，不再同时发送左内侧、后跟、45°和俯视参考，消除模型偶尔改用其他角度或镜像成右外侧的来源',
      '鞋帮执行位置明确为“鞋底正上方、沿中腰至后腰连接鞋底与鞋面的外侧大面积侧帮／侧墙裁片”，它不是鞋底、中底、鞋头、鞋眼片或泛指整个鞋面',
      '每稿必须让这块侧帮产生明显主风格设计；设计了鞋头、鞋带、Logo或其他鞋面区域，也不能替代侧帮本身的设计',
      '新一批优先避开当前页面已有稿件使用过的主风格，并把最多 40 个近期设计身份发送给模型避重；相似度检查继续只提示、不隐藏返回图片',
    ],
  },
  {
    version: 'V2.80', date: '2026-09-12', title: '大鞋帮与非金属 Logo 改为每稿必做',
    items: [
      '每一张主设计稿都必须识别并明显处理当前外侧视图中面积最大的可设计鞋帮，不再依赖随机概率、鞋帮原色或风格类别；白色、米色、黑色、蓝色等原鞋底色都不能成为整片留白理由',
      '所有可见非金属 Logo，包括皮质、合成革、织物、TPU／塑件、橡胶、印刷和压印 Logo，都必须随主风格产生清楚可见的改色、渐变、描边、明暗或表面反差；只有金属 Logo 保留原金属色',
      '删除“适合图形画布”材质条件和“候选画布”表述；手动材质选择只决定表面边界，不能再跳过鞋帮或 Logo 设计',
      '旧稿重试也会自动补上大鞋帮与 Logo 完成条件；成功返回的图片仍全部展示，由设计师决定是否采用，不进行自动审美拦截',
    ],
  },
  {
    version: 'V2.79', date: '2026-09-12', title: '重建单线自动设计流程',
    items: [
      '实际生图顺序改为“结构与可设计区域 → 原鞋主色 → 男款／女款／中性判断 → 唯一主风格 → 为风格与意义服务的配色 → 鞋帮和 Logo 整体构图 → 表达方式”，所有稿件只执行这一条链',
      '移除页面九项手动设计方向和浏览器恢复的旧方向设置；设计者现在只需上传原鞋、手动确认真实材质和选择出稿数量，其余由 AI 自动分析与生成',
      '取消第二条独立配色参考，按原鞋主色和本稿主风格直接匹配配色 DNA；视觉库只允许贡献一项构图、尺度、边缘或文化关系，不能成为母模板',
      '喷涂、手绘、做旧、喷墨、渐变和表面效果降为最后一步表达手段，不再参与风格、颜色或构图选择；材质也只负责可设计表面与保护边界',
      '删除实际运行文件中未再使用的旧构图、消费者、符号、鞋头、母 DNA、工艺池和五稿落位模板，保留结构、视角、材质边界、保护区与 Logo 识别这些必要硬规则',
    ],
  },
  {
    version: 'V2.78', date: '2026-09-12', title: '清除多重设计流程覆盖并恢复风格主导',
    items: [
      '确认实际生成链同时叠加随机构图、消费者 DNA、随机符号、随机鞋头、五稿鞋帮模板和生产预案，后置规则会覆盖主风格；这些层已从实际生图链移除',
      '每稿现在只按“原鞋结构与手选材质 → 一个主风格 → 一条视觉参考 → 一条独立配色参考 → Logo 跟随 → 最多一种辅助表面工艺”执行',
      '宽阔外侧鞋帮统一为 UPPER-STYLE CANVAS，每个适用稿都必须使用，但具体大色面、主形、路径、图形、留白或表面反差完全由本稿主风格决定，不再套五个固定落位角色',
      '自动图形不再使用风格白名单；需要图形的风格必须在大鞋帮真实呈现，需要克制的风格可用色面、路径、留白或材质反差，不能统一退化成基础分区换色',
      '十稿自动抽取十个互不重复主风格，并分别匹配视觉参考与独立颜色参考；非金属 Logo 每稿随主风格参与，所有返回成图继续直接展示供设计师选择',
    ],
  },
  {
    version: 'V2.77', date: '2026-09-12', title: '解除最小修改冲突并压缩主稿规则',
    items: [
      '修复主稿一边要求大鞋帮明显设计、一边又要求最小幅度修改的直接冲突；主稿改为结构严格登记、外侧表面必须明显改变',
      '设计师手动选择的材质成为主稿最高材料依据，模型不得把已确认的白色皮革、合成革、复合材质或致密闭合织物重新猜成受保护网面',
      'Logo 保护只锁定原形、拼写、比例、方向、浮雕和品牌识别，不再被解释成保持原颜色；适用非金属 Logo 必须明显参与本稿色彩关系',
      '主稿使用精简后的制作边界，删除会重复覆盖创意任务的长规则；每张返回图继续直接展示，由设计师人工判断是否采用',
    ],
  },
  {
    version: 'V2.76', date: '2026-09-12', title: '大鞋帮确定参与与五稿差异化落位',
    items: [
      '修复适用皮革、合成革、复合材质或致密闭合织物仍有约 40% 概率进入细节模式的问题；这类鞋每张主稿都确定进入整片表面设计模式',
      '五个稿位分别以 Logo 承载裁片、完整鞋帮画布、风格主场、配色构图和单一表面反差发挥外侧大鞋帮，不再依靠随机概率决定是否使用',
      '大鞋帮是必须使用的制作画布，不是新的母 DNA；主风格继续决定主形、图形、覆盖和情绪，独立颜色参考继续决定色彩关系与比例',
      '外侧非金属 Logo 每稿继续随设计参与；金属 Logo 保持金属质感并由鞋帮色面建立对比，原鞋结构、左外侧视图和保护区保持不变',
    ],
  },
  {
    version: 'V2.75', date: '2026-09-12', title: '风格优先与独立配色参考',
    items: [
      '取消九个母 DNA 对生成稿构图、覆盖、边缘、图形数量、情绪和工艺的总控制；历史 DNA 与全部设计库条目继续保留为可检索参考素材',
      '每稿先确定独立主风格，再从完整设计库抽取主风格参考；不再按九类母 DNA 过滤参考图，已上传图片都有机会进入候选',
      '每稿再独立抽取一条颜色参考，只读取主辅强调色、比例、明暗、冷暖、饱和度与 Color Tension，不带入另一套构图',
      '40 种风格直接决定主形、尺度、覆盖、边缘、疏密、图形语言与情绪；只有设计师明确选择无图形或当前风格本身不需要图形时才启用无图形约束',
      '生产规则只锁定原鞋结构、保护区、材质可执行边界、左外侧视图和 Logo 识别，不再把风格压回固定模板；辅助材质表面效果最多一个',
    ],
  },
  {
    version: 'V2.74', date: '2026-09-11', title: '每稿鞋帮与 Logo 联动并锁定左外侧',
    items: [
      '皮革、合成革或复合鞋面不再只给前两稿安排鞋帮／Logo：每一张主稿都必须明显处理至少一块宽阔外侧鞋帮，不能只改鞋头、鞋带或小边条',
      '外侧可见的非金属 Logo 每稿都跟随当前主 DNA 参与配色、渐变、表面效果或对比描边；金属 Logo 保持材质原色并由周围色面强化',
      '第一稿继续突出 Logo 承载裁片，第二稿继续突出宽阔鞋帮，其余稿按不同母 DNA 改变覆盖区域、配色比例、边缘语言和唯一工艺',
      '主设计稿严格使用上传左外侧原图，不得镜像、翻转或生成右外侧；左内侧继续保持原鞋，只延续真实可见的鞋头或外后跟',
    ],
  },
  {
    version: 'V2.73', date: '2026-09-11', title: '大 Logo 承载裁片与鞋帮强制落位',
    items: [
      '修复 V2.71 合并母 DNA 后，V2.68 的“大 Logo 主视觉／鞋帮图案联动”旧身份名称无法稳定命中执行系统的问题',
      '皮革、合成革或复合鞋面批次中，第一稿明确尝试 Logo 承载裁片＋原 Logo，第二稿明确尝试宽阔外侧鞋帮；其余稿按母 DNA 自由落位',
      '遇到 OLO 这类中央光面皮革大裁片和浮雕非金属 Logo，不允许鞋帮与 Logo 同时保持原白色；必须按本款配色形成可见主次关系',
      'Logo 仍保持原字形、拼写、顺序、间距、方向和浮雕结构；无图形稿只做色面、渐变、材质或描边，不因此增加花卉、文字或装饰图案',
    ],
  },
  {
    version: 'V2.72', date: '2026-09-11', title: '成图立即展示，质量检查不再拦截',
    items: [
      '图片服务只要成功返回成图，主设计、五视角和返修结果都会立即进入设计稿列表，不再被轮廓重合、边界偏移、画面占比或俯视变化检查隐藏',
      '鞋型与摆位像素比较改为非阻断提示，不自动拒收、不自动重做，也不消耗第二次生图机会；是否采用由设计师查看成图后决定',
      '同批构图区域或强调色相似度也改为非阻断提示，不再因为系统认为两稿相似而丢弃已经生成的图片',
      '图片服务、网络或配置本身没有返回成图时仍显示真实失败原因；人工检查、单稿修改和单稿重试继续保留',
    ],
  },
  {
    version: 'V2.71', date: '2026-09-11', title: '单一主 DNA 与五款风格覆盖',
    items: [
      '原有设计库条目不删除、不改名，自动归入 9 个执行母 DNA，设计库详情可直接查看所属母 DNA 和实际覆盖方式',
      '每款只使用一条主参考 DNA 和一种材质表面修饰，取消第二条跨品类参考混合，参考 DNA 的主辅强调色直接主导成稿',
      '五款自动稿固定覆盖两款配色、一款材质表面、一款结构路径和一款完整图形，避免多款同时走花卉、涂鸦或手绘',
      '八个无图形母 DNA 明确禁止花卉、文字、数字、符号、贴纸、喷点、飞溅、涂鸦和手绘插画，完整图形仅保留一个批次席位',
      '材质继续由设计师手动选择；原鞋结构、外侧对称、鞋舌／鞋内／鞋底保护和 Logo 识别边界保持不变',
      '115 项逻辑测试、1–30 款批量队列、类型检查和正式构建通过，并发布到原有私有网站',
    ],
  },
  {
    version: 'V2.70', date: '2026-09-11', title: '人工选择材质并取消材质误拦截',
    items: [
      '上传原鞋后不再自动判断或代选材质，设计师必须按实鞋选择至少一种材质后才能开始生成',
      '取消高纹理像素对网布／飞织大面积改色的自动拒收，避免把皮革车线、压纹或 TPU 纹理误判为网面并浪费生图机会',
      '生成结果不再因材质像素推测被隐藏或强制重做，材质效果是否采用由设计师查看成稿后决定',
      '鞋型、摆位、完整画幅与俯视设计延续检查继续保留，防止生成结果改变原鞋结构或返回错误视角',
      '113 项逻辑测试、1–30 条批量队列、类型检查和正式构建通过',
    ],
  },
  {
    version: 'V2.69', date: '2026-09-11', title: '自动材质与五款平衡设计',
    items: [
      '原鞋照片就绪后自动采用材质推荐，设计师无需先选择材质或设计方向即可直接开始；材质与方向仍保留为可选修正',
      '五款批次固定以颜色和材质为主：两款完整色面、两款结构构图、最多一款图形或手绘表达，取消强制鞋帮大图案',
      '审美风格按配色、结构、图形三类与构图同步分配，避免繁花、涂鸦、喷绘和做旧同时占据多款',
      '纯配色、单区渐变和材质光泽可以独立成为完整设计，不再强制两个跨部位呼应或附加装饰细节',
      '批量生成遇到图片服务拥堵或浏览器连接失败时，失败稿会自动放回队列错峰续跑一次',
      '117 项逻辑测试、1–30 条批量队列、类型检查和正式构建通过',
    ],
  },
  {
    version: 'V2.68', date: '2026-09-11', title: '大皮面鞋帮主图案与多部位联动',
    items: [
      '宽阔平整的外侧皮革、合成革或致密闭合织物鞋帮正式列为图案画布，可在完整原裁片内使用喷绘、遮罩或手绘建立明显主图案',
      '主图案不再孤立出现，必须与 Logo 配色／外描边、相邻适配裁片、鞋头鞋面或外后跟至少一处使用同一色温、形态、边缘或光泽语言形成主辅关系',
      'Logo 浮雕、品牌形状、皮纹、压纹、开孔、车线与接缝继续完整保留；跨缝图案按原裁片分段对位，不进入网布、麂皮和全部保护区',
      '五款及以上批次在材质允许时固定包含至少一款“鞋帮图案联动”，并已同步到构图分流、Design DNA、图片硬规则和线上设计库',
      '113 项逻辑测试、1–30 条批量队列、类型检查和正式构建通过',
    ],
  },
  {
    version: 'V2.67', date: '2026-09-11', title: '四张原鞋也可设计并按实传角度出图',
    items: [
      '原鞋上传由固定五张改为接受四张或五张；左外侧仍是必传主设计画布，其余四个角度允许缺少一个',
      '升级图片角色协议，每款设计保存实际提供的角度；主图、衍生视图、重新生成和原位修改只发送现有原图，不再要求或伪造缺失角度',
      '成品页面只展示本款实际提供的角度，完成进度按四张或五张动态计算，单张及多选下载继续按已生成图片执行',
      '四张批量上传继续优先按文件名识别角度；没有角度名称时按列表顺序放入并提醒核对，缺失角度明确标记为不生成',
      '111 项逻辑测试、1–30 条批量队列、类型检查和正式构建通过',
    ],
  },
  {
    version: 'V2.66', date: '2026-09-11', title: '大 Logo 材质化设计与多字母配色',
    items: [
      '修复 Logo 保护规则过于保守导致模型主动绕开大 Logo 区域的问题，把“品牌形状锁定”和“Logo 表面可设计”拆开执行',
      '皮革、合成革、TPU／塑件、非接地橡胶、闭合织物、刺绣或印刷 Logo 可整面换色、渐变、喷色、描边，并允许大 Logo 直接成为整款主视觉和重点色面',
      '多字母 Logo 可逐字母使用不同颜色，但所有字形、拼写、顺序、间距、方向、比例、构成数量与品牌识别必须保持原样',
      '金属 Logo 是唯一默认不可改色的 Logo；保留原金属颜色、反光和质感，仅用周围底色与外部反差增强识别',
      '新增“大Logo主视觉”批次构图身份，并同步到设计提示、方向选择、制作预案、Design DNA 与设计库全局边界',
      '110 项逻辑测试、1–30 条批量队列、类型检查和正式构建通过',
    ],
  },
  {
    version: 'V2.65', date: '2026-09-11', title: '成图质量检查误判收敛',
    items: [
      '确认近期多次“生成失败”实际是图片已经返回后，被轮廓或网面像素检查连续退回；这些检查分别从 V2.33 和 V2.61 开始启用，所以早期版本不会出现同类失败',
      '轮廓检查改为只拒绝明显的鞋型、摆位、缩放和裁切错误；大面积换色使浅色鞋面从白背景中显现造成的中等像素面积变化，不再误判为鞋型变形',
      '网面检查改为只拒绝接近整片、跨多个区域的高置信强改色；约五至六成的模糊纹理变化交给人工放大检查，避免把皮革车线、TPU纹理或其他适配覆件误当成网面',
      '真正明显变形与接近整片网面强改色仍会自动拒收一次；原鞋结构、材质、Logo、鞋带、内侧与五视图规则保持不变',
      '109 项逻辑测试、1–30 条批量队列、类型检查和正式构建通过',
    ],
  },
  {
    version: 'V2.64', date: '2026-09-11', title: '图片服务拥堵错峰与失败原因标记',
    items: [
      '再次核对下午正式站点记录：设计准备接口全部返回 200，约 0.11 秒完成；突然失败发生在浏览器直连图片服务阶段，不是网站页面、设计库或新增设计步骤卡死',
      '停止把 V2.36–V2.62 已经内置到当前硬规则的历史发布快照重复拼进每款提示，只保留设计师后来手工新增的实时规则，减少提示长度与旧规则互相干扰',
      '设计保险箱内的旧稿再次生成、续做五视图或原位修改时也会清理已内置的版本快照，再补回当前有效的手工实时规则，无需重新上传原鞋或丢弃旧稿',
      '图片服务返回 408、425、429 或 5xx 后自动进入短暂冷却，后续稿件按 12 秒错峰发送；优先遵守服务端 Retry-After，降低拥堵时双并发连续撞限流的概率',
      '每张失败设计稿直接标明图片服务拥堵／限流、浏览器网络／直连、成图质量检查退回、配置问题或未知原因，并保留完整失败信息供单稿重试',
      '107 项逻辑测试、1–30 条批量队列、类型检查和正式构建通过',
    ],
  },
  {
    version: 'V2.63', date: '2026-09-11', title: '生成重试预算合并与提示精简',
    items: [
      '线上日志显示网站准备图片任务只需约 0.1–0.2 秒，主要等待发生在浏览器直连的图片服务，不是 Sites 页面或设计库读取变慢',
      '找到单张主图仍可能等待过久的程序原因：鞋型／网面质量纠正与同批构图重复纠正分别限两次，但两层嵌套后最坏会触发四次生图',
      '把两层纠正合并为每张主图共用一个质量预算：最多两次长期生图调用；预算用完后立即保留失败稿供手动重试，不再进入隐藏的第三、第四次等待',
      '风格身份提示只保留风格、构图、材质适配、色域和禁区；制作门槛、消费者价值与整片执行细节只在 Design DNA 和服务端硬规则中发送一次，减少重复与冲突',
      '快速服务错误仍允许 45 秒内唯一一次短续跑；已等待较久的服务错误不自动重复，批量并发仍保持两张以兼顾总体速度',
      '106 项逻辑测试、1–30 条批量队列、类型检查和正式构建通过',
    ],
  },
  {
    version: 'V2.62', date: '2026-09-11', title: '材质优先、风格表达与穿着场景',
    items: [
      '每款方案严格按材质与可修改区域、可执行工艺、风格及意义、消费者个性、主要部位、主色与完整配色、符号、名称的顺序生成，后一步不能推翻前一步',
      '整片构图先检查上传照片自动推荐并由设计师确认的材质；缺少适配实体覆件时自动改为局部工艺方案，避免把不可制作的网面效果带入后续风格',
      '新增亚文化、丧系、工业和重金属四类风格，总风格池扩展到 40 类；涂鸦、亚文化、丧系、日系、美式、街头、工业和重金属增加固定意义、形式与原创符号边界',
      '设计方向新增鞋款定位和职业场景；受众选择、配色重量、细节尺度和符号密度会随选择调整，不改变鞋楦，也不从照片猜测性别或职业',
      '名称改用与每种风格对应的艺术化鞋履名称，取消工业科技词与数字编号式命名',
      '普通可拆织物鞋带仍可整条离鞋染色或整条换新；任何品牌的快速鞋带、细绳锁扣、弹性速系与旋钮钢索系统都保持上传原样',
      '105 项逻辑测试、1–30 条批量队列、全部 DNA 数据迁移、类型检查和正式构建通过',
    ],
  },
  {
    version: 'V2.61', date: '2026-09-11', title: '网面成图拦截、快速鞋带与重试收敛',
    items: [
      '修复网面规则只写入提示、成图仍可能大范围换色的问题；新增生成后高纹理网面改色核验，不合格结果不会保存',
      '所有整片构图先按材质筛选，只能落在皮革、合成革、TPU／塑件或非接地橡胶覆件，网布、飞织和开放针织保持原底色',
      '普通可拆织物鞋带只通过整条离鞋染色或整条换新改色；萨洛蒙式快速鞋带只在确认兼容时整套换新，禁止在鞋上喷绘、局部染色或改变绳路与锁扣',
      '收敛图片服务、鞋型／材质核验、批次相似度和俯视图多层重试；45 秒内的临时失败只快速续跑一次，慢失败不再自动重复等待',
      '每次质量核验最多纠正一次，俯视和批次相似度不再额外嵌套循环；失败稿继续保留，可单独手动重试',
      '104 项逻辑测试、1–30 条批量队列、全部 DNA 数据迁移、类型检查和正式构建通过',
    ],
  },
  {
    version: 'V2.60', date: '2026-09-11', title: '网布局部薄喷与柔软度保护',
    items: [
      '修复网布材料策略和生图硬规则仍允许完整网布裁片均匀改色、覆盖旧版网面原色保护的问题',
      '网布、飞织和开放针织必须保持原底色为主，禁止整片均匀改色、大面积渐变和高覆盖喷涂',
      '网面只允许局部低覆盖、低密度薄喷或稀疏手绘，必须让真实网孔和纤维明显透出，并保留柔软与透气表现',
      '大面积重点色面优先转移到适合的皮革、合成革、TPU／塑件和非接地橡胶覆件；复合鞋面严格按材质分区',
      '所有网面方案仍需实物试样确认手感、透气、附着和耐折，图片不能作为可制作证明',
      '100 项逻辑测试、1–30 条批量队列、全部 DNA 数据迁移、类型检查和正式构建通过',
    ],
  },
  {
    version: 'V2.59', date: '2026-09-11', title: '俯视图强制融入主设计',
    items: [
      '修复俯视图保护语义过强、图片模型容易直接保留原鞋，而生成后又只检查鞋型没有检查设计延续的问题',
      '俯视原图继续锁定相机与结构，左外侧主稿改为强制外观来源；按真实裁片和俯视透视把设计重新投射到左右鞋',
      '真实可见的外侧鞋帮上沿、外侧鞋眼片、鞋头鞋面、外后跟与完整鞋带必须延续同一主设计',
      '新增俯视设计延续检查；结果与原图几乎相同时自动拒收并带纠正要求重试，不再保存为合格五视图',
      '内侧主体、鞋舌、鞋口、内里、鞋底以及原图鞋数、摆位和鞋型继续严格保持',
      '98 项逻辑测试、1–30 条批量队列、类型检查和正式构建通过',
    ],
  },
  {
    version: 'V2.58', date: '2026-09-11', title: '消费者炫耀价值与大小层级 DNA',
    items: [
      '根据同一原鞋的朋克金色与朋克机能手绘参考，补齐“远看主焦点＋近看专属细节”的设计层级',
      '新增十种消费者定制身份，覆盖品牌显眼、原色翻新、个性符号、鞋带联动、单片艺术展台、前后呼应和低调奢华等动机',
      '五款、十款批次优先使用互不重复的定制身份；每款的小符号、鞋带、边缘、光泽与 Logo 对比都必须服务同一主视觉',
      '黑金大色面、黑白方向手势、完整鞋带联动和原创微型符号关系写入正式 DNA 库，只提炼方法，不复制品牌花纹、文字、商标或鞋底装饰',
      '小 Logo 可增加独立外描边增强识别，但 Logo 本身的形状、比例、字形和方向保持不变',
      '96 项逻辑测试、1–30 条批量队列、全部 DNA 数据迁移、类型检查和正式构建通过',
    ],
  },
  {
    version: 'V2.57', date: '2026-09-10', title: '整片比例与单区重点设计',
    items: [
      '整片／重点区域方案调整为五款三款、十款五款；更大批次按约一半分配，其他工艺风格继续保留',
      '整片主模式改为选择一至三个区域，允许只重点设计鞋头、中腰、后腰后跟或外侧鞋帮中的一个部位，其余区域保持原样',
      '单个完整色面通过明暗、冷暖、饱和度、面积、留白和材质光泽对比形成整体感，不再强制其他区域重复或呼应',
      '新增单区整片渐变构图，渐变可以只落在一个完整原裁片，也可向一块邻接裁片延续终点色',
      '不同整片构图改用对应部位的工艺指令，避免鞋头、中腰、TPU或橡胶方案之间出现随机冲突',
      '91 项逻辑测试、1–30 条批量队列、类型检查和正式构建通过',
    ],
  },
  {
    version: 'V2.56', date: '2026-09-10', title: '整片改色成为批次主模式',
    items: [
      '修复旧整片分类混入喷涂、做旧与 Logo 主场、每款又强制加入随机笔触，导致多款长期只在线条、喷绘和手画之间变化的问题',
      '重建鞋头、中腰、后腰／外后跟、外侧鞋帮多片、前中后三段、皮革、TPU／塑件和非接地橡胶覆片八种整片构图族',
      '五款至少四款、十款至少八款、三十款至少二十四款采用整片改色；喷绘、做旧、线条与手画退为少数细节方案',
      '整片主模式选择两至四块完整原裁片从边界到边界改色，保留皮纹、孔、车线、反光和原结构，并让主辅强调色形成清楚面积层级',
      '参考 DNA 或风格工艺与整片模式冲突时自动舍弃冲突方法，防止大色面再次缩成 Logo 描边、局部喷点或手绘效果',
      '90 项逻辑测试、1–30 条批量队列、类型检查和正式构建通过',
    ],
  },
  {
    version: 'V2.55', date: '2026-09-10', title: '局部还原严格锁定修改区域',
    items: [
      '修复“Logo 部分还原成原鞋”被模型误解为整鞋还原的问题',
      'Logo 还原时只把对应角度原鞋作为 Logo 原形、原色和边缘细节的参考，不再把原鞋作为整张替换图',
      '修改范围限制在当前 Logo 所在的紧密区域，区域外以当前设计稿为唯一准则，喷涂、渐变、图案和其他设计必须保持不变',
      '所有局部还原要求统一增加区域遮罩规则，“还原原鞋”只作用于用户明确点名的部位',
      '89 项逻辑测试、1–30 条批量队列、类型检查和正式构建通过',
    ],
  },
  {
    version: 'V2.54', date: '2026-09-10', title: '单款修改与按需下载',
    items: [
      '删除右上角“新建项目”，避免误清空当前照片和设计成果；保留逐张删除与删除全部设计稿能力',
      '每款设计稿直接增加“修改本款”输入区，修改要求只作用于该款左外侧主图，并在原位置替换',
      '五角度成品的单图下载改为清楚的文字按钮，可生成一张下载一张，不要求五张全部完成或通过检查',
      '取消跨设计稿的“下载全部”和强制完整文件夹下载，改为勾选满意图片后仅下载所选角度',
      '88 项逻辑测试、1–30 条批量队列、类型检查和正式构建通过；代码规范检查仍只有项目既有问题',
    ],
  },
  {
    version: 'V2.53', date: '2026-09-10', title: '五视图按要求原位替换',
    items: [
      '取消设计调整区默认新建“修改稿”的流程，选择哪张五视图就只重新生成并替换原稿中的对应位置',
      '左外侧主图也纳入同一套原位修改流程；恢复鞋舌与鞋口边缘直接更新当前左外侧，不再另存一份新设计稿',
      '五视图修改提示改为最高优先级的单图原位修改，DNA 和主稿只用于核对一致性，不得借机重新设计未要求内容',
      '界面明确标注“原位置替换”，成功后清除本次选择，未选图片、设计名称和当前设计稿均保持不变',
    ],
  },
  {
    version: 'V2.52', date: '2026-09-10', title: '五视图主稿映射与原图纠偏',
    items: [
      '俯视、45°、后跟和左内侧改为只映射已通过的左外侧主稿，不再把风格 DNA 当成新一轮独立创作要求',
      '整双鞋俯视图强制识别左右鞋与内外侧，将主稿已出现的外侧鞋帮、鞋头鞋面、外后跟和整条鞋带同步到所有真实可见部位',
      '整双鞋 45° 逐块判断左右鞋的外侧与内侧，右脚外侧按解剖方向镜像主稿，所有可见内侧主体继续使用对应原图',
      '左内侧明确写了无需生成时直接采用上传原图；鞋型核验失败会显示原因，并把偏移数据送入第二次自动纠正提示',
    ],
  },
  {
    version: 'V2.51', date: '2026-09-10', title: '设计保险箱与关闭断网恢复',
    items: [
      '每次上传、任务状态变化以及主图或五视图返回后，自动把设计稿、生成图片、五张原鞋和材质选择保存到浏览器持久存储',
      '保险箱按登录账号隔离；重新打开网页会恢复原来的设计名称、DNA、各角度图片、检查状态与上传原图',
      '浏览器关闭或断网时仍在等待的主图与角度会保留为可续跑任务，重新进入后明确标记并可点击“生成／继续”恢复',
      '页面关闭时额外触发一次保存，并申请浏览器持久存储，降低自动清理造成的丢失风险',
    ],
  },
  {
    version: 'V2.50', date: '2026-09-10', title: '浏览器直连生图与逐十五秒进度反馈',
    items: [
      'V2.49 上线实测确认 Sites 服务器执行仍会在约 125 秒结束，页面随后静默重试，导致等待很久却看不到反馈',
      '生成时优先由浏览器直接连接已配置的图片服务，绕开 Sites 服务器的 125 秒执行上限；服务未开放跨域时自动回退网站转发',
      '主图和五视图每 15 秒显示当前设计、角度、等待秒数和尝试次数；自动续跑与直连回退均给出明确状态',
      '提示词仍由站点按五张原图角色和完整生产规则生成，浏览器直连只改变传输路径，不改变设计规则与鞋型核验',
    ],
  },
  {
    version: 'V2.49', date: '2026-09-10', title: '慢速生图不断线与缺图自动续跑',
    items: [
      '根据正式站点日志定位：超过约 125 秒仍未返回首个响应体时，站点网关会返回 524，造成批次少图与五视图失败',
      '生图接口改为立即确认接收并每 15 秒反馈等待状态，允许中转站用 2–15 分钟完成图片后再返回结果',
      '临时网络错误、限流、服务错误及长耗时后返回的 400 会自动续跑一次，减少单张主图或单个角度缺失',
      '继续执行逐角度原图画布与鞋型核验；未降低鞋型、鞋底、摆位、角度或完整画幅的验收标准',
    ],
  },
  {
    version: 'V2.48', date: '2026-09-10', title: '五十一组风格参考提炼与 DNA 扩充',
    items: [
      '人工核对 51 组原鞋、设计成品与风格标注，提炼九组可复用的构图、配色和表面工艺 DNA',
      '新增高街、户外、硬核、幻彩、多巴胺、千禧、浪漫和繁花八种风格，风格池由 28 种扩展到 36 种',
      '每种有参考证据的风格新增具体主场、覆盖区域、边缘、密度与工艺说明，并进入独立风格强指令',
      '金银与电镀观感只转译为表面金属漆视觉；包绕线默认是表面路径，实体绑带继续执行四条件准入',
      '参考图中的鞋型、鞋底、裁片或保护区变化全部舍弃，只迁移可在原鞋上实现的视觉关系',
      '80 项逻辑测试、1–30 条批量队列、数据库迁移校验、类型检查和正式构建通过，并更新现有 Sites 站点',
    ],
  },
  {
    version: 'V2.47', date: '2026-09-10', title: '风格身份独立执行与批次多样性可核对',
    items: [
      '风格从长篇 DNA 中拆为独立最高创意指令，明确约束主形、覆盖区域、边缘语言、细节密度与工艺节奏；只换颜色判定失败',
      '五款批次五种不同风格，十款批次至少八种且当前分配十种；十款以上按七成以上不同风格受控重复',
      '每张设计图下方明确显示设计名称、设计风格与配色色系，生成时发送的身份可直接人工核对',
      '同批构图相似阈值收紧，并把自动重试从两次增加到三次，减少同一构图只改颜色的结果',
    ],
  },
  {
    version: 'V2.46', date: '2026-09-10', title: 'Tiffany 蓝正式进入配色 DNA',
    items: [
      '根据已取得的颜色使用许可，将 Tiffany 蓝作为明确颜色名称直接写入配色 DNA，不再改称珠宝盒蓝灵感',
      '黑底可用 Tiffany 蓝进行 Logo 完整描边、外侧鞋帮主路径、局部整片喷色或完整鞋带配色',
      '白底可用 Tiffany 蓝作为外侧主色，与冷银或原白建立清亮、高级的主辅关系',
      '颜色许可只用于配色；原鞋 Logo 继续保持原形、比例、方向与品牌身份，不增加 Tiffany 文字或商标',
      '80 项逻辑测试、1–30 条批量队列、类型检查和正式构建通过，并更新现有 Sites 站点',
    ],
  },
  {
    version: 'V2.45', date: '2026-09-09', title: '黑白底高级色系 DNA 与十款色彩分流',
    items: [
      '新增黑白底检测，并建立二十五组可制作的色系 DNA；黑底与白底分别使用对应色池，其他底色按色彩关系转译',
      '加入珠宝盒蓝描边、电光蓝、古金、黑红旧银、白底彩虹渐变、钴蓝亮橙、奶油酒红香槟金等高级配色',
      '五款和十款批次的色系 DNA 保证不重复，并分别约束面积比例、Logo 描边、渐变路径、工艺与光泽',
      '参考 DNA 的配色不再覆盖本款色系；只保留可用比例关系，并向当前审美风格和黑白底色系转译',
      '名称改为“审美风格｜色系 DNA｜独立名称”，便于直接核对风格、颜色和方案是否重复',
      '80 项逻辑测试、1–30 条批量队列、类型检查和正式构建通过，并更新现有 Sites 站点',
    ],
  },
  {
    version: 'V2.44', date: '2026-09-09', title: '28 种审美风格标签库',
    items: [
      '新增甜酷、甜美、废土、军旅、工装、山系、做旧、森系、复古油滑风、波西米亚风、朋克、暗黑、赛博、哥特等 28 种审美风格',
      '每种风格包含独立视觉语言、色域、工艺和禁止退化条件，不作为空名称或单纯换色标签',
      '每款同时分配审美风格与构图风格族；同批前 28 款审美风格不重复，并继续执行相似构图拒收',
      '乳腺癌主题按公益关怀方向表达，以抽象粉红丝带、希望和支持为核心，禁止病理图像、医疗承诺与戏谑表达',
      '78 项逻辑测试、1–30 条批量队列、类型检查和正式构建通过，并更新现有 Sites 站点',
    ],
  },
  {
    version: 'V2.43', date: '2026-09-09', title: '同批风格强制分流与相似构图拒收',
    items: [
      '修复同批随机参数独立抽取却可能落入相近高层风格的问题；五款任务现在先分配五个互不重复的风格身份',
      '新增整片色域、雾化喷涂、硬边模块、整片渐变、Logo 主场、做旧擦染、速度线带、负形留白、有机网络、工程分区、手势笔触和光学波纹十二类分流',
      '每款明确自己的必须特征与禁止退化方式，并收到同批其他款式的保留身份，禁止借用相同构图、覆盖区域、边缘和工艺节奏',
      '生成后新增去色改动区域检查；同一构图只换颜色会被判为相似并自动重试一次，不再只检查文件是否完全相同',
      '已核对线上 DNA 库；V2.36 因旧绑带规则被 V2.37 归档，V2.34–V2.36 其余有效规则由 V2.43 重新整合为启用中的全局规则',
      '76 项逻辑测试、1–30 条批量队列、类型检查和正式构建通过，并更新现有 Sites 站点',
    ],
  },
  {
    version: 'V2.42', date: '2026-09-09', title: '大胆整片喷涂与整体裁片设计',
    items: [
      '提高整片设计出现比例：多数新稿优先选择完整现有外侧裁片作为大面积主视觉，不再只做局部点缀',
      '新增整片主场、多裁片整体色域、连续整片喷绘、整片渐变和主辅整片对撞五类构图骨架',
      '允许适配材料使用大胆高覆盖喷色、整片改色和跨裁片连续色场，同时保留真实裁片、接缝、开孔和材质纹理',
      '设计库新增 V2.42 全局规则，现有与以后新增的 DNA 均接受整片设计方法；鞋型、鞋底、内侧、鞋舌、鞋口和 Logo 保护继续生效',
      '72 项逻辑测试、1–30 条批量队列、类型检查和正式构建通过，并更新现有 Sites 站点',
    ],
  },
  {
    version: 'V2.41', date: '2026-09-09', title: '五视图可直接重新生成',
    items: [
      '新增“重新生成所选角度”，无需填写返修要求；从对应角度原鞋和当前左外侧主设计重新出图',
      '一次可选择一个或多个衍生角度，只替换所选图片，未选角度和左外侧主设计保持不变',
      '左内侧仅在已有鞋头、鞋跟或合格绑带延续设计时允许重新生成；使用原图的左内侧继续保持原图',
      '重新生成后的角度恢复为待人工边界检查；俯视图临时失败仍自动重试一次并最长等待 15 分钟',
      '71 项逻辑测试、1–30 条批量队列、类型检查和正式构建通过，并更新现有 Sites 站点',
    ],
  },
  {
    version: 'V2.40', date: '2026-09-09', title: '鞋头鞋跟跨角度延续与俯视图恢复',
    items: [
      '左内侧继续禁止独立设计；主稿若设计鞋头鞋面或外后跟，只在左内侧真实可见的同一部位延续，其他内侧鞋帮保持上传原图',
      '主稿没有设计鞋头鞋面、外后跟且没有合格绑带时，左内侧直接使用上传原图，不额外调用生图',
      '兼容夜航切片等已经生成的 V2.39 设计：再次点击开始／继续时会识别旧 DNA 中的鞋头、后腰设计并补生成左内侧',
      '俯视图由最后一张提前到左内侧之后生成，临时失败会自动重试一次；15 分钟超时不会自动重复消耗等待时间',
      '俯视图严格使用上传的整双鞋俯视原图，只延续真实可见的外侧、鞋头鞋面和外后跟设计，保持鞋数、方向、间距、鞋舌与鞋带',
      '70 项逻辑测试、1–30 条批量队列、类型检查和正式构建通过，并更新现有 Sites 站点',
    ],
  },
  {
    version: 'V2.39', date: '2026-09-09', title: '整体鞋帮设计骨架与跨部位呼应',
    items: [
      '降低纯配色方案出现比例；即使选择克制配色，也必须改变色域边界、面积层级和工艺节奏',
      '每款随机选择独立的整体鞋帮设计骨架，先建立一个主视觉，再在至少两个不同部位形成统一的次级呼应',
      '新增外侧框架、大面积主形、连续视觉带、技术分区、材质层级、负形切入、Logo 中心和前后平衡八类整体方法',
      '生成规则明确禁止逐裁片平涂换色后结束，必须呈现遮罩留白、沿缝轮廓、密度变化、统一笔触或材质反光关系之一',
      '继续锁定原鞋楦、鞋底、裁片、接缝、开孔、材质、内侧、鞋舌、鞋口与 Logo，不用新增物理结构冒充设计变化',
      '69 项逻辑测试、1–30 条批量队列、类型检查和正式构建通过，并更新现有 Sites 站点',
    ],
  },
  {
    version: 'V2.38', date: '2026-09-09', title: '慢速生图延长等待与状态反馈',
    items: [
      '中转站单张生图等待上限延长到 15 分钟，适配接近 3 分钟及更慢的图片模型',
      '浏览器等待上限同步延长到 16 分钟，保证服务器仍有时间返回图片或明确错误',
      '主图与五视角生成中明确提示慢速模型可能需要 3–15 分钟，并提醒保持页面打开',
      '批量任务仍按完成顺序更新；单张慢图不会被提前判定失败，返回后自动进入下一张',
      '67 项逻辑测试、1–30 条批量队列、类型检查和正式构建通过，并更新现有 Sites 站点',
    ],
  },
  {
    version: 'V2.37', date: '2026-09-09', title: '绑带多条件准入与前掌包绕',
    items: [
      '绑带取消普通随机使用；只有照片同时确认高帮、厚底和鞋底大纹路时才进入候选',
      '候选鞋还必须从五视角确认鞋底前半部存在可嵌入绑带的连续凹槽，任一条件不明确就不加绑带',
      '绑带必须包绕鞋整体前半部分并嵌入鞋底凹槽，不能悬空经过接地区，以减少落地磨损',
      '使用绑带时，左内侧只生成这条功能绑带，内侧原鞋颜色、图案、材质与结构保持上传原图',
      'DNA 库启用 V2.37 全局规则并停用 V2.36 旧绑带规则，避免历史 DNA 放宽准入条件',
      '65 项逻辑测试、1–30 条批量队列、类型检查和正式构建通过，并更新现有 Sites 站点',
    ],
  },
  {
    version: 'V2.36', date: '2026-09-09', title: '外侧鞋帮、绑带、Logo 与鞋头 DNA',
    items: [
      '主要设计区域统一为左右外侧及外侧鞋帮；左右内侧不设计，左内侧成品直接使用上传原图',
      '允许在不改变鞋楦、鞋底和整体轮廓的前提下增加受控绑带风格，绑带不得进入内侧、鞋舌、鞋口、鞋内或鞋底',
      'Logo 可依原样等比放大并扩展到其他外侧允许区域；鞋体结构可自然遮挡少量，但整体必须明确可识别且不能主动删减或变形',
      '鞋头前包边作为高磨损保护区减少设计；鞋头鞋面可增加独立大图案，或使用与主设计延续的新图案',
      '新增全局 DNA 规则迁移，使历史成品 DNA、已解构照片 DNA 和以后新增的 DNA 共同遵守本版边界',
      '64 项逻辑测试、1–30 条批量队列、类型检查和正式构建通过，并更新现有 Sites 站点',
    ],
  },
  {
    version: 'V2.35', date: '2026-09-09', title: 'Logo 完整性与品牌主视觉',
    items: [
      'Logo 轮廓、比例、字形、方向和全部构成设为绝对保留，禁止删除、裁切、拆解、替换或变形',
      '允许通过喷涂换色、对比描边、Logo 内渐变和背景色差提升品牌显眼度',
      '新增 Logo 放大主视觉策略：小 Logo 可围绕原中心等比放大到外侧允许区域内的最大完整尺寸',
      '随机设计会在参考 Logo 关系与新 Logo 策略之间变化，使部分款式以品牌识别为视觉重点',
      '放大 Logo 不能跨入内侧、鞋舌、鞋口、鞋内或鞋底等保护区，也不能遮挡鞋体结构',
    ],
  },
  {
    version: 'V2.34', date: '2026-09-09', title: '外侧鞋帮设计语言扩展',
    items: [
      '允许在左右外侧前掌、中腰、后腰和外侧鞋眼片等现有鞋帮表面增加更明显的设计',
      '新增沿裁片描边、遮罩留白、局部渐变、颗粒飞溅、干刷和擦染等鞋帮处理方式',
      '每款随机选择一项外侧鞋帮构图策略，并与已有工艺 DNA、配色和材质规则共同生成',
      '所有处理仍是原位表面改色或绘制，不得增加裁片、开孔、绑带、填充或改变鞋型结构',
      '继续保护内侧、鞋舌、鞋口、鞋内和鞋底；鞋头与外后跟只承担同一设计的必要衔接',
    ],
  },
  {
    version: 'V2.33', date: '2026-09-09', title: '外侧限定与五视图鞋型锁定',
    items: [
      '设计范围固定为左右外侧；左内侧成品继续直接使用上传原图，内侧主体不进入模型设计',
      '鞋头与外后跟只允许延续同一外侧设计以保持完整性，不得新增独立图案或改变结构',
      '五视图继续固定为左外侧、左内侧、双脚后跟、整双鞋45°和整双鞋俯视，并逐张使用对应上传照片作为画布',
      '新增像素配准提示与生成后轮廓核验，检测鞋型、摆位、画幅或长宽比例变化；不合格结果自动再生成一次，连续失败则拒收',
      '俯视图额外锁定两鞋长度、宽度、鞋头方向、旋转、间距、鞋口、鞋带路径和左右差异',
    ],
  },
  {
    version: 'V2.32', date: '2026-09-09', title: '照片视觉工艺 DNA 重提炼',
    items: [
      '重新读取已上传成品照片，按鞋部位计算软硬边、局部斑驳、颗粒变化和方向差异，不再只从颜色推测工艺',
      '新增柔边渐变／晕染、硬边遮罩、做旧擦染／斑驳、喷点／飞溅和方向性干刷／笔触五类视觉工艺候选',
      '原鞋＋成品模式会扣除原鞋本身纹理，只把成品新增或增强的表面效果作为可复用工艺线索',
      '生成时若照片DNA检出特殊工艺，会在材料与保护边界允许的部位至少转译一种，拒绝只换纯色',
      '随机工艺库增加色雾渐变、颗粒密度渐变、海绵拍染、干擦做旧和多种遮罩留白手段',
      '已有V1/V2照片分析会自动升级为V3工艺DNA，无需重新上传照片',
      '59项逻辑测试、1–30条批量队列、类型检查和正式构建通过；静态检查仍为既有问题',
    ],
  },
  {
    version: 'V2.31', date: '2026-09-09', title: '鞋型、部位与工艺 DNA',
    items: [
      '照片解构从整体配色扩展为鞋型轮廓，以及鞋头、前掌外侧、中腰／Logo 区、后腰外侧、外后跟和鞋底候选区六个部位',
      '原鞋＋成品会逐部位比较主色、面积、对比和线条密度，并为每个部位形成工艺候选与新鞋转译规则',
      '每次生成先读取当前上传原鞋的轮廓和可见部位，再选择、变异或舍弃历史成品因素，避免把不同鞋型生硬套用',
      '每款只选1–3项适配的历史因素，并增加至少一个库外的新构图、节奏、笔触、留白或配色关系',
      '已有V1照片分析在管理员刷新后自动升级为V2部位DNA，无需重新上传照片',
      '58项逻辑测试、1–30条批量队列、类型检查和正式构建通过；静态检查仍为既有问题',
    ],
  },
  {
    version: 'V2.30', date: '2026-09-08', title: '项目内照片解构与 DNA 更新',
    items: [
      '设计库直接读取项目已保存的照片，在网页内提取主辅色、比例、明暗、饱和度和对比结构',
      '项目接口根据照片结构生成完整 DNA，并与参考库启用状态一次写入；不读取或调用中转站',
      '已有待采用照片无需重传，管理员刷新网页后自动顺序解构并逐条更新 DNA 库，也可手动重试',
      '补充项目内解构、失败重试、旧照片复用和中转站隔离回归测试',
      '57项逻辑测试、1–30条批量队列、类型检查和正式构建通过；静态检查仍为既有问题',
    ],
  },
  {
    version: 'V2.29', date: '2026-09-08', title: '左外侧主设计与左内侧五视角',
    items: [
      '五张上传与五张成品统一为左外侧、左内侧、双脚后跟、整双鞋45°和整双鞋俯视，移除右外侧单图',
      '生成主设计稿严格使用左外侧原图；左内侧直接保留上传原图，不调用模型、不复制外侧图案或改色',
      '修改区提供明确的重新生成按钮；恢复鞋舌与鞋口边缘可直接生成修复稿，并锁定其他设计不变',
      '线上确认原有中转站看图模型持续返回503，照片和待采用记录完整保留；V2.30 已改为项目内解构',
    ],
  },
  {
    version: 'V2.28', date: '2026-09-07', title: '修复正式环境解构请求',
    items: [
      '根据线上失败记录定位到边缘运行环境不支持解构请求使用 redirect:error',
      '改用正式环境支持的安全重定向模式，照片分析请求现在可以实际发送到中转站',
      '失败照片继续保留，可直接重新执行全部待采用任务',
    ],
  },
  {
    version: 'V2.27', date: '2026-09-07', title: '上传即入库并自动解构',
    items: [
      '图片上传后直接进入鞋类设计趋势参考库，系统自动选择看图模型并开始解构',
      '移除照片解构模型的手工配置，已有待采用照片可直接批量重试并更新 DNA 库',
      '仅需保存中转站地址和 Key；照片、失败记录和重试能力继续保留',
    ],
  },
  {
    version: 'V2.26', date: '2026-09-07', title: '中转站配置可见校验',
    items: [
      '修复设置未保存却显示“已启用”的误导状态，直接在设置窗口提示缺少或无效字段',
      '管理员保存时必须填写 HTTPS 地址、Key、图片模型和支持看图的照片解构模型',
      '配置不完整时不再把待采用照片改成失败，补齐设置后可直接继续批量解构',
      '60 项逻辑测试、30 款队列、类型检查和正式构建通过；静态检查保持 86 项既有错误',
    ],
  },
  {
    version: 'V2.25', date: '2026-09-07', title: '批量完成待采用照片 DNA',
    items: [
      '设计库新增“一次解构全部待采用”，按顺序处理未完成照片并实时显示进度',
      '批量任务遇到缺少中转站照片模型配置时立即停止，避免 30 条记录重复失败',
      '每条完整结构写入成功后立即启用并更新 DNA 库，失败照片继续保留以便重试',
      '线上核对 32 组照片：2 组已完成、30 组待采用；60 项测试、30 款队列、类型检查与正式构建通过，静态检查仍为 86 项既有错误',
    ],
  },
  {
    version: 'V2.24', date: '2026-09-07', title: '照片自动解构并更新跨品类 DNA',
    items: [
      '单组灵感图支持汽车、服装、包袋、运动、艺术、游戏视觉和鞋类等来源，不再错误限定为鞋类成品',
      '照片上传后自动生成颜色比例与 HEX、来源类别、表达、意义、转译、制作和证据等完整 Design DNA 结构',
      '完整结构与照片分析结果一次写入并立即启用；结构不完整时保留照片、拒绝污染 DNA 库并支持重试',
      '60 项逻辑测试、1–30 款队列检查、类型检查与正式构建通过；静态检查保持 86 项既有错误，无新增；由 V2.25 一并发布',
    ],
  },
  {
    version: 'V2.23', date: '2026-09-07', title: '设计导出防覆盖与换机接续',
    items: [
      '全部草稿导出时，同名及清理后重名的设计自动编号，每款图片独立保留',
      '选择本地保存位置时避开已有同名文件和文件夹，并兼容 Windows 保留名称',
      '同步项目上下文中的右外侧成品定义，保留旧稿角度名称和人工边界检查',
      '59 项测试、1–30 款队列检查、类型检查与正式构建通过；静态检查仍有 86 项既有错误，无新增；尚未发布，未调用付费真实生图',
    ],
  },
  {
    version: 'V2.22', date: '2026-09-05', title: '设计稿修改分支与鞋口硬锁定',
    items: [
      '右侧增加“修改当前设计稿”：结合当前主图、五张原鞋和修改意见生成一张新的独立设计稿，旧稿完整保留',
      '整片鞋舌、鞋舌标签与边缘、鞋口包边/滚边及靠近内里的上沿列为硬锁定区，禁止改色、喷色、图形覆盖或主题色渗入',
      '新修改稿重新进入五角度生成流程，并将全部角度的边界检查重置为待人工确认',
      '54 项逻辑测试、类型检查与正式构建通过，覆盖设计稿分支、图片角色、锁定区提示与原有五角度返修；未调用付费真实生图，实际边界效果仍需人工检查',
    ],
  },
  {
    version: 'V2.21', date: '2026-09-05', title: '原图画布与人工边界检查',
    items: [
      '五成品对应五原图：左外侧、右外侧、后跟、45°与俯视；旧稿内侧不静默重标，仍可查看和导出',
      '派生角度以目标原鞋为第一画布，返修以当前图为第一画布、目标原鞋紧随；主稿仅参考设计状态，旧协议拒绝发送',
      '麂皮禁止整体改色，仅小面积低覆盖薄喷或局部笔绘并保留绒面；显色、附着、耐折与绒面恢复待实物试样',
      '逐角度人工标记边界，五张全部合格才可完整交付；生成或返修后重置检查，提供恢复锁定区预设',
      '51 项测试通过；没有像素遮罩或自动视觉验收，真实模型与保护区域成图效果尚待人工实测',
    ],
  },
  {
    version: 'V2.20',
    date: '2026-09-05',
    title: '批量上传与中文设计方向菜单',
    items: [
      '原鞋支持一次选择五张，按明确角度文件名分配；无法识别时按文件列表顺序放入并提示核对，保留单张删除和替换',
      '上传区改为紧凑缩略图列表，显示角度、文件名与上传反馈；整组处理失败保留原组，避免新旧鞋照片混用',
      '设计方向菜单全部显示中文，使用不透明底色、清晰选中态、受限滚动高度和靠近控件的稳定展开位置',
      '保留五视角协议、设计库和制作规则；49 项逻辑测试与类型检查通过，覆盖角度分配、菜单中文及既有功能；未调用付费生图，页面实际操作效果待使用者核对',
    ],
  },
  {
    version: 'V2.19', date: '2026-09-05', title: '制作边界优先',
    items: [
      '原鞋保护与喷涂、绘画制作路径先于审美；所有风险等级排除明确超能力工艺，未知条件保持待评估',
      '每款记录遮罩、曲面接缝、图形尺度、左右复现、工序和返工风险，随设计指令与入库摘要保留',
      '候选标为待制作评估 / 试样；颜料适配、附着及耐折未验证时不得判为可投产；制作预案为文字规则推导，不替代实物评估',
      '42 项测试及类型检查通过；保留原库和五视角协议；真实模型、遮挡区域与实际制作效果仍需人工检查',
    ],
  },
  {
    version: 'V2.18',
    date: '2026-09-05',
    title: '跨品类设计 DNA 与生成方向',
    items: [
      '在原素材库兼容增加跨品类 DNA，保留照片自动解构、旧资料与既有图片',
      '29 条 DNA 包含 27 条新增与 2 条原资料增强，支持别名、来源、层级与关键词筛选',
      '配色比例、表达、Logo 与情绪实际进入生成；新增方向控件及 30 款选项，保留 10/20 款',
      '按情绪、配色语言、风险与趋势偏好选择参考，允许跨品类表达组合及有界颜色比例变异，保存每款来源与比例',
      '统一鞋头可参与整体配色，保留原鞋结构及多角度约束；未实现区域地图、自动视觉审稿和销售反馈学习',
      '原鞋第二图为右外侧，成品第二图为推导左内侧；分离角度角色、固定每款原鞋依据，45°与俯视保留原摆位，内侧主体不设计，鞋头鞋跟仅延续主稿；旧角度不静默重标，实际图像待人工检查',
      '40 项行为测试与类型检查通过，设计库搜索、筛选和详情已本地验证；真实看图模型与五视角图像效果尚待联调及人工检查',
    ],
  },
  {
    version: 'V2.17',
    date: '2026-09-05',
    title: '照片自动解构与实时 DNA 入库',
    items: [
      '上传原鞋＋成品或仅成品后自动调用中转站看图模型，分析成功即保存并启用设计 DNA',
      '新增解构报告和参考照片查看，包含设计边界、配色比例、构图、工艺、可复用模式与不确定项',
      '失败保留照片并提供重试；历史待解构记录无需重传，可直接自动解构',
      '每个新设计批次先读取最新库，解构边界和模式进入设计指令；其他页面定时同步库状态',
      '中转站设置增加照片解构模型，沿用已有地址和 Key；需中转站开通图片输入与文字分析能力',
      '已通过上传、启用、重试、超时、重复请求及权限的模拟联调；真实模型开通后需验证其照片识别效果',
    ],
  },
  {
    version: 'V2.16',
    date: '2026-09-04',
    title: '非强制符号、意义价值与受众分层',
    items: [
      '设计主题分为纯配色与材质、色彩情绪、克制层次、文化叙事、意义符号和故事化手绘，符号不再是每款必选项',
      '无符号主题明确禁止数字、文字与图腾，只用配色比例、喷色、材质边界和留白完成设计',
      '使用符号时必须建立“文化来源＋风格体系＋原创符号＋意义价值”的完整关系，禁止无意义贴图',
      '在情绪价值之外增加成长、探索、自信、平衡、归属、突破、真实与新生等意义价值',
      '增加学生、年轻女性、年轻男性、年轻白领、品质客群和创意表达客群定位，覆盖 16–40 岁中产及以上定制受众',
      '系统新增设计库条目只在缺失时补入，不再覆盖管理员后续修改、停用或调整过的内容',
    ],
  },
  {
    version: 'V2.15',
    date: '2026-09-04',
    title: '连续照片入库与文化符号扩展',
    items: [
      '修复原鞋＋设计成品上传成功后，同一批或同名照片无法再次触发选择的问题',
      '每组照片保存后自动清空文件选择，可在左侧连续上传下一组而无需刷新页面',
      '设计库待解构照片增加明确的“填写解构结果并更新”入口，保存时直接启用分析后的 DNA',
      '符号体系扩展为宇宙、自然、植物、音乐、城市、运动、科技、手工、东方抽象、情绪与节庆等方向',
      '数字与字母降为低频可选类别，未明确选择图形编码主题时禁止模型自行添加号码、日期或型号文字',
    ],
  },
  {
    version: 'V2.14',
    date: '2026-09-04',
    title: '首次管理员注册修复',
    items: [
      '修复线上密码加密迭代次数超过运行平台上限，导致首次管理员注册接口中断的问题',
      '密码加密参数调整为平台支持的最高迭代次数，管理员账号可正常建立并登录',
      '登录与注册接口即使遇到空响应，也会显示明确失败提示，不再出现 JSON 解析错误',
      '失败发生在账号写入之前，不会产生残缺管理员记录，可直接重新提交注册',
    ],
  },
  {
    version: 'V2.13',
    date: '2026-09-04',
    title: '内部账号、邀请码与用户管理',
    items: [
      '在网站外层身份验证之后增加内部登录页，使用独立登录名和密码区分不同使用者',
      '首次访问由主管理员建立 xzxq1 账号并自行设置密码，登录状态可保留 30 天',
      '管理员可以生成一次性邀请码，新用户凭邀请码自行设定登录名、显示名称和密码',
      '增加内部用户管理，可查看账号、区分管理员与普通设计师、停用账号并重置密码',
      '生成、设计库和图片接口统一校验内部账号，普通设计师不能绕过页面访问管理员功能',
    ],
  },
  {
    version: 'V2.12',
    date: '2026-09-04',
    title: '多账户角色权限与任务隔离',
    items: [
      '接入网站登录身份，支持 2 个主管理员账号与 8 个普通设计账号并行使用',
      '主管理员拥有设计库实时更新、照片入库、条目修改删除和材质库维护权限',
      '普通设计账号仅显示上传、生成、暂停、修改、查看和下载工作区',
      '设计库写入、状态修改、照片入库、素材上传与删除全部增加后台管理员校验',
      '每个浏览器登录会话独立维护上传照片、设计队列、返修选择和下载任务，互不覆盖',
    ],
  },
  {
    version: 'V2.11',
    date: '2026-09-04',
    title: '五角度槽位锁定与风格体系扩展',
    items: [
      '五张原鞋照片改为逐角度独立上传槽位，不再依赖文件选择顺序，杜绝俯视与 45°互换',
      '输入与成品顺序统一为左外侧、左内侧、双脚后跟、整双鞋 45°、整双鞋俯视并一一映射',
      '左内侧完整保留原鞋外观，只允许同步整条鞋带颜色；外侧设计不得复制到内侧',
      '鞋带允许配合主题改色，但必须从鞋孔交叉段到鞋带末端整体连续一致',
      '建立 20 种独立风格体系，风格差异由构图、笔触、密度、节奏和情绪决定，不以换色代替换风格',
      '五角度生成继续锁定各自上传原图的鞋数、方向、构图、材料和白色背景',
    ],
  },
  {
    version: 'V2.10',
    date: '2026-09-04',
    title: '批量队列修正、材质推荐与鞋头耐磨保护',
    items: [
      '修复 PNG 仅按长度和首尾片段判断重复导致正常设计稿被误判并重新提交的问题',
      '改用整张图片 SHA-256 精确指纹，并把重复结果的自动重试限制为一次',
      '区分等待队列和已发送中转站状态，批次结束显示完成数量，残留任务自动转为可重试',
      '验证 5、10、15、20 款双并发任务全部领取、无遗漏、无重复和无队列残留',
      '上传五张原鞋图后自动分析表面纹理并推荐材质，设计师仍可手动增减',
      '鞋头正面、前包边和中央上方设为耐磨保护区；只允许外侧边缘窄幅延续配色',
    ],
  },
  {
    version: 'V2.9',
    date: '2026-09-04',
    title: '左侧设计库实时更新',
    items: [
      '在网站左侧固定增加设计库实时更新对话窗口，不需要离开当前设计工作区',
      '支持直接输入设计要求或硬规则，提交后立即启用并同步到线上设计库',
      '所有已启用的实时规则都会写入下一批每款 Design DNA，不再随机漏用',
      '支持原鞋加设计成品、仅设计成品两种照片上传方式，照片实时进入待解构区',
      '提交后自动刷新设计库数量和状态，照片未经确认不会直接污染正式生成规则',
    ],
  },
  {
    version: 'V2.8',
    date: '2026-09-04',
    title: '生成任务防卡死与单稿重试',
    items: [
      '修复中转站或上游请求无响应时，单张设计图永久停留在生成中的问题',
      '每个生图请求增加独立任务编号，线上日志可判断请求是否发出、完成、失败或超时',
      '中转站等待超过 12 分钟自动结束并显示明确原因，不再无限占用任务队列',
      '失败的设计稿可直接点击重试，只重新生成该稿，不影响其他已完成任务',
      '中转站返回非标准错误页面时显示 HTTP 状态，方便继续定位线路问题',
    ],
  },
  {
    version: 'V2.7',
    date: '2026-09-04',
    title: '照片解构入库',
    items: [
      '设计库新增照片解构入库入口，提供标准入库和快速入库两种模式',
      '标准模式支持原鞋与设计成品各 1 至 5 张，推荐上传同角度五角度完整组',
      '快速模式允许仅上传设计成品，并标记为视觉参考，不能作为准确生产边界',
      '上传照片保存到线上素材库，元数据先进入待解构和待采用状态，不立即参与生成',
      '删除待解构条目时同步清理对应的原鞋图和设计成品图',
    ],
  },
  {
    version: 'V2.6',
    date: '2026-09-04',
    title: '三页面工作流与可维护材质库',
    items: [
      '把材质选项、设计稿和五角度成品从页签改为三个独立工作页面，并增加清晰的上一步、下一步导航',
      '材质选择页面增加鞋类材质说明，可新增自定义材质或删除不需要的材质，修改保存在当前浏览器设备',
      '设计稿页面每款只展示一张左外侧主图，继续保持桌面端一行三款供快速选择',
      '五角度成品页面按当前设计稿集中展示五张图片，并支持悬停放大和点击全屏检查',
      '提高页面标题、正文、按钮、状态和表单字号，改善长时间设计工作的可读性',
    ],
  },
  {
    version: 'V2.5',
    date: '2026-09-03',
    title: '材质驱动生成与中央分页工作台',
    items: [
      '依据八大鞋面材质体系新增可多选材质面板，流程调整为上传照片、选择材质、开始生成',
      '材质选择写入每款 Design DNA，并按网布、针织、织物、合成革、天然皮革、薄膜 TPU、橡胶和复合鞋面分别制定设计策略',
      '中间工作区调整为材质选项、设计稿、五角度成品三个页签，桌面端设计稿固定每行三款',
      '五角度成品从右侧移动到中央页签，可点击放大、选择返修角度和单张下载',
      '右侧只保留设计名称、返修角度、修改要求和提交操作',
    ],
  },
  {
    version: 'V2.4',
    date: '2026-09-03',
    title: '单款控制与全部图片归档',
    items: [
      '每张设计主图下方新增单款开始、暂停和删除控制，单款状态互不影响',
      '顶部增加开始全部、暂停全部、结束全部和删除全部，统一管理当前批次',
      '新增一键下载全部已生成图片，并优先弹出本地保存位置选择',
      '全部下载按设计名称建立独立文件夹，图片统一命名为设计名称加视角位置',
      '浏览器不支持目录选择时自动下载保持相同文件夹结构的 ZIP 压缩包',
    ],
  },
  {
    version: 'V2.3',
    date: '2026-09-03',
    title: '设计任务控制与网面保护',
    items: [
      '上传完成后由设计师点击开始设计，不再自动启动生成任务',
      '新增暂停、继续和结束控制；暂停后已发出的单张任务完成，其余队列停止等待',
      '中间每款设计稿可独立删除，删除不会打断其他设计稿的生成进度',
      '设计库新增网面保护硬规则：网布与飞织保持原色，禁止整面喷色或大面积覆盖',
    ],
  },
  {
    version: 'V2.2',
    date: '2026-09-03',
    title: '对话照片自动解构入库',
    items: [
      '指定“鞋类设计趋势参考库”对话作为设计参考照片投递入口',
      '每日工作任务识别对话中的新照片并解构配色、情绪、构图、工艺、文化元素和材质适配',
      '分析结果连同原参考图自动上传网页设计库，并统一以待采用状态保存',
      '网页设计库明确展示照片入口和自动同步方式，设计师启用后才参与生成',
    ],
  },
  {
    version: 'V2.1',
    date: '2026-09-03',
    title: '人工审稿与独立每日趋势任务',
    items: [
      '移除视觉模型自动审稿与自动纠错，不再要求中转站支持图片理解或 chat/completions',
      '五张设计图继续支持点击放大，由设计师在同一工作台中人工检查',
      '中转站只负责图片设计和返修，设置中移除趋势/视觉审稿模型',
      '每日趋势更新移出网站生成链路，改为独立工作任务研究、整理并上传到网页设计库',
      '趋势资料先以待采用状态进入设计库，设计师启用后才参与鞋款随机生成',
    ],
  },
  {
    version: 'V2.0',
    date: '2026-09-03',
    title: '五视角一致性与原位返修',
    items: [
      '右外侧明确锁定为真实右鞋外侧/小脚趾侧，禁止把右内侧或另一只左鞋当作右外侧',
      '左右外侧强制共享同一设计状态，颜色比例、边界、符号、Logo 和材质表现做真实双侧镜像映射',
      '45°固定输出一双共两只鞋：右鞋外侧设计与左鞋内侧原貌同时可见',
      '五个结果分别以对应上传原图为底图，只增加允许的设计元素并保持原鞋、材质、构图与纯白背景',
      '返修改为右侧原位输入，不打开新窗口；结合原图和其他角度，仅替换所选角度',
      '五张图片均增加点击放大与视觉模型内部审稿状态，发现硬规则问题会自动纠正一次',
    ],
  },
  {
    version: 'V1.9',
    date: '2026-09-03',
    title: '可管理设计库与每日趋势引擎',
    items: [
      '网页顶部新增“设计库”入口，在侧边工作区中新增、编辑、启用、停用和删除设计 DNA',
      '设计库结构化保存情绪、配色、构图、工艺、文化元素、适用材质、风险、趋势分和来源',
      '参考图片保存至线上素材存储，设计库数据跨刷新和浏览器长期保留',
      '每日首次打开自动读取官方趋势来源，经文本模型解构后进入待采用区，人工启用后参与设计',
      '随机设计引擎自动抽取已启用的趋势、文化、材质和历史 DNA 作为灵感来源',
      '已生成设计可连同主图一键沉淀为历史 DNA，供其他鞋款重新映射',
    ],
  },
  {
    version: 'V1.8',
    date: '2026-09-03',
    title: '左右鞋方向与镜像映射修正',
    items: [
      '五角度前两项明确为左外侧、右外侧',
      '左外侧母版固定建立在上传的左鞋外侧原图上',
      '右外侧必须使用上传的右鞋外侧原图建立真实右脚，禁止重复输出左鞋',
      '同一主题在左右外侧做物理镜像映射，但鞋体方向、左右鞋楦和 Logo 朝向以各自原图为准',
    ],
  },
  {
    version: 'V1.7',
    date: '2026-09-03',
    title: '随机创作与操作修正',
    items: [
      '右侧新增清晰的“指定返修角度”多选菜单：内侧、外侧、45°、俯视、后跟',
      '中转站配置改为记住当前浏览器设备，下次打开自动连接',
      '缩小并约束设计数量下拉菜单，避免弹层超出选取范围',
      '移除固定主题轮换，改为每稿独立随机 DNA、唯一创意码、旧稿避重和重复结果自动重试',
    ],
  },
  {
    version: 'V1.6',
    date: '2026-09-03',
    title: '行走星球设计工作台升级',
    items: [
      '品牌更换为行走星球 Logo，缩小左侧上传区域并放大白底设计主图',
      '生成数量改为 1、3、5、10、15、20 下拉选择，重新设计沿用当前数量',
      '强化外侧设计、内侧保护、鞋舌与内里原色、纯白背景硬规则',
      '支持多角度指定返修、独立命名和按设计名称下载完整文件夹',
    ],
  },
  {
    version: 'V1.5',
    date: '2026-09-03',
    title: '开发日志随时调出',
    items: [
      '顶部增加“开发日志”常驻入口',
      '固定每次网站更新必须同步追加版本记录',
    ],
  },
  {
    version: 'V1.4',
    date: '2026-09-03',
    title: '网站内配置中转站',
    items: [
      '增加 Base URL、API Key、图片模型配置窗口',
      'API Key 仅在当前浏览器会话保存',
      '网站后端代理转发生成请求',
    ],
  },
  {
    version: 'V1.3',
    date: '2026-09-03',
    title: 'OpenAI 兼容中转模式',
    items: [
      '支持自定义 OPENAI_BASE_URL、API Key 和图片模型',
      '兼容 /v1 与完整 /images/edits 地址',
    ],
  },
  {
    version: 'V1.2',
    date: '2026-09-03',
    title: '接入真实图片生成',
    items: [
      '上传五张原鞋照片后自动生成主题主图',
      '设计母版驱动五视角生成和局部修改',
    ],
  },
  {
    version: 'V1.1',
    date: '2026-09-03',
    title: '三栏鞋款设计工作台',
    items: [
      '左侧五视角上传、中间设计墙、右侧全套与修改',
      '设计稿持续保留并支持下载',
    ],
  },
  {
    version: 'V1.0',
    date: '2026-09-03',
    title: '鞋类定制工作流原型',
    items: ['建立原鞋保护、材质表现和设计 DNA 基础规则'],
  },
] as Array<{ version: string; date: string; title: string; items: string[] }>;

function randomIndex(length: number) {
  const value = new Uint32Array(1);
  crypto.getRandomValues(value);
  return value[0] % length;
}
function randomPick<T>(items: readonly T[]) {
  return items[randomIndex(items.length)];
}
function creativeNonce() {
  return `${Date.now().toString(36)}-${crypto.randomUUID()}`;
}
const meshContinuationModes = [
  '透明色域切入：让相邻主形的一段低覆盖透明色进入一块网面后逐渐露出原色，不沿龙骨平行描边',
  '断续色面穿行：让同一方向的宽窄色面跨过实体覆件并在网孔处断开，在另一段纤维上继续',
  '偏心综合色岛：在网面建立一块不居中的低覆盖综合色岛，保留大量原色网孔，并与实体主场形成尺度反差',
  '稀疏短线层：用少量粗细不等的短线落在真实纤维上，形成看得见但不密填的次级动作',
  '边缘透明消散：只在实体主形与网面的交界形成一侧清楚、一侧消散的低覆盖延伸，避免整圈描边',
  '负形留网：让两个分离的低覆盖色层夹出一块原色网面负形，使网面主动参与构图而不是空白背景',
] as const;
function draftStyleDirective(draft: Draft) {
  // A saved brief already contains its creative mode. The legacy suffix used
  // to turn every new open draft back into a reference-bound draft.
  return draft.styleDirective || `设计风格：${draft.designStyle || draft.diversityKey || draft.name}。根据当前鞋的可设计表面形成完整主视觉；参考资料仅供启发。`;
}
function currentLiveRules(entries: LibraryEntry[]) {
  const resolution = resolveDesignRulePolicy(entries, 'generate');
  const effectiveIds = new Set(resolution.selected.map(rule => rule.id));
  return entries.filter(entry => entry.status === 'active' && entry.category === 'rule' && effectiveIds.has(entry.id));
}
function compactLiveRuleText(rules: LibraryEntry[], locked = true) {
  const resolution = resolveDesignRulePolicy(rules, 'generate');
  return locked ? lockedLiveRuleReferences(resolution) : resolution.prompt ? `；当前有效规则：${resolution.prompt}` : '';
}
function runtimeDesignDna(dna: string, entries: LibraryEntry[], locked = true) {
  const withoutVersionedProductionRisks = dna.replace(
    /；必须遵守：V\d+(?:\.\d+)+\b[\s\S]*?(?=；必须遵守：|；过喷、遮罩漏色)/gi,
    '',
  );
  const base = withoutVersionedProductionRisks
    .replace(/；(?:实时规则|补充例外|当前有效规则)(?:（[^）]*）)?：?[\s\S]*$/u, '')
    .trim();
  const resolved = `${base}${compactLiveRuleText(currentLiveRules(entries), locked)}`;
  if (resolved.length > 6000) throw new Error('当前规则原文超过请求容量，请先精简重复规则；本次未截断或调用生图。');
  return resolved;
}
function conciseTaskCard(sections: string[], perSection = 560) {
  return sections.map((section) => section.length > perSection ? `${section.slice(0, perSection - 1)}…` : section).join('\n');
}
function visualReferenceKey(entry?: LibraryEntry) {
  return entry?.imageKey || entry?.analysis?.designKeys?.[0];
}
function draftSeed(
  index: number,
  batch: number,
  used: Set<string>,
  usedNames: Set<string>,
  library: LibraryEntry[],
  selectedMaterials: string[],
  selectedDesignSurfaces: readonly DesignSurfaceId[],
  materialCatalog: MaterialSystem[],
  liveRules: LibraryEntry[],
  targetStructure?: PhotoGroupSignal,
  styleTheme?: DesignStyleTheme,
  supportingStyleThemes: readonly DesignStyleTheme[] = [],
  colorDna?: ColorDna,
  baseTone: ShoeBaseTone = 'other',
  assignedReference?: LibraryEntry,
  assignedComposition?: DesignCompositionIdentity,
  assignedOpportunity?: ShoeDesignOpportunity,
  optionalSidewallLogoRelation?: OptionalSidewallLogoRelation,
  assignedSurfaceCraft?: SurfaceCraftLanguage,
  assignedVisualForm?: VisualFormDna,
  baseColorEvidence = '',
  designIntent = '',
  assignedCreationTrack?: 'anchored' | 'open',
  creativeFreedom: CreativeFreedom = 'guided',
  logoTreatment: LogoTreatment = 'original',
  laceTreatment: LaceTreatment = 'automatic',
  innerTreatment: InnerTreatment = 'end_wrap_only',
  assignedHypothesis?: DesignHypothesis,
  usedGenerationNames: Set<string> = new Set(usedNames),
): Draft {
  if (assignedHypothesis) {
    selectedDesignSurfaces = assignedHypothesis.scope.surfaces;
    laceTreatment = assignedHypothesis.scope.keepLaces ? 'original' : assignedHypothesis.lace?.treatment || laceTreatment;
    if (assignedHypothesis.scope.keepLogo) logoTreatment = 'original';
  }
  const selectedMaterialEntries = materialCatalog.filter((item) => selectedMaterials.includes(item.id));
  const logoEnabled = selectedDesignSurfaces.includes('logo') && logoTreatment !== 'original';
  const effectiveDesignSurfaces = selectedDesignSurfaces.filter(id =>
    id !== 'logo' || logoEnabled,
  ).filter(id => id !== 'laces' || laceTreatmentChangesSurface(laceTreatment));
  if (laceTreatmentChangesSurface(laceTreatment) && !effectiveDesignSurfaces.includes('laces')) effectiveDesignSurfaces.push('laces');
  const selectedSurfaceEntries = designSurfaceCatalog.filter(item => effectiveDesignSurfaces.includes(item.id));
  const materialBrief = materialDesignContract(selectedMaterialEntries,DESIGN_REQUEST_REVISION>=147);
  const materialSummary = selectedMaterialEntries.map(item => item.name).join('／') || '无材料许可';
  const laceTreatmentBrief = laceTreatmentPrompt(laceTreatment, 'brief',assignedHypothesis?.lace?.attachment);
  const innerTreatmentBrief = innerTreatment === 'mirror_outer' ? '左内侧动作=将左外侧同源设计适配到真实左内侧裁片，保留内侧结构。' : innerTreatment === 'end_wrap_only' ? '左内侧动作=不重新设计中腰，只延续左外侧已经到达的鞋头端和后跟端。' : '左内侧动作=不设计；只按五视图原图保留真实内侧结构。';
  const normalizedDesignIntent = designIntent.trim().replace(/\s+/g, ' ').slice(0, 600);
  const designerIntentBrief = normalizedDesignIntent
    ? `设计师意图=${normalizedDesignIntent}；锁定明确指定的主题、颜色和位置，其余创意在允许范围内发挥。指定颜色作为主色，指定位置进入构图。`
    : '设计师意图=未指定；由风格、配色和构图共同发挥。';
  let fingerprint = '', name = '', generationTheme = '', dna = '';
  let visualForm: VisualFormDna | undefined;
  let savedDna: LibraryEntry['designDna'];
  let methodDna: ExecutedMethodDna | undefined;
  let paletteContract: ColorDna | undefined;
  let productionPlan: ProductionPlan | undefined;
  let sourceDnaIds: string[] = [];
  let diversityKey = '';
  let designStyle = '';
  let designPalette = '';
  let colorSourceKey = '';
  let colorFamilyKey = '';
  let colorRelationKey = '';
  let styleDirective = '';
  let compositionIdentity: DesignCompositionIdentity;
  let designOpportunity: ShoeDesignOpportunity;
  let referenceKey: string | undefined;
  let referenceImageKey: string | undefined;
  let supportingStyles: DesignStyleTheme[] = [];
  let primaryStyleName = '';
  {
    const theme = styleTheme || buildBatchStylePlan(1, randomIndex)[0];
    primaryStyleName = theme?.name || '自由风格';
    const creationTrack = assignedCreationTrack || designCreationMode(index);
    const isOpenExploration = creationTrack === 'open';
    // A compiled hypothesis may cite only a library entry that its planner
    // actually used. Random legacy fallback would claim unused lineage and
    // inject an unrelated reference image after the plan was already fixed.
    const reference = assignedHypothesis?.openStylePlan || assignedHypothesis?.referenceProgram?.id.startsWith('research-') ? undefined : assignedHypothesis ? assignedReference
      : assignedReference || (library.length ? library[randomIndex(library.length)] : undefined);
    const referenceLeads = Boolean(reference && (assignedHypothesis?.referenceProgram ? visualReferenceKey(reference) : !isOpenExploration));
    // A reference-led draft already has a complete visual language. Additional
    // supporting styles would become competing mini-briefs, so only open/style
    // led drafts may use them.
    supportingStyles = supportingStyleThemes.filter(style => style.name !== theme?.name).slice(0, 2);
    const fixedStyleExpression = styleExpressionDna(theme?.name || '');
    const color = colorDna || buildBatchColorPlan(1, baseTone, randomIndex)[0];
    paletteContract = color;
    const emergenceAxis = pickDesignEmergenceAxis(randomIndex);
    compositionIdentity = assignedComposition || buildBatchCompositionPlan(1, randomIndex)[0];
    designOpportunity = assignedOpportunity || buildBatchShoeOpportunityPlan(1, targetStructure, selectedMaterials, [], creativeFreedom, selectedDesignSurfaces)[0];
    let surfaceCraft = assignedSurfaceCraft || buildBatchSurfaceCraftPlan(1, [compositionIdentity], randomIndex)[0];
    visualForm = assignedVisualForm || buildBatchVisualFormPlan(1, randomIndex)[0];
    methodDna=executedMethodDna(assignedHypothesis,color);
    if(methodDna){
      compositionIdentity={...compositionIdentity,key:assignedHypothesis!.selected.composition,name:methodDna.methodName};
      visualForm={...visualForm,key:methodDna.visualFormKey,name:visualFormDnaLibrary.find(form=>form.key===methodDna!.visualFormKey)?.name||methodDna.methodName};
      surfaceCraft=surfaceCraftLanguages.find(craft=>craft.key===methodDna!.craftKey)||surfaceCraft;
    }
    referenceKey = assignedHypothesis?.openStylePlan ? undefined : reference ? referenceSemanticKey(reference) : undefined;
    // Only the reference-led branch sends the reference image. Open/style-led
    // drafts must not receive a second visual authority at render time.
    referenceImageKey = assignedHypothesis?.openStylePlan ? undefined : referenceLeads ? visualReferenceKey(reference) : undefined;
    savedDna = reference?.designDna ? {
      ...reference.designDna,
      colors: color?.structuredColors?.length ? color.structuredColors : reference.designDna.colors,
      expression: assignedHypothesis?.formalStrategy || `${reference.designDna.expression}；主风格转译=${fixedStyleExpression?.fixedForms || theme?.visualLanguage || '保持参考主形并适配当前鞋型'}`,
      meaning: assignedHypothesis?.intent || reference.designDna.meaning,
      ...(assignedHypothesis ? { transferability: '只迁移已编译的画面关系；角色、品牌图稿及未支持的实体动作不转用，不以二维替代冒充实体实现。', production: '以本稿逐层工艺和材料许可为制作预案；真实材质、附着、耐折与承力须逐鞋核对和实物试样。', regionStrategies: [] } : {}),
      logoStrategy: assignedHypothesis ? '原有Logo按独立授权处理外观；保持本体位置、形状、尺寸和识别，周围相似形态仅进入已选区域；金属及保护区原样。' : `${reference.designDna.logoStrategy}；所有原有Logo保持位置、字形、比例与识别，金属Logo原样。`,
      colorRelation: `${color?.name || '按原鞋主色生成'}：${color?.colorRelation || color?.ratio || ''}`,
    } : undefined;
    sourceDnaIds = [...new Set([...(methodDna?.sourceIds||[]),reference?.id, color?.sourceId].filter((id): id is string => Boolean(id)))];
    const referenceRegions = reference?.designDna?.regionStrategies?.slice(0, 2).map(item =>
      `${item.region}=${item.observed}${item.transfer ? `，转译=${item.transfer}` : ''}`,
    ).join('；');
    const visualAuthorityBrief = `主风格“${theme?.name || '自由风格'}”：意义=${fixedStyleExpression?.meaning || theme?.visualLanguage || '建立个人识别'}；形态=${fixedStyleExpression?.fixedForms || theme?.visualLanguage || '按当前鞋型建立主形'}。整双鞋共1—3种相容风格，辅助风格各自只贡献一种从属特征。${referenceLeads && reference ? `认证参考“${reference.name}”只提供一种可迁移可能性：${reference.composition || reference.designDna?.expression || reference.summary}；从形态、尺度、方向、疏密、边缘或连续关系中选一种与本鞋结构相容的关系，不复制它的鞋型、落位、覆盖、配色或工艺。区域证据=${referenceRegions || '按成品关系理解'}。` : reference ? `参考“${reference.name}”只提供一条血缘启发，沿“${emergenceAxis.name}”演化，不复制其构图、配色、落位或工艺。` : ''}`;
    const themeExecutionBrief = `主题必须落图：把“${theme?.name || '本稿主风格'}”转成有明确轮廓和面积的原创主形，先做完整色面、异形色块、宽笔触、涂鸦图形、拼贴模块或肌理主场；主形占本稿主要设计面的显著视觉面积，远看先看到形状与综合色关系，而非细线、描边、条纹或路径，主形不得退化为平行细线或连续描边。只有主形完成后才可加少量线性细节。再从同一主题提取一个小回声，使用同源形状、符号片段或色彩关系，分处在已选且材质相容的区域即可，不强行用长线连接；只有一个合格设计面时在同面用尺度变化回应。头尾都被选时可建立前后呼应；未选、保护或材质不适配区域绝不延伸。`;
    const supportingRolePool = [
      { name: '次级形态', rule: '贡献一个与主设计方法相容的同源形状、图形片段或综合色回声，并与主形共享主题和识别特征' },
      { name: '表面层次', rule: '只通过透明度、光泽、纹理密度、虚实或边缘变化增加表面层次，不提供综合色彩方案' },
      { name: '构图反差', rule: '增加一个与主形相容的尺度、疏密、曲直、虚实或正负形反差，让设计更丰富但不另起主题' },
      { name: 'Logo与近看层级', rule: '通过Logo配色、可读符号、主题化小图形或局部工艺细节加强近看识别，不以重复细线替代主设计' },
    ] as const;
    const supportingRoleOffset = supportingStyles.length ? randomIndex(supportingRolePool.length) : 0;
    const supportingAssignments = supportingStyles.map((style, styleIndex) => ({
      style,
      role: supportingRolePool[(supportingRoleOffset + styleIndex) % supportingRolePool.length],
    }));
    const colorBrief = assignedHypothesis?.concreteSurfacePlan?.partExecution?.version==='position-components-v4156'
      ? '各部件实际用色只取其独立任务。明确指定色优先，未指定颜色的部件执行该行已安排的色组，不能把另一行或参考配色覆盖到本行。'
      : color
      ? `单一配色合同：${compactColorDnaPrompt(color, baseTone, baseColorEvidence,Boolean(assignedHypothesis?.wholeShoePlan))} 参考图、风格和工艺均不得再提供第二套颜色。`
      : '单一配色合同：先识别原鞋底色，再选择一组与当前构图相容的综合色彩关系；风格、参考和工艺不限定第二套色相。';
    const supportingStyleBrief = supportingStyles.length
      ? `辅助风格：${supportingAssignments.map(({ style, role }) => {
          const supportingExpression = styleExpressionDna(style.name);
          const source = role.name === '次级形态'
            ? `${supportingExpression?.fixedForms || style.visualLanguage}；只选其中一种从属形态关系`
            : role.name === '表面层次'
              ? `${supportingExpression?.fixedForms || style.visualLanguage}；只提取透明度、光泽、纹理密度、虚实或边缘关系，不提供任何综合色彩方向`
            : role.name === '构图反差'
                ? `${supportingExpression?.fixedForms || style.visualLanguage}；只提取一种尺度、疏密、曲直、虚实或正负形关系，不提前选择工艺`
                : style.visualLanguage;
          return `${style.name}只贡献${role.name}（${source}）`;
        }).join('；')}。与主形冲突时舍弃，不为展示风格而堆细节。`
      : '辅助风格：无。';
    const expressionMethod = assignedHypothesis ? `构图制作转译=${compositionIdentity.instruction}；${surfaceCraftPrompt(surfaceCraft)}` : `构图制作转译=${compositionMakingTranslation(compositionIdentity, theme?.name || '')}；${surfaceCraftPrompt(surfaceCraft)}`;
    const symbolDecision = decideOptionalStyleSymbol(
      compositionIdentity.symbolMode,
      randomIndex,
      [theme?.name || '', ...supportingAssignments
        .filter(({ role }) => role.name === 'Logo与近看层级')
        .map(({ style }) => style.name)],
    );
    const gothicCanUseMotif = symbolDecision.enabled && (theme?.name === '哥特'
      || supportingAssignments.some(({ style, role }) => style.name === '哥特' && role.name === 'Logo与近看层级'));
    const gothicMotif = pickOptionalGothicMotif(gothicCanUseMotif ? ['哥特'] : [], randomIndex);
    const gothicMotifBrief = gothicCanUseMotif
      ? gothicMotif
        ? `本稿随机采用一个哥特素材家族=${gothicMotif.name}：${gothicMotif.forms}；落位=${gothicMotif.placement}；限制=${gothicMotif.forbidden}。只采用这一组，不叠加其他哥特符号。`
        : '本稿随机选择不增加哥特符号；只通过细长曲线、锐柔对照、垂坠节奏、局部对称、比例与表面反差表达哥特气质。'
      : '';
    const symbolBrief = symbolDecision.enabled
      ? `符号=${symbolDecision.instruction}；只用既定配色并服务主构图，落在已选实体设计面且不新增配件。${fixedStyleExpression ? `边界=${fixedStyleExpression.symbolRule}` : ''}${gothicMotifBrief}`
      : '符号=无独立符号层。';
    const creationMode = isOpenExploration
      ? `模式=开放演化；只沿一个创意轴=${emergenceAxis.name}，从现有风格血缘推导一个新子主题。`
      : `模式=资料重组；保留可转译血缘，按当前鞋型重新构图。`;
    const hasOpenMesh = selectedMaterialEntries.some(item => ['mesh', 'knit', 'composite'].includes(item.id));
    const meshParticipation = hasOpenMesh
      ? `网面条件方案=${meshContinuationModes[randomIndex(meshContinuationModes.length)]}；仅当原图确认同一开放网面且构图节点实际到达该处时才作小范围低覆盖延伸，否则完整保留底色、孔隙和纤维。`
      : '';
    const compositionBaseKey = compositionIdentity.baseKey || compositionIdentity.key.split('::')[0];
    const cageParticipation = ['structural-cage-lead', 'cage-window-underlay'].includes(compositionBaseKey)
      ? compositionBaseKey === 'cage-window-underlay'
        ? '骨架窗口任务：先识别全部真实骨架及其窗口；连续底图在窗口内分段显现，骨架保持清楚框架，两者必须形成一主一辅。没有真实窗口时执行构图备用方案。'
        : '骨架任务：只使用原鞋真实存在的一组实体凸条／覆片作为连续主路径；没有骨架时执行构图备用方案。'
      : '';
    const conditionalSurfaceTask = [meshParticipation, cageParticipation].filter(Boolean).join(' ');
    const compositionBrief = `单一构图=${compositionIdentity.name}/${compositionIdentity.interventionFamily}；覆盖强度=${designOpportunity.coverageLabel}；主=${designOpportunity.mainLabel}；连续=${designOpportunity.continuationLabels.join('、') || '无'}；回声=${designOpportunity.echoLabels.join('、') || '无'}；原样保护=${designOpportunity.protectedLabels.join('、') || '除已选节点外的全部表面'}。${compositionIdentity.instruction}${conditionalSurfaceTask ? ` ${conditionalSurfaceTask}` : ''}`;
    const visualFormBrief = visualForm ? visualFormPrompt(visualForm, selectedSurfaceEntries.map(item => item.name), selectedMaterialEntries.map(item => item.name)) : '';
    const optionalRelationBrief = !referenceLeads && optionalSidewallLogoRelation && (designOpportunity.sidewallScale === 'thin' || designOpportunity.sidewallScale === 'unselected')
      ? `可选关系=${optionalSidewallLogoRelation.instruction}不适配主构图时舍弃。`
      : '可选关系=无预设。';
    const visualCheck = compositionIdentity.allowsColorOnly || compositionIdentity.graphicFreeCompletion
      ? '主形须远看清楚；色场、负形或肌理可以承担主形，但必须保留已选视觉形态DNA要求的完整形态与主题回声，禁止用窄线代替。'
      : `清楚呈现“${compositionIdentity.interventionFamily}”的主形、尺度、方向或密度，并保留一个近看层级；图形、符号、宽笔触、拼贴和综合色场优先于重复细线。`;
    const constructionBrief = constructionCraftBrief(selectedMaterials, targetStructure);
    // The image model receives one one-way design contract. Each section owns
    // one decision and later sections cannot reopen earlier decisions.
    // Physical protection appears once in the server-side surface map.
    const byRegionOnly = DESIGN_REQUEST_REVISION>=SINGLE_REGION_AUTHORITY_REVISION && Boolean(assignedHypothesis?.concreteSurfacePlan?.partExecution?.regions.length);
    styleDirective = assignedHypothesis
      ? [designHypothesisPrompt(assignedHypothesis,byRegionOnly), ...[
          // Compiled graphic placement owns scale, interruption and fallback.
          // A second generic "large complete graphic" template would conflict.
          assignedHypothesis.wholeShoePlan || assignedHypothesis.referenceProgram || assignedHypothesis.graphicPlacement ? '' : `构图执行：${compositionIdentity.instruction}；载体不成立时=${compositionIdentity.fallback}`,
          byRegionOnly || assignedHypothesis.wholeShoePlan || assignedHypothesis.referenceProgram ? '' : `范围执行：实际执行载体=${[...new Set(assignedHypothesis.layers?.filter(layer=>layer.medium==='surface').flatMap(layer=>layer.resourceIds) || [])].join('+') || '无新增绘画面'}。按层图主辅落实每个有效选中组；组内可留白，载体不适配则该处保留原状且不向保护区补画；覆盖、区域色、材料及保护合同独立遵守。`,
          assignedHypothesis.wholeShoePlan ? '' : designOpportunity.instruction.match(/本稿鞋帮职责=[^。]*。/u)?.[0] || '',
          byRegionOnly && !effectiveDesignSurfaces.includes('logo') && !laceTreatmentChangesSurface(laceTreatment) ? '' : `颜色：${colorBrief}`,
          assignedHypothesis.wholeShoePlan || assignedHypothesis.referenceProgram ? '' : `形态执行（从属本稿命题）：${[visualForm.instruction, visualForm.mustShow, visualForm.forbiddenFallback].filter(part=>part && !assignedHypothesis.layers?.some(layer=>layer.medium==='surface' && layer.instruction.includes(part))).join(' ')}`,
          assignedHypothesis.wholeShoePlan ? '' : `工艺执行：${surfaceCraftPrompt(surfaceCraft)}`,
          byRegionOnly ? '' : '材料许可：按本稿独立材质合同逐层执行，不扩大选区。',
          // New typed laces are sent in their own fields and rendered in full by
          // the API. Do not repeat a section-truncated copy in the creative card.
          assignedHypothesis.lace?.entityPlan ? '' : `独立动作合同：${laceTreatmentBrief}`,
          // The server owns the current material and Logo locks. Sending the
          // same lock in the creative card adds another priority layer.
          assignedHypothesis.surfaceIdentityLock ? '' : '品牌边界：参考只迁移视觉关系，不复制角色、标签、商标花纹；原Logo按独立授权处理颜色、渐变和表面效果，本体尺寸形状不变；相似形态可在已选周围区域延伸，不复制或替换原标。原鞋细节核对独立于审美判断。',
        ].filter(Boolean)].join('\n')
      : conciseTaskCard([
      normalizedDesignIntent ? `设计师意图：${designerIntentBrief}` : '',
      creativeFreedomPrompt(creativeFreedom),
      `视觉主导：${creationMode}${visualAuthorityBrief}`,
      themeExecutionBrief,
      `设计范围：${compositionBrief}`,
      visualFormBrief,
      `颜色：${colorBrief}`,
      `符号：${symbolBrief}`,
      `工艺：${surfaceCraftPrompt(surfaceCraft)}${supportingStyleBrief}${optionalRelationBrief}`,
      `材质：${materialSummary}；按本稿独立材质合同逐层执行。`,
      `动作：${laceTreatmentBrief} ${innerTreatmentBrief}`,
      `核验：${visualCheck} 交稿前自检：缩小看图时，若首先读到的是多条平行粗线、轮廓线或结构条而不是主题色面／图形，应将主构图改成完整色块、拼贴、宽笔触或成片肌理后再输出。`,
    ].filter(Boolean));
    const structureBrief = targetStructure ? targetShoeStructureEvidence(targetStructure) : '以上传原图为结构、裁片、Logo、材料与底色的唯一事实；自动分析只作粗略找图提示';
    dna = `原鞋证据：${structureBrief}；参考血缘=${sourceDnaIds.join(', ') || 'AI 独立生成'}`;
    productionPlan = makeProductionPlan({
      expression: assignedHypothesis?.formalStrategy || fixedStyleExpression?.fixedForms || theme?.visualLanguage || '',
      techniques: assignedHypothesis?.layers ? [expressionMethod, ...assignedHypothesis.layers.filter(layer => layer.craftKey).map(layer => `${layer.role}层=${layer.instruction}；拟用工艺=${layer.craftKey}，须核对原材质并实物试样`)] : [expressionMethod],
      materials: materialBrief,
      sourceProduction: assignedHypothesis ? undefined : reference?.designDna?.production,
      rules: resolveDesignRulePolicy(liveRules,'generate').selected.map(rule => rule.instruction),
      construction: constructionBrief,
      laceAction: laceTreatmentBrief,
    });
    fingerprint = [visualForm?.key || 'no-visual-form', designOpportunity.key, theme?.name, supportingStyles.map(style => style.name).join('+'), compositionIdentity.key, surfaceCraft.key, color?.sourceKey || color?.name, color?.relationKey || 'base-adaptive-color', optionalSidewallLogoRelation?.key || 'no-sidewall-logo-suggestion', designOpportunity.completionLabel, isOpenExploration ? emergenceAxis.name : 'library-recombination', reference ? referenceSemanticKey(reference) : 'no-library', normalizedDesignIntent || 'ai-open-brief', materialBrief, targetStructure?.silhouette?.candidate || 'target-unclassified'].join('|');
    const actualSurfaceLayers = (assignedHypothesis?.layers || []).filter(layer => layer.medium === 'surface');
    const paletteNames = designNameColours(color);
    const naming = buildDesignNaming({
      displaySeed:globalThis.crypto.randomUUID(),
      poeticRoots: [
        ...(artisticNamesByStyle[theme?.name || ''] || ['足下成诗', '色彩漫步', '画境新章', '潮汐来信']),
        ...supportingStyles.flatMap(style => artisticNamesByStyle[style.name] || []),
      ],
      serial: batch * 100 + index + 1,
      colorName: color?.name,
      colorRelation: colorRelationFamilies.find(item => item.key === color?.relationKey)?.name,
      mainColor: paletteNames[0], paletteColors: paletteNames,
      motifs: executedDesignNameMotifs(actualSurfaceLayers),
      visualForm: actualSurfaceLayers.filter(layer => layer.role === 'primary').map(layer => layer.formKey || '').join(' ') || visualForm?.name,
      style: theme?.name,
      positiveTheme: [...(assignedHypothesis?.semanticCues || []).flatMap(cue => cue.meaning), fixedStyleExpression?.meaning || ''].join('；'),
      explicitName: explicitDesignName(designIntent),
    }, usedNames, usedGenerationNames, randomIndex);
    name = naming.name; generationTheme = naming.generationTheme;
    usedNames.add(name); usedGenerationNames.add(generationTheme);
    designStyle = methodDna ? `${methodDna.methodName} · ${theme?.name || '自由风格'}（气质）` : assignedHypothesis ? `${theme?.name || '自由风格'}${supportingStyles.length ? `＋${supportingStyles.map(style => style.name).join('／')}（从属）` : ''}` : referenceLeads
      ? `${reference?.name || '认证参考'}（视觉主导）· ${theme?.name || '自由风格'}（气质转译）`
      : `${theme?.name || '自由风格'}（主）${supportingStyles.length ? `＋${supportingStyles.map(style => style.name).join('／')}（辅）` : ''} · ${isOpenExploration ? `开放演化/${emergenceAxis.name}` : '自由构图'}`;
    const relationName = colorRelationFamilies.find(item => item.key === color?.relationKey)?.name || '按原鞋底色适配';
    designPalette = `${relationName} · ${color?.name || '原鞋综合色彩'}`;
    colorSourceKey = color?.sourceKey || color?.name || '';
    colorFamilyKey = color ? colorDnaFamilyKey(color) : '';
    colorRelationKey = color?.relationKey || '';
    diversityKey = `${visualForm?.name || '视觉形态'}｜${designOpportunity.coverageLabel}｜${designOpportunity.mainLabel}→${designOpportunity.supportLabel}｜${theme?.name || '独立随机'}＋${supportingStyles.map(style => style.name).join('＋') || '无辅助'}｜${compositionIdentity.name}｜${surfaceCraft.name}｜${compositionIdentity.compositionFingerprint || '独立空间动作'}｜${color?.name || '适配配色'}｜${relationName}｜${isOpenExploration ? emergenceAxis.name : '资料重组'}｜${reference?.name || '自由构图'}`;
  }
  if (used.has(fingerprint) && assignedHypothesis) {
    // New-batch selection already prefers feasible body executions not present
    // in this shoe's recent history. If that pool is exhausted, label the repeat
    // honestly; never alter a locked/saved contract after compilation.
    fingerprint += `|repeat-plan:${creativeNonce()}`;
    diversityKey += '｜相容新构图不足，复用既定计划，不计作新的鞋身构图';
  }
  if (used.has(fingerprint)) {
    const collisionAxes = [
      { key: 'scale-shift', instruction: '把主形尺度改为与同组合历史稿明显不同的一档，并重新建立主面与辅助面的面积级差。' },
      { key: 'direction-shift', instruction: '改变主形的推进方向与起止点，重新组织前掌、中部、后跟之间的视觉动势。' },
      { key: 'negative-space-shift', instruction: '重新安排主动留白与色面包围关系，让远看轮廓和近看负形都与同组合历史稿明显不同。' },
      { key: 'role-distribution-shift', instruction: '保持认证色相不变，交换主色、辅助色和强调色在允许表面中的空间承担方式，并保留原比例级差。' },
    ];
    let collisionOrdinal = 0;
    let collisionAxis = collisionAxes[(batch + index) % collisionAxes.length];
    let variedFingerprint = `${fingerprint}|collision-axis:${collisionAxis.key}:${collisionOrdinal}`;
    while (used.has(variedFingerprint)) {
      collisionOrdinal++;
      collisionAxis = collisionAxes[(batch + index + collisionOrdinal) % collisionAxes.length];
      variedFingerprint = `${fingerprint}|collision-axis:${collisionAxis.key}:${collisionOrdinal}`;
    }
    styleDirective += `\n组合避重（必须影响成图）：${collisionAxis.instruction}`;
    diversityKey += `｜组合避重=${collisionAxis.key}`;
    fingerprint = variedFingerprint;
  }
  used.add(fingerprint);
  assertDesignRuleRequest(`${styleDirective}\n${dna}`, {laceTreatment});
  if (assignedHypothesis && styleDirective.length > 5900) throw new Error(`本稿设计指令为 ${styleDirective.length} 字符，超过 5900 字符上限；本次未调用生图，也未截断设计或保护要求。请保留本次设置以便核查。`);
  return {
    id: `B${String(batch).padStart(2, '0')}-${String(index + 1).padStart(2, '0')}`,
    name, generationTheme, dna, fingerprint, diversityKey, designStyle, designPalette, colorSourceKey, colorFamilyKey, colorRelationKey, paletteContract,
    primaryStyle: primaryStyleName,
    supportingStyles: supportingStyles.map(style => style.name),
    designComposition: compositionIdentity.name, visualFormKey: visualForm?.key, visualFormName: visualForm?.name, designFocus: designOpportunity.mainLabel, completionFocus: designOpportunity.completionLabel, focusKey: designOpportunity.key,
    sidewallScale: designOpportunity.sidewallScale,
    compositionKey: compositionIdentity.key,
    referenceKey, referenceImageKey, referenceImagePlan:prepareReferenceImagePlan(assignedHypothesis),
    styleDirective, automaticMix:assignedHypothesis?.automaticMix, designHypothesis: assignedHypothesis, laceAttachment:assignedHypothesis?.lace?.attachment, laceDesignNeed:assignedHypothesis?.lace?.need, laceEntityPlan:assignedHypothesis?.lace?.entityPlan, clientBuild:'V4.125', referenceInputPolicy:DESIGN_REQUEST_REVISION>=139?VISUAL_REFERENCE_POLICY:'relationship-only-v482', materialDirective: materialBrief, laceMaterialSelections:[...selectedMaterials],
    logoTreatment, designSurfaceIds: [...effectiveDesignSurfaces], laceTreatment, innerTreatment,
    innerDesignMode: innerTreatment === 'mirror_outer' ? 'mirror_outer' : 'end_wrap_only',
    designDna: savedDna, executedDesignDna: methodDna, productionPlan, sourceDnaIds, nonce: creativeNonce(), batch,
    status: 'waiting', viewVersion: VIEW_CONTRACT_VERSION,
    boundaryChecks: Array(5).fill('pending'), views: Array(5), viewStatus: Array(5).fill('waiting'),
  };
}

function designColorRelationLabel(item: Pick<Draft, 'colorRelationKey' | 'designPalette'>) {
  const currentRelation = colorRelationFamilies.find(relation => relation.key === item.colorRelationKey)?.name;
  if (currentRelation) return currentRelation;
  const legacyRelation = item.designPalette?.split(/\s*[·｜]\s*/u)[0]?.trim();
  return legacyRelation || '旧稿未记录配色关系';
}

async function compressImage(file: File, preserveOriginalDetails = false): Promise<File> {
  const bitmap = await createImageBitmap(file);
  const ratio = Math.min(1, 2400 / Math.max(bitmap.width, bitmap.height));
  if (preserveOriginalDetails && ratio === 1 && ['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    bitmap.close();
    return file;
  }
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * ratio);
  canvas.height = Math.round(bitmap.height * ratio);
  try {
    const context = canvas.getContext('2d');
    if (!context) throw new Error('浏览器无法处理图片');
    context.fillStyle = '#fff'; context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  } finally { bitmap.close(); }
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (value) => (value ? resolve(value) : reject(new Error('图片处理失败'))),
      preserveOriginalDetails ? 'image/png' : 'image/jpeg',
      0.92,
    ),
  );
  return new File([blob], file.name.replace(/\.[^.]+$/, '') + (preserveOriginalDetails ? '.png' : '.jpg'), {
    type: preserveOriginalDetails ? 'image/png' : 'image/jpeg',
  });
}

function dataUrlToFile(dataUrl: string, name: string) {
  return fetch(dataUrl)
    .then((response) => response.blob())
    .then((blob) => new File([blob], name, { type: blob.type || 'image/png' }));
}

async function thumbnailChangeSignature(original: File, generated: string): Promise<DesignChangeSignature | undefined> {
  const response = await fetch(generated);
  if (!response.ok) return undefined;
  const [originalBitmap, generatedBitmap] = await Promise.all([
    createImageBitmap(original), createImageBitmap(await response.blob()),
  ]);
  try {
    const width = 180, height = 120;
    const sample = (bitmap: ImageBitmap) => {
      const canvas = document.createElement('canvas');
      canvas.width = width; canvas.height = height;
      const context = canvas.getContext('2d', { willReadFrequently: true });
      if (!context) throw new Error('浏览器无法读取缩略图');
      context.fillStyle = '#fff'; context.fillRect(0, 0, width, height);
      context.drawImage(bitmap, 0, 0, width, height);
      return context.getImageData(0, 0, width, height).data;
    };
    return designChangeSignature(sample(originalBitmap), sample(generatedBitmap), width, height);
  } finally {
    originalBitmap.close(); generatedBitmap.close();
  }
}

async function libraryReferenceToFile(key: string, name: string) {
  const response = await fetch(`/api/library/assets?key=${encodeURIComponent(key)}`, { cache: 'no-store' });
  if (!response.ok) throw new Error('设计库视觉参考读取失败');
  const blob = await response.blob();
  return compressImage(new File([blob], name, { type: blob.type || 'application/octet-stream' }));
}

async function masterReferenceFile(draft: { originalLogoPlan?: OriginalLogoPlan; originals?: OriginalPhoto<File>[]; referenceImageKey?: string; referenceImagePlan?: ReferenceImagePlan; referenceInputPolicy?: 'relationship-only-v482'|'visual-reference-v4139'; id: string; name: string }) {
  if (draft.originalLogoPlan) {
    const original = draft.originals?.find(photo => photo.viewId === 'left_outer')?.file;
    assertLogoPlanSource(draft.originalLogoPlan, original ? await detailEvidenceHash(original) : undefined);
  }
  // Keep the complete saved relationship, but remove the foreign physical shoe
  // and its marks from new image-edit inputs. Historical drafts stay frozen.
  if (draft.referenceInputPolicy === 'relationship-only-v482') return undefined;
  // New saved plans are immutable across first generation and retry. Failure must
  // not silently spend a call using the old tiny long-sheet input or text alone.
  if (draft.referenceImagePlan) return preparedReferenceFile(draft.referenceImagePlan, `${draft.id}-completed-reference.jpg`);
  if (!draft.referenceImageKey) return undefined;
  try { return await libraryReferenceToFile(draft.referenceImageKey, `${draft.id}-design-reference.jpg`); }
  catch {
    reportDesignProgress({ theme: draft.name }, '本稿视觉参考暂时无法读取，改用已解构的参考 DNA 继续生成');
    return undefined;
  }
}

type ShoeBaseColorAnalysis = { tone: ShoeBaseTone; evidence: string; originalAccents?: OriginalColorAccent[] };

function sampledColorName(red: number, green: number, blue: number) {
  const max = Math.max(red, green, blue), min = Math.min(red, green, blue);
  const light = (max + min) / 2;
  if (max - min < 26) return light < 65 ? '黑／炭灰' : light > 205 ? '白／浅灰' : '中性灰';
  if (red >= green * 1.25 && red >= blue * 1.25) return green > blue * 1.25 ? '橙／棕' : blue > green * 1.2 ? '红紫' : '红色';
  if (green >= red * 1.18 && green >= blue * 1.12) return blue > red * 1.12 ? '青绿' : '绿色';
  if (blue >= red * 1.18 && blue >= green * 1.12) return red > green * 1.12 ? '紫色' : '蓝色';
  return red > blue ? '暖米／棕色' : '冷蓝灰';
}

async function analyzeShoeBaseColor(file?: File): Promise<ShoeBaseColorAnalysis> {
  if (!file) return { tone: 'other', evidence: '未取得颜色采样；生图时参考原图确认' };
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) return { tone: 'other', evidence: '由原图直接识别主色与辅助色' };
    context.drawImage(bitmap, 0, 0, 64, 64);
    const pixels = context.getImageData(0, 0, 64, 64).data;
    let minX = 64, maxX = -1, minY = 64, maxY = -1;
    for (let y = 2; y < 63; y++) for (let x = 2; x < 63; x++) {
      const offset = (y * 64 + x) * 4;
      const red = pixels[offset], green = pixels[offset + 1], blue = pixels[offset + 2];
      if (pixels[offset + 3] < 128 || (red > 246 && green > 246 && blue > 246)) continue;
      minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y);
    }
    if (maxX <= minX || maxY <= minY) return { tone: 'other', evidence: '由原图直接识别主色与辅助色' };
    // Base-color evidence comes from the visible upper and non-ground sidewall.
    // Excluding the lowest object band prevents black tread and floor shadow
    // from turning most white, grey or colored shoes into a false black base.
    const sampleBottom = Math.max(minY + 1, Math.floor(minY + (maxY - minY) * .82));
    let luminanceTotal = 0, saturationTotal = 0, count = 0;
    const bins = new Map<string, number>();
    for (let y = minY; y <= sampleBottom; y++) {
      for (let x = minX; x <= maxX; x++) {
        const offset = (y * 64 + x) * 4;
        const red = pixels[offset], green = pixels[offset + 1], blue = pixels[offset + 2];
        if (pixels[offset + 3] < 128 || (red > 246 && green > 246 && blue > 246)) continue;
        luminanceTotal += red * 0.299 + green * 0.587 + blue * 0.114;
        saturationTotal += Math.max(red, green, blue) - Math.min(red, green, blue);
        const key = `${red >> 5},${green >> 5},${blue >> 5}`;
        bins.set(key, (bins.get(key) || 0) + 1);
        count++;
      }
    }
    if (count < 80) return { tone: 'other', evidence: '由原图直接识别主色与辅助色' };
    const luminance = luminanceTotal / count, saturation = saturationTotal / count;
    const tone: ShoeBaseTone = luminance < 92 ? 'black' : luminance > 148 && saturation < 48 ? 'white' : 'other';
    const visible = [...bins.entries()].sort((left, right) => right[1] - left[1]).slice(0, 3).map(([key]) => {
      const [r, g, b] = key.split(',').map(value => Number(value) * 32 + 16);
      const hex = `#${[r, g, b].map(value => value.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
      return `${sampledColorName(r, g, b)} ${hex}`;
    });
    const originalAccents=sampleOriginalAccents(pixels,64,{minX,maxX,minY,maxY});
    return { tone, originalAccents, evidence: `左外侧原图上部与非接地侧墙初步识别：${visible.join('、')}；底缘颜色另作配色上下文，最终仍以全部原图可见主体颜色为准` };
  } finally {
    bitmap.close();
  }
}
function fileToDataUrl(file: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('图片读取失败。'));
    reader.onerror = () => reject(new Error('图片读取失败。'));
    reader.readAsDataURL(file);
  });
}

async function recoverySafeImage(image: string) {
  if (image.startsWith('data:')) return image;
  const response = await fetch(image);
  if (!response.ok) throw new Error('生成图已返回，但无法写入设计保险箱。');
  return fileToDataUrl(await response.blob());
}

async function exactImageSignature(image: string) {
  const bytes = new TextEncoder().encode(image);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((value) => value.toString(16).padStart(2, '0'))
    .join('');
}

function reportDesignProgress(fields: Record<string, string>, message: string) {
  if(fields.mode==='restore_protected'&&fields.draftId)reportProtectedRestore(fields.draftId,'working',message,'waiting');
  window.dispatchEvent(new CustomEvent('soleform-design-progress', {
    detail: `“${fields.theme || '当前设计'}”${fields.angle ? ` ${fields.angle}` : ''}：${message}`,
  }));
}

function noteRelayPressure(status: number, response?: Response) {
  if (!(status === 408 || status === 425 || status === 429 || status >= 500)) return;
  const retryAfterSeconds = Number(response?.headers.get('retry-after') || 0);
  const cooldown = Number.isFinite(retryAfterSeconds) && retryAfterSeconds > 0
    ? Math.min(retryAfterSeconds * 1000, 2 * 60 * 1000)
    : RELAY_PRESSURE_COOLDOWN_MS;
  relayPressureUntil = Math.max(relayPressureUntil, Date.now() + cooldown);
  relayNextSlotAt = Math.max(relayNextSlotAt, relayPressureUntil);
}

async function waitForRelayPressure(fields: Record<string, string>) {
  if (Date.now() >= relayPressureUntil) return;
  const slotAt = Math.max(relayPressureUntil, relayNextSlotAt);
  relayNextSlotAt = slotAt + RELAY_PRESSURE_STAGGER_MS;
  const waitMs = Math.max(0, slotAt - Date.now());
  if (!waitMs) return;
  reportDesignProgress(fields, `图片服务刚出现拥堵，本稿自动错峰等待 ${Math.ceil(waitMs / 1000)} 秒后再发送`);
  await new Promise(resolve => window.setTimeout(resolve, waitMs));
}

let imageQueueEpoch=0;
async function callDesignApi(fields: Record<string, string>, files: File[],queueHeld=false):Promise<string> {
  if(!queueHeld){const epoch=imageQueueEpoch;return imageRequestQueue.run(()=>{if(epoch!==imageQueueEpoch)throw Error('任务已结束，未发送排队图片请求');return callDesignApi(fields,files,true);},()=>reportDesignProgress(fields,'正在等待图片请求空位；主图、五视图与修改合计最多两张同时请求'));}

  type DesignResponse = { type?: string; image?: string; error?: string; requestTag?: string; retryable?: boolean; status?: number; elapsedMs?: number; upstreamCode?: string; upstreamType?: string };
  const relayFailureDetails = (status: number, code?: string, type?: string) => {
    const safe = (value?: string) => typeof value === 'string' && /^[a-zA-Z0-9_.-]{1,80}$/.test(value) ? value : '';
    return `（HTTP ${status}${safe(code) ? `；代码 ${safe(code)}` : ''}${safe(type) ? `；类型 ${safe(type)}` : ''}）`;
  };
  class DirectConnectionUnavailable extends Error {}
  const savedRelay = localStorage.getItem('soleform-relay');
  const relay = savedRelay
    ? JSON.parse(savedRelay) as { baseUrl?: string; apiKey?: string; model?: string }
    : {};
  const appendRelay = (form: FormData) => {
    if (relay.baseUrl) form.append('relayBaseUrl', relay.baseUrl);
    if (relay.apiKey) form.append('relayApiKey', relay.apiKey);
    if (relay.model) form.append('relayModel', relay.model);
  };
  const roleNames = (() => {
    try {
      const parsed = JSON.parse(fields.imageRoles || '[]');
      return Array.isArray(parsed) && parsed.every(role => typeof role === 'string') ? parsed as string[] : [];
    } catch { return []; }
  })();
  const roleNamedFiles = files.map((file, index) => {
    const role = roleNames[index];
    if (!role) return file;
    const extension = file.name.match(/\.([a-z0-9]+)$/i)?.[1] || (file.type.includes('png') ? 'png' : 'jpg');
    return new File([file], `input-${index + 1}-${role.toLowerCase().replaceAll('_', '-')}.${extension}`, { type: file.type, lastModified: file.lastModified });
  });
  async function prepareDirect(requestTag: string) {
    const form = new FormData();
    Object.entries(fields).forEach(([key, value]) => form.append(key, value));
    form.append('requestTag', requestTag);
    form.append('transport', 'prepare-direct');
    form.append('imageCount', String(roleNamedFiles.length));
    appendRelay(form);
    const response = await fetch('/api/design', { method: 'POST', body: form });
    const result = await response.json() as { endpoint?: string; model?: string; prompt?: string; error?: string };
    if (!response.ok || !result.endpoint || !result.model || !result.prompt)
      throw new RelayGenerationError(result.error || '无法准备图片生成任务。');
    return result as { endpoint: string; model: string; prompt: string };
  }
  async function requestDirect(attempt: number) {
    await waitForRelayPressure(fields);
    const requestTag = `${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 8)}-direct-${attempt}`;
    const prepared = await prepareDirect(requestTag);
    const outbound = new FormData();
    outbound.append('model', prepared.model);
    outbound.append('prompt', prepared.prompt);
    outbound.append('quality', 'medium');
    outbound.append('size', fields.mode==='restore_protected'?AUTOMATIC_PROTECTED_RESTORE_SIZE:'1536x1024');
    outbound.append('output_format', 'png');
    appendImageEditFidelity(outbound, prepared.model);
    roleNamedFiles.forEach((file) => outbound.append('image[]', file, file.name));
    if(fields.partEditMask&&partMaskTransportMode(fields)==='native-edit-mask')outbound.append('mask',await decodePartEditMask(fields.partEditMask,fields.partEditMaskHash,Number(fields.clientBuild?.split('.')[1])>=125?{selection:selectedPartMask(parseManualPartMap(JSON.parse(fields.originalPartMap))!),originalSize:imageDimensions(new Uint8Array(await roleNamedFiles[0].arrayBuffer()))}:undefined));
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), CLIENT_DESIGN_TIMEOUT_MS);
    const startedAt = Date.now();
    reportDesignProgress(fields, `正在直接等待图片服务，第 ${attempt + 1} 次尝试，已等待 0 秒`);
    const progress = window.setInterval(() => {
      reportDesignProgress(fields, `正在直接等待图片服务，第 ${attempt + 1} 次尝试，已等待 ${Math.floor((Date.now() - startedAt) / 1000)} 秒`);
    }, 15_000);
    try {
      let response: Response;
      try {
        response = await fetch(prepared.endpoint, {
          method: 'POST',
          headers: { Authorization: `Bearer ${relay.apiKey || ''}` },
          body: outbound,
          signal: controller.signal,
        });
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError')
          throw new RelayGenerationError(`任务 ${requestTag} 已等待超过 16 分钟，已停止等待；系统已保留该设计。`);
        throw new DirectConnectionUnavailable(error instanceof Error ? error.message : '浏览器无法直连图片服务');
      }
      const raw = await response.text();
      const elapsedMs = Date.now() - startedAt;
      let result: { data?: Array<{ b64_json?: string; url?: string }>; error?: { message?: string; code?: string; type?: string } } = {};
      try { result = JSON.parse(raw) as typeof result; } catch { /* converted below */ }
      if (!response.ok) {
        const transient = isTransientRelayFailure(response.status, result.error?.code);
        if (transient) noteRelayPressure(response.status === 404 ? 503 : response.status, response);
        const retryable = transient && elapsedMs <= QUICK_RELAY_RETRY_MAX_MS;
        throw new RelayGenerationError(
          `${result.error?.message || '图片服务请求失败。'} ${relayFailureDetails(response.status, result.error?.code, result.error?.type)}${transient && !retryable ? ` 本次已等待 ${Math.round(elapsedMs / 1000)} 秒，为避免再次长时间等待，系统没有自动重试。` : ''}`,
          retryable,
          elapsedMs,
        );
      }
      const first = result.data?.[0];
      if (!first?.b64_json && !first?.url)
        throw new RelayGenerationError('图片服务没有返回图片。', elapsedMs <= QUICK_RELAY_RETRY_MAX_MS, elapsedMs);
      return first.b64_json ? `data:image/png;base64,${first.b64_json}` : first.url!;
    } finally {
      window.clearTimeout(timeout);
      window.clearInterval(progress);
    }
  }
  async function requestThroughSite(attempt: number) {
    await waitForRelayPressure(fields);
    const form = new FormData();
    Object.entries(fields).forEach(([key, value]) => form.append(key, value));
    const requestTag = `${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 8)}-${attempt}`;
    form.append('requestTag', requestTag);
    appendRelay(form);
    roleNamedFiles.forEach((file) => form.append('images', file, file.name));
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), CLIENT_DESIGN_TIMEOUT_MS);
    const startedAt = Date.now();
    try {
      const response = await fetch('/api/design', { method: 'POST', body: form, signal: controller.signal });
      let result: DesignResponse = {};
      if (response.headers.get('content-type')?.includes('application/x-ndjson') && response.body) {
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        while (true) {
          const { done, value } = await reader.read();
          buffer += decoder.decode(value, { stream: !done });
          const lines = buffer.split('\n');
          buffer = done ? '' : lines.pop() || '';
          for (const line of lines) {
            if (!line.trim()) continue;
            const record = JSON.parse(line) as DesignResponse;
            if (record.type === 'accepted')
              reportDesignProgress(fields, `已由网站转发，第 ${attempt + 1} 次尝试，正在等待图片服务`);
            if (record.type === 'heartbeat')
              reportDesignProgress(fields, `网站正在等待图片服务，第 ${attempt + 1} 次尝试，已等待 ${Math.floor(Number(record.elapsedMs || 0) / 1000)} 秒`);
            if (record.type === 'result' || record.type === 'error') result = record;
          }
          if (done) break;
        }
      } else {
        const raw = await response.text();
        try { result = JSON.parse(raw) as DesignResponse; } catch { /* converted below */ }
      }
      if (!response.ok || !result.image) {
        const elapsedMs = Number(result.elapsedMs || 0) || Date.now() - startedAt;
        const upstreamStatus = Number(result.status || response.status);
        const reviewFailure = upstreamStatus === 477 || result.upstreamCode === 'image_task_failed_or_requires_review';
        const transient = !reviewFailure && (Boolean(result.retryable) || (response.ok && !result.error) || isTransientRelayFailure(upstreamStatus, result.upstreamCode));
        if (transient) noteRelayPressure(upstreamStatus === 404 ? 503 : upstreamStatus);
        const retryable = transient && elapsedMs <= QUICK_RELAY_RETRY_MAX_MS;
        throw new RelayGenerationError(
          `${result.error || '中转站请求失败。'} ${relayFailureDetails(Number(result.status || response.status), result.upstreamCode, result.upstreamType)}${transient && !retryable ? ` 本次已等待 ${Math.round(elapsedMs / 1000)} 秒，为避免再次长时间等待，系统没有自动重试。` : ''}`,
          retryable,
          elapsedMs,
        );
      }
      return result.image;
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError')
        throw new RelayGenerationError(`任务 ${requestTag} 已等待超过 16 分钟，已停止等待；系统已保留该设计，可点击“重试”或“生成／继续”。`);
      throw error;
    } finally {
      window.clearTimeout(timeout);
    }
  }
  let directAvailable = Boolean(relay.baseUrl && relay.apiKey);
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      if (directAvailable) {
        try { return await recoverySafeImage(await requestDirect(attempt)); }
        catch (error) {
          if (!(error instanceof DirectConnectionUnavailable)) throw error;
          directAvailable = false;
          reportDesignProgress(fields, '图片服务未开放浏览器直连，已切换网站转发');
        }
      }
      return await recoverySafeImage(await requestThroughSite(attempt));
    }
    catch (error) {
      if (!(error instanceof RelayGenerationError) || !error.retryable || attempt === 1) throw error;
      reportDesignProgress(fields, `图片服务在 ${Math.max(1, Math.round(error.elapsedMs / 1000))} 秒内临时失败，正在进行唯一一次快速续跑`);
    }
  }
  throw new Error('图片生成未返回结果。');
}

async function readSilhouette(source: File | string) {
  const blob = source instanceof File ? source : await fetch(source).then(response => {
    if (!response.ok) throw new Error('无法读取生成图进行鞋型核验。');
    return response.blob();
  });
  const bitmap = await createImageBitmap(blob);
  const width = 192, height = 128;
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) { bitmap.close(); throw new Error('浏览器无法执行鞋型轮廓核验。'); }
  context.fillStyle = '#fff'; context.fillRect(0, 0, width, height);
  context.drawImage(bitmap, 0, 0, width, height);
  const aspectRatio = bitmap.width / bitmap.height;
  bitmap.close();
  return { mask: foregroundSilhouette(context.getImageData(0, 0, width, height).data, width, height), width, height, aspectRatio };
}

class GeometryMismatchError extends Error {
  correction: string;
  constructor(message: string, correction: string) {
    super(message);
    this.correction = correction;
  }
}

async function assertGeneratedGeometry(original: File, generated: string, angle: string) {
  const [reference, candidate] = await Promise.all([readSilhouette(original), readSilhouette(generated)]);
  const strict = ['pair_heels', 'pair_45', 'pair_top'].includes(angle);
  const check = compareSilhouettes(reference.mask, candidate.mask, reference.width, reference.height, strict);
  const aspectShift = Math.abs(Math.log(candidate.aspectRatio / reference.aspectRatio));
  if (!check.ok || aspectShift > 0.08) {
    const label = finishedViews.find(view => view.id === angle)?.label || angle;
    const overlap = Math.round(check.intersectionOverUnion * 100);
    const shift = Math.round(check.maxBoundsShift * 1000) / 10;
    const size = Math.round(check.areaRatio * 100);
    throw new GeometryMismatchError(
      `“${label}”可能与上传原图的鞋型、摆位或完整画幅存在差异（轮廓重合 ${overlap}%、边界偏移 ${shift}%、画面占比 ${size}%）。`,
      `The previous ${label} result failed registration: silhouette overlap ${overlap}%, maximum boundary shift ${shift}%, relative foreground area ${size}%, and aspect-ratio shift ${Math.round(aspectShift * 1000) / 10}%. Preserve the target original's two-dimensional shoe outlines, count, positions, scale, crop, spacing, overlap, rotations and canvas aspect exactly.`,
    );
  }
}

async function callDesignApiWithGeometry(fields: Record<string, string>, files: File[]) {
  // A local restore sends the current photograph and the frozen matching original only.
  // No generic crop board, creative evidence or whole-shoe geometry retry belongs here.
  if(fields.mode==='restore_protected')return callDesignApi(fields,files);
  if(fields.shoeAnalysis && fields.shoeAnalysis!=='null' && ['master','view'].includes(fields.mode)) {
    const analysis=parseShoePhotoAnalysis(JSON.parse(fields.shoeAnalysis));
    const roles=JSON.parse(fields.imageRoles || '[]') as string[];
    const original=files[roles.indexOf('ORIGINAL_'+fields.targetView.toUpperCase())];
    if(!original) throw new Error('缺少与原鞋分析对应的目标照片。');
    const hash=await analysisSha256(await original.arrayBuffer());
    if(analysis.photos.find(p=>p.viewId===fields.targetView)?.sha256!==hash) throw new Error('照片与已保存的原鞋分析不一致，未调用生图。');
    fields={...fields,targetOriginalDigest:hash};
  }
  const evidence = await prepareOriginalDetailEvidence(fields, files);
  fields = evidence.fields; files = evidence.files;
  if(fields.mode==='master'&&Number(fields.clientBuild?.split('.')[1])>=ORIGINAL_ONLY_MASTER_REVISION){
    const roles=JSON.parse(fields.imageRoles||'[]') as string[];
    await validateOriginalOnlyMasterInput(fields.referenceInputPolicy,roles,fields.targetOriginalHash,Boolean(fields.visualReferencePlan),files);
  }
  const originalIndex = fields.mode === 'master' || fields.mode === 'view' ? 0 : 1;
  const image = await callDesignApi(fields, files);
  try {
    await assertGeneratedGeometry(files[originalIndex], image, fields.targetView);
  } catch (error) {
    if (error instanceof GeometryMismatchError) {
      reportDesignProgress(fields, `${error.message} 正在按上传原图的角度和比例自动纠正一次。`);
      try {
        const corrected = await callDesignApi({
          ...fields,
          geometryCorrection: error.correction,
          nonce: `${fields.nonce || 'geometry'}-registered-${creativeNonce()}`,
        }, files);
        await assertGeneratedGeometry(files[originalIndex], corrected, fields.targetView);
        return corrected;
      } catch {
        reportDesignProgress(fields, '自动比例纠正仍未通过，已退回这张图，不把改动鞋型的结果标记为完成。');
        throw new GeometryMismatchError(
          '自动比例纠正仍未通过：生成图改变了原鞋轮廓、摆位或画幅，已退回，可单独重试。',
          error.correction,
        );
      }
    } else {
      reportDesignProgress(fields, '成图已直接展示；浏览器未能完成辅助质量比较，请人工检查。');
    }
  }
  return image;
}

function GeneratedImage({
  src,
  label,
  mini = false,
  status,
  paused = false,
  onZoom,
  thumbnail = false,
  emptyText,
}: {
  src?: string;
  label: string;
  mini?: boolean;
  status?: string;
  paused?: boolean;
  onZoom?: () => void;
  thumbnail?: boolean;
  emptyText?: string;
}) {
  const placeholder = imagePlaceholder(status, paused);
  return (
    <div
      className={`sf4-shoe ${mini ? 'mini' : ''} ${src && onZoom ? 'zoomable' : ''}`}
      role={src && onZoom ? 'button' : undefined}
      tabIndex={src && onZoom ? 0 : undefined}
      aria-label={src && onZoom ? `放大查看${label}` : undefined}
      onClick={(event) => {
        if (src && onZoom) {
          event.stopPropagation();
          onZoom();
        }
      }}
      onKeyDown={(event) => {
        if (src && onZoom && (event.key === 'Enter' || event.key === ' ')) {
          event.preventDefault();
          onZoom();
        }
      }}
    >
      <i />
      {src ? (
        <>
          {thumbnail ? <DesignThumbnail src={src} alt={label} /> : <img src={src} alt={label} decoding="async" />}
          {onZoom && (
            <span className="sf4-zoom-cue">
              <Maximize2 />
              放大审稿
            </span>
          )}
        </>
      ) : (
        <div className="sf4-image-loading" role="status">
          {placeholder.busy ? <LoaderCircle /> : null}
          <span>{emptyText || placeholder.text}</span>
        </div>
      )}
    </div>
  );
}

function ShoeWorkspace({ account }: { account: AccountInfo }) {
  const [uploadBusy, setUploadBusy] = useState(false);
  const [otherRecoveries, setOtherRecoveries] = useState<Array<{ storageKey: string; workspace: RecoveryWorkspace }>>([]);
  const [recoveryImportBusy, setRecoveryImportBusy] = useState(false);
  const [pageExportProgress,setPageExportProgress]=useState('');
  const [pageExportNotice,setPageExportNotice]=useState('');
  const [pageExportFolder,setPageExportFolder]=useState('');
  const pageExportPending=useRef<PendingPageLeftExport|null>(null);
  const pageExportBusy=useRef(false);
  const uploadBusyRef = useRef(false);
  const [uploadFeedback, setUploadFeedback] = useState<{ text: string; error?: boolean } | null>(null);
  const [uploads, setUploads] = useState<Array<Upload | undefined>>(
      Array.from({ length: 5 }),
    ),
    [ready, setReady] = useState(false),
    [drafts, setDrafts] = useState<Draft[]>([]);
  const [activeId, setActiveId] = useState(''),
    [batch, setBatch] = useState(0),
    [amount, setAmount] = useState(5),
    [picks, setPicks] = useState<number[]>([]),
    [centerTab, setCenterTab] = useState('materials'),
    [selectedMaterials, setSelectedMaterials] = useState<string[]>([]),
    [selectedDesignSurfaces, setSelectedDesignSurfaces] = useState<DesignSurfaceId[]>([]);
  const workspacePanel = useRef<HTMLElement>(null);
  const previousCenterTab = useRef(centerTab);
  useEffect(() => {
    if (previousCenterTab.current === centerTab) return;
    previousCenterTab.current = centerTab;
    if (workspacePanel.current && workspacePanel.current.getBoundingClientRect().top < 66) {
      workspacePanel.current.scrollIntoView({block:'start'});
    }
  }, [centerTab]);
  // Preserve a historical workspace observation without using it for new plans.
  const shoeAnalysisRef = useRef<ShoePhotoAnalysis | undefined>(undefined);
  const [designIntent, setDesignIntent] = useState('');
  const [automaticDesignMix, setAutomaticDesignMix] = useState(true);
  const [logoTreatment, setLogoTreatment] = useState<LogoTreatment>('recolor');
  const [originalLogoPlan, setOriginalLogoPlan] = useState<unknown>(undefined);
  const [originalPartMap,setOriginalPartMap]=useState<unknown>(undefined);
  const positionScopeMode=designScopeChoice(originalPartMap).mode==='positions';
  const positionSettings=designScopeChoice(originalPartMap).positions as PositionSelection|undefined;
  const displayPositionCount=positionScopeMode?positionSettings?.rows?.length||0:designSurfaceGroups.filter(group=>group.surfaceIds.some(id=>selectedDesignSurfaces.includes(id))).length;
  const displayMaterials=positionScopeMode?[...new Set((positionSettings?.rows||[]).map(row=>row.material).filter(material=>material!=='unknown'))]:selectedMaterials;
  const manualPartMode=useMemo(()=>{const m=parseManualPartMap(activeManualPartMap(originalPartMap));return !!m&&(m.version===2||m.parts.length>0);},[originalPartMap]);
  const hasMarkedLogo = parseOriginalLogoPlan(originalLogoPlan)?.marks.some(mark => mark.editable) ?? false;
  const [laceTreatment, setLaceTreatment] = useState<LaceTreatment>('automatic');
  const [designPriority,setDesignPriority] = useState<DesignPriority>('body-led');
  const [structureProfile,setStructureProfile] = useState<StructureProfile>(EMPTY_STRUCTURE_PROFILE);
  const [spatialGoal,setSpatialGoal] = useState<SpatialGoal>('open');
  const [laceZones,setLaceZones] = useState<LaceZonePlan | undefined>();
  const [closureSystem,setClosureSystem] = useState<'ordinary'|'quicklace'|'dial'|'none'|'unknown'>('unknown');
  const [innerTreatment, setInnerTreatment] = useState<InnerTreatment>('end_wrap_only');
  const [independentTargetId, setIndependentTargetId] = useState('');
  const [settingsDialog, setSettingsDialog] = useState(false),
    [logDialog, setLogDialog] = useState(false),
    [libraryOpen, setLibraryOpen] = useState(false),
    [materialDialog, setMaterialDialog] = useState(false),
    [showKey, setShowKey] = useState(false);
  const [materialCatalog, setMaterialCatalog] = useState<MaterialSystem[]>(materialSystems),
    [materialName, setMaterialName] = useState(''),
    [materialExamples, setMaterialExamples] = useState(''),
    [materialTraits, setMaterialTraits] = useState(''),
    [materialLogic, setMaterialLogic] = useState('');
  const [detailReview, setDetailReview] = useState<DetailReviewInput | null>(null);
  const [detailReviewBusy, setDetailReviewBusy] = useState(false);
  const [zoom, setZoom] = useState<{ src: string; label: string } | null>(null);
  const [prompt, setPrompt] = useState(''),
    [draftRevisionPrompts, setDraftRevisionPrompts] = useState<Record<string, string>>({}),
    [revisionDialogDraftId, setRevisionDialogDraftId] = useState(''),
    [revisionTargetIndex, setRevisionTargetIndex] = useState(0),
    [revisionDialogPrompt, setRevisionDialogPrompt] = useState(''),
    [serviceReady, setServiceReady] = useState<boolean | null>(null),
    [message, setMessage] = useState(''),
    [runState, setRunState] = useState<RunState>('idle'),
    [pausedDraftIds, setPausedDraftIds] = useState<string[]>([]);
  const [relayBaseUrl, setRelayBaseUrl] = useState(''),
    [relayApiKey, setRelayApiKey] = useState(''),
    [relayModel, setRelayModel] = useState('gpt-image-2'),
    [settingsError, setSettingsError] = useState('');
  const [relaySlot, setRelaySlot] = useState<RelaySlot>('original');
  const [activeRelaySlot, setActiveRelaySlot] = useState<RelaySlot>('original');
  const analyzingRef = useRef(new Set<string>());
  const pendingAutoAnalysisStarted = useRef(false);
  const [analyzingIds, setAnalyzingIds] = useState<string[]>([]),
    [batchAnalyzing, setBatchAnalyzing] = useState(false);
  const [libraryEntries, setLibraryEntries] = useState<LibraryEntry[]>([]),
    [librarySaving, setLibrarySaving] = useState(false);
  const [libraryReadWarning, setLibraryReadWarning] = useState('');
  const libraryReadState = useRef({accountId:account.id,state:newLibraryReadState<LibraryEntry>()});
  const [historyBatch,setHistoryBatch] = useState('all'), [historyPage,setHistoryPage] = useState(0);
  const history = useMemo(()=>designPage(drafts,historyBatch,historyPage),[drafts,historyBatch,historyPage]);
  const historyBatches=useMemo(()=>[...new Set(drafts.map(item=>item.batch||0))].sort((a,b)=>b-a),[drafts]);
  useEffect(()=>{if(!activeId)return;const next=locateDesign(draftsRef.current,activeId,historyBatch);setHistoryBatch(next.batch);setHistoryPage(next.page);},[activeId]);
  const [userDialog, setUserDialog] = useState(false);
  const [liveUpdateMode, setLiveUpdateMode] = useState<LiveUpdateMode>('rule'),
    [liveUpdateName, setLiveUpdateName] = useState(''),
    [liveUpdateText, setLiveUpdateText] = useState(''),
    [liveOriginalFiles, setLiveOriginalFiles] = useState<File[]>([]),
    [liveDesignFiles, setLiveDesignFiles] = useState<File[]>([]),
    [liveUpdateStatus, setLiveUpdateStatus] = useState(''),
    [liveUpdating, setLiveUpdating] = useState(false);
  const generationEpoch=useRef(0);
  const generationStarted = useRef(false),
    runStateRef = useRef<RunState>('idle'),
    pausedDraftIdsRef = useRef(new Set<string>()),
    deletedDraftIds = useRef(new Set<string>()),
    imageSignatures = useRef(new Set<string>());
  const recoveryLoaded = useRef(false);
  // Reading successfully is required before this account may overwrite its vault.
  const recoveryWriteAccount = useRef<string | null>(null);
  const recoveryWriteChain = useRef<Promise<void>>(Promise.resolve());
  const recoveryWritePending = useRef<RecoveryWorkspace | null>(null);
  const recoveryWriteRunning = useRef(false);
  const recoverySaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const recoveryErrorShown = useRef(false);
  const latestRecovery = useRef<RecoveryWorkspace | null>(null);
  const designNameHistoryRef = useRef<unknown>(undefined);
  const nameReservationsRef = useRef(new Set<string>());
  const materialLearningRef=useRef<MaterialLearningSample[]>([]);
  const materialLearningReadFailed=useRef(false);
  const confirmedShoeRegionsRef=useRef<ConfirmedShoeRegions[]|undefined>(undefined);
  const confirmedShoeRegionsReadFailed=useRef(false);
  const nameHistoryAccountRef = useRef(account.id);
  const manualNamePendingRef = useRef(new Map<string, string>());
  const fiveViewRuns = useRef(new Set<string>());
  const [viewTaskCount,setViewTaskCount]=useState(0);
  const draftsRef = useRef<Draft[]>([]);
  const d = drafts.find((item) => item.id === activeId) || drafts[0];
  const isAdmin = account?.role === 'admin';

  useEffect(() => {
    const showProgress = (event: Event) => {
      const detail = (event as CustomEvent<string>).detail;
      if (detail) setMessage(detail);
    };
    window.addEventListener('soleform-design-progress', showProgress);
    return () => window.removeEventListener('soleform-design-progress', showProgress);
  }, []);

  useEffect(()=>{let active=true;materialLearningRef.current=[];materialLearningReadFailed.current=false;const refresh=()=>{void readSamples(account.id).then(samples=>{if(active&&!materialLearningReadFailed.current)materialLearningRef.current=samples;}).catch(()=>undefined);};const changed=(event:Event)=>{if((event as CustomEvent).detail?.account===account.id)refresh();};refresh();window.addEventListener(MATERIAL_LEARNING_EVENT,changed);return()=>{active=false;window.removeEventListener(MATERIAL_LEARNING_EVENT,changed);};},[account.id]);
  useEffect(()=>{let active=true,request=0;confirmedShoeRegionsRef.current=undefined;confirmedShoeRegionsReadFailed.current=false;const refresh=()=>{const ticket=++request;void readConfirmedShoeRegions(account.id).then(records=>{if(active&&ticket===request&&!confirmedShoeRegionsReadFailed.current)confirmedShoeRegionsRef.current=records;}).catch(()=>undefined);};const changed=(event:Event)=>{if((event as CustomEvent).detail?.account===account.id)refresh();};refresh();window.addEventListener(CONFIRMED_SHOE_REGIONS_EVENT,changed);return()=>{active=false;window.removeEventListener(CONFIRMED_SHOE_REGIONS_EVENT,changed);};},[account.id]);

  useEffect(() => {
    let active = true;
    let hasOtherRecoveries = false;
    recoveryLoaded.current = false;
    recoveryWriteAccount.current = null;
    recoveryWritePending.current = null;
    designNameHistoryRef.current = undefined;
    shoeAnalysisRef.current=undefined;
    setOriginalLogoPlan(undefined);
    setOriginalPartMap(undefined);
    nameReservationsRef.current = new Set();
    nameHistoryAccountRef.current = account.id;
    manualNamePendingRef.current = new Map();
    if (recoverySaveTimer.current) {
      clearTimeout(recoverySaveTimer.current);
      recoverySaveTimer.current = null;
    }
    void navigator.storage?.persist?.();
    // Optional discovery must never discard a successfully read own workspace.
    void readOtherRecoveryWorkspaces(account.id).then((others) => {
      if (!active) return;
      hasOtherRecoveries = others.length > 0;
      setOtherRecoveries(others);
      if (hasOtherRecoveries) setCenterTab('designs');
    }).catch(() => {
      if (active) setOtherRecoveries([]);
    });
    void readRecoveryWorkspace(account.id).then(async(saved) => {
      if(active&&saved&&saved.confirmedShoeRegions!==undefined){try{const records=await mergeConfirmedShoeRegions(account.id,saved.confirmedShoeRegions);if(active&&!confirmedShoeRegionsReadFailed.current)confirmedShoeRegionsRef.current=records;}catch{if(active){confirmedShoeRegionsReadFailed.current=true;confirmedShoeRegionsRef.current=saved.confirmedShoeRegions;setMessage('设计记录已保留，已确认分区恢复失败，请保留原备份。');}}}
      if(active&&saved&&saved.materialLearningSamples!==undefined){try{const samples=await mergeMaterialLearningSamples(account.id,saved.materialLearningSamples);if(active&&!materialLearningReadFailed.current)materialLearningRef.current=samples;}catch{if(active){materialLearningReadFailed.current=true;materialLearningRef.current=saved.materialLearningSamples;setMessage('设计记录已保留，材质学习记录导入失败，请保留原备份。');}}}
      if (!active) return;
      // IndexedDB get() returns undefined only when this account has no record.
      if (saved === undefined) {
        recoveryWriteAccount.current = account.id;
        recoveryLoaded.current = true;
        return;
      }
      if (!saved || (saved.version !== 1 && saved.version !== 2 && saved.version !== 3)) {
        setMessage('设计保险箱记录版本暂不受支持；已暂停本账号自动保存和追加恢复，原记录不会被本页覆盖。请勿清除浏览器数据，新生成图片请及时下载。');
        return;
      }
      if (!Array.isArray(saved.drafts) || !Array.isArray(saved.uploads)) {
        setMessage('设计保险箱记录不完整，暂时无法安全恢复；已暂停本账号自动保存和追加恢复以保护原记录。请勿清除浏览器数据，新生成图片请及时下载。');
        return;
      }
      let interrupted = 0;
      const restoredDrafts = saved.drafts.map((draft) => {
        const wasInterrupted = draft.status === 'waiting' || draft.status === 'generating';
        const viewStatus = draft.viewStatus.map((status) => {
          if (status !== 'generating') return status;
          interrupted += 1;
          return 'error' as Status;
        });
        if (wasInterrupted) interrupted += 1;
        return {
          ...draft,
          imageUrl: draft.imageUrl || draft.views?.[0],
          status: wasInterrupted ? 'error' as Status : draft.status,
          viewStatus,
        };
      });
      const restoredUploads = saved.uploads.map((item) => item
        ? { ...item, url: URL.createObjectURL(item.file) }
        : undefined);
      const namingHistory = normalizeNameHistory(saved.designNameHistory);
      designNameHistoryRef.current = namingHistory.status === 'compatible'
        ? saved.designNameHistory === undefined ? mergeNameHistory(namingHistory.history, [...restoredDrafts].reverse().map(item => item.name)) : namingHistory.history
        : namingHistory.raw;
      nameReservationsRef.current = new Set([...(namingHistory.status === 'compatible' ? namingHistory.history.names : []), ...restoredDrafts.map(item => item.name)]);
      draftsRef.current = restoredDrafts;
      setDrafts(restoredDrafts);
      if(saved.shoeAnalysis) { try {const a=parseShoePhotoAnalysis(saved.shoeAnalysis);shoeAnalysisRef.current=a;} catch { /* old analysis is not reused */ } }
      setUploads(restoredUploads);
      setOriginalLogoPlan(saved.originalLogoPlan);
      setOriginalPartMap(saved.originalPartMap);
      setReady(validMasterOriginalSet(restoredUploads));
      setSelectedMaterials(saved.selectedMaterials || []);
      const explicitSurfaceRecovery = saved.version >= 3;
      const restoredSurfaces = explicitSurfaceRecovery ? (saved.selectedDesignSurfaces || []) : [];
      setSelectedDesignSurfaces(expandDesignSurfaceGroups(restoredSurfaces));
      setLogoTreatment(explicitSurfaceRecovery && saved.logoTreatment && saved.logoTreatment !== 'original' ? saved.logoTreatment : 'recolor');
      setLaceTreatment(['external-loops','external-hangers','forefoot-wrap'].includes(String(saved.laceTreatment)) ? 'automatic' : migrateLaceTreatment(saved.laceTreatment));
      setInnerTreatment(saved.innerTreatment || 'end_wrap_only');
      setDesignIntent(saved.designIntent || '');
      setDesignPriority(saved.designPriority || 'relationship-led');
      setClosureSystem(saved.closureSystem || 'unknown');
      setLaceZones(validLaceZones(saved.laceZones)?saved.laceZones:undefined);
      setStructureProfile(parseStructureProfile(saved.structureProfile) || EMPTY_STRUCTURE_PROFILE);
      setSpatialGoal(parseSpatialGoal(saved.spatialGoal) || 'open');
      setBatch(saved.batch || 0);
      setAmount(saved.amount || 5);
      setActiveId(saved.activeId && restoredDrafts.some((draft) => draft.id === saved.activeId) ? saved.activeId : restoredDrafts[0]?.id || '');
      setCenterTab(restoredDrafts.length || hasOtherRecoveries ? 'designs' : 'materials');
      if (restoredDrafts.length || validMasterOriginalSet(restoredUploads))
        setMessage(interrupted
          ? `已从设计保险箱恢复 ${restoredDrafts.length} 款；${interrupted} 个生成步骤曾被关闭或断网打断，可点击对应设计“生成／继续”续跑。`
          : restoredDrafts.length
            ? `已从设计保险箱恢复 ${restoredDrafts.length} 款及全部已生成图片。`
            : `已从设计保险箱恢复 ${restoredUploads.filter(Boolean).length} 张原鞋照片和材质选择，可以继续创作。`);
      recoveryWriteAccount.current = account.id;
      recoveryLoaded.current = true;
    }).catch(() => {
      if (!active) return;
      setMessage('设计保险箱暂时无法读取；为保护原记录，本次已暂停自动保存和追加恢复。请勿清除浏览器数据，刷新重试前先下载本次新生成图片。');
    });
    return () => {
      active = false;
      recoveryLoaded.current = false;
      recoveryWriteAccount.current = null;
      recoveryWritePending.current = null;
      forgetWorkspaceWriter(account.id);
      if (recoverySaveTimer.current) {
        clearTimeout(recoverySaveTimer.current);
        recoverySaveTimer.current = null;
      }
    };
  }, [account.id]);

  // Recovery compatibility: selectedMaterials, selectedDesignSurfaces, designIntent, batch remain the workspace identity fields.
  function recoverySnapshot(nextDrafts: Draft[] = draftsRef.current): RecoveryWorkspace {
    const previous = latestRecovery.current;
    return {
      version: 3,
      materialLearningSamples:materialLearningRef.current,
      ...(confirmedShoeRegionsRef.current===undefined?{}:{confirmedShoeRegions:confirmedShoeRegionsRef.current}),
      designNameHistory: designNameHistoryRef.current,
      shoeAnalysis: shoeAnalysisRef.current,
      savedAt: new Date().toISOString(),
      drafts: nextDrafts,
      uploads: uploads.map((item) => item ? {
        file: item.file,
        name: item.name,
        viewId: item.viewId,
        assignedBy: item.assignedBy,
      } : undefined),
      selectedMaterials,
      selectedDesignSurfaces,
      logoTreatment,
      originalLogoPlan,
      originalPartMap,
      laceTreatment,
      innerTreatment,
      designIntent, designPriority, closureSystem, laceZones, structureProfile, spatialGoal,
      batch: Math.max(batch, previous?.batch || 0),
      amount,
      activeId: activeId || previous?.activeId || nextDrafts[0]?.id || '',
    };
  }

  function recordDesignNames(names: readonly string[]) {
    for (const name of names) if (name.trim()) nameReservationsRef.current.add(name);
    const current = normalizeNameHistory(designNameHistoryRef.current);
    if (current.status === 'compatible') designNameHistoryRef.current = mergeNameHistory(current.history, names);
    // Future or damaged name logs are retained verbatim; never replace them with an empty log.
  }

  function queueRecoveryWrite(workspace: RecoveryWorkspace) {
    if (!recoveryLoaded.current || recoveryWriteAccount.current !== account.id) return Promise.resolve();
    if (pageExportBusy.current) return recoveryWriteChain.current;
    if (manualNamePendingRef.current.size) {
      recordDesignNames([...manualNamePendingRef.current.values()]);
      manualNamePendingRef.current.clear();
    }
    workspace = { ...workspace, designNameHistory: designNameHistoryRef.current };
    latestRecovery.current = workspace;
    recoveryWritePending.current = workspace;
    if (recoveryWriteRunning.current) return recoveryWriteChain.current;
    recoveryWriteRunning.current = true;
    recoveryWriteChain.current = (async () => {
      while (recoveryWritePending.current && recoveryWriteAccount.current === account.id) {
        const newest = recoveryWritePending.current;
        recoveryWritePending.current = null;
        try {
          await writeRecoveryWorkspace(account.id, newest);
        } catch {
          if (!recoveryErrorShown.current) {
            recoveryErrorShown.current = true;
            setMessage('设计保险箱保存失败，可能是浏览器存储空间不足；请先下载已完成图片。');
          }
        }
      }
    })().finally(() => { recoveryWriteRunning.current = false; });
    return recoveryWriteChain.current;
  }

  async function appendOtherRecovery(sourceKey: string) {
    if (!recoveryLoaded.current || recoveryWriteAccount.current !== account.id) {
      setMessage('当前账号保险箱尚未安全读取，已暂停追加恢复以保护原记录；请勿清除浏览器数据，稍后刷新重试。');
      return;
    }
    const source = otherRecoveries.find(item => item.storageKey === sourceKey)?.workspace;
    if (!source || recoveryImportBusy) return;
    setRecoveryImportBusy(true);
    try {
      const current = draftsRef.current;
      const existingIds = new Set(current.map(item => item.id));
      const existingImages = new Set(current.map(item => item.imageUrl).filter(Boolean));
      const imported = (source.drafts || []).filter(item => !existingIds.has(item.id) && !(item.imageUrl && existingImages.has(item.imageUrl)));
      if (!imported.length) {
        setMessage('这份保险箱里的设计稿已在当前列表中；原记录保持不变。');
        setOtherRecoveries(items => items.filter(item => item.storageKey !== sourceKey));
        return;
      }
      const used = new Set(existingIds);
      const uniqueImported = imported.map(item => {
        let id = item.id;
        let suffix = 2;
        while (used.has(id)) { id = `${item.id}-恢复${suffix++}`; }
        used.add(id);
        return id === item.id ? item : { ...item, id };
      });
      const merged = [...current, ...uniqueImported];
      recordDesignNames(uniqueImported.map(item => item.name));
      const workspace = { ...recoverySnapshot(merged), drafts: merged, activeId: activeId || merged[0]?.id || '' };
      if (recoverySaveTimer.current) clearTimeout(recoverySaveTimer.current);
      await recoveryWriteChain.current;
      if (!recoveryLoaded.current || recoveryWriteAccount.current !== account.id) return;
      await writeRecoveryWorkspace(account.id, workspace);
      latestRecovery.current = workspace;
      draftsRef.current = merged;
      setDrafts(merged);
      if (!activeId) setActiveId(uniqueImported[0]?.id || '');
      setCenterTab('designs');
      setMessage(`已追加恢复 ${uniqueImported.length} 款旧设计稿；当前新稿与原保险箱记录均已保留。`);
      setOtherRecoveries(items => items.filter(item => item.storageKey !== sourceKey));
    } catch {
      setMessage('追加保存失败；原保险箱没有被修改，请检查本机存储空间后重试。');
    } finally { setRecoveryImportBusy(false); }
  }

  function assertWorkspaceTransferIdle() {
    if(!recoveryLoaded.current||recoveryWriteAccount.current!==account.id)throw Error('当前账号设计保险箱尚未安全读取，请稍候再试');
    if(pageExportBusy.current||generationStarted.current||fiveViewRuns.current.size||['running','paused'].includes(runStateRef.current)||uploadBusyRef.current||recoveryImportBusy)throw Error('请先完成或结束正在进行的任务，再迁移设计');
  }

  async function captureMigrationWorkspace():Promise<TransferWorkspace> {
    assertWorkspaceTransferIdle();
    await recoveryWriteChain.current;
    assertWorkspaceTransferIdle();
    const materialAccount=account.id;
    const [materialSamples,confirmedRegions]=await Promise.all([readSamples(materialAccount),readConfirmedShoeRegions(materialAccount)]);
    assertWorkspaceTransferIdle();
    if(recoveryWriteAccount.current!==materialAccount)throw Error('账号已变化，请重新准备迁移');
    if(!materialLearningReadFailed.current)materialLearningRef.current=materialSamples;
    if(!confirmedShoeRegionsReadFailed.current)confirmedShoeRegionsRef.current=confirmedRegions;
    return recoverySnapshot(draftsRef.current) as unknown as TransferWorkspace;
  }

  async function importMigrationWorkspace(incoming:TransferWorkspace) {
    assertWorkspaceTransferIdle();
    pageExportBusy.current=true;setRecoveryImportBusy(true);
    let committed=false;
    if(recoverySaveTimer.current){clearTimeout(recoverySaveTimer.current);recoverySaveTimer.current=null;}
    try{
      await recoveryWriteChain.current;
      if(!recoveryLoaded.current||recoveryWriteAccount.current!==account.id)throw Error('账号已变化，尚未导入');
      const current=recoverySnapshot(draftsRef.current),merged=await mergeTransferredWorkspace(current as unknown as TransferWorkspace,incoming);
      const learning=await previewMaterialLearningSamples(current.materialLearningSamples===undefined?[]:current.materialLearningSamples,incoming.materialLearningSamples===undefined?[]:incoming.materialLearningSamples);
      const confirmedRegions=await previewConfirmedShoeRegions(current.confirmedShoeRegions===undefined?[]:current.confirmedShoeRegions,incoming.confirmedShoeRegions===undefined?[]:incoming.confirmedShoeRegions);
      if(!recoveryLoaded.current||recoveryWriteAccount.current!==account.id)throw Error('账号已变化，尚未导入');
      const workspace={...merged.workspace,materialLearningSamples:learning,confirmedShoeRegions:confirmedRegions,savedAt:new Date().toISOString()} as unknown as RecoveryWorkspace;
      const names=normalizeNameHistory(workspace.designNameHistory);
      if(names.status==='compatible')workspace.designNameHistory=mergeNameHistory(names.history,workspace.drafts.map(item=>item.name));
      // The same atomic, conflict-detecting vault writer is the only commit owner.
      await writeRecoveryWorkspace(account.id,workspace);
      committed=true;latestRecovery.current=workspace;recoveryWritePending.current=null;
      // Keep autosave suspended until the existing bootstrap restores the saved workspace.
      // This prevents old in-memory uploads/state from writing over the imported record.
      try{window.location.reload();}catch{/* The dialog retains a manual reload button. */}
      return {added:merged.added,skipped:merged.skipped};
    }finally{
      if(!committed){pageExportBusy.current=false;setRecoveryImportBusy(false);void queueRecoveryWrite(recoverySnapshot(draftsRef.current));}
    }
  }

  useEffect(() => {
    if (!recoveryLoaded.current || recoveryWriteAccount.current !== account.id) return;
    draftsRef.current = drafts;
    const workspace = recoverySnapshot(drafts);
    latestRecovery.current = workspace;
    if (recoverySaveTimer.current) clearTimeout(recoverySaveTimer.current);
    recoverySaveTimer.current = setTimeout(() => {
      recoverySaveTimer.current = null;
      void queueRecoveryWrite(latestRecovery.current || workspace);
    }, 350);
    return () => {
      if (recoverySaveTimer.current) {
        clearTimeout(recoverySaveTimer.current);
        recoverySaveTimer.current = null;
      }
    };
  }, [account.id, activeId, amount, batch, designIntent, drafts, selectedDesignSurfaces, logoTreatment, originalLogoPlan, originalPartMap, laceTreatment, designPriority, closureSystem, laceZones, structureProfile, spatialGoal, innerTreatment, selectedMaterials, uploads]);

  useEffect(() => {
    const flushRecovery = () => {
      if (!recoveryLoaded.current || recoveryWriteAccount.current !== account.id) return;
      if (recoverySaveTimer.current) {
        clearTimeout(recoverySaveTimer.current);
        recoverySaveTimer.current = null;
      }
      const workspace = recoverySnapshot(draftsRef.current);
      latestRecovery.current = workspace;
      void queueRecoveryWrite(workspace);
    };
    const flushWhenHidden = () => {
      if (document.visibilityState === 'hidden') flushRecovery();
    };
    window.addEventListener('pagehide', flushRecovery);
    document.addEventListener('visibilitychange', flushWhenHidden);
    return () => {
      window.removeEventListener('pagehide', flushRecovery);
      document.removeEventListener('visibilitychange', flushWhenHidden);
    };
  }, [account.id, activeId, amount, batch, designIntent, selectedDesignSurfaces, logoTreatment, originalLogoPlan, originalPartMap, laceTreatment, designPriority, closureSystem, laceZones, structureProfile, spatialGoal, innerTreatment, selectedMaterials, uploads]);

  useEffect(() => {
    const previousSession = sessionStorage.getItem('soleform-relay');
    if (previousSession && !localStorage.getItem('soleform-relay'))
      localStorage.setItem('soleform-relay', previousSession);
    sessionStorage.removeItem('soleform-relay');
    const saved = localStorage.getItem('soleform-relay');
    if (saved) {
      try {
        const profiles = readRelayProfiles(saved);
        const relay = profiles.profiles[profiles.active];
        setRelaySlot(profiles.active);
        setActiveRelaySlot(profiles.active);
        if (relay.baseUrl && relay.apiKey) {
          setRelayBaseUrl(relay.baseUrl);
          setRelayApiKey(relay.apiKey);
          setRelayModel(relay.model || 'gpt-image-2');
          setServiceReady(true);
          return;
        }
      } catch {
        setSettingsError('已保存的中转配置无法读取，请核对后重新保存。');
      }
    }
    fetch('/api/design')
      .then((response) => response.json() as Promise<{ configured?: boolean }>)
      .then((result) => {
        const configured = Boolean(result.configured);
        setServiceReady(configured);
        if (!configured) setSettingsDialog(true);
      })
      .catch(() => {
        setServiceReady(false);
        setSettingsDialog(true);
      });
  }, []);
  useEffect(() => {
    const saved = localStorage.getItem('walking-planet-materials');
    if (!saved) return;
    try {
      const parsed = JSON.parse(saved) as MaterialSystem[];
      if (Array.isArray(parsed)) setMaterialCatalog(parsed);
    } catch {
      localStorage.removeItem('walking-planet-materials');
    }
  }, []);
  useEffect(() => {
    void loadLibrary().then((entries) => {
      if (!isAdmin || pendingAutoAnalysisStarted.current) return;
      const pending = entries.filter((entry) => entry.sourceType === 'photo_intake' && (entry.analysis?.status !== 'completed' || entry.analysis?.dna?.version !== 5));
      if (!pending.length) return;
      pendingAutoAnalysisStarted.current = true;
      void runAllLibraryAnalysis(pending.map((entry) => entry.id));
    });
    const timer = setInterval(() => { if (!document.hidden && !generationStarted.current && !fiveViewRuns.current.size) void loadLibrary(); }, 60_000);
    const refresh = () => { if (!document.hidden) void loadLibrary(); };
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => { clearInterval(timer); window.removeEventListener('focus', refresh); document.removeEventListener('visibilitychange', refresh); };
  }, [isAdmin]);

  useEffect(() => {
    const complete = validMasterOriginalSet(uploads);
    setReady(complete);
    if (!complete) {
      if (uploads[1] && uploadedViewId(uploads[1], 1) !== 'left_inner') setMessage('旧批次第二张为右外侧，照片仍保留；新任务请在第二格上传左内侧。');
      return;
    }
    if (serviceReady === false) {
      setMessage('请配置中转站 Base URL 和 API Key，随后点击开始设计。');
      return;
    }
    if (serviceReady === true && !generationStarted.current) {
      setCenterTab('materials');
      setMessage(`左外侧已就绪，可确认材质与范围后开始主设计；其余角度可选稿后再补。当前已上传${uploads.filter(Boolean).length}张。`);
    }
  }, [uploads, serviceReady]);
  useEffect(() => {
    type ToolContext = {
      registerTool: (
        tool: unknown,
        options?: { signal?: AbortSignal },
      ) => void | Promise<void>;
    };
    const context = (document as Document & { modelContext?: ToolContext })
      .modelContext;
    if (!context?.registerTool) return;
    const lifecycle = new AbortController();
    void Promise.resolve(
      context.registerTool(
        {
          name: 'continue_shoe_design_generation',
          title: '继续生成鞋款设计',
          description:
            '上传一张正确的左外侧原鞋后，根据已确认材质、范围和参考方向生成 1、3、5、10、15、20 或 30 款主图；选定主稿后再补五视图对应原鞋角度。',
          inputSchema: {
            type: 'object',
            properties: { count: { type: 'integer', enum: generationCounts } },
            required: ['count'],
            additionalProperties: false,
          },
          annotations: { readOnlyHint: false, untrustedContentHint: false },
          async execute(value: unknown) {
            const count = Number((value as { count?: unknown })?.count);
            if (!generationCounts.includes(count))
              throw new Error('count 必须是 1、3、5、10、15、20 或 30。');
            if (!validMasterOriginalSet(uploads))
              throw new Error('请先上传一张正确的左外侧原鞋；其他角度可在选定主稿后补充。');
            setAmount(count);
            await startDesign(count);
            return { started: true, count, batch: batch + 1 };
          },
        },
        { signal: lifecycle.signal },
      ),
    ).catch(() => undefined);
    return () => lifecycle.abort();
  }, [uploads, batch, selectedMaterials, selectedDesignSurfaces, materialCatalog, serviceReady,automaticDesignMix,designIntent,logoTreatment,originalLogoPlan,originalPartMap,laceTreatment,innerTreatment,designPriority,closureSystem,laceZones,structureProfile,spatialGoal]);

  async function setUploadAt(index: number, file?: File) {
    if (!file || uploadBusyRef.current) return;
    uploadBusyRef.current = true; setUploadBusy(true);
    setUploadFeedback({ text: `正在处理“${uploadAngles[index]}”…` });
    try {
      const compressed = await compressImage(file, true);
      const prepared: Upload = { file: compressed, url: URL.createObjectURL(compressed), name: file.name, viewId: originalViews[index].id, assignedBy: 'manual' };
      const previousOuter=uploads[0];
      const changedOuter=Boolean(index===0&&previousOuter&&(await detailEvidenceHash(previousOuter.file))!==(await detailEvidenceHash(compressed)));
      setUploads(current => {
        const next = changedOuter ? Array<Upload|undefined>(5).fill(undefined) : [...current];
        if(changedOuter)current.forEach(photo=>photo&&URL.revokeObjectURL(photo.url));
        else if (next[index]) URL.revokeObjectURL(next[index]!.url);
        next[index] = prepared;
        return next;
      });
      if(index===0&&(!previousOuter||changedOuter)){
        setSelectedMaterials([]);
        setOriginalLogoPlan(undefined);
        setClosureSystem('unknown');
        setLaceZones(undefined);
        setStructureProfile(EMPTY_STRUCTURE_PROFILE);
        setSpatialGoal('open');
        setDesignPriority('body-led');
        setLaceTreatment('automatic');
        setAutomaticDesignMix(true);
        setSelectedDesignSurfaces([...initialDesignSurfaceIds]);
      }
      setUploadFeedback({ text: changedOuter?'左外侧已更换，当前其他旧角度已清空，请补本鞋照片；旧设计稿绑定的原图保持。':`“${uploadAngles[index]}”已上传。其他角度保持不变。` });
    } catch {
      setUploadFeedback({ text: `“${file.name}”无法读取，原照片未更改。请使用有效的 JPG、PNG 或 WebP 照片重试。`, error: true });
    } finally { uploadBusyRef.current = false; setUploadBusy(false); }
  }
  async function setUploadBatch(files: File[]) {
    if (!files.length || uploadBusyRef.current) return;
    let plan: ReturnType<typeof planBatchUploads<File>>;
    try { plan = planBatchUploads(files); } catch (error) {
      setUploadFeedback({ text: error instanceof Error ? error.message : '请选择正确的四张或五张原鞋照片。', error: true }); return;
    }
    uploadBusyRef.current = true; setUploadBusy(true);
    const prepared: Upload[] = [];
    let committed = false;
    let currentName = '';
    try {
      for (const [step, item] of plan.entries()) {
        currentName = item.file.name;
        setUploadFeedback({ text: `正在整理照片 ${step + 1}/${plan.length}…` });
        const compressed = await compressImage(item.file, true);
        prepared[item.index] = { file: compressed, url: URL.createObjectURL(compressed), name: item.file.name, viewId: originalViews[item.index].id, assignedBy: item.byName ? 'name' : 'order' };
      }
      // Commit the whole set only after every image decoded successfully.
      setUploads(previous => { previous.forEach(item => item && URL.revokeObjectURL(item.url)); return prepared; });
      committed = true;
      setSelectedMaterials([]);
      setOriginalLogoPlan(undefined);
      setClosureSystem('unknown');
      setLaceZones(undefined);
      setStructureProfile(EMPTY_STRUCTURE_PROFILE);
      setSpatialGoal('open');
      setDesignPriority('body-led');
      setLaceTreatment('automatic');
      setAutomaticDesignMix(true);
      setSelectedDesignSurfaces([...initialDesignSurfaceIds]);
      setDesignIntent('');
      setIndependentTargetId('');
      const guessed = plan.filter(item => !item.byName).length;
      setUploadFeedback({ text: guessed ? `${plan.length} 张已上传，其中 ${guessed} 张按文件列表顺序放入，请核对角度；缺失角度不会生成，错误照片可单独替换。` : `${plan.length} 张已按角度文件名放入；缺失角度不会生成，请核对缩略图。` });
    } catch {
      setUploadFeedback({ text: `“${currentName}”无法读取，本次整组未替换，原照片仍保留。请检查图片格式后重新选择四张或五张。`, error: true });
    } finally {
      if (!committed) prepared.forEach(item => item && URL.revokeObjectURL(item.url));
      uploadBusyRef.current = false; setUploadBusy(false);
    }
  }
  function remove(index: number) {
    if (uploadBusyRef.current) return;
    setUploads((current) => {
      const item = current[index];
      if (item) URL.revokeObjectURL(item.url);
      const next = [...current];
      next[index] = undefined;
      return next;
    });
    setSelectedMaterials([]);
      setOriginalLogoPlan(undefined);
      setClosureSystem('unknown');
      setLaceZones(undefined);
      setStructureProfile(EMPTY_STRUCTURE_PROFILE);
      setSpatialGoal('open');
      setDesignPriority('body-led');
      setLaceTreatment('automatic');
      setAutomaticDesignMix(true);
    setSelectedDesignSurfaces([...initialDesignSurfaceIds]);
    setReady(false);
    setUploadFeedback({ text: `已移除“${uploadAngles[index]}”。点击该角度补传，其他照片保留。` });
  }
  function replaceDrafts(updater: (drafts: Draft[]) => Draft[]) {
    setDrafts((current) => {
      const next = updater(current);
      draftsRef.current = next;
      return next;
    });
  }

  function updateDraft(id: string, updater: (draft: Draft) => Draft) {
    replaceDrafts((current) =>
      current.map((item) => (item.id === id ? invalidateOriginalDetailReviews(item, updater(item)) : item)),
    );
  }

  function setInnerDesignMode(id: string, mode: InnerDesignMode) {
    updateDraft(id, (item) => {
      if ((item.innerDesignMode || 'end_wrap_only') === mode) return item;
      const views = [...item.views], viewStatus = [...item.viewStatus];
      const boundaryChecks = [...(item.boundaryChecks || Array(5).fill('pending'))];
      for (const index of [1, 2, 3, 4]) {
        views[index] = undefined;
        viewStatus[index] = 'waiting';
        boundaryChecks[index] = 'pending';
      }
      return { ...item, innerDesignMode: mode, innerTreatment: mode, leftInnerMode: undefined, innerDesignSourceKey: undefined, views, viewStatus, boundaryChecks };
    });
    setMessage(mode === 'mirror_outer'
      ? '五视图将把左外侧设计适配到左内侧真实裁片；两张照片同向也不互换结构，右内侧仅镜像已定格的设计层。'
      : '未勾选适配：左内侧主体保持原鞋；左外侧设计若真实到达鞋头或鞋跟，并与内侧表面相连，就按原鞋裁片延续完整可见部分，不另起图案。');
  }

  async function updateDraftDurably(id: string, updater: (draft: Draft) => Draft) {
    const next = draftsRef.current.map((item) => (item.id === id ? invalidateOriginalDetailReviews(item, updater(item)) : item));
    draftsRef.current = next;
    setDrafts([...next]);
    const workspace = recoverySnapshot(next);
    latestRecovery.current = workspace;
    void queueRecoveryWrite(workspace);
  }
  async function loadLibrary(strict = false): Promise<LibraryEntry[]> {
    if(libraryReadState.current.accountId!==account.id)libraryReadState.current={accountId:account.id,state:newLibraryReadState<LibraryEntry>()};
    const captured=libraryReadState.current;
    try {
      const result=await readLibrary(captured.state,strict);
      if(libraryReadState.current!==captured)throw new Error('账号已变化，请重新读取设计库。');
      if(result.changed){setLibraryEntries(result.entries);setLibraryReadWarning(result.warning);}
      return result.entries;
    } catch (error) {
      if(strict)throw new Error(error instanceof Error ? error.message : '设计库暂时读取失败，尚未开始生图。请稍后重试。');
      return [];
    }
  }

  async function runLibraryAnalysis(entryId: string) {
    if (analyzingRef.current.has(entryId)) return;
    analyzingRef.current.add(entryId); setAnalyzingIds([...analyzingRef.current]);
    setLiveUpdateStatus('照片已保存，正在自动解构；可继续上传下一组。');
    try {
      await analyzeLibraryPhotos(entryId, setLiveUpdateStatus);
      setMessage('照片解构成功，设计 DNA 已入库并启用，下一次设计会读取最新库。');
    } catch (error) {
      const text = error instanceof Error ? error.message : '解构失败，请在设计库重试。';
      setLiveUpdateStatus(text); setMessage(text);
    } finally {
      analyzingRef.current.delete(entryId); setAnalyzingIds([...analyzingRef.current]);
      await loadLibrary();
    }
  }

  async function runAllLibraryAnalysis(entryIds: string[]) {
    const queue = entryIds.filter((entryId) => !analyzingRef.current.has(entryId));
    if (!queue.length) return;
    setBatchAnalyzing(true);
    let completed = 0;
    let failed = 0;
    try {
      for (let index = 0; index < queue.length; index += 1) {
        const entryId = queue[index];
        analyzingRef.current.add(entryId);
        setAnalyzingIds([...analyzingRef.current]);
        setLiveUpdateStatus(`正在解构第 ${index + 1}/${queue.length} 组照片，已完成 ${completed} 组。`);
        try {
          await analyzeLibraryPhotos(entryId, (message) =>
            setLiveUpdateStatus(`第 ${index + 1}/${queue.length} 组：${message}`),
          );
          completed += 1;
        } catch (error) {
          failed += 1;
          const text = error instanceof Error ? error.message : '照片解构失败。';
          setLiveUpdateStatus(text);
        } finally {
          analyzingRef.current.delete(entryId);
          setAnalyzingIds([...analyzingRef.current]);
        }
      }
      await loadLibrary();
      if (!failed) {
        setMessage(`批量解构完成：${completed} 组 Design DNA 已入库并启用。`);
        setLiveUpdateStatus(`批量解构完成，共更新 ${completed} 组。`);
      } else {
        setMessage(`批量解构已结束：完成 ${completed} 组，失败 ${failed} 组；失败照片已保留。`);
      }
    } finally {
      setBatchAnalyzing(false);
    }
  }

  async function submitLiveLibraryUpdate() {
    const text = liveUpdateText.trim();
    const name =
      liveUpdateName.trim() ||
      (liveUpdateMode === 'rule'
        ? `实时设计规则 ${new Date().toLocaleString('zh-CN', { hour12: false })}`
        : `照片设计参考 ${new Date().toLocaleString('zh-CN', { hour12: false })}`);
    if (liveUpdateMode === 'rule' && !text) {
      setLiveUpdateStatus('请先输入要新增的设计要求或硬规则。');
      return;
    }
    if (liveUpdateMode !== 'rule' && !liveDesignFiles.length) {
      setLiveUpdateStatus(liveUpdateMode === 'design_only' ? '跨品类入库至少需要 1 张灵感图。' : '照片入库至少需要 1 张设计成品图。');
      return;
    }
    if (liveUpdateMode === 'paired' && !liveOriginalFiles.length) {
      setLiveUpdateStatus('标准照片入库还需要至少 1 张原鞋图。');
      return;
    }
    setLiveUpdating(true);
    setLiveUpdateStatus('正在写入线上设计库…');
    try {
      if (liveUpdateMode !== 'rule') {
        const result = await uploadLibraryPhotos(liveUpdateMode, name, text, liveOriginalFiles, liveDesignFiles);
        setLiveUpdateName(''); setLiveUpdateText(''); setLiveOriginalFiles([]); setLiveDesignFiles([]);
        await loadLibrary();
        void runLibraryAnalysis(result.entryId);
        return;
      }
      const response = await fetch('/api/library', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            name,
            category: 'rule',
            sourceType: 'live_rule',
            status: 'active',
            summary: text,
            composition: '全局实时设计要求，每款新设计都必须遵守',
            techniques: [],
            emotion: [],
            palette: [],
            cultureElements: [],
            materialFit: [],
            creativeRisk: 0.1,
            trendScore: 0,
          }),
        });
      await readJsonResponse(response);
      await loadLibrary();
      setLiveUpdateName('');
      setLiveUpdateText('');
      setLiveOriginalFiles([]);
      setLiveDesignFiles([]);
      setLiveUpdateStatus('规则已实时启用，将应用于下一次发布的每款设计。');
    } catch (error) {
      setLiveUpdateStatus(
        error instanceof Error ? error.message : '更新设计库失败，请重试。',
      );
    } finally {
      setLiveUpdating(false);
    }
  }

  function setWorkflowState(state: RunState) {
    imageRequestQueue.setPaused(state==='paused');
    if(state==='idle'||state==='ended')generationStarted.current=false;
    runStateRef.current = state;
    setRunState(state);
  }

  async function waitWhilePaused() {
    while (runStateRef.current === 'paused')
      await new Promise((resolve) => setTimeout(resolve, 250));
    return runStateRef.current === 'running';
  }

  async function waitForDraft(id: string) {
    while (
      runStateRef.current === 'paused' ||
      pausedDraftIdsRef.current.has(id)
    )
      await new Promise((resolve) => setTimeout(resolve, 250));
    return runStateRef.current !== 'ended' && !deletedDraftIds.current.has(id);
  }

  function setDraftPaused(id: string, paused: boolean) {
    if (paused) pausedDraftIdsRef.current.add(id);
    else pausedDraftIdsRef.current.delete(id);
    setPausedDraftIds(Array.from(pausedDraftIdsRef.current));
  }

  async function startDesign(count = amount) {
    if (uploadBusyRef.current) { setMessage('照片正在处理，请完成后再开始设计。'); return; }
    if (!ready || !validMasterOriginalSet(uploads)) {
      setMessage('请先上传一张正确的左外侧原鞋；其他角度可在选定主稿后补充。');
      return;
    }
    if (serviceReady !== true) {
      setMessage('请先配置并连接中转站。');
      setSettingsDialog(true);
      return;
    }
    let drawnCount=0;try{drawnCount=designInputCount(originalPartMap);}catch(error){setMessage(error instanceof Error?error.message:'请确认圈选区域');setCenterTab('materials');return;}
    if (!hasMarkedLogo && !drawnCount&&!selectedDesignSurfaces.includes('logo') && !resolveExplicitLaceOnlyAction(designIntent,true) && !laceTreatmentChangesSurface(laceTreatment)) {
      setCenterTab('materials');
      setMessage(positionScopeMode?'请先选择设计位置和对应材质，或独立选择Logo／鞋带动作。':'请先圈出并确认一个设计区域，或单独选择Logo/鞋带动作。');
      return;
    }
    const materialsForRun = selectedMaterials;
    if (runStateRef.current === 'paused') {
      setWorkflowState('running');
      setMessage('设计任务已继续，等待队列正在恢复。');
      return;
    }
    if (runStateRef.current === 'running') return;
    const epoch=++generationEpoch.current;
    generationStarted.current = true;
    setWorkflowState('running');
    setCenterTab('designs');
    setMessage('正在准备本批设计，页面可以继续操作…');
    try { await generateBatch(count, uploads, materialsForRun, selectedDesignSurfaces, designIntent.trim(), 'batch'); }
    catch(error){setMessage(error instanceof Error?error.message:'本次设计未完成，已生成图片保留。');}
    finally {if(generationEpoch.current===epoch){generationStarted.current=false;if(runStateRef.current!=='ended')setWorkflowState('idle');}}
  }

  // 旧版“独立设计对话”与“基于原鞋新生成 3 款”状态保留用于恢复历史工作区；当前界面只显示设计卡修改入口。
  // 历史目标选项格式仍兼容：修改：{item.name}。
  // 历史修改契约：只替换所选设计的左外侧主图。
  // 历史独立设计输入契约仍保留 maxLength={600}，当前界面不再显示新设计入口。
  // 旧卡片说明：只修改这款左外侧主图并在原位置替换。
  // 历史卡片调用契约：revise([0], draftRevisionPrompts[item.id], item, 'card')。
  function insertDetailTemplate(template: string) {
    setDesignIntent((current) => current.trim() ? `${current.trim()}；${template}` : template);
  }

  function insertDraftRevisionTemplate(id: string, template: string) {
    setDraftRevisionPrompts((current) => ({
      ...current,
      [id]: current[id]?.trim() ? `${current[id].trim()}；${template}` : template,
    }));
  }

  async function startIndependentDesign() {
    const intent = designIntent.trim();
    if (!intent) { setMessage('请先写下主要设计想法，或对所选设计要增加、减少和调整的内容。'); return; }
    if (serviceReady !== true) { setMessage('请先配置并连接中转站。'); setSettingsDialog(true); return; }
    if (runStateRef.current === 'running' || runStateRef.current === 'paused') {
      setMessage('当前已有批次或独立设计任务，请等待完成或结束后再提交。');
      return;
    }
    if (independentTargetId) {
      const target = drafts.find((item) => item.id === independentTargetId && item.imageUrl);
      if (!target) { setIndependentTargetId(''); setMessage('所选设计已不存在，请重新选择。'); return; }
      setActiveId(target.id);
      setCenterTab('designs');
      generationStarted.current = true;
      setWorkflowState('running');
      try { await revise([0], intent, target, 'independent'); }
      finally {
        generationStarted.current = false;
        if (runStateRef.current !== 'ended') setWorkflowState('idle');
      }
      return;
    }
    if (uploadBusyRef.current) { setMessage('照片正在处理，请完成后再开始设计。'); return; }
    if (!ready || !validMasterOriginalSet(uploads)) { setMessage('请先上传一张正确的左外侧原鞋；其他角度可在选定主稿后补充。'); return; }
    let drawnCount=0;try{drawnCount=designInputCount(originalPartMap);}catch(error){setMessage(error instanceof Error?error.message:'请确认圈选区域');setCenterTab('materials');return;}
    if (!hasMarkedLogo && !drawnCount&&!selectedDesignSurfaces.includes('logo') && !resolveExplicitLaceOnlyAction(intent,true) && !laceTreatmentChangesSurface(laceTreatment)) { setCenterTab('materials'); setMessage(positionScopeMode?'请先选择设计位置和对应材质，或独立选择Logo／鞋带动作。':'请先圈出并确认一个设计区域，或单独选择Logo/鞋带动作。'); return; }
    generationStarted.current = true;
    setWorkflowState('running');
    setCenterTab('designs');
    const epoch=++generationEpoch.current;
    setMessage('正在准备本批设计，页面可以继续操作…');
    try { await generateBatch(3, uploads, selectedMaterials, selectedDesignSurfaces, intent, 'independent'); }
    catch(error){setMessage(error instanceof Error?error.message:'本次设计未完成，已生成图片保留。');}
    finally {if(generationEpoch.current===epoch){generationStarted.current=false;if(runStateRef.current!=='ended')setWorkflowState('idle');}}
  }
  function pauseDesign() {
    if (runStateRef.current==='ended' || runStateRef.current==='idle'&&!generationStarted.current&&!fiveViewRuns.current.size) return;
    setWorkflowState('paused');
    setMessage('全部设计已暂停；正在生成的单张完成后，其余任务继续等待。');
  }

  function endDesign() {
    imageQueueEpoch++;
    generationEpoch.current++;
    setWorkflowState('ended');
    generationStarted.current = false;
    pausedDraftIdsRef.current.clear();
    setPausedDraftIds([]);
    replaceDrafts((current) =>
      current.filter(
        (item) =>
          item.imageUrl || !['waiting', 'generating'].includes(item.status),
      ),
    );
    setMessage('本轮设计任务已结束，已完成的设计稿继续保留。');
  }

  function pauseDraft(id: string) {
    setDraftPaused(id, true);
    setMessage('该设计已单独暂停，其他设计任务继续。');
  }

  function startDraft(draft: Draft) {
    const current = draftsRef.current.find(item => item.id === draft.id);
    if (!current) return;
    draft = current;
    setDraftPaused(draft.id, false);
    setActiveId(draft.id);
    if (runStateRef.current === 'ended') setWorkflowState('idle');
    if (draft.status === 'ready') {
      setCenterTab('views');
      setMessage(`“${draft.name}”正在继续生成尚未完成的角度。`);
      void ensureViews(draft);
    } else if (draft.status === 'error') {
      setCenterTab('designs');
      setMessage(`“${draft.name}”正在重新生成，其他设计稿不受影响。`);
      void retryDraftMaster(draft);
    } else {
      setMessage(
        runStateRef.current === 'paused'
          ? `“${draft.name}”已开启，等待“继续全部”。`
          : `“${draft.name}”已开启并加入生成队列。`,
      );
    }
  }

  async function supplementDraftOriginals(source:Draft){
    const draft=draftsRef.current.find(item=>item.id===source.id);
    if(!draft?.originals||!validMasterOriginalSet(draft.originals)){setMessage('本款缺少可核对的左外侧原鞋，不能补入其他鞋的角度。');return;}
    if(uploadBusyRef.current||generationStarted.current||fiveViewRuns.current.size||draft.viewStatus.some(status=>status==='generating')){setMessage('请先完成当前上传或生成任务，再补充本款原图。');return;}
    if(!validMasterOriginalSet(uploads)){setMessage('请先在左侧上传本款相同的左外侧，再补对应内侧、后跟等原图。');return;}
    uploadBusyRef.current=true;setUploadBusy(true);
    try{
      const frozen=draft.originals,outer=frozen.find(p=>p.viewId==='left_outer')!.file,currentOuter=uploads.find(p=>p?.viewId==='left_outer')!.file;
      const [frozenDigest,currentDigest]=await Promise.all([detailEvidenceHash(outer),detailEvidenceHash(currentOuter)]);
      const originals=supplementMasterOriginals(frozen,uploads,frozenDigest,currentDigest),added=originals.length-frozen.length;
      if(!added){setMessage(fiveViewOriginalsNotice(frozen)||'本款已有这些角度；已保存原图保持，不覆盖。');return;}
      const latest=draftsRef.current.find(item=>item.id===draft.id);
      if(!latest||latest.originals!==frozen||latest.imageUrl!==draft.imageUrl){setMessage('本款原图或主稿已变化，本次未补入；请重新核对。');return;}
      await updateDraftDurably(draft.id,item=>({...item,originals}));
      setMessage(`已为“${draft.name}”补入${added}个缺失角度，原主稿和已保存角度保持。${fiveViewOriginalsNotice(originals)||'原图角度已齐，可生成／继续五视图。'}`);
    }catch(error){setMessage(error instanceof Error?error.message:'补充原图失败，原稿保持。');}
    finally{uploadBusyRef.current=false;setUploadBusy(false);}
  }

  async function upgradeFiveViewDraft(source: Draft): Promise<Draft | undefined> {
    const current = draftsRef.current.find(item => item.id === source.id);
    if (!current) return undefined;
    source = current;
    if (isCurrentDraft(source.viewVersion)) return source;
    if (!canUpgradeFiveViewDraft(source.viewVersion, source.originals)) return undefined;
    const upgraded: Draft = {
      ...source,
      viewVersion: VIEW_CONTRACT_VERSION,
      views: [source.imageUrl || source.views[0], undefined, undefined, undefined, undefined],
      viewStatus: [source.imageUrl || source.views[0] ? 'ready' : 'waiting', 'waiting', 'waiting', 'waiting', 'waiting'],
      viewFailureMessages: [],
      boundaryChecks: Array(5).fill('pending'),
      leftInnerMode: undefined,
      innerDesignSourceKey: undefined,
    };
    await updateDraftDurably(source.id, () => upgraded);
    setMessage(`“${source.name}”已升级为当前左右侧双定格协议；旧派生角度已清除，左外侧主图与原始五视图保留。`);
    return upgraded;
  }

  async function retryDraftMaster(draft: Draft) {
    const current = draftsRef.current.find(item => item.id === draft.id);
    if (!current || current.viewStatus[0] === 'generating' || fiveViewRuns.current.has(draft.id)) return;
    if (hasRevisedMaster(current)) {
      setMessage('这款已有修改后的主图，不能按初始描述重生覆盖；请在本款对话框基于当前图继续调整。');
      return;
    }
    if (runStateRef.current === 'ended') setWorkflowState('idle');
    const owned = new Set<number>();
    fiveViewRuns.current.add(draft.id);setViewTaskCount(fiveViewRuns.current.size);
    try { await retryDraftMasterUnlocked(current, owned); }
    finally {
      updateDraft(draft.id, item => {
        if (owned.has(0) && item.viewStatus[0] === 'generating') {
          const state = [...item.viewStatus]; state[0] = item.imageUrl ? 'ready' : 'error';
          return { ...item, status: item.imageUrl ? 'ready' : 'error', viewStatus: state };
        }
        return { ...item, viewStatus: settleViewRun(item.viewStatus, owned) };
      });
      fiveViewRuns.current.delete(draft.id);setViewTaskCount(fiveViewRuns.current.size);
    }
  }

  async function retryDraftMasterUnlocked(draft: Draft, owned: Set<number>) {
    const upgraded = await upgradeFiveViewDraft(draft);
    if (!upgraded || !upgraded.originals || !validMasterOriginalSet(upgraded.originals) || serviceReady !== true) {
      setMessage('该稿缺少正确绑定的左外侧原鞋，包含旧右外侧误标，或中转站未配置；已有图片仍保留。');
      return;
    }
    draft = upgraded;
    const lockedOriginals = upgraded.originals;
    const expectedMaster = draft.imageUrl, expectedRevision = masterRevisionOf(draft);
    const sourcesCurrent = () => { const current = draftsRef.current.find(item => item.id === draft.id); return current && current.imageUrl === expectedMaster && masterRevisionOf(current) === expectedRevision && !hasRevisedMaster(current); };
    owned.add(0);
    await updateDraftDurably(draft.id, (item) => ({ ...item, status: 'generating', viewStatus: item.viewStatus.map((state,index) => index === 0 ? 'generating' : state), failureKind: undefined, failureMessage: undefined }));
    try {
      if (!(await waitForDraft(draft.id)) || !sourcesCurrent()) return;
      const designReference = await masterReferenceFile(draft);
      const laceMethodGuide = Number(draft.clientBuild?.split('.')[1])>=ORIGINAL_ONLY_MASTER_REVISION ? undefined : await prepareLaceMethodGuide(draft);
      const plan = await withManualPartEvidence(planDesignImages('master', lockedOriginals, undefined, undefined, 'left_outer', undefined, designReference, undefined, laceMethodGuide),draft.originalPartMap,lockedOriginals.find(p=>p.viewId==='left_outer')?.file,undefined,undefined,draft.designHypothesis?.concreteSurfacePlan?.partExecution);
      const image = await callDesignApiWithGeometry(
        {
          ...plan.fields,
          mode: 'master',
          concreteSurfaceVersion:draft.designHypothesis?.concreteSurfacePlan?'concrete-v1':'',
          clientBuild: draft.clientBuild || '', referenceInputPolicy: draft.referenceInputPolicy || '',...newMasterSourceFields(draft),
          masterRequestKind: 'saved-retry',
          laceMaterialSelections: JSON.stringify(draft.laceMaterialSelections || []),
          materialDirective: draft.materialDirective || '',
          originalComponentPlan: JSON.stringify(draft.designHypothesis?.originalComponentPlan || null),
          ...logoPlanRequestFields(draft),
          ...positionPlanRequestFields(draft),
          shoeAnalysis: JSON.stringify(draft.shoeAnalysis || null),
          analyzedCarriers: JSON.stringify(draft.designHypothesis?.analyzedCarriers || []),
          theme: draft.generationTheme || draft.name,
          styleDirective: draftStyleDirective(draft),
          designSurfaceSelection: JSON.stringify(draft.designSurfaceIds || initialDesignSurfaceIds),
          logoTreatment: draft.logoTreatment || 'original',
          laceTreatment: draft.laceTreatment || 'original',
            laceAttachment: JSON.stringify(draft.laceAttachment || null),
            laceDesignNeed: JSON.stringify(draft.laceDesignNeed || null),
            laceEntityPlan: JSON.stringify(draft.laceEntityPlan || null),
          dna: runtimeDesignDna(draft.dna, libraryEntries, Number((draft.clientBuild || '').replace('V4.',''))>=117),
          angle: '左鞋外侧主图',
          targetView: 'left_outer',
          nonce: `${draft.nonce}-retry-${creativeNonce()}`,
          avoid: '',
        },
        plan.files,
      );
      const regionImageReview=Number((draft.clientBuild||'').replace('V4.',''))>=135&&draft.originalPartMap?await reviewSelectedRegionImage(lockedOriginals.find(p=>p.viewId==='left_outer')!.file,image,draft.originalPartMap):undefined;
      if (!(await waitForDraft(draft.id)) || !sourcesCurrent()) return;
      await updateDraftDurably(draft.id, (item) => {
        const views = item.views.map(() => undefined) as Array<string | undefined>,
          viewStatus: Status[] = item.viewStatus.map(() => 'waiting');
        views[0] = image;
        viewStatus[0] = 'ready';
        const boundaryChecks: BoundaryCheck[] = Array(5).fill('pending');
        return { ...item, imageUrl: image, thumbnailReview: undefined, regionImageReview, masterRevision: masterRevisionOf(item) + 1, views, viewStatus, boundaryChecks, innerDesignSourceKey: undefined, leftInnerMode: undefined, status: 'ready', failureKind: undefined, failureMessage: undefined };
      });
      owned.delete(0);
      setMessage(regionImageReview?.regions.some(r=>r.status==='no-visible-change')?`“${draft.name}”已返回，但有选区疑似未落实，请核对图片。`:`“${draft.name}”重试成功，成图仍需核对。`);
    } catch (error) {
      if (!sourcesCurrent()) return;
      const text = error instanceof Error ? error.message : '重新生成失败';
      updateDraft(draft.id, (item) => ({ ...item, status: 'error', viewStatus: item.viewStatus.map((state,index) => index === 0 ? 'error' : state), failureKind: classifyGenerationFailure(text), failureMessage: text }));
      owned.delete(0);
      setMessage(text);
    }
  }

  function deleteAllDrafts() {
    drafts.forEach((item) => deletedDraftIds.current.add(item.id));
    pausedDraftIdsRef.current.clear();
    setPausedDraftIds([]);
    replaceDrafts(() => []);
    setActiveId('');
    setPicks([]);
    setMessage('全部设计稿已删除，原鞋照片仍然保留。');
  }



  async function generateBatch(
    count: number,
    sourceUploads: Array<Upload | undefined> = uploads,
    sourceMaterials: string[] = selectedMaterials,
    sourceDesignSurfaces: readonly DesignSurfaceId[] = selectedDesignSurfaces,
    sourceDesignIntent = '',
    generationKind: 'batch' | 'independent' = 'batch',
    sourceLogoTreatment?: LogoTreatment | 'automatic',
    sourceLaceTreatment?: LaceTreatment,
    sourceInnerTreatment?: InnerTreatment | 'automatic',
    sourceDesignPriority?: DesignPriority,
    sourceClosureSystem = closureSystem,
    sourceStructureProfile: StructureProfile = structureProfile,
    sourceSpatialGoal?: SpatialGoal,
    sourceAutomaticMix = automaticDesignMix,
    sourceLaceZones = laceZones,
  ) {
    if (!validMasterOriginalSet(sourceUploads)) return;
    const writtenLaceOnly = DESIGN_REQUEST_REVISION>=SINGLE_REGION_AUTHORITY_REVISION ? resolveExplicitLaceOnlyAction(sourceDesignIntent,true) : undefined;
    const sourceReferenceChoice=DESIGN_REQUEST_REVISION>=139&&!writtenLaceOnly&&!/【(?:开放方法|资料DNA):/u.test(sourceDesignIntent)?referenceChoice(sourceDesignIntent):'free';
    const selectedReferencePlan=DESIGN_REQUEST_REVISION>=148&&sourceReferenceChoice.startsWith('N')
      ? prepareSelectedReferenceImagePlan(sourceReferenceChoice)
      : undefined;
    if(DESIGN_REQUEST_REVISION>=139)sourceDesignIntent=referenceIntentText(sourceDesignIntent);
    if(DESIGN_REQUEST_REVISION>=154)sourceDesignIntent=scopeGraphicContinuation(sourceDesignIntent);
    const sourceScope=designScopeChoice(originalPartMap);
    let sourcePositionSelection:PositionSelection|undefined;
    try {
      if(sourceScope.mode==='positions'&&designInputCount(originalPartMap))sourcePositionSelection=freezePositionSelection(sourceScope.positions);
    }catch(error){setMessage(error instanceof Error?error.message:'部件选择无法确认');setWorkflowState('idle');return;}
    const sourceComponentIntent=sourceDesignIntent;
    if(sourcePositionSelection?.version===2)sourceDesignIntent=semanticPositionPlanningIntent(sourcePositionSelection,sourceComponentIntent);
    const localIntent=DESIGN_REQUEST_REVISION>=139?parseRegionDesignIntent(sourceDesignIntent):undefined;
    if(localIntent?.requestedColors.length&&!localIntent.contract.scopedDirectives.length&&!localIntent.contract.globalColors.requestedTokens.length)sourceDesignIntent='使用'+localIntent.requestedColors.join('、')+'；'+sourceDesignIntent;
    const epoch=generationEpoch.current;
    const stillCurrent=()=>generationEpoch.current===epoch && runStateRef.current!=='ended';
    await yieldToInterface();
    if(!stillCurrent())return;
    const sourceOriginalLogoPlanValue = typeof originalLogoPlan === 'undefined' ? undefined : originalLogoPlan;
    const targetOriginal = sourceUploads.find(item => item?.viewId === 'left_outer')?.file;
    const targetOriginalHash = targetOriginal ? await detailEvidenceHash(targetOriginal) : undefined;
    let sourceOriginalLogoPlan: OriginalLogoPlan | undefined;
    try {
      sourceOriginalLogoPlan = assertLogoPlanSource(sourceOriginalLogoPlanValue, targetOriginalHash);
    } catch (error) { setMessage(error instanceof Error ? error.message : 'LOGO 标注无法确认'); setWorkflowState('idle'); return; }
    let sourceManualPartMap:ManualPartMap|undefined;
    try {
      sourceManualPartMap=assertManualPartSource(activeManualPartMap(originalPartMap),targetOriginalHash);
      if(sourceScope.mode==='positions'){sourceDesignSurfaces=sourceDesignSurfaces.filter(id=>id==='logo'||id==='laces');if(sourcePositionSelection){sourcePositionSelection=freezePositionSelection(sourcePositionSelection,targetOriginalHash);positionColorIntent(sourcePositionSelection,sourcePositionSelection.version===2?sourceComponentIntent:sourceDesignIntent);sourceMaterials=positionDesignMaterials(sourcePositionSelection);sourceDesignSurfaces=[...positionDesignSurfaces(sourcePositionSelection),...sourceDesignSurfaces];}}
      if(sourceManualPartMap?.flow){manualPartSelection(sourceManualPartMap);manualPartColorIntent(sourceManualPartMap,sourceDesignIntent,DESIGN_REQUEST_REVISION);}
      if(sourceManualPartMap?.version===2)sourceManualPartMap=freezeManualPartMap(sourceManualPartMap);
      if(sourceManualPartMap&&(sourceManualPartMap.version===2||sourceManualPartMap.parts.length)){const selected=manualPartSelection(sourceManualPartMap);sourceMaterials=selected.materials.length?selected.materials:sourceMaterials;sourceDesignSurfaces=[...selected.surfaces,...sourceDesignSurfaces.filter(id=>id==='logo'||id==='laces')];}
    }catch(error){setMessage(error instanceof Error?error.message:'部件分区无法确认');setWorkflowState('idle');return;}
    const sourceSurfaceMaterials=sourcePositionSelection?positionMaterialScope(sourcePositionSelection):manualPartMaterialScope(sourceManualPartMap);
    const markedLogo = sourceOriginalLogoPlan?.marks.some(mark => mark.editable) ?? false;
    if (writtenLaceOnly && (markedLogo || sourceDesignSurfaces.some(id=>id!=='laces'))) {
      setCenterTab('materials');
      setMessage('文字要求只改鞋带，但本次仍选了鞋身或 Logo。请取消这些选区，或去掉「只改鞋带」，再开始设计。');
      setWorkflowState('idle');
      return;
    }
    const directOverrides = sourceLogoTreatment!==undefined || sourceLaceTreatment!==undefined || sourceInnerTreatment!==undefined || sourceDesignPriority!==undefined || sourceSpatialGoal!==undefined;
    const useAutomaticMix=sourceAutomaticMix && !directOverrides;
    const explicitLaceOnly=writtenLaceOnly||resolveExplicitLaceOnlyAction(sourceDesignIntent)||(!sourceDesignSurfaces.some(id=>id!=='laces')&&laceTreatment!=='automatic'&&laceTreatmentChangesSurface(laceTreatment)?laceTreatment:undefined);
    // The removed legacy laces checkbox cannot become hidden authorization.
    // Saved Drafts keep their own contracts; only new automatic batches use this.
    if (useAutomaticMix) sourceDesignSurfaces=sourceDesignSurfaces.filter(id=>id!=='laces');
    if (useAutomaticMix && explicitLaceOnly) { sourceDesignSurfaces=['laces']; sourceLaceTreatment=explicitLaceOnly; }
    if (!useAutomaticMix && writtenLaceOnly) { sourceDesignSurfaces=['laces']; sourceLaceTreatment=writtenLaceOnly; }
    if (markedLogo && !explicitLaceOnly) {
      sourceDesignSurfaces = [...new Set([...sourceDesignSurfaces, 'logo' as const])];
      sourceLogoTreatment = 'recolor';
    }
    if (useAutomaticMix && !sourceDesignSurfaces.length) { setMessage('请至少开放一个本鞋可设计区域；旧鞋带预设不作为新自动任务的授权。'); setWorkflowState('idle'); return; }
    sourceLogoTreatment ??= logoTreatment;
    // The checkbox is the permission for NEW plans. Saved draft cards are not rewritten.
    if (sourceDesignSurfaces.includes('logo') && sourceLogoTreatment === 'original') sourceLogoTreatment = 'recolor';
    sourceLaceTreatment ??= laceTreatment !== 'automatic' ? laceTreatment : useAutomaticMix ? 'automatic' : laceTreatment;
    sourceInnerTreatment ??= innerTreatment==='mirror_outer'?'mirror_outer':'end_wrap_only';
    sourceDesignPriority ??= useAutomaticMix?'body-led':designPriority;
    sourceSpatialGoal ??= useAutomaticMix?'open':spatialGoal;
    const originals = snapshotMasterOriginals(sourceUploads);
    if (serviceReady === false) {
      setMessage('请在后台配置中转站 Base URL 和 API Key，随后即可自动生成。');
      return;
    }
    const namingAccount = nameHistoryAccountRef.current;
    const nextBatch = batch + 1;
    const used = new Set(drafts.map((item) => item.fingerprint));
    const usedGenerationNames = new Set(drafts.map((item) => item.generationTheme || item.name));
    let freshLibrary: LibraryEntry[];
    try { freshLibrary = await loadLibrary(true); } catch (error) {
      if(!stillCurrent())return;
      setMessage(error instanceof Error ? error.message : '设计库读取失败'); setWorkflowState('idle'); return;
    }
    if(!stillCurrent())return;
    const activeLibrary = freshLibrary.filter(
      (item) => item.status === 'active',
    );
    const rulePolicy = resolveDesignRulePolicy(activeLibrary, 'generate');
    const liveRules = currentLiveRules(activeLibrary);
    const inspirationLibrary = activeLibrary.filter(
      (item) => item.category !== 'rule',
    );
    try {
      lockedLiveRuleReferences(rulePolicy);
      const intentScope = resolveIntentScope(sourceDesignIntent, sourceDesignSurfaces, sourceLaceTreatment);
      sourceDesignSurfaces = intentScope.surfaces;
      if(DESIGN_REQUEST_REVISION>=148&&sourceReferenceChoice.startsWith('N')){
        if(!selectedReferencePlan)throw new Error(`参考 ${sourceReferenceChoice} 的构图图片记录缺失，请重新选择该图。尚未调用生图。`);
        if(!sourceDesignSurfaces.some(id=>id!=='logo'&&id!=='laces'))throw new Error('使用手选参考时，请至少选一个可承接参考配色的鞋身位置和实际材质。Logo 和鞋带按各自独立设置执行。');
      }
      const sidewallMaterials=sourceSurfaceMaterials?.sidewall||[];
      const confirmedLeatherInset=Boolean(sourceManualPartMap?.version===2&&sourceManualPartMap.parts.some(part=>part.kind==='surface'&&part.surface==='sidewall'&&part.material==='leather'&&part.selected&&part.confirmed===true&&!part.candidate&&part.mask));
      if (sourceDesignSurfaces.includes('sidewall') && !(sidewallMaterials.some(id=>id==='foam'||id==='rubber')||sidewallMaterials.includes('leather')&&confirmedLeatherInset||!sourceSurfaceMaterials&&sourceMaterials.some(id=>id==='foam'||id==='rubber'))) {
        throw new Error('中底侧面须逐区确认实际泡棉或橡胶；独立非接地皮革嵌片须圈出真实范围并确认材质，不用鞋面皮革授权整侧墙。尚未调用生图。');
      }
      if (intentScope.keepLaces) sourceLaceTreatment = 'original';
      const materialLaceIssue = laceMaterialActionIssue(sourceLaceTreatment, sourceMaterials, DESIGN_REQUEST_REVISION>=153?fixedLaceMaterialContext(sourceStructureProfile,sourceClosureSystem):undefined);
      if (materialLaceIssue) throw new Error(materialLaceIssue);
      if (markedLogo && !explicitLaceOnly && intentScope.keepLogo) throw new Error('本次文字范围与已勾选参与的 Logo 冲突，请统一要求。');
      if (intentScope.keepLogo) sourceLogoTreatment = 'original';
      if (replacesOriginalLogo(sourceDesignIntent)) throw new Error('Logo可以改色、渐变和表面效果，不能删除或用新图形替换原标本体。图形可安排在获准的周围鞋面。');
      if (conflictsWithOriginalLogo(sourceDesignIntent, sourceDesignSurfaces.includes('logo') && sourceLogoTreatment !== 'original')) throw new Error('文字要求设计 Logo，但 Logo 未勾选或同时要求保留原样；请统一本次选择与要求。');
      if (!sourceDesignSurfaces.some(id=>id!=='laces') && !explicitLaceOnly && !(!useAutomaticMix && sourceLaceTreatment!=='automatic' && laceTreatmentChangesSurface(sourceLaceTreatment))) throw new Error('请勾选一个实际可设计位置，或明确仅鞋带动作。');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '设计意图与选区冲突'); setWorkflowState('idle'); return;
    }
    const [structureResult,colorResult]=await Promise.allSettled([analyzeTargetShoeStructure(originals),analyzeShoeBaseColor(originals.find(item=>item.viewId==='left_outer')?.file||originals[0]?.file)]);
    const targetStructure=structureResult.status==='fulfilled'?structureResult.value:undefined;
    const baseColorAnalysis:ShoeBaseColorAnalysis=colorResult.status==='fulfilled'?colorResult.value:{tone:'other',evidence:'由原图直接识别主色与辅助色'};
    if(!stillCurrent())return;
    const baseTone = baseColorAnalysis.tone;
    const creativeFreedom = classifyCreativeFreedom(targetStructure, baseTone);
    // Generate complete genomes first, then choose combinations as a whole.
    // Recent saved palette evidence applies only a bounded soft reuse cost.
    // It never bans a color, overrides an explicit lock, or rewrites an old draft.
    const candidateCount = Math.min(120, Math.max(16, count * 4));
    // Structure and the designer-approved candidate surfaces are fixed first.
    // Later variables may use these surfaces but cannot reopen locked areas.
    if (sourceLogoTreatment === 'echo' && sourceDesignSurfaces.includes('logo') && !sourceDesignSurfaces.some(id => ['forefoot','midfoot','quarter','toe','heel','sidewall'].includes(id))) {
      setMessage('Logo 周围延伸需要已勾选且相容的周围表面。仅改原标时请选择改色／渐变／表面效果。');
      setWorkflowState('idle');
      return;
    }
    if (sourceOriginalLogoPlan?.marks.length && sourceDesignSurfaces.includes('logo') && sourceLogoTreatment !== 'original' && !markedLogo) {
      setMessage('人工圈定的标识均设为原样。请逐项勾选要设计的非金属原标，或取消 Logo 设计位置。');
      setWorkflowState('idle');
      return;
    }
    const authorizedSurfaces = sourceDesignSurfaces.filter(id => id !== 'logo' || sourceLogoTreatment !== 'original');
    const opportunityPool = buildBatchShoeOpportunityPlan(candidateCount, targetStructure, sourceMaterials, [], creativeFreedom, authorizedSurfaces, sourceSurfaceMaterials);
    const stylePool = buildBatchStylePlan(candidateCount, randomIndex);
    const supportingStylePool = buildBatchSupportingStylePlan(stylePool, randomIndex);
    const referencePool = buildBatchReferencePlan(inspirationLibrary, candidateCount, randomIndex, new Set(), [], {surfaceDna:DESIGN_REQUEST_REVISION>=153});
    const colorIntent = parseDesignIntentContract(sourceDesignIntent,DESIGN_REQUEST_REVISION>=147);
    const recentPalettes: PaletteEvidence[] = [];
    const recentMixes: AutomaticMixHistory[] = [];
    const recentBodyKeys: string[] = [];
    const recentExpressionFamilies: string[] = [];
    const originalHashCache = new WeakMap<Blob, string>();
    for (const item of drafts.slice(0,240)) {
      if(recentPalettes.length<60) {
        if(item.paletteContract) recentPalettes.push(item.paletteContract);
        else if(item.designDna?.colors?.length) recentPalettes.push({structuredColors:item.designDna.colors});
        else {
          const known=colorDnaLibrary.find(color=>color.sourceKey===item.colorSourceKey);
          const source=inspirationLibrary.find(entry=>'library:'+entry.id===item.colorSourceKey);
          if(known)recentPalettes.push(known);
          else if(source?.designDna?.colors?.length)recentPalettes.push({structuredColors:source.designDna.colors});
        }
      }
      if(!item.imageUrl || item.status!=='ready')continue;
      const oldOriginal = item.originals?.find(original => original.viewId === 'left_outer')?.file;
      const oldHash = oldOriginal ? originalHashCache.get(oldOriginal) || await detailEvidenceHash(oldOriginal) : item.targetOriginalHash;
      if (oldOriginal && oldHash) originalHashCache.set(oldOriginal, oldHash);
      if (!targetOriginalHash || oldHash !== targetOriginalHash) continue;
      if (item.designHypothesis?.bodyPlan && item.designHypothesis.layers) recentBodyKeys.push(primaryDesignCoreKey(item.designHypothesis) || JSON.stringify([item.designHypothesis.bodyPlan.executionKey, surfaceLayerExecutionKey(item.designHypothesis.layers)]));
      if(recentExpressionFamilies.length<32 && item.designHypothesis) {
        const family=executedExpressionFamily(item.designHypothesis);
        if(family) {recentExpressionFamilies.push(family);recentExpressionFamilies.push(item.designHypothesis.layers?.some(layer=>layer.role==='primary' && layer.expressionKey?.startsWith('anime:') && layer.instruction.includes('二次元执行表达：'))?'anime-expression':'ordinary-expression');}
      }
      if(item.automaticMix) recentMixes.push({...item.automaticMix,laceTreatment:item.laceTreatment});
    }
    setMessage('正在准备配色与候选方案，页面可以继续操作…');
    const colorPool = await buildBatchColorPlanAsync(Math.max(candidateCount, colorDnaLibrary.length + inspirationLibrary.length), baseTone, randomIndex, inspirationLibrary, new Set(), new Set(), new Set(), [], [], { palettes: recentPalettes }, { originalColorRole: colorIntent.originalColorRole });
    if(!stillCurrent())return;
    setMessage('配色已准备，正在组织本鞋的具体设计方案…');
    const mixPicker=useAutomaticMix?createAutomaticMixPicker({randomIndex,recent:recentMixes.slice(0,16).reverse()}):undefined;
    const candidateMixes=mixPicker?Array.from({length:candidateCount},()=>mixPicker.next({authorizedSurfaces:sourceDesignSurfaces,logoPreference:sourceLogoTreatment,innerPreference:sourceInnerTreatment,spatialGoal:sourceSpatialGoal,designPriority:sourceDesignPriority,intent:sourceDesignIntent,closureSystem:sourceClosureSystem,structureProfile:sourceStructureProfile,hasInnerOriginal:originals.some(item=>item.viewId==='left_inner')})):[];
    let coherentCandidates: ReturnType<typeof buildCoherentDesignCandidates>;
    try {
      const shoeBrief = buildShoeDesignBrief({ signal: targetStructure, baseTone, baseEvidence: baseColorAnalysis.evidence, originalAccents:baseColorAnalysis.originalAccents,
        selectedMaterials: sourceMaterials, surfaceMaterials:sourceSurfaceMaterials, authorizedSurfaces, intent: sourceDesignIntent, materialTreatments:DESIGN_REQUEST_REVISION>=147, laceMaterialPolicy:DESIGN_REQUEST_REVISION>=153?'fixed-support-v4153':undefined, requestedLaceTreatment: sourceLaceTreatment, designPriority:sourceDesignPriority, closureSystem:sourceClosureSystem, structureProfile:sourceStructureProfile, spatialGoal:sourceSpatialGoal });
      shoeBrief.laceZones=sourceLaceZones; shoeBrief.requireLaceZones=true;
      const candidateBriefs=candidateMixes.map(mix=>({...buildShoeDesignBrief({signal:targetStructure,baseTone,baseEvidence:baseColorAnalysis.evidence,originalAccents:baseColorAnalysis.originalAccents,selectedMaterials:sourceMaterials,surfaceMaterials:sourceSurfaceMaterials,authorizedSurfaces:sourceDesignSurfaces.filter(id=>id!=='logo'||mix.logoTreatment!=='original'),intent:sourceDesignIntent,materialTreatments:DESIGN_REQUEST_REVISION>=147,laceMaterialPolicy:DESIGN_REQUEST_REVISION>=153?'fixed-support-v4153':undefined,requestedLaceTreatment:sourceLaceTreatment,designPriority:mix.designPriority,closureSystem:sourceClosureSystem,structureProfile:sourceStructureProfile,spatialGoal:mix.spatialGoal}),automaticMix:mix,laceZones:sourceLaceZones,requireLaceZones:true}));
      const referencePrograms=referenceProgramsData.programs as ReferenceDesignProgram[];
      const selectedVariants=selectedReferencePlan
        ? visualReferenceSources(referenceProgramsData.sourceMapping as unknown as SourceRelationVariant[],selectedReferencePlan.sourceId)
        : [];
      const selectedVariant=selectedVariants.find(variant=>variant.sourceId===selectedReferencePlan?.sourceId)||selectedVariants[0];
      if(selectedReferencePlan&&!selectedVariant)throw new Error(`参考 ${selectedReferencePlan.sourceId} 的设计分析记录缺失，请刷新后重试。尚未调用生图。`);
      const manualReference=selectedReferencePlan&&selectedVariant?{
        source:selectedVariant,
        ...(DESIGN_REQUEST_REVISION>=149?{diversify:true as const}:{}),
        palette:selectedReferencePalette(selectedReferencePlan,referencePrograms.find(program=>selectedVariant.programIds.includes(program.id))?.palette.relationKeys),
      }:undefined;
      coherentCandidates = await buildCoherentDesignCandidatesAsync({
        manualReference,
        brief: shoeBrief, candidateBriefs, pickAutomaticLaceAction:mixPicker?((eligible,context)=>mixPicker.pickLace(eligible,context)):undefined, styles: stylePool, styleOptions: designStyleThemes, supportingStyles: supportingStylePool,
        styleMeaning: name => styleExpressionDna(name)?.meaning || '',
        styleExpression: styleExpressionDna, semanticLibrary: inspirationLibrary, libraryPlanning:DESIGN_REQUEST_REVISION>=153?'surface-dna-v4153':undefined, rulePolicy, recentPalettes, recentExpressionFamilies,
        preferredCompositions: styleMeaningCompositionKeys, compositions: designCompositionIdentities,
        opportunities: opportunityPool, forms: visualFormDnaLibrary, crafts: surfaceCraftLanguages,
        colors: colorPool, references: referencePool, relationshipSources: referenceRelationshipsV420.relationships as RelationshipSource[], referencePrograms: [...referenceProgramsData.programs as ReferenceDesignProgram[], ...(sourceReferenceChoice==='free'?researchDnaPrograms:[])], includeEstablishedMethods: sourceReferenceChoice==='free', sourceVariants: (sourceReferenceChoice==='free'?referenceProgramsData.sourceMapping:visualReferenceSources(referenceProgramsData.sourceMapping as unknown as SourceRelationVariant[],sourceReferenceChoice)) as unknown as SourceRelationVariant[], grammarCapabilities: {...(referenceProgramsData as unknown as {grammarCapabilities?:Record<string,GrammarCapability>}).grammarCapabilities,...researchDnaCapabilities}, randomIndex,
      });
    } catch (error) {
      if(!stillCurrent())return;
      setMessage(error instanceof Error ? error.message : '无法形成满足当前要求的设计计划，本次尚未调用生图。');
      setWorkflowState('idle');
      return;
    }
    if(!stillCurrent())return;
    const candidateLaceTreatments = coherentCandidates.map(item => item.laceTreatment);
    const candidateStyles = coherentCandidates.map(item => item.style);
    const candidateSupportingStyles = coherentCandidates.map(item => item.supportingStyles);
    const candidateReferences = coherentCandidates.map(item => item.reference);
    const candidateCompositions = coherentCandidates.map(item => item.composition);
    const candidateOpportunities = coherentCandidates.map(item => item.opportunity);
    const candidateSurfaceCrafts = coherentCandidates.map(item => item.surfaceCraft);
    const candidateVisualForms = coherentCandidates.map(item => item.visualForm);
    const candidateColors = coherentCandidates.map(item => item.color);
    const candidateCreationModes = coherentCandidates.map(() => creativeCreationTrack(creativeFreedom, randomIndex));
    const genomeCandidates: DesignGenomeCandidate[] = Array.from({ length: candidateCount }, (_, index) => ({
      index,
      automaticDecisionKey:candidateMixes[index]?JSON.stringify([candidateMixes[index].spatialGoal,candidateMixes[index].designPriority,candidateMixes[index].logoTreatment,candidateMixes[index].innerTreatment,candidateLaceTreatments[index]]):undefined,
      coherenceScore: coherentCandidates[index].hypothesis.consistency.score,
      explorationMode: coherentCandidates[index].hypothesis.explorationMode,
      coherenceValid: coherentCandidates[index].hypothesis.consistency.valid,
      coherenceKey: coherentCandidates[index].hypothesis.formalStrategy,
      primaryDesignCoreKey: primaryDesignCoreKey(coherentCandidates[index].hypothesis),
      primaryVisualFamilyKey: primaryVisualFamilyKey(coherentCandidates[index].hypothesis),
      primaryPaletteFamily: coherentCandidates[index].hypothesis.manualReferenceAdaptation?.paletteFamily,
      structuralColor:isPanelColorProgram(coherentCandidates[index].hypothesis.referenceProgram?.id),
      lineDominant: lineDominantPlan(coherentCandidates[index].hypothesis, candidateCompositions[index]?.key || ''),
      completeComic: isExecutedComicHandDrawn(coherentCandidates[index].hypothesis.layers),
      bodyExecutionKey: JSON.stringify([coherentCandidates[index].hypothesis.bodyPlan?.executionKey, surfaceLayerExecutionKey(coherentCandidates[index].hypothesis.layers || [])]),
      closurePathKey: coherentCandidates[index].hypothesis.lace?.attachment ? JSON.stringify(coherentCandidates[index].hypothesis.lace?.attachment?.path) : undefined,
      primaryStyle: candidateStyles[index]?.name || '自由风格',
      supportingStyles: candidateSupportingStyles[index]?.map(style => style.name) || [],
      compositionKey: candidateCompositions[index]?.key || '',
      visualFormKey: candidateVisualForms[index]?.key || '',
      surfaceKey: candidateOpportunities[index]?.key || '',
      referenceKey: candidateReferences[index] ? referenceSemanticKey(candidateReferences[index] as LibraryEntry) : 'no-reference',
      colorKey: paletteFingerprint(candidateColors[index]).key,
      paletteEvidence: paletteFingerprint(candidateColors[index]), recentPalettes: recentPalettes.map(paletteFingerprint),
      chromaticHueCount: candidateColors[index] ? colorChromaticFamilyCount(candidateColors[index]) : 0,
      makingKey: candidateSurfaceCrafts[index]?.key || '',
      symbolKey: candidateCompositions[index]?.symbolMode || 'none',
      logoRole: candidateCompositions[index]?.baseKey === 'logo-led-identity' || candidateCompositions[index]?.key.startsWith('logo-led-identity') ? 'primary' : 'follow',
      laceTreatment: candidateLaceTreatments[index],
      creationTrack: candidateCreationModes[index],
      allowsColorOnly: Boolean(candidateCompositions[index]?.allowsColorOnly),
      linkedSurfaceCount: 1 + (candidateOpportunities[index]?.continuationLabels.length || 0) + (candidateOpportunities[index]?.echoLabels.length || 0),
      coverageKey: candidateOpportunities[index]?.coverageMode || '',
      compositionCompatible: styleMeaningCompositionKeys(candidateStyles[index]?.name || '')
        .includes(candidateCompositions[index]?.baseKey || candidateCompositions[index]?.key.split('::')[0] || ''),
      authorityKey: candidateCreationModes[index] === 'anchored' && candidateReferences[index]
        ? `reference:${referenceSemanticKey(candidateReferences[index] as LibraryEntry)}`
        : `style:${candidateStyles[index]?.name || '自由风格'}`,
    }));
    const explicitLineMain = explicitLineMainRequest(sourceDesignIntent);
    await yieldToInterface();
    if(!stillCurrent())return;
    const selectedGenomes = selectDesignGenomeCandidates(sourceManualPartMap?genomeCandidates.filter(g=>!manualPartExecutionIssues(coherentCandidates[g.index].hypothesis,sourceManualPartMap!).length):genomeCandidates, count, creativeFreedom, randomIndex, recentBodyKeys, { explicitLineMain });
    if (selectedGenomes.length < count) {
      setMessage('当前原鞋与选区没有足够的非线条主设计方案；尚未调用生图。请核对原鞋实体可设计面，或明确要求以线条为主。');
      setWorkflowState('idle');
      return;
    }
    if(useAutomaticMix) for(let end=selectedGenomes.length-1;end>0;end--){const at=randomIndex(end+1);[selectedGenomes[end],selectedGenomes[at]]=[selectedGenomes[at],selectedGenomes[end]];}
    await yieldToInterface();
    if(!stillCurrent())return;
    if (sourceLaceTreatment !== 'automatic' && sourceLaceTreatment !== 'original'
      && selectedGenomes.some(genome => candidateLaceTreatments[genome.index] !== sourceLaceTreatment)) {
      setMessage('所选鞋带动作与本稿的闭合系统、固定条件或文字要求不相容。请核对鞋带和固定孔设置，本次尚未调用生图。');
      setWorkflowState('idle');
      return;
    }
    let selectedHypotheses: DesignHypothesis[];
    const subjectOptions = { seed: `${targetOriginalHash}:${nextBatch}`, themes: selectedGenomes.map(genome => `${candidateStyles[genome.index]?.name || ''}；${styleExpressionDna(candidateStyles[genome.index]?.name || '')?.meaning || ''}`) };
    try { selectedHypotheses = compilePanelAccentsBatch(compileSurfaceGraphicComposition(compileIllustratedSubjects(compilePixelSubjects(
      selectedGenomes.map(genome => coherentCandidates[genome.index].hypothesis).map(compileReferenceTransfer),
      subjectOptions,
    ),subjectOptions), {shoeIntegrated:true,layered:targetStructure?.silhouette?.candidate==='technical_layered', structureProfile:sourceStructureProfile}).map(hypothesis=>compileDesignExecutionPlan({...hypothesis,openStyleRequest:{intent:sourceDesignIntent,materials:sourceMaterials}})),{materials:sourceMaterials,randomIndex,themes:subjectOptions.themes}).map((hypothesis,index)=>compileDesignExecutionPlan(compileWholeShoeDesign(hypothesis,sourceMaterials,candidateColors[selectedGenomes[index].index],sourceSurfaceMaterials))).map(hypothesis=>DESIGN_REQUEST_REVISION>=139?compileOriginalLaceMethod(hypothesis,targetOriginalHash!,DESIGN_REQUEST_REVISION>=153?fixedLaceMaterialContext(sourceStructureProfile,sourceClosureSystem):undefined):hypothesis).map((hypothesis,index)=>compileOriginalComponentPlan(hypothesis,{materials:sourceMaterials,color:candidateColors[selectedGenomes[index].index],surfaceMaterials:sourceSurfaceMaterials})).map(hypothesis=>compileConcreteSurfaceExecution(hypothesis,sourceManualPartMap,Boolean(sourceManualPartMap?.flow||sourcePositionSelection),sourcePositionSelection,DESIGN_REQUEST_REVISION,sourceComponentIntent)).map(hypothesis => ({...hypothesis,surfaceIdentityLock:true as const}));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '设计层与原件范围未能对应，尚未调用生图。');
      setWorkflowState('idle');
      return;
    }
    await yieldToInterface();
    if (!stillCurrent() || nameHistoryAccountRef.current !== namingAccount) return;
    // Reserve display names only after creative selection. No extra random draw or planner input.
    const namingHistory = normalizeNameHistory(designNameHistoryRef.current);
    const usedNames = new Set([...(namingHistory.status === 'compatible' ? namingHistory.history.names : []), ...nameReservationsRef.current, ...draftsRef.current.map(item => item.name), ...freshLibrary.filter(item => item.category === 'historical').map(item => item.name)]);
    nameReservationsRef.current = usedNames;
    let seeds: (Draft & { originals: OriginalPhoto<File>[] })[];
    try {
      const makeSeed = (genome: DesignGenomeCandidate, index: number, hypothesis: DesignHypothesis) => ({
      targetOriginalHash,
      originalLogoPlan: sourceOriginalLogoPlan,
      originalPartMap:sourceManualPartMap,
      positionSelection:sourcePositionSelection,
      ...draftSeed(
        index,
        nextBatch,
        used,
        usedNames,
        inspirationLibrary,
        sourceMaterials,
        authorizedSurfaces,
        materialCatalog,
        liveRules,
        targetStructure,
        candidateStyles[genome.index],
        candidateSupportingStyles[genome.index],
        candidateColors[genome.index],
        baseTone,
        candidateReferences[genome.index],
        candidateCompositions[genome.index],
        candidateOpportunities[genome.index],
        undefined,
        candidateSurfaceCrafts[genome.index],
        candidateVisualForms[genome.index],
        baseColorAnalysis.evidence,
        sourceDesignIntent,
        candidateCreationModes[genome.index],
        creativeFreedom,
        candidateMixes[genome.index]?.logoTreatment || (sourceLogoTreatment === 'automatic' ? 'recolor' : sourceLogoTreatment),
        candidateLaceTreatments[genome.index],
        candidateMixes[genome.index]?.innerTreatment || (sourceInnerTreatment==='automatic'?'end_wrap_only':sourceInnerTreatment),
        hypothesis,
        usedGenerationNames,
      ),
      ...(DESIGN_REQUEST_REVISION>=139?{clientBuild:`V4.${DESIGN_REQUEST_REVISION}`,referenceInputPolicy:DESIGN_REQUEST_REVISION>=ORIGINAL_ONLY_MASTER_REVISION||sourceReferenceChoice==='free'||(DESIGN_REQUEST_REVISION>=149&&selectedReferencePlan)?RELATIONSHIP_ONLY_REFERENCE_POLICY:VISUAL_REFERENCE_POLICY}:sourcePositionSelection?{clientBuild:'V4.138'}:sourceManualPartMap?.flow?{clientBuild:'V4.137'}:{}),
      ...(selectedReferencePlan?{referenceImagePlan:selectedReferencePlan}:{}),
      originals,
      });
      seeds = selectedGenomes.map((genome, index) => makeSeed(genome, index, selectedHypotheses[index]));
      if(DESIGN_REQUEST_REVISION>=139)for(const seed of seeds){if(!seed.designSurfaceIds?.some(id=>!['logo','laces'].includes(id))){seed.referenceInputPolicy='relationship-only-v482';continue;}if(sourceReferenceChoice!=='free'&&!seed.referenceImagePlan)throw Error('当前参考方向没有可用的完整构图图片，请换一张适配参考或明确选择自由创作；未调用生图。');}
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '名称生成未完成，请稍后重试。');
      setWorkflowState('idle');
      return;
    }
    const allocatedBodyCores=new Set(recentBodyKeys);
    for(const draft of seeds) {
      const core=draft.designHypothesis && primaryDesignCoreKey(draft.designHypothesis);
      if(!core) continue;
      if(allocatedBodyCores.has(core) && !draft.diversityKey?.includes('不计作新的鞋身构图')) draft.diversityKey=(draft.diversityKey||'')+'｜当前相容候选的主构图已用，辅层或换色不计作新的鞋身构图';
      allocatedBodyCores.add(core);
    }
    if (!seeds.length) { setMessage('没有满足当前设计合同的候选，本次尚未调用生图。'); setWorkflowState('idle'); return; }
    setBatch(nextBatch);
    recordDesignNames(seeds.map(item => item.name));
    replaceDrafts((current) => [...seeds, ...current]);
    setActiveId(seeds[0].id);
    setMessage(generationKind === 'independent'
      ? 'GPT 正在根据你写下的想法生成 3 款不同方案；三款保留同一核心要求，并变化辅助配色、构图和细节。'
      : `GPT 正在创作 ${count} 款独立主题；慢速模型单张可能需要 3–15 分钟，请保持页面打开，可先查看已完成的设计。`);
    const pending = [...seeds];
    const outcomes = { completed: 0, failed: 0, regionWarnings: 0 };
    const transientRecoveryAttempts = new Map<string, number>();
    const acceptedThumbnails: Array<{ name: string; signature: DesignChangeSignature }> = [];
    let thumbnailReviewQueue: Promise<unknown> = Promise.resolve();
    async function worker() {
      while (pending.length) {
        if (!(await waitWhilePaused())) return;
        for (let index = pending.length - 1; index >= 0; index--)
          if (deletedDraftIds.current.has(pending[index].id))
            pending.splice(index, 1);
        if (!pending.length) return;
        const availableIndex = pending.findIndex(
          (item) => !pausedDraftIdsRef.current.has(item.id),
        );
        if (availableIndex < 0) {
          await new Promise((resolve) => setTimeout(resolve, 250));
          continue;
        }
        const [seed] = pending.splice(availableIndex, 1);
        updateDraft(seed.id, (item) => ({ ...item, status: 'generating', failureKind: undefined, failureMessage: undefined }));
        try {
          const designReference = await masterReferenceFile(seed);
          const laceMethodGuide = Number(seed.clientBuild?.split('.')[1])>=ORIGINAL_ONLY_MASTER_REVISION ? undefined : await prepareLaceMethodGuide(seed);
          const plan = await withManualPartEvidence(planDesignImages('master', seed.originals, undefined, undefined, 'left_outer', undefined, designReference, undefined, laceMethodGuide),seed.originalPartMap,seed.originals.find(p=>p.viewId==='left_outer')?.file,undefined,undefined,seed.designHypothesis?.concreteSurfacePlan?.partExecution);
          let image = await callDesignApiWithGeometry(
            {
              ...plan.fields,
              mode: 'master',
              concreteSurfaceVersion:seed.designHypothesis?.concreteSurfacePlan?'concrete-v1':'',
              clientBuild: seed.clientBuild || '', referenceInputPolicy: seed.referenceInputPolicy || '',...newMasterSourceFields(seed),
              laceMaterialSelections: JSON.stringify(seed.laceMaterialSelections || []),
          materialDirective: seed.materialDirective || '',
          originalComponentPlan: JSON.stringify(seed.designHypothesis?.originalComponentPlan || null),
          ...logoPlanRequestFields(seed),
          ...positionPlanRequestFields(seed),
              theme: seed.generationTheme || seed.name,
          styleDirective: draftStyleDirective(seed),
          designSurfaceSelection: JSON.stringify(seed.designSurfaceIds || initialDesignSurfaceIds),
          logoTreatment: seed.logoTreatment || 'original',
              laceTreatment: seed.laceTreatment || 'original',
              laceAttachment: JSON.stringify(seed.laceAttachment || null),
              laceDesignNeed: JSON.stringify(seed.laceDesignNeed || null),
              laceEntityPlan: JSON.stringify(seed.laceEntityPlan || null),
              dna: runtimeDesignDna(seed.dna, freshLibrary),
              angle: '左鞋外侧主图',
              targetView: 'left_outer',
              nonce: `${seed.nonce}-${creativeNonce()}`,
              avoid: '',
            },
            plan.files,
          );
          try {
            let signature = await exactImageSignature(image);
            let exactRepeated = imageSignatures.current.has(signature);
            if (exactRepeated) {
              reportDesignProgress({ theme: seed.name }, '检测到完全相同的图片，正在重新生成一次。');
              try {
                const replacementImage = await callDesignApiWithGeometry(
                  {
                    ...plan.fields,
                    mode: 'master',
                    concreteSurfaceVersion:seed.designHypothesis?.concreteSurfacePlan?'concrete-v1':'',
              clientBuild: seed.clientBuild || '', referenceInputPolicy: seed.referenceInputPolicy || '',...newMasterSourceFields(seed),
                    laceMaterialSelections: JSON.stringify(seed.laceMaterialSelections || []),
          materialDirective: seed.materialDirective || '',
          originalComponentPlan: JSON.stringify(seed.designHypothesis?.originalComponentPlan || null),
          ...logoPlanRequestFields(seed),
          ...positionPlanRequestFields(seed),
                    theme: seed.generationTheme || seed.name,
                    styleDirective: draftStyleDirective(seed),
                    designSurfaceSelection: JSON.stringify(seed.designSurfaceIds || initialDesignSurfaceIds),
                    logoTreatment: seed.logoTreatment || 'original',
                    laceTreatment: seed.laceTreatment || 'original',
              laceAttachment: JSON.stringify(seed.laceAttachment || null),
              laceDesignNeed: JSON.stringify(seed.laceDesignNeed || null),
              laceEntityPlan: JSON.stringify(seed.laceEntityPlan || null),
                    dna: runtimeDesignDna(seed.dna, freshLibrary),
                    angle: '左鞋外侧主图',
                    targetView: 'left_outer',
                    nonce: `${seed.nonce}-exact-duplicate-${creativeNonce()}`,
                    avoid: 'EXACT IMAGE DUPLICATE: return a new realization of the assigned complete genome while keeping every physical boundary and material rule.',
                  },
                  plan.files,
                );
                image = replacementImage;
                signature = await exactImageSignature(replacementImage);
                exactRepeated = imageSignatures.current.has(signature);
              } catch {
                reportDesignProgress({ theme: seed.name }, '完全重复图片的单次重生未返回，已保留当前成图，避免整款丢失。');
              }
            }
            imageSignatures.current.add(signature);
            if (exactRepeated)
              reportDesignProgress({ theme: seed.name }, '单次重生后仍是完全相同图片，已展示供人工判断。');
          } catch {
            reportDesignProgress({ theme: seed.name }, '成图已直接展示；浏览器未能完成完全重复检查。');
          }
          const review = thumbnailReviewQueue.then(async () => {
            let thumbnailReview: Draft['thumbnailReview'] = { status: 'unchecked' };
            const original = seed.originals.find(photo => photo.viewId === 'left_outer')?.file;
            if (!original) return thumbnailReview;
            let currentSignature: DesignChangeSignature | undefined;
            try { currentSignature = await thumbnailChangeSignature(original, image); } catch { /* preserve the image when local review cannot run */ }
            if (!currentSignature) return thumbnailReview;
            const closest = () => acceptedThumbnails
              .map(item => ({ ...item, score: designChangeSimilarity(currentSignature!, item.signature) }))
              .sort((left, right) => right.score - left.score)[0];
            const match = closest();
            if (match && isRepeatedThumbnailComposition(currentSignature, match.signature)) {
              thumbnailReview = { status: 'similar', matchedName: match.name };
              reportDesignProgress({ theme: seed.name }, `与“${match.name}”缩略图构图仍接近，已标记为待人工审稿，不能仅凭换色视作独立方案。`);
            } else thumbnailReview = { status: 'distinct' };
            acceptedThumbnails.push({ name: seed.name, signature: currentSignature });
            return thumbnailReview;
          });
          thumbnailReviewQueue = review.catch(() => undefined);
          const thumbnailReview = await review;
          const regionImageReview=Number((seed.clientBuild||'').replace('V4.',''))>=135&&seed.originalPartMap?await reviewSelectedRegionImage(seed.originals.find(p=>p.viewId==='left_outer')!.file,image,seed.originalPartMap):undefined;
          if(regionImageReview?.regions.some(r=>r.status==='no-visible-change'))outcomes.regionWarnings++;
          if (
            deletedDraftIds.current.has(seed.id) ||
            runStateRef.current === 'ended'
          )
            continue;
          await updateDraftDurably(seed.id, (item) => {
            const views = [...item.views],
              viewStatus = [...item.viewStatus];
            views[0] = image;
            viewStatus[0] = 'ready';
        const boundaryChecks: BoundaryCheck[] = Array(5).fill('pending');
            return {
              ...item,
              imageUrl: image,
              thumbnailReview,
              regionImageReview,
              views,
              viewStatus,
              boundaryChecks,
              status: 'ready',
              failureKind: undefined,
              failureMessage: undefined,
            };
          });
          void recordDiversityUsage([
            { dimension: 'primary-style', key: seed.primaryStyle },
            ...(seed.supportingStyles || []).map(key => ({ dimension: 'supporting-style', key })),
            { dimension: 'style-combination', key: seed.primaryStyle ? styleCombinationKey(seed.primaryStyle, seed.supportingStyles || []) : undefined },
            { dimension: 'color-source', key: seed.colorSourceKey },
            { dimension: 'color-family', key: seed.colorFamilyKey },
            { dimension: 'color-relation', key: seed.colorRelationKey },
            { dimension: 'composition', key: seed.compositionKey?.split('::')[0] },
            { dimension: 'reference', key: seed.referenceKey },
          ]);
          outcomes.completed++;
        } catch (error) {
          const text = error instanceof Error ? error.message : '生成失败';
          const failureKind = classifyGenerationFailure(text);
          const recoveryAttempts = transientRecoveryAttempts.get(seed.id) || 0;
          if (
            !(error instanceof RelayGenerationError) &&
            (failureKind === 'service_busy' || failureKind === 'connection') &&
            recoveryAttempts < 1 &&
            runStateRef.current !== 'ended' &&
            !deletedDraftIds.current.has(seed.id)
          ) {
            transientRecoveryAttempts.set(seed.id, recoveryAttempts + 1);
            noteRelayPressure(503);
            pending.push(seed);
            updateDraft(seed.id, (item) => ({ ...item, status: 'waiting', failureKind: undefined, failureMessage: undefined }));
            setMessage(`“${seed.name}”遇到图片服务临时失败，已自动放回队列错峰续跑一次。`);
            continue;
          }
          setMessage(text);
          updateDraft(seed.id, (item) => ({ ...item, status: 'error', failureKind, failureMessage: text }));
          outcomes.failed++;
          if (/密钥|API key|配置/.test(text)) return;
        }
      }
    }
    const workers = Math.min(2, pending.length);
    await Promise.all(Array.from({ length: workers }, () => worker()));
    if(!stillCurrent())return;
    const unfinishedIds = new Set(pending.map((item) => item.id));
    if (unfinishedIds.size) {
      outcomes.failed += unfinishedIds.size;
      replaceDrafts((current) =>
        current.map((item) =>
          unfinishedIds.has(item.id) ? { ...item, status: 'error' } : item,
        ),
      );
    }
    generationStarted.current = false;
    if (runStateRef.current !== 'ended') {
      setWorkflowState('idle');
      setMessage(generationKind === 'independent'
        ? outcomes.failed
          ? `独立设计已完成 ${outcomes.completed}/3 款，失败稿可在设计稿中单独点击“重试”。`
          : '3 款独立设计已生成完成，不影响批次自动生成设置。'
        : outcomes.failed
          ? `本批已完成 ${outcomes.completed}/${count} 款，${outcomes.failed} 款可单独点击“重试”。`
          : outcomes.regionWarnings?`本批已返回 ${outcomes.completed}/${count} 款；${outcomes.regionWarnings} 款有选区未见明确变化，已标记为疑似未落实，请先核对。`:`本批 ${outcomes.completed}/${count} 款主图已全部生成完成；五视图将在你选中满意主图并主动生成时开始。`,
      );
    }
  }

  async function ensureViews(draft: Draft) {
    if (fiveViewRuns.current.has(draft.id)) return;
    fiveViewRuns.current.add(draft.id);setViewTaskCount(fiveViewRuns.current.size);
    const owned = new Set<number>();
    try { await ensureViewsUnlocked(draft, owned); }
    finally {
      updateDraft(draft.id, item => ({ ...item, viewStatus: settleViewRun(item.viewStatus, owned) }));
      fiveViewRuns.current.delete(draft.id);setViewTaskCount(fiveViewRuns.current.size);
    }
  }

  async function ensureViewsUnlocked(draft: Draft, owned: Set<number>) {
    const current = draftsRef.current.find(item => item.id === draft.id);
    if (!current) return;
    draft = current;
    if (!draft.imageUrl) return;
    if (!draft.originals || !validOriginalSet(draft.originals)) {
      setMessage(fiveViewOriginalsNotice(draft.originals||[])+' 请在左侧上传后点击“补充本款五视图原图”，已有主图仍保留。');
      return;
    }
    const upgraded = await upgradeFiveViewDraft(draft);
    if (!upgraded) {
      setMessage('该早期旧稿无法确认第二张是左内侧还是右外侧，不能强行迁移；请为这款鞋重新提供正确的左内侧原图。');
      return;
    }
    draft = upgraded;
    const boundOriginals = draft.originals;
    const masterImageUrl = draft.imageUrl;
    if (!boundOriginals || !masterImageUrl) return;
    const lockedOriginals: OriginalPhoto<File>[] = boundOriginals;
    if (draft.boundaryChecks?.[0] === 'failed') { setMessage('左外侧已标记细节不一致，请先返修或重新核对；不会把它继续传播到其他角度。'); return; }
    const needsLeftInner = leftInnerNeedsRendering(draft.dna);
    const policy = draftInnerPolicy(draft);
    const shouldRenderLeftInner = (policy !== 'none' && needsLeftInner) || hasLaceTransfer(draft);
    const sourceKey = innerSourceKey(await exactImageSignature(masterImageUrl), policy, masterRevisionOf(draft));
    const innerReady = readyInnerDesign({ image: draft.views[1], status: draft.viewStatus[1], sourceKey: draft.innerDesignSourceKey }, sourceKey);
    const sourceSnapshot = { master: masterImageUrl, policy, revision: masterRevisionOf(draft) };
    function sourcesCurrent(inner?: string) {
      const current = draftsRef.current.find(item => item.id === draft.id);
      return current && viewSourcesStillCurrent({ ...sourceSnapshot, inner }, { master: current.imageUrl, policy: draftInnerPolicy(current), inner: current.views[1], innerStatus: current.viewStatus[1], masterStatus: current.viewStatus[0], revision: masterRevisionOf(current) });
    }
    if (!sourcesCurrent()) return;
    const providedIds = new Set(lockedOriginals.map(photo => photo.viewId));
    const missing = [1, 4, 2, 3].filter(
      (index) => providedIds.has(finishedViews[index].originalId) && draft.viewStatus[index] !== 'generating' && (
        !draft.views[index]
        || draft.viewStatus[index] === 'error'
        || !innerReady
      ),
    );
    if (!missing.length) return;
    const masterFile = await dataUrlToFile(
      masterImageUrl,
      `${draft.id}-master.png`,
    );
    async function generateView(index: number, designedInnerFile?: File, innerSnapshot?: string) {
      if (!(await waitForDraft(draft.id)) || !sourcesCurrent(innerSnapshot)) return false;
      if (index >= 2) {
        const latest = draftsRef.current.find(item => item.id === draft.id);
        const blocked = latest ? await upstreamOriginalDetailGate(latest, () => draftsRef.current.find(item => item.id === latest.id)) : '设计稿已不存在';
        if (blocked) { setMessage(`${blocked}，已暂停后跟、45°和俯视。请修复明确失败的来源图后继续；已有草稿仍可下载。`); return false; }
      }
      if (!sourcesCurrent(innerSnapshot)) return false;
      const target = finishedViews[index].id;
      const plan = planDesignImages(
        'view',
        lockedOriginals,
        masterFile,
        undefined,
        target,
        ['pair_heels', 'pair_45', 'pair_top'].includes(target) ? designedInnerFile : undefined,
      );
      owned.add(index);
      updateDraft(draft.id, (item) => {
        const state = [...item.viewStatus];
        state[index] = 'generating';
        const viewFailureMessages = [...(item.viewFailureMessages || [])];
        viewFailureMessages[index] = undefined;
        return { ...item, viewStatus: state, viewFailureMessages, innerDesignSourceKey: index === 1 ? undefined : item.innerDesignSourceKey };
      });
      try {
        const image = await callDesignApiWithGeometry(
          {
            ...plan.fields,
            mode: 'view',
            clientBuild: Number((draft.clientBuild || '').replace('V4.', '')) >= 119 ? draft.clientBuild || '' : '',
            protectedBoundaryVersion:'R4',
            theme: draft.generationTheme || draft.name,
            styleDirective: '',
            dna: '',
            innerDesignMode: draftInnerPolicy(draft),
            ...viewMasterDesignFields(draft),
            angle: draftViewLabels(draft.viewVersion)[index],
            targetView: target,
            nonce: `${draft.nonce}-${target}-${creativeNonce()}`,
          },
          plan.files,
        );
        if (!(await waitForDraft(draft.id)) || !sourcesCurrent(innerSnapshot)) return false;
        if (index >= 2) { const latest = draftsRef.current.find(item => item.id === draft.id); if (!latest || await upstreamOriginalDetailGate(latest, () => draftsRef.current.find(item => item.id === latest.id))) { setMessage('上游原鞋细节核对已失效，未采用这张在途结果。'); return false; } }
        if (!sourcesCurrent(innerSnapshot)) return false;
        await updateDraftDurably(draft.id, (item) => {
          const views = [...item.views], state = [...item.viewStatus];
          views[index] = image;
          state[index] = 'ready';
          const boundaryChecks = resetBoundaryChecks(item.boundaryChecks, index);
          return { ...item, views, viewStatus: state, leftInnerMode: index === 1 ? 'generated' : item.leftInnerMode, innerDesignSourceKey: index === 1 ? sourceKey : item.innerDesignSourceKey, boundaryChecks };
        });
        owned.delete(index);
        return true;
      } catch (error) {
        if (!sourcesCurrent(innerSnapshot)) return false;
        const failure = error instanceof Error ? error.message : '五视角生成失败';
        setMessage(`${finishedViews[index].label}：${failure}`);
        updateDraft(draft.id, (item) => {
          const state = [...item.viewStatus];
          state[index] = 'error';
          const viewFailureMessages = [...(item.viewFailureMessages || [])];
          viewFailureMessages[index] = failure;
          return { ...item, viewStatus: state, viewFailureMessages };
        });
        owned.delete(index);
        return false;
      }
    }
    if (missing.includes(1)) {
      // Any changed or failed medial state invalidates every dependent image.
      await updateDraftDurably(draft.id, item => ({ ...item,
        views: item.views.map((image, index) => index >= 2 ? undefined : image),
        viewStatus: item.viewStatus.map((status, index) => index >= 2 ? 'waiting' : status),
        boundaryChecks: (item.boundaryChecks || Array(5).fill('pending')).map((check, index) => index >= 1 ? 'pending' : check),
        innerDesignSourceKey: undefined,
      }));
      if (!shouldRenderLeftInner) {
        const original = lockedOriginals.find(photo => photo.viewId === 'left_inner')?.file;
        if (!original) return;
        const image = await fileToDataUrl(original);
        if (!sourcesCurrent()) return;
        await updateDraftDurably(draft.id, item => {
          const views = [...item.views], viewStatus = [...item.viewStatus];
          views[1] = image; viewStatus[1] = 'ready';
          return { ...item, views, viewStatus, leftInnerMode: 'original', innerDesignSourceKey: sourceKey };
        });
      } else {
        setMessage(`“${draft.name}”正在先确定左内侧设计；后续角度将统一读取这张有效定稿。`);
        if (!await generateView(1)) {
          const failed = draftsRef.current.find(item => item.id === draft.id)?.viewFailureMessages?.[1];
          setMessage(failed ? `左内侧生成失败：${failed}；后跟、45°和俯视已暂停。` : '左内侧定稿未完成，已暂停后跟、45°和俯视图；旧图不会作为设计来源。');
          return;
        }
      }
    }
    const latestDraft = draftsRef.current.find(item => item.id === draft.id);
    const innerImage = readyInnerDesign({ image: latestDraft?.views[1], status: latestDraft?.viewStatus[1], sourceKey: latestDraft?.innerDesignSourceKey }, sourceKey);
    const reviewBlocked = latestDraft ? await upstreamOriginalDetailGate(latestDraft, () => draftsRef.current.find(item => item.id === latestDraft.id)) : '设计稿已不存在';
    if (reviewBlocked) {
      setMessage(`${reviewBlocked}。已保留左内侧结果并暂停其余角度；修复明确失败的来源图后可继续。`);
      return;
    }
    const designedInnerFile = innerImage
      ? await dataUrlToFile(innerImage, `${draft.id}-designed-left-inner.png`)
      : undefined;
    if (!designedInnerFile || !sourcesCurrent(innerImage)) {
      setMessage('缺少与当前母版一致且已完成的左内侧定稿，已暂停后跟、45°和俯视图。');
      return;
    }
    const viewQueue = missing.filter(index => index !== 1);
    let localRelaySerial = false;
    try {
      const savedRelay = JSON.parse(localStorage.getItem('soleform-relay') || '{}') as { baseUrl?: string; apiKey?: string };
      localRelaySerial = Boolean(savedRelay.baseUrl && savedRelay.apiKey);
    } catch { /* invalid relay settings are handled by callDesignApi */ }
    const viewWorkers = Math.min(viewQueue.length, localRelaySerial ? 1 : 2);
    if (viewWorkers > 0)
      setMessage(`“${draft.name}”的左内侧状态已确定；其余角度${viewWorkers === 2 ? '最多两张同时生成' : '按单张顺序生成'}。`);
    async function viewWorker() {
      while (viewQueue.length) {
        const index = viewQueue.shift();
        if (index == null) return;
        await generateView(index, designedInnerFile, innerImage);
      }
    }
    await Promise.all(Array.from({ length: viewWorkers }, () => viewWorker()));
  }
  function selectDraft(id: string) {
    setActiveId(id);
    setPicks([]);
  }
  function toggleMaterial(id: string) {
    setSelectedMaterials((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    );
  }
  function applyManualPartMap(next:ManualPartMap|undefined){
    setOriginalPartMap(designScopeChoice(originalPartMap).flow==='scope-choice-v4138'?changeDesignScope(originalPartMap,'drawn',next):next);
    if(!next?.parts.length)return;
    try{const selected=manualPartSelection(next);if(selected.materials.length)setSelectedMaterials(selected.materials);setSelectedDesignSurfaces(old=>[...selected.surfaces,...old.filter(id=>id==='logo'||id==='laces')]);}catch{/* The picker retains the part; generation reports its material conflict. */}
  }
  function toggleDesignSurfaceGroup(surfaceIds: readonly DesignSurfaceId[]) {
    setSelectedDesignSurfaces((current) => {
      const selected = surfaceIds.every(id => current.includes(id));
      return selected
        ? current.filter(id => !surfaceIds.includes(id))
        : defaultDesignSurfaceIds.filter(id => current.includes(id) || surfaceIds.includes(id));
    });
  }
  function addMaterial() {
    const name = materialName.trim(),
      examples = materialExamples.trim(),
      traits = materialTraits.trim(),
      designLogic = materialLogic.trim();
    if (!name || !examples || !traits || !designLogic) {
      setMessage('请完整填写材质名称、常见材料、视觉特点和设计规则。');
      return;
    }
    const next = [
      ...materialCatalog,
      {
        id: `custom-${crypto.randomUUID()}`,
        name,
        examples,
        traits,
        designLogic,
      },
    ];
    setMaterialCatalog(next);
    localStorage.setItem('walking-planet-materials', JSON.stringify(next));
    setMaterialName('');
    setMaterialExamples('');
    setMaterialTraits('');
    setMaterialLogic('');
    setMaterialDialog(false);
    setMessage(`已新增材质“${name}”，可立即用于设计生成。`);
  }
  function deleteMaterial(id: string) {
    const target = materialCatalog.find((item) => item.id === id);
    const next = materialCatalog.filter((item) => item.id !== id);
    setMaterialCatalog(next);
    setSelectedMaterials((current) => current.filter((item) => item !== id));
    localStorage.setItem('walking-planet-materials', JSON.stringify(next));
    setMessage(target ? `已删除材质“${target.name}”。` : '材质已删除。');
  }
  function deleteDraft(id: string) {
    deletedDraftIds.current.add(id);
    setDraftPaused(id, false);
    replaceDrafts((current) => current.filter((item) => item.id !== id));
    if (activeId === id) setActiveId('');
    setPicks([]);
    setMessage('该设计稿已单独删除，其他任务继续生成。');
  }
  function deleteFinishedViews(indices: number[] = picks) {
    if (!d) return;
    const selected = [...new Set(indices)].filter(index =>
      index > 0
      && index < finishedViews.length
      && availableViewIndexes.includes(index)
      && Boolean(d.views[index])
      && d.viewStatus[index] !== 'generating',
    );
    if (!selected.length) {
      setMessage('请选择需要删除的错误衍生角度；左外侧主设计会一直保留。');
      return;
    }
    const cascade = selected.includes(1)
      ? [...new Set([...selected, 2, 3, 4])].filter(index => availableViewIndexes.includes(index))
      : selected;
    updateDraft(d.id, (item) => {
      const views = [...item.views];
      const state = [...item.viewStatus];
      const boundaryChecks = [...(item.boundaryChecks || Array(5).fill('pending'))];
      cascade.forEach(index => {
        views[index] = undefined;
        state[index] = 'waiting';
        boundaryChecks[index] = 'pending';
      });
      return { ...item, views, viewStatus: state, boundaryChecks, leftInnerMode: selected.includes(1) ? undefined : item.leftInnerMode };
    });
    setPicks(cascade);
    setMessage(selected.includes(1)
      ? '左内侧定格主稿已删除；依赖它的后跟、45°和俯视图也已清除，避免继续保留不一致结果。可直接重新生成。'
      : `已只删除 ${selected.length} 个错误角度；左右侧定格主稿及其他成品图保持不变。当前角度仍为选中状态，可直接重新生成。`);
  }
  function toggle(index: number) {
    setPicks((current) =>
      current.includes(index)
        ? current.filter((item) => item !== index)
        : [...current, index],
    );
  }
  async function openOriginalDetailReview(draft: Draft, index: number) {
    setDetailReviewBusy(true);
    try {
      const binding = await draftDetailReviewBinding(draft, index);
      const current = draftsRef.current.find(item => item.id === draft.id);
      if (!current || current.views[index] !== draft.views[index] || current.imageUrl !== draft.imageUrl || current.views[1] !== draft.views[1] || draftInnerPolicy(current) !== draftInnerPolicy(draft) || current.viewStatus[index] !== 'ready') { setMessage('图片或来源已变化，请重新打开细节核对。'); return; }
      const original = current.originals?.find(photo => photo.viewId === finishedViews[index].id)?.file;
      if (!original || original !== draft.originals?.find(photo => photo.viewId === finishedViews[index].id)?.file) return;
      setDetailReview({ draftId: draft.id, index, label: `${draft.name} · ${finishedViews[index].label}`, original, result: current.views[index]!, binding, previous: current.originalDetailReviews?.[index] });
    } catch (error) { setMessage(error instanceof Error ? error.message : '无法打开细节核对。'); }
    finally { setDetailReviewBusy(false); }
  }
  async function saveOriginalDetailReview(review: OriginalDetailReview) {
    if (!detailReview) return;
    const captured = detailReview;
    const current = draftsRef.current.find(item => item.id === captured.draftId);
    if (!current) return;
    try {
      const binding = await draftDetailReviewBinding(current, captured.index);
      const latest = draftsRef.current.find(item => item.id === captured.draftId);
      if (JSON.stringify(binding) !== JSON.stringify(captured.binding) || !latest || latest.views[captured.index] !== current.views[captured.index] || latest.imageUrl !== current.imageUrl || latest.views[1] !== current.views[1] || draftInnerPolicy(latest) !== draftInnerPolicy(current) || latest.viewStatus[captured.index] !== 'ready' || latest.originals !== current.originals) { setMessage('原图、结果或设计来源已变化，本次核对未保存；请重新打开。'); setDetailReview(null); return; }
      const verdict = reviewDisposition(review, binding);
      await updateDraftDurably(current.id, item => {
        const reviews = [...(item.originalDetailReviews || [])]; reviews[captured.index] = review;
        const checks = [...(item.boundaryChecks || Array(5).fill('pending'))]; checks[captured.index] = verdict === 'matched' ? 'passed' : verdict === 'failed' ? 'failed' : 'pending';
        return { ...item, originalDetailReviews: reviews, boundaryChecks: checks };
      });
      setDetailReview(null);
      const repairInstruction = verdict === 'failed' && captured.index > 0 ? reviewRepairInstruction(review, finishedViews[captured.index].label) : '';
      if (repairInstruction) {
        setMessage(`“${finishedViews[captured.index].label}”核对不一致，正在按本角度原鞋与两侧已确认设计直接返修；完成后须重新核对。`);
        void revise([captured.index], repairInstruction, current, 'card');
      } else setMessage(verdict === 'matched' ? '该张原鞋细节已人工核对；五视图生成无需等待手动确认，结果仍为概念效果图。' : captured.index === 0 && verdict === 'failed' ? '左外侧主设计图存在问题；请在设计稿阶段调整主图，再生成五视图。' : '问题已保存，未作为合格来源；无法判断的细节不会自动返修。');
    } catch (error) { setMessage(error instanceof Error ? error.message : '核对未保存，请重试。'); }
  }
  async function downloadAndClearCurrentPage(resume?:PendingPageLeftExport) {
    const explain=(text:string)=>{setMessage(text);setPageExportNotice(text);};
    if(pageExportBusy.current)return;
    if(generationStarted.current||fiveViewRuns.current.size||['running','paused'].includes(runStateRef.current)||uploadBusyRef.current||recoveryImportBusy){explain('请先完成或结束正在进行的任务，再下载并清理当前页。');return;}
    if(!recoveryLoaded.current||recoveryWriteAccount.current!==account.id){explain('本机设计尚未安全读取，暂不清理图片。');return;}
    const currentSnapshots=capturePageLeftImages(history.items);
    if(resume&&(resume.accountId!==account.id||JSON.stringify(resume.snapshots)!==JSON.stringify(currentSnapshots))){pageExportPending.current=null;setPageExportFolder('');explain('当前页或账号已变化，请重新选择保存文件夹。网页图片未清理。');return;}
    const snapshots=resume?.snapshots||currentSnapshots;
    if(!snapshots.length){explain('当前页没有可下载的左外侧图片。');return;}
    const picker=(window as unknown as DirectoryPickerWindow).showDirectoryPicker;
    if(!resume&&!picker){explain('当前浏览器不支持选择文件夹并确认写入，请在支持文件夹保存的桌面浏览器打开网站；网页图片未删除。');return;}
    let stage=resume?'取得文件夹写入授权':'选择保存文件夹';
    if(!resume){pageExportPending.current=null;setPageExportFolder('');}
    pageExportBusy.current=true;setPageExportNotice(resume?'请在浏览器中允许写入所选文件夹…':'请选择保存文件夹…');setPageExportProgress(resume?'正在取得写入授权…':'请选择保存文件夹…');
    try{
      // Selecting a directory and consenting to writes are separate operations.
      // A resumed permission request starts in this new button click gesture.
      const root=resume?.root||await picker!.call(window,{mode:'read',id:'walking-planet-left-outer'});
      stage='核对文件夹写入权限';
      const permission=resume&&root.requestPermission?await root.requestPermission({mode:'readwrite'}):root.queryPermission?await root.queryPermission({mode:'readwrite'}):'granted';
      if(permission!=='granted'){
        pageExportPending.current={root,snapshots,accountId:account.id};setPageExportFolder(root.name);
        explain(`已选择“${root.name}”，尚未取得写入授权。请点击“允许写入并保存本页 ${snapshots.length} 款”，再在浏览器中允许写入；随后会创建时间文件夹并按设计名称保存。网页图片未清理。`);return;
      }
      pageExportPending.current=null;setPageExportFolder('');
      const label=leftExportFolderName();
      setPageExportNotice('已选择文件夹，正在准备保存…');
      stage='保存当前页图片';
      const saved=await savePageLeftImages(root,snapshots,label,(done,total)=>setPageExportProgress(`已保存并核对 ${done}/${total} 张原图…`),undefined,{onStage:text=>{setPageExportProgress(text);setPageExportNotice(text);}});
      stage='保存完成后更新网页记录';
      setPageExportProgress('图片已保存，正在清理网页留存…');
      if(recoverySaveTimer.current){clearTimeout(recoverySaveTimer.current);recoverySaveTimer.current=null;}
      await recoveryWriteChain.current;
      // Rebase if another completed local operation changed metadata during the file writes.
      for(;;){
        if(!recoveryLoaded.current||recoveryWriteAccount.current!==account.id)throw Error('账号或工作区已变化，未继续清理；已下载文件保留。');
        const before=draftsRef.current,cleared=clearSavedPageLeftImages(before,saved.receipts,saved.folderName,new Date().toISOString());
        const workspace=recoverySnapshot(cleared.drafts);
        // This transaction throws on failure, unlike best-effort background autosave.
        await writeWorkspace(account.id,workspace,{purgeImageUrls:cleared.purgeImageUrls});
        if(draftsRef.current!==before)continue;
        draftsRef.current=cleared.drafts;latestRecovery.current=workspace;setDrafts(cleared.drafts);
        if(d&&cleared.removed.includes(d.id))setPicks(current=>current.filter(index=>index!==0));
        const resultMessage=(`已保存 ${saved.total} 张左外侧原图到“${root.name}/${saved.folderName}”，并清理 ${cleared.removed.length} 款对应的网页图片。其他视图与设计资料保留。${cleared.retained.length?'有 '+cleared.retained.length+' 款在下载期间更新，保留当前图片。':''}`);explain(resultMessage);
        break;
      }
    }catch(error){
      const cause=error as {name?:string;message?:string};
      const detail=`${cause?.name||'Error'}：${cause?.message||String(error)}`;
      const resultMessage=stage==='选择保存文件夹'
        ? `未取得保存文件夹（${detail}）。关闭选择器、浏览器拒绝目录或授权未完成都可能导致此结果；尚未创建时间文件夹，网页图片未清理。请选普通子文件夹并完成浏览器授权。`
        : `${stage}失败：${detail}；未完成清理的网页图片保持，已写入的文件保留。`;
      explain(resultMessage);
    }finally{
      pageExportBusy.current=false;setPageExportProgress('');
      if(recoveryLoaded.current&&recoveryWriteAccount.current===account.id)void queueRecoveryWrite(recoverySnapshot(draftsRef.current));
    }
  }

  function downloadView(index: number) {
    if (!d?.views[index]) return;
    const link = document.createElement('a');
    link.download = `${safeDesignName(d.name)}-${draftViewLabels(d?.viewVersion)[index]}.png`;
    link.href = d.views[index]!;
    link.click();
    setMessage(`已下载“${d.name}”的${draftViewLabels(d.viewVersion)[index]}，${hasRecordedDetailReview(d, index) && d.boundaryChecks?.[index] === 'passed' ? '有人工核对记录的概念效果图，非生产级' : '未放行草稿，原鞋细节尚未确认一致'}。`);
  }
  async function downloadSelectedViews() {
    if (!d) return;
    const selected = [...new Set(picks)]
      .filter((index) => index >= 0 && index < d.views.length && Boolean(d.views[index]));
    if (!selected.length) {
      setMessage('请先勾选一张或多张已生成的概念图或草稿。');
      return;
    }
    if (selected.length === 1) {
      downloadView(selected[0]);
      return;
    }
    try {
      const folder = safeDesignName(d.name),
        files: Record<string, Uint8Array> = {};
      await Promise.all(
        selected.map(async (index) => {
          const response = await fetch(d.views[index]!);
          if (!response.ok) throw new Error('图片读取失败');
          files[
            `${folder}/${String(index + 1).padStart(2, '0')}-${draftViewLabels(d?.viewVersion)[index]}.png`
          ] = new Uint8Array(await response.arrayBuffer());
        }),
      );
      const reviewManifest = await Promise.all(selected.map(async index => {
        try {
          const binding = await draftDetailReviewBinding(d, index);
          return { view: finishedViews[index].id, label: draftViewLabels(d.viewVersion)[index], grade: 'concept', review: reviewDisposition(d.originalDetailReviews?.[index], binding), binding, humanRecord: d.originalDetailReviews?.[index] || null };
        } catch { return { view: finishedViews[index].id, grade: 'concept', review: 'not_checked', reason: '原图或结果未能完成绑定核验' }; }
      }));
      files[`${folder}/原鞋细节核对状态.json`] = new TextEncoder().encode(JSON.stringify({ deliveryGrade: 'concept', productionReleased: false, generatedAt: new Date().toISOString(), views: reviewManifest }, null, 2));
      const archive = zipSync(files, { level: 0 });
      const blob = new Blob(
        [
          archive.buffer.slice(
            archive.byteOffset,
            archive.byteOffset + archive.byteLength,
          ) as ArrayBuffer,
        ],
        { type: 'application/zip' },
      );
      const link = document.createElement('a');
      link.download = `${folder}-已选${selected.length}张.zip`;
      link.href = URL.createObjectURL(blob);
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
      setMessage(`“${d.name}”已下载所选 ${selected.length} 张概念图／草稿及核对状态记录，均非生产级；未选图片未包含。`);
    } catch {
      setMessage('所选图片打包失败，可使用每张图片下方的“下载此图”。');
    }
  }

  async function saveCurrentToLibrary() {
    if (!d?.imageUrl || librarySaving) return;
    setLibrarySaving(true);
    setMessage(`正在将“${d.name}”沉淀为历史设计 DNA…`);
    try {
      const imageFile = await dataUrlToFile(
        d.imageUrl,
        `${safeDesignName(d.name)}-主图.png`,
      );
      const assetData = new FormData();
      assetData.append('file', imageFile);
      const upload = await fetch('/api/library/assets', {
        method: 'POST',
        body: assetData,
      });
      const asset = (await upload.json()) as { key?: string; error?: string };
      if (!upload.ok || !asset.key)
        throw new Error(asset.error || '设计主图保存失败');
      const response = await fetch('/api/library', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          name: d.name,
          category: 'historical',
          sourceType: 'generated_design',
          status: 'draft',
          summary: d.dna,
          emotion: [],
          palette: d.designDna?.colors.map(c => `${c.name} ${c.percent}%`) || [],
          composition: d.designDna?.expression || '沿原鞋外侧裁片重新映射',
          designDna: d.designDna ? { ...d.designDna, tier: 'daily', production: d.productionPlan ? d.productionPlan.regions.map(r => `${r.region}：${r.method} ${r.check}`).join('；') + '；待制作评估 / 试样；颜料适配、附着与耐折未验证。' : d.designDna.production, season: '生成候选 / 待验证', sourceNote: `本工作台生成候选；来源 DNA：${d.sourceDnaIds?.join(' / ') || '未记录'}`, evidence: '生成参数记录，不代表图片实测结果，尚未确认制作与销售。', commercialEvidence: '生成候选，未验证制作、销售或转化率。', commercialTags: ['生成候选', '待制作验证', '待销售验证'] } : undefined,
          techniques: ['颜色重组', '喷色', '手绘'],
          cultureElements: [],
          materialFit: ['按原鞋材质响应'],
          creativeRisk: 0.55,
          trendScore: 0,
          imageKey: asset.key,
          observedAt: new Date().toISOString().slice(0, 10),
        }),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error || '历史 DNA 保存失败');
      await loadLibrary();
      setMessage(`“${d.name}”已保存为待采用历史 DNA，审核启用后才参与后续设计。`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '加入设计库失败');
    } finally {
      setLibrarySaving(false);
    }
  }
  function renameActive(name: string) {
    if (d) {
      manualNamePendingRef.current.set(d.id, name);
      updateDraft(d.id, (item) => ({ ...item, generationTheme: item.generationTheme || item.name, name }));
    }
  }

  function suggestActiveName() {
    const current = draftsRef.current.find(item => item.id === d?.id);
    if (!current || !recoveryLoaded.current || nameHistoryAccountRef.current !== account.id) return;
    const history = normalizeNameHistory(designNameHistoryRef.current);
    const used = new Set([
      ...(history.status === 'compatible' ? history.history.names : []),
      ...nameReservationsRef.current, ...draftsRef.current.map(item => item.name),
      ...libraryEntries.filter(item => item.category === 'historical').map(item => item.name),
    ]);
    const palette = designNameColours(current.paletteContract);
    const layers = current.designHypothesis?.layers || [];
    const name = buildDistinctDesignName({
      displaySeed:globalThis.crypto.randomUUID(),
      poeticRoots: [], serial: current.batch * 100 + used.size,
      mainColor: palette[0], paletteColors: palette,
      colorName: current.paletteContract?.name,
      colorRelation: colorRelationFamilies.find(item => item.key === current.colorRelationKey)?.name,
      motifs: executedDesignNameMotifs(layers),
      visualForm: layers.filter(layer => layer.medium === 'surface' && layer.role === 'primary').map(layer => layer.formKey || '').join(' ') || current.visualFormKey || current.visualFormName,
      style: current.primaryStyle || current.designStyle,
      positiveTheme: (current.designHypothesis?.semanticCues || []).map(cue => cue.meaning).join('；'),
    }, used, () => 0);
    if (!name) { setMessage('适合这款设计的新名称暂时用完了，可以直接输入喜欢的名字。'); return; }
    recordDesignNames([current.name, name]);
    void updateDraftDurably(current.id, item => ({ ...item, generationTheme: item.generationTheme || item.name, name }));
    setMessage(`名称已换为“${name}”，设计图片保持不变。`);
  }

  async function revise(
    indices: number[] = picks,
    instructionOverride: string = prompt,
    targetDraft: Draft | undefined = d,
    promptSource: 'sidebar' | 'card' | 'independent' = 'sidebar',
  ) {
    if (!targetDraft) return;
    targetDraft = draftsRef.current.find(item => item.id === targetDraft!.id);
    if (!targetDraft) return;
    if (fiveViewRuns.current.has(targetDraft.id)) {
      setMessage('这款设计仍有生成或返修正在进行，请完成后再修改，避免新旧来源混用。');
      if(instructionOverride===RESTORE_TONGUE_COLLAR_PROMPT&&getProtectedRestoreNotice(targetDraft.id)?.status!=='working')reportProtectedRestore(targetDraft.id,'error','本款还有生成或返修任务在进行，尚未提交恢复；完成后可再点一键恢复。');
      return;
    }
    const restoring=instructionOverride===RESTORE_TONGUE_COLLAR_PROMPT;
    if(restoring){
      reportProtectedRestore(targetDraft.id,'working','正在读取本款原鞋与当前设计…','preparing',true);
      if(pausedDraftIdsRef.current.has(targetDraft.id))setDraftPaused(targetDraft.id,false);
      if(runStateRef.current==='paused'&&!generationStarted.current&&!fiveViewRuns.current.size)setWorkflowState('idle');
    }
    if (runStateRef.current === 'ended') setWorkflowState('idle');
    const id = targetDraft.id;
    const owned = new Set<number>();
    fiveViewRuns.current.add(id);setViewTaskCount(fiveViewRuns.current.size);
    try { await reviseUnlocked(indices, instructionOverride, targetDraft, promptSource, owned); }
    catch(error){const text=error instanceof Error?error.message:'本次恢复未完成，当前设计保留。';setMessage(text);if(restoring)reportProtectedRestore(id,'error',text);}
    finally {
      updateDraft(id, item => ({ ...item, viewStatus: settleViewRun(item.viewStatus, owned) }));
      fiveViewRuns.current.delete(id);setViewTaskCount(fiveViewRuns.current.size);
    }
  }

  async function reviseUnlocked(indices: number[], instructionOverride: string, targetDraft: Draft | undefined, promptSource: 'sidebar' | 'card' | 'independent', owned: Set<number>) {
    const rawInstruction = instructionOverride.trim();
    const instruction = buildRevisionInstruction(rawInstruction);
    const requested = [...new Set(indices)].filter(index => index >= 0 && index < finishedViews.length);
    const selected = requested.includes(0) ? [0] : requested.includes(1) ? [1] : requested;
    const protectedAreaRestore = instructionOverride === RESTORE_TONGUE_COLLAR_PROMPT;
    if (!targetDraft || !instruction || !selected.length) return;
    if(protectedAreaRestore&&(selected.length!==1||selected[0]!==0)){setMessage('锁定区恢复只用于当前左外侧。');reportProtectedRestore(targetDraft.id,'error','锁定区恢复只用于当前左外侧，未提交图片服务。');return;}
    const upgraded = protectedAreaRestore ? targetDraft : await upgradeFiveViewDraft(targetDraft);
    if (!protectedAreaRestore&&(!upgraded || !upgraded.originals || !validOriginalSet(upgraded.originals)&&!(selected.length===1&&selected[0]===0&&validMasterOriginalSet(upgraded.originals)))) {
      setMessage('该旧稿没有可确认的左内侧原图，无法安全升级；旧图仍可下载。');
      return;
    }
    if(!upgraded)return;
    targetDraft = upgraded;
    const lockedOriginals = protectedAreaRestore ? protectedRestoreOriginal(upgraded.originals) : upgraded.originals!;
    if(protectedAreaRestore){
      const current=targetDraft.imageUrl||targetDraft.views[0];if(!current)throw new Error('本款没有可恢复的设计主图，未调用图片服务。');
      targetDraft={...targetDraft,imageUrl:current,views:[current,...targetDraft.views.slice(1)],viewStatus:[targetDraft.viewStatus[0]||'ready',...targetDraft.viewStatus.slice(1)]};
    }
    if (selected.some(index => !targetDraft.views[index] || targetDraft.viewStatus[index] === 'generating')) {
      setMessage('请选择已经生成完成的照片返修；不能用外侧主图冒充尚未生成的其他角度。');
      if(protectedAreaRestore)reportProtectedRestore(targetDraft.id,'error','当前主图仍有图片任务在进行，完成后才能恢复；当前设计保持。');
      return;
    }
    updateDraft(targetDraft.id, (item) => {
      const state = [...item.viewStatus];
      selected.forEach((index) => {
        owned.add(index);
        state[index] = 'generating';
      });
      const failures=[...(item.viewFailureMessages||[])];if(protectedAreaRestore)failures[0]=undefined;
      return { ...item, viewStatus: state,...protectedAreaRestore?{viewFailureMessages:failures}:{} };
    });
    setMessage(protectedAreaRestore
      ? '正在恢复规定保护部件的原鞋颜色，保持设计轮廓和纹理，无需选择区域。'
      : `GPT 正在原位返修 ${selected.length} 张图片，参考本款原鞋与主稿。`);
    const workingViews = [...targetDraft.views];
    let failed = 0;
    let sourcesChanged = false;
    let completed = 0;
    let outerMasterChanged = false;
    let innerMasterChanged = false;
    let unchanged=0;
    let restoredPartNames:string[]=[];
    const revisionErrors:string[]=[];
    for (const index of selected) {
      const source = workingViews[index];
      if (!source) continue;
      const expected = { master: workingViews[0] || targetDraft.imageUrl, inner: workingViews[1], target: source, policy: draftInnerPolicy(targetDraft), revision: masterRevisionOf(targetDraft) };
      function sourcesCurrent() {
        const current = draftsRef.current.find(item => item.id === targetDraft!.id);
        return current && revisionSourcesStillCurrent(index, expected, { master: current.imageUrl||(protectedAreaRestore?current.views[0]:undefined), inner: current.views[1], target: current.views[index]||(protectedAreaRestore?current.imageUrl:undefined), policy: draftInnerPolicy(current), masterStatus: current.viewStatus[0], innerStatus: current.viewStatus[1], revision: masterRevisionOf(current) });
      }
      if(protectedAreaRestore&&runStateRef.current==='paused')reportProtectedRestore(targetDraft.id,'working','当前批次已暂停；恢复会在继续后发送，尚未调用图片服务。','preparing');
      if (!(await waitForDraft(targetDraft.id)) || !sourcesCurrent()) { sourcesChanged = true; break; }
      try {
        const revisionMode = protectedAreaRestore ? 'restore_protected' as const : 'modify' as const;
        const restoreSource=protectedAreaRestore?protectedRestoreBase(source,targetDraft.revisionHistory,rawInstruction):source;
        const restoreOriginal=protectedAreaRestore?lockedOriginals.find(photo=>photo.viewId==='left_outer')!.file:undefined;
        const restoreBoard=restoreOriginal?await prepareMeasuredProtectedRestore(restoreSource,restoreOriginal):undefined;
        const designFile = restoreBoard||await dataUrlToFile(source, `${targetDraft.id}-${index}.png`);
        const masterFile = protectedAreaRestore ? undefined : await dataUrlToFile(workingViews[0] || targetDraft.imageUrl!, `${targetDraft.id}-master.png`);
        const targetView = finishedViews[index].id;
        const pairTarget = ['pair_heels', 'pair_45', 'pair_top'].includes(targetView);
        if (pairTarget && !readyInnerDesign({image: workingViews[1], status: targetDraft.viewStatus[1], sourceKey: targetDraft.innerDesignSourceKey}, innerSourceKey(await exactImageSignature(workingViews[0] || targetDraft.imageUrl!), draftInnerPolicy(targetDraft), masterRevisionOf(targetDraft)))) throw new Error('后跟、45°和俯视返修缺少当前左内侧定稿；请先生成或恢复左内侧，再返修该视图。');
        const revisedInnerSourceKey = index === 1 ? innerSourceKey(await exactImageSignature(workingViews[0] || targetDraft.imageUrl!), draftInnerPolicy(targetDraft), masterRevisionOf(targetDraft)) : undefined;
        const innerFile = pairTarget && workingViews[1] ? await dataUrlToFile(workingViews[1], `${targetDraft.id}-left-inner-final.png`) : undefined;
        const plan = planDesignImages(revisionMode, lockedOriginals, masterFile, designFile, targetView, innerFile);
        if (!(await waitForDraft(targetDraft.id)) || !sourcesCurrent()) { sourcesChanged = true; break; }
        if(protectedAreaRestore)reportProtectedRestore(targetDraft.id,'working','正在定位原鞋和当前稿的保护部件…','waiting');
        const generated = await callDesignApiWithGeometry(
          {
            ...plan.fields,
            mode: revisionMode,
            ...(protectedAreaRestore?{draftId:targetDraft.id}:{revisionIntent:rawInstruction}),
            clientBuild:protectedAreaRestore?'V4.154':'V4.153',
            ...(protectedAreaRestore?{}:revisionMaterialRequestFields(targetDraft,targetView,await detailEvidenceHash(lockedOriginals.find(p=>p.viewId===targetView)!.file),await detailEvidenceHash(lockedOriginals.find(p=>p.viewId==='left_outer')!.file))),
            ...(restoreBoard?{protectedRestoreFormat:ORIGINAL_PART_RESTORE_FORMAT}:{}),
            theme: targetDraft.generationTheme || targetDraft.name,
            styleDirective: '',
            dna: '',
            angle: draftViewLabels(targetDraft.viewVersion)[index],
            targetView,
            innerDesignMode: draftInnerPolicy(targetDraft),
            instruction,
          },
          plan.files,
        );
        if (!(await waitForDraft(targetDraft.id)) || !sourcesCurrent()) { sourcesChanged = true; break; }
        if(protectedAreaRestore){
          // Save the actual response before attempting color transfer; never lose the evidence on rejection.
          await updateDraftDurably(targetDraft.id,item=>({...item,protectedRestoreAttempt:{imageUrl:generated,sourceImage:restoreSource,sourceRevision:expected.revision,format:ORIGINAL_PART_RESTORE_FORMAT,createdAt:new Date().toISOString(),status:'returned'}}));
          if(!sourcesCurrent()){sourcesChanged=true;break;}
          reportProtectedRestore(targetDraft.id,'working','正在逐件核对定位并从原鞋取色…','applying');
        }
        const restore=restoreOriginal?await compositeMeasuredProtectedRestore(restoreSource,restoreOriginal,generated):undefined;
        const image=restore?.image||generated;
        restoredPartNames=restore?.parts.filter(part=>part.changed).map(part=>part.name)||[];
        if (!(await waitForDraft(targetDraft.id)) || !sourcesCurrent()) { sourcesChanged = true; break; }
        if(protectedAreaRestore&&image===source){
          unchanged++;completed++;updateDraft(targetDraft.id,item=>{const state=[...item.viewStatus];state[0]='ready';return {...item,viewStatus:state,protectedRestoreAttempt:item.protectedRestoreAttempt?{...item.protectedRestoreAttempt,status:'unchanged'}:undefined};});owned.delete(index);continue;
        }
        workingViews[index] = image;
        if (index === 0) outerMasterChanged = true;
        if (index === 1) innerMasterChanged = true;
        await updateDraftDurably(targetDraft.id, (item) => {
          const views = [...item.views],
            state = [...item.viewStatus];
          views[index] = image;
          state[index] = 'ready';
          if (index <= 1) for (let dependent = index + 1; dependent < finishedViews.length; dependent++) { views[dependent] = undefined; state[dependent] = 'waiting'; }
          const boundaryChecks = resetBoundaryChecks(item.boundaryChecks, index);
          const revisionHistory = index === 0 && item.imageUrl && item.imageUrl !== image
            ? [...(item.revisionHistory || []), { imageUrl: item.imageUrl, instruction: rawInstruction, createdAt: new Date().toISOString(), ...(protectedAreaRestore?{restoreVersion:'V4.154'}:{}), laceEdited: item.laceEdited, revised: hasRevisedMaster(item), revisionDesignSurfaceIds: item.revisionDesignSurfaceIds, revisionScopeStatus: item.revisionScopeStatus }].slice(-5)
            : item.revisionHistory;
          return {
            ...item,
            ...(protectedAreaRestore&&item.protectedRestoreAttempt?{protectedRestoreAttempt:{...item.protectedRestoreAttempt,status:'applied' as const}}:{}),
            ...(index === 0 ? protectedAreaRestore?{revised:true}:revisionSurfaceState(item, rawInstruction) : {}),
            imageUrl: index === 0 ? image : item.imageUrl,
            thumbnailReview: index === 0 ? undefined : item.thumbnailReview,
            masterRevision: index === 0 ? masterRevisionOf(item) + 1 : item.masterRevision,
            innerDesignSourceKey: index === 0 ? undefined : index === 1 ? revisedInnerSourceKey : item.innerDesignSourceKey,
            views,
            viewStatus: state,
            boundaryChecks,
            revisionHistory,
            productionPlan: index === 0 && !protectedAreaRestore && instructionChangesLacing(rawInstruction) && item.productionPlan
              ? { ...item.productionPlan, evidence: '鞋带已经局部修改：以下为修改前制作预案，须按当前主图重新核对鞋带数量、完整路径、孔位和工艺；不能按旧方案直接施工。' } : item.productionPlan,
            laceEdited: index === 0 && !protectedAreaRestore && instructionChangesLacing(rawInstruction) ? true : item.laceEdited,
            leftInnerMode: index === 0 ? undefined : index === 1 ? 'generated' : item.leftInnerMode,
            status: 'ready',
          };
        });
        owned.delete(index);
        completed++;
      } catch (error) {
        if (!(await waitForDraft(targetDraft.id)) || !sourcesCurrent()) { sourcesChanged = true; break; }
        failed++;
        const failure=error instanceof Error ? error.message : '修改失败';revisionErrors.push(failure);setMessage(failure);
        if(protectedAreaRestore)reportProtectedRestore(targetDraft.id,'error',failure,'applying');
        updateDraft(targetDraft.id, (item) => {
          const state = [...item.viewStatus];
          state[index] = protectedAreaRestore ? targetDraft!.viewStatus[0] : 'error';
          const failures=[...(item.viewFailureMessages||[])];if(protectedAreaRestore)failures[0]=failure;
          return { ...item, viewStatus: state,...protectedAreaRestore?{viewFailureMessages:failures,protectedRestoreAttempt:item.protectedRestoreAttempt?{...item.protectedRestoreAttempt,status:'rejected' as const,reason:failure}:undefined}:{} };
        });
        owned.delete(index);
      }
    }
    if (outerMasterChanged || innerMasterChanged) {
      await updateDraftDurably(targetDraft.id, (item) => {
        const views = [...item.views], state = [...item.viewStatus];
        const boundaryChecks = [...(item.boundaryChecks || Array(5).fill('pending'))];
        const firstDependent = outerMasterChanged ? 1 : 2;
        for (let index = firstDependent; index < finishedViews.length; index++) {
          views[index] = undefined;
          state[index] = 'waiting';
          boundaryChecks[index] = 'pending';
        }
        return { ...item, views, viewStatus: state, boundaryChecks, leftInnerMode: outerMasterChanged ? undefined : item.leftInnerMode, innerDesignSourceKey: outerMasterChanged ? undefined : item.innerDesignSourceKey };
      });
    }
    if (!failed && !sourcesChanged) {
      if (promptSource === 'sidebar') setPrompt('');
      else if (promptSource === 'card') setDraftRevisionPrompts((current) => ({ ...current, [targetDraft.id]: '' }));
      setPicks([]);
    }
    if(protectedAreaRestore){
      const text=sourcesChanged?'处理期间当前主图或暂停状态发生变化，本次结果未采用，当前设计保留。':failed?revisionErrors.join('。'):unchanged?'已定位部件没有产生原色变化，保留当前图和已有视图。':restoredPartNames.length?`已从本款原鞋取色并更新：${restoredPartNames.join('、')}。请放大核对实际边界和遮挡处。`:'已回到可核对的当前主图，请放大核对保护件。';
      reportProtectedRestore(targetDraft.id,sourcesChanged||failed?'error':unchanged?'unchanged':'done',text,'applying');setMessage(text);return;
    }
    setMessage(sourcesChanged
      ? `已完成 ${completed} 张返修；母版、内侧或当前图片已改变，旧来源结果已丢弃，其余角度可重新选择。`
      : failed
      ? `${selected.length - failed}/${selected.length} 张修改完成，${failed} 张失败；失败位置仍保留修改前图片和修改要求，可重试。`
      : outerMasterChanged
        ? '左外侧主稿已原位更新；左内侧、后跟、45°和俯视图已清除，需按新主稿重新生成。'
        : innerMasterChanged
          ? '左内侧定格主稿已原位更新；后跟、45°和俯视图已清除，需按新的左右侧状态重新生成。'
          : '所选图片已在原位置更新并替换修改前图片，没有新增设计稿；请放大人工检查。');
  }

  async function restorePreviousMasterRevision(targetDraft: Draft | undefined = d) {
    targetDraft = targetDraft && draftsRef.current.find(item => item.id === targetDraft!.id);
    if (targetDraft && fiveViewRuns.current.has(targetDraft.id)) { setMessage('本款仍在生成或返修，完成后才能撤销，避免母版来源混用。'); return; }
    const snapshot = targetDraft?.revisionHistory?.[targetDraft.revisionHistory.length - 1];
    if (!targetDraft || !snapshot) {
      setMessage('这款设计还没有可恢复的上一版主图。');
      return;
    }
    if (targetDraft.viewStatus[0] === 'generating') {
      setMessage('当前主图仍在生成，完成后才能恢复上一版。');
      return;
    }
    const views = [...targetDraft.views];
    const viewStatus = [...targetDraft.viewStatus];
    views[0] = snapshot.imageUrl;
    viewStatus[0] = 'ready';
    for (let index = 1; index < finishedViews.length; index++) {
      views[index] = undefined;
      viewStatus[index] = 'waiting';
    }
    const boundaryChecks: BoundaryCheck[] = Array(5).fill('pending');
    await updateDraftDurably(targetDraft.id, (item) => ({
      ...item,
      imageUrl: snapshot.imageUrl,
      thumbnailReview: undefined,
      masterRevision: masterRevisionOf(item) + 1,
      revised: snapshot.revised ?? (item.revisionHistory || []).length > 1,
      revisionDesignSurfaceIds: snapshot.revisionDesignSurfaceIds,
      revisionScopeStatus: snapshot.revisionScopeStatus,
      innerDesignSourceKey: undefined,
      laceEdited: snapshot.laceEdited,
      views,
      viewStatus,
      boundaryChecks,
      revisionHistory: (item.revisionHistory || []).slice(0, -1),
      leftInnerMode: undefined,
      status: 'ready',
    }));
    setActiveId(targetDraft.id);
    setMessage(`“${targetDraft.name}”已恢复到上一次修改前的主图；旧五视图已清除，请按需要重新生成。`);
  }

  async function regenerateViews(indices: number[] = picks) {
    if (!d || fiveViewRuns.current.has(d.id)) return;
    if (runStateRef.current === 'ended') setWorkflowState('idle');
    const id = d.id;
    fiveViewRuns.current.add(id);setViewTaskCount(fiveViewRuns.current.size);
    const owned = new Set<number>();
    try { await regenerateViewsUnlocked(indices, owned); }
    finally {
      updateDraft(id, item => ({ ...item, viewStatus: settleViewRun(item.viewStatus, owned) }));
      fiveViewRuns.current.delete(id);setViewTaskCount(fiveViewRuns.current.size);
    }
  }

  async function regenerateViewsUnlocked(indices: number[], owned: Set<number>) {
    const draft = draftsRef.current.find(item => item.id === d?.id);
    if (!draft?.imageUrl) return;
    if (serviceReady !== true) {
      setMessage('请先完成本设备的中转站配置，再重新生成成品视图。');
      return;
    }
    if (!isCurrentDraft(draft.viewVersion)) {
      const upgraded = await upgradeFiveViewDraft(draft);
      if (!upgraded) {
        setMessage('该早期旧稿无法确认左内侧原图，不能强行迁移；已有图片仍可下载。');
        return;
      }
      await ensureViewsUnlocked(upgraded, owned);
      return;
    }
    if (!draft.originals || !validOriginalSet(draft.originals)) {
      setMessage('该稿缺少完整的原鞋角度记录，不能重新生成；已有图片仍可下载。');
      return;
    }
    if (draft.boundaryChecks?.[0] === 'failed') { setMessage('左外侧已标记细节不一致，请先返修或重新核对；不会继续重生其他角度。'); return; }
    const originalIds = new Set(draft.originals.map(photo => photo.viewId));
    const requested = [...new Set(indices)].filter(index =>
      index > 0
      && index < finishedViews.length
      && originalIds.has(finishedViews[index].originalId)
      && draft.viewStatus[index] !== 'generating',
    );
    const policy = draftInnerPolicy(draft);
    const sourceKey = innerSourceKey(await exactImageSignature(draft.imageUrl), policy, masterRevisionOf(draft));
    const currentInner = readyInnerDesign({ image: draft.views[1], status: draft.viewStatus[1], sourceKey: draft.innerDesignSourceKey }, sourceKey);
    const sourceSnapshot = { master: draft.imageUrl, policy, revision: masterRevisionOf(draft) };
    function sourcesCurrent(inner?: string) {
      const current = draftsRef.current.find(item => item.id === draft!.id);
      return current && viewSourcesStillCurrent({ ...sourceSnapshot, inner }, { master: current.imageUrl, policy: draftInnerPolicy(current), inner: current.views[1], innerStatus: current.viewStatus[1], masterStatus: current.viewStatus[0], revision: masterRevisionOf(current) });
    }
    if (!sourcesCurrent()) return;
    const needsInnerFirst = requested.some(index => [2, 3, 4].includes(index)) && !currentInner;
    if (needsInnerFirst && draft.viewStatus[1] === 'generating') {
      setMessage('左内侧定格主稿仍在生成，请等待它完成后再生成后跟、45°或俯视图。');
      return;
    }
    const selected = [...new Set([
      ...(needsInnerFirst ? [1] : []), ...requested,
      ...(requested.includes(1) ? [2, 3, 4].filter(index => originalIds.has(finishedViews[index].originalId)) : []),
    ])]
      .sort((left, right) => (left === 1 ? -1 : right === 1 ? 1 : left - right));
    if (!selected.length) {
      setMessage('请选择左内侧、后跟、45°或俯视图；左内侧即使生成失败或已删除也可以直接重试。');
      return;
    }
    const masterFile = await dataUrlToFile(draft.imageUrl, `${draft.id}-master.png`);
    updateDraft(draft.id, (item) => {
      const views = [...item.views];
      const state = [...item.viewStatus];
      const boundaryChecks = [...(item.boundaryChecks || Array(5).fill('pending'))];
      if (selected.includes(1)) for (const index of [2, 3, 4]) if (!selected.includes(index)) {
        views[index] = undefined;
        state[index] = 'waiting';
        boundaryChecks[index] = 'pending';
      }
      selected.forEach(index => { owned.add(index); state[index] = 'generating'; });
      const viewFailureMessages = [...(item.viewFailureMessages || [])];
      selected.forEach(index => { viewFailureMessages[index] = undefined; });
      return { ...item, views, viewStatus: state, viewFailureMessages, boundaryChecks, leftInnerMode: selected.includes(1) ? undefined : item.leftInnerMode, innerDesignSourceKey: selected.includes(1) ? undefined : item.innerDesignSourceKey };
    });
    setMessage(`正在重新生成 ${selected.length} 个相关角度；若重生左内侧，会自动更新依赖它的后跟、45°和俯视。慢速模型最长等待 15 分钟。`);
    const failedIndices: number[] = [];
    let completed = 0;
    let sourcesChanged = false;
    let reviewPaused = false;
    const originalInnerFile = draft.originals.find(photo => photo.viewId === 'left_inner')?.file;
    let innerImage = selected.includes(1) ? undefined : currentInner;
    let designedInnerFile = innerImage ? await dataUrlToFile(innerImage, `${draft.id}-designed-left-inner.png`) : undefined;
    for (const index of selected) {
      const target = finishedViews[index].id;
      const innerSnapshot = index === 1 ? undefined : innerImage;
      if (!(await waitForDraft(draft.id)) || !sourcesCurrent(innerSnapshot)) { sourcesChanged = true; break; }
      if (index >= 2) {
        const latest = draftsRef.current.find(item => item.id === draft!.id);
        const blocked = latest ? await upstreamOriginalDetailGate(latest, () => draftsRef.current.find(item => item.id === latest.id)) : '设计稿已不存在';
        if (blocked) { reviewPaused = true; setMessage(`${blocked}；请先修复明确失败的来源图，再继续所选角度。`); break; }
      }
      if (['pair_heels', 'pair_45', 'pair_top'].includes(target) && !designedInnerFile) {
        failedIndices.push(index);
        updateDraft(draft.id, (item) => {
          const state = [...item.viewStatus];
          state[index] = 'error';
          const viewFailureMessages = [...(item.viewFailureMessages || [])];
          viewFailureMessages[index] = '缺少当前有效左内侧定稿';
          return { ...item, viewStatus: state, viewFailureMessages };
        });
        setMessage('缺少当前有效左内侧定稿，已停止后跟、45°与俯视图。');
        continue;
      }
      const plan = planDesignImages('view', draft.originals, masterFile, undefined, target, ['pair_heels', 'pair_45', 'pair_top'].includes(target) ? designedInnerFile : undefined);
      try {
        const image = index === 1 && policy === 'none' && !hasLaceTransfer(draft) && originalInnerFile
          ? await fileToDataUrl(originalInnerFile)
          : await callDesignApiWithGeometry(
          {
            ...plan.fields,
            mode: 'view',
            clientBuild: Number((draft.clientBuild || '').replace('V4.', '')) >= 119 ? draft.clientBuild || '' : '',
            protectedBoundaryVersion:'R4',
            theme: draft.generationTheme || draft.name,
            styleDirective: '',
            dna: '',
            innerDesignMode: draftInnerPolicy(draft),
            ...viewMasterDesignFields(draft),
            angle: draftViewLabels(draft.viewVersion)[index],
            targetView: target,
            nonce: `${draft.nonce}-regenerate-${target}-${creativeNonce()}`,
          },
          plan.files,
        );
        if (!(await waitForDraft(draft.id)) || !sourcesCurrent(innerSnapshot)) { sourcesChanged = true; break; }
        if (index >= 2) {
          const latest = draftsRef.current.find(item => item.id === draft!.id);
          if (!latest || await upstreamOriginalDetailGate(latest, () => draftsRef.current.find(item => item.id === latest.id))) { reviewPaused = true; setMessage('上游原鞋细节核对已失效，未采用这张在途结果。'); break; }
          if (!(await waitForDraft(draft.id)) || !sourcesCurrent(innerSnapshot)) { sourcesChanged = true; break; }
        }
        if (index === 1) {
          innerImage = image;
          designedInnerFile = await dataUrlToFile(image, `${draft.id}-designed-left-inner.png`);
        }
        if (!(await waitForDraft(draft.id)) || !sourcesCurrent(innerSnapshot)) { sourcesChanged = true; break; }
        await updateDraftDurably(draft.id, (item) => {
          const views = [...item.views], state = [...item.viewStatus];
          views[index] = image;
          state[index] = 'ready';
          return {
            ...item,
            views,
            viewStatus: state,
            leftInnerMode: index === 1 ? policy === 'none' && !hasLaceTransfer(draft) ? 'original' : 'generated' : item.leftInnerMode,
            innerDesignSourceKey: index === 1 ? sourceKey : item.innerDesignSourceKey,
            boundaryChecks: resetBoundaryChecks(item.boundaryChecks, index),
          };
        });
        owned.delete(index);
        completed++;
      } catch (error) {
        if (!(await waitForDraft(draft.id)) || !sourcesCurrent(innerSnapshot)) { sourcesChanged = true; break; }
        failedIndices.push(index);
        const failure = error instanceof Error ? error.message : '成品视图重新生成失败';
        updateDraft(draft.id, (item) => {
          const state = [...item.viewStatus];
          state[index] = 'error';
          const viewFailureMessages = [...(item.viewFailureMessages || [])];
          viewFailureMessages[index] = failure;
          return { ...item, viewStatus: state, viewFailureMessages };
        });
        owned.delete(index);
        setMessage(`${finishedViews[index].label}：${failure}`);
      }
    }
    if (reviewPaused) return;
    setPicks(failedIndices);
    setMessage(sourcesChanged
      ? `已完成 ${completed} 张；母版或内侧定稿发生变化，已丢弃旧来源的结果并停止后续角度。`
      : failedIndices.length
      ? `${completed}/${selected.length} 个相关角度已重新生成，${failedIndices.length} 个失败并已保留原图片，可再次重试。`
      : `${completed} 个相关角度已重新生成；其他角度保持不变，可按需检查细节。`);
  }
  function selectRelaySlot(slot: RelaySlot) {
    try {
      const state = readRelayProfiles(localStorage.getItem('soleform-relay'));
      const relay = state.profiles[slot] || emptyRelay();
      setRelaySlot(slot);
      setRelayBaseUrl(relay.baseUrl);
      setRelayApiKey(relay.apiKey);
      setRelayModel(relay.model);
      setShowKey(false);
      setSettingsError('');
    } catch { setSettingsError('无法读取已有配置，未覆盖原中转站。'); }
  }
  function saveRelaySettings() {
    const baseUrl = relayBaseUrl.trim().replace(/\/+$/, '');
    const apiKey = relayApiKey.trim();
    const model = relayModel.trim() || 'gpt-image-2';
    setSettingsError('');
    if (!baseUrl || !apiKey) {
      setSettingsError('请完整填写中转站 Base URL 和 API Key。');
      return;
    }
    try {
      const parsed = new URL(baseUrl);
      if (parsed.protocol !== 'https:' || !parsed.hostname) throw new Error('invalid');
    } catch {
      setSettingsError('Base URL 必须是完整的 HTTPS 地址，例如 https://example.com/v1。');
      return;
    }
    try {
      const state = readRelayProfiles(localStorage.getItem('soleform-relay'));
      state.profiles[relaySlot] = { ...state.profiles[relaySlot], baseUrl, apiKey, model };
      state.active = relaySlot;
      localStorage.setItem('soleform-relay', serializeRelayProfiles(state));
    } catch {
      setSettingsError('配置未保存，请检查浏览器存储。原配置未被清除。');
      return;
    }
    setRelayBaseUrl(baseUrl);
    setRelayApiKey(apiKey);
    setRelayModel(model);
    setActiveRelaySlot(relaySlot);
    setServiceReady(true);
    setSettingsDialog(false);
    setMessage(`${relaySlot === 'original' ? '原中转站' : '新中转站'}已保存并启用，后续请求使用此配置；尚未验证连接。`);
    generationStarted.current = false;
  }

  const pageExportBlock=pageLeftExportBlockReason({progress:pageExportProgress,generating:generationStarted.current,viewTasks:viewTaskCount,runState,importing:recoveryImportBusy,uploading:uploadBusy,available:capturePageLeftImages(history.items).length});
  const availableViewIndexes = providedViewIndexes(d);
  const expectedViewCount = availableViewIndexes.length;
  const completeViews = d ? availableViewIndexes.filter(index => Boolean(d.views[index])).length : 0;
  const regenerativePicks = d ? picks.filter(index => availableViewIndexes.includes(index) && index > 0 && d.viewStatus[index] !== 'generating') : [];
  const uploadedCount = uploads.filter((photo, index) => uploadedViewId(photo, index) === originalViews[index].id).length;
  const selectedDraftSettings = d && (
    <details className="sf4-workbench-disclosure sf4-selected-draft-settings">
      <summary>当前选中：{d.name || '待命名'} <small>{centerTab==='views'?'改名、恢复保护件':d.protectedRestoreAttempt&&d.protectedRestoreAttempt.status!=='applied'?'改名、查看恢复核对图':'改名'}</small></summary>
      <div className="sf4-name-editor">
        <label className="sf4-name">
          <span>最终设计名称</span>
          <input value={d.name} onChange={(event) => renameActive(event.target.value)} onBlur={() => { void queueRecoveryWrite(recoverySnapshot()); }} placeholder="输入喜欢的设计名称" />
        </label>
        <Button type="button" variant="outline" onClick={suggestActiveName}>换个名字</Button>
        <small>只换名称，图片保持不变；也可以直接编辑。</small>
      </div>
      {d.imageUrl && (centerTab==='views'||d.protectedRestoreAttempt&&d.protectedRestoreAttempt.status!=='applied') && (
        <section className="sf4-master-revision">
          <div>
            <b>当前外侧锁定区快速恢复</b>
            <span>只恢复本稿固定部件的原鞋颜色</span>
          </div>
          {centerTab==='views' && <>
            <Button variant="outline" disabled={d.viewStatus[0] === 'generating'} onClick={() => void revise([0], RESTORE_TONGUE_COLLAR_PROMPT,d,'independent')}>{d.viewStatus[0]==='generating'?'正在自动恢复…':'一键恢复锁定区'}</Button>
            <ProtectedRestoreStatus key={d.id} draftId={d.id} busy={d.viewStatus[0]==='generating'} failure={d.viewFailureMessages?.[0]}/>
          </>}
          {d.protectedRestoreAttempt&&d.protectedRestoreAttempt.status!=='applied'&&<div style={{marginTop:8}}><Button variant="outline" onClick={()=>setZoom({src:d.protectedRestoreAttempt!.imageUrl,label:`${d.name} · 保护件恢复核对图`})}>查看本次核对图</Button><a style={{marginLeft:10}} href={d.protectedRestoreAttempt.imageUrl} download={`${d.id}-恢复核对.png`}>下载核对图</a><small style={{display:'block'}}>{d.protectedRestoreAttempt.format===ORIGINAL_PART_RESTORE_FORMAT?'颜色标记仅表示部件位置，上半是当前稿，下半是原鞋。':'返回图仅供核对。'} 当前设计已保留。</small></div>}
          <small>{PROTECTED_RESTORE_RULE_TEXT}</small>
        </section>
      )}
    </details>
  );
  const renderOriginalSlot = (angle: string, index: number) => (
    <article
      className={uploads[index] ? 'filled' : ''}
      key={angle}
    >
      <input
        id={`shoe-angle-${index}`}
        hidden
        type="file"
        accept="image/*"
        disabled={uploadBusy}
        onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ''; void setUploadAt(index, file); }}
      />
      <button type="button" className="sf-photo-pick" disabled={uploadBusy} aria-label={`${uploads[index] ? '替换' : '上传'}${angle}照片`} onClick={() => document.getElementById(`shoe-angle-${index}`)?.click()}>{uploads[index] ? (
        <img src={uploads[index].url} alt={uploadedViewId(uploads[index], index) === 'right_outer' ? '旧版右外侧原图，尚未更换' : angle} />
      ) : (
        <FileImage />
      )}</button>
      <div className="sf-photo-info">
        <b>{index + 1}. {angle}</b>
        {uploads[index] && <span className="sf-photo-name" title={uploads[index].name}>{uploads[index].name}</span>}
        <small>{uploads[index] ? uploadedViewId(uploads[index], index) !== originalViews[index].id ? '旧版右外侧 · 请更换左内侧' : uploads[index].assignedBy === 'order' ? '按列表顺序放入 · 请核对' : uploads[index].assignedBy === 'name' ? '按文件名分配 · 请核对' : '已上传' : '尚未上传'}</small>
        <button type="button" disabled={uploadBusy} onClick={() => document.getElementById(`shoe-angle-${index}`)?.click()}>{uploads[index] ? '替换照片' : '单张上传'}</button>
      </div>
      {uploads[index] && (
        <button
          type="button"
          className="sf-remove-photo"
          aria-label={`删除${angle}照片`}
          title={`删除${angle}照片`}
          disabled={uploadBusy}
          onClick={(event) => {
            event.stopPropagation();
            remove(index);
          }}
        >
          <X />
        </button>
      )}
    </article>
  );
  return (
    <main className="sf4">
      <header>
        <button className="sf4-brand">
          <img src="/walking-planet-logo.png" alt="行走星球 Logo" />
          <strong>
            行走星球<small>鞋类定制设计工作台</small>
          </strong>
        </button>
        <div>
          <span>WALKING PLANET / DESIGN</span>
          <b>GPT 鞋款重构实验</b>
        </div>
        <p className={serviceReady ? '' : 'offline'}>
          <i />
          {serviceReady === null
            ? '检查生成服务'
            : serviceReady
              ? 'OpenAI 兼容中转已配置'
              : '中转服务待配置'}
        </p>
        <div className="sf4-account" title={`内部账号：${account.username}`}>
          <UserRoundCheck />
          <span>
            <b>{account.role === 'admin' ? '主管理员' : '设计账号'}</b>
            <small>{account.displayName || account.username} · @{account.username}</small>
          </span>
        </div>
        {isAdmin && (
          <Button className="sf4-user-button" variant="outline" onClick={() => setUserDialog(true)}>
            <Users />用户管理
          </Button>
        )}
        {isAdmin && (
          <Button
            className="sf4-library-button"
            variant="outline"
            onClick={() => setLibraryOpen(true)}
          >
            <Database />
            设计库 <span>{libraryEntries.length}</span>
          </Button>
        )}
        <a href="/inspiration" target="_blank" rel="noreferrer" className="sf4-library-button" style={{padding:"8px 12px",border:"1px solid #ccc",borderRadius:8}}>素材参考 V10</a>
        {isAdmin && (
          <Button
            className="sf4-log-button"
            variant="outline"
            onClick={() => setLogDialog(true)}
          >
            <BookOpen />
              开发日志 <span>{developmentLog[0]?.version}</span>
          </Button>
        )}
        <Button
          className="sf4-config-button"
          variant="outline"
          onClick={() => setSettingsDialog(true)}
        >
          <Settings2 />
          中转站设置
        </Button>
        <Button className="sf4-logout-button" variant="outline" onClick={() => void logoutInternalAccount()} title="退出内部账号">
          <LogOut />退出
        </Button>
      </header>
      <div className="sf4-layout" data-workspace-stage={centerTab}>
        <aside className="sf4-upload">
          <div className="sf4-panel-title sf-upload-intro">
            <span>01 · 原鞋照片</span>
            <h2>上传左外侧原鞋</h2>
            <p>一张左外侧即可生成主图。其他角度在下方补传。</p>
          </div>
          {uploadFeedback && <div className="sf-upload-feedback" role="status" aria-live="polite" data-error={Boolean(uploadFeedback.error)}>{uploadFeedback.text}</div>}
          <div className="sf4-slots sf-upload-slots" aria-busy={uploadBusy}>{renderOriginalSlot(uploadAngles[0],0)}</div>
          <details className="sf4-workbench-disclosure sf4-other-angles">
            <summary>补传其他角度或批量上传 <small>{uploadedCount}/5</small></summary>
          <div className="sf-batch-upload">
            <input id="shoe-batch-upload" type="file" accept="image/*" multiple hidden disabled={uploadBusy} onChange={event => { const files = Array.from(event.target.files || []); event.target.value = ''; void setUploadBatch(files); }} />
            <button type="button" disabled={uploadBusy} onClick={() => document.getElementById('shoe-batch-upload')?.click()}>{uploadBusy ? <LoaderCircle /> : <UploadCloud />}{uploadBusy ? '正在处理照片…' : '一次选择 4 或 5 张'}</button>
            <p>按角度文件名分配，上传后请核对。</p>
          </div>
            <div className="sf4-slots sf-upload-slots" aria-busy={uploadBusy}>
              {uploadAngles.slice(1).map((angle,index)=>renderOriginalSlot(angle,index+1))}
            </div>
          </details>
          {ready ? (
            <div className="sf4-success">
              <CheckCircle2 />
              <p>
                 <b>{uploadedCount}/5 已上传，可开始主设计</b>
                 <span>{validOriginalSet(uploads)?'已具备五视图所需原图角度':'其他角度可选稿后再补；缺失角度不补造'}</span>
              </p>
            </div>
          ) : (
            <div className="sf4-pending">
              <span>{uploadedCount}/5</span>
              <p>等待左外侧原鞋</p>
            </div>
          )}
        </aside>
        <section ref={workspacePanel} className="sf4-center" aria-label="设计工作台">
          <div className="sf4-page-workspace">
            <div className="sf4-workbench-controls">
              <nav className="sf4-page-navigation" aria-label="设计工作流程">
                <button
                  type="button"
                  className={centerTab === 'materials' ? 'active' : ''}
                  aria-current={centerTab === 'materials' ? 'step' : undefined}
                  onClick={() => setCenterTab('materials')}
                >
                  <span>02</span>
                  <b>设计设置</b>
                  <small>{displayMaterials.length ? `${displayMaterials.length}类材质 · ${displayPositionCount}个位置` : '等待选择'}</small>
                </button>
                <button
                  type="button"
                  className={centerTab === 'designs' ? 'active' : ''}
                  aria-current={centerTab === 'designs' ? 'step' : undefined}
                  onClick={() => setCenterTab('designs')}
                >
                  <span>03</span>
                  <b>设计稿</b>
                  <small>{drafts.length ? drafts.length + ' 款' : '生成与历史稿'}</small>
                </button>
                <button
                  type="button"
                  className={centerTab === 'views' ? 'active' : ''}
                  aria-current={centerTab === 'views' ? 'step' : undefined}
                  disabled={!d?.imageUrl}
                  onClick={() => setCenterTab('views')}
                >
                  <span>04</span>
                  <b>成品视图</b>
                  <small>{d?.imageUrl ? completeViews + '/' + expectedViewCount + ' 已生成' : '先选主图'}</small>
                </button>
              </nav>
            {centerTab === 'materials' && ready && (
              <div className="sf4-generation-bar">
                <div>
                  <strong>生成左外侧主图</strong>
                  <small>{displayPositionCount ? displayPositionCount + ' 个位置 · ' + displayMaterials.length + ' 类材质' : '选择鞋身部件，或设置独立 Logo／鞋带动作'}</small>
                </div>
                <div className="sf4-generate">
                  <span>数量</span>
                  <Select
                    value={String(amount)}
                    onValueChange={(value) => value && setAmount(Number(value))}
                  >
                    <SelectTrigger size="sm" aria-label="选择设计任务数量">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent
                      className="sf4-count-menu"
                      align="start"
                      alignItemWithTrigger={false}
                    >
                      {generationCounts.map((count) => (
                        <SelectItem className="sf4-count-item" value={String(count)} key={count}>
                          {count} 款
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button className="sf4-start" disabled={runState === 'running'} onClick={() => runState === 'paused' ? setCenterTab('designs') : void startDesign(amount)}>
                    <Play />{runState === 'running' ? '生成中' : runState === 'paused' ? '查看暂停的批次' : '生成 ' + amount + ' 款主图'}
                  </Button>
                </div>
              </div>
            )}
            </div>
            {centerTab !== 'materials' && (runState === 'running' || runState === 'paused' || viewTaskCount > 0) && (
              <div className="sf4-batch-actions" aria-label="当前批次">
                <b>{runState === 'paused' ? '当前批次已暂停' : '任务处理中'}</b>
                {runState === 'paused' && <Button className="sf4-start" onClick={() => void startDesign(amount)}><Play />继续全部</Button>}
                <Button
                  variant="outline"
                  disabled={(!drafts.length&&!generationStarted.current) || runState === 'paused' || runState==='idle'&&!generationStarted.current&&!viewTaskCount}
                  onClick={pauseDesign}
            >
                  <Pause />
                  暂停全部
                </Button>
                <Button
                  className="sf4-end"
                  variant="outline"
                  disabled={!drafts.length&&!generationStarted.current}
                  onClick={endDesign}
            >
                  <Square />
                  结束全部
                </Button>
              </div>
            )}
            {libraryReadWarning && <div className="sf4-auto" role="status"><ShieldCheck /><span>{libraryReadWarning}</span></div>}
            {centerTab === 'materials' && (
            <section className="sf4-page-content" aria-labelledby="materials-page-title">
              <div className="sf4-page-title">
                <div>
                  <h1 id="materials-page-title">范围与材质</h1>
                  <p>先选这款要改的部件和材质。颜色、参考、Logo 与鞋带可在下方按需设置。</p>
                </div>
                {isAdmin && (
                  <Button variant="outline" onClick={() => setMaterialDialog(true)}>
                    <Plus />新增材质
                  </Button>
                )}
              </div>
              {!ready ? (
                <div className="sf4-empty">
                  <i><Sparkles /></i>
                  <h2>上传左外侧原鞋后开始设置</h2>
                  <p>主设计不需要先凑齐其他角度；五视图在选定主稿后补充原图。</p>
                </div>
              ) : (
                <div className="sf4-materials">
                  {message && <div className="sf4-auto" role="status"><ShieldCheck /><span>{message}</span></div>}
                  <section className="sf4-surface-selector sf4-view-preferences" aria-labelledby="view-preferences-title">
                    <h2 id="view-preferences-title">左内侧与五视图</h2>
                    <label><input type="checkbox" checked={innerTreatment==='mirror_outer'} onChange={e=>setInnerTreatment(e.target.checked?'mirror_outer':'end_wrap_only')}/> 将左外侧设计适配到左内侧</label>
                    <p>{innerTreatment==='mirror_outer'?'保持左内侧原鞋结构与原标，适配外侧设计。':'左内侧中部保留原鞋，仅延续已到达鞋头和鞋跟的设计。'}</p>
                  </section>
                  <section className="sf4-surface-selector" aria-label="设计范围模式">
                    <b>选择设计部件</b>
                    <div className="sf4-scope-mode-options" role="group" aria-label="选择设计部件方式">
                      <button type="button" aria-pressed={!positionScopeMode} onClick={()=>setOriginalPartMap(changeDesignScope(originalPartMap,'drawn'))}>
                        按原鞋部件点选 {!positionScopeMode && <Check aria-hidden="true" />}
                      </button>
                      <button type="button" aria-pressed={positionScopeMode} onClick={()=>setOriginalPartMap(changeDesignScope(originalPartMap,'positions'))}>
                        按部件直接设计 {positionScopeMode && <Check aria-hidden="true" />}
                      </button>
                    </div>
                    <p>{positionScopeMode?'直接选实际部件和材质，同侧覆件与网面可以分别设计。':'在原图上点选并确认材质；漏掉的范围可以框选补充。'}</p>
                  </section>
                  {positionScopeMode?<PositionMaterialPicker value={originalPartMap} onChange={setOriginalPartMap}/>:<ManualShoePartPicker key={account.id} accountId={recoveryLoaded.current&&recoveryWriteAccount.current===account.id?account.id:undefined} learningHistory={{drafts,uploads,originalPartMap}} source={uploads.find(u=>u?.viewId==='left_outer')} value={activeManualPartMap(originalPartMap)} onChange={applyManualPartMap} hashSource={detailEvidenceHash} materials={selectedMaterials}/>}
                  {!positionScopeMode&&<details className="sf4-workbench-disclosure"><summary>整鞋材质预设</summary><div className="sf4-material-groups">
                    {materialGroupOrder.map(group => {
                      const entries = materialCatalog.flatMap((material, index) => {
                        const presentation = materialPresentation(material);
                        return presentation.group === group.id ? [{ material, index, presentation }] : [];
                      });
                      if (!entries.length) return null;
                      return <section className="sf4-material-group" key={group.id}>
                        <div className="sf4-material-group-head">
                          <b>{group.name}</b>
                          <span>{group.help}</span>
                        </div>
                        <div className="sf4-material-grid">
                          {entries.map(({ material, index, presentation }) => {
                            const selected = selectedMaterials.includes(material.id);
                            return (
                              <button
                                type="button"
                                className={selected ? 'selected' : ''}
                                aria-pressed={selected}
                                onClick={() => toggleMaterial(material.id)}
                                key={material.id}
                              >
                                <span>{String(index + 1).padStart(2, '0')}</span>
                                <div>
                                  <h3>{presentation.label}</h3>
                                  <p><strong>怎么看：</strong>{presentation.recognition}</p>
                                  <p className="sf4-material-action"><strong>能怎么做：</strong>{presentation.action}</p>
                                </div>
                                <i>{selected && <Check />}</i>
                                {isAdmin && <span
                                  className="sf4-material-delete"
                                  role="button"
                                  tabIndex={0}
                                  aria-label={`删除材质 ${material.name}`}
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    deleteMaterial(material.id);
                                  }}
                                  onKeyDown={(event) => {
                                    if (event.key === 'Enter' || event.key === ' ') {
                                      event.preventDefault();
                                      event.stopPropagation();
                                      deleteMaterial(material.id);
                                    }
                                  }}
                                >
                                  <Trash2 />
                                </span>}
                              </button>
                            );
                          })}
                        </div>
                      </section>;
                    })}
                  </div></details>}
                  <section className="sf4-surface-selector sf4-reference-settings" aria-labelledby="design-brief-title">
                    <h2 id="design-brief-title">设计要求与参考</h2>
                    <label className="sf4-surface-option"><b>本批设计要求（可选）</b><Textarea rows={2} value={referenceIntentText(openStyleIntentText(designIntent))} onChange={event=>setDesignIntent(replaceReferenceChoice(replaceOpenStyleIntentText(designIntent,event.target.value),referenceChoice(designIntent)))} placeholder="有明确要求再写，可留空。例如：漫画手绘，蓝色为主；保留原鞋带；内侧不设计。" /></label>
                    <p className="sf4-method-active"><b>当前参考</b> {selectedMethodLabel(designIntent)}</p>
                    <VisualReferencePicker intent={designIntent} onChange={setDesignIntent} />
                    <DesignDnaMethodPicker intent={designIntent} onChange={setDesignIntent} />
                  </section>
                  <details className="sf4-workbench-disclosure">
                    <summary>Logo 标注与改色 <small>{selectedDesignSurfaces.includes('logo') || hasMarkedLogo ? '已选参与' : '可选'}</small></summary>
                    <div className="sf4-surface-grid">
                      {designSurfaceGroups.filter(surface=>surface.surfaceIds.includes('logo')).map((surface, index) => {
                        const selected = surface.surfaceIds.every(id => selectedDesignSurfaces.includes(id));
                        return <button
                          type="button"
                          className={selected ? 'selected' : ''}
                          aria-pressed={selected}
                          disabled={manualPartMode && !surface.surfaceIds.includes('logo')}
                          onClick={() => toggleDesignSurfaceGroup(surface.surfaceIds)}
                          key={surface.id}
                        >
                          <span>{String(index + 1).padStart(2, '0')}</span>
                          <div><b>{surface.name}</b><p>{surface.help}</p></div>
                          <i>{selected && <Check />}</i>
                        </button>;
                      })}
                    </div>
                    <LogoReferencePicker source={uploads[0]} value={originalLogoPlan} onChange={setOriginalLogoPlan} hashSource={detailEvidenceHash} />
                  </details>
                  <details className="sf4-workbench-disclosure">
                    <summary>鞋带类型与处理 <small>{laceTreatmentLabels[laceTreatment]}</small></summary>
                    <div className="sf4-surface-option"><b>原鞋的鞋带类型</b><Select value={closureSystem} items={laceClosureOptions} onValueChange={value=>setClosureSystem(value as typeof closureSystem)}><SelectTrigger aria-label="原鞋的鞋带类型"><SelectValue /></SelectTrigger><SelectContent solid alignItemWithTrigger={false} className="sf4-lace-menu">
                        {Object.entries(laceClosureOptions).map(([value,label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}
                      </SelectContent></Select><small>未确认时仍可生成鞋身设计。萨洛蒙等原有速开细绳不能换色；独立新增绳与原鞋带分别处理。</small></div>
                    {closureSystem==='ordinary' && <div className="sf4-surface-option">
                      <b>前后双鞋带：先确认原孔分区</b>
                      <Select value={String(laceZones?.totalPairs || 0)} onValueChange={value=>{const totalPairs=Number(value);setLaceZones(totalPairs?{totalPairs,frontPairs:Math.min(laceZones?.frontPairs || 3,totalPairs-2),evidence:'user-confirmed'}:undefined);}}>
                        <SelectTrigger aria-label="每只鞋的原孔排数"><SelectValue placeholder="每只鞋原孔共几排" /></SelectTrigger>
                        <SelectContent solid alignItemWithTrigger={false} className="sf4-lace-menu"><SelectItem value="0">孔排数未确认，不自动安排前后双带</SelectItem>{Array.from({length:9},(_,i)=>i+4).map(count=><SelectItem key={count} value={String(count)}>每侧{count}个原孔＝{count}排成对孔</SelectItem>)}</SelectContent>
                      </Select>
                      {laceZones && <><Select value={String(laceZones.frontPairs)} onValueChange={value=>setLaceZones({...laceZones,frontPairs:Number(value)})}><SelectTrigger aria-label="前后双带的原孔分区"><SelectValue /></SelectTrigger><SelectContent solid alignItemWithTrigger={false} className="sf4-lace-menu">{Array.from({length:laceZones.totalPairs-3},(_,i)=>i+2).map(count=><SelectItem key={count} value={String(count)}>前段A用{count}排，后段B用{laceZones.totalPairs-count}排</SelectItem>)}</SelectContent></Select><small>从鞋头向鞋口：A用第1–{laceZones.frontPairs}排，B用第{laceZones.frontPairs+1}–{laceZones.totalPairs}排。每只鞋两根完整鞋带、两处独立收尾；左右鞋保持相同分区。只复用原孔，不打孔、不共排、不交替变色。请按当前实鞋核对，换原鞋照片后会清除。</small></>}
                    </div>}
                      <div className="sf4-surface-option"><b>鞋带与固定孔</b><Select value={laceTreatment} onValueChange={(value) => setLaceTreatment(value as LaceTreatment)}><SelectTrigger aria-label="鞋带与固定孔"><SelectValue>{laceTreatmentLabels[laceTreatment]}</SelectValue></SelectTrigger><SelectContent solid alignItemWithTrigger={false} className="sf4-action-menu sf4-lace-menu"><SelectItem value="automatic">按原鞋与已确认方法自动选择（可不加）</SelectItem><SelectItem value="original">保持原样</SelectItem><SelectItem value="recolor">同规格整条单色替换</SelectItem><SelectItem value="replace-gauge">原孔整条换粗细规格</SelectItem><SelectItem value="front-back" disabled={Boolean(laceMaterialActionIssue('front-back',selectedMaterials,fixedLaceMaterialContext(structureProfile,closureSystem)))}>前后分区双色鞋带（两根独立）</SelectItem><SelectItem value="double-existing" disabled={Boolean(laceMaterialActionIssue('double-existing',selectedMaterials,fixedLaceMaterialContext(structureProfile,closureSystem)))}>不打孔：双鞋带共用原孔（手动）</SelectItem><SelectItem value="new-eyelets" disabled={Boolean(laceMaterialActionIssue('new-eyelets',selectedMaterials,fixedLaceMaterialContext(structureProfile,closureSystem)))}>{laceTreatmentLabels['new-eyelets']}</SelectItem></SelectContent></Select><label>新增孔的固定支撑材质<Select value={structureProfile.laceSupport?.material||'unknown'} items={laceSupportOptions} onValueChange={value=>setStructureProfile(current=>({...current,laceSupport:{material:value as NonNullable<StructureProfile['laceSupport']>['material'],evidence:value==='unknown'?'unknown':'user-confirmed'}}))}><SelectTrigger aria-label="新增孔的固定支撑材质"><SelectValue /></SelectTrigger><SelectContent solid alignItemWithTrigger={false} className="sf4-lace-menu">
                        {Object.entries(laceSupportOptions).map(([value,label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}
                      </SelectContent></Select></label><p role="status">{laceMaterialPolicyLabel(selectedMaterials,fixedLaceMaterialContext(structureProfile,closureSystem))}</p>{laceMaterialActionIssue(laceTreatment,selectedMaterials,fixedLaceMaterialContext(structureProfile,closureSystem))&&<p role="alert">{laceMaterialActionIssue(laceTreatment,selectedMaterials,fixedLaceMaterialContext(structureProfile,closureSystem))}</p>}<small>{laceSettingsHelp}</small></div>
                  </details>
                  <details className="sf4-workbench-disclosure sf4-optional-overrides"><summary>高级选项 <small>结构与指定动作</small></summary><label><input type="checkbox" checked={!automaticDesignMix} onChange={event=>setAutomaticDesignMix(!event.target.checked)} />仅本次新稿使用下方指定动作（默认不需要）</label>
                    <div className="sf4-surface-options" aria-label="可选专业覆盖，不是生成前必选">
                      <div className="sf4-surface-option"><b>Logo 处理</b><Select value={logoTreatment} disabled={hasMarkedLogo || !selectedDesignSurfaces.includes('logo')} onValueChange={(value) => setLogoTreatment(value as LogoTreatment)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent className="sf4-action-menu"><SelectItem value="recolor">改色／渐变／表面效果</SelectItem><SelectItem value="promote">整体配色与周围反差</SelectItem><SelectItem value="echo">周围延伸相似形态</SelectItem></SelectContent></Select><small>{hasMarkedLogo ? '已按逐枚标注安排外观设计，效果随整鞋配色自动变化。' : '未逐枚标注时，按这里选择的动作设计 Logo。'}</small></div>
                      <div className="sf4-surface-option"><b>原图可见构造（可叠选）</b><Select value="choose" onValueChange={value=>{if(value==='unknown'){setStructureProfile(current=>({...current,familyIds:[],evidence:'unknown'}));return;}if(!STRUCTURE_FAMILY_OPTIONS.some(option=>option.value===value))return;setStructureProfile(current=>({...current,familyIds:[...new Set([...current.familyIds,value as StructureFamilyId])],evidence:'user-confirmed'}));}}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="choose">按原图确认可见构造…</SelectItem><SelectItem value="unknown">尚未确认，保持未知</SelectItem>{STRUCTURE_FAMILY_OPTIONS.map(option=><SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}</SelectContent></Select><div>{structureProfile.familyIds.map(id=><Button key={id} variant="outline" size="sm" onClick={()=>setStructureProfile(current=>{const familyIds=current.familyIds.filter(item=>item!==id);return {...current,familyIds,evidence:familyIds.length?'user-confirmed':'unknown'};})}>{STRUCTURE_FAMILY_OPTIONS.find(option=>option.value===id)?.label} ×</Button>)}</div><small>{structureProfile.evidence==='user-confirmed'?'这些是你对当前原图的确认，换鞋后清除。':'尚无已确认结构；程序不会用品牌、文件名或参考鞋替代原鞋事实。'} 只确认看得见的部件和路线，不需填写孔背安装工艺。</small></div>
                      <div className="sf4-surface-option"><b>这稿要改变的空间关系</b><Select value={spatialGoal} onValueChange={value=>setSpatialGoal(value as SpatialGoal)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{SPATIAL_GOAL_OPTIONS.map(option=><SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}</SelectContent></Select><small>比较不加、调整原有与新增，再决定造型和支点；保留通透可丰富、可全改色，补量也不等于必须加带。目标只用于当前鞋的新稿。</small></div>
                      <div className="sf4-surface-option"><b>鞋身主设计</b><p>新稿先完成鞋身主色场、完整主形与原结构关系；鞋带只作辅助，可保持原样。</p><small>明确“只改鞋带”属于独立局部动作。历史稿、已确认母版与重试不重规划。</small></div>
                    </div>
                    </details>
                </div>
              )}
            </section>
            )}
            {centerTab === 'designs' && (
            <section className="sf4-page-content" aria-labelledby="designs-page-title">
              <div className="sf4-page-title">
                <div>
                  <h1 id="designs-page-title">设计稿</h1>
                  <p>点图放大。可直接修改本款，或进入本款五视图。</p>
                </div>
                <Button variant="outline" onClick={() => setCenterTab('materials')}>返回设计设置</Button>
              </div>
              <details className="sf4-workbench-disclosure">
                <summary>稿件管理 <small>跨浏览器迁移、全部删除</small></summary>
                <div className="sf4-batch-actions">
                  <WorkspaceTransferDialog disabled={Boolean(pageExportProgress)||recoveryImportBusy||uploadBusy||['running','paused'].includes(runState)||viewTaskCount>0} capture={captureMigrationWorkspace} commit={importMigrationWorkspace} />
                  <Button className="sf4-delete-all" variant="outline" disabled={!drafts.length} onClick={deleteAllDrafts}><Trash2 />删除全部设计稿</Button>
                </div>
              </details>
              {otherRecoveries.length > 0 && <div className="sf4-auto">
                <ShieldCheck />
                <span>发现其他本机保险箱中还有设计稿。可追加到当前列表，绝不替换当前稿；源保险箱保留不动。</span>
                {otherRecoveries.map(({ storageKey, workspace }) => <Button key={storageKey} variant="outline" disabled={recoveryImportBusy} onClick={() => void appendOtherRecovery(storageKey)}>
                  {recoveryImportBusy ? '正在安全追加…' : `追加 ${workspace.drafts.length} 款旧稿`}
                </Button>)}
              </div>}
              {selectedDraftSettings}
              {ready && message && <div className="sf4-auto busy" role="status">
                {(runState === 'running' || viewTaskCount > 0) && !/完成|下载/.test(message) ? <LoaderCircle /> : <ShieldCheck />}
                <span>{message}</span>
              </div>}
              {!drafts.length ? (
                <div className="sf4-empty">
                  <i><Sparkles /></i>
                  <h2>还没有设计稿</h2>
                  <p>{ready ? '到设计设置生成主图，或在稿件管理中迁移已有设计。' : '上传左外侧原鞋后生成主图，或在稿件管理中迁移已有设计。'}</p>
                </div>
              ) : (
                <>
                  {!ready && <div className="sf4-auto"><ShieldCheck /><span>已恢复 {drafts.length} 款设计稿。旧稿可查看和下载；各稿使用自己保存的原鞋照片。</span></div>}
                  <div className="sf4-history-navigation" aria-label="历史设计分页">
                    <label>查看批次 <select value={historyBatch} onChange={event=>{setHistoryBatch(event.target.value);setHistoryPage(0);}}><option value="all">全部批次</option>{historyBatches.map(batch=><option key={batch} value={String(batch)}>{batch?`第 ${batch} 批`:'早期设计'}</option>)}</select></label>
                    <span>共 {history.total} 款 · 第 {history.page+1}/{history.pages} 页 · 每页12款</span>
                    <button type="button" disabled={history.page===0} onClick={()=>setHistoryPage(history.page-1)}>上一页</button>
                    <button type="button" disabled={history.page+1>=history.pages} onClick={()=>setHistoryPage(history.page+1)}>下一页</button>
                  </div>
                  <div className="sf4-page-export" aria-label="当前页下载">
                    <button type="button" disabled={Boolean(pageExportBlock)} title={pageExportBlock||'保存本页左外侧原图，核对成功后清理'} aria-describedby="page-left-export-state" onClick={()=>void downloadAndClearCurrentPage()}>
                      <FolderDown size={16}/>下载当前页左外侧并清理
                    </button>
                    {pageExportFolder&&<button type="button" disabled={Boolean(pageExportBlock)} onClick={()=>{const pending=pageExportPending.current;if(pending)void downloadAndClearCurrentPage(pending);}}>允许写入并保存本页 {pageExportPending.current?.snapshots.length} 款</button>}
                    <small id="page-left-export-state" role="status" aria-live="polite" style={{flexBasis:'100%',color:pageExportBlock?'#8b4822':'#365f40'}}>{pageExportProgress||pageExportNotice||pageExportBlock||'本页左外侧图片可下载，请点击上方按钮选择文件夹。'}</small>
                    <a href="/save-check" target="_blank" rel="noopener" style={{fontSize:13}}>保存失败？打开独立检查</a>
                    <small style={{flexBasis:'100%'}}>按时间建文件夹、按设计名称保存。核对写入成功后清除网页对应图片。</small>
                  </div><div className="sf4-grid">
                    {history.items.map((item) => (
                      <article
                        className={`${item.id === d?.id ? 'active' : ''} ${item.status} ${pausedDraftIds.includes(item.id) ? 'paused' : ''}`}
                        onClick={() => selectDraft(item.id)}
                        key={item.id}
                      >
                          <GeneratedImage
                            src={item.imageUrl}
                            emptyText={item.leftOuterDownload?'已下载并清除网页左外侧图片':undefined}
                            thumbnail
                            status={item.status}
                            paused={pausedDraftIds.includes(item.id)}
                            label={`${item.name}左鞋外侧主图`}
                            onZoom={item.imageUrl ? () => {
                              setActiveId(item.id);
                              setZoom({ src: item.imageUrl!, label: `${item.name} · 左外侧` });
                            } : undefined}
                          />
                          <div className="sf4-card-copy">
                            <span>{item.id} · 第 {item.batch} 批{item.revised ? ' · 修改稿' : ''}</span>
                            <div className="sf4-design-identity">
                              <p><span>设计名称</span><strong>{item.name || '待命名'}</strong></p>{isPanelAccentPlan(item.designHypothesis?.panelAccent)&&<p style={{padding:'8px 0',color:'#365f40'}}><span>本稿计划点睛</span><strong>{item.designHypothesis.panelAccent.name}</strong><small> · 成图待核对</small></p>}
                              <p><span>设计风格</span><strong>{item.designStyle || '旧稿未记录风格'}</strong></p>
                              <p><span>{item.revised ? '初始表现方式' : '表现方式'}</span><strong>{designExpressionSummary(item)}</strong></p>
                              <p><span>配色关系</span><strong>{designColorRelationLabel(item)}</strong></p>
                            </div>
                            <div>
                              <b>
                                {item.leftOuterDownload&&!item.imageUrl?'左外侧已下载并清除'
                                  :pausedDraftIds.includes(item.id)
                                  ? '该设计已暂停'
                                  : item.status === 'ready'
                                    ? item.regionImageReview?.regions.some(r=>r.status==='no-visible-change')?'选区检查：疑似未落实，请核对':'GPT 原创白底主图'
                                    : item.status === 'error'
                                      ? `${failureKindLabel[item.failureMessage ? classifyGenerationFailure(item.failureMessage) : item.failureKind || 'unknown']}，可单独重试`
                                      : item.status === 'waiting'
                                        ? '等待进入生成队列'
                                        : '已发送中转站，网站会持续等待最多 15 分钟'}
                              </b>
                              {item.status === 'ready' && item.imageUrl && <em><Maximize2 /> 点击主图放大检查</em>}
                              {item.leftOuterDownload&&!item.imageUrl&&<small>保存目录：{item.leftOuterDownload.folderName}；其他角度与设计资料仍保留。</small>}
                            </div>
                            {item.regionImageReview&&<div role="status" style={{padding:12,background:item.regionImageReview.regions.some(r=>r.status==='no-visible-change')?'#fff0eb':'#f0f4f1',borderRadius:8}}><strong>逐区变化检查 · 不等于设计验收</strong>{item.regionImageReview.regions.map(r=><p key={r.partId}>选区 {item.originalPartMap?.parts.find(p=>p.id===r.partId)?.regionLabel||r.number}：{r.status==='no-visible-change'?'疑似未落实':r.status==='change-detected'?'检测到变化，内容待核对':'无法可靠判断'}<br/><small>{r.reason}</small></p>)}</div>}{item.thumbnailReview?.status === 'similar' && <small role="status">缩略图构图与“{item.thumbnailReview.matchedName}”仍接近；这款需要人工审稿，不能只凭换色当作独立设计。</small>}
                            {item.status === 'error' && item.failureMessage && (
                              <>
                                {generationFailureGuidance(item.failureMessage) && <small>{generationFailureGuidance(item.failureMessage)}</small>}
                                <small title={item.failureMessage}>{item.failureMessage}</small>
                              </>
                            )}
                          </div>
                        <div className="sf4-card-primary">
                        {item.imageUrl && (
                          <details className="sf4-card-revise" onClick={(event) => event.stopPropagation()}>
                            <summary><MessageSquareText />修改本款设计稿</summary>
                            <div className="sf4-detail-shortcuts" aria-label={`修改${item.name}的常用细节`}>
                              <span>快速填写</span>
                              <button type="button" onClick={() => insertDraftRevisionTemplate(item.id, '在指定部位增加一组原创抽象符号；服从当前风格和配色，不改变鞋型、Logo和其他设计。')}>增加符号</button>
                              <button type="button" onClick={() => insertDraftRevisionTemplate(item.id, '只把指定部位换成指定颜色，沿真实裁片边界完成，其他部位保持当前设计。')}>局部换色</button>
                              <button type="button" onClick={() => insertDraftRevisionTemplate(item.id, '只在指定部位增加一种辅助颜色，与当前主色形成层级，其他部位保持当前设计。')}>增加颜色</button>
                            </div>
                            <Textarea
                              rows={4}
                              value={draftRevisionPrompts[item.id] || ''}
                              onChange={(event) => setDraftRevisionPrompts((current) => ({ ...current, [item.id]: event.target.value }))}
                              placeholder="直接写清楚：哪个部位、增加什么或换成什么颜色。例如：后跟增加一个小型原创符号，鞋帮改为深蓝，其他设计保持不变。"
                            />
                            <small>这是当前设计稿的局部修改入口：只替换这款左外侧主图，未点名区域、鞋型、Logo和保护区保持不变；五视图不会自动重做。旧稿若缺少绑定的原鞋角度，系统会先提示补齐，不会静默失败。</small>
                            <Button
                              variant="outline"
                              disabled={!draftRevisionPrompts[item.id]?.trim() || item.viewStatus[0] === 'generating'}
                              title={item.viewStatus[0] === 'generating' ? '主图还在生成，完成后才能修改' : draftRevisionPrompts[item.id]?.trim() ? '提交当前设计稿的局部修改' : '请先填写修改内容'}
                              onClick={() => {
                                const revision = draftRevisionPrompts[item.id]?.trim();
                                if (!revision) { setMessage('请先写清楚要修改的部位、颜色或符号。'); return; }
                                if (item.viewStatus[0] === 'generating') { setMessage('当前主图仍在生成，请等待主图完成后再修改。'); return; }
                                setActiveId(item.id);
                                setPicks([0]);
                                setMessage(`正在提交“${item.name}”的局部修改要求…`);
                                void revise([0], revision, item, 'card');
                              }}
                            >
                              <MessageSquareText />{item.viewStatus[0] === 'generating' ? '主图生成中' : '按要求修改本款'}
                            </Button>
                            {(item.revisionHistory?.length || 0) > 0 && (
                              <Button
                                variant="outline"
                                disabled={item.viewStatus[0] === 'generating'}
                                onClick={() => void restorePreviousMasterRevision(item)}
                              >
                                ↶ 撤销上次修改，恢复上一版
                              </Button>
                            )}
                            {(item.revisionHistory?.length || 0) > 0 && <small>恢复后会清除依赖当前主图的五视图；再次修改仍可继续保留历史。</small>}
                          </details>
                        )}
                          {item.imageUrl && (
                            <div className="sf4-card-protected-action">
                              <Button
                                className="sf4-card-restore-button"
                                variant="outline"
                                type="button"
                                disabled={item.viewStatus[0]==='generating'}
                                title="只恢复本款左外侧锁定区的原鞋颜色"
                                onClick={event=>{
                                  event.stopPropagation();
                                  selectDraft(item.id);
                                  void revise([0], RESTORE_TONGUE_COLLAR_PROMPT, item, 'independent');
                                }}
                              >
                                <ShieldCheck />
                                {item.viewStatus[0]==='generating'?'主图处理中':'一键恢复锁定区'}
                              </Button>
                              {item.id===d?.id && (
                                <ProtectedRestoreStatus key={item.id} draftId={item.id} busy={item.viewStatus[0]==='generating'} failure={item.viewFailureMessages?.[0]}/>
                              )}
                            </div>
                          )}
                          <div className="sf4-card-actions">
                          <button className="sf4-card-view-button" type="button" disabled={!item.imageUrl&&!item.views.some(Boolean)} onClick={(event) => { event.stopPropagation(); selectDraft(item.id); setCenterTab('views'); }}>
                            <FileImage />查看五视图
                          </button>
                          <button type="button" disabled={Boolean(item.leftOuterDownload&&!item.imageUrl)} onClick={(event) => { event.stopPropagation(); startDraft(item); }}>
                            <Play />{item.status === 'ready' ? '生成五视图' : item.status === 'error' ? '重试主图' : pausedDraftIds.includes(item.id) ? '继续主图' : '主图生成中'}
                          </button>
                          <button className="danger sf4-card-delete-button" type="button" aria-label={`删除设计稿 ${item.name}`} title="只删除这一款，不影响其他任务" onClick={(event) => { event.stopPropagation(); deleteDraft(item.id); }}>
                            <Trash2 />删除本款
                          </button>
                          </div>
                        </div>
                        {(item.referenceImagePlan || item.designHypothesis || item.executedDesignDna) && (
                          <DeferredDetails className="sf4-card-revise sf4-card-documents" onClick={event=>event.stopPropagation()} summary="设计来源与执行细节">{()=> <>
                        {item.referenceImagePlan && validateReferenceImagePlan(item.referenceImagePlan) && (
                          <DeferredDetails className="sf4-card-revise" onClick={(event) => event.stopPropagation()} summary={<>{item.referenceInputPolicy === 'relationship-only-v482' ? '查看设计来源（分析用途）' : '查看本款生图参考'} · {item.referenceImagePlan.sourceId}</>}>{()=> <>
                            {item.designHypothesis?.referenceTransfer && <div>
                              <strong>本款迁移的设计关系：{item.designHypothesis!.referenceTransfer.action}</strong>
                              <ul>{item.designHypothesis!.referenceTransfer.review.map(question=><li key={question}>{question}</li>)}</ul>
                              <small>以下为来源对照标准，尚未自动判定成图是否落实。</small>
                            </div>}
                            {item.referenceInputPolicy === 'relationship-only-v482' && <small>此图仅为设计分析来源，未作为生图图片发送。实际输入是你的原鞋及同鞋细节；完整主辅关系通过本款设计指令转译。</small>}
                            <a href={item.referenceImagePlan!.url} target="_blank" rel="noopener noreferrer">
                              <img src={item.referenceImagePlan!.url} alt={item.referenceInputPolicy === 'relationship-only-v482' ? '用于设计分析的来源图，未作为生图图片发送' : '本款实际送入生图的完整构图及同稿局部参考'} loading="lazy" style={{width:'100%',height:'auto'}} />
                            </a>
                            <small>上方为整鞋完成稿，下方为同稿局部。点击打开2400×2000参考图。必须保留你上传的原鞋：参考仅提供设计关系，不能替换鞋款、改变鞋帮高度、裁片或鞋底结构；历史像素图形按本款非像素方案转译。</small>
                          </>}</DeferredDetails>
                        )}
                        {item.designHypothesis?.concreteSurfacePlan && <DeferredDetails summary={<>本稿部件与主形落实</>}>{()=> <><p>下列是已保存的具体执行安排，成图仍需逐片核对。</p>{item.designHypothesis!.concreteSurfacePlan!.layers.map(l=><div key={l.layerId} style={{padding:10,borderBottom:'1px solid #d7ddd4'}}><b>{l.carrier}</b><p>形状：{l.shape}</p><p>覆盖：{l.coverage}</p><p>工艺：{l.craft}</p></div>)}{item.designHypothesis!.concreteSurfacePlan!.regions?.map(r=><div key={r.partId} style={{padding:10,borderBottom:'1px solid #d7ddd4'}}><b>{r.name} · {r.mode==='independent'?'单独设计':'联动组：'+r.group}</b><p>{r.requirement||'按本稿已选方法在本区安排'}</p><small>{r.scope}</small></div>)}{item.designHypothesis!.concreteSurfacePlan!.partExecution&&<div style={{padding:12,background:'#eef4ec',borderRadius:8}}><strong>逐区成图核对 · 尚未自动验收</strong>{item.designHypothesis!.concreteSurfacePlan!.partExecution!.regions.map(r=><p key={r.partId}><b>{r.name?'位置：'+r.name:'选区 '+r.number} · 待看图核对</b><br/>颜色：{r.colors.join('／')}{r.material&&<><br/>材质：{PART_MATERIALS[r.material as keyof typeof PART_MATERIALS]||r.material}<br/>底色：{r.baseColor||'保留原底，按本区局部任务上色'}<br/>形状：{r.shape}</>}<br/>表现：{r.appearance}<br/>覆盖：{r.coverage}<br/>检查本区是否实际变化、是否越出圈选；其他区域已设计不能替代本区完成。</p>)}{item.originalPartMap&&<button type="button" onClick={async event=>{event.stopPropagation();try{const original=item.originals?.find(p=>p.viewId==='left_outer')?.file;if(!original)throw Error('本稿缺少原鞋');const board=await manualPartDetailGuide(item.originalPartMap!,original);setZoom({src:await fileToDataUrl(board),label:'本稿逐区原鞋放大定位 · 与成图逐区对照'});}catch(error){setMessage(error instanceof Error?error.message:'无法查看本稿选区');}}}>查看本稿逐区放大定位</button>}</div>}{item.originalPartMap&&<p>已保存本稿原鞋部件分区：{item.originalPartMap.parts.filter(p=>p.selected).map(p=>p.name).join('、')}。未选部件与固定保护件保持原鞋。{item.originalPartMap.version===2&&(partMaskTransportMode(item)==='native-edit-mask'?'本稿发送透明PNG编辑遮罩，仅透明区域可设计。':'本稿含独立Logo或鞋带动作，发送部件查找图；鞋身遮罩不裁掉独立动作。')}</p>}{item.designHypothesis!.concreteSurfacePlan!.sourceIds.map(id=>{const r=sourceExecutionFor(id);return r?<details key={id}><summary>ABCD来源执行分析 · {id}</summary><p>原例部件：{r.carriers}</p><p>原例着色：{r.coloredRegions}</p><p>原例边界：{r.boundary}</p><p>原例主形：{r.paintShape}</p><p>实色与透底：{r.negativeSpace}</p><p>面积关系：{r.colorArea}</p><p>配色关系：{r.paletteRelation}</p><p>工艺外观：{r.craftAppearance}</p><p>{r.adaptation}</p><small>依据：{r.basis}；照片观察不是目标鞋的改色权限或实物面积测量。</small></details>:null;})}</>}</DeferredDetails>}
                        {item.designHypothesis?.wholeShoePlan && isWholeShoeDesignPlan(item.designHypothesis.wholeShoePlan) && <DeferredDetails  summary={<>本稿整鞋构图</>}>{()=> <><p>主表达：{item.designHypothesis!.wholeShoePlan!.main}</p><p>主场：{item.designHypothesis!.wholeShoePlan!.lead.join('、')}；辅助：{item.designHypothesis!.wholeShoePlan!.response.join('、') || '由同面主次承担'}</p><p>{item.designHypothesis!.wholeShoePlan!.base}；{item.designHypothesis!.wholeShoePlan!.negativeSpace}</p>{isVisualExecutionDetail(item.designHypothesis!.wholeShoePlan!.visualDetail) && <div style={{padding:12,background:'#f3f6f0',borderRadius:8,overflowWrap:'anywhere'}}><strong>本稿视觉执行细节</strong><p>形状：{item.designHypothesis!.wholeShoePlan!.visualDetail.geometry}</p><p>布局：{item.designHypothesis!.wholeShoePlan!.visualDetail.layout}</p><p>覆盖：{item.designHypothesis!.wholeShoePlan!.visualDetail.coverage}</p><p>逐鞋适配：{item.designHypothesis!.wholeShoePlan!.visualDetail.adaptation}</p><p>工艺：{item.designHypothesis!.wholeShoePlan!.visualDetail.craft}</p><p>看图核对：{item.designHypothesis!.wholeShoePlan!.visualDetail.checks.join('；')}</p></div>}{isDesignExecutionPlan(item.designHypothesis!.executionPlan) && <details><summary>查看本稿实际图层指令</summary>{item.designHypothesis!.executionPlan!.actions.map(action=><p key={action.layerId} style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}><strong>{action.role} · {action.carrier}</strong><br/>{action.task}</p>)}</details>}{item.designHypothesis!.wholeShoePlan!.sidewall && <div style={{padding:12,background:'#f3f6f0',borderRadius:8}}><strong>本稿中底侧面具体安排</strong><p>{selectedSidewallExecutionPrompt(item.designHypothesis!.wholeShoePlan!.sidewall).replace(/^SIDEWALL_EXECUTION_V1 [^：]+：/u,'')}</p><p>这是已发送的执行任务，实际成图待核对。</p></div>}{item.designHypothesis!.originalComponentPlan?.colorActions && <div style={{padding:12,background:'#f3f6f0',borderRadius:8}}><strong>本稿改色与原色保留安排</strong>{materialColorActionLines(item.designHypothesis!.originalComponentPlan.colorActions).map((line,index)=><p key={index}>{line}</p>)}<p>只有已安排的实际设计范围可变化；其他裁片、材料层及范围外保持原鞋各自颜色。此为发送的条件计划，实际部件与成图仍待核对。</p></div>}{isPanelColorPlan(item.designHypothesis!.panelColorPlan) && <div><strong>原裁片整块配色 · {item.designHypothesis!.panelColorPlan.name}</strong>{item.designHypothesis!.panelColorPlan.groups.map((group,index)=><p key={index}>{group.role}：{group.resources.join('、')}；{group.task}</p>)}<p>{isPanelAccentPlan(item.designHypothesis!.panelAccent)?`整片配色为主，局部点睛：${item.designHypothesis!.panelAccent.name}；${item.designHypothesis!.panelAccent.purpose}；旧总结依据：${item.designHypothesis!.panelAccent.sourceReviewIds?.join('、')||'旧稿未记录'}；具体形状：${item.designHypothesis!.panelAccent.shape||'见保存的图层指令'}`:'整片色面与原结构本身即可成立，本稿保持干净，无额外点睛。'}</p></div>}<p>构图已进入生成指令；实际成图待核对。</p></>}</DeferredDetails>}
                        {Boolean(item.designHypothesis?.librarySurfaceApplications?.length) && <DeferredDetails summary={<>本稿采用的资料细节{item.revised ? "（初始方案）" : ""}</>}>{()=> <><p>{item.revised ? "以下为初始方案的资料记录；返修后的设计以当前图片为准。" : "以下内容已编入本稿方法；实际成图待核对。"}</p>{item.designHypothesis!.librarySurfaceApplications!.map(a=><p key={a.sourceId+":"+a.layerId}><b>{a.name}</b>：{a.text}</p>)}</>}</DeferredDetails>}
                        {item.designHypothesis?.surfaceParticipation && <DeferredDetails  summary={<>选区设计安排</>}>{()=> <>{item.designHypothesis!.surfaceParticipation!.groups.map(group=><p key={group.id}><b>{group.label}：</b>{designSurfaceCatalog.filter(s=>group.resourceIds.includes('region:'+s.id)).map(s=>s.name).join('、')}，{group.status==='planned'?'已安排实际设计层':'条件冲突'}。</p>)}<p>未勾选位置保留原样。以上是本稿已发送的设计计划，成图仍需逐处核对。</p></>}</DeferredDetails>}
                        {item.executedDesignDna && <DeferredDetails  summary={<>本稿实际设计 DNA</>}>{()=> <><p>{item.executedDesignDna!.methodName} · {item.executedDesignDna!.variantId}</p><p>{item.executedDesignDna!.geometry}</p><p>工艺：{surfaceCraftLanguages.find(c=>c.key===item.executedDesignDna!.craftKey)?.name}；配色：{item.executedDesignDna!.palette.name}</p><p>实际区域：{designSurfaceCatalog.filter(s=>item.executedDesignDna!.targetRegions.includes(s.id)).map(s=>s.name).join('、')}</p><p>来自本稿最终执行层，已进入生成指令并随稿保存；实际成图待核对。</p></>}</DeferredDetails>}
                        {item.designHypothesis?.referenceProgram?.id.startsWith('research-') && <DeferredDetails  summary={<>本稿资料 DNA</>}>{()=> <><p>{researchDnaProgramLabel(item.designHypothesis!.referenceProgram!.id)}</p><p>实际步骤已冻结在本稿；原图仅作分析，成图待核对。</p></>}</DeferredDetails>}
                        {item.designHypothesis?.openStylePlan && <DeferredDetails  summary={<>开放方法 · {item.designHypothesis.openStylePlan.methodName}</>}>{()=> <><p>{item.designHypothesis!.openStylePlan!.axisInstruction}</p><p>作用区域：{item.designHypothesis!.openStylePlan!.targetRegions.join('、')} · 路线：{item.designHypothesis!.openStylePlan!.route==='symbol'?'原创符号':'非符号'}</p><p>来源 {item.designHypothesis!.openStylePlan!.sourceId} · 计划版本1 · 成图待核对</p></>}</DeferredDetails>}
                        {Number(item.clientBuild?.replace('V4.', '')) >= 114 && item.laceTreatment === 'new-eyelets' && (
                          <DeferredDetails className="sf4-reference-board" onClick={event => event.stopPropagation()} summary={<>鞋带施工参考 · 用户认可照片</>}>{()=> <>
                            <p>{item.laceAttachment?.originalMethod?'本稿发送原始资料中独立细黑固定绳连接的局部参考；不固定四站、不默认金属孔眼、不复制图例鞋型或孔位。原带保留，新增完整单色带通过细黑绳环承接。':'本稿生图发送这张原照中的走线与固定点放大裁切。核对孔眼、细黑绳环、环处回弯、原带上方的完整粗带及前端跨接。'}</p>
                            <a href={item.laceAttachment?.originalMethod?ORIGINAL_LACE_SOURCES[item.laceAttachment.originalMethod.sourceId].url:APPROVED_LACE_PHOTO_URL} target="_blank" rel="noopener noreferrer"><img src={item.laceAttachment?.originalMethod?ORIGINAL_LACE_SOURCES[item.laceAttachment.originalMethod.sourceId].url:APPROVED_LACE_PHOTO_URL} alt="用户认可的新增孔、细黑绳固定环与连续外层带原照" loading="lazy" style={{width:'100%',height:'auto'}} /></a>
                            <p>照片提供鞋带施工依据，本稿鞋型和原标以当前上传原鞋为准。成图待核对。</p>
                          </>}</DeferredDetails>
                        )}
                        {isDesignExecutionPlan(item.designHypothesis?.executionPlan) && (
                          <DeferredDetails className="sf4-card-revise sf4-execution-plan" onClick={(event) => event.stopPropagation()} summary={<>本款设计执行步骤{item.revised ? '（初始方案）' : ''}</>}>{()=> <>
                            <ol>
                              {item.designHypothesis!.executionPlan!.steps.map((step) => <li key={step.title}><strong>{step.title}</strong><p>{step.task}</p></li>)}
                            </ol>
                            <details>
                              <summary>查看各部位的具体设计动作</summary>
                              <ol>{item.designHypothesis!.executionPlan!.actions.map((action)=><li key={action.layerId}><strong>{action.role} · {action.carrier}</strong><p>{action.task}</p></li>)}</ol>
                            </details>
                            <small>{item.revised ? '这是初始方案记录；当前图片以已保存的修改结果为准。' : '以上是生成计划，图片是否落实仍须人工核对。'} 原鞋材质与裁片尚未自动识别。</small>
                          </>}</DeferredDetails>
                        )}
                          </>}</DeferredDetails>
                        )}
                        <details className="sf4-card-revise sf4-card-options" onClick={event=>event.stopPropagation()}>
                          <summary>其他操作</summary>
                          <div className="sf4-card-actions">
                          <label className="sf4-inner-design-option" onClick={(event) => event.stopPropagation()}>
                            <input
                              type="checkbox"
                              checked={(item.innerDesignMode || 'end_wrap_only') === 'mirror_outer'}
                              disabled={item.viewStatus.some(status => status === 'generating')}
                              onChange={(event) => setInnerDesignMode(item.id, event.target.checked ? 'mirror_outer' : 'end_wrap_only')}
                            />
                            <span>将左外侧设计适配到左内侧</span>
                          </label>
                          <button type="button" disabled={pausedDraftIds.includes(item.id)} onClick={(event) => { event.stopPropagation(); pauseDraft(item.id); }}>
                            <Pause />暂停
                          </button>
                          </div>
                        </details>
                      </article>
                    ))}
                  </div>
                </>
              )}
            </section>
            )}
            {centerTab === 'views' && (
            <section className="sf4-page-content" aria-labelledby="views-page-title">
              <div className="sf4-page-title">
                <div>
                  <h1 id="views-page-title">{d?.name || '成品视图'}</h1>
                  <p>点击图片卡片可多选角度；每张可单独下载或删除错误图片，删除后可在原位置重新生成。</p>
                  <p>{boundaryNotice}</p>
                </div>
                <Button variant="outline" onClick={() => setCenterTab('designs')}>返回设计稿选择</Button>
              </div>
              {selectedDraftSettings}
              {d?.imageUrl ? (
                <div className="sf4-finished">
                  <div className="sf4-finished-head">
                    <div>
                      <b>{d.name}</b>
                      <span>{!validOriginalSet(d.originals||[])?'主稿已完成；补充本款原图后生成五视图':completeViews === expectedViewCount ? `本次提供的 ${expectedViewCount} 张成品已生成；请逐张检查边界` : `已生成概念候选 ${completeViews}/${expectedViewCount}`}</span>
                    </div>
                    <div>
                      <label className="sf4-inner-design-option sf4-inner-design-option-dark">
                        <input
                          type="checkbox"
                          checked={(d.innerDesignMode || 'end_wrap_only') === 'mirror_outer'}
                          disabled={d.viewStatus.some(status => status === 'generating')}
                          onChange={(event) => setInnerDesignMode(d.id, event.target.checked ? 'mirror_outer' : 'end_wrap_only')}
                        />
                        <span>将左外侧设计适配到左内侧</span>
                      </label>
                      {(d.originals?.length||0)<5&&<Button variant="outline" disabled={uploadBusy||d.viewStatus.some(status=>status==='generating')} onClick={()=>void supplementDraftOriginals(d)}>补充本款五视图原图</Button>}
                      <Button variant="outline" onClick={() => startDraft(d)}><Play />生成 / 继续五视图</Button>
                      {isAdmin && <Button variant="outline" disabled={librarySaving} onClick={() => void saveCurrentToLibrary()}><Database />{librarySaving ? '正在沉淀…' : '加入设计库'}</Button>}
                      <Button
                        disabled={!picks.some((index) => Boolean(d.views[index]))}
                        onClick={() => void downloadSelectedViews()}
                      >
                        <FolderDown />下载所选图片{picks.length ? `（${picks.filter((index) => Boolean(d.views[index])).length}张）` : ''}
                      </Button>
                    </div>
                  </div>
                  {(d.originals?.length||0)<5&&<section aria-label="补充本款原图预览" style={{padding:12,background:'#eef4ec',color:'#243328',borderRadius:8,marginBottom:12}}><b>先核对照片是同一双鞋，再补充本款</b><p>{fiveViewOriginalsNotice(d.originals||[])||'已具备至少四个角度；仍可补入缺少的第五个角度。'} 左外侧必须与本款冻结原图一致，只补缺失角度，不覆盖已保存原图。</p><div style={{display:'flex',flexWrap:'wrap',gap:10}}>{uploads.flatMap((photo,index)=>photo?[<figure key={originalViews[index].id} style={{margin:0,width:100}}><img src={photo.url} alt={'待核对原图：'+originalViews[index].label} style={{display:'block',width:100,height:68,objectFit:'contain',background:'white'}}/><figcaption>{originalViews[index].label}{d.originals?.some(p=>p.viewId===originalViews[index].id)?' · 已绑定':' · 待补入'}</figcaption></figure>]:[])}</div></section>}
                  <div className="sf4-finished-grid">
                    {draftViewLabels(d?.viewVersion).map((angle, index) => ({ angle, index })).filter(item => availableViewIndexes.includes(item.index)).map(({ angle, index }) => (
                      <article className={picks.includes(index) ? 'picked' : ''} onClick={() => toggle(index)} key={angle}>
                        <GeneratedImage
                          src={d.views[index]}
                          emptyText={index===0&&d.leftOuterDownload?'已下载并清除网页左外侧图片':undefined}
                          status={d.viewStatus[index]}
                          label={`${d.name}${angle}`}
                          onZoom={d.views[index] ? () => setZoom({ src: d.views[index]!, label: `${d.name} · ${angle}` }) : undefined}
                        />
                        <div>
                          <span className={picks.includes(index) ? 'on' : ''}>{picks.includes(index) && <Check />}</span>
                          <b>{angle}</b>
                          {index > 0 && d.views[index] && !innerAuthorityRevisionCurrent(d.innerDesignSourceKey, masterRevisionOf(d)) && <small>旧派生结果，尚未按当前母版权威确认；继续生成时更新，当前图片仍可下载。</small>}
                          {hasRevisedMaster(d) && d.revisionScopeStatus !== 'recorded-edits' && index === 0 && <small>当前修稿为设计母版；累计修改范围尚待人工核对，不以初始选区抹回原设计。</small>}
                          {!isCurrentDraft(d.viewVersion) && index === 1 && <small>{canUpgradeFiveViewDraft(d.viewVersion, d.originals) ? '旧款可自动升级并重新生成正确五视图' : '早期旧稿无法确认左右侧，仅保留查看下载'}</small>}
                          <small className={`sf4-review-badge ${d.viewStatus[index]}`}>
                            {d.viewStatus[index] === 'ready' ? hasRecordedDetailReview(d, index) && d.boundaryChecks?.[index] === 'passed' ? '已记录人工细节核对 · 概念图' : hasRecordedDetailReview(d, index) && d.boundaryChecks?.[index] === 'failed' ? '人工记录：发现细节不一致 · 草稿' : '原鞋细节待核对 · 草稿' : d.viewStatus[index] === 'error' ? '生成失败' : d.viewStatus[index] === 'generating' ? '生成中 · 最长等待 15 分钟' : '等待生成'}
                          </small>
                          {d.viewStatus[index] === 'error' && d.viewFailureMessages?.[index] && <small title={d.viewFailureMessages[index]}>{d.viewFailureMessages[index]}</small>}
                          <button type="button" className="sf4-view-download" disabled={detailReviewBusy || !d.views[index] || d.viewStatus[index] !== 'ready' || !d.originals?.some(photo => photo.viewId === finishedViews[index].id)} onClick={event => { event.stopPropagation(); void openOriginalDetailReview(d, index); }}><Eye /><span>核对原鞋细节（可选）</span></button>
                          {d.originalDetailReviews?.[index] && <button type="button" onClick={event => { event.stopPropagation(); updateDraft(d.id, item => { const reviews = [...(item.originalDetailReviews || [])]; reviews[index] = undefined; const checks = [...(item.boundaryChecks || Array(5).fill('pending'))]; checks[index] = 'pending'; return { ...item, originalDetailReviews: reviews, boundaryChecks: checks }; }); }}>撤回本张核对</button>}
                          <button className="sf4-view-download" aria-label={`下载${angle}`} disabled={!d.views[index]} onClick={(event) => { event.stopPropagation(); downloadView(index); }}><Download /><span>{hasRecordedDetailReview(d, index) && d.boundaryChecks?.[index] === 'passed' ? '下载概念图' : '下载未放行草稿'}</span></button>
                          {index > 0 && <button className="sf4-view-delete" aria-label={`删除${angle}`} title="只删除这个错误角度，其他图片保留" disabled={!d.views[index] || d.viewStatus[index] === 'generating'} onClick={(event) => { event.stopPropagation(); deleteFinishedViews([index]); }}><Trash2 /><span>删除此角度</span></button>}
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="sf4-empty"><FileImage /><h2>请先选择一款已完成主图</h2><p>点击设计稿下方“开始”，即可生成和查看本次实际提供的成品角度。</p></div>
              )}
            </section>
            )}
          </div>
        </section>
        {centerTab === 'views' && d?.imageUrl && <aside className="sf4-review">
          <div className="sf4-panel-title">
            <h2>视图调整</h2>
            <p>{d?.imageUrl ? `${d.id} · 选择哪张就原位修改并替换哪张` : '请先在中间选择已生成的设计稿'}</p>
          </div>
          {d?.imageUrl ? (
            <div className="sf4-review-actions sf4-adjust-only">
              <div className="sf4-adjust-divider"><span>成品视图原位修改</span></div>
              <div className="sf4-angle-section">
                <b>选择需处理的角度（可多选）</b>
                <div className="sf4-angle-menu">
                  {draftViewLabels(d?.viewVersion).map((angle, index) => ({ angle, index })).filter(item => availableViewIndexes.includes(item.index)).map(({ angle, index }) => (
                    <button type="button" disabled={d.viewStatus[index] === 'generating'} aria-pressed={picks.includes(index)} className={picks.includes(index) ? 'on' : ''} onClick={() => toggle(index)} key={angle}>
                      {picks.includes(index) && <Check />}{angle}
                    </button>
                  ))}
                </div>
              </div>
              <span>{picks.length ? `已选择 ${picks.length} 个角度` : '请先选择需要处理的角度'}</span>
              <Button disabled={!regenerativePicks.length} onClick={() => void regenerateViews()}><Sparkles />重新生成所选角度</Button>
              <small>无需填写返修要求。已删除或生成错误的衍生角度也能重新生成并补回原位置；未选图片和左外侧主设计保持不变。</small>
              <Button variant="outline" disabled={!picks.some(index => index > 0 && Boolean(d.views[index]) && d.viewStatus[index] !== 'generating')} onClick={() => deleteFinishedViews()}><Trash2 />删除所选错误角度</Button>
              <small>只删除所选衍生角度，删除后仍保持选中，可直接重新生成。不会删除左外侧主设计或其他带设计的成品图。</small>
              <div className="sf4-inline-revise">
                <label>指定问题并返修（原位置替换）</label>
                <small>打开独立返修窗口，选择角度，写明错误部位与正确结果。指定问题必须在新图中实际修正；鞋头和原鞋细节按对应角度原图核对。</small>
                <Button variant="outline" onClick={() => {
                  const initial = picks.find(index => Boolean(d.views[index]) && d.viewStatus[index] !== 'generating')
                    ?? d.views.findIndex((image, index) => Boolean(image) && d.viewStatus[index] !== 'generating');
                  setRevisionDialogDraftId(d.id);
                  setRevisionTargetIndex(initial >= 0 ? initial : 0);
                  setRevisionDialogPrompt('');
                }}><MessageSquareText />打开返修对话框</Button>
              </div>
            </div>
          ) : (
            <div className="sf4-review-empty"><MessageSquareText /><p>选中设计稿后，可在这里选择角度并在原位置修改对应图片。</p></div>
          )}
        </aside>}
      </div>
      <Dialog
        open={Boolean(zoom)}
        onOpenChange={(open) => !open && setZoom(null)}
      >
        <DialogContent className="sf4-zoom-dialog">
          <DialogHeader>
            <DialogTitle>{zoom?.label}</DialogTitle>
            <DialogDescription>
              点击放大检查左右方向、设计一致性、原鞋材质、保护区域和纯白背景。
            </DialogDescription>
          </DialogHeader>
          {zoom && <img src={zoom.src} alt={zoom.label} />}
        </DialogContent>
      </Dialog>
      <Dialog open={Boolean(revisionDialogDraftId)} onOpenChange={(open) => !open && setRevisionDialogDraftId('')}>
        <DialogContent className="sf4-dialog sf4-revision-dialog">
          {(() => {
            const targetDraft = drafts.find(item => item.id === revisionDialogDraftId);
            if (!targetDraft) return null;
            const targetIndex = revisionTargetIndex;
            const targetView = finishedViews[targetIndex];
            const busy = targetDraft.viewStatus[targetIndex] === 'generating';
            const available = Boolean(targetDraft.views[targetIndex]) && !busy;
            return <>
              <DialogHeader>
                <DialogTitle>指定视图返修：{targetDraft.name}</DialogTitle>
                <DialogDescription>请指出哪处错了、正确结果是什么。系统会将其作为本次验收要求；目标角度原鞋图负责鞋型、鞋头、孔位与缝线细节，未点名区域保持当前设计。</DialogDescription>
              </DialogHeader>
              <div className="sf4-revision-form">
                <label>
                  <b>返修视图</b>
                  <Select value={String(targetIndex)} onValueChange={value => setRevisionTargetIndex(Number(value))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent className="sf4-action-menu">{finishedViews.map((view, index) => <SelectItem key={view.id} value={String(index)} disabled={!targetDraft.views[index] || targetDraft.viewStatus[index] === 'generating'}>{view.label}</SelectItem>)}</SelectContent>
                  </Select>
                </label>
                <div className="sf4-revision-evidence"><b>依据</b><span>{targetView?.label}原鞋照片为该图唯一结构／细节基准。返修后跟、45°或俯视时，还会核对本款当前左内侧定稿；右鞋内侧只镜像左内侧的获批设计层，不镜像原鞋Logo、文字、接缝或整只鞋。</span></div>
                <label>
                  <b>错误部位与正确结果</b>
                  <Textarea rows={6} value={revisionDialogPrompt} onChange={event => setRevisionDialogPrompt(event.target.value)} placeholder="例如：45°右鞋内侧设计没有延续左内侧定稿。请按右鞋实际可见裁片做解剖镜像；恢复原鞋鞋头孔位、包头接缝和缝线，不改鞋型及其他区域。" />
                </label>
                <small>“恢复／还原”请点名要恢复的部位；“延续／镜像”请写明对应定稿。系统不再默认把返修解释成增加或加粗。</small>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setRevisionDialogDraftId('')}>取消</Button>
                <Button disabled={!revisionDialogPrompt.trim() || !available} onClick={() => {
                  if (!revisionDialogPrompt.trim()) { setMessage('请写清楚错误部位和正确结果。'); return; }
                  if (!available) { setMessage('所选视图尚未完成，暂时不能返修。'); return; }
                  setRevisionDialogDraftId('');
                  setMessage(`正在返修“${targetView?.label}”；指定问题必须在新图中实际改正。`);
                  void revise([targetIndex], revisionDialogPrompt, targetDraft, 'card');
                }}><MessageSquareText />按要求返修并替换当前图</Button>
              </DialogFooter>
            </>;
          })()}
        </DialogContent>
      </Dialog>
      <Dialog open={materialDialog} onOpenChange={setMaterialDialog}>
        <DialogContent className="sf4-dialog sf4-material-dialog">
          <DialogHeader>
            <DialogTitle>新增鞋面材质</DialogTitle>
            <DialogDescription>
              新材质会保存在当前浏览器，并参与之后每款设计的 Design DNA 和生成要求。
            </DialogDescription>
          </DialogHeader>
          <div className="sf4-material-form">
            <label>
              <b>材质名称</b>
              <input value={materialName} onChange={(event) => setMaterialName(event.target.value)} placeholder="例如：漆皮 / Patent Leather" />
            </label>
            <label>
              <b>常见具体材料</b>
              <input value={materialExamples} onChange={(event) => setMaterialExamples(event.target.value)} placeholder="例如：高光 PU、镜面漆皮" />
            </label>
            <label>
              <b>视觉与触感特点</b>
              <input value={materialTraits} onChange={(event) => setMaterialTraits(event.target.value)} placeholder="例如：高反光、表面完整、边缘清晰" />
            </label>
            <label>
              <b>设计与制作规则</b>
              <Textarea rows={5} value={materialLogic} onChange={(event) => setMaterialLogic(event.target.value)} placeholder="说明适合的改色、喷绘、手绘方式，以及必须保留的材质表现。" />
            </label>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setMaterialDialog(false)}>取消</Button>
            <Button onClick={addMaterial}><Plus />保存材质</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <OriginalDetailReviewDialog input={detailReview} onClose={() => setDetailReview(null)} onSave={saveOriginalDetailReview} />
      <Dialog open={settingsDialog} onOpenChange={setSettingsDialog}>
        <DialogContent className="sf4-dialog sf4-settings">
          <DialogHeader>
            <DialogTitle>配置 OpenAI 兼容中转站</DialogTitle>
            <DialogDescription>
              两套配置分别保存在当前浏览器。选择后点击“保存并启用”切换；未保存的编辑不会生效，已发送的请求继续使用原配置。
            </DialogDescription>
          </DialogHeader>
          <div className="sf4-settings-fields">
            <label>
              <b>选择中转站（当前启用：{activeRelaySlot === 'original' ? '原中转站' : '新中转站'}）</b>
              <select value={relaySlot} onChange={event => selectRelaySlot(event.target.value as RelaySlot)}>
                <option value="original">原中转站</option>
                <option value="new">新中转站</option>
              </select>
              <small>原有配置保留。切换选项会载入该站已保存的信息，请先保存当前编辑。</small>
            </label>
            <label>
              <b>Base URL</b>
              <input
                value={relayBaseUrl}
                onChange={(event) => setRelayBaseUrl(event.target.value)}
                placeholder="https://your-relay.example.com/v1"
                autoComplete="off"
                spellCheck={false}
              />
              <small>可填写到 /v1，或填写完整的 /images/edits 地址。</small>
            </label>
            <label>
              <b>API Key</b>
              <div className="sf4-secret">
                <input
                  value={relayApiKey}
                  onChange={(event) => setRelayApiKey(event.target.value)}
                  type={showKey ? 'text' : 'password'}
                  placeholder="填写中转站 API Key"
                  autoComplete="off"
                />
                <button
                  type="button"
                  aria-label={showKey ? '隐藏 API Key' : '显示 API Key'}
                  onClick={() => setShowKey((value) => !value)}
                >
                  {showKey ? <EyeOff /> : <Eye />}
                </button>
              </div>
              <small>
                仅保存在当前浏览器设备，不写入网页代码、开发日志、设计稿或下载文件。
              </small>
            </label>
            <label>
              <b>图片模型</b>
              <input
                value={relayModel}
                onChange={(event) => setRelayModel(event.target.value)}
                placeholder="gpt-image-2"
              />
              <small>填写中转站实际支持的图片编辑模型。</small>
            </label>
          </div>
          {settingsError && <p className="sf4-settings-error" role="alert">{settingsError}</p>}
          <RelayDiagnostics key={relaySlot} baseUrl={relayBaseUrl} apiKey={relayApiKey} model={relayModel} />
          <div className="sf4-settings-note">
            <ShieldCheck />
            <p>
              <b>{serviceReady ? '本设备配置已保存' : '尚未完成本设备配置'}</b>
              <span>只需配置图片编辑模型，用于鞋款生图和角度返修；无需填写分析模型。设计库参考照片仍由本项目解构。</span>
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSettingsDialog(false)}>
              稍后配置
            </Button>
            <Button onClick={saveRelaySettings}>
              <Settings2 />
              保存并启用
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={logDialog} onOpenChange={setLogDialog}>
        <DialogContent className="sf4-dialog sf4-devlog">
          <DialogHeader>
            <DialogTitle>网站开发日志</DialogTitle>
            <DialogDescription>
              每次功能、界面或接口更新都会新增版本并永久记录。
            </DialogDescription>
          </DialogHeader>
          <div className="sf4-devlog-list">
            {logDialog && <SneakerRulebookPanel />}
            {logDialog && developmentLog.map((entry, index) => (
              <article
                key={entry.version}
                className={index === 0 ? 'latest' : ''}
              >
                <div>
                  <b>{entry.version}</b>
                  <span>{entry.date}</span>
                  {index === 0 && <em>当前开发版</em>}
                </div>
                <h3>{entry.title}</h3>
                <ul>
                  {entry.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
          <DialogFooter>
            <Button onClick={() => setLogDialog(false)}>关闭日志</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {isAdmin && <DesignLibrary
          open={libraryOpen}
          onOpenChange={setLibraryOpen}
          entries={libraryEntries}
          onReload={async () => { await loadLibrary(); }}
          onAnalyze={runLibraryAnalysis}
          onAnalyzeAll={runAllLibraryAnalysis}
          analyzingIds={analyzingIds}
          batchAnalyzing={batchAnalyzing}
          onNotice={setMessage}
        />}
      {isAdmin && <UserManagementDialog open={userDialog} onOpenChange={setUserDialog} currentUserId={account.id} />}
    </main>
  );
}

export default function Home() {
  return <InternalAccessGate>{(account) => <ShoeWorkspace key={account.id} account={account} />}</InternalAccessGate>;
}







