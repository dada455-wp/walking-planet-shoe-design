import {localSurfaceForms} from './continuous-surface-design.ts';
export type VisualFormDna = {
  key: string;
  name: string;
  libraryTags: readonly string[];
  instruction: string;
  mustShow: string;
  forbiddenFallback: string;
};

/**
 * Reusable visual forms distilled from the A/B/C finished shoe examples.
 * These are visual construction mechanisms, not extra colours or materials.
 */
export const visualFormDnaLibrary: readonly VisualFormDna[] = [
  {key:'existing-panel-color-map',name:'原裁片整块配色',libraryTags:['原鞋结构','完整实体面'],instruction:'利用当前原鞋已有片面整块配色，色块轮廓由原裁片决定，保留原有接缝与绗缝；不新增切片、条纹或图案。',mustShow:'整片色面与原结构形成主辅，去掉新增图形仍是一款完整设计。',forbiddenFallback:'不能只涂裁片窄边或画斜条，不能给每个绗缝格平均分色；未选原标及保护区原样。'},
  {key:'repeated-pattern-field',name:'完整原创纹样场',libraryTags:['原创模块','成片纹样','疏密与面积'],
   instruction:'以本稿已确定的原创模块、尺度差和负形组织有重心的纹样场，主簇与安静面有明确面积关系；对比强弱由本稿配色与设计关系决定，不默认暗花或只沿接缝排细线。',
   mustShow:'正常整鞋尺寸可读的成片模块和密度分组，放大后仍有完整内部形态。',forbiddenFallback:'不以微小图标、均匀细线、随机噪点或自动增加其他角色代替本稿模块。'},
  { key: 'pixel-figure-grammar', name: '原创像素单元叙事', libraryTags: ['像素单元', '阶梯边界'],
    instruction: '简单动物、植物、物件或小图画先适配真实裁片与遮挡，以可辨形象承担主体，外缘用统一中粗阶梯块；内部连续色面与少量关键特征沿用同一网格，不为画全主体抹平原结构。',
    mustShow: '轮廓能辨认具体图形，内部简洁、周围留白；像素不是彩色方块堆积。', forbiddenFallback: '不得用细密马赛克、随机碎像素、宽笔刷或品牌图形代替主体。' },
  { key: 'organic-network-field', name: '原创有机网络', libraryTags: ['分支', '曲率', '疏密'],
    instruction: '用有主干、分支、汇聚和疏密变化的二维有机网络顺应原鞋体量，在真实接缝处分段对位；节点尺度和密度依原鞋面重新组织。',
    mustShow: '网络的方向与分组关系可读，而不是均匀线网；所有分支属于同一画面语言。', forbiddenFallback: '不生成实体绳索、缝线、管路或新结构件，不以规则描边替代网络。' },

  ...localSurfaceForms,
  {
    key: 'structural-contour-reading', name: '漫画线描／结构描述线画', libraryTags: ['上午10–12', '原体块', '轮廓描述'],
    instruction: '长线回应当前鞋原有体块与裁片转折，短笔组只解释局部；原色或获准重建的新底色作为体量与纸面，不固定白底黑线。线宽、间距与停顿由真实形状决定，不描一套可套所有鞋的装饰线。',
    mustShow: '线画与原有曲率、层叠和转折有可解释对应；已有颜色或标志保持识别锚点。',
    forbiddenFallback: '不均匀描遍所有边、不重画或扩展Logo、换底与线色服从本稿配色；不把保留底色强制为所有线画的前提。',
  },
  {
    key: 'structure-color-hierarchy', name: '既有结构色彩层级', libraryTags: ['上午15', '原覆条', '结构与配色一体'],
    instruction: '使用原有实体覆条、裁片和色块的形状作为构图资源，通过主辅明暗、冷暖、面积和原底缓冲组织层级；无需另造大图形，不能把每片平均分色。',
    mustShow: '原结构身份可读，颜色角色与实体体量相互支持。',
    forbiddenFallback: '不新增、复制、放大、延伸Logo或原品牌条纹，不把结构当空白画布覆盖。',
  },
  {
    key: 'filled-color-field',
    name: '完整色场主形',
    libraryTags: ['A/B/C', '大片色场', '撞色', '分区'],
    instruction: '先在已选实体设计面建立一块有重量、边界可辨的完整主色场或大块嵌色，使用明显的大中小面积级差；再用一个小回声收束。主色场必须先于细线和点缀成立。',
    mustShow: '远看能读到一块完整主色场、清楚边界和主次面积关系。',
    forbiddenFallback: '不得把完整色场拆成几条窄线、均匀描边或逐片换色。',
  },
  {
    key: 'broad-brush-field',
    name: '宽笔触涂写',
    libraryTags: ['A/B/C', '手绘', '涂鸦', '泼墨', '笔触'],
    instruction: '用一至三块占有明显面积、宽窄不等且起止明确的实笔触、泼墨块或涂写色面组成主形；允许边缘不规则、局部叠压和少量飞溅，笔触必须读作色面而非粗线。',
    mustShow: '至少一块宽笔触或不规则色面占据主设计面，形成明显手作重心。',
    forbiddenFallback: '不得把手绘、涂鸦或泼墨翻译成均匀细线网、密集斜纹或单一描边。',
  },
  {
    key: 'surface-texture-field',
    name: '肌理密度场',
    libraryTags: ['A/B/C', '做旧', '星云', '颗粒', '材质层次'],
    instruction: '在一块完整或相连实体面建立可见的颗粒、擦染、磨蚀、星云或哑亮密度场，形成高、中、低三档密度和一处干净对照区；纹理服从主形，不平均铺满。',
    mustShow: '远看有完整肌理场，近看有密度、边缘或材质层次变化。',
    forbiddenFallback: '不得只画细线、只改轮廓，或用均匀噪点替代有重心的肌理场。',
  },
  {
    key: 'tonal-shadow-pattern',
    name: '同色暗花与符号肌理',
    libraryTags: ['A/B/C', '暗花', '同色纹样', '原创符号', '哑亮层次'],
    instruction: '在一至两块已选实体面内，以同色系深浅、哑光与微亮差做低调重复纹样或原创符号暗花；保持图案疏密有节奏、近看可辨、远看仍由完整综合色主形主导。图案只贴合真实裁片，不跨入未选区，不改变孔洞、压纹、Logo或材料身份。',
    mustShow: '能看到一个低对比但有辨识度的暗花／符号纹样，同时保留清楚的综合色主次。',
    forbiddenFallback: '不得把暗花做成高对比满版印花、品牌标志仿纹或平均细线；不为完成度强制添加符号。',
  },
  {
    key: 'logo-symbol-focal',
    name: 'Logo与符号焦点',
    libraryTags: ['A/B/C', 'Logo', '符号', '编码', '徽记'],
    instruction: '以原创非品牌符号的尺度、嵌色或负形建立焦点；若借原Logo作锚点，只可在明确授权的原轮廓内改色或窄描边，并用周围反差托住它。禁止复制、放大、派生或延伸原Logo；新增形态只落获准非品牌实体面，是否需要回声由命题决定。',
    mustShow: 'Logo或原创符号在远看和近看都有清楚层级，不是零散小标记。',
    forbiddenFallback: '不得新增品牌、乱码或实体附件，也不得把符号缩成无意义小点。',
  },
  {
    key: 'panel-collage',
    name: '裁片拼贴构成',
    libraryTags: ['A/B/C', '拼贴', '模块', '错位', '几何'],
    instruction: '用两至四个面积悬殊的实体模块、内框、错位边界或综合色片在真实裁片内咬合；保留一个原材质或原色缓冲区，形成一主一辅而不是平均分割。',
    mustShow: '能看出完整模块之间的压接、错位或内外框关系。',
    forbiddenFallback: '不得沿每条接缝平均分色，也不得让模块退化成窄边线。',
  },
  {
    key: 'end-to-end-dialogue',
    name: '前后端面叙事',
    libraryTags: ['A/B/C', '鞋头', '后跟', '头尾呼应'],
    instruction: '在已选鞋头、主要鞋面、后腰、独立外后跟或非接地侧墙中建立一个明确主场，并让前端与后端用同一形态、尺度或综合色关系形成问答；端部不是另起一套图。',
    mustShow: '鞋头、主面和后端之间至少有一项可见同源关系，且主次清楚。',
    forbiddenFallback: '不得只在中腰画线后把鞋头和后跟留成无关空白，也不得在端部另造独立图案。',
  },
];

function shuffled<T>(items: readonly T[], randomIndex: (length: number) => number) {
  const result = [...items];
  for (let end = result.length - 1; end > 0; end--) {
    const index = Math.max(0, Math.min(end, randomIndex(end + 1)));
    [result[end], result[index]] = [result[index], result[end]];
  }
  return result;
}

export function buildBatchVisualFormPlan(count: number, randomIndex: (length: number) => number) {
  const total = Math.max(0, Math.floor(count));
  const order = shuffled(visualFormDnaLibrary, randomIndex);
  return Array.from({ length: total }, (_, index) => order[index % order.length]);
}

export function visualFormPrompt(form: VisualFormDna, surfaces: readonly string[], materials: readonly string[]) {
  return `视觉形态DNA=${form.name}（库标签=${form.libraryTags.join('、')}）：${form.instruction} 必须落在本鞋网页已确认的设计面=${surfaces.join('、') || '原图确认的实体面'}，材质依据=${materials.join('、') || '按原图逐面核对'}；${form.mustShow} ${form.forbiddenFallback} 这条视觉形态只执行已确定的设计命题与构图，不是另一个主创作层。线画、色面、纹样与肌理各有适用条件，按本稿第一阅读目标核对，不统一改成大色块。`;
}
