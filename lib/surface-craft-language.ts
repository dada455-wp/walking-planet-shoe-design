import type { DesignCompositionIdentity } from './design-randomization';
import type { LibraryEntry } from './library-db';

export type SurfaceCraftLanguage = {
  key: string;
  detailKey?: string;
  name: string;
  compatible: readonly string[];
  instruction: string;
  boundary: string;
};

/**
 * A craft changes edge, opacity, density or finish only. It never chooses the
 * shoe part, palette or physical material. Keeping this axis independent makes
 * composition × color × craft genuinely multiplicative without competing task
 * cards that all try to redesign the shoe.
 */
export const surfaceCraftLanguages: readonly SurfaceCraftLanguage[] = [
  { key: 'sparse-surface-trace', name: '局部低覆盖色形', compatible: ['limited-surface-expression'],
    instruction: '在确认相容的获准局部薄喷或稀疏手绘既定完整色形；原底色、网孔与纤维仍占主导，主形包络不等于着色密度，不把低覆盖理解成细线。先做同材料附着、手感与耐折试样。',
    boundary: '不整片涂实，不压平绒毛，不堵网孔；不能把材料选择当成照片确认。',
  },
  {
    key: 'opaque-brush-field', name: '宽笔触实色场',
    compatible: ['hero-graphic-canvas', 'gesture-spray', 'panel-architecture', 'cross-panel-color-field', 'panel-inlay', 'sidewall-story', 'motif-field', 'fore-rear-dialogue'],
    instruction: '用一至三块宽窄不等的实笔触、泼墨块或不规则涂写色面形成主形；边缘可保留手作变化，细线只作近看层。',
    boundary: '禁止把主形缩成均匀细线、完整描边或密集线网；不新增结构。',
  },
  {
    key: 'precision-mask', name: '精确硬边遮罩',
    compatible: ['panel-architecture', 'cross-panel-color-field', 'panel-inlay', 'logo-led-identity', 'structural-cage-lead', 'carrier-pattern-inlay', 'negative-space-cut', 'interlocking-modules', 'minimal-precision'],
    instruction: '使用完整干净边界、非平均切分、内外框或套色压接，边缘在真实接缝、孔洞和车线处准确停止。',
    boundary: '不追加飞溅、做旧或第二套笔触。',
  },
  {
    key: 'transparent-airbrush', name: '透明定向薄喷',
    compatible: ['gesture-spray', 'directional-gradient', 'sidewall-story', 'transparent-overlap', 'material-density-flow', 'cage-window-underlay'],
    instruction: '用透明度、宽度和密度变化形成清楚起点、过渡和终点；综合色在不同材料上按允许覆盖强度递减。',
    boundary: '禁止整鞋统一滤镜和无方向雾化。',
  },
  {
    key: 'drybrush-patina', name: '定向干刷旧化',
    compatible: ['patina-layering', 'gesture-spray', 'material-density-flow', 'sidewall-story', 'structural-cage-lead', 'fore-rear-dialogue'],
    instruction: '在一个主区使用方向性干刷、擦染或磨蚀残留，并保留一个干净对照区；密度沿指定方向衰减。',
    boundary: '不均匀撒脏，不伪造破损，不覆盖开放网孔。',
  },
  {
    key: 'controlled-splatter', name: '受控飞溅颗粒',
    compatible: ['gesture-spray', 'sidewall-story', 'hero-graphic-canvas', 'density-matrix', 'fore-rear-dialogue', 'micro-macro-hierarchy'],
    instruction: '飞溅、喷点或星尘只作为一个明确焦点的密度尾迹，形成密、中、疏三级并在留白前停止。',
    boundary: '禁止全鞋平均撒点，禁止越过未选表面。',
  },
  {
    key: 'line-illustration', name: '原创线画笔绘',
    compatible: ['structural-contour', 'hero-graphic-canvas', 'motif-field', 'organic-network', 'registered-echo', 'micro-macro-hierarchy', 'logo-led-identity'],
    instruction: '使用一个原创线画、粗描边或大笔触家族，主形远看完整，近看只增加一组同源细节。',
    boundary: '不复制品牌、角色、签名或现成作品，不生成可读随机文字。',
  },
  {
    key: 'metallic-drylayer', name: '旧银古金薄层',
    compatible: ['material-finish-contrast', 'patina-layering', 'structural-cage-lead', 'logo-led-identity', 'shadow-relief', 'minimal-precision'],
    instruction: '用薄层金属观感、干刷高点和哑光缓冲形成旧银、古金或黑金层级，同时保留原纹理。',
    boundary: '只表现表面观感，不新增金属件，不把整鞋镜面化。',
  },
  {
    key: 'pearl-laser-depth', name: '珠光镭射层次',
    compatible: ['material-finish-contrast', 'directional-gradient', 'transparent-overlap', 'cage-window-underlay', 'carrier-pattern-inlay'],
    instruction: '以近白、冷银或同色深浅为底，用珠光、镭射或半透明反光只强调结构高点和一次转折。',
    boundary: '不改变真实材料，不用综合色反光覆盖全部表面。',
  },
  {
    key: 'repeat-pattern', name: '原创重复纹样',
    compatible: ['carrier-pattern-inlay', 'motif-field', 'density-matrix', 'registered-echo', 'panel-inlay', 'hero-graphic-canvas'],
    instruction: '建立一个原创重复单元，通过尺度、旋转、疏密和裁切完成主簇与稀疏回声，并按裁片边界对位。',
    boundary: '不使用现成花纹、Bandana图样、品牌织纹或文化标识的直接复制。',
  },
  {
    key: 'collage-stitch-illusion', name: '拼贴仿缝视觉',
    compatible: ['panel-architecture', 'panel-inlay', 'interlocking-modules', 'registered-echo', 'micro-macro-hierarchy', 'shadow-relief'],
    instruction: '用综合色面、错位边框、表面胶带感或仿缝线形成拼贴层次；所有效果仍是原位二维表面绘制。',
    boundary: '不新增裁片、缝线、绑带、厚度或实体附件。',
  },
  {
    key: 'tonal-finish', name: '同色哑亮反差',
    compatible: ['minimal-precision', 'material-finish-contrast', 'logo-led-identity', 'structural-cage-lead', 'shadow-relief', 'negative-space-cut'],
    instruction: '保持一个主色家族，通过哑光、半光、透明度和明暗差建立安静但清楚的层级。',
    boundary: '不靠额外图案填空，不把材质替换成另一种材料。',
  },
] as const;

function shuffled<T>(items: readonly T[], randomIndex: (length: number) => number) {
  const result = [...items];
  for (let end = result.length - 1; end > 0; end--) {
    const index = Math.max(0, Math.min(end, randomIndex(end + 1)));
    [result[end], result[index]] = [result[index], result[end]];
  }
  return result;
}

export function buildBatchSurfaceCraftPlan(
  count: number,
  compositions: readonly DesignCompositionIdentity[],
  randomIndex: (length: number) => number,
) {
  const usage = new Map<string, number>();
  return Array.from({ length: Math.max(0, Math.floor(count)) }, (_, index) => {
    const compositionKey = compositions[index]?.key.split('::')[0] || '';
    const compatible = surfaceCraftLanguages.filter(item => item.compatible.includes(compositionKey));
    const source = compatible.length ? compatible : surfaceCraftLanguages;
    const ordered = shuffled(source, randomIndex).sort((left, right) => (usage.get(left.key) || 0) - (usage.get(right.key) || 0));
    const selected = ordered[0];
    usage.set(selected.key, (usage.get(selected.key) || 0) + 1);
    return selected;
  });
}

/** Reference-led drafts inherit one execution language from their evidence. */
export function referenceLedSurfaceCraft(
  reference: LibraryEntry | undefined,
  composition: DesignCompositionIdentity,
  fallback: SurfaceCraftLanguage,
) {
  if (!reference) return fallback;
  const evidence = [
    reference.name,
    reference.summary,
    reference.composition,
    reference.designDna?.expression || '',
    ...(reference.techniques || []),
  ].join(' ').toLocaleLowerCase();
  const preferredKeys = /做旧|风化|擦染|斑驳|磨蚀/.test(evidence) ? ['drybrush-patina']
    : /喷绘|泼墨|飞溅|喷点|星尘/.test(evidence) ? ['controlled-splatter', 'transparent-airbrush']
      : /渐变|晕染|透明|虹彩/.test(evidence) ? ['transparent-airbrush', 'pearl-laser-depth']
        : /金属|珠光|镭射|电镀|哑亮|光泽/.test(evidence) ? ['metallic-drylayer', 'pearl-laser-depth', 'tonal-finish']
          : /纹样|重复|图案|符号/.test(evidence) ? ['repeat-pattern', 'opaque-brush-field', 'precision-mask']
            : /拼贴|缝线|胶带|错位/.test(evidence) ? ['collage-stitch-illusion']
              : /手绘|插画|涂鸦|泼墨|笔触/.test(evidence) ? ['opaque-brush-field', 'controlled-splatter', 'transparent-airbrush']
                : /硬边|遮罩|分区|色块/.test(evidence) ? ['precision-mask']
                  : [];
  const compositionKey = composition.baseKey || composition.key.split('::')[0];
  return preferredKeys
    .map(key => surfaceCraftLanguages.find(item => item.key === key))
    .find((item): item is SurfaceCraftLanguage => Boolean(item?.compatible.includes(compositionKey))) || fallback;
}

export function surfaceCraftPrompt(craft: SurfaceCraftLanguage) {
  return `表面工艺=${craft.name}：${craft.instruction}${craft.boundary} 分层方案按各层工艺协作；不得扩大设计区域、改配色角色、改材质或新增结构。`;
}

const craftDetails: Record<string, readonly {key:string;name:string;cue:RegExp;instruction:string}[]> = {
  'precision-mask': [
    {key:'hard-mask',name:'硬边分色',cue:/硬边|分色/u,instruction:'完整色面以清楚边界相接，面积不平均；按真实接缝对位。'},
    {key:'negative-mask',name:'正负形遮罩',cue:/负形|留白/u,instruction:'用完整实色形与相扣的空区共同成形，空区维持低信息，不再补轮廓线。'},
    {key:'broken-mask',name:'断续层叠遮罩',cue:/断续遮罩|层叠边缘/u,instruction:'用宽面遮罩的局部断开和叠压形成前后层次，保留完整主体与干净间隔。'},
  ],
  'transparent-airbrush': [
    {key:'color-mist',name:'透明色雾叠层',cue:/色雾|透明叠/u,instruction:'在既定主形内以透明薄层叠色形成连续体量和柔边，保留清楚深浅与安静背景。'},
    {key:'directional-fade',name:'定向柔边渐变',cue:/渐变|消散/u,instruction:'让整片色域沿一个方向由浓到淡，过渡由面积和透明度完成，不画成狭窄彩线。'},
  ],
  'drybrush-patina': [
    {key:'sponge-mottle',name:'海绵拍染斑驳',cue:/海绵|拍染/u,instruction:'在既定肌理区形成大小不等的团状斑驳，疏密成组，留下干净对照；不转成斜向刮痕。'},
    {key:'rubbed-fade',name:'干擦褪色',cue:/干擦|褪色|擦染/u,instruction:'擦染形成连片残色与渐退边缘，底色从薄处显露，不伪造裂口或撕裂。'},
    {key:'directional-drybrush',name:'定向干刷',cue:/干刷/u,instruction:'以真实体块转折组织断续干笔，主区与干净对照分明，避免鞋头中段后跟平均铺擦痕。'},
  ],
  'controlled-splatter': [
    {key:'grain-density',name:'颗粒密度渐变',cue:/颗粒|密度|噪点/u,instruction:'点群按大小、间距和密度形成完整聚散场，稀疏端自然停止，不靠贯穿线连接。'},
    {key:'local-splatter',name:'局部滴落飞溅',cue:/滴落|飞溅|泼墨/u,instruction:'从既定主色面产生局部滴落和飞溅，大小有主次，安静区不再撒点。'},
  ],
};

export function refineSurfaceCraft(craft: SurfaceCraftLanguage, evidence: string, randomIndex:(length:number)=>number, requireEvidence=false): SurfaceCraftLanguage {
  const details=craftDetails[craft.key];
  if(!details?.length) return craft;
  const matched=details.filter(item=>item.cue.test(evidence));
  if(requireEvidence && !matched.length){randomIndex(details.length);return craft;}
  const pool=matched.length?matched:details;
  const detail=pool[Math.max(0,Math.min(pool.length-1,randomIndex(pool.length)))];
  return {...craft,detailKey:detail.key,name:detail.name,instruction:detail.instruction};
}


