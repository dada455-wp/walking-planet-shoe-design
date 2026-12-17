import type { DesignLayer, ShoeDesignBrief } from './design-hypothesis';
import type { IntentCoverage, IntentOriginalColorRole } from './design-intent-contract';
import type { ReferenceDesignProgram } from './design-reference-program';
import type { DesignSurfaceId } from './shoe-design-opportunity';

export type ComicLineExpressionOptions = {
  authorizedSurfaces: readonly DesignSurfaceId[];
  selectedMaterials: readonly string[];
  coverage: IntentCoverage;
  originalColorRole: IntentOriginalColorRole;
  baseRole?: ReferenceDesignProgram['coverage']['baseRole'];
  explicitRequested?: boolean;
  handDrawnTreatment?: 'airy' | 'accent' | 'ink';
};

export const COMIC_HAND_DRAWN_STYLE = '漫画手绘';
export const comicHandDrawnTreatments = ['airy', 'accent', 'ink'] as const;

/** Same reviewed contour relationship, specialized for the user's simple painted treatment. */
export function comicHandDrawnProgram(program: ReferenceDesignProgram): ReferenceDesignProgram {
  if (program.id !== 'comic-volume-render') return program;
  return {...program,
    grammar: program.grammar.filter(layer => !['value-mass', 'highlight'].includes(layer.key)),
    palette: {...program.palette, relationKeys: ['achromatic-value', 'neutral-accent', 'near-white-technical', 'unequal-contrast', 'pastel-multi', 'earth-muted', 'dark-luminous']},
  };
}

/** Coarse admission only; the image request still verifies each real leather panel. */
export function comicHandDrawnEligible(brief: Pick<ShoeDesignBrief, 'selectedMaterials' | 'authorizedSurfaces' | 'resourceHints' | 'structureProfile' | 'photoAnalysis'>, explicit = false): boolean {
  if(brief.photoAnalysis && !brief.photoAnalysis.facts.panels.some(p=>p.views.includes('left_outer') && brief.authorizedSurfaces.includes(p.region) && ['leather','synthetic'].includes(p.material) && p.confidence!=='uncertain' && p.shape==='broad')) return false;
  if (!brief.selectedMaterials.some(id => ['leather', 'synthetic'].includes(id))) return false;
  if (!brief.authorizedSurfaces.some(id => ['forefoot', 'midfoot', 'quarter'].includes(id))) return false;
  if (brief.resourceHints.layered || brief.structureProfile?.evidence === 'user-confirmed' && brief.structureProfile.familyIds.some(id => ['mesh_with_discrete_overlays_or_guides', 'fine_cord_cage', 'knit_integrated_lacing', 'extended_side_lattice'].includes(id))) return false;
  // White leather against a white background is often absent from coarse pixel
  // regions. An ordinary confirmed panel profile admits a conditional canvas;
  // it does not certify panel boundaries or permit painting exposed mesh.
  const plainPanelProfile = brief.structureProfile?.evidence === 'user-confirmed'
    && brief.structureProfile.familyIds.some(id=>['ordinary_eyelet_panel','ordinary_with_outer_panel_stations'].includes(id));
  return explicit || brief.resourceHints.broadPanel || plainPanelProfile;
}

export function isExecutedComicHandDrawn(layers: readonly DesignLayer[] = []): boolean {
  return layers.some(layer => layer.medium === 'surface' && layer.role === 'primary' && layer.formKey === 'structural-contour-reading' && layer.craftKey === 'line-illustration' && layer.expressionKey?.startsWith('comic-hand-drawn:') && layer.resourceIds.some(id => /^region:(forefoot|midfoot|quarter)$/u.test(id)));
}

/** Recognition supplies an expression choice, never material or edit permission. */
export function isComicLineExpressionRequested(intent: string): boolean {
  const positive = intent.replace(/(?:不要|不用|禁止|避免|不做|不想|不需要|不得)[^，,。；;！!？?\n]*/gu, '');
  return /(?:漫画|二次元).{0,12}(?:线描|线画|线稿|描线|手绘|轮廓)|(?:二维|2\s*D).{0,10}(?:手绘|线描|线画|线稿)|comic[ -]*(?:line[ -]*(?:art|drawing)|outline)|2d[ -]*(?:hand[ -]*drawn|line[ -]*art)/iu.test(positive);
}

const upper: readonly DesignSurfaceId[] = ['toe', 'forefoot', 'midfoot', 'quarter', 'heel'];
const marker = '线画表达合同：';

function eligibleSurfaces(options: ComicLineExpressionOptions): DesignSurfaceId[] {
  // A material selection is permission only: every candidate stays conditional on the image.
  const closedPermission = options.selectedMaterials.some(id => (options.handDrawnTreatment ? ['leather', 'synthetic'] : ['leather', 'synthetic', 'woven', 'film', 'rubber']).includes(id));
  const sidewallPermission = options.selectedMaterials.some(id => ['foam', 'rubber'].includes(id));
  return [...new Set(options.authorizedSurfaces)].filter(id => upper.includes(id) ? closedPermission : id === 'sidewall' && sidewallPermission);
}

/** Compact executable instruction; carrier IDs remain scoped to this actual layer. */
export function comicLineExpressionInstruction(options: ComicLineExpressionOptions, carriers: readonly string[] = []): string {
  const role = options.originalColorRole === 'preserve' || options.originalColorRole === 'open' && options.baseRole === 'preserve'
    ? '保留原底色承担线画底场'
    : options.originalColorRole === 'replace-selected' || options.baseRole === 'replace'
      ? '按获准改色在本稿范围内建立统一新底场，不强制露原白底'
      : '原底或获准新底均可承担统一底场，颜色服从本稿色组';
  const scope = options.coverage === 'local' ? '仅在本层局部载体成立，不扩为全鞋' : '可用前段起笔、中段主线、后段收口共享整鞋线画节奏；缺少的区域不补造';
  const treatment = options.handDrawnTreatment && {
    airy: '疏朗线稿：以长短断线、弧线和少量转折短笔组织大留白，整体轻而清楚。',
    accent: '强调色漫画：统一轮廓与大底场，一处已授权皮革色面承担醒目强调，其余短笔收束；强调色不转移到外底或未选中底。',
    ink: '反差墨线：用有轻重的主轮廓和少量局部深色笔组形成远距识别，亮部留白解释弧面，避免密集排线。',
  }[options.handDrawnTreatment];
  return `${marker}${options.explicitRequested || treatment ? '漫画线描／二维手绘感' : '结构描述线画'}；条件载体=${carriers.join('、') || '本层既有载体'}。${scope}。主线与细节可用粗细或同线宽下的疏密分层，随真实曲率分段；断笔组织停顿，少量可选排线解释转折，负形留白分隔笔组，不等粗描满所有边。${role}；线画本身可独立成为完整主视觉，无须额外大色块或强加体积阴影／高光。${treatment ? `${treatment}本款统一底场、线色及强调色，全部取本稿色组；可彩底、彩线或反色，不固定黑白黄。鞋面只在原图确认的大面积连续皮革／合成革上直接绘制，狭窄骨架、网面和针织不套用；色线不可逐条变彩虹，不加角色、贴图或随机符号。` : ''}逐片确认授权且材质相容才执行，未知／网面／保护区保持；保留原几何、纹理和接缝，原Logo仅按独立授权处理，小标识保持原样。`;
}

/** Pure compilation: enrich only an already selected primary structural-contour layer. */
export function compileComicLineExpression(layers: readonly DesignLayer[], options: ComicLineExpressionOptions): DesignLayer[] {
  const eligible = new Set(eligibleSurfaces(options).map(id => `region:${id}`));
  return layers.map(layer => {
    if (layer.medium !== 'surface' || layer.role !== 'primary' || layer.formKey !== 'structural-contour-reading' || !eligible.size) return layer;
    const existing = layer.resourceIds.filter(id => eligible.has(id));
    // Do not promote a logo, lace or otherwise unsupported layer into a new canvas.
    if (!existing.length) return layer;
    const carriers = options.coverage === 'local' ? [...new Set(existing)] : [...eligible];
    const resourceIds = [...layer.resourceIds.filter(id => !id.startsWith('region:')), ...carriers];
    const originalInstruction = layer.instruction.split(marker)[0].trim().replace(/[；;]+$/u, '');
    return { ...layer, resourceIds, dependsOn: [...layer.dependsOn], conditional: true,
      ...(options.handDrawnTreatment ? { expressionKey: `comic-hand-drawn:${options.handDrawnTreatment}` } : {}),
      instruction: `${originalInstruction}${originalInstruction ? '；' : ''}${comicLineExpressionInstruction(options, carriers)}` };
  });
}
