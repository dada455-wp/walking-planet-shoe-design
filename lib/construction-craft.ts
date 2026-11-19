import type { PhotoGroupSignal } from './design-dna';

export type ConstructionCraftRoute = {
  key: string;
  name: string;
  recognition: string;
  primaryCanvas: string;
  supportingCanvas: string;
  studioCraft: string;
  preserve: string;
};

export const constructionCraftRoutes: readonly ConstructionCraftRoute[] = [
  {
    key: 'flat-panel-court',
    name: '板鞋／网球鞋平面裁片',
    recognition: '低帮、侧墙较薄，鞋头鞋面和中腰由边界清楚的皮革或合成革裁片组成',
    primaryCanvas: '一块完整鞋头鞋面、中腰大裁片、品牌承载片或前后相连的两至三块实体裁片；品牌条纹也可在其原边界内作为连续纹样载体',
    supportingCanvas: '非金属 Logo、普通可拆鞋带、细薄非接地侧墙；中央大裁片只有承担主动负形时才可完整留白',
    studioCraft: '清洁与轻打磨后做附着试样；使用精确遮罩、柔性薄层改色、手绘或模板图形，接缝处分段对位',
    preserve: '高磨损前包边、接地底纹、鞋舌鞋口和金属 Logo',
  },
  {
    key: 'layered-retro-runner',
    name: '复古跑鞋／老爹鞋多层裁片',
    recognition: '前中后由多块小型实体覆片、网面和侧墙叠成，结构层级多于单一大面',
    primaryCanvas: '选择一个相连裁片家族或外围实体框架形成主场，或按边缘、折弯和结构高点建立局部做旧地图，避免每片平均换色',
    supportingCanvas: '鞋头鞋面、后腰实体片、Logo 和非接地侧墙按同一方向承担密度降低的回声',
    studioCraft: '逐层遮护，硬边分色、定向干刷、金属／珠光表面观感或单向笔触择一主工艺',
    preserve: '开放网面、结构孔洞、接缝高点、快速鞋带和接地外底',
  },
  {
    key: 'technical-mesh-cage',
    name: '技术跑鞋网面＋实体骨架',
    recognition: '开放网面占主体，外侧有重复 TPU、合成革或橡胶支撑条／笼状骨架',
    primaryCanvas: '在“骨架主导”与“骨架窗口底图主导”中只选一种：前者完成整组实体骨架，后者让连续底图透过真实窗口并把骨架保留为清楚框架；宽厚侧墙可承接同一方向',
    supportingCanvas: '主导骨架时，网面只作透明、断续或稀疏延伸；主导窗口时，骨架用综合色、明暗或边缘反差辅助，不能骨架与窗口同时空白',
    studioCraft: '实体骨架逐段遮罩改色、交替明暗、边缘旧化或方向渐变；窗口底图按间隙分段对位，开放网面仅低覆盖试样',
    preserve: '网孔与纤维原底、骨架开口与厚度、缓震孔洞、快速鞋带和底部接地点',
  },
  {
    key: 'wide-foam-sidewall',
    name: '厚泡棉侧墙跑鞋',
    recognition: '鞋面较轻薄，EVA／PU 中底侧墙高而连续，是远看最完整的横向画布',
    primaryCanvas: '非接地中底侧墙的整段色场、能量图形、方向渐变、连续路径或原分段节奏；作为主场时覆盖大部分可见长度，作为连续节点时保持主场约三成至六成视觉强度',
    supportingCanvas: '上方实体 Logo／覆片安排一至两个同方向回声；开放鞋面只用低覆盖桥接并保留纹理',
    studioCraft: '同材质清洁、附着促进与柔性底漆／面漆试样后，再做薄层喷涂、渐变或图形并封护',
    preserve: '泡棉轮廓、压纹、弯折槽、孔洞、缓震结构、接地凸点和底纹',
  },
  {
    key: 'slipon-knit-shell',
    name: '袜套／一脚蹬针织鞋',
    recognition: '开放针织或弹性织物形成连续鞋面，实体包头和非接地侧墙比鞋面更适合承载主色',
    primaryCanvas: '完整实体包头、外围胶条或非接地侧墙',
    supportingCanvas: '针织只用一处低覆盖透明消散、断续短线或保留原色的负形参与',
    studioCraft: '实体部位精确遮罩与柔性薄层；针织先做手感、透气、附着和耐折试样',
    preserve: '大面积针织底色、织纹、弹性、鞋口、拉环及接地底',
  },
  {
    key: 'trail-perimeter-wrap',
    name: '越野／户外外围包覆鞋',
    recognition: '中央网面被皮革、反绒、橡胶或合成革外围包边环绕，鞋底纹路明显',
    primaryCanvas: '外围闭合包覆带、实体鞋头鞋面或后腰实体片形成连续环带／路径；可从鞋头高密度主场向后逐级变疏',
    supportingCanvas: '中央网面保留为负形，Logo 与少量高可视节点参与',
    studioCraft: '闭合实体可遮罩分色或受控旧化；反绒仅小范围低覆盖并先试样',
    preserve: '中央开放网、快速鞋带、鞋头高磨损正面、深底纹和真实功能结构',
  },
  {
    key: 'molded-clog-slide',
    name: '模压洞洞鞋／拖鞋宽带',
    recognition: '一体成型泡棉壳体、可见孔洞或宽鞋面带，传统鞋面裁片很少',
    primaryCanvas: '完整宽带、非接地外壳侧面或一段连续壳体色场',
    supportingCanvas: '孔洞之间的实体桥位和非接地后段可少量延续',
    studioCraft: '相容底漆与柔性涂层试样后做宽面遮罩、柔边喷涂或原创线面；孔洞逐一遮护',
    preserve: '孔洞、转轴、活动带连接、接地底纹；不新增鞋花、宝石或装饰扣件',
  },
  {
    key: 'logo-lace-axis',
    name: 'Logo／鞋带纵横轴辅助路线',
    recognition: '适用于任何结构中 Logo 清楚或普通可拆织物鞋带形成强轴线的鞋款',
    primaryCanvas: 'Logo 只能在主构图明确选中时成为焦点，不能替代本应完成的鞋帮或鞋头任务',
    supportingCanvas: '普通可拆织物鞋带可整条换色；Logo 与承载面用同色、反差或描边建立关系',
    studioCraft: '非金属 Logo 可完整改色、渐变或描边；普通鞋带离鞋处理或整条更换',
    preserve: 'Logo 几何与文字识别；金属 Logo、快速鞋带、钢索和锁扣全部原样',
  },
] as const;

export function constructionCraftBrief(materialIds: readonly string[], signal?: PhotoGroupSignal) {
  const declared = materialIds.length ? materialIds.join('、') : '未指定';
  const silhouette = signal?.silhouette?.candidate || '未分类';
  return `结构核对：上传原图是鞋型、裁片、接缝、部件关系、材质身份和底色的唯一依据。自动轮廓候选=${silhouette}，只作观察提示，不是结构或材质识别结论。所选材质=${declared}，只决定原图中已确认同材质且被构图选中的表面可采用什么工艺，不用于推断鞋型、扩大设计面、替换材质或改变未选区域底色。边界或材质不清时保持原样。Logo／普通鞋带按本稿明确动作执行；不得移植参考鞋的裁片、独立结构绑带或附件。普通鞋带及加固孔只依据本鞋原裁片和完整穿系路线核验，不照搬参考鞋孔位，也不新缝鞋眼承载片。`;
}
