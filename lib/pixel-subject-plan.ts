/**
 * Post-selection subject binding for an already selected pixel surface grammar.
 * This module never chooses a layer, palette, carrier, craft, role or footprint.
 * Its private hash does not advance the planner's random stream. Source evidence
 * is deliberately not read: a pictured example is not a requested character.
 */
export type PixelSubjectFamily = 'animal' | 'original-mascot' | 'symbol' | 'original-motif';
export type PixelSubject = {
  family: PixelSubjectFamily;
  motif: string;
  silhouette: string;
  construction: string;
  origin: 'explicit' | 'automatic';
  executionKey: string;
};
export type PixelSubjectLayer = {
  id: string;
  medium: string;
  formKey?: string;
  role: string;
  instruction: string;
  pixelSubject?: PixelSubject;
  illustratedSubject?: PixelSubject;
};
export type PixelSubjectHypothesis = { intent: string; intentContract?: { raw: string }; layers?: readonly PixelSubjectLayer[] };
export type PixelSubjectOptions = { seed: string; themes?: readonly string[] };

type SubjectTemplate = {
  key: string;
  family: PixelSubjectFamily;
  motif: string;
  aliases: readonly string[];
  silhouette: string;
  construction: string;
  poses: readonly string[];
  themes: RegExp;
};

const subject = (key: string, family: PixelSubjectFamily, motif: string, aliases: string[], silhouette: string, construction: string, poses: string[], themes: RegExp): SubjectTemplate =>
  ({ key, family, motif, aliases: [motif, ...aliases], silhouette, construction, poses, themes });

// Anatomical/graphic construction vocabularies, not a closed input whitelist.
// Every base shape differs before colours, names or position are considered.
const subjects: readonly SubjectTemplate[] = [
  subject('horse','animal','马',['小马','骏马','horse'],'横长躯干、抬升细颈与长吻，四条分离细腿和短鬃尾','先连躯干与颈头，再用腿间负形分开四肢',['前腿抬起、后腿支撑','四腿错步、颈部前探','前腿屈起、尾巴后扬'],/草原|奔跑|自由|运动|牧场|速度|grass|run/iu),
  subject('sheep','animal','羊',['小羊','绵羊','山羊','sheep','lamb'],'宽圆绒团躯干、外探小头、四条短腿与短尾','阶梯团块围成蓬松体，腹下四个短柱留间隙',['低头站立、背部平缓','侧身跃起、前后腿错开','转头回望、两耳外张'],/牧场|田园|温柔|治愈|云|farm|gentle/iu),
  subject('fox','animal','狐狸',['小狐狸','狐','fox'],'尖耳楔形头、低伏长身、巨大蓬松尾与短腿','头身尾分三体块，尾的宽度明显大于腿',['尾巴后展、前足前伸','蜷坐、尾巴包住身侧','跃起、尾巴向上折转'],/森林|机灵|探索|秋|forest|explor/iu),
  subject('whale','animal','鲸鱼',['鲸','小鲸鱼','whale'],'横向纺锤躯干、宽尾柄与双叶尾鳍，不设陆地四腿','保留腹部弧阶、胸鳍与尾鳍之间的负形',['尾鳍上扬、头部平直','头部上抬、尾鳍下沉','腹部上拱、胸鳍外伸'],/海洋|海|水|宁静|流动|ocean|sea|water/iu),
  subject('parrot','animal','鹦鹉',['小鹦鹉','parrot'],'大弯喙、小圆头、折叠翼与向下的长尾羽','喙与头留凹口，翼和尾按独立阶梯块衔接',['侧身栖立、两爪收拢','一翼展开、长尾后倾','头部回转、双翼半开'],/热带|雨林|森林|活泼|tropical|forest/iu),
  subject('rabbit','animal','兔子',['小兔','兔','rabbit','bunny'],'两只高长耳、小前肢与厚大后腿，短圆尾','双耳之间和前后腿之间均留可读负形',['后足蹬地、耳向后倾','直身坐起、双耳高低错落','伏身、前足向前探'],/甜|春|活泼|治愈|spring|cute/iu),
  subject('turtle','animal','乌龟',['海龟','龟','turtle'],'低矮穹顶背甲、前探头部和四个侧伸肢端','背甲用大阶梯拱，头与肢端分开外探',['头向前探、四肢外展','前肢抬起、后肢平伸','回头、近侧肢端向前'],/海|水|慢|安静|守护|ocean|calm/iu),
  subject('octopus','animal','章鱼',['小章鱼','octopus'],'圆顶头囊与八条向外分散的短腕','头囊与腕连通，腕间保留八向开口而不画四腿',['八腕呈高低扇形','两腕上举、其余下垂','腕端交错内卷、外轮廓疏开'],/海洋|深海|奇想|柔软|ocean|sea/iu),
  subject('butterfly','animal','蝴蝶',['butterfly'],'纤细中轴、左右两对阔翼与双触角','上翼大而下翼小，翼间凹口与身体负形分明',['四翼完全展开','双翼向上合拢成窄形','前翼抬高、后翼向外展'],/花|春|轻盈|蜕变|浪漫|flower|spring/iu),
  subject('jellyfish','animal','水母',['jellyfish'],'宽伞盖与多条向下悬垂的细触须','伞盖为完整块，触须长度不齐且根根分离',['伞盖平展、触须垂直','伞盖偏侧、触须向后弯','伞盖收拢、触须向外散开'],/海|水|漂浮|梦幻|ocean|sea|float/iu),
  subject('crane','animal','鹤',['仙鹤','crane'],'小头长喙、S形细颈、收束翼身与两条长腿','长颈和长腿由阶梯窄段连接，躯干保留重量',['单腿站立、颈部回弯','双翼展开、两腿后伸','低头前探、两腿跨步'],/东方|雅|水岸|自然|优雅|elegan/iu),
  subject('elephant','animal','大象',['elephant'],'厚重方圆躯干、宽耳、长鼻与四根粗腿','鼻与前腿之间留大凹口，耳作头旁独立大块',['象鼻向上卷、四腿站稳','象鼻下垂、前足抬起','头部侧转、耳朵外张'],/力量|守护|温暖|大地|strength/iu),
  subject('penguin','animal','企鹅',['penguin'],'竖向蛋形身体、两侧短鳍与一对外撇短足','头身相连，鳍端突出外轮廓，腹部用既定色组负形',['两鳍张开、双足分立','一鳍上扬、躯干侧倾','俯身滑行、短足后伸'],/冰|极地|冬|可爱|ice|winter/iu),
  subject('hedgehog','animal','刺猬',['hedgehog'],'低拱背、放射短刺、向前尖吻与四只小足','背部短刺改变外轮廓，腹下留低矮行走空隙',['鼻端前伸、短足错步','蜷成近圆、鼻端局部外露','前身抬起、后背下压'],/森林|秋|守护|自然|forest|autumn/iu),
  subject('seahorse','animal','海马',['seahorse'],'直立弯颈、细长管吻、鼓腹与盘卷长尾，无四腿','尾卷中保留孔洞，背鳍用一小组阶梯凸起',['尾端内卷、头部平伸','上身后仰、尾环下悬','颈部前弯、尾端外张'],/海|水|梦幻|ocean|sea/iu),
  subject('zebra','animal','斑马',['zebra'],'短直鬃、长吻与横身四蹄，颈部前倾','四蹄间隔可读，条纹只用本稿色组且不代替完整体形',['近侧前蹄抬起、后蹄撑地','低头、四腿展开站立','前后腿向两端跃开'],/草原|野性|节奏|运动|grass|wild/iu),
  subject('capybara','animal','水豚',['capybara'],'钝方头、厚桶状身、小圆耳与四条矮腿，几乎无尾','头身组成低重心长块，短腿用腹下缺口分开',['低头前行、背线平缓','坐卧、前足并拢','抬头、近侧前足前伸'],/治愈|温暖|安静|松弛|水岸|calm/iu),
  subject('dinosaur','animal','恐龙',['小恐龙','dinosaur'],'小前肢、强后腿与长平衡尾形成前低后高的躯干','头身尾重新原创，后腿和尾之间保留大三角负形',['双后腿跨步、尾巴平伸','屈身回望、尾巴上卷','前身上扬、后腿屈起'],/史前|远古|冒险|化石|prehistor|fossil/iu),
  subject('sprout-keeper','original-mascot','原创芽帽伙伴',['芽帽伙伴'],'双叶帽顶、窄长躯干、两只短臂与分开的方足','叶帽与身体比例自创，以一处脸部留白形成神态',['一臂招手、双足错步','抱膝坐下、叶帽侧倾','两臂张开、单足轻抬'],/森|成长|新生|治愈|自然|growth|forest/iu),
  subject('kite-wanderer','original-mascot','原创风筝旅人',['风筝旅人'],'菱形头、扁宽小身与两条柔性尾带状手臂','头部负形自创，不使用现成角色发型、服装或徽记',['两臂向上折、短足分开','侧身、两臂一前一后','屈身、双臂向两侧展开'],/风|旅行|自由|轻盈|travel|wind/iu),
  subject('pebble-pal','original-mascot','原创石团伙伴',['石团伙伴'],'上窄下宽的多边形身体、偏置小脸与两只粗短足','身体与小臂连成不对称轮廓，表情只占少量像素',['一臂抬起、重心偏左','屈膝坐下、双臂收拢','两臂展开、单足前踏'],/山|大地|安稳|硬朗|mountain|earth/iu),
  subject('cloud-sailor','original-mascot','原创云帆伙伴',['云帆伙伴'],'三峰云冠、倒梯形身体与单侧弯曲小臂','云冠大、身体窄，脸部与身体构成为原创非品牌形象',['云冠向前倾、双足跨步','抬手、云冠高低错落','坐下、云冠展开'],/天空|梦|云|漂浮|sky|dream|cloud/iu),
  subject('lantern-sprite','original-mascot','原创灯团精灵',['灯团精灵'],'上端小柄、六角灯身和两条短飘尾','灯身以完整块和中心负形表达，脸部比例原创',['两条飘尾向后展','两条飘尾一高一低','灯身侧倾、飘尾内卷'],/夜|温暖|光|东方|night|light/iu),
  subject('star','symbol','星星',['星形','star'],'五个长短有别的尖角环绕紧凑中心','以五角外轮廓及角间深凹口构形，不加入品牌记号',['上角最长、侧角收紧','左上角伸长、下角错落','底角拉长、上角短促'],/星|夜|希望|梦|太空|star|space/iu),
  subject('crescent','symbol','月牙',['月亮','新月','crescent','moon'],'宽弧外缘与内凹月湾构成两端尖的开放形','用连续阶梯带包围一整块月湾留白',['上尖端内收、下尖端拉长','下尖端收拢、上端外展','上下尖端错位、月湾变深'],/月|夜|安静|梦|moon|night/iu),
  subject('arrow','symbol','箭头',['arrow'],'单一宽箭首、收窄连接颈与短尾','箭首和尾部同网格连通，转角只用阶梯硬边',['单向右上折转','双折后朝前指向','短尾下移、箭首平伸'],/方向|前进|运动|速度|突破|direction|speed/iu),
  subject('lightning','symbol','闪电',['雷电','lightning'],'上宽下尖的两折锯齿状连续体','保留两处方向相反的缺口，避免任何品牌式轮廓',['上臂短、下臂拉长','中段宽、尖端侧伸','上端横展、下端双折'],/能量|电|速度|突破|energy|speed/iu),
  subject('heart','symbol','爱心',['心形','heart'],'双上瓣、中央凹口与下方单尖','两瓣不完全等宽，凹口和尖端清楚，用原定色组构成',['左瓣高、底尖右偏','右瓣宽、底尖竖直','两瓣收紧、底尖拉长'],/爱|温暖|陪伴|浪漫|love|warm/iu),
  subject('spark','symbol','光芒符号',['光芒','spark'],'细长四向尖端与一块紧凑菱形中心','四条尖端长短有级差，周围留白从中心发散',['竖向两端长、横端短','右上端突出、其他端收束','横向两端长、竖端短'],/光|闪耀|科技|明亮|light|shine/iu),
  subject('wave','symbol','波浪符号',['波浪','wave'],'单道前卷浪峰与向后渐低的长尾','卷峰内留一个大空洞，波尾由宽到窄逐级收束',['浪峰朝前、尾部平展','浪峰高耸、尾部短促','浪峰压低、尾部两级起伏'],/海|水|流动|运动|ocean|water/iu),
  subject('orbit','symbol','轨道符号',['轨道','orbit'],'偏心圆核与断开的扁环，环首尾错位','环用阶梯折线围成负形，两段与圆核保持可读间隙',['环斜向上、断口靠右','环偏竖、断口向下','环横向拉展、圆核偏上'],/宇宙|太空|科技|探索|space|tech/iu),
  subject('paper-crane','original-motif','纸鹤',['折纸鹤','origami crane'],'尖喙、折角细颈、两片三角翼与上翘短尾','折纸关系统一转为像素阶梯，翼间保留三角留白',['双翼展开、颈部前伸','双翼抬起、短尾向后','近翼展开、远翼收拢'],/东方|纸|祝愿|轻盈|paper|wish/iu),
  subject('flower','original-motif','花朵',['小花','花卉','flower'],'中心小方芯与五片大小错落的宽瓣','花瓣间有清楚凹口，用同一像素网格形成原创花形',['一片主瓣高出、余瓣环绕','左右瓣展开、上瓣收拢','下瓣拉长、花芯偏上'],/春|生长|浪漫|自然|flower|spring/iu),
  subject('mushroom','original-motif','蘑菇',['小蘑菇','mushroom'],'宽伞帽与下方细短柄，帽沿向两侧悬出','帽柄连接明确，帽下两侧以负形区分体块',['伞帽偏左、柄微弯','伞帽低宽、短柄竖直','伞帽高拱、柄向右折'],/森林|童话|治愈|秋|forest|fairy/iu),
  subject('rocket','original-motif','火箭',['rocket'],'尖顶长舱、两片底部尾翼与短焰形尾端','舱体与尾翼分出负形，窗口只用既定色组小块',['斜向升起、尾翼外展','竖直升起、一翼略长','平向飞行、尾端收紧'],/太空|探索|未来|童趣|space|future/iu),
  subject('leaf','original-motif','叶片',['叶子','树叶','leaf'],'一片中宽两端尖的叶身和细短叶柄','用一条斜向负形分出叶脉，边缘按少量阶梯起伏',['叶尖向上、叶柄左折','叶尖前伸、叶身弯曲','叶身收窄、叶柄向下'],/自然|森|清新|成长|nature|forest/iu),
];

const families: readonly [PixelSubjectFamily, RegExp][] = [
  ['animal',/动物|animal/iu],
  ['original-mascot',/动漫|二次元|卡通角色|吉祥物|简单角色|原创角色|小精灵|mascot|anime/iu],
  ['symbol',/符号|标点|几何标记|symbol/iu],
  ['original-motif',/原创图样|简单图样|原创纹样|自然图样|自然图案|motif/iu],
];
const nonSubject = /^(?:原创|简单|像素|像素风|风格|图形|图案|题材|主体|主角|主题|主视觉|主形|主场|完整|效果|化|块|艺术|绘画|绘|感|颗粒|质感|滤镜|锯齿|格子|方块|方格|马赛克|表达形式|语法|表现|处理|设计语言|几何|抽象|具象|小动物|卡通动物|单元|设计|表达|纹样|风|任意|其他|仅|仅仅|自动|随机|简洁|可爱|手绘|点缀|近看|远看|配色|颜色|背景|鞋面|鞋身|保持|保留|不变|动植物|动物|符号|动漫|二次元|卡通|原创角色|简单角色)+$/u;
const protectedName = /皮卡丘|宝可梦|哆啦[ a]?梦|哆啦a梦|机器猫|马里奥|超级玛丽|米奇|米妮|迪士尼|唐老鸭|hello\s*kitty|凯蒂猫|初音未来|蜡笔小新|海绵宝宝|龙猫|史努比|snoopy|pikachu|pokemon|pokémon|mario|doraemon|disney|mickey|nike|adidas|耐克|阿迪达斯|商标|品牌标识|品牌图形|现成角色|已有角色|《[^》]+》(?:的)?角色/iu;

/** Local, stable hash only; intentionally no Math.random or imported RNG. */
function hash(text: string): number {
  let value = 2166136261;
  for (let index = 0; index < text.length; index++) value = Math.imul(value ^ text.charCodeAt(index), 16777619);
  return value >>> 0;
}

type Clause = { text: string; negative: boolean; nonExclusive: boolean };
function clauses(text: string): Clause[] {
  // “Not limited to” does not ban its noun, and does not fix that noun as the
  // one requested subject. Positive replacements terminate a negative clause.
  const normalized = text
    .replace(/(^|[，,。；;！!？?\n])([^，,。；;！!？?\n]+?)(?:我)?(?:也|都)?(不要|不用|不画|不做)(?=$|[，,。；;！!？?\n]|换成|改成|改用|改为)/gu, '$1$3$2')
    .replace(/(?:不要|不能|不应|不该)(?:只|仅)(?:用|有|画|做)?|不(?:局限|限于|限|止)(?:于)?|not\s+(?:only|limited\s+to)/giu, '非限定：');
  return normalized
    .split(/[，,。；;！!？?\n]+|(?=(?:不要|不用|不画|不做|不加|不想要|不需要|禁止|避免|排除|不得|拒绝|去掉|别用|别画|不是|只用|仅用|只要|仅要|换成|改成|改用|改为|而是|但是|但要|但用|no\b|without\b|not\b))/iu)
    .map(part => ({ text: part.trim(), negative: /^(?:不要|不用|不画|不做|不加|不想要|不需要|禁止|避免|排除|不得|拒绝|去掉|别用|别画|不是|no\b|without\b|not\b)/iu.test(part.trim()), nonExclusive: part.includes('非限定：') || /比如|例如|举例|for example/iu.test(part) }))
    .filter(part => part.text.length > 0);
}

function namedTemplates(text: string): SubjectTemplate[] {
  let remaining = text;
  const found: SubjectTemplate[] = [];
  const names = subjects.flatMap(template => template.aliases.map(alias => ({ alias, template }))).sort((a,b) => b.alias.length - a.alias.length);
  for (const { alias, template } of names) {
    const escaped = alias.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');
    const pattern = new RegExp(/^[a-z ]+$/iu.test(alias) ? `\\b${escaped}\\b` : alias === '马' ? '马(?!上|虎|赛克|甲|克|拉松|里奥|路)' : alias === '羊' ? '羊(?!毛)' : escaped, 'giu');
    if (pattern.test(remaining)) {
      if (!found.includes(template)) found.push(template);
      remaining = remaining.replace(pattern, ' ');
    }
  }
  return found;
}

function openNames(text: string): string[] {
  const result: string[] = [];
  // Deliberately bounded noun extraction, not a claim of general language or
  // zoological recognition. Uncatalogued names keep an honest generic plan.
  const patterns = [
    /(?:像素(?:题材|主体|主角|图案)?(?:改成|换成|采用|使用|选择|用|画|做|是|为|[:：])?|(?:题材|主体|主角)(?:改成|换成|采用|使用|选择|用|是|为|[:：]))\s*[「“"']?([^，,。；;！!？?\n」”"']{1,40})/gu,
    /(?:画|绘制|采用|使用|换成|改成|改用|想要|只用|只要|用)(?:一只|一个|一枚|一组)?\s*[「“"']([^「“"'」”]{1,32})[」”"']/gu,
    /(?:换成|改成|改用|画|绘制|用)(?:一只|一个|一枚|一组)?\s*([^，,。；;！!？?\n]{1,32})/gu,
    /([^，,。；;！!？?\n]{1,24}?)(?:的)?像素(?:图案|图样|主体|角色)/gu,
  ];
  for (const pattern of patterns) for (const match of text.matchAll(pattern)) {
    const raw = match[1].replace(/^[「“"']|[」”"']$/gu, '').replace(/^(?:的|一只|一个|一枚|一组|原创|简单|小型|可爱|卡通|动漫风|二次元|像素|动物|符号|图案|题材|主体|主角|用|画|做|是|为|[:：]|\s)+/u, '')
      .split(/(?:仅作为|仅作|只作为|只作|作为|做|画|绘制|放在|放到|用于|为主|主题|题材|图案|图样|角色|主体|主图|主形|主视觉|轮廓|剪影|造型|风格|不|但|改成|换成|即可|就好|可以|都可|可用|和|或|以及|等|\/|、)/u)[0]
      .replace(/(?:的|就|吧|点缀|细节|近看|远看)$/u, '').trim();
    // “利用后跟原裁片边” names placement evidence, not a second animal or motif.
    const placementNoun = /^(?:原|原有|现有|后跟|前掌|中腰|后腰|侧面|边缘)*(?:裁片|车缝|缝线|覆片|边缝|空隙|负形|纹理|Logo外围)/iu.test(raw);
    if (!raw || raw.length > 24 || placementNoun || nonSubject.test(raw) || /^(?:浅|深|淡|亮|暗)?(?:[红蓝绿紫黄黑白灰橙粉]|.*色(?:系)?)$/u.test(raw) || /[=<>[\]{}]|鞋|材质|工艺|颜色|配色|保留|保持|只|别|禁|不要|不能|增加|完成|执行/u.test(raw)) continue;
    if (subjects.some(item => item.aliases.some(alias => alias.toLowerCase() === raw.toLowerCase())) || protectedName.test(raw)) continue;
    if (!result.includes(raw)) result.push(raw);
  }
  return result;
}

function openTemplate(name: string): SubjectTemplate {
  const family: PixelSubjectFamily = /兽|豚|獭|貘|鹿|鸟|鱼|鲸|虫|蜂|蝶|蛾|虾|蟹|蚌|贝|猫|狗|犬|熊|鼠|猴|猿|蛇|蜥|蛙|鸭|鹅|鸡|猪|牛|驴|骡|骆驼|羊驼|犰狳/u.test(name) ? 'animal' : /精灵|伙伴|角色|少年|少女|旅人|萌物/u.test(name) ? 'original-mascot' : /符|标点|徽记|问号|叹号/u.test(name) ? 'symbol' : 'original-motif';
  return subject(`open-${hash(name).toString(36)}`, family, name, [],
    `「${name}」的原创单体剪影；先按对象辨识特征确定主块、长宽与附属块`,
    '未预设该题材专用骨架；按实际对象简化轮廓和关键负形，不沿用其他动物体形',
    ['选择一处明确转折并拉开主次体块','重排主体重心与附属块方向','改变外缘起伏与负形开口'], /$^/u);
}

type SubjectIntent = { requested: SubjectTemplate[]; forbidden: Set<string>; forbiddenFamilies: Set<PixelSubjectFamily>; allowedFamilies: Set<PixelSubjectFamily>; positive: string };
function readSubjectIntent(intent: string): SubjectIntent {
  const parts = clauses(intent);
  const result: SubjectIntent = { requested: [], forbidden: new Set(), forbiddenFamilies: new Set(), allowedFamilies: new Set(), positive: '' };
  for (const part of parts) {
    const open = openNames(part.text).map(openTemplate);
    const named = namedTemplates(part.text).filter(item => !open.some(other => item.aliases.some(alias => other.motif.includes(alias))));
    const matches = [...named, ...open];
    if (part.negative) {
      matches.forEach(item => result.forbidden.add(item.key));
      families.forEach(([family, pattern]) => { if (pattern.test(part.text)) result.forbiddenFamilies.add(family); });
    } else {
      result.positive += `${part.text} `;
      if (!part.nonExclusive) {
        // Named IP is not an original requested subject. Translate the intent
        // to an independently constructed mascot, without recreating its DNA.
        if (protectedName.test(part.text)) result.requested.push(subject('original-ip-alternative','original-mascot','原创几何伙伴',[], '偏心菱形头、上窄下宽身体、短臂与分离方足','独立创作头身比例与面部留白，不复刻现成角色、服饰或品牌标识',['一臂上举、双足错步','坐下、两臂外展','侧倾、单足抬起'],/$^/u));
        else result.requested.push(...matches);
        families.forEach(([family, pattern]) => { if (pattern.test(part.text)) result.allowedFamilies.add(family); });
      }
    }
  }
  result.requested = [...new Map(result.requested.map(item => [item.key, item])).values()].filter(item => !result.forbidden.has(item.key) && !result.forbiddenFamilies.has(item.family));
  return result;
}

/** Distinguish “no pixel dinosaur” from a ban on pixel grammar itself. */
export function isSpecificPixelSubjectExclusion(clause: string): boolean {
  if (!/像素|pixel/iu.test(clause)) return false;
  return clauses(clause).some(part => (part.negative || part.nonExclusive) && /像素|pixel/iu.test(part.text)
    && (namedTemplates(part.text).length > 0 || openNames(part.text).length > 0 || families.some(([, pattern]) => pattern.test(part.text))));
}

function chooseSubject(intent: SubjectIntent, seed: string, themeText: string, counts: Map<string, number>, usedShapes: Set<string>): PixelSubject {
  const explicit = intent.requested.length > 0;
  const eligible = explicit ? intent.requested : subjects.filter(item => !intent.forbidden.has(item.key) && !intent.forbiddenFamilies.has(item.family)
    && (intent.allowedFamilies.size === 0 || intent.allowedFamilies.has(item.family)));
  // Contradictory blanket exclusions do not license a forbidden stock animal.
  // Keep a neutral original construction marked as unresolved in the prompt.
  const choices = eligible.length ? eligible : [subject('unresolved','original-motif','待确认的像素题材',[], '尚无满足当前题材排除条件的完整剪影', '需先确认题材，不擅自补入已禁止的动物、角色或符号', ['保留本层已定职责'], /$^/u)];
  const minimumUse = Math.min(...choices.map(item => counts.get(item.key) || 0));
  const ranked = choices.filter(item => (counts.get(item.key) || 0) === minimumUse).map(item => {
    const weight = item.themes.test(`${intent.positive} ${themeText}`) ? 8 : 1;
    return { item, score: -Math.log((hash(`${seed}|subject|${item.key}`) + 1) / 4294967297) / weight };
  }).sort((a,b) => a.score - b.score || a.item.key.localeCompare(b.item.key));
  const chosen = ranked[0].item;
  const count = counts.get(chosen.key) || 0;
  const offset = hash(`${seed}|pose|${chosen.key}`) % chosen.poses.length;
  const pose = Array.from({ length: chosen.poses.length }, (_, index) => (offset + index) % chosen.poses.length).find(index => !usedShapes.has(`pixel-subject-v1:${chosen.key}:${index}`)) ?? offset;
  usedShapes.add(`pixel-subject-v1:${chosen.key}:${pose}`);
  counts.set(chosen.key, count + 1);
  return { family: chosen.family, motif: chosen.motif, silhouette: `${chosen.silhouette}；${chosen.poses[pose]}`,
    construction: chosen.construction, origin: explicit ? 'explicit' : 'automatic', executionKey: `pixel-subject-v1:${chosen.key}:${pose}` };
}

const isPixel = (layer: PixelSubjectLayer) => layer.medium === 'surface' && layer.formKey === 'pixel-figure-grammar';

// This is an image-grounded placement instruction, not detected target geometry.
// It stays inside the selected layer; existing subjects are never recompiled.
export const pixelPlacementRelation = '落位关系：上述形态是识别特征，姿态可顺真实裁片调整；原覆条遮挡处不补画肢体。先保留结构，再以轮廓、局部显露与负形表达题材，不须全身全露；不改缝线纹理或将Logo当形象组成。';

/** Bind final selected hypotheses only, before saving their draft state. */
export function compilePixelSubjects<T extends PixelSubjectHypothesis>(hypotheses: readonly T[], options: PixelSubjectOptions): T[] {
  const counts = new Map<string, number>();
  const usedShapes = new Set<string>();
  let pixelIndex = 0;
  return hypotheses.map((hypothesis, hypothesisIndex) => {
    const pixels = hypothesis.layers?.filter(isPixel) || [];
    if (!pixels.length) return hypothesis;
    const ordinal = pixelIndex++;
    const saved = pixels.find(layer => layer.pixelSubject)?.pixelSubject;
    if (saved) {
      const key = saved.executionKey.split(':')[1];
      usedShapes.add(saved.executionKey);
      counts.set(key, (counts.get(key) || 0) + 1);
      if (pixels.every(layer => layer.pixelSubject)) return hypothesis;
    }
    const lead = pixels.find(layer => layer.role === 'primary') || pixels[0];
    // The planner may fill an empty request with an automatic design meaning.
    // Only the retained user input can confer explicit subject provenance.
    const requestedIntent = hypothesis.intentContract?.raw ?? hypothesis.intent;
    const selected = saved || chooseSubject(readSubjectIntent(requestedIntent), `${options.seed}|${ordinal}|${hypothesis.intent}|${lead.id}`, `${options.themes?.[hypothesisIndex] || ''} ${hypothesis.intent}`, counts, usedShapes);
    const leadInstruction = `二维像素印绘题材=${selected.motif}：${selected.silhouette}。${selected.construction}；中粗阶梯外缘，内部2—4块连续色面与必要特征，周围留白，不填细密马赛克。只用本稿色组，保持既定尺度和职责，不复刻现成角色或品牌。；${pixelPlacementRelation}`;
    const echoInstruction = `像素同题材=${selected.motif}；只取主体局部大阶梯边缘或完整负形作从属回声，周围留白，不铺碎像素；沿用本层既定尺度和职责，不另起完整主角。`;
    return { ...hypothesis, layers: hypothesis.layers!.map(layer => !isPixel(layer) || layer.pixelSubject ? layer : {
      ...layer, pixelSubject: selected,
      instruction: `${layer.instruction}${layer.instruction ? '；' : ''}${layer === lead && !saved ? leadInstruction : echoInstruction}`,
    }) };
  });
}

/** New illustrated figures reuse subject identity, never pixel construction. */
/** Reuses the existing subject identity and silhouette for NON-pixel accents.
 * Pixel construction/grid instructions are deliberately not exported here. */
export function existingIllustrationVocabulary(theme:string,negative=''){
 const intent=readSubjectIntent(negative);
 const allowed=subjects.filter(s=>!intent.forbidden.has(s.key)&&!intent.forbiddenFamilies.has(s.family));
 const eligible=allowed.filter(s=>s.family!=='original-mascot' && s.themes.test(theme));
 const pool=eligible.length?eligible:allowed.filter(s=>s.family==='symbol'||s.family==='original-motif');
 return pool.map(s=>({key:s.key,family:s.family,motif:s.motif,silhouette:s.silhouette,poses:[...s.poses],source:`subject-v435:${s.key}`}));
}
export function compileIllustratedSubjects<T extends PixelSubjectHypothesis>(hypotheses:readonly T[],options:PixelSubjectOptions):T[] {
  const counts=new Map<string,number>(),shapes=new Set<string>();
  return hypotheses.map((hypothesis,index)=>{
    const raw=hypothesis.intentContract?.raw ?? hypothesis.intent;
    const intent=readSubjectIntent(raw.replace(/(?:手绘|平涂|几何|原创)([^，,。；;\n]{1,16}?)(?:图形|图画|插画)/gu,'画$1图案'));
    const layers=hypothesis.layers || [];
    const figures=layers.filter(layer=>layer.medium==='surface' && layer.formKey==='logo-symbol-focal'
      && (layer.instruction.includes('ILLUSTRATED_FIGURE_V1') || intent.requested.length>0 || intent.allowedFamilies.has('animal') || intent.allowedFamilies.has('original-mascot')));
    if(!figures.length || figures.every(layer=>layer.illustratedSubject)) return hypothesis;
    const selected=chooseSubject(intent,`${options.seed}|illustrated|${index}`,`${options.themes?.[index] || ''} ${hypothesis.intent}`,counts,shapes);
    const identity={...selected,construction:'自然连续外轮廓与清楚关键负形，手绘插画，不采用像素构造',executionKey:selected.executionKey.replace('pixel-subject-v1','illustrated-subject-v1')};
    const lead=figures.find(layer=>layer.role==='primary') || figures[0];
    return {...hypothesis,layers:layers.map(layer=>!figures.includes(layer) || layer.illustratedSubject?layer:{...layer,illustratedSubject:identity,
      instruction:`${layer.instruction}；原创插画题材=${identity.motif}，识别特征与候选姿态=${identity.silhouette}。${layer===lead?'姿态按当前鞋主载体调整，不要求完整全身全露；先让轮廓服从鞋的长向、转折及遮挡。':'只承接同一主体的局部特征或色面，不再添加完整第二只角色。'}自然曲线与手绘线、连续色面表达，禁止像素方块或阶梯边；颜色和明暗沿用本稿，原结构、材质与全部原标保持。`})};
  });
}
