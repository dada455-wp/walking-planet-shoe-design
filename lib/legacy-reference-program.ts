import type { LibraryEntry } from './library-db';
import { programExecutionIdentity, type ReferenceDesignProgram } from './design-reference-program.ts';

/** A bounded compiler for historical text records, not image analysis or a free-text prompt adapter. */
export type LegacyReferenceProgramGap = { sourceId: string; reason: string };
export type LegacyReferenceOptions = { separatePhysical?: boolean };
type Layer = ReferenceDesignProgram['grammar'][number];
type Relation = {
  id: string;
  mechanisms: string[];
  key: string;
  instruction: string;
  density?: string;
  conditions?: string[];
  carrierRoles?: Layer['carrierRoles'];
};

// Deliberately do not read names, tags, filenames, transferability, logoStrategy, colors,
// old coverage quotas, production text, or claimed photographic/commercial evidence.
function positiveClauses(value: unknown): string[] {
  if (typeof value !== 'string') return [];
  return value.slice(0, 6000).split(/[。；;，,\n]/u).flatMap(raw => {
    const clause = raw.trim();
    if (!clause || /(?:不是|并非|未确认|不确定|未知|待确认|无证据|not\s|never\s|without\s|avoid\s|(?:^|\s)no\s)/iu.test(clause)) return [];
    const negative = clause.search(/不要|不用|禁止|不做|不能|不得|避免|不把|不复制|不新增|不依赖|不画|不使用|不需要|不向|不以|不采用|不含|不加|无需|排除|取消|去掉|剔除|无(?:像素|有机网络|分支网络|漫画|图案)/u);
    return (negative < 0 ? clause : clause.slice(0, negative)).trim() ? [(negative < 0 ? clause : clause.slice(0, negative)).trim()] : [];
  });
}

const original: Layer = {
  id: 'original', key: 'existing-resource', role: 'retained-anchor', dependsOn: [], medium: 'original', supported: true,
  instruction: '以当前原鞋确认的几何、接缝、材质和原标位置为落位依据；原底色是否替换另按本稿授权，不预设原色面积。',
  carrierRoles: ['original-anchor'],
};
const safeBoundary = '仅在本稿获准且材质相容的非品牌表面执行，按真实接缝与空隙分段，不改变原结构或重建原标。';

function relationFor(text: string, options: LegacyReferenceOptions = {}): Relation | undefined {
  // Specific relational descriptions precede generic color-field words.
  if (/有机网络|分支网络|主干.{0,18}分支|分支.{0,18}(?:节点|疏密)/u.test(text)) return {
    id: 'organic-network', mechanisms: ['organic-network'], key: 'organic',
    instruction: '以同一主干和分支关系组织原创有机网络，节点聚散服从当前曲率；分支属于同一生长体系。',
    density: '密度由主干、分支和节点分组形成，覆盖面积与细节丰富度分别决定。',
  };
  if (/像素/u.test(text) && /主图|主角|图形|角色|轮廓|阶梯|方块|单元|近看|细节|发现层/u.test(text) && !/像素.{0,12}(?:近看|细节|发现层)|(?:近看|细节|发现层).{0,12}像素/u.test(text)) return {
    id: 'pixel-hero', mechanisms: ['hero-graphic-canvas'], key: 'pixel',
    instruction: '以硬边方格单元和阶梯轮廓建立原创非品牌像素主形，保持单元尺度和转角规则；不复刻来源角色。',
  };
  if (/(?:漫画|赛璐璐|动画分镜|二次元).{0,50}(?:阴影|高光|轮廓|光影|体积)|粗.{0,5}轮廓.{0,30}(?:阴影|高光)/u.test(text) || options.separatePhysical && /轮廓|描边/u.test(text) && /线宽/u.test(text) && /断续|回声/u.test(text)) return {
    id: 'comic-volume', mechanisms: /轮廓/u.test(text) ? ['structural-contour'] : ['shadow-relief'], key: /轮廓/u.test(text) ? 'contour' : 'value-mass',
    instruction: /轮廓/u.test(text) ? '用有主次线宽的漫画轮廓解释当前原体块，原接缝与品牌边界保持真实，轮廓不生成新结构。' : '用边界明确的明暗质量组织原创分镜式体积关系，阴影仅为表面表达，不增加实体厚度。',
  };
  if ((/风化|旧化|磨蚀|做旧|擦染|干刷/u.test(text) || options.separatePhysical && /磨损|磨痕/u.test(text)) && /集中|边缘|局部|方向|减弱|减密|干净|残留/u.test(text)) return {
    id: 'localized-patina', mechanisms: ['patina-layering'], key: 'patina',
    instruction: '把表面风化集中在有明确重心的区域，沿已确认的边缘方向递减；残留色层与干净对照共同说明时间层次，不损坏实物结构。',
    density: '风化主场、递减边缘与干净对照形成非均匀密度，不由历史原色比例决定。',
  };
  if (/高密度|前密后疏|由密到疏|从密到疏|单向减密|逐渐变稀|密度方向|三档景深|疏密/u.test(text) && /减|疏|稀|景深|密度方向/u.test(text)) return {
    id: /三档景深|点星|星点|大点|中点/u.test(text) ? 'grain-depth' : 'density-flow',
    mechanisms: /材料|网面|覆件|壳片/u.test(text) ? ['material-density-flow', 'density-matrix'] : ['density-matrix'],
    key: /三档景深|点星|星点|大点|中点/u.test(text) ? 'repeat-density' : 'density-transition',
    instruction: /三档景深|点星|星点|大点|中点/u.test(text) ? '用有区别的颗粒尺度、清晰度和聚散建立景深，亮点从属密度主场，按同一方向衰减。' : '从偏置高密度主场向一个方向逐级破碎、减密和消散，疏散端与主场属于同一连续关系。',
    density: '高密度焦点与疏散端必须有可读方向；材料许可限制实际覆盖，密度关系不授权开放网面改底。',
  };
  if (/(?:重复|反复|成组|暗花).{0,22}(?:单元|纹样|图案|符号|密度|疏密|尺度|边缘)|(?:单元|纹样|符号).{0,22}(?:重复|疏密|逐渐)/u.test(text) && !/骨架|原有重复分段/u.test(text)) return {
    id: 'repeated-motif', mechanisms: ['motif-field', 'carrier-pattern-inlay'], key: 'repeat',
    instruction: '用重新创作的非品牌单元建立重复群组，按当前载体控制尺度、间距和边缘疏密；不复制来源纹样、文字或角色。',
  };
  if (/原创.{0,18}(?:主形|主图|线形|图形|符号|徽记|涂写|短句)|(?:主形|主图|主簇).{0,18}原创/u.test(text)) return {
    id: /次焦点|大色面先于|色场承托/u.test(text) ? 'field-with-original-discovery' : 'original-hero',
    mechanisms: /次焦点|大色面先于|色场承托/u.test(text) ? ['cross-panel-color-field'] : ['hero-graphic-canvas'],
    key: /次焦点|大色面先于|色场承托/u.test(text) ? 'field' : 'original-hero-figure',
    instruction: /次焦点|大色面先于|色场承托/u.test(text) ? '先建立可独立成立的主色场，原创小形只作为其从属阅读层，二者共享本稿色组与主题。' : '在当前实体画布重新创作一个可远读的非品牌主形，以轮廓、面积和边缘建立阅读重心，不复制来源人物、作品或商标。',
  };
  if (/渐变|光谱|柔边|雾化|过渡|向上逐步降低覆盖/u.test(text) && /单向|方向|从.{0,28}(?:向|到)|由.{0,28}(?:向|到)|前端.{0,12}后端|低位|起终点|连续.{0,8}(?:光谱|色带)/u.test(text)) return {
    id: /向上|升起/u.test(text) ? 'rising-gradient' : 'directional-gradient', mechanisms: ['directional-gradient'], key: 'field',
    instruction: /向上|升起/u.test(text) ? '在获准闭合实体面建立低位高色彩重量、向上逐步衰减的渐变场，保留清楚的垂直方向和起止。' : '在本稿主场建立起点、过渡与终点清楚的单向渐变，各段共享方向和色序，在真实接缝处分段对位。',
  };
  if (/(?:前掌|鞋头|前端|前后).{0,36}(?:后腰|后部|后段|后端|双锚点)|前后.{0,20}(?:呼应|对话|问答)/u.test(text) && /呼应|对话|问答|冷暖|明暗|面积不等|桥接|双锚点/u.test(text)) return {
    id: 'fore-rear-dialogue', mechanisms: ['fore-rear-dialogue'], key: 'end-to-end-dialogue',
    instruction: '让前后两端形成有主次的面积与色彩重量关系，中段承担收束或缓冲；两端共享主题，按当前授权面分别落位。',
    conditions: ['前后两端均须有真实、获准且材质相容的载体；缺少一端不能宣称完成双端关系。'],
  };
  if (/骨架|框架/u.test(text) && /窗口|间隙|底图|连续|明暗|锯齿|路径/u.test(text)) return {
    id: /窗口|底图/u.test(text) ? 'cage-window-relation' : 'cage-continuity',
    mechanisms: ['structural-cage-lead'], key: 'structure-color-hierarchy',
    instruction: /窗口|底图/u.test(text) ? '以当前真实骨架和窗口建立前景与背景的明暗分工，底图只落在已确认的闭合表面；不把开放网孔或空隙填实。' : '沿当前真实非品牌骨架组织连续的明暗节奏，各段按既有转折相接，网孔和结构数量不变。',
    conditions: ['必须在当前原图确认真实骨架／窗口及各自材料；未知时不补造结构。'],
  };
  if (/(?:原有|原|非金属).{0,10}Logo/iu.test(text) && /承载.{0,16}(?:焦点|反差|主场)|(?:焦点|反差).{0,16}承载/iu.test(text)) return {
    id: 'existing-anchor-contrast', mechanisms: ['logo-led-identity'], key: 'structure-color-hierarchy',
    instruction: '以当前真实原标作为识别锚点，在获准的非品牌承载面组织主辅明暗反差；原标几何与位置保持，不制作其复制或放大回声。',
    conditions: ['当前原图须确认原标及周围独立可改承载面；仅有标志本体许可不形成通用绘画面。'],
  };
  if (/侧墙/u.test(text) && /长色带|长带|宽长块面|大流线|水平长带|上下两层/u.test(text)) return {
    id: 'sidewall-band', mechanisms: ['sidewall-story'], key: 'connected-color-band', carrierRoles: ['sidewall'],
    instruction: '在原有非接地侧墙建立有宽度与起止的连续色带，依真实曲面组织厚薄与停顿；不画厚侧墙或涂接地底。',
    conditions: ['需要已确认且获准的非接地侧墙及相容材料；缺失时明确不支持该载体。'],
  };
  if (/哑亮|哑光.{0,8}亮光|光泽反差|材质.{0,8}(?:反差|明暗差)|反光差|金属色.{0,14}(?:主场|焦点|明暗)/u.test(text)) return {
    id: 'material-contrast', mechanisms: ['material-finish-contrast'], key: 'surface-reflectance',
    instruction: '在保持各块原材质身份与纹理的前提下组织表面反光和明暗差，主次由光泽关系成立，不把视觉表层称为换材。',
  };
  if (/两条.{0,20}(?:宽窄|路径)|斜向表面路径|交叠.{0,12}色层/u.test(text) && /交错|交叉|交点|叠压|重叠/u.test(text)) return {
    id: 'surface-overlap', mechanisms: ['transparent-overlap', 'interlocking-modules'], key: 'connected-color-band',
    instruction: '在获准实体表面组织宽窄有别的色带，明确主交点与前后遮挡关系；这是已有表面的绘制，不生成绳带或新增实体。',
  };
  if (/大手势|宽手势|大笔触|厚薄笔触|主手势/u.test(text)) return {
    id: 'broad-gesture', mechanisms: ['gesture-spray'], key: 'broad-brush-field',
    instruction: '用宽度与浓淡变化明确的大笔触建立单一运动方向，按真实裁片拆段对位，笔触边缘从属于主势。',
  };
  if (/(?:完整|相连|大|硬边|分区|宽幅).{0,20}(?:裁片|色面|色域|色块|色主场)|裁片.{0,18}(?:主场|综合色|分区)|色块层叠|两个完整区域|综合色主场|亮色主场|宽带为唯一主场/u.test(text)) return {
    id: 'panel-color', mechanisms: ['panel-architecture', 'cross-panel-color-field'], key: 'field',
    instruction: '按当前原裁片组织有面积级差的主辅色面，共享本稿颜色职责；边界、连通与主次构成设计，不改裁片数量或材料。',
  };
  if (/负形|留白/u.test(text) && /切入|切分|边界|干净|围框|中性区域|之间|主.{0,4}(?:形|图|色场)|构成/u.test(text)) return {
    id: 'negative-space', mechanisms: ['negative-space-cut'], key: 'negative-space',
    instruction: '以边界清楚的正负形组织主次，负形可由本稿指定底色形成，不等于强制露出原鞋底色；按真实可设计面安排切分。',
  };
  return undefined;
}

function surfaceLayer(id: string, key: string, role: Layer['role'], dependsOn: string[], instruction: string, carrierRoles?: Layer['carrierRoles']): Layer {
  return { id, key, role, dependsOn, instruction: `${instruction}${safeBoundary}`, medium: 'surface', supported: true, ...(carrierRoles ? { carrierRoles } : {}) };
}

const physicalAction = /绑带|鞋带|外加绳|吊坠|挂件|薄纱|链条|蝴蝶结|贴布|扣件|新增孔|加装|缝制|针脚|剪裁边缘/u;

/** Separate complete clauses, never turn a strap/patch into a painted imitation. */
export function librarySurfaceClauses(entry: Pick<LibraryEntry, 'composition' | 'designDna'>) {
  const clauses = [...new Set([...positiveClauses(entry.composition), ...positiveClauses(entry.designDna?.expression)])];
  return { surface: clauses.filter(clause => !physicalAction.test(clause)), physical: clauses.filter(clause => physicalAction.test(clause)) };
}

function compileEntry(entry: LibraryEntry, options: LegacyReferenceOptions): { program?: ReferenceDesignProgram; reasons: string[] } {
  if (options.separatePhysical && entry.designDnaStatus === 'invalid') return { reasons: ['DNA内容尚未完整解析，不能将不完整记录作为已确认设计。'] };
  const separated = librarySurfaceClauses(entry);
  const clauses = options.separatePhysical ? separated.surface : [...new Set([...positiveClauses(entry.composition), ...positiveClauses(entry.designDna?.expression)])];
  const text = clauses.join('；');
  const reasons: string[] = options.separatePhysical && separated.physical.length ? ['实体鞋带／附件描述已分离，不进入表面绘制；鞋带需单独设置并核对固定条件，未支持的附件不会自动添加。'] : [];
  if (!text) return { reasons: [...reasons, options.separatePhysical ? '构图／表达字段没有独立可执行的表面关系，未从名称或实体附件猜测绘画能力。' : '历史构图／表达字段没有可确认的正向关系，未从名称或标签猜测能力。'] };
  // A legacy "translate hardware into paint" instruction is not physical capability evidence.
  if (/绑带|外加绳|吊坠|挂件|薄纱|链条|蝴蝶结|贴布|扣件|新增孔|(?:新增|外加|额外).{0,8}鞋带|加装|缝制/u.test(text)) {
    return { reasons: ['历史关系含未支持的实体附件／结构动作或其二维替代；需独立实体合同，未编译为表面效果。'] };
  }
  if (/(?:左右|两只鞋|两脚).{0,50}(?:互换|交换|分别|不同|差异|异色|鸳鸯)/u.test(text)) {
    return { reasons: ['历史关系需要独立左右设计／颜色角色，当前单母版流程不能把镜像当作已实现。'] };
  }
  if (/(?:Logo|品牌|原标|商标)/iu.test(text) && /放大|同构|裁切回声|巨大识别|穿越/u.test(text)) {
    return { reasons: ['历史关系依赖原标放大、复制、裁切或穿越；品牌边界不允许，未用新图形假装完成原关系。'] };
  }
  const relation = relationFor(text, options);
  if (!relation) return { reasons: [...reasons, '历史文字未给出当前编译器支持的明确形态／空间关系；单独色名、风格名或模糊意象不生成能力。'] };
  const grammar: Layer[] = [{ ...original, dependsOn: [], carrierRoles: ['original-anchor'] }];
  const background = /(?:背景|底层|底图|大色面先于|色场承托)/u.test(text) && ['pixel-hero', 'original-hero', 'organic-network'].includes(relation.id);
  if (background) grammar.push(surfaceLayer('background', 'field', 'support', ['original'], '先以本稿指定色组建立从属背景场，供同一主题主形阅读。'));
  const rearLeads = /后(?:跟|部|端|腰).{0,8}(?:主场|主形|焦点)|(?:主场|主焦点).{0,8}后/u.test(text);
  grammar.push(surfaceLayer('main', relation.key, 'primary', [background ? 'background' : 'original'], relation.instruction,
    relation.id === 'fore-rear-dialogue' ? [rearLeads ? 'rear' : 'front'] : relation.carrierRoles));
  if (relation.id === 'fore-rear-dialogue') grammar.push(surfaceLayer('endpoint-response', relation.key, 'support', ['main'],
    `在获准${rearLeads ? '前' : '后'}端形成与主端同源而从属的面积和明暗回应，按当前两端体量调整尺度；中段不强制新增连接线。`, [rearLeads ? 'front' : 'rear']));
  if (relation.id === 'comic-volume') {
    if (/阴影|暗部|黑块/u.test(text) && relation.key !== 'value-mass') grammar.push(surfaceLayer('shadow', 'value-mass', 'support', ['main'], '阴影块按主轮廓与同一光向形成体积，明暗从本稿色组取值，不固定黑色。'));
    if (/高光|亮部/u.test(text)) grammar.push(surfaceLayer('highlight', 'highlight', 'discovery', [grammar.some(layer => layer.id === 'shadow') ? 'shadow' : 'main'], '小范围亮部依赖已有体积与阴影方向，不独立添加装饰亮线。'));
  }
  if (/像素/u.test(text) && /近看|细节|发现层/u.test(text) && relation.key !== 'pixel') grammar.push(surfaceLayer('pixel-discovery', 'pixel', 'discovery', ['main'], '用同主题原创像素单元提供近看发现，尺度和对比从属于主层；不改成独立角色。'));
  else if (relation.id === 'field-with-original-discovery') grammar.push(surfaceLayer('original-discovery', 'same-theme-discovery', 'discovery', ['main'], '按主色场主题重新创作从属非品牌小形，周围呼吸空间服务同一阅读层级。'));
  else if (/回声|回应|呼应/u.test(text) && /原创|主形|主图|主簇|主纹样|符号/u.test(text) && ['original-hero', 'repeated-motif', 'pixel-hero'].includes(relation.id)) grammar.push(surfaceLayer('echo', relation.key === 'pixel' ? 'pixel' : 'related-original-motif', 'discovery', ['main'], '从原创主形取同主题的小尺度片段形成从属回声，使用同一边缘与色组，不复制来源或原鞋品牌形状。'));
  if (/颗粒|点星|星点|散点/u.test(text) && !['repeat-density', 'density-transition', 'repeat'].includes(relation.key)) grammar.push(surfaceLayer('grain', 'repeat-density', 'discovery', ['main'], '用与主场同向的疏散颗粒说明距离或边缘变化，颗粒不另起主图。'));
  // The main relation controls the dependency graph. No universal three-layer template.
  const program: ReferenceDesignProgram = {
    id: `legacy:${relation.id}`, sourceKind: 'historical-library', selectable: true, capabilityStatus: 'surface-supported',
    sourceIds: [entry.id], mechanismKeys: relation.mechanisms, grammar,
    palette: {
      relationKeys: [],
      spatialRoles: [{ region: 'authorized-current-carriers', role: 'main-support-by-relation', instruction: '主辅色职责服务已编译关系；具体色组、区域颜色与底色替换由本稿明确意图决定。' }],
      instruction: '历史色名和百分比不作为颜色合同；最终只用本稿指定色组，原色职责与覆盖面积独立决定。',
    },
    coverage: { allowed: ['local', 'broad', 'all-eligible'], baseRole: 'flexible', sourceObserved: '历史文字关系可按当前已授权相容载体重新缩放；覆盖不由来源面积或原色配额推定。' },
    density: { kind: 'flexible', instruction: relation.density || '主辅尺度、边界与阅读层级服从同一关系；丰富度与覆盖范围独立，不套固定元素数量。' },
    closure: { role: 'optional', compatibleActions: ['original', 'recolor', 'front-back', 'double-existing', 'new-eyelets', 'forefoot-wrap'], instruction: '本历史表面关系不授予实体鞋带动作；鞋带只按独立已授权合同执行。' },
    carrierConditions: [safeBoundary, ...(relation.conditions || [])],
    sideRoles: [],
    unknowns: ['仅覆盖历史构图／表达中已识别的关系，未识别余项不代表已实现；未重新查看来源图片，当前结构、材料与施工仍须核对。', '历史条目未提供可核实的图像 SHA 或 Library 文件身份；空字段不是已验证图像。'],
    exclusions: ['不复制品牌、角色、文字、原图作品或实体附件；不把历史关系解释为生产放行。'],
    evidence: {
      observed: '来源为历史条目的 composition 与 designDna.expression 正向文字关系；不是本次像素分析。',
      interpretation: '仅编译明确支持的关系和依赖，未读取旧 Logo 策略、实体转译、名称或配色比例作为执行指令。',
      sourceRefs: [{ sourceId: entry.id, canonicalImageId: '', sha256: '', libraryFileId: '' }], notMarketProof: true,
    },
  };
  return { program, reasons };
}

/** Compile each current record, then merge executable aliases instead of weighting uploads. */
export function compileLegacyReferencePrograms(entries: readonly (LibraryEntry | undefined)[], options: LegacyReferenceOptions = {}): { programs: ReferenceDesignProgram[]; gaps: LegacyReferenceProgramGap[] } {
  const grouped = new Map<string, ReferenceDesignProgram>();
  const gaps: LegacyReferenceProgramGap[] = [];
  for (const entry of entries) {
    if (!entry || entry.status !== 'active' || entry.category === 'rule' || entry.category === 'material') continue;
    const { program, reasons } = compileEntry(entry, options);
    for (const reason of reasons) if (!gaps.some(gap => gap.sourceId === entry.id && gap.reason === reason)) gaps.push({ sourceId: entry.id, reason });
    if (!program) continue;
    const identity = programExecutionIdentity(program);
    const existing = grouped.get(identity);
    if (existing) {
      if (!existing.sourceIds.includes(entry.id)) {
        existing.sourceIds.push(entry.id);
        existing.evidence!.sourceRefs.push(...program.evidence!.sourceRefs);
      }
    } else {
      // Stable non-cryptographic identity names distinguish relation/layer variants; this is NOT an image hash.
      let digest = 2166136261;
      for (let index = 0; index < identity.length; index++) digest = Math.imul(digest ^ identity.charCodeAt(index), 16777619) >>> 0;
      program.id += `:${digest.toString(36)}`;
      grouped.set(identity, program);
    }
  }
  return { programs: [...grouped.values()], gaps };
}
