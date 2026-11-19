import type { PhotoGroupSignal, ShoeRegionId } from './design-dna';
import type { DesignCompositionIdentity } from './design-randomization';
import type { CreativeFreedom } from './design-genome';
import {scopedSurfaceMaterials,surfaceMaterialCapability} from './surface-material-capability.ts';

export type ShoeDesignOpportunity = {
  key: string;
  mainLabel: string;
  mainSurfaceId?: DesignSurfaceId;
  supportLabel: string;
  continuationLabels: string[];
  continuationSurfaceIds?: DesignSurfaceId[];
  echoSurfaceIds?: DesignSurfaceId[];
  echoLabels: string[];
  intentionalSpaceLabels: string[];
  completionLabel: string;
  sidewallScale: 'large' | 'medium' | 'thin' | 'uncertain' | 'unselected';
  sidewallDuty: 'active' | 'inspect' | 'none';
  coverageMode: DesignCoverageMode;
  coverageLabel: string;
  protectedLabels: string[];
  originalColorRole: string;
  instruction: string;
};

export type DesignCoverageMode = 'pinpoint' | 'focused' | 'sectional' | 'linked' | 'panoramic';

export type DesignSurfaceId = 'toe' | 'forefoot' | 'midfoot' | 'quarter' | 'heel' | 'sidewall' | 'logo' | 'laces';

export const designSurfaceCatalog: readonly { id: DesignSurfaceId; name: string; help: string }[] = [
  { id: 'toe', name: '鞋头顶面／包头', help: '含朝上的鞋头面与前端包头；位置授权不覆盖材质限制' },
  { id: 'forefoot', name: '前掌实体面', help: '鞋头之后、外侧中腰之前的闭合裁片或实体覆件' },
  { id: 'midfoot', name: '外侧中腰', help: '中腰主裁片、实体骨架、品牌条纹及 Logo 承载面' },
  { id: 'quarter', name: '外侧后腰', help: '鞋口线以下、后跟之前的外侧实体表面' },
  { id: 'heel', name: '独立外后跟', help: '鞋口线以下的后跟实体片；鞋口、内里和拉环不在其中' },
  { id: 'sidewall', name: '非接地侧墙', help: '中底泡棉或杯底宽带的非接地区域；底纹和接地点始终保护' },
  { id: 'logo', name: '非金属 Logo', help: '勾选开放非金属Logo外观设计；金属及保护区小标识保持原样' },
  { id: 'laces', name: '鞋带与固定孔', help: '整条单色替换、前后两条独立鞋带、原孔双带、加固孔完整第二带或前掌覆层；无鞋带与快速系统保护' },
] as const;

export const defaultDesignSurfaceIds: readonly DesignSurfaceId[] = designSurfaceCatalog.map(item => item.id);

const coverageLabels: Readonly<Record<DesignCoverageMode, string>> = {
  pinpoint: '轻量：在每个已选位置以局部焦点呈现',
  focused: '重点：每个已选位置形成清晰主次',
  sectional: '区块：按各已选裁片组织明确分区',
  linked: '联动：让已选位置共享方向、形态或色彩关系',
  panoramic: '大幅：在已选完整表面使用更大比例的主形',
};

function coverageModeForDraft(index: number, _creativeFreedom: CreativeFreedom): DesignCoverageMode {
  // New automatic whole-shoe proposals start with a readable body composition.
  // Explicit local intent remains available in the planner; tiny accents are
  // not an automatic substitute for the principal design.
  const pool: readonly DesignCoverageMode[] = ['focused', 'sectional', 'linked', 'panoramic'];
  return pool[index % pool.length];
}

function sidewallDutyForDraft(
  scale: ShoeDesignOpportunity['sidewallScale'],
  index: number,
  coverageMode: DesignCoverageMode,
  selectedByDesigner = false,
): ShoeDesignOpportunity['sidewallDuty'] {
  if (scale === 'unselected') return 'none';
  if (selectedByDesigner) {
    // Explicit selection is not weakened by low-res area estimates. The model
    // still has to verify material and physical boundaries in the source image.
    return 'active';
  }
  // Legacy/internal callers without an explicit selection retain the balanced
  // batch quota so old DNA planning and library analysis remain compatible.
  if (coverageMode === 'pinpoint' || coverageMode === 'focused') return 'inspect';
  if (scale === 'large') return index % 3 === 2 ? 'inspect' : 'active';
  if (scale === 'medium') return index % 3 === 0 ? 'active' : 'inspect';
  if (scale === 'uncertain') return index % 4 === 0 ? 'active' : 'inspect';
  return 'inspect';
}

function selectedSidewallMaterialLabel(materialIds: readonly string[]) {
  return [materialIds.includes('foam') ? '泡棉' : '', materialIds.includes('rubber') ? '非接地橡胶' : '',materialIds.includes('leather')?'独立圈选非接地皮革嵌片':''].filter(Boolean).join('／') || '已获许可的侧墙材料';
}

function sidewallDutyInstruction(duty: ShoeDesignOpportunity['sidewallDuty'], materialIds: readonly string[]) {
  if (duty === 'active') return `本稿鞋帮职责=条件主动参与：先从原图确认该面确属所选${selectedSidewallMaterialLabel(materialIds)}及其上下边缘，并确认对应工艺适配；确认后按本稿主题用色场、渐变、图形段或路径接入构图，材质不匹配、工艺适配未知或边界不清时保持原样，禁止人为画厚。`;
  if (duty === 'inspect') return '本稿鞋帮职责=原样保护并目测核界：低清分区没有否决权，仍须确认真实厚度、材质和上下边缘；本稿未把鞋帮列为设计节点，即使肉眼宽厚也保持原材质与底色，不自动补色。';
  return '本稿未获得侧墙位置及相容材质的完整许可，不主动修改非接地侧墙。';
}

type Candidate = { key: string; label: string; score: number; reason: string; prominent: boolean };
const regionName: Readonly<Record<ShoeRegionId, string>> = {
  toe: '鞋头朝上面／包头', forefoot: '前掌实体裁片', midfoot: '外侧中腰／Logo承载面',
  quarter: '外侧后腰实体裁片', heel: '鞋口线以下的独立外后跟',
  sidewall: '非接地鞋帮／中底侧墙', sole: '接地外底（保护区）',
};

function regionCandidate(signal: PhotoGroupSignal | undefined, region: ShoeRegionId, preference: number, minimum = 3): Candidate | undefined {
  const item = signal?.regions?.find(entry => entry.region === region);
  if (!item || item.coverage < minimum) return undefined;
  return {
    key: region,
    label: regionName[region],
    score: item.coverage + Math.max(0, 1 - item.edgeDensity) * 8 + preference,
    prominent: item.coverage >= 7,
    reason: `粗分区约占可见鞋体${Math.round(item.coverage)}%；这只用于寻找构图落点，最终边界必须回到原图的真实材质、裁片、车线与接缝`,
  };
}

function originalColorRole(signal?: PhotoGroupSignal, creativeFreedom: CreativeFreedom = 'guided') {
  const colors = (signal?.colors || []).slice(0, 3).map(item => `${item.hex}约${Math.round(item.percent)}%`).join('、');
  const evidence = colors || '以原始左外侧图的主色、明暗与材质色为配色分析来源';
  const scope = '原图颜色是观察证据，不是保留配额；原色可保留、缩小或在已选且材质相容的完整裁片内替换。未选中、材质不匹配、边界不清和明确保护表面保持原样。';
  if (creativeFreedom === 'blank-canvas') return `开放配色探索：原图颜色=${evidence}，不预设原色为主色、最大留白或锚点；已选合格实体面可采用大胆新主色、整片换色、综合色块或跨面配色，面积依设计而定。${scope}`;
  if (creativeFreedom === 'structure-led') return `结构与配色开放：原图颜色=${evidence}，先依据真实裁片和材料选择主场，再独立决定采用原色、替换原色或建立新色场，不设原色最低占比。${scope}`;
  return `综合色彩自由：原图颜色=${evidence}，作为一种可选颜色证据；本稿可保留原色，也可让新主色与综合色关系成为主导，不设原色最低占比。${scope}`;
}

function regionCoverage(signal: PhotoGroupSignal | undefined, region: ShoeRegionId) {
  return signal?.regions?.find(item => item.region === region)?.coverage || 0;
}

function sidewallRole(signal: PhotoGroupSignal | undefined, materialIds: readonly string[], allowed: boolean) {
  const coverage = regionCoverage(signal, 'sidewall');
  const selectedMaterial = selectedSidewallMaterialLabel(materialIds);
  if (!allowed) return {
    scale: 'unselected' as const, label: '设计师未把非接地侧墙列入本鞋候选设计面',
    instruction: '非接地侧墙保持原材质与底色；接地外底与底纹继续保护。',
  };
  if (surfaceMaterialCapability(materialIds,'sidewall')==='none') return {
    scale: 'unselected' as const, label: '侧墙未获泡棉／非接地橡胶制作授权',
    instruction: '不要仅因位置像鞋帮就改色；只有原图确认它属于已选泡棉或非接地橡胶并与候选区域一致时才可处理。',
  };
  if (coverage >= 14) return {
    scale: 'large' as const, label: `${selectedMaterial}候选侧墙（粗分区约${Math.round(coverage)}%，须原图核验）`,
    instruction: `所选${selectedMaterial}不是材质识别证据。只有原图确认该面确属所选材料、位于非接地区域、边界清楚且对应工艺适配，才按本稿关系使用该节点；否则取消该节点并保持原材质和底色。`,
  };
  if (coverage >= 7) return {
    scale: 'medium' as const, label: `中等可见鞋帮（粗分区约${Math.round(coverage)}%）`,
    instruction: `先从原图确认该面确属所选${selectedMaterial}、位于非接地区域且对应工艺适配。确认后，主形自然到达下缘时可作为连续或回声节点；不匹配、边界不清或主形不经过时保持原样。`,
  };
  if (coverage > 0) return {
    scale: 'uncertain' as const, label: `低置信度鞋帮（粗分区仅约${Math.round(coverage)}%，可能受像素、阴影或裁切影响）`,
    instruction: '必须回看原图的可见厚度、高度、长度和上下边缘。肉眼宽厚就按宽厚鞋帮设计；确认细薄才只衔接或留白，禁止用低覆盖数值直接判定无需设计。',
  };
  return {
    scale: 'uncertain' as const, label: '自动分区未可靠识别鞋帮（像素、阴影或裁切均可能造成漏检）',
    instruction: '必须从原图目测可见厚度、高度、长度和上下边缘：宽厚则作为主锚点或连续节点；细薄才允许只衔接。不得把“未识别”当成“没有鞋帮”。',
  };
}

function rotate<T>(items: readonly T[], offset: number) {
  if (!items.length) return [];
  const start = ((offset % items.length) + items.length) % items.length;
  return [...items.slice(start), ...items.slice(0, start)];
}

export function buildBatchShoeOpportunityPlan(
  count: number,
  signal: PhotoGroupSignal | undefined,
  materialIds: readonly string[],
  _compositions: readonly DesignCompositionIdentity[] = [],
  creativeFreedom: CreativeFreedom = 'guided',
  allowedSurfaceIds?: readonly DesignSurfaceId[],
  surfaceMaterials?:Record<string,readonly string[]>,
) {
  const total = Math.max(0, Math.floor(count));
  const explicitSurfaceSelection = allowedSurfaceIds !== undefined;
  const allowed = new Set(allowedSurfaceIds || defaultDesignSurfaceIds);
  if (explicitSurfaceSelection && allowed.size === 0) return [];
  const sidewallMaterials=scopedSurfaceMaterials(materialIds,'sidewall',surfaceMaterials);
  const sidewall = sidewallRole(signal, sidewallMaterials, allowed.has('sidewall'));
  const detectedCandidates = [
    allowed.has('midfoot') ? regionCandidate(signal, 'midfoot', 8) : undefined,
    allowed.has('quarter') ? regionCandidate(signal, 'quarter', 9) : undefined,
    allowed.has('forefoot') ? regionCandidate(signal, 'forefoot', 5) : undefined,
    allowed.has('heel') ? regionCandidate(signal, 'heel', 5) : undefined,
    allowed.has('toe') ? regionCandidate(signal, 'toe', 1) : undefined,
    allowed.has('sidewall') && surfaceMaterialCapability(sidewallMaterials,'sidewall')!=='none' ? (regionCandidate(signal, 'sidewall', 8, 0) || {
      key: 'sidewall', label: regionName.sidewall, score: 8, prominent: sidewall.scale === 'large',
      reason: '设计师已允许侧墙且选择了相容材料；自动分区即使漏检也必须回到原图判断真实材质、厚度和连续长度',
    }) : undefined,
  ].filter((item): item is Candidate => Boolean(item)).sort((a, b) => b.score - a.score);
  const candidates = explicitSurfaceSelection
    ? [...allowed].map((surfaceId, index) => {
      const detected = detectedCandidates.find(item => item.key === surfaceId);
      if (detected) return detected;
      const labels: Partial<Record<DesignSurfaceId, string>> = {
        toe: regionName.toe, forefoot: regionName.forefoot, midfoot: regionName.midfoot,
        quarter: regionName.quarter, heel: regionName.heel, sidewall: regionName.sidewall,
        logo: '非金属Logo', laces: '普通织物鞋带',
      };
      return {
        key: surfaceId, label: labels[surfaceId] || surfaceId, score: 12 - index,
        prominent: false,
        reason: '设计师明确选择的位置；回到原图确认真实载体与材质，只在同一实体部位完成变化',
      } satisfies Candidate;
    }).sort((a, b) => b.score - a.score)
    : detectedCandidates;
  if (!candidates.length) candidates.push({ key: 'solid-family', label: '原图中面积最大的连续实体表面', score: 1, prominent: true, reason: '由全部上传视图按真实材质、裁片和接缝确认' });
  const colorRole = originalColorRole(signal, creativeFreedom);

  return Array.from({ length: total }, (_, index): ShoeDesignOpportunity => {
    const coverageMode = coverageModeForDraft(index, creativeFreedom);
    const anchorPool = candidates;
    const identitySeed = index + Math.floor(index / Math.max(1, anchorPool.length));
    const main = anchorPool[identitySeed % Math.max(1, anchorPool.length)] || candidates[0];
    const sidewallDuty = main.key === 'sidewall'
      ? 'active'
      : sidewallDutyForDraft(sidewall.scale, index, coverageMode, explicitSurfaceSelection);

    const remaining = rotate(candidates.filter(item => item.key !== main.key), identitySeed + 1);
    const mandatorySidewall = sidewallDuty === 'active' && main.key !== 'sidewall'
      ? candidates.find(item => item.key === 'sidewall') : undefined;
    const nodeTargets: Readonly<Record<DesignCoverageMode, { continuation: number; echo: number }>> = {
      pinpoint: { continuation: 0, echo: 0 },
      focused: { continuation: 0, echo: 1 },
      sectional: { continuation: 1, echo: 0 },
      linked: { continuation: 1, echo: 1 },
      panoramic: { continuation: 2, echo: 1 },
    };
    const target = nodeTargets[coverageMode];
    const continuationCount = explicitSurfaceSelection
      ? remaining.length
      : Math.min(2, remaining.length, Math.max(target.continuation, mandatorySidewall ? 1 : 0));
    const continuation: Candidate[] = [];
    if (mandatorySidewall) continuation.push(mandatorySidewall);
    for (const item of remaining) {
      if (continuation.length >= continuationCount) break;
      if (!continuation.some(entry => entry.key === item.key)) continuation.push(item);
    }
    const echoCount = explicitSurfaceSelection ? 0 : Math.min(2, target.echo);
    const echoes = remaining.filter(item => !continuation.some(entry => entry.key === item.key)).slice(0, echoCount);
    const selectedKeys = new Set([main.key, ...continuation.map(item => item.key), ...echoes.map(item => item.key)]);
    const intentionalSpaces = candidates.filter(item => !selectedKeys.has(item.key));
    const supportLabels = [...continuation, ...echoes].map(item => item.label);
    const completionLabel = `${coverageLabels[coverageMode]}；1个主锚点＋${continuation.length}个连续节点＋${echoes.length}个回声节点${intentionalSpaces.length ? `＋${intentionalSpaces.length}处原样保护面` : ''}`;
    return {
      key: `${[...allowed].sort().join('+')}:${coverageMode}:${main.key}>${continuation.map(item => item.key).join('+')}~${echoes.map(item => item.key).join('+')}:${sidewall.scale}:${allowed.has('logo') ? 'logo-ok' : 'logo-lock'}:${allowed.has('laces') ? 'laces-ok' : 'laces-lock'}`,
      mainLabel: main.label,
      mainSurfaceId: main.key as DesignSurfaceId,
      supportLabel: supportLabels.join('、') || '无独立从属节点',
      continuationLabels: continuation.map(item => item.label),
      continuationSurfaceIds: continuation.map(item => item.key as DesignSurfaceId),
      echoSurfaceIds: echoes.map(item => item.key as DesignSurfaceId),
      echoLabels: echoes.map(item => item.label),
      intentionalSpaceLabels: intentionalSpaces.map(item => item.label),
      completionLabel, sidewallScale: sidewall.scale, sidewallDuty, coverageMode, coverageLabel: coverageLabels[coverageMode],
      protectedLabels: intentionalSpaces.map(item => item.label), originalColorRole: colorRole,
      instruction: [
        `完成度=${completionLabel}。主形=${main.label}；其余已选位置=${supportLabels.join('、') || '无'}。所有已选位置分别落地，但由同一形态、方向或色彩关系连成一稿；鞋头和后跟可作主场，也可与中部形成对照。`,
        `中底侧面条件=${sidewall.label}；${sidewall.instruction}${sidewallDutyInstruction(sidewallDuty, sidewallMaterials)}`,
      ].join(' '),
    };
  });
}
