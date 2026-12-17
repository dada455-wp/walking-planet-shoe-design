import type { LibraryEntry } from './library-db';

export type DesignCompositionIdentity = {
  key: string;
  baseKey?: string;
  name: string;
  interventionFamily: string;
  instruction: string;
  fallback: string;
  allowsColorOnly: boolean;
  graphicFreeCompletion?: boolean;
  symbolMode: 'required' | 'optional' | 'none';
  compositionFingerprint?: string;
  paletteArchitecture?: string;
};

export type OptionalSidewallLogoRelation = {
  key: string;
  instruction: string;
};

const optionalSidewallLogoRelations: readonly OptionalSidewallLogoRelation[] = [
  {
    key: 'same-family-bridge',
    instruction: '鞋帮与Logo可选综合色联动：若能服务当前主构图，可让非接地中底侧墙／杯底宽带与外侧非金属Logo使用同一综合色族，以深浅、明暗或饱和度差建立主次；也可只使用其中一处或两处都保持原样。',
  },
  {
    key: 'contrast-anchor',
    instruction: '鞋帮与Logo可选反差联动：若当前设计需要低重心，可让非接地侧墙承担较大色域，外侧非金属Logo用反差色成为小焦点；侧墙过薄、Logo为金属或关系破坏主形时，保留对应原样。',
  },
  {
    key: 'accent-echo',
    instruction: '鞋帮与Logo可选强调色回声：若当前配色需要前后呼应，可让外侧非金属Logo与侧墙的一段使用同一强调色，其余侧墙保留主色或原色；不得为了凑联动而把整条侧墙和全部Logo强制改色。',
  },
] as const;

/**
 * Makes sidewall/Logo recoloring broadly available without turning it into a
 * batch-wide completion rule. Multi-draft batches expose the option to about
 * 60% of drafts; the remaining drafts receive no such suggestion.
 */
export function buildBatchOptionalSidewallLogoPlan(
  count: number,
  randomIndex: (length: number) => number,
) {
  const total = Math.max(0, Math.floor(count));
  if (!total) return [];
  const suggestedCount = total === 1
    ? (randomIndex(2) === 0 ? 1 : 0)
    : Math.min(total - 1, Math.max(1, Math.round(total * 0.6)));
  const suggested = Array.from({ length: suggestedCount }, (_, index) =>
    optionalSidewallLogoRelations[index % optionalSidewallLogoRelations.length],
  );
  return shuffled<OptionalSidewallLogoRelation | undefined>([
    ...suggested,
    ...Array.from({ length: total - suggestedCount }, () => undefined),
  ], randomIndex);
}

export const designCompositionIdentities: readonly DesignCompositionIdentity[] = [
  { key: 'limited-surface-expression', name: '材料受限局部表达', interventionFamily: '材料受限', instruction: '仅在所选材料允许的局部用有主题的低覆盖笔触、疏密或明暗关系表达，原绒毛、织纹、网孔与底色占主导；复合面逐片核实，不因为标签推断存在可高覆盖实体面，不整片喷实、不换材。', fallback: '原图不能确认适配区域时保持原样并标为待核实，不凭空补造实体覆片', allowsColorOnly: false, graphicFreeCompletion: true, symbolMode: 'optional' },
  { key: 'structural-contour', name: '原体块轮廓描述', interventionFamily: '轮廓描述', instruction: '根据原鞋现有体块、鼓起和裁片转折安排长轮廓与局部短笔组，用线宽、停顿、疏密和原色面区分主次；原有强调色可继续作为锚点，不能把每条接缝等粗描遍，也不新增、扩展或重画品牌标志', fallback: '原结构看不清时保留该区域，不凭想象补线；在清晰且获准的实体面继续同一描述语言', allowsColorOnly: false, graphicFreeCompletion: true, symbolMode: 'none' },
  { key: 'hero-graphic-canvas', name: '大图形主场', interventionFamily: '图形主导', instruction: '在一块大面积实体表面或多个相邻适配实体表面建立一个远看完整的大尺度原创图形或抽象手势，跨缝处断开并准确对位；再以一处小回声收尾，不能退化为裁片换色或谨慎小点缀', fallback: '连续实体面积不足时，把同一主形拆成前后有明确关系的两段，仍保持一个视觉动作', allowsColorOnly: false, symbolMode: 'optional' },
  { key: 'gesture-spray', name: '喷绘手势', interventionFamily: '图形主导', instruction: '用一至三块有方向、宽窄变化、浓淡和起止点的喷绘、泼墨或画笔色面建立主势；少量飞溅只作边缘层次，不用单根长线代替笔触色块', fallback: '不适合湿画效果时用硬边遮罩保留同一块面和聚散关系，不能退成细路径或均匀渐变', allowsColorOnly: false, symbolMode: 'optional' },
  { key: 'panel-architecture', name: '整片分区构成', interventionFamily: '色面构成', instruction: '选择若干完整实体裁片建立大、中、小三级色面和清楚主辅比例，至少一处使用非平均的切分、套色或边界关系，使整体不是逐片换色', fallback: '裁片较少时用一个大色面、一个窄色面和原底留白形成三级关系', allowsColorOnly: false, graphicFreeCompletion: true, symbolMode: 'optional' },
  { key: 'cross-panel-color-field', name: '跨裁片整片色场', interventionFamily: '大片色场', instruction: '把两至四块相邻适配实体裁片组织成一个面积明确的综合色场，色场跨缝准确对位并在一个非常规边界收束；用远处一块小面积反色形成平衡，不追加笔刷或喷点', fallback: '连续实体不足时改为两块距离较远、面积明显不等的完整裁片对位，仍保持一个大色场关系', allowsColorOnly: false, graphicFreeCompletion: true, symbolMode: 'none' },
  { key: 'panel-inlay', name: '整片嵌色构成', interventionFamily: '大片色场', instruction: '在一块或多块完整适配裁片内用遮罩建立一个大面积嵌色形，保留一圈或一侧原材质作为主动边框，再让相邻完整裁片承担第二色；依靠面积、套色和负形完成设计', fallback: '裁片过窄时把嵌色形拆成两段，并在接缝两侧准确对位', allowsColorOnly: false, graphicFreeCompletion: true, symbolMode: 'none' },
  { key: 'logo-led-identity', name: 'Logo身份主导', interventionFamily: '品牌主导', instruction: '原标按独立授权改色、渐变或形成表面反差；用周围获准实体面的明暗、负形和面积关系强化识别。同构是在周围延伸相似形态，不复制、放大或替换原标；整排字标与独立图标分别保留', fallback: '金属Logo或未获准改色的原标保持原样，只设计获准周围面，以负形和色场形成主次', allowsColorOnly: false, graphicFreeCompletion: true, symbolMode: 'optional' },
  { key: 'structural-cage-lead', name: '骨架路径主导', interventionFamily: '结构主导', instruction: '把外侧真实骨架、支撑条、品牌条纹或闭合包边作为完整连续主路径，使用交替配色、方向渐变、边缘、纹理或局部图形让每条主要实体共同完成设计', fallback: '没有外置骨架时使用最长的闭合覆片或品牌条纹承担路径，不伪造新结构', allowsColorOnly: false, graphicFreeCompletion: true, symbolMode: 'optional' },
  { key: 'cage-window-underlay', name: '骨架窗口底图', interventionFamily: '结构透层', instruction: '让原有骨架、品牌条纹或支撑条保持清楚框架，在其真实窗口和间隙内建立一片连续底图、综合色层或由密到疏的低覆盖纹理；底图按窗口被结构自然切断但保持同一方向，骨架与底图必须一主一辅，不能两者都留白', fallback: '窗口过小或为开放网面时，底图降为透明薄喷、稀疏点层或低对比综合色桥接，主视觉转到骨架或相邻实体覆片', allowsColorOnly: false, graphicFreeCompletion: true, symbolMode: 'optional' },
  { key: 'carrier-pattern-inlay', name: '裁片载体纹样', interventionFamily: '载体主导', instruction: '在获准非品牌实体裁片的可绘余面嵌入连续纹样、综合色层或材质反差，以相邻片的小片段回应；保留品牌几何及整排字标，不把原Logo、品牌条纹或印字内部当作纹样载体', fallback: '余面过窄时缩减纹样或改用其他获准非品牌面，不为放下图案抹去原标', allowsColorOnly: false, graphicFreeCompletion: true, symbolMode: 'optional' },
  { key: 'sidewall-story', name: '鞋帮侧墙叙事', interventionFamily: '侧墙主导', instruction: '让宽厚非接地中底侧墙或杯底宽带成为连续长画布，以综合色场、能量图形、节奏纹理、渐变或受控点层覆盖大部分可见长度并建立主势；上方实体鞋面安排一至两个明确呼应。若侧墙只是连续节点，其视觉强度仍须达到主场约三成至六成，不能缩成一条小线或一个孤立点', fallback: '侧墙确实细薄时只承担完整长边或低强度衔接，主视觉上移到相邻实体鞋面；不得把侧墙画厚', allowsColorOnly: false, graphicFreeCompletion: true, symbolMode: 'optional' },
  { key: 'patina-layering', name: '做旧色层叠加', interventionFamily: '表面主导', instruction: '在适配实体面建立有方向的底色、磨蚀层和残留色层，边缘、折弯与主场密度有差异；必须同时出现一个干净对照区和一个精细焦点，不能均匀撒脏', fallback: '不适合重做旧的材料改为低覆盖擦色、干刷边缘与一处旧金属视觉高光', allowsColorOnly: false, graphicFreeCompletion: true, symbolMode: 'optional' },
  { key: 'material-finish-contrast', name: '材质光泽反差', interventionFamily: '表面主导', instruction: '在保持原材质的前提下，让两至三块适配实体面形成哑光／亮光、金属感／普通色、透明叠色／实色的层级，并加入一处精确边缘变化作为设计证据', fallback: '表面效果受限时用明暗、综合色与边缘密度模拟反差，保留原纹理', allowsColorOnly: false, graphicFreeCompletion: true, symbolMode: 'optional' },
  { key: 'directional-gradient', name: '方向渐变路径', interventionFamily: '渐变主导', instruction: '建立有明确起点、终点、方向和宽度变化的一条渐变路径，让它穿过适配实体表面并在 Logo、骨架或侧墙处产生一次可见转折；禁止全鞋统一综合色', fallback: '无法连续跨面时在相邻实体面按同一方向分别落色并对位', allowsColorOnly: false, graphicFreeCompletion: true, symbolMode: 'optional' },
  { key: 'motif-field', name: '原创符号场', interventionFamily: '图形主导', instruction: '选择一个简单原创符号家族，通过大小、旋转、疏密和裁切形成一处主簇与一处稀疏回声；不能平均贴满，也不能复制角色、品牌或现成艺术图案', fallback: '复杂曲面改用更简单的点、短线、缺口弧、折角或色块边框', allowsColorOnly: false, symbolMode: 'required' },
  { key: 'fore-rear-dialogue', name: '后场主导与鞋头回声', interventionFamily: '主辅对话', instruction: '在外侧后腰或鞋口线以下的独立外后跟建立清楚主焦点；鞋头鞋面只使用明显更小、更低对比的同源裁切片段或综合色彩回声。中腰负责连接主辅关系。所有处理在原接缝停止，不得进入鞋舌、鞋口、拉环、领口包裹片或内侧主体', fallback: '后跟面积不足时把主场移到外侧中腰至后腰实体面，鞋头仍只作辅助，不得反客为主', allowsColorOnly: false, symbolMode: 'optional' },
  { key: 'negative-space-cut', name: '负形切片', interventionFamily: '色面构成', instruction: '用一处轮廓明确的原底留白切入大色面，再以描边或错位色层让留白成为主动构图；不能把未处理区域解释成留白', fallback: '表面较碎时让负形沿原接缝折转并在相邻实体面继续', allowsColorOnly: false, graphicFreeCompletion: true, symbolMode: 'optional' },
  { key: 'micro-macro-hierarchy', name: '远近双层巧思', interventionFamily: '层级主导', instruction: '先完成一个远看清楚的大色场、Logo关系或大图形，再加入一处近看才能发现的原创纹样、符号、材质变化或少量点层；两层必须共享同一主题，细线不作为默认近看层', fallback: '面积不足时缩减近看层，只在获准非品牌小实体面落位，不转入原Logo内部', allowsColorOnly: false, symbolMode: 'optional' },
  { key: 'interlocking-modules', name: '咬合模块构成', interventionFamily: '几何构成', instruction: '用两至四个面积悬殊的几何模块在原裁片内咬合、穿插或错位，依靠色块之间的压接关系形成主形；模块必须服从鞋身走向，不能变成沿接缝平均填色', fallback: '曲面或碎片较多时将模块压缩成一个主块与一个错位插片，仍保留咬合关系', allowsColorOnly: false, graphicFreeCompletion: true, symbolMode: 'none' },
  { key: 'transparent-overlap', name: '透明叠色错视', interventionFamily: '光学构成', instruction: '让两个半透明色层在一块或相邻适配实体面发生一次明确重叠，交叠处产生第三色和视觉深度；同时保留一个实色锚点，禁止把整鞋覆盖成统一滤镜', fallback: '不适合透明涂层时用三块明确色阶模拟叠色关系，并保留原材质纹理', allowsColorOnly: false, graphicFreeCompletion: true, symbolMode: 'none' },
  { key: 'density-matrix', name: '密度矩阵渐变', interventionFamily: '节奏构成', instruction: '使用大小、间距或方向逐级变化的点、短线、微型色块或原孔位周边关系建立一处从密到疏的主场；密度变化必须形成可见方向，不能均匀撒点', fallback: '细节承载面不足时减少单元数量并放大尺度，形成三档清楚密度', allowsColorOnly: false, symbolMode: 'optional' },
  { key: 'material-density-flow', name: '材料密度流', interventionFamily: '跨材质密度', instruction: '选择一个明确起点，在实体壳片或覆件上使用高密度实色／主图形，进入相邻实体面时转为破碎边缘或中密度干刷，经过开放网面时只保留透明薄喷、稀疏点层或微弱线性桥接；同一综合色与方向贯穿，但每种材料的覆盖强度必须不同', fallback: '材料种类较少时仍建立高、中、低三档覆盖，并把最低密度留给纹理最开放或面积最小的区域', allowsColorOnly: false, graphicFreeCompletion: true, symbolMode: 'optional' },
  { key: 'organic-network', name: '有机网络生长', interventionFamily: '有机图形', instruction: '在合格实体面上建立一组有主干、分支和疏密变化的原创有机网络，沿鞋身曲率生长并在接缝处分段对位；不得伪造成新增绳索、缝线或结构件', fallback: '表面狭窄时保留一条主干与两处分支，用色面宽窄变化代替复杂细线', allowsColorOnly: false, symbolMode: 'optional' },
  { key: 'shadow-relief', name: '光影浮层错觉', interventionFamily: '明暗构成', instruction: '用同色系明暗、错位阴影与局部高光在原平面上制造一层悬浮或内凹的视觉错觉，形成一个大尺度主形；这只是表面绘制，不能改变厚度、增加实体层或覆盖原缝线', fallback: '反光材质不适合细腻阴影时改成三档硬边明暗块，保留清楚层级', allowsColorOnly: false, graphicFreeCompletion: true, symbolMode: 'none' },
  { key: 'registered-echo', name: '套印错位回声', interventionFamily: '重复构成', instruction: '选择一个来自原鞋结构、Logo轮廓或原创主形的二维轮廓，以二至三次不同尺度或轻微错位的套印形成节奏；必须有一个主轮廓，其余仅作回声，禁止复制无关商标或文字', fallback: '面积不足时只保留一次大轮廓与一次局部裁切回声', allowsColorOnly: false, symbolMode: 'optional' },
  { key: 'minimal-precision', name: '精准极简', interventionFamily: '极简主导', instruction: '只在一至两块适配实体面用精确比例、干净边界、完整 Logo 关系和一处细微材质反差完成克制设计；简单不等于遗漏或随意换色', fallback: '用一条高质量描边或一个完整低对比色区完成焦点', allowsColorOnly: true, symbolMode: 'none' },
] as const;

const broadColorFieldCompositionKeys = new Set([
  'panel-architecture',
  'cross-panel-color-field',
  'panel-inlay',
  'logo-led-identity',
  'structural-cage-lead',
  'cage-window-underlay',
  'carrier-pattern-inlay',
  'sidewall-story',
  'directional-gradient',
  'negative-space-cut',
]);

export function compositionMakingTranslation(composition: Pick<DesignCompositionIdentity, 'key'>, primaryStyle = '') {
  const key = composition.key.split('::')[0];
  const translations: Readonly<Record<string, string>> = {
    'hero-graphic-canvas': '大尺度遮罩色形、曲面分段对位、局部套印与一处小回声',
    'gesture-spray': '定向雾化、宽窄喷势、干湿边转换与少量受控飞溅',
    'panel-architecture': '完整裁片色场、非平均切分、套色压接与大中小面积比例',
    'cross-panel-color-field': '跨裁片综合色场、接缝对位、非常规收口与远距离反色平衡',
    'panel-inlay': '硬边嵌色、原材质边框、错位内框与相邻裁片第二色',
    'logo-led-identity': '原标授权改色或逐字配色、周围相似形态延伸、明暗或光泽反差',
    'structural-cage-lead': '原有实体骨架交替配色、定向渐变、节奏分段与表面纹理',
    'cage-window-underlay': '骨架精确遮护、窗口底图分段对位、网面低覆盖薄层与同向密度延续',
    'carrier-pattern-inlay': '非品牌裁片余面模板纹样、综合色嵌层、边缘保护与缩小回声',
    'sidewall-story': '侧墙长色场、分段节奏、方向渐变、连续图形或压印Logo点亮',
    'patina-layering': '底色、残留色、定向擦染、海绵拍染、边缘磨蚀与干净对照区',
    'material-finish-contrast': '哑亮对照、珠光或金属漆视觉、透明与实色层级、精确高光边',
    'directional-gradient': '明确起止点的渐变路径、转折节点、透明叠色与宽度变化',
    'motif-field': '原创符号家族、大小旋转、主簇与稀疏回声、局部裁切',
    'fore-rear-dialogue': '后场完整主形、鞋头低强度回声、中腰过渡与端部收束',
    'negative-space-cut': '主动负形、错位色层、切片窗口与沿缝折转',
    'micro-macro-hierarchy': '远看大色场或大图形、近看细线微标、比例跳跃与材质细节',
    'interlocking-modules': '咬合模块、错位几何、压接色块与非平均工程分区',
    'transparent-overlap': '两层透明色域、交叠第三色、实色锚点与光学层次',
    'density-matrix': '网点、短线或微型色块的大小／间距／方向密度渐变',
    'material-density-flow': '实体高覆盖主层、相邻中密度破边、网面低覆盖薄喷与综合色连续',
    'organic-network': '有机主干、分支生长、疏密转换与跨缝对位',
    'shadow-relief': '同色明暗、错位阴影、局部高光与平面浮层错觉',
    'registered-echo': '同构轮廓套印、尺度递变、轻微错位与局部裁切回声',
    'minimal-precision': '完整低对比色区、精确比例、材质反差与一处高质量边界',
  };
  return `本稿制作语言（由${primaryStyle || '主风格'}统领）：${translations[key] || '按主构图选择综合色层、遮罩、渐变、纹理和光泽关系'}。只执行与本稿主形相符的方法，不再默认追加描边、留白、飞溅或笔绘四件套。`;
}

const meaningCompositionGroups: readonly { styles: readonly string[]; keys: readonly string[] }[] = [
  { styles: ['漫画手绘'], keys: ['structural-contour'] },
  { styles: ['涂鸦', '泼墨', '街头', '朋克', '重金属', '二次元', '波西米亚风', '繁花'], keys: ['hero-graphic-canvas', 'gesture-spray', 'motif-field', 'micro-macro-hierarchy', 'sidewall-story', 'structural-contour'] },
  { styles: ['机能', '工业', '军旅', '工装', '赛博', '户外', '高街', '硬核'], keys: ['structural-cage-lead', 'cage-window-underlay', 'carrier-pattern-inlay', 'panel-architecture', 'logo-led-identity', 'sidewall-story', 'negative-space-cut', 'directional-gradient', 'material-density-flow', 'motif-field'] },
  { styles: ['山系', '撞色', '多巴胺', '幻彩', '甜酷', '乳腺癌公益关怀', '鸳鸯'], keys: ['cross-panel-color-field', 'panel-inlay', 'panel-architecture', 'directional-gradient', 'fore-rear-dialogue', 'logo-led-identity', 'motif-field'] },
  { styles: ['甜美', '森系', '浪漫', '法式', '日系', '简约', '极简主义'], keys: ['panel-inlay', 'cross-panel-color-field', 'material-finish-contrast', 'negative-space-cut', 'directional-gradient', 'micro-macro-hierarchy', 'motif-field'] },
  { styles: ['废土', '做旧', '复古油滑风', '暗黑', '哥特', '国风', '美式'], keys: ['patina-layering', 'material-density-flow', 'carrier-pattern-inlay', 'material-finish-contrast', 'logo-led-identity', 'cross-panel-color-field', 'fore-rear-dialogue', 'negative-space-cut', 'motif-field'] },
] as const;

export function styleMeaningCompositionKeys(styleName: string) {
  return meaningCompositionGroups.find(group => group.styles.includes(styleName))?.keys || [
    'hero-graphic-canvas', 'panel-architecture', 'cross-panel-color-field',
    'negative-space-cut', 'fore-rear-dialogue', 'micro-macro-hierarchy', 'motif-field',
  ];
}

export function compositionUsesBroadColorField(composition: Pick<DesignCompositionIdentity, 'key'>) {
  return broadColorFieldCompositionKeys.has(composition.key.split('::')[0]);
}

type CompositionGrammarAxis = { key: string; instruction: string };

// The primary style already defines form, edge and rhythm. Composition adds
// only one spatial move, preventing several independent grammars from fighting
// over the same shoe while still producing many style × method × topology combinations.
const spatialTopologies: readonly CompositionGrammarAxis[] = [
  { key: 'monument', instruction: '一个不居中的巨大主形压住画面，辅助关系只负责托住它' },
  { key: 'ribbon', instruction: '一块宽度明显变化的带状色面穿过允许区域，至少有一段展开成面而非窄线，在接缝处分段对位' },
  { key: 'islands', instruction: '一个主色岛与两个大小悬殊的远距离回声形成张力，禁止均匀散点' },
  { key: 'collision', instruction: '两块方向相反、面积不等的形体发生一次碰撞，交界处成为视觉焦点' },
  { key: 'frame', instruction: '利用原底留白形成主动负形，新的色层从外缘包围、切入或错位' },
  { key: 'cascade', instruction: '从高密度焦点向一个方向逐级变疏、变细或消失，形成清楚流向' },
  { key: 'stack', instruction: '把大、中、小三个尺度的形态上下或前后错位叠置，避免沿裁片平均排布' },
  { key: 'split', instruction: '以一条非常规斜向、弧向或折向分界重组允许表面，保留明显不对称' },
] as const;

function grammarAt(axis: readonly CompositionGrammarAxis[], index: number, offset: number) {
  return axis[(offset + index) % axis.length];
}

function decorateComposition(
  base: DesignCompositionIdentity,
  index: number,
  offset: number,
): DesignCompositionIdentity {
  const topology = grammarAt(spatialTopologies, index, offset);
  const grammarKey = topology.key;
  return {
    ...base,
    baseKey: base.key,
    key: `${base.key}::${grammarKey}`,
    name: `${base.name} · ${topology.key.toUpperCase()}`,
    instruction: `${base.instruction}。本稿唯一空间动作=${topology.instruction}。边缘、节奏和密度只服从主风格，不再叠加另一套构图语法`,
    compositionFingerprint: `${base.key}:${grammarKey}`,
  };
}

function shuffled<T>(items: readonly T[], randomIndex: (length: number) => number) {
  const result = [...items];
  for (let end = result.length - 1; end > 0; end--) {
    const raw = randomIndex(end + 1);
    const index = Number.isInteger(raw) ? Math.max(0, Math.min(end, raw)) : 0;
    [result[end], result[index]] = [result[index], result[end]];
  }
  return result;
}

function normalized(value: string) {
  return value.toLocaleLowerCase().replace(/[\s，。；、,:：|｜/（）()[\]{}"'“”‘’·—_-]+/gu, '');
}

export function referenceSemanticKey(entry: Pick<LibraryEntry, 'category' | 'composition' | 'designDna' | 'name'>) {
  const composition = normalized(entry.composition || '');
  const expression = normalized(entry.designDna?.expression || '');
  const logo = normalized(entry.designDna?.logoStrategy || '');
  const regions = normalized((entry.designDna?.regionStrategies || []).map(item => `${item.region}${item.observed}${item.technique}`).join(''));
  const evidence = `${composition}${expression}${logo}${regions}${normalized(entry.name)}`;
  if (/鸳鸯|左右互换|不对称/.test(evidence)) return `intervention:paired-asymmetry:${composition.slice(0, 36)}`;
  if (/中底|侧墙|杯底|鞋帮宽带/.test(evidence)) return `intervention:sidewall:${composition.slice(0, 36)}`;
  if (/logo|品牌|字母|条纹/.test(evidence)) return `intervention:logo-led:${composition.slice(0, 36)}`;
  if (/骨架|支撑条|笼状|覆件/.test(evidence)) return `intervention:cage-led:${composition.slice(0, 36)}`;
  if (/金属|哑亮|光泽|电镀|珠光/.test(evidence)) return `intervention:finish-contrast:${composition.slice(0, 36)}`;
  if (/泼墨|喷绘|手势|大笔触/.test(evidence)) return `intervention:gesture-graphic:${composition.slice(0, 36)}`;
  if (/符号|图案|徽记|繁花|动漫/.test(evidence)) return `intervention:motif-field:${composition.slice(0, 36)}`;
  if (/高对比.*分区|主辅色.*视觉重心/.test(composition)) return 'composition:contrast-partition';
  if (/低至中对比.*留白|色块比例.*留白/.test(composition)) return 'composition:tonal-space';
  if (/渐变|晕染|流动色/.test(composition)) return 'composition:gradient-flow';
  if (/做旧|擦染|风化|斑驳/.test(composition)) return 'composition:patina';
  if (/图案|手绘|涂鸦|泼墨|笔触/.test(composition)) return 'composition:graphic-expression';
  if (/结构|路径|骨架|线带/.test(composition)) return 'composition:structural-path';
  if (composition) return `composition:${composition.slice(0, 96)}`;
  return expression ? `expression:${expression.slice(0, 96)}` : `entry:${entry.category}:${normalized(entry.name)}`;
}

/**
 * A reference contributes one transferable relationship, never a complete
 * template. Structure chooses the surface, the independently sampled
 * composition chooses the spatial move, and the reference supplies a visual
 * possibility such as scale, density, edge or continuation.
 */
export function referenceLedComposition(
  entry: LibraryEntry | undefined,
  fallback: DesignCompositionIdentity,
  candidateIndex = 0,
) {
  if (!entry) return fallback;
  const base = fallback;
  const referenceIdentity = normalized(entry.id || entry.name).slice(0, 36) || 'reference';
  return {
    ...base,
    baseKey: base.key,
    key: `${base.key}::reference-${referenceIdentity}-${candidateIndex}`,
    name: `${base.name} · 参考变奏`,
    instruction: `${base.instruction}。参考可能性=${entry.composition || entry.designDna?.expression || entry.summary}。只从参考中选择一种与本鞋结构和本稿构图相容的形态、尺度、方向、疏密、边缘或连续关系；不得照搬参考鞋部位、覆盖范围、配色或工艺，也不得用参考覆盖本稿已经确定的空间动作`,
    compositionFingerprint: `${base.compositionFingerprint || base.key}:reference-variation:${referenceSemanticKey(entry)}`,
  } satisfies DesignCompositionIdentity;
}

export function usableVisualReference(entry: LibraryEntry) {
  if (entry.status !== 'active' || !['historical', 'trend', 'culture'].includes(entry.category)) return false;
  return Boolean(entry.designDna && entry.composition.trim() && entry.designDna.expression.trim());
}

type UsageHistory = ReadonlySet<string> | ReadonlyMap<string, number>;

function usageCount(history: UsageHistory, key: string) {
  return history instanceof Map ? history.get(key) || 0 : history.has(key) ? 1 : 0;
}

export function buildBatchReferencePlan(
  library: readonly LibraryEntry[],
  count: number,
  randomIndex: (length: number) => number,
  history: UsageHistory = new Set(),
  _preferredStyles: readonly string[] = [],
  options: { surfaceDna?: boolean } = {},
) {
  const complete = library.filter(usableVisualReference);
  const fallback = library.filter(item => item.status === 'active' && item.category !== 'rule' && item.category !== 'material');
  // New planning admits content from every non-rule category. A category is not
  // proof of a usable image board; that separate boundary belongs to the planner.
  const source = options.surfaceDna ? fallback : complete.length ? complete : fallback;
  const groups = new Map<string, LibraryEntry[]>();
  for (const entry of source) {
    const key = referenceSemanticKey(entry);
    const group = groups.get(key) || [];
    group.push(entry);
    groups.set(key, group);
  }
  const orderedGroups = shuffled([...groups.entries()], randomIndex)
    .sort((left, right) => usageCount(history, left[0]) - usageCount(history, right[0]));
  const result: Array<LibraryEntry | undefined> = [];
  const remaining = [...orderedGroups];
  const batchUse = new Map<string, number>();
  for (let index = 0; index < count; index++) {
    if (!orderedGroups.length) { result.push(undefined); continue; }
    if (!remaining.length) remaining.push(...shuffled(orderedGroups, randomIndex));
    // A/B/C references share one least-used pool. Fixed positional quotas made
    // large batches predictable and behaved like hidden templates.
    let candidates = remaining;
    const score = ([key]: [string, LibraryEntry[]]) => usageCount(history, key) * 10 + (batchUse.get(key) || 0) * 30;
    const lowest = Math.min(...candidates.map(score));
    candidates = candidates.filter(item => score(item) === lowest);
    const chosenGroup = shuffled(candidates, randomIndex)[0];
    const remainingIndex = remaining.indexOf(chosenGroup);
    if (remainingIndex >= 0) remaining.splice(remainingIndex, 1);
    const [key, entries] = chosenGroup;
    batchUse.set(key, (batchUse.get(key) || 0) + 1);
    result.push(shuffled(entries, randomIndex)[0]);
  }
  return result;
}

export function buildBatchCompositionPlan(
  count: number,
  randomIndex: (length: number) => number,
  history: UsageHistory = new Set(),
  _primaryStyleNames: readonly string[] = [],
) {
  const total = Math.max(0, Math.floor(count));
  if (!total) return [];
  const baseUse = (key: string) => {
    if (history instanceof Map) return history.get(key) || 0;
    return [...(history as ReadonlySet<string>)].some(item => item.split('::')[0] === key) ? 1 : 0;
  };
  const orderByUse = (items: readonly DesignCompositionIdentity[]) => shuffled(items, randomIndex)
    .sort((left, right) => baseUse(left.key) - baseUse(right.key));
  // Balance visual intervention families. A former fixed 50% broad-color-field
  // quota made many different styles collapse into the same recolored panels.
  const familyGroups = new Map<string, DesignCompositionIdentity[]>();
  for (const item of orderByUse(designCompositionIdentities)) {
    const group = familyGroups.get(item.interventionFamily) || [];
    group.push(item);
    familyGroups.set(item.interventionFamily, group);
  }
  const familyOrder = shuffled([...familyGroups.keys()], randomIndex);
  const selected: DesignCompositionIdentity[] = [];
  while (selected.length < Math.min(total, designCompositionIdentities.length)) {
    let added = false;
    for (const family of familyOrder) {
      const next = familyGroups.get(family)?.shift();
      if (!next) continue;
      selected.push(next);
      added = true;
      if (selected.length >= Math.min(total, designCompositionIdentities.length)) break;
    }
    if (!added) break;
  }
  const result: DesignCompositionIdentity[] = [];
  const batchUse = new Map<string, number>();
  while (result.length < count) {
    const ordered = shuffled(selected, randomIndex).sort((left, right) =>
      (baseUse(left.key) + (batchUse.get(left.key) || 0) * 2) - (baseUse(right.key) + (batchUse.get(right.key) || 0) * 2));
    for (const item of ordered) {
      result.push(item);
      batchUse.set(item.key, (batchUse.get(item.key) || 0) + 1);
      if (result.length === count) break;
    }
  }
  // This plan feeds the larger hidden candidate pool (at least 16 candidates),
  // not the final image count. Keep enough motif candidates available so the
  // genome selector can actually satisfy the visible symbol quota later.
  if (total >= 16) {
    const motif = designCompositionIdentities.find(item => item.key === 'motif-field');
    const motifTarget = Math.max(2, Math.ceil(total * .1));
    let motifCount = result.filter(item => item.symbolMode === 'required').length;
    for (let index = result.length - 1; motif && motifCount < motifTarget && index >= 0; index--) {
      if (result[index].symbolMode === 'required' || result[index].allowsColorOnly) continue;
      result[index] = motif;
      motifCount++;
    }
  }
  // Style no longer reorders composition families. The same style can appear
  // through several spatial strategies, and the same composition can carry
  // different primary/supporting style combinations without collapsing forty
  // visual languages into a few shared buckets.
  const styleOrdered = shuffled(result, randomIndex);
  const offset = randomIndex(spatialTopologies.length);
  const decorated: DesignCompositionIdentity[] = [];
  const usedKeys = new Set<string>();
  for (let index = 0; index < styleOrdered.length; index++) {
    let recipeIndex = index;
    let candidate = decorateComposition(styleOrdered[index], recipeIndex, offset);
    while (usedKeys.has(candidate.key) && recipeIndex < index + 96) {
      recipeIndex++;
      candidate = decorateComposition(styleOrdered[index], recipeIndex, offset);
    }
    usedKeys.add(candidate.key);
    decorated.push(candidate);
  }
  return decorated;
}
