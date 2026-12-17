// Prepare the versioned D1 migration from manually reviewed B-group images.
// The source images stay in the user's directory; the live library stores transferable DNA.
import fs from 'node:fs';

const date = '2026-09-22';
const stamp = '2026-09-22T12:00:00.000Z';
const sourceNote = '用户提供 B 组 38 份鞋类定制前后对照图；#2 与 #3 完全相同。逐份观察见 docs/reference-b-38-deconstruction.md。';
const production = '先核对实鞋材质及原裁片；皮革、合成革、TPU、非接地侧墙等实体面可按适配工艺处理；开放网布和针织只允许小范围低覆盖延续；快速鞋带、鞋舌鞋口、拉环、内侧中腰及接地底纹保持原样。图片不能证明涂层附着、耐折、耐磨，需实物试样。';
const examples = [
  { key:'sketch-seam', name:'斜向手绘与接缝回声', cases:[1], emotion:['街头','个人笔迹'], colors:[['灰白','#D9D9D7',65],['亮蓝','#3F78BB',25],['炭黑','#24272B',10]], composition:'外侧中腰一条斜向宽手势穿过原有闭合裁片，鞋头只保留细线回声；Logo 作为路径间隙。', shape:'倾斜、粗细变化、前密后疏', continuation:'跨缝按每片分段对位，只有相邻实体表面承接；外加绳带转为表面线。', technique:'原裁片遮罩＋手绘线条', boundary:'不复制参考字句、符号或品牌图形；不新增绑带。', material:'闭合皮革、合成革、TPU实体片', meaning:'一笔完成的个人行动感' },
  { key:'panel-doodle', name:'大片撞色与微型涂写', cases:[2,3], emotion:['轻快','街头'], colors:[['黑白底','#EFEDE9',60],['淡粉','#E9AABB',27],['雾蓝','#94B8D3',13]], composition:'一至两块完整外侧裁片形成主色面；细小笔迹只在靠近接缝的一端出现。', shape:'完整硬边大块面＋一处疏散笔触', continuation:'沿原皮片边界分区，不把不同鞋款拼图合成一个方案。', technique:'硬边改色、少量原创细线', boundary:'#2/#3 为同一图，不能重复加权；不复制图中文字。', material:'皮革、合成革、致密闭合织物', meaning:'远看清楚、近看有私人手感' },
  { key:'logo-spotlight', name:'非金属 Logo 亮点与留黑', cases:[4,23], emotion:['机能','科技感'], colors:[['炭黑','#1D1E20',74],['银白','#D6D8D5',18],['信号红','#BB3E43',8]], composition:'非金属原 Logo 与其承载面建立唯一高对比焦点，侧墙边或前后实体小节点形成节奏。', shape:'圆形／原标轮廓锚点＋短线框架', continuation:'Logo 几何、字形和识别完全保留；空腔只描实体边。', technique:'完整 Logo 改色或外描边、侧墙边线', boundary:'金属 Logo 不改色；不填孔洞、不复制原品牌文字。', material:'非金属印刷、刺绣、覆片 Logo 及邻接实体', meaning:'以品牌原有符号建立清晰主场' },
  { key:'sidewall-block', name:'宽侧墙单色主场', cases:[5,11], emotion:['醒目','简洁'], colors:[['原鞋深底','#252627',66],['粉／绿单色','#CC6990',29],['细节深色','#36392F',5]], composition:'厚包头与非接地宽侧墙连成一个完整 U 形或水平长带，鞋面保留原色。', shape:'宽长块面、平静上缘、完整收尾', continuation:'侧墙与原有包头同色；绒面、织物和接地底纹不随侧墙改色。', technique:'柔性侧墙涂层与精准边界遮罩', boundary:'参考中的大底改色只转译非接地侧墙。', material:'非接地 EVA／PU 中底侧墙、实体包头', meaning:'用单一大胆块面改变原鞋气质' },
  { key:'hero-line-art', name:'单幅原创图形与侧墙低密度回声', cases:[6,17], emotion:['叙事','童趣'], colors:[['黑／白原底','#27282A',68],['赭金／珊瑚','#C27E4E',25],['少量亮点','#E8CB67',7]], composition:'宽阔外侧闭合画布承载一幅大原创线形；侧墙只以同一色系的一处划痕或方向线回应。', shape:'单一主图、局部断笔、保留 Logo 负形', continuation:'跨原裁片拆成对应段；不向开放网布、鞋口和内侧扩散。', technique:'手绘或遮罩图形、少量干擦', boundary:'不复制化石、文字、皇冠、卡通或参考品牌图样。', material:'宽阔闭合皮革、合成革、致密闭合织物', meaning:'让一幅原创画面成为远距离记忆点' },
  { key:'border-patina', name:'外围旧化边框与中部留白', cases:[7,14,21,22,37,38], emotion:['复古','使用痕迹'], colors:[['黑灰原底','#343538',64],['石灰／土褐','#8F897E',27],['旧粉','#BE969D',9]], composition:'旧化集中在前掌包边、外侧实体围框及非接地侧墙，中腰留干净负形。', shape:'环带、边缘磨蚀、方向性减密', continuation:'各实体片各自保留材质纹理；网面和麂皮仅小范围薄层。', technique:'定向干刷或擦染、局部磨色视觉', boundary:'不伪造破洞；不把全部网面和快速鞋带染旧；#38 外加带不采用。', material:'皮革、合成革、实体包边、非接地侧墙；麂皮须低覆盖试样', meaning:'时间感集中，而非全鞋平均撒脏' },
  { key:'cream-inlay', name:'奶油色实体嵌片与黑色留场', cases:[9,12,27,35], emotion:['复古','利落'], colors:[['黑','#18191B',58],['奶油白','#E8E2CA',37],['灰棕','#867D71',5]], composition:'前掌或中腰一组相连的奶油色实体裁片成为主场，原黑色条纹、Logo 或鞋头构成负形。', shape:'原片硬边、大中小层级、前后不平均', continuation:'色面只按原片关系延续；普通可拆鞋带可整条换色，快速鞋带不动。', technique:'实体裁片整面改色、鞋带整条替换', boundary:'所谓泼墨或手绘并非这些图的主动作；不复制文字数字。', material:'皮革、合成革、原有实体条纹', meaning:'用反转色域得到熟悉而有新意的日常鞋' },
  { key:'cage-continuity', name:'原有骨架贯通主形', cases:[10,34], emotion:['机能','硬朗'], colors:[['黑色网底','#1B1D20',67],['骨白／银','#E4E1D5',28],['冷灰','#66686D',5]], composition:'沿原有外侧骨架所有相关主条带建立一条从鞋头指向后腰的连续锯齿；网面为深色间隔。', shape:'重复折线、连续家族、局部留黑', continuation:'同一实体骨架家族统一处理，跨条带维持节奏；网面和快速鞋带原样。', technique:'实体骨架精确遮罩改色或金属色视觉', boundary:'不能新增骨架、补齐原本不存在的条带或绘制虚假结构。', material:'原有 TPU／塑件／合成革骨架', meaning:'借真实鞋体工程线获得清楚的速度感' },
  { key:'pastel-flow', name:'冷暖粉彩单向晕染', cases:[13,31], emotion:['梦幻','轻盈'], colors:[['象牙白','#F2EFE8',53],['柔蓝','#9EC5EC',25],['桃粉','#F2B7B1',22]], composition:'外侧从鞋头冷蓝向后腰桃粉过渡，选择一块完整适配画布，次级色只在侧墙收束。', shape:'单向柔边、长波段、低密度细节', continuation:'闭合材料可承载宽渐变；开放网布与针织仅在相邻实体边缘局部薄喷。', technique:'透明分层喷色、柔边遮罩', boundary:'不能因参考整鞋晕染而统一改变开放网面底色。', material:'皮革、合成革、致密闭合织物、非接地侧墙', meaning:'用冷暖过渡呈现柔软流动感' },
  { key:'open-knit-motif', name:'针织图案的实体面转译', cases:[15,18,25,36], emotion:['自然','克制'], colors:[['浅底／黑底','#C5C0B8',65],['林绿','#53675B',25],['莓红','#763F53',10]], composition:'参考的大面积花叶或灰尘纹样只作为疏密和方向证据；把真正的主图移到可改实体片或宽侧墙。', shape:'一处主纹样＋逐渐变稀的边缘', continuation:'开放针织原色与孔隙占主导，仅从相邻实体处作小范围稀疏呼应。', technique:'实体面原创纹样；针织局部薄喷／稀疏手绘', boundary:'整片针织改色与密集印花不作为本流程可执行工艺。', material:'实体覆件与非接地侧墙；针织仅辅助', meaning:'保留织物的轻盈，同时借纹样建立气氛' },
  { key:'silver-retro', name:'银色旧化与黑色中心轴', cases:[16,30], emotion:['千禧','复古未来'], colors:[['银白','#C7C9C8',69],['黑','#1B1C1F',24],['旧灰','#898D91',7]], composition:'完整闭合鞋面或原有条纹形成金属色主场，黑色普通鞋带与鞋头压住亮度。', shape:'完整银面、局部擦痕、中心纵轴', continuation:'按原缝线停笔；非金属 Logo 可同色高亮，真正金属 Logo 不变。', technique:'柔性金属漆视觉、局部干刷、普通鞋带整条更换', boundary:'不换材、不真实电镀、不将开放织物整体喷银。', material:'皮革、合成革、原有闭合条纹', meaning:'金属光泽与穿着痕迹并存' },
  { key:'spectrum-sidewall', name:'宽侧墙单条光谱流场', cases:[19,29], emotion:['速度','幻彩'], colors:[['黑','#17181C',64],['暖红橙','#E95F35',14],['青蓝绿','#189A9C',14],['紫','#59418E',8]], composition:'沿非接地宽侧墙由前掌向后腰形成一条连续暖到冷的光谱，黑色鞋面保持大留白。', shape:'长水平柔带、明确起终点、厚度受曲面控制', continuation:'空腔只涂实体柱边，不灌孔；网面只低覆盖局部辉光。', technique:'侧墙柔性渐变喷色、透明叠层', boundary:'不把彩虹均匀铺满鞋面或接地凸点。', material:'非接地宽中底侧墙、实体侧柱', meaning:'让鞋体侧影呈现流动色彩' },
  { key:'crossband-illusion', name:'表面交叉带的解构错视', cases:[8,20], emotion:['解构','硬核'], colors:[['黑','#17191C',73],['白／冷灰','#D7D9D7',22],['细银','#94979B',5]], composition:'两条宽窄不同的斜向表面路径在外侧实体片交错，主交点偏前；其余保持黑色。', shape:'斜线交叉、前重后轻、原缝中断', continuation:'只绘在原有可改片上并跨缝分段，不产生任何真实外绕织带或吊牌。', technique:'硬边遮罩＋细干刷', boundary:'需要新物理带、改鞋型或跨鞋口的画法全部舍弃。', material:'宽阔闭合皮革／合成革及实体侧墙', meaning:'不改变鞋体结构的解构视觉' },
  { key:'warm-sidewall-flow', name:'暖色侧墙火形流线', cases:[24], emotion:['热能','街头'], colors:[['黑','#151618',69],['熔橙','#F27424',22],['亮黄','#E9AE35',9]], composition:'宽侧墙一条由前掌抬升到后腰的暖色大流线，黑色负形孔洞在其中形成节奏。', shape:'尖弧、厚薄递进、同向收尾', continuation:'只沿非接地侧墙与原有包头实体延续；孔洞和鞋面主体不被染成同一火色。', technique:'柔边喷色＋硬边遮罩', boundary:'只借流线语法，不复制具体火焰图或商标。', material:'非接地宽侧墙、实体包头', meaning:'用热量与速度组织侧影' },
  { key:'industrial-segments', name:'工业分段侧墙框架', cases:[26], emotion:['工业','沉稳'], colors:[['黑','#1D1F21',78],['铅灰','#828589',17],['原橙','#D65B2F',5]], composition:'利用侧墙原有重复分段，用银灰旧边串成低重心连续框架；上部黑鞋面安静。', shape:'矩形重复、错位停顿、磨损边线', continuation:'仅描现有实体段的边；不制造新分割线、假金属结构或接地涂层。', technique:'非接地侧墙定向干刷', boundary:'橙色原有底部节点为原鞋信息，不能借机改接地底。', material:'有分段结构的非接地侧墙', meaning:'把已有模塑结构读成有秩序的工业节奏' },
  { key:'galaxy-foam', name:'泡沫鞋银蓝星云', cases:[28], emotion:['夏夜','幻想'], colors:[['炭黑','#171921',48],['银白','#CFD1D5',30],['星云紫蓝','#555695',22]], composition:'闭合泡沫鞋身前端银白、后端紫蓝单向雾化，少量白色点星帮助观察距离变化。', shape:'前实后虚、柔边星云、细小散点', continuation:'原有孔洞与原有带保持形状颜色，非接地鞋身外面按整体曲率连续。', technique:'泡沫兼容底涂后分层喷色（待试样）', boundary:'不新增宝石饰件；不喷接地面、孔内或转轴。', material:'可验证附着的非接地 EVA／泡沫外表面', meaning:'夏夜天空的轻盈玩趣' },
  { key:'ice-minimal', name:'冰蓝侧墙与上部留白', cases:[32], emotion:['冷静','极简'], colors:[['白','#E8EFF4',66],['冰蓝','#B7D2E4',25],['中蓝','#648DB5',9]], composition:'浅色鞋面保持宽留白，前端非接地侧墙一块完整冰蓝色面与后部低密度线条平衡。', shape:'低重心水平色块、极少方向线', continuation:'针织只在相邻边缘有低覆盖淡蓝呼应，主色面留在实体侧墙。', technique:'侧墙柔性整片改色、局部薄喷', boundary:'不整片改变开放针织明度、饱和度或底色。', material:'非接地宽侧墙，针织仅辅助', meaning:'克制而可见的寒冷感' },
  { key:'metal-pair', name:'左右鸳鸯金银角色互换', cases:[33], emotion:['对偶','复古竞技'], colors:[['冷银','#D0D4D4',43],['暖金','#CDA74F',43],['黑','#1C1D20',14]], composition:'左右鞋相同原裁片分别承担银与金主色，黑鞋带与相同边界把两只鞋统一成一对。', shape:'同构轮廓、异色镜像、正反对应', continuation:'所有角度按真实左右物理鞋映射；Logo 非金属可跟随本脚主色。', technique:'左右鞋分别遮罩金属漆视觉', boundary:'不把一双变两双，不改变底纹或真实金属标识。', material:'成对闭合皮革、合成革实体裁片', meaning:'用互补而非同色统一建立成对关系' },
];

const sqlValue = value => value == null ? 'NULL' : typeof value === 'number' ? String(value) : `'${String(typeof value === 'object' ? JSON.stringify(value) : value).replaceAll("'", "''")}'`;
const allCases = examples.flatMap(example => example.cases);
if (examples.length !== 18 || new Set(allCases).size !== 38 || [...new Set(allCases)].some(number => number < 1 || number > 38)) throw new Error('B group case coverage is incomplete');
const columns = ['id','name','category','source_type','status','summary','emotion','palette','composition','techniques','culture_elements','material_fit','creative_risk','trend_score','source_url','observed_at','created_at','updated_at','design_dna'];
const rows = examples.map(example => {
  const id = `ref-v336-b-${example.key}`;
  const dna = {
    tier:'classic', aliases:[example.name, `B-${example.cases.join('-')}`], sourceCategories:['鞋类'], season:'常青参考 / V3.36', sourceNote,
    evidence:`B 图 #${example.cases.join('、#')}。观察仅证实画面的主视觉位置、形状组织、颜色关系和表面延续；色值为视觉示意，实际材料与工艺未验证。`,
    colors:example.colors.map(([name,hex,percent],index)=>({role:index===0?'主色':index===1?'辅色':'强调色',name,hex,percent})),
    colorRelation:example.colors.map(color=>color[0]).join(' / '), colorTension:example.colors.length===4?5:3,
    expression:`${example.composition}形状：${example.shape}。`, logoStrategy:example.key==='logo-spotlight'?'原有非金属 Logo 为主角，几何与文字完全不变。':'原有非金属 Logo 可随主辅色关系参与，或作为负形留白；金属 Logo 原样。',
    meaning:example.meaning, transferability:`${example.continuation} ${example.boundary}`, production:`${example.technique}；${production}`, commercialTags:['用户参考','外侧定制','B组视觉机制'], commercialEvidence:'用户提供的设计案例，仅能证明视觉关系可参考；无法推断市场表现。',
    shoeType:'按当前原鞋鞋型和真实材质重新判断', regionStrategies:[
      {region:'左外侧主视觉',observed:example.composition,technique:example.technique,transfer:`按当前原鞋材料重新落位；${example.shape}。`,confidence:'high'},
      {region:'相邻表面延续',observed:example.continuation,technique:'分材质遮罩或低覆盖延续',transfer:example.boundary,confidence:'medium'},
    ], innovationDirections:['保留主形但改变尺度与重心','用当前原鞋允许表面重排色彩关系','在保持同一意义下改变边缘与疏密'],
  };
  if (Math.abs(dna.colors.reduce((sum,color)=>sum+color.percent,0)-100)>0.001) throw new Error(`Invalid colors: ${id}`);
  const row = [id,`${example.name}｜B组解构`,'historical','user_curated_b_38','active',`${example.composition} ${example.continuation} ${example.boundary}`,example.emotion,example.colors.map(color=>`${color[0]} ${color[2]}%`),example.composition,[example.technique],[],[example.material],0.65,0,null,date,stamp,stamp,dna];
  return `INSERT INTO design_library_entries (${columns.join(',')}) VALUES (${row.map(sqlValue).join(',')}) ON CONFLICT(id) DO NOTHING;`;
});
const output = new URL('../drizzle/0042_v336_reference_b_38_dna.sql', import.meta.url);
fs.writeFileSync(output, rows.join('\n--> statement-breakpoint\n')+'\n--> statement-breakpoint\nPRAGMA optimize;\n');
console.log(`Prepared ${examples.length} Design DNA entries from ${new Set(allCases).size} B-group image records.`);
