import {ORIGINAL_ONLY_MASTER_REVISION,RELATIONSHIP_ONLY_REFERENCE_POLICY,VISUAL_REFERENCE_POLICY,validateOriginalOnlyMasterInput,validateVisualReferenceInput,visualReferenceInstruction,selectedVisualReferenceInstruction} from '@/lib/visual-reference-policy';
import {originalLaceMethodRequestIssues} from '@/lib/original-lace-method';
import {imageDimensions} from '@/lib/mask-png';
import {compileLockedLacingRules} from '@/lib/sneaker-lacing-rules';
import {SNEAKER_GENERATION_RULEBOOK_VERSION,SNEAKER_RULEBOOK_VERSION} from '@/lib/sneaker-rulebook';
import {SINGLE_REGION_AUTHORITY_REVISION, DESIGN_EXECUTION_REVISION} from '@/lib/design-request-revision';
import { analysisSha256, analysisSurfaces, parseShoePhotoAnalysis, shoeAnalysisPrompt, validateAnalyzedCarriers, type ShoePhotoAnalysis } from '@/lib/shoe-photo-analysis';
import { assertLogoPlanSource, originalLogoSelectionPrompt, parseLogoDesignPalette } from '@/lib/shoe-logo-plan';
import { isTransientRelayFailure } from '@/lib/generation-failure';
import { originalComponentPrompt, validateOriginalComponentPlan, type OriginalComponentPlan } from '@/lib/original-component-plan';
import { appendImageEditFidelity } from '@/lib/image-edit-fidelity';
import { replacesOriginalLogo } from '@/lib/new-master-surface-policy';
import { protectedPartsPrompt, plasticRecolorPolicyPrompt, isExclusiveLogoRestore, logoSurfacePrompt, findTongueDesignConflict } from '@/lib/protected-surface-policy';
import {assertManualPartSource,manualPartSelection,partMaterialAction,partDetailCropRegions,selectedPartMask,manualPartPrompt,sidewallLeatherInsetRequestIssue,isConfirmedSidewallLeatherInset,manualPartMaterialScope,MANUAL_PART_MAP_ROLE,type ManualPartMap} from '@/lib/manual-shoe-parts';
import {freezePositionSelection,positionDesignSurfaces,positionDesignMaterials,type PositionSelection} from '@/lib/position-design';
import {compilePositionExecution,positionExecutionPrompt,compilePartExecution,numberedSurfaceTaskIssues,type PartExecutionPlan} from '@/lib/concrete-surface-execution';
import {partMaskTransportMode,decodePartEditMask} from '@/lib/part-edit-mask';
import {surfaceMaterialCapability} from '@/lib/surface-material-capability';
import {AUTOMATIC_PROTECTED_RESTORE_FORMAT,AUTOMATIC_PROTECTED_RESTORE_SIZE,ORIGINAL_PART_RESTORE_FORMAT,originalPartRestorePrompt,protectedPhotoRestorePrompt,PROTECTED_RESTORE_RULE_TEXT} from '@/lib/protected-restore';
import { revisedMasterScopePrompt,parseRevisionMaterialContext,revisionMaterialContextPrompt } from '@/lib/revised-master-authority';
import {revisionMaterialConflict,revisionMaterialPermissionsPrompt} from '@/lib/material-design-contract';
import { parseLaceEntityPlan, validateLaceEntityPlan, laceEntityPlanPrompt } from '@/lib/lace-entity-plan';
import { LACE_METHOD_GUIDE_ROLE, LACE_METHOD_GUIDE_VERSION, laceMethodGuideKey, laceMethodGuideInstruction } from '@/lib/lace-method-guide';
import { APPROVED_LACE_PHOTO_VERSION, approvedLacePhotoKey, approvedLacePhotoExecutionInstruction,laceMethodPhotoVersion } from '@/lib/lace-photo-reference';
import { dLaceMasterPrompt, dNewEyeletPlacementIssues, dNewEyeletSymmetryIssues, isDLaceSourceForAction, laceMaterialActionIssue,laceRevisionSupportIssue,resolveRevisionLaceSupportMaterial } from '@/lib/d-lace-evidence';
import { parseLaceDesignNeed, validateLaceDesignNeedAction, laceDesignNeedPrompt } from '@/lib/lace-design-need';
import { validateDesignRuleRequest } from '@/lib/design-rule-policy';
import { findLaceHoleLimitConflict } from '@/lib/lace-hole-intent';
import { ORIGINAL_DETAIL_BOARD_ROLE, originalDetailEvidenceInstruction, originalMasterDetailEvidenceInstruction166 } from '@/lib/original-detail-review';
import { requireInternalUser } from '@/lib/internal-auth';
import { derivedViewContract, validateViewRequest, masterReferenceIdentityPrompt,buildRevisionInstruction, type FinishedViewId, type ImageMode, type InnerDesignMode } from '@/lib/design-views';
import { frontReturnLaceRoute, parseLaceAttachmentContract, validateLaceAttachmentContract, explicitLaceTreatments, laceTreatmentChangesSurface, laceTreatmentPrompt, type LaceTreatment } from '@/lib/lace-design';

const DEFAULT_MODEL = 'gpt-image-2';
const RELAY_TIMEOUT_MS = 15 * 60 * 1000;
const STREAM_HEARTBEAT_MS = 15 * 1000;
const DESIGN_SURFACE_LABELS: Readonly<Record<string, string>> = {
  toe: '鞋头朝上盖片／包头', forefoot: '前掌实体面', midfoot: '外侧中腰', quarter: '外侧后腰',
  heel: '独立外后跟面', sidewall: '非接地中底侧面', logo: '非金属Logo', laces: '鞋带与固定孔',
};

function getCompatibleConfig(overrides?: {
  baseUrl?: string;
  apiKey?: string;
  model?: string;
}) {
  const baseUrl = (overrides?.baseUrl || process.env.OPENAI_BASE_URL || '')
    .trim()
    .replace(/\/+$/, '');
  const apiKey = (overrides?.apiKey || process.env.OPENAI_API_KEY || '').trim();
  const model = (
    overrides?.model ||
    process.env.OPENAI_IMAGE_MODEL ||
    DEFAULT_MODEL
  ).trim();
  const endpoint = /\/images\/edits$/i.test(baseUrl)
    ? baseUrl
    : /\/v1$/i.test(baseUrl)
      ? `${baseUrl}/images/edits`
      : `${baseUrl}/v1/images/edits`;
  return { baseUrl, apiKey, model, endpoint };
}

const hardRules = `
REDESIGN BOUNDARY:
- CURRENT_TARGET is the edit canvas. Keep its exact left-outer pose, geometry, camera, materials, lighting and every unmentioned successful design feature.
- Use ORIGINAL_LEFT_OUTER only to verify structure and protected regions. Protect lining, metal hardware, medial surfaces, ground-contact outsole and tread.
- Eligible solid panels, cages, sidewalls and recognizable non-metal Logos and wordmarks may change only when the requested redesign uses them. Every pre-existing recognizable Logo and wordmark must remain present and readable in its original location. If the request does not name that Logo, keep its original appearance exactly. Preserve all seams, texture, existing holes, text identity and relief; only an explicitly requested lacing action can add its selected small loops, independent hangers, or localized reinforced eyelets on unchanged existing solid supports, exactly as specified by the typed attachment contract; these connection types are not interchangeable.
- Apply the requested new design at readable scale; do not alter shoe construction or use generic effects as filler. Return one image on pure white without labels or watermark.
`;

const masterExecution = `
MASTER DESIGN EXECUTION:
- ORIGINAL_LEFT_OUTER is the only canvas; decorate the shoe, never reconstruct it. Keep its camera, pose, crop and lighting.
- When DESIGN_REFERENCE is present, inspect it visually before rendering. On a labeled reference board, COMPLETE DESIGN is the whole-shoe composition; DETAIL shows crops of that same design, not additional motifs or shoes. The task card has already selected the reference relationship for this shoe: execute its complete main and dependent layers at their assigned scale, coverage, palette and craft. Do not import other elements from the reference or copy its shoe geometry, panels, materials, Logos, text, brand identity, original placement or palette. Painting, pattern, distress, collage, illustration and large graphics in the selected layers must remain clearly readable rather than shrinking to recoloring, piping or a few lines.
- Execute the task card as one readable composition. Let the named main surface lead; selected continuation regions support the same form.
- SURFACE CONTACT: Draw directly on eligible real surfaces, following their curvature, texture and physical layering. No applied sticker, patch, thick backing, floating cutout, contact-shadow halo or extruded pixel blocks. Adjacent seams may register paint only on the same real surface; mesh, raised cage and gaps are NOT one canvas. At a layer boundary stop the motif and retain the original raised part in front; resume only on visible portions of the same carrier. Preserve mesh pores, seams, ridge thickness, gaps and the upper/sole junction. Never flatten, bridge or repaint construction to complete a figure. Readability may use real occlusion, partial reveal or a subject detail; pose and scale fit the shoe, not the reverse.
- Original material identity is immutable: leather remains leather, mesh remains mesh, knit remains knit, foam remains foam and TPU/rubber remains the same molded part. Paint or graphics may sit on eligible surfaces, but original grain, pores, weave, nap, translucency, molded relief remain visibly intact. Surface gloss may change only through the assigned material-compatible finish; it must not replace the material or create a metal part. Never replace one material with another.
- Return one resolved left-outer image on pure white without labels or watermark.
`;

// Concise execution replaces (never appends to) the general master instructions.
// Saved observations, when present, and permission rules each have one owner.
const compactMasterExecution = (originalOnly: boolean) => `
MASTER DESIGN EXECUTION:
- 只在ORIGINAL_LEFT_OUTER原位设计，保持相机、姿态、画幅、光线和鞋体。依据原图逐片核对设计载体，不能用抽象区域充当完整空白面。
- ${originalOnly ? '按任务卡执行选定的主辅构图、尺度、覆盖、配色和工艺，色面、肌理和图形保持指定的可读规模。' : '有DESIGN_REFERENCE时，标有COMPLETE DESIGN的是完整整鞋构图，DETAIL是同稿局部放大，不是新增图案或多只鞋。只执行任务卡已经选定的完整主辅关系、尺度、覆盖、配色和工艺；不移植参考鞋的几何、裁片、材料、标识、文字、品牌、原落位或配色。色面、肌理和图形保持任务指定的可读规模，不缩成描边或几条线。'}
- 全层是一套构图，主载体领读，连续区域从属。SURFACE CONTACT: mesh, raised cage and gaps are NOT one canvas. 直接绘制在真实曲面和材质上；不能画成贴片、厚底、悬浮剪贴、阴影光环或立体像素块。同一真实表面相邻缝可对位，跨层停笔，原覆件在前遮挡；只在同载体可见部分续画。不涂平网孔、缝线、隆起、空隙或鞋底接合来拼完整图；用姿态、局部显露或同题特写适配原鞋。
- 材质身份、皮纹、孔隙、织纹、绒毛、透明度、厚度和模压起伏保留；光泽仅由相容表面工艺改变，不换材、不造金属件。
- 只返回一张纯白背景的完整左外侧图，不加文字标签或水印。
`;

const masterBuildLocks = `
SOURCE AND BUILD LOCKS: 原裁片边界、开孔、分层与纹理不变，不增删、合并或改形。LACING ACTION只按独立实体合同换普通鞋带或添加指定小环／挂环／局部加固孔的完整外层带；三种连接不能互换，不把小环画成金属孔排，不借原快速导向件、不造新承载片。品牌条不能延长或折成环，不新增长织带承载条或结构缝，小环保持独立。原细闭合／快速系统原样，外层带只表现本视角可见的跨脚背路线，鞋舌与鞋眼片几何不变。背面安装由制作者落实，未知不否定合法可见概念，也不代表实物已验证。Do not change the tongue or its marks, collar wrap/opening, lining, heel pull loop, existing hardware, speed-lace system, ground outsole, or tread.
`;
const legacyMasterMaterialBoundary = `Change only explicitly authorized, clearly identified surfaces. Location authorization and material authorization are separate: selecting TOE opens only the toe area, never overrides its actual material. Inspect the toe surface itself; do not infer leather from small holes alone. Open mesh/knit permit design-led local transparent or sparse color changes, keeping original base color, holes and fibers dominant; never whole-panel recoloring or dense fills. For the TOE upper, broad recoloring is allowed on a visually verified, selected closed leather/synthetic-leather/woven panel or a distinct existing selected solid plastic/TPU/film/non-ground rubber overlay, including an overlay bonded over mesh; stay inside that overlay footprint and leave exposed mesh subject to its separate low-coverage limit. Elsewhere, an existing non-ground rubber overlay or EVA/PU foam sidewall may carry a broad field only in its selected region, with visually verified material and an explicitly permitted compatible process. Preserve original appearance on unselected, unidentified, unpaintable reflective, high-wear or unsuitable flex regions; keep any specified material-specific limitations, transparency, reflection, pores and surface finish. If suitability is unknown, keep that surface original rather than treating all TPU, rubber or foam as paintable. A material choice permits a process only on a matching existing surface; it neither identifies/creates surfaces nor proves paintability, adhesion or flex durability.
`;
const masterSurfaceMap = masterBuildLocks + legacyMasterMaterialBoundary;
const lockedSourceBuild = 'SOURCE AND BUILD LOCKS: 原裁片边界、开孔、分层、厚度、接缝与材质身份保持，不增删、合并、翻折或改形，不新增承载片或结构缝。原鞋身份、材料范围、鞋带动作及最终保护边界各由其独立规则段唯一负责。';

function buildPrompt(
  mode: ImageMode,
  theme: string,
  styleDirective: string,
  dna: string,
  angle: string,
  instruction: string,
  nonce: string,
  avoid: string,
  target: FinishedViewId,
  manifest: string,
  geometryCorrection: string,
  innerDesignMode: InnerDesignMode,
  materialDirective = '',
  unifiedRules = false,
  componentActions = false,
  tongueBoundary = false,
  revisionMaterialPolicy = '',
) {
  const revisionScopeGuard = mode === 'modify'
    ? isExclusiveLogoRestore(instruction)
      ? `\nLOGO-ONLY ORIGINAL RESTORE — FINAL EDIT MASK: The designer asked to restore only the Logo. CURRENT_TARGET remains the authoritative image for the entire shoe. Use the matching TARGET ORIGINAL only as a donor reference for the original Logo's exact shape, proportions, direction, lettering, color and edge detail. Transfer only that Logo appearance into a tight mask around the existing Logo location on CURRENT_TARGET. Outside this tight Logo mask, the output must match CURRENT_TARGET nearly pixel-for-pixel. Do not replace the surrounding panel with the original panel. Do not restore the whole shoe or remove, weaken, recolor or reinterpret any current spray, gradient, pattern, panel treatment, laces, toe treatment, heel treatment or other design. Words such as “还原”, “恢复” and “原鞋” apply only to the named Logo region.`
      : `\nLOCAL REVISION — FINAL EDIT MASK: Treat every named part in the designer instruction as the complete edit mask. The requested correction is mandatory and is the acceptance criterion for that mask: if CURRENT_TARGET conflicts with it, visibly correct the named defect. When the instruction asks to restore original detail, use ORIGINAL_${target.toUpperCase()} as the appearance donor for that named detail only. Outside the named mask, CURRENT_TARGET remains authoritative and must stay unchanged. Never replace the whole shoe.`
    : '';
  const identity = `MASTER DESIGN TASK\n${styleDirective || `主风格=${theme}`}\nSHOE EVIDENCE: ${dna}.\nDesign name="${theme}". Random token=${nonce || 'fresh-request'}; never render instructions or token as text.\nIMAGE ROLE MANIFEST:\n${manifest}`;
  const inPlaceRevision = `IN-PLACE SELECTED-IMAGE REVISION — HIGHEST PRIORITY: update CURRENT_TARGET itself and return exactly one replacement image for that same selected slot. This operation must not create a new design identity, alternative draft, additional view or new composition. The designer's named correction must be clearly visible; do not preserve an error that the designer explicitly rejected. Apply only the named correction, using the matching original view to restore exact original detail when requested and using the approved side masters for view continuity. Every unmentioned color, mark, logo treatment, panel boundary, protected region, shoe, camera property and successful design detail remains as CURRENT_TARGET. DESIGN_MASTER and the Design DNA are consistency evidence only; they do not authorize reapplying the style or redesigning the selected image. The production rules below constrain how the requested edit is executed but never expand its scope. Design name: "${theme}".\nIMAGE ROLE MANIFEST (exact attachment order):\n${manifest}`;
  const geometryRetry = geometryCorrection
    ? mode === 'view' || mode === 'master'
      ? `\nGEOMETRY OR DESIGN-TRANSFER CORRECTION AFTER A REJECTED ATTEMPT: ${geometryCorrection} Discard the rejected result and restart from the FIRST INPUT target original. Treat that image as an immutable registered camera canvas; change surface appearance only inside authorized regions while completing every mandatory visible transfer.`
      : `\nLOCAL REVISION RETRY: ${geometryCorrection} Restart from INPUT 1 CURRENT_TARGET, preserving every unmentioned region. Apply only the named local correction; do not restart cross-view transfer or replace the current canvas with any original reference.`
    : '';
  const exclusions = avoid
    ? `\nRECENT COMPLETED DESIGNS ON THIS SHOE: ${avoid}. Give this draft a clearly different overall visual idea and color relationship. Shared materials, craft methods and individual shoe parts remain usable; do not shrink or omit the assigned design to avoid a resemblance.`
    : '';
  const noGraphicPriority = mode === 'master' && /图形数量=0/.test(`${styleDirective}\n${dna}`)
    ? `\nZERO-GRAPHIC LOCK — FINAL CREATIVE PRIORITY: add no flowers, text, letters, numbers, symbols, stickers, speckles, splashes, graffiti, illustration or hand-drawn motifs; this restricts NEW artwork, never removes existing original marks. Complete the design only through the assigned color fields, exact panel boundaries, negative space, material finish, one structural path or one gradient flow. Do not add decorative marks to make the result look more designed.`
    : '';
  if (mode === 'restore_protected')
    return `${protectedPhotoRestorePrompt(unifiedRules,componentActions,tongueBoundary)}${unifiedRules?'':`\nFINAL USER RULE: ${PROTECTED_RESTORE_RULE_TEXT}`}\nIMAGE ROLE MANIFEST:\n${manifest}`;
  if (mode === 'master')
    return `${identity}${exclusions}${geometryRetry}\n${masterExecution}${noGraphicPriority}${materialDirective ? (unifiedRules?lockedSourceBuild:masterBuildLocks) + '\n' + materialDirective : masterSurfaceMap}${materialDirective ? '' : '\n' + plasticRecolorPolicyPrompt('', 'master')}`;
  if (mode === 'view')
    return `FIVE-VIEW TRANSFER\nLEFT-INNER POLICY=${innerDesignMode}.\nIMAGE ROLE MANIFEST (exact attachment order):\n${manifest}${geometryRetry}\n${derivedViewContract(target, mode, innerDesignMode)}\n${plasticRecolorPolicyPrompt('', 'view')}`;
  if (mode === 'redesign')
    return `${identity}\nCREATE A NEW MASTER DRAFT FROM CURRENT_TARGET according to: ${instruction}. This is a separate draft; keep unmentioned successful features.\n${hardRules}${materialDirective ? masterBuildLocks + '\n' + materialDirective : masterSurfaceMap}`;
  const repairLead =
    mode === 'repair'
      ? 'This is a requested boundary correction. Correct the listed defects; no automatic visual review is implied.'
      : 'This is an in-place designer revision.';
  return `${inPlaceRevision}${geometryRetry}\n${repairLead} Named correction: ${instruction}.\n${derivedViewContract(target, mode, innerDesignMode)}${revisionScopeGuard}\n${revisionMaterialPolicy || plasticRecolorPolicyPrompt(instruction, 'revision')}`;
}

export async function GET(request: Request) {
  const auth = await requireInternalUser(request);
  if (auth.response) return auth.response;
  const config = getCompatibleConfig();
  return Response.json({
    configured: Boolean(config.baseUrl && config.apiKey),
    mode: 'openai-compatible',
    model: config.model,
  });
}

export async function POST(request: Request) {
  const auth = await requireInternalUser(request);
  if (auth.response) return auth.response;
  let requestTag = 'unknown';
  const startedAt = Date.now();
  try {
    const incoming = await request.formData();
    const config = getCompatibleConfig({
      baseUrl: String(incoming.get('relayBaseUrl') || ''),
      apiKey: String(incoming.get('relayApiKey') || ''),
      model: String(incoming.get('relayModel') || ''),
    });
    if (!config.baseUrl || !config.apiKey)
      return Response.json(
        { error: '请先打开网站顶部的“中转站设置”。' },
        { status: 503 },
      );
    if (!/^https:\/\//i.test(config.baseUrl))
      return Response.json(
        { error: '线上中转站必须使用完整的 https 地址。' },
        { status: 400 },
      );
    const relayUrl = new URL(config.endpoint);
    if (
      relayUrl.username ||
      relayUrl.password ||
      /^(localhost|127\.|0\.|10\.|192\.168\.|169\.254\.|\[?::1\]?)/i.test(
        relayUrl.hostname,
      )
    )
      return Response.json(
        { error: '该中转站地址不能从线上网站访问。' },
        { status: 400 },
      );
    const transport = String(incoming.get('transport') || 'relay');
    const images = incoming
      .getAll('images')
      .filter((value): value is File => value instanceof File);
    const imageCount = transport === 'prepare-direct'
      ? Number(incoming.get('imageCount') || 0)
      : images.length;
    if (!Number.isInteger(imageCount) || imageCount < 1)
      return Response.json({ error: '没有收到参考图片。' }, { status: 400 });

    const mode = String(incoming.get('mode') || 'master');
    const clientBuild = incoming.get('clientBuild');
    const v4Revision = /^V4\.(\d+)$/.exec(String(clientBuild || ''))?.[1];
    const designContractRevision = v4Revision ? Number(v4Revision) : 0;
    const tongueBoundary = designContractRevision >= 122 || mode !== 'master' && incoming.get('protectedBoundaryVersion') === 'R4';
    if(mode==='master'&&designContractRevision>=117&&designContractRevision<125&&incoming.get('masterRequestKind')!=='saved-retry')return Response.json({error:'网站部件选区已更新到V4.125，请刷新原页面后新建设计；已保存稿可按原计划重试，尚未调用图片服务。'},{status:400});
    if(mode==='master'&&designContractRevision>=123&&incoming.get('concreteSurfaceVersion')!=='concrete-v1')return Response.json({error:'本稿具体部件与形状执行记录缺失，请刷新后新建；尚未调用图片服务。'},{status:400});
    const measuredRestore=mode==='restore_protected'&&designContractRevision>=154;
    if(mode==='restore_protected'&&(designContractRevision<103||incoming.get('protectedRestoreFormat')!==(measuredRestore?ORIGINAL_PART_RESTORE_FORMAT:AUTOMATIC_PROTECTED_RESTORE_FORMAT)||String(incoming.get('imageRoles')||'').includes('RESTORE_REGION_MASK')))
      return Response.json({error:'请刷新到最新网站后点击一键恢复；不需要手动选区，未调用图片服务。'},{status:400});
    requestTag = String(incoming.get('requestTag') || crypto.randomUUID())
      .replace(/[^a-zA-Z0-9_-]/g, '')
      .slice(0, 80);
    const theme = String(incoming.get('theme') || '未命名主题').slice(0, 80);
    const rawStyleDirective = incoming.get('styleDirective');
    const rawDna = incoming.get('dna');
    const consumesCreative = mode === 'master' || mode === 'redesign';
    const dna = consumesCreative && typeof rawDna === 'string' ? rawDna : '';
    if (consumesCreative && ((typeof rawStyleDirective === 'string' && rawStyleDirective.length > 6000) || dna.length > 6000)) return Response.json({error:'完整设计合同超过请求容量，未截断或调用图片服务。',requestTag},{status:400});
    const styleDirective = consumesCreative && typeof rawStyleDirective === 'string' ? rawStyleDirective : '';
    const rawMaterialDirective = incoming.get('materialDirective');
    const materialDirective = consumesCreative && typeof rawMaterialDirective === 'string' ? rawMaterialDirective : '';
    if (materialDirective.length > 2400) return Response.json({error:'独立材质合同超过容量，未截断或调用图片服务。',requestTag},{status:400});
    const angle = String(incoming.get('angle') || '左外侧').slice(0, 40);
    const target = String(incoming.get('targetView') || '');
    let manifest: string;
    try {
      manifest = validateViewRequest(String(incoming.get('referenceVersion') || ''), mode, target, String(incoming.get('imageRoles') || ''), imageCount);
    } catch (error) {
      return Response.json({ error: error instanceof Error ? error.message : '角度协议不完整。', requestTag }, { status: 409 });
    }
    let instruction = String(incoming.get('instruction') || '').slice(
      0,
      1200,
    );
    const currentMaterialRevision=designContractRevision>=153&&['modify','repair'].includes(mode);
    const revisionIntent=currentMaterialRevision?incoming.get('revisionIntent'):undefined;
    if(currentMaterialRevision){
      if(typeof revisionIntent!=='string'||!revisionIntent.trim()||revisionIntent.length>1200)return Response.json({error:'请填写不超过1200字的本次局部返修要求；尚未调用图片服务。',requestTag},{status:400});
      instruction=buildRevisionInstruction(revisionIntent);
    }
    if (mode === 'redesign' && !instruction.trim())
      return Response.json({ error: '请先填写设计稿修改意见。', requestTag }, { status: 400 });
    if (tongueBoundary && ['master','modify','repair','redesign'].includes(mode)) {
      const conflict = [instruction, ...(consumesCreative ? [styleDirective,dna] : [])].map(text=>findTongueDesignConflict(text,designContractRevision)).find(Boolean);
      if (conflict) return Response.json({error:conflict,requestTag},{status:400});
    }
    let revisionMaterialPolicy='';
    if(currentMaterialRevision){
      try{
        const rawContext=incoming.get('revisionMaterialContext');
        if(typeof rawContext!=='string'||rawContext.length>24000)throw Error('本次返修缺少有效材质事实，请刷新后重试；旧设计图片保持，尚未调用图片服务。');
        const context=parseRevisionMaterialContext(JSON.parse(rawContext),target);
        const roles=JSON.parse(String(incoming.get('imageRoles')||'[]')) as string[];
        const originalIndex=roles.indexOf('ORIGINAL_'+target.toUpperCase());
        if(originalIndex<0||target==='left_outer'&&context.sourceOriginalHash!==context.targetOriginalHash)throw Error('返修材质事实与目标原鞋不一致，尚未调用图片服务。');
        if(images[originalIndex]&&await analysisSha256(await images[originalIndex].arrayBuffer())!==context.targetOriginalHash)throw Error('返修目标原鞋已变化，材质事实不能套到其他照片；尚未调用图片服务。');
        const conflict=revisionMaterialConflict(String(revisionIntent),context.facts,target==='left_outer')||laceRevisionSupportIssue(String(revisionIntent),resolveRevisionLaceSupportMaterial(String(revisionIntent),context.laceSupportMaterial));
        if(conflict)throw Error(conflict);
        revisionMaterialPolicy=revisionMaterialContextPrompt(context)+'\n'+revisionMaterialPermissionsPrompt();
      }catch(error){return Response.json({error:error instanceof Error?error.message:'返修材质事实无法读取',requestTag},{status:400});}
    }
    const nonce = String(incoming.get('nonce') || '').slice(0, 160);
    const avoid = String(incoming.get('avoid') || '').slice(0, 6000);
    const rawGeometryCorrection = incoming.get('geometryCorrection');
    const geometryCorrection = (typeof rawGeometryCorrection === 'string' ? rawGeometryCorrection : '').slice(0, 800);
    const innerDesignMode: InnerDesignMode = incoming.get('innerDesignMode') === 'none' ? 'none' : incoming.get('innerDesignMode') === 'mirror_outer' ? 'mirror_outer' : 'end_wrap_only';
    const validDesignSurfaces = new Set(['toe', 'forefoot', 'midfoot', 'quarter', 'heel', 'sidewall', 'logo', 'laces']);
    let designSurfaces: string[] = [];
    try {
      const rawSurfaces = JSON.parse(String(incoming.get('designSurfaceSelection') || '[]'));
      if (Array.isArray(rawSurfaces)) designSurfaces = rawSurfaces.filter((value): value is string => typeof value === 'string' && validDesignSurfaces.has(value));
    } catch { /* missing or malformed surface selection fails closed */ }
    const rawLogoTreatment = String(incoming.get('logoTreatment') || 'original');
    const logoTreatment = ['original', 'recolor', 'promote', 'echo'].includes(rawLogoTreatment) ? rawLogoTreatment : 'original';
    const rawLaceTreatment = String(incoming.get('laceTreatment') || 'original');
    const laceTreatment: LaceTreatment = (['automatic', ...explicitLaceTreatments] as readonly string[]).includes(rawLaceTreatment)
      ? rawLaceTreatment as LaceTreatment
      : 'original';
    if (mode === 'master' && laceTreatment === 'new-eyelets' && designContractRevision >= 79 && designContractRevision < 116
      && incoming.get('masterRequestKind') !== 'saved-retry')
      return Response.json({error:'新增鞋带走线已修正，请刷新至V4.116后开始新稿；尚未调用图片服务。',requestTag},{status:400});
    if (mode === 'master' && designContractRevision >= 82 && designContractRevision <139 && (incoming.get('referenceInputPolicy') !== 'relationship-only-v482' || JSON.parse(String(incoming.get('imageRoles') || '[]')).includes('DESIGN_REFERENCE')))
      return Response.json({error:'新主图只接收当前原鞋与其细节证据；完整参考鞋不能进入图片编辑输入，尚未调用生图。',requestTag},{status:400});
    const originalOnlyMaster = mode==='master' && designContractRevision>=ORIGINAL_ONLY_MASTER_REVISION;
    let visualReferencePlan:import('@/lib/reference-image-plan').ReferenceImagePlan|undefined;
    if (mode==='master' && designContractRevision>=139) {
      try {
        const policy = incoming.get('referenceInputPolicy');
        const roles = JSON.parse(String(incoming.get('imageRoles')||'[]')) as string[];
        const prepareOnly = transport==='prepare-direct';
        if (originalOnlyMaster) {
          await validateOriginalOnlyMasterInput(policy,roles,incoming.get('targetOriginalHash'),incoming.has('visualReferencePlan'),prepareOnly?undefined:images);
        } else {
          if (policy!==VISUAL_REFERENCE_POLICY&&policy!==RELATIONSHIP_ONLY_REFERENCE_POLICY) throw Error('新稿参考策略缺失');
          if (policy===RELATIONSHIP_ONLY_REFERENCE_POLICY&&(incoming.has('visualReferencePlan')||roles.includes('DESIGN_REFERENCE'))) throw Error('自由创作不能混入参考图片');
          visualReferencePlan = await validateVisualReferenceInput(incoming.get('visualReferencePlan'),roles,images,prepareOnly);
          if (policy===VISUAL_REFERENCE_POLICY&&!visualReferencePlan) throw Error('参考驱动稿缺少实际参考图片，未调用生图');
          if (designContractRevision>=149&&visualReferencePlan?.selection==='manual') throw Error('手选参考只传已提炼的设计关系，不能附完整参考图，未调用生图');
        }
      } catch(error) {
        return Response.json({error:error instanceof Error?error.message:'参考图输入不一致',requestTag},{status:400});
      }
    }
    if (mode === 'master' && designContractRevision >= 58 && !materialDirective.startsWith('MATERIAL_PERMISSIONS_V1：')) return Response.json({error:'本稿独立材质合同缺失，请重新生成方案；未调用图片服务。',requestTag},{status:400});
    const dLaceNewMaster = mode === 'master' && designContractRevision >= 42;
    if(mode==='master'&&designContractRevision>=153&&incoming.get('laceMaterialPolicy')!=='fixed-support-v4153')return Response.json({error:'本稿缺少按固定支撑判断的鞋带材质策略，请刷新后新建设计；尚未调用图片服务。',requestTag},{status:400});
    let laceAttachment;
    const rawAttachment = incoming.get('laceAttachment');
    if (typeof rawAttachment === 'string' && rawAttachment && rawAttachment !== 'null') {
      let parsed: unknown;
      try { parsed = JSON.parse(rawAttachment); } catch { return Response.json({error:'鞋带连接合同无法读取，未调用图片服务。',requestTag},{status:400}); }
      const checked = validateLaceAttachmentContract(parsed);
      if (!checked.valid) return Response.json({error:`鞋带连接合同无效：${checked.issues.join('；')}`,requestTag},{status:400});
      laceAttachment = parseLaceAttachmentContract(parsed);
      if (laceAttachment?.treatment !== laceTreatment) return Response.json({error:'鞋带动作与连接合同不一致，未调用图片服务。',requestTag},{status:400});
    }
    let laceDesignNeed;
    const rawNeed=incoming.get('laceDesignNeed');
    if(typeof rawNeed==='string' && rawNeed && rawNeed!=='null') {
      let parsed:unknown;try{parsed=JSON.parse(rawNeed);}catch{return Response.json({error:'鞋带设计需要合同无法读取，未调用图片服务。',requestTag},{status:400});}
      laceDesignNeed=parseLaceDesignNeed(parsed);
      if(!laceDesignNeed || mode==='master' && !validateLaceDesignNeedAction(laceDesignNeed,laceTreatment)) return Response.json({error:'本稿缺少新增带体的设计用途，请保留原带或先确定具体空间关系。',requestTag},{status:400});
    }
    let laceEntityPlan;
    const rawEntities=incoming.get('laceEntityPlan');
    if(typeof rawEntities==='string' && rawEntities && rawEntities!=='null') {
      let parsed:unknown;try{parsed=JSON.parse(rawEntities);}catch{return Response.json({error:'鞋带逐根实体合同无法读取，未调用图片服务。',requestTag},{status:400});}
      laceEntityPlan=parseLaceEntityPlan(parsed);
      // A supplied new entity graph has one attachment authority. Never create a
      // second default route beside its embedded anchor graph.
      if(mode==='master' && !laceAttachment && laceEntityPlan?.attachment) laceAttachment=laceEntityPlan.attachment;
      const checked=validateLaceEntityPlan(parsed,mode==='master'?{treatment:laceTreatment,attachment:laceAttachment}:{});
      if(!checked.valid || mode==='master' && ['external-loops','external-hangers','new-eyelets'].includes(laceTreatment) && !laceAttachment)
        return Response.json({error:`鞋带逐根实体合同无效：${checked.issues.join('；') || '新外层实体缺少唯一连接路线'}`,requestTag},{status:400});
    }
    if(mode==='master'&&designContractRevision>=139&&laceTreatment==='new-eyelets'){const hash=String(incoming.get('targetOriginalHash')||'');const issues=originalLaceMethodRequestIssues(laceAttachment,{targetOriginalHash:hash,intent:String(incoming.get('laceMethodIntent')||''),requireSupportMaterial:designContractRevision>=153});if(!/^[a-f0-9]{64}$/.test(hash))issues.push('缺少本款原鞋摘要');if(transport!=='prepare-direct'&&images[0]&&await analysisSha256(await images[0].arrayBuffer())!==hash)issues.push('实际原鞋与鞋带方法不一致');if(issues.length)return Response.json({error:issues.join('；'),requestTag},{status:400});}
    if (dLaceNewMaster) {
      if (!laceEntityPlan) return Response.json({error:'新稿缺少逐根鞋带实体计划，未调用图片服务。',requestTag},{status:400});
      if(designContractRevision>=79 && laceTreatment==='new-eyelets' && !laceAttachment?.fixing)
        return Response.json({error:'新增孔方案缺少小黑绳固定环；外层粗带不能直接穿新增孔，尚未调用图片服务。',requestTag},{status:400});
      if(designContractRevision>=81 && designContractRevision<139 && laceTreatment==='new-eyelets' && (laceAttachment?.path.visualShape!=='continuous-return-arcs' || !laceAttachment.anchors.every(a=>a.kind==='reinforced-metal-eyelet')))
        return Response.json({error:'新孔外层带须采用金属孔→细黑绳环→连续大弧线与前端回弯；不能回退为直接穿孔或常规短X，未调用图片服务。',requestTag},{status:400});
      if (designContractRevision >= 115 && designContractRevision<139 && laceTreatment === 'new-eyelets' && laceAttachment
        && JSON.stringify(laceAttachment.path.orderedAnchorIds) !== JSON.stringify(frontReturnLaceRoute(laceAttachment.anchors)))
        return Response.json({error:'新增带须沿两路跨舌并在最前端连成完整回程，当前仍是逐排串孔路线，尚未调用图片服务。',requestTag},{status:400});
      if (!originalOnlyMaster && designContractRevision >= 113 && laceTreatment === 'new-eyelets'
        && (!(designContractRevision >= 114 ? approvedLacePhotoKey(laceAttachment) : laceMethodGuideKey(laceAttachment))
          || !JSON.parse(String(incoming.get('imageRoles') || '[]')).includes(LACE_METHOD_GUIDE_ROLE)
          || incoming.get('laceMethodGuideVersion') !== (designContractRevision >= 139 ? laceMethodPhotoVersion(laceAttachment) : designContractRevision >= 114 ? APPROVED_LACE_PHOTO_VERSION : LACE_METHOD_GUIDE_VERSION)
          || incoming.get('laceMethodGuideKey') !== (designContractRevision >= 114 ? approvedLacePhotoKey(laceAttachment) : laceMethodGuideKey(laceAttachment))))
        return Response.json({error:'本稿认可鞋带参考缺失或与走线不一致，尚未调用图片服务。',requestTag},{status:400});
      if (designContractRevision >= 114 && ['external-loops','external-hangers','forefoot-wrap'].includes(laceTreatment))
        return Response.json({error:'当前新稿采用已确认的打孔黑绳环外层带或原孔双带方法，请刷新页面使用新版鞋带方案；尚未调用图片服务。',requestTag},{status:400});
      if (designContractRevision >= 75 && ['recolor','replace-gauge','front-back','double-existing','forefoot-wrap'].includes(laceTreatment) && laceEntityPlan.originalSystem !== 'ordinary')
        return Response.json({error:'本稿未确认普通可拆鞋带，不能改色、替换或重排原闭合系统；未调用图片服务。',requestTag},{status:400});
      if(designContractRevision>=79 && laceTreatment==='front-back' && (!laceEntityPlan.zones || laceEntityPlan.partition!=='confirmed-original-hole-zones'))
        return Response.json({error:'前后双带须先确认目标鞋原孔总排数及前后分界，尚未调用图片服务。',requestTag},{status:400});
      if (designContractRevision >= 69 && laceTreatment === 'front-back' && !laceEntityPlan.partition)
        return Response.json({error:'本稿前后双色鞋带缺少连续孔区分配，请重新生成方案；未调用图片服务。',requestTag},{status:400});
      if (['external-loops','external-hangers','new-eyelets','replace-gauge'].includes(laceTreatment)
        && (!laceAttachment || !isDLaceSourceForAction(laceTreatment,laceAttachment.sourceIds)))
        return Response.json({error:'当前鞋带连接计划缺少对应 D 组照片方法依据，未调用图片服务。',requestTag},{status:400});
      const symmetryIssues = dNewEyeletSymmetryIssues(laceAttachment);
      if (symmetryIssues.length) return Response.json({error:`新增孔须按每只鞋内外两侧对称：${symmetryIssues.join('；')}`,requestTag},{status:400});
      if (designContractRevision >= 43) {
        const placementIssues = dNewEyeletPlacementIssues(laceAttachment);
        if (placementIssues.length) return Response.json({error:`新增孔必须沿原鞋眼邻近的闭合补强边缘：${placementIssues.join('；')}`,requestTag},{status:400});
      }
      if (designContractRevision >= 87 || designContractRevision >= 44 && laceTreatment === 'new-eyelets') {
        let selections: unknown;
        try { selections = JSON.parse(String(incoming.get('laceMaterialSelections') || 'null')); } catch { /* invalid material evidence fails closed */ }
        if (!Array.isArray(selections) || !selections.every(item => typeof item === 'string'))
          return Response.json({error:'缺少本稿有效材质选择，尚未调用生图。',requestTag},{status:400});
        const issue = laceMaterialActionIssue(laceTreatment, selections,designContractRevision>=153?{policy:'fixed-support-v4153',support:laceAttachment?.originalMethod?.supportMaterial?{material:laceAttachment.originalMethod.supportMaterial,evidence:'user-confirmed'}:undefined,originalSystem:laceEntityPlan?.originalSystem}:undefined);
        if (issue) return Response.json({error:issue,requestTag},{status:400});
      }
    }
    if (JSON.parse(String(incoming.get('imageRoles') || '[]')).includes(LACE_METHOD_GUIDE_ROLE)
      && (mode !== 'master' || designContractRevision < 113 || laceTreatment !== 'new-eyelets'))
      return Response.json({error:'鞋带连接示意图与当前操作不匹配，尚未调用图片服务。',requestTag},{status:400});
    const ruleConflicts = validateDesignRuleRequest(`${instruction}\n${mode === 'master' ? styleDirective + '\n' + dna : ''}`, {laceTreatment});
    if (ruleConflicts.length) return Response.json({error:ruleConflicts.join('；'),requestTag},{status:400});
    const holeConflict = findLaceHoleLimitConflict(`${instruction}\n${mode === 'master' ? styleDirective + '\n' + dna : ''}`);
    if (holeConflict) return Response.json({error:holeConflict,requestTag},{status:400});
    const logoAuthorized = mode === 'master' && designSurfaces.includes('logo') && logoTreatment !== 'original';
    let originalLogoPlan;
    if (mode === 'master' && incoming.get('originalLogoPlan')) {
      const raw = incoming.get('originalLogoPlan');
      try {
        if (typeof raw !== 'string' || raw.length > 7000) throw Error('LOGO 标注超出容量');
        originalLogoPlan = assertLogoPlanSource(JSON.parse(raw), String(incoming.get('targetOriginalHash') || ''));
        if (!originalLogoPlan) throw Error('LOGO 标注无法读取');
        if (transport !== 'prepare-direct' && images[0] && await analysisSha256(await images[0].arrayBuffer()) !== originalLogoPlan.sourceHash)
          throw Error('LOGO 标注不属于实际上传原鞋');
        if (logoAuthorized && originalLogoPlan.marks.length && !originalLogoPlan.marks.some(mark => mark.editable))
          throw Error('人工标注均保持原样，请核对 LOGO 选区');
      } catch (error) { return Response.json({error:error instanceof Error ? error.message : 'LOGO 标注无效，未调用生图。',requestTag},{status:400}); }
    }
    if (['master','modify','repair','redesign'].includes(mode) && replacesOriginalLogo(instruction))
      return Response.json({error:'Logo可改色、渐变和表面效果，不能删除或用图形替换原标本体；尚未调用图片服务。',requestTag},{status:400});
    let semanticPositionRequest=false;
    if(incoming.has('positionDesignSelection')){
      const raw=incoming.get('positionDesignSelection');
      try{semanticPositionRequest=typeof raw==='string'&&raw.length<=6000&&JSON.parse(raw)?.version===2;}catch{/* frozen selection validation reports malformed input below */}
      if(semanticPositionRequest&&designContractRevision<156)return Response.json({error:'语义子部件需要V4.156及其独立任务合同；旧位置稿保持原协议。',requestTag},{status:400});
    }
    let componentPlan: OriginalComponentPlan | undefined;
    if (mode === 'master' && designContractRevision >= 62) {
      const raw = incoming.get('originalComponentPlan');
      let parsed: unknown;
      try { if (typeof raw === 'string' && raw.length <= 12000) parsed = JSON.parse(raw); } catch { /* rejected below */ }
      let selectedMaterials:unknown;try{selectedMaterials=JSON.parse(String(incoming.get('laceMaterialSelections')||'[]'));}catch{/* rejected by scoped validation */}
      const issues = validateOriginalComponentPlan(parsed, designSurfaces, logoAuthorized, designContractRevision>=118?{required:true,allowLeatherInset:designContractRevision>=142&&incoming.has('originalPartMap'),requireColors:designContractRevision>=119,numbered:designContractRevision>=137&&(designContractRevision<139||incoming.has('positionDesignSelection')||incoming.has('originalPartMap')),scopeProtocol:semanticPositionRequest?'position-components-v4156':designContractRevision>=139?(incoming.has('positionDesignSelection')?'position-materials-v4139':'material-regions-v4139'):incoming.has('positionDesignSelection')?'position-materials-v4138':'material-regions-v4137',materials:Array.isArray(selectedMaterials)?selectedMaterials.filter((m):m is string=>typeof m==='string'):[],taskCard:styleDirective}:undefined);
      if (issues.length) return Response.json({error:issues.join('；'),requestTag},{status:400});
      componentPlan = parsed as OriginalComponentPlan;
      if(componentPlan.partProtocol==='position-components-v4156'&&(!semanticPositionRequest||designContractRevision<156))return Response.json({error:'语义子部件合同缺少对应的本鞋逐行选择。',requestTag},{status:400});
      if(designContractRevision<137&&componentPlan.partProtocol)return Response.json({error:'逐编号材质合同与旧稿协议不匹配'},{status:400});
    }
    let manualParts:ManualPartMap|undefined,partEditMask:File|undefined,partExecution:PartExecutionPlan|undefined;
    let positionSelection:PositionSelection|undefined,positionExecution:PartExecutionPlan|undefined;
    const maskMode=partMaskTransportMode({logoTreatment:String(incoming.get('logoTreatment')||'original'),laceTreatment:String(incoming.get('laceTreatment')||'original')});
    const hasPartGuide=JSON.parse(String(incoming.get('imageRoles')||'[]')).includes(MANUAL_PART_MAP_ROLE);
    if(incoming.has('positionDesignSelection')){
      try{
        if(mode!=='master'||designContractRevision<138||!componentPlan||incoming.has('originalPartMap')||hasPartGuide||incoming.has('partEditMask'))throw Error('按位置设计与圈选范围不能混用');
        const raw=incoming.get('positionDesignSelection'),hash=String(incoming.get('targetOriginalHash')||'');
        if(typeof raw!=='string'||raw.length>6000||!/^[a-f0-9]{64}$/.test(hash))throw Error('按位置设计缺少原鞋或位置材质记录');
        positionSelection=freezePositionSelection(JSON.parse(raw),hash);
        if(positionSelection.version===2&&(designContractRevision<156||componentPlan.partProtocol!=='position-components-v4156'))throw Error('语义子部件与本稿版本或独立执行合同不一致');
        if(!positionSelection.sourceHash||JSON.stringify(positionSelection)!==raw)throw Error('位置材质记录未冻结到本次原鞋');
        const body=designSurfaces.filter(s=>!['logo','laces'].includes(s));
        if(JSON.stringify([...body].sort())!==JSON.stringify(positionDesignSurfaces(positionSelection).sort()))throw Error('位置任务与实际所选设计位置不一致');
        const materials=JSON.parse(String(incoming.get('laceMaterialSelections')||'[]'));
        if(JSON.stringify([...materials].sort())!==JSON.stringify(positionDesignMaterials(positionSelection).sort()))throw Error('位置任务与实际材质选择不一致');
        if(transport!=='prepare-direct'&&(!images[0]||await analysisSha256(await images[0].arrayBuffer())!==hash))throw Error('位置任务不属于实际上传原鞋');
        positionExecution=compilePositionExecution(positionSelection,componentPlan,designContractRevision);
        if(incoming.get('positionExecutionPlan')!==JSON.stringify(positionExecution))throw Error('所选位置的底色、形状、工艺或覆盖任务缺失／不一致');
        const issues=numberedSurfaceTaskIssues(styleDirective,positionExecution,componentPlan.partMethods);if(issues.length)throw Error(issues.join('；'));
      }catch(error){return Response.json({error:error instanceof Error?error.message:'按位置任务无法读取，尚未调用生图',requestTag},{status:400});}
    }
    if(incoming.has('originalPartMap')||hasPartGuide){
      try{
        if(mode!=='master'||designContractRevision<123||!hasPartGuide||typeof incoming.get('originalPartMap')!=='string'||String(incoming.get('originalPartMap')).length>2000000)throw Error('部件分区与本次主稿协议不匹配');
        manualParts=assertManualPartSource(JSON.parse(String(incoming.get('originalPartMap'))),String(incoming.get('targetOriginalHash')||''));
        if(!manualParts||!manualParts.parts.length||!componentPlan)throw Error('部件分区缺少原图或实际执行层');
        const insetIssue=sidewallLeatherInsetRequestIssue(manualParts,designContractRevision);if(insetIssue)throw Error(insetIssue);
        if(manualParts.parts.some(p=>p.candidate&&p.kind==='surface'))throw Error('尚未确认的候选不能进入生图任务');
        if(manualParts.version===2){if(designContractRevision<124)throw Error('像素部件选区需使用新协议');if(manualParts.parts.some(p=>p.selected))partEditMask=await decodePartEditMask(incoming.get('partEditMask'),incoming.get('partEditMaskHash'),designContractRevision>=125?{selection:selectedPartMask(manualParts),originalSize:JSON.parse(String(incoming.get('partOriginalSize')||'null'))}:undefined);if(designContractRevision>=125&&partEditMask){const size=JSON.parse(String(incoming.get('partOriginalSize')||'null'));if(!size||!Number.isInteger(size.width)||!Number.isInteger(size.height))throw Error('遮罩缺少原图尺寸绑定');if(transport!=='prepare-direct'){const actual=imageDimensions(new Uint8Array(await images[0].arrayBuffer()));if(actual.width!==size.width||actual.height!==size.height)throw Error('遮罩记录与实际原图尺寸不一致');}};}
        if(manualParts.flow&&JSON.stringify(manualParts.parts.filter(p=>p.selected).map(partMaterialAction))!==incoming.get('partMaterialPlan'))throw Error('逐区材质任务与圈选记录不一致，请重新保存本区');
        if(designContractRevision>=134){
          partExecution=compilePartExecution(manualParts,componentPlan,designContractRevision>=135,designContractRevision);
          if(!manualParts.flow||incoming.get('partExecutionPlan')!==JSON.stringify(partExecution))throw Error('逐区编号、用色或覆盖任务缺失／不一致，不能跳过某一选区');
          if(incoming.get('partGuideVersion')!=='numbered-crops-v4134'||incoming.get('partCropManifest')!==JSON.stringify(partDetailCropRegions(manualParts)))throw Error('逐区原鞋放大定位缺失或与像素范围不符');
          if(designContractRevision>=135){const issues=numberedSurfaceTaskIssues(styleDirective,partExecution,componentPlan.partMethods);if(issues.length)throw Error(issues.join('；'));}
        }
        const selected=manualPartSelection(manualParts),bodyScope=designSurfaces.filter(s=>['toe','forefoot','midfoot','quarter','heel','sidewall'].includes(s));
        if(manualParts.parts.some(isConfirmedSidewallLeatherInset)||componentPlan.sidewall?.materials.includes('leather')){
          const actual=manualPartMaterialScope(manualParts)?.sidewall||[];
          if(!manualParts.parts.some(isConfirmedSidewallLeatherInset)||JSON.stringify([...actual].sort())!==JSON.stringify([...(componentPlan.sidewall?.materials||[])].sort()))throw Error('非接地皮革嵌片与本稿侧墙材质合同不一致；只能设计各编号自己的实际材料');
        }
        if(bodyScope.length!==selected.surfaces.length||bodyScope.some(s=>!selected.surfaces.includes(s as typeof selected.surfaces[number])))throw Error('部件点选与本稿鞋身位置不一致，不能用大区域开关扩大或跳过部件');
        const materials=JSON.parse(String(incoming.get('laceMaterialSelections')||'[]'));
        for(const p of manualParts.parts.filter(p=>p.kind==='surface'&&p.selected)){
          if(!materials.includes(p.material))throw Error('部件材质未进入本稿权限');
          const row=componentPlan.colorActions?.rows.find(r=>r.resource==='region:'+p.surface);
          if(p.surface!=='sidewall'&&!row)throw Error('所选部件缺少实际改色或图形安排');
          if(row&&!manualParts.flow&&surfaceMaterialCapability([p.material],p.surface)==='limited'&&row.effects.some(e=>e.craft!=='sparse-surface-trace'))throw Error('所选部件的实际材质仅支持局部低覆盖，与本方案工艺冲突');
        }
        const guideHash=String(incoming.get('manualPartGuideHash')||'');if(!/^[a-f0-9]{64}$/.test(guideHash))throw Error('部件查找图缺少内容绑定');
        if(transport!=='prepare-direct'){
          if(await analysisSha256(await images[0].arrayBuffer())!==manualParts.sourceHash)throw Error('部件分区不属于实际上传原鞋');
          if(await analysisSha256(await images[images.length-1].arrayBuffer())!==guideHash)throw Error('部件查找图内容与本稿记录不一致');
        }
      }catch(error){return Response.json({error:(error instanceof Error?error.message:'部件分区无效')+'；尚未调用图片服务。',requestTag},{status:400});}
    }
    if(mode==='master'&&componentPlan?.sidewall?.materials.includes('leather')&&!manualParts?.parts.some(isConfirmedSidewallLeatherInset))return Response.json({error:'非接地皮革嵌片须在原鞋上独立圈选并确认，皮革材料列表不能开放整段中底；尚未调用图片服务。'},{status:400});
    if(mode==='master'&&designContractRevision>=127&&designSurfaces.some(s=>['toe','forefoot','midfoot','quarter','heel','sidewall'].includes(s))&&!manualParts?.flow&&!positionSelection)return Response.json({error:'本稿鞋身设计缺少逐区确认记录，请在原图圈选并确认位置材质；尚未调用图片服务。'},{status:400});
    if(incoming.has('partEditMask')&&manualParts?.version!==2)return Response.json({error:'编辑遮罩未绑定本稿有效像素选区，未调用图片服务。'},{status:400});
    let shoeAnalysis: ShoePhotoAnalysis | undefined;
    let analyzedCarriers: ReturnType<typeof validateAnalyzedCarriers> | undefined;
    const rawAnalysis=incoming.get('shoeAnalysis');
    if(['master','view'].includes(mode) && typeof rawAnalysis==='string' && rawAnalysis!=='null' && rawAnalysis.length>0) {
      try {
        if(typeof rawAnalysis!=='string' || rawAnalysis.length>26000) throw new Error('缺少当前原鞋的有效分析，未开始生图。');
        shoeAnalysis=parseShoePhotoAnalysis(JSON.parse(rawAnalysis));
        const expected=shoeAnalysis.photos.find(p=>p.viewId===target);
        const providedDigest=String(incoming.get('targetOriginalDigest') || '');
        if(!expected || providedDigest!==expected.sha256) throw new Error('历史观察记录与本次目标照片不一致，请使用该稿保存的原鞋照片或新建设计。');
        if(transport!=='prepare-direct') {
          const roles=JSON.parse(String(incoming.get('imageRoles') || '[]')) as string[];
          const original=images[roles.indexOf('ORIGINAL_'+target.toUpperCase())];
          if(!original || await analysisSha256(await original.arrayBuffer())!==expected.sha256) throw new Error('原鞋照片已更换，旧分析不能用于本次生成。');
        }
        if(mode==='master') {
          const materialSelection=JSON.parse(String(incoming.get('laceMaterialSelections') || '[]')) as string[];
          if(JSON.stringify([...materialSelection].sort())!==JSON.stringify([...shoeAnalysis.materials].sort())) throw new Error('历史观察记录与材质不一致，请沿用该稿材质或新建设计。');
          if(designSurfaces.some(id=>!analysisSurfaces(shoeAnalysis!,designSurfaces as import('@/lib/shoe-design-opportunity').DesignSurfaceId[]).includes(id as import('@/lib/shoe-design-opportunity').DesignSurfaceId))) throw new Error('历史观察记录中没有所选位置的相容载体，请沿用该稿位置或新建设计。');
          analyzedCarriers=validateAnalyzedCarriers(JSON.parse(String(incoming.get('analyzedCarriers') || '[]')),shoeAnalysis,componentPlan?.bindings || []);
        }
      } catch(error) {return Response.json({error:error instanceof Error?error.message:'原鞋分析无效，未开始生图。',requestTag},{status:400});}
    }
    const activeSurfaceIds = designSurfaces.filter(id => (id !== 'logo' || logoAuthorized) && (id !== 'laces' || laceTreatmentChangesSurface(laceTreatment)));
    if (mode === 'master' && laceTreatmentChangesSurface(laceTreatment) && !activeSurfaceIds.includes('laces')) activeSurfaceIds.push('laces');
    if (mode === 'master' && activeSurfaceIds.length === 0)
      return Response.json({ error: '请明确勾选至少一个有效设计位置；如果只选择 Logo，请再选择具体设计动作。', requestTag }, { status: 400 });
    let logoAuthorization = mode === 'master' ? logoSurfacePrompt(logoAuthorized, logoTreatment, activeSurfaceIds.filter(id => !['logo','laces'].includes(id)).map(id => DESIGN_SURFACE_LABELS[id]), 'master', tongueBoundary) : '';
    if (mode === 'master') {
      const build = Number(String(incoming.get('clientBuild') || '').replace('V4.', ''));
      const recolor = logoAuthorized && logoTreatment === 'recolor';
      let palette: string[] = [];
      if (recolor && build >= 110) {
        try { palette = parseLogoDesignPalette(JSON.parse(String(incoming.get('logoDesignPalette') || '[]'))); }
        catch { /* The main task palette remains authoritative. */ }
      }
      logoAuthorization += originalLogoSelectionPrompt(originalLogoPlan, logoAuthorized,
        recolor && build >= 108 ? theme : undefined,
        recolor && build >= 110 ? {
          palette,
          letterFinishes: build >= 112,
          selectedSurfaces: activeSurfaceIds,
          cartoon: incoming.get('logoCartoonEligible') === 'true'
            && activeSurfaceIds.some(id => ['forefoot', 'midfoot', 'quarter', 'toe', 'heel'].includes(id)),
        } : undefined);
    }
    let prompt = measuredRestore
      ? `${originalPartRestorePrompt()}\nIMAGE ROLE MANIFEST:\n${manifest}`
      : buildPrompt(mode as ImageMode, theme, styleDirective, dna, angle, instruction, nonce, avoid, target as FinishedViewId, manifest, geometryCorrection, innerDesignMode, materialDirective, designContractRevision>=117 || tongueBoundary,designContractRevision>=119 || tongueBoundary,tongueBoundary,revisionMaterialPolicy);
    if(mode==='master' && (designContractRevision>=68 || shoeAnalysis)) prompt=prompt.replace(masterExecution,compactMasterExecution(originalOnlyMaster));
    if(shoeAnalysis) {
      prompt=shoeAnalysisPrompt(shoeAnalysis,target,analyzedCarriers)+'\n'+prompt;
    }
    if (JSON.parse(String(incoming.get('imageRoles') || '[]')).includes(ORIGINAL_DETAIL_BOARD_ROLE)) {
      const markedLogoBoard = mode === 'master' && logoAuthorized
        && originalLogoPlan?.marks.some(mark => mark.editable)
        && incoming.get('originalDetailKind') === 'marked-logo-crops';
      const detailInstruction = markedLogoBoard
        ? '放大图是同一左外侧原图的圈选裁切。ORIGINAL LOGO 编号对应 LOGO_TARGETS_V1 的同号项目。用放大图核对原标完整笔画、负形和位置。逐项完成已授权的外观动作，改色、渐变或表面效果须在整鞋图可辨。原标外观沿字形或徽记本体处理。空心原标内部鞋面按本稿另行授权的色面安排执行，保留载体结构与保护件。放大图中的旧颜色只作比对。输出一张整鞋图。'
        : mode === 'master' && designContractRevision >= 166 ? originalMasterDetailEvidenceInstruction166 : originalDetailEvidenceInstruction;
      prompt += `\nORIGINAL DETAIL EVIDENCE: ${detailInstruction}`;
      if (mode === 'master' && logoAuthorized && !markedLogoBoard)
        prompt += '\n主图中获准编辑的原标按 LOGO 动作改变外观。细节证据中的原色约束仅适用于未授权原标和保护件。';
    }
    const regionAuthority = designContractRevision>=SINGLE_REGION_AUTHORITY_REVISION && Boolean(partExecution||positionExecution);
    if (componentPlan) prompt += `\n${originalComponentPrompt(componentPlan,regionAuthority)}`;
    if (mode === 'master') {
      const authorized = activeSurfaceIds.map(id => DESIGN_SURFACE_LABELS[id]);
      const excluded = Object.entries(DESIGN_SURFACE_LABELS).filter(([id]) => !activeSurfaceIds.includes(id)).map(([, label]) => label);
      const preserveOnly=designContractRevision>=86 && laceTreatment==='original';
      const laceAction=designContractRevision>=117?compileLockedLacingRules({stage:'master',treatment:laceTreatment,plan:laceEntityPlan,attachment:laceAttachment,need:laceDesignNeed}):preserveOnly?'保持原鞋全部鞋带与闭合系统原样，包括原有花色、数量、规格、可见穿法、端头、遮挡与原固定件；不新增、换色、换规格、加孔或改穿法。':laceTreatmentPrompt(laceTreatment, 'master', laceAttachment);
      if (!regionAuthority) prompt += `\n\nAREAS: Change only [${authorized.join('、') || '无'}]; keep [${excluded.join('、') || '无'}] unchanged. Apply each eligible selected area; lower heel panel requires its own selection.`;
      prompt += `\n${designContractRevision>=117?'':'LACING ACTION: '}${laceAction}${dLaceNewMaster && designContractRevision<117 ? `\n${dLaceMasterPrompt(laceTreatment,laceAttachment?.sourceIds,designContractRevision >= 44,Boolean(laceAttachment?.fixing))}` : ''}`;
      if (designContractRevision >= 113 && designContractRevision < 117 && laceTreatment === 'new-eyelets') prompt += `\n${designContractRevision >= 114 ? approvedLacePhotoExecutionInstruction(designContractRevision) : laceMethodGuideInstruction}`;
    }
    if (mode === 'view' && incoming.get('designAuthority') === 'current-master-image') {
      let knownSurfaces = designSurfaces;
      if (incoming.get('revisionScopeStatus') !== 'recorded-edits') {
        try { const rawHints = incoming.get('knownRevisionSurfaceSelection'); const hints: unknown = JSON.parse(typeof rawHints === 'string' ? rawHints : '[]'); knownSurfaces = Array.isArray(hints) ? hints.filter((id): id is string => typeof id === 'string' && validDesignSurfaces.has(id)) : []; } catch { knownSurfaces = []; }
      }
      prompt += `\n${revisedMasterScopePrompt(incoming.get('revisionScopeStatus') === 'recorded-edits' ? 'recorded-edits' : 'legacy-review-required', knownSurfaces)}`;
      // Unknown historical scope is not authority to restore an already
      // approved Logo color. Identity still comes from the target original.
      const recordedLogoScope = incoming.get('revisionScopeStatus') === 'recorded-edits';
      logoAuthorization = logoSurfacePrompt(!recordedLogoScope || knownSurfaces.includes('logo'), 'current-master', knownSurfaces, 'view', tongueBoundary);
    } else if (mode === 'view' && incoming.has('designSurfaceSelection')) {
      const viewLogoAuthorized = designSurfaces.includes('logo') && logoTreatment !== 'original';
      // Laces follow the approved image state, including named revisions, separately from surface-art permissions.
      const viewSurfaceIds = designSurfaces.filter(id => id !== 'laces' && (id !== 'logo' || viewLogoAuthorized));
      const authorized = viewSurfaceIds.map(id => DESIGN_SURFACE_LABELS[id]);
      const excluded = Object.entries(DESIGN_SURFACE_LABELS).filter(([id]) => id !== 'laces' && !viewSurfaceIds.includes(id)).map(([, label]) => label);
      const heelTransferRule = viewSurfaceIds.includes('heel')
        ? 'The independent lower heel panel may receive only a visible, matching master delta; do not add or complete one.'
        : 'The independent lower heel panel is unselected and stays original; a neighboring stripe or color endpoint cannot authorize heel design.';
      prompt += `\n\nVIEW DELTA: Copy only existing master changes that reach the same visible surface; no new design. Authorized=${authorized.join('、') || '无'}; unchanged=${excluded.join('、') || '全部'}. ${heelTransferRule} Heel loop/collar/lining/tread stay original. No source change, no transfer.`;
      logoAuthorization = logoSurfacePrompt(viewLogoAuthorized, logoTreatment, viewSurfaceIds, 'view', tongueBoundary);
    } else if (mode === 'view') {
      // Historical requests without selection metadata still preserve every
      // target-original mark while transferring only approved appearance.
      logoAuthorization = logoSurfacePrompt(true, 'current-master', [], 'view', tongueBoundary);
    }
    if (['modify','redesign','repair'].includes(mode)) logoAuthorization = logoSurfacePrompt(true, 'named-correction', [], 'revision', tongueBoundary);
    // One original-mark authority, before creative plans in every transport.
    // It is semantic guidance, not an image mask or automated visual verdict.
    if (logoAuthorization) prompt = `ORIGINAL IDENTITY\n${logoAuthorization}\n${prompt}`;
    // One shared physical-shoe authority for direct preparation and server relay.
    // Does not recompile saved creative plans or claim visual verification.
    if (mode === 'master') {
      const identityLock = masterReferenceIdentityPrompt(JSON.parse(String(incoming.get('imageRoles') || '[]')),designContractRevision>=82&&!(designContractRevision>=139&&visualReferencePlan),designContractRevision>=114,originalOnlyMaster);
      if (identityLock) prompt = `${identityLock}\n${prompt}`;
    }
    if(designContractRevision<117) {
    if(laceEntityPlan) prompt += mode==='master'&&designContractRevision>=86&&laceTreatment==='original'
      ? `\nLACE_ENTITY_PLAN_V1 treatment=original; originalSystem=${laceEntityPlan.originalSystem}; role=preserved。按当前原图逐根保留全部原带与闭合系统；隐藏段不补造，交叉仅保持原遮挡。此合同只核对原件，不授权新增带、孔、环、换色或改规格。`
      : `\n${laceEntityPlanPrompt(laceEntityPlan,mode==='master'?'master':mode==='view'?'view':'revision',mode==='master' && designContractRevision>=116)}`;
    else if(mode!=='restore_protected') prompt += '\n本次未提供逐根实体合同：不据此假称连续性已验证，也不重新规划已批准鞋带；按当前主图／本次明确动作逐根核对。';
    if(mode==='master' && laceDesignNeed && laceTreatment!=='original') prompt += `\n${laceDesignNeedPrompt(laceDesignNeed)}`;
    if (mode === 'view') prompt += `\n${laceTreatmentPrompt(laceTreatment, 'view', laceAttachment)}`;
    if (mode === 'modify' || mode === 'repair' || mode === 'redesign') prompt += `\n${laceTreatmentPrompt(laceTreatment, 'revision', laceAttachment)}`;
    } else if(mode==='view'||['modify','repair','redesign'].includes(mode)) {
      prompt += `\n${compileLockedLacingRules({stage:mode==='view'?'view':'revision',treatment:laceTreatment,plan:laceEntityPlan,attachment:laceAttachment,...(currentMaterialRevision?{materialPolicy:'fixed-support-v4153' as const}:{})})}`;
    }
    if(mode==='master'&&designContractRevision>=139){prompt=prompt.replace('全层是一套构图，主载体领读，连续区域从属。','仅同一联动组共用构图；单独设计区执行本区主形、颜色和工艺，不继承别组主图案。');if(visualReferencePlan){
        const manual=designContractRevision>=148&&visualReferencePlan.selection==='manual';
        if(manual)prompt=prompt.replace('、原落位或配色。','或原落位。');
        prompt+='\n'+(manual?selectedVisualReferenceInstruction:visualReferenceInstruction);
      }}
    if(positionExecution)prompt+='\n'+positionExecutionPrompt(positionExecution);
    if(manualParts&&componentPlan)prompt+='\n'+manualPartPrompt(manualParts,componentPlan.bindings.filter(b=>b.target==='panel-surface'),partExecution);
    if(partEditMask)prompt+=maskMode==='native-edit-mask'?'\nPIXEL_PART_EDIT_MASK_V1：另附真正PNG透明编辑遮罩；只在透明区域与本稿材质/部件许可交集设计，遮罩外保留原鞋；遮罩不能开放固定保护件或原标。查找图上的编号与着色不是设计。':'\nPART_GUIDE_WITH_INDEPENDENT_ACTIONS_V1：本稿含独立Logo或鞋带动作，不以仅鞋身的遮罩裁掉它们；鞋身仍限已选像素部件查找图，独立动作沿各自合同。';
    if(tongueBoundary || designContractRevision>=117) prompt = `LOCKED_RULEBOOK ${mode==='master'&&designContractRevision>=DESIGN_EXECUTION_REVISION?SNEAKER_RULEBOOK_VERSION:mode==='master'&&designContractRevision>=167?'R31':mode==='master'&&designContractRevision>=166?'R30':mode==='master'&&designContractRevision>=SINGLE_REGION_AUTHORITY_REVISION?'R29':originalOnlyMaster?'R28':designContractRevision>=156?SNEAKER_GENERATION_RULEBOOK_VERSION:designContractRevision>=155?'R24':designContractRevision>=154?'R23':designContractRevision>=153?'R22':designContractRevision>=152?'R21':designContractRevision>=149?'R20':designContractRevision>=148?'R19':designContractRevision>=147?'R18':designContractRevision>=144?'R17':designContractRevision>=143?'R16':designContractRevision>=142?'R15':designContractRevision>=141?'R14':designContractRevision>=139?'R13':designContractRevision>=138?'R12':designContractRevision>=137?'R11':designContractRevision>=135?'R10':designContractRevision>=134?'R9':designContractRevision>=127||manualParts?.flow?'R8':designContractRevision>=125?'R7':designContractRevision>=124?'R6':designContractRevision>=123?'R5':tongueBoundary?'R4':designContractRevision>=119?'R3':designContractRevision>=118?'R2':'R1'}\n` + prompt;
    // Final shared boundary, after every creative/material/lacing clause, identical in both transports.
    if(mode!=='restore_protected') prompt += `\n${protectedPartsPrompt(mode==='master'?'master':mode==='view'?'view':'revision',designContractRevision>=119 || tongueBoundary,tongueBoundary,partExecution?.regions.filter(r=>manualParts!.parts.find(p=>p.id===r.partId)?.surface==='sidewall').map(r=>r.number))}`;
    if (transport === 'prepare-direct')
      return Response.json({
        endpoint: config.endpoint,
        model: config.model,
        prompt,
        deliveryGrade: mode === 'view' ? 'concept' : undefined,
        visualReview: mode === 'view' ? 'not_checked' : undefined,
        requestTag,
      });
    const outbound = new FormData();
    outbound.append('model', config.model);
    outbound.append(
      'prompt',
      prompt,
    );
    outbound.append('quality', 'medium');
    outbound.append('size', mode==='restore_protected'?AUTOMATIC_PROTECTED_RESTORE_SIZE:'1536x1024');
    outbound.append('output_format', 'png');
    appendImageEditFidelity(outbound, config.model);
    images.forEach((file) =>
        outbound.append('image[]', file, file.name || 'reference.jpg'),
      );
    if(partEditMask&&maskMode==='native-edit-mask')outbound.append('mask',partEditMask,partEditMask.name);

    const encoder = new TextEncoder();
    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        let closed = false;
        const send = (record: Record<string, unknown>) => {
          if (!closed) controller.enqueue(encoder.encode(`${JSON.stringify(record)}\n`));
        };
        // Send headers and a first body chunk immediately. Sites' front proxy otherwise
        // treats a valid 2–3 minute image edit as an idle request and cuts it off near 125s.
        send({ type: 'accepted', requestTag, padding: ' '.repeat(2048) });
        const heartbeat = setInterval(
          () => send({ type: 'heartbeat', requestTag, elapsedMs: Date.now() - startedAt }),
          STREAM_HEARTBEAT_MS,
        );
        console.log(JSON.stringify({ event: 'design_request_started', requestTag, mode, angle, imageCount: images.length }));
        const relayController = new AbortController();
        const relayTimeout = setTimeout(() => relayController.abort('relay_timeout'), RELAY_TIMEOUT_MS);
        try {
          const response = await fetch(config.endpoint, {
            method: 'POST',
            headers: { Authorization: `Bearer ${config.apiKey}` },
            body: outbound,
            signal: relayController.signal,
          });
          const raw = await response.text();
          let result: { data?: Array<{ b64_json?: string; url?: string }>; error?: { message?: string; code?: string; type?: string } } = {};
          try { result = JSON.parse(raw) as typeof result; } catch { /* handled below */ }
          if (!response.ok) {
            const elapsedMs = Date.now() - startedAt;
            const retryable = isTransientRelayFailure(response.status, result.error?.code);
            console.error(JSON.stringify({ event: 'design_relay_failed', requestTag, mode, angle, status: response.status, elapsedMs, retryable }));
            send({
              type: 'error',
              error: result.error?.message || `中转站返回了非标准响应（HTTP ${response.status}）。`,
              requestId: response.headers.get('x-request-id') || undefined,
              requestTag,
              status: response.status,
              elapsedMs,
              upstreamCode: result.error?.code,
              upstreamType: result.error?.type,
              retryable,
            });
            return;
          }
          const first = result.data?.[0];
          if (!first?.b64_json && !first?.url) {
            send({ type: 'error', error: 'OpenAI 没有返回图片。', requestTag, status: 502, retryable: true });
            return;
          }
          console.log(JSON.stringify({ event: 'design_request_completed', requestTag, mode, angle, elapsedMs: Date.now() - startedAt }));
          send({
            type: 'result',
            image: first.b64_json ? `data:image/png;base64,${first.b64_json}` : first.url,
            model: config.model,
            mode: 'openai-compatible',
            requestTag,
          });
        } catch (error) {
          const timedOut = error instanceof Error && (error.name === 'AbortError' || /relay_timeout|aborted/i.test(error.message));
          console.error(JSON.stringify({ event: timedOut ? 'design_request_timeout' : 'design_request_failed', requestTag, mode, angle, elapsedMs: Date.now() - startedAt, error: error instanceof Error ? error.message : 'unknown' }));
          send({
            type: 'error',
            error: timedOut
              ? `任务 ${requestTag} 等待中转站超过 15 分钟，已停止等待；系统会保留该设计，可重新续跑。`
              : error instanceof Error ? error.message : '生成请求处理失败。',
            requestTag,
            status: timedOut ? 504 : 500,
            retryable: true,
          });
        } finally {
          clearTimeout(relayTimeout);
          clearInterval(heartbeat);
          closed = true;
          controller.close();
        }
      },
    });
    return new Response(stream, {
      status: 200,
      headers: {
        'Content-Type': 'application/x-ndjson; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        'X-Accel-Buffering': 'no',
      },
    });
  } catch (error) {
    const timedOut =
      error instanceof Error &&
      (error.name === 'AbortError' || /relay_timeout|aborted/i.test(error.message));
    console.error(
      JSON.stringify({
        event: timedOut ? 'design_request_timeout' : 'design_request_failed',
        requestTag,
        elapsedMs: Date.now() - startedAt,
        error: error instanceof Error ? error.message : 'unknown',
      }),
    );
    return Response.json(
      {
        error: timedOut
          ? `任务 ${requestTag} 等待中转站超过 15 分钟，已停止等待；请点击对应设计的“重试”或“生成／继续”。`
          : error instanceof Error
            ? error.message
            : '生成请求处理失败。',
        requestTag,
      },
      { status: timedOut ? 504 : 500 },
    );
  }
}
