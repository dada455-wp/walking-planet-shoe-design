// These refinements operate INSIDE a chosen painted layer. They neither add
// geometry nor prescribe new hues, carriers, coverage or independent motifs.
const executions=[
 {styles:['赛博'],key:'luminous-depth',instruction:'在已有色形内分清较亮实面、半透明过渡和较暗静面，形成有方向的光色深度；不追加扫描线或电子结构'},
 {styles:['做旧','废土'],crafts:['drybrush-patina','metallic-drylayer'],key:'weathered',instruction:'在既定主形内做有中心的薄层褪化，浓处与干净处形成时间反差；颜料露底，原材质不受损'},
 {styles:['泼墨'],crafts:['opaque-brush-field','transparent-airbrush','controlled-splatter'],key:'ink',instruction:'主形内部保留浓淡、干湿和飞白对照，墨色只有一个浓度中心；既定轮廓与面积保持'},
 {styles:['幻彩','梦幻'],crafts:['transparent-airbrush','pearl-laser-depth','tonal-finish'],key:'optical',instruction:'在已有主形内以透明度及亮度叠层形成移光感，亮部与静面分明；只用本稿色种'},
 {styles:['重金属','千禧'],crafts:['metallic-drylayer','pearl-laser-depth','tonal-finish','precision-mask'],key:'polished',instruction:'主形内部作清楚的哑亮对照和有限高光，保留原纹理；金属光只在已有金属色获准时表现'},
 {styles:['甜美','浪漫','乳腺癌公益关怀','森系'],key:'soft',instruction:'既定色形内部以柔和明暗及薄层半透明变化表达轻盈，饱满处对照透气静面；不改外轮廓'},
 {styles:['朋克','硬核','亚文化','街头','涂鸦'],key:'hand-energy',instruction:'在既定形内保留有力度的实色与少量可辨手作边缘，形成干净面和手势质感反差；不另起斜带或划线'},
 {styles:['工业','机能','军旅','工装','户外','山系'],key:'ordered',instruction:'现有模块内部用均匀实色和局部哑亮差建立清楚制造秩序；原材质层次可见，不造功能结构'},
 {styles:['暗黑','哥特','丧系'],key:'restrained-depth',instruction:'既定形内以较深和较浅两层形成隐现关系，焦点对比清楚、外围降低信息量；不强制黑色或遮没原标'},
 {styles:['二次元'],key:'cel',instruction:'在既定形内执行平涂底与清楚的两阶阴影，统一受光方向；不增加速度线或替换原标'},
 {styles:['撞色','多巴胺','甜酷'],key:'clear-color',instruction:'主辅色保持清楚纯净和明度反差，饱满色面与安静面互相衬托；不混灰、不平均分色'},
 {styles:['日系','简约','极简主义','法式'],key:'precise',instruction:'既定形内部保持精确干净的上色，借细腻哑亮差建立近看层次，完整安静面保留；不靠描边填空'},
 {styles:['美式','复古油滑风'],key:'vintage',instruction:'已有色形采用饱满而略柔和的表面色层，实色与轻微明暗深度形成复古质感；不新增年代文字'},
 {styles:['波西米亚风','繁花','国风'],key:'layered',instruction:'在原定单元和空隙内分清浓淡、透明度与手绘层次，疏密遵从本稿主辅；不另造纹样或扩大范围'},
 {styles:['高街'],key:'bold-clean',instruction:'已有主体保持平整饱满的视觉重量，辅助层降低对比形成强弱反差；原Logo的尺寸与几何保持'},
] as const;
export function styleSurfaceExecution(styleName:string,craftKey:string){
 const item=executions.find(row=>(row.styles as readonly string[]).includes(styleName));
 if(!item)return undefined;
 if('crafts' in item && !(item.crafts as readonly string[]).includes(craftKey))return undefined;
 if(craftKey==='sparse-surface-trace')return {styleName,key:item.key+':open',craftKey,instruction:`STYLE_EXECUTION_V1：${styleName}／${item.key}；只在已获准局部用低覆盖薄色调节已选主形的疏密、透明度和明暗，体现${item.key==='soft'?'轻盈柔和':item.key==='clear-color'?'清楚色彩反差':'主次与表面层次'}；原底、孔隙和纤维主导，不整片涂实。`};
 return {styleName,key:item.key,craftKey,instruction:`STYLE_EXECUTION_V1：${styleName}／${item.key}；${item.instruction}。按已选工艺执行，配色、载体、主形与保护区沿用本稿。`};
}
