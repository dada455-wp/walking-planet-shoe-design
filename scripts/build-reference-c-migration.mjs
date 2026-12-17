// Convert the 43 manually reviewed C-group before/after boards into reusable
// design DNA. Similar colourways are one visual grammar, so they do not gain
// extra probability merely because the same composition appears repeatedly.
import fs from 'node:fs';

const date = '2026-09-26';
const stamp = '2026-09-26T15:30:00.000Z';
const production = '先按当前原鞋重新识别实体覆件、开放网面、品牌载体、非接地侧墙与锁定区；所有图形在真实接缝和材料空隙处分段对位。开放网面只承接透明薄喷、稀疏点层或低覆盖综合色，金属 Logo、鞋舌、鞋口、拉环、快速鞋带和接地外底保持原样。图片只能证明视觉关系，附着、耐折、耐磨、遮罩可达性与左右复现均需实物试样。';

const examples = [
  {
    key: 'material-density-burst', name: '材料密度爆发',
    files: ['泼墨 黑.png','泼墨 蓝色  头部主力更改.png','紫色 泼墨.png','绿色 泼墨 头部重点.png','喷 撞色.png','渐变 泼墨.png'],
    emotion: ['动势','街头','高能'], colors: [['原鞋中性底','#E9E5DA',52],['综合色主场','#236F82',30],['高纯强调','#F06B24',18]],
    composition: '从鞋头或一块实体壳片形成高密度主爆发，沿相邻覆件转为破边和中密度色流，经过网面时只剩透明、稀疏的同向桥接。',
    shape: '一个偏置高密度焦点、单向减密、少量远端回声', technique: '实体面遮罩喷色＋破边干刷＋网面低覆盖薄喷',
    logo: '非金属 Logo 保持几何和字形，可由主色场穿越或以反色显现；金属 Logo 原样。', meaning: '同一能量在不同材料上改变覆盖密度而不失连续性',
  },
  {
    key: 'cage-window-field', name: '骨架窗口能量场',
    files: ['机能.png','闪电 硬核 技能.png'], emotion: ['机能','速度','硬朗'],
    colors: [['深色结构','#171A20',55],['电光主色','#2F8ED8',30],['信号亮色','#D7F04A',15]],
    composition: '原有骨架保持完整可读，在真实窗口和条带间隙下建立连续综合色场；骨架用交替明暗或局部高光压住底图，并与厚侧墙形成一次方向转折。',
    shape: '重复结构框架、窗口内连续底图、前后一次能量转折', technique: '骨架精确遮护＋窗口底层分段对位＋侧墙综合色延续',
    logo: 'Logo 服从骨架与底图的一主一辅关系，不能被综合色吞没。', meaning: '把工程结构读成可见的速度通道',
  },
  {
    key: 'logo-colour-carrier', name: '品牌载体综合色',
    files: ['复古 logo​改色.png','手绘 logo​改色.png','改色 logo​突出.png'], emotion: ['品牌感','复古','精确'],
    colors: [['承载面综合色','#DDD4BE',58],['Logo对比色','#9A3E35',27],['细节暗色','#303237',15]],
    composition: '把原有非金属 Logo 与承载片作为一组完整设计面，Logo 改色、分段色或光泽反差形成主焦点，邻接实体片只用一个缩小片段回应。',
    shape: '清楚品牌轮廓、面积悬殊的主辅关系、精确边界', technique: '非金属 Logo 精准改色／光泽层＋承载片综合色',
    logo: 'Logo 本体是主角，但位置、字形、拼写、比例、间距和识别全部锁定。', meaning: '让原有品牌结构成为设计语言而不是被绕开的保护区',
  },
  {
    key: 'hero-logo-crossing', name: '放大 Logo 关系场',
    files: ['扩大logo 星空.png','星空 换鞋带 logo​放大.png','改色 logo​扩大 改色 喷.png','撞色  抽象 logo​增强.png'], emotion: ['图形化','醒目','未来'],
    colors: [['深底','#20212A',57],['主识别色','#E6C24A',28],['空间强调','#5B73B9',15]],
    composition: '以原有非金属 Logo 或品牌几何为唯一识别核心，在其承载区建立同构放大、裁切回声或综合色穿越，并把同一方向延续到相邻实体覆件或宽侧墙。',
    shape: '一个巨大识别轮廓、一处裁切回声、大片负形', technique: '表面遮罩图形＋同构回声＋相邻实体分段对位',
    logo: '不得创造新品牌或改变原标；所谓放大只允许做同构表面回声，原 Logo 必须仍在原位清晰存在。', meaning: '从品牌几何中生长出整鞋构图',
  },
  {
    key: 'fore-rear-temperature', name: '前后温差对话',
    files: ['改色 头尾呼应.png','整体改色.png','改色 星空底.png'], emotion: ['完整','平衡','流动'],
    colors: [['原鞋缓冲色','#E7E0D1',48],['前掌冷色','#55B9C2',30],['后场暖色','#B64D58',22]],
    composition: '前掌与后腰承担冷暖或明暗不同的两个大色域，中腰用较窄的综合色桥接；两端不做相同复制，而用面积与方向形成问答。',
    shape: '前后双锚点、面积不等、中部收束', technique: '实体裁片综合色层＋定向渐变桥接',
    logo: 'Logo 位于其中一个色域内时以反差保持清楚，并成为两端关系的节拍点。', meaning: '让鞋的行进方向产生可读的前后叙事',
  },
  {
    key: 'localized-patina-map', name: '局部风化地图',
    files: ['美拉德 做旧 复古.png','鞋帮做旧.png','涂鸦 做旧 黑白.png','做旧 山系.png','做旧 镭射  鞋帮设计.png'], emotion: ['复古','户外','时间感'],
    colors: [['沉稳底色','#51483F',57],['风化综合色','#A48A6A',28],['残留强调','#C9B7A0',15]],
    composition: '把风化集中在一条有方向的实体包覆路径和宽侧墙，保留一块干净对照区；折弯、边缘和主场具有不同密度，不能全鞋平均撒脏。',
    shape: '边缘聚集、中心减密、一处干净负形', technique: '底色＋定向擦染＋干刷边缘＋局部残留色',
    logo: 'Logo 保持完整清楚，可用干净负形或低覆盖旧化与周围形成层级。', meaning: '把使用痕迹组织成有重心的表面地图',
  },
  {
    key: 'ground-up-gradient', name: '地面升起的渐变层',
    files: ['紫色渐变.png','渐变​ 手绘 涂鸦 个性.png','手绘 渐变 涂鸦  增加鞋带.png'], emotion: ['梦幻','个性','上升感'],
    colors: [['中性上部','#D8D3CB',46],['低位紫蓝','#625A9D',34],['手绘亮点','#E08A73',20]],
    composition: '从宽侧墙或低位实体覆件开始形成高饱和主场，向上逐步降低覆盖；少量手绘线只在一个焦点穿过渐变，不把渐变铺成统一滤镜。',
    shape: '低重心宽带、向上消散、一处穿越线', technique: '分层透明喷色＋局部表面手绘',
    logo: 'Logo 以明暗反差穿过渐变，或保持原色成为稳定锚点。', meaning: '色彩由地面向鞋面生长并留下个人笔迹',
  },
  {
    key: 'dark-starfield-depth', name: '暗色星云景深',
    files: ['星空.png','星空 黑银.png','星空 蝴蝶结鞋带.png'], emotion: ['宇宙','深邃','冷光'],
    colors: [['夜空深底','#171A26',60],['星云综合色','#5D5C98',25],['冷银星点','#CED6DE',15]],
    composition: '在一块或相连的实体画布上建立前实后虚的星云综合色，大点、中点和极少亮点构成三档景深；其余鞋面保留安静暗场。',
    shape: '非均匀星点、柔边云团、清楚密度方向', technique: '透明雾化综合色＋受控三档点层',
    logo: '非金属 Logo 可用冷银或负形显现；不以蝴蝶结、坠饰或额外鞋带作为设计。', meaning: '用密度和明度而非装饰配件建立空间深度',
  },
  {
    key: 'coded-symbol-system', name: '编码符号系统',
    files: ['C1 个性 符号 改色.png','C2 个性 符号 改色.png','字模 黑白.png'], emotion: ['个人化','街头','信息感'],
    colors: [['高反差底','#ECE9E1',55],['编码深色','#25272A',30],['单一信号色','#C64A3D',15]],
    composition: '原创短句、日期、数字或编号组成一个统一语系，只在一处形成可读主簇，在远端以更小尺度留一次回声；大色面先于文字成立。',
    shape: '一主簇一回声、尺度跳跃、清楚阅读方向', technique: '模板字／表面印刷视觉＋实体色场',
    logo: '原创编码与品牌 Logo 保持距离和层级，不仿冒品牌字样、不覆盖原标。', meaning: '把个人叙事压缩成可读的鞋面信息层',
  },
  {
    key: 'cultural-dark-emblem', name: '文化暗色徽记',
    files: ['改色 换鞋带 符号.png','黑金 复古 符号.png','中国结 换鞋带.png'], emotion: ['暗黑','文化','仪式感'],
    colors: [['深黑底','#1C1B1B',62],['旧金综合色','#B79352',25],['深红强调','#8E3432',13]],
    composition: '只在风格相符时选择一个原创扁平徽记作为次焦点，以黑金或黑红大色场承托；符号周围保留呼吸，不把骷髅、刀片、拳套或文化结饰强加给每款。',
    shape: '单一徽记、环形或盾形承载场、少量线性回声', technique: '平面遮罩图形＋旧金色层或低光泽反差',
    logo: '徽记不得替换品牌 Logo；金属 Logo 原样，非金属 Logo 以同色系反差参与。', meaning: '符号是偶发的主题语言而不是完成度清单',
  },
  {
    key: 'surface-band-illusion', name: '交叉表面带错视',
    files: ['改色 增加绑带 做旧.png','渐变 增加绑带.png','做旧 绑带.png','做旧 改色 增加绑带.png'], emotion: ['解构','硬核','层叠'],
    colors: [['原鞋深底','#222428',61],['表面带主色','#D8C7A5',27],['边缘强调','#9D4941',12]],
    composition: '把参考中的外加绑带转译成绘制在原有实体表面上的两条宽窄不同路径，在一个偏置交点发生叠压错视，并在原接缝处分段停止。',
    shape: '斜向交叉、宽窄悬殊、一次视觉压接', technique: '硬边表面遮罩＋叠色阴影或旧化边缘',
    logo: '路径可绕过或托住原 Logo，不遮挡、不悬挂实体配件。', meaning: '不改变结构也能获得层叠和解构张力',
  },
  {
    key: 'graffiti-hierarchy', name: '涂写主场与留白',
    files: ['涂鸦.png','涂鸦 换鞋带.png','涂鸦 增加绑带.png','涂鸦 换鞋带  增加坠饰.png'], emotion: ['自由','青年','手作'],
    colors: [['原鞋留白','#EAE5DB',50],['涂写主色','#2F6A76',32],['反差强调','#E06B3D',18]],
    composition: '一块宽阔实体画布承担完整原创涂写主形，另一处只出现裁切回声；粗线、细线和综合色块形成远中近层级，不能均匀铺满。',
    shape: '一个远读主形、局部细写、大片主动留白', technique: '表面手绘＋遮罩综合色块＋少量干湿边变化',
    logo: 'Logo 作为负形或反色嵌入主场，保持品牌识别；不采用额外鞋带、绑带或坠饰。', meaning: '在完整构图中保留手作的不规则生命力',
  },
];

const expectedFiles = 43;
const allFiles = examples.flatMap(example => example.files);
if (examples.length !== 12 || allFiles.length !== expectedFiles || new Set(allFiles).size !== expectedFiles) {
  throw new Error(`C group coverage is incomplete: ${examples.length} grammars / ${new Set(allFiles).size} unique files`);
}

const sqlValue = value => value == null ? 'NULL' : typeof value === 'number' ? String(value) : `'${String(typeof value === 'object' ? JSON.stringify(value) : value).replaceAll("'", "''")}'`;
const columns = ['id','name','category','source_type','status','summary','emotion','palette','composition','techniques','culture_elements','material_fit','creative_risk','trend_score','source_url','observed_at','created_at','updated_at','design_dna'];
const runtimeEntries = [];
const rows = examples.map(example => {
  const id = `ref-v366-c-${example.key}`;
  const sourceNote = `用户提供 C 组 43 张流行鞋定制前后对照图；本组机制覆盖：${example.files.join('、')}。同构色稿合并为一个 DNA，避免重复加权。`;
  const dna = {
    tier:'classic', aliases:[example.name, `C-${example.key}`], sourceCategories:['鞋类'], season:'常青参考 / V3.66', sourceNote,
    evidence:`按原始像素观察 ${example.files.length} 张相关前后对照，只提取可见的构图、颜色角色、密度、边缘与跨部位关系；色值为视觉种子，材料工艺未验证。`,
    colors:example.colors.map(([name,hex,percent],index)=>({role:index===0?'主色':index===1?'辅色':'强调色',name,hex,percent})),
    colorRelation:example.colors.map(color=>color[0]).join(' / '), colorTension:example.key.includes('logo-colour')?3:4,
    expression:`${example.composition}形态：${example.shape}。`, logoStrategy:example.logo,
    meaning:example.meaning,
    transferability:`保留主形、方向、面积级差、综合色密度和有意留白；按当前鞋型改换承载裁片，不复制原图具体图案。参考中出现的额外鞋带、绑带、蝴蝶结、吊坠和扣件只转译为二维表面关系，不新增实体结构。`,
    production:`${example.technique}；${production}`,
    commercialTags:['用户参考','C组视觉机制','完整外侧设计'], commercialEvidence:'用户提供的流行鞋设计前后案例，只能证明视觉关系值得参考，不能据此推断销量或生产可行性。',
    shoeType:'按当前原鞋的鞋型、真实材料、可见厚度与有效面积重新落位',
    regionStrategies:[
      {region:'左外侧主构图',observed:example.composition,technique:example.technique,transfer:`${example.shape}；选择当前鞋最有效的实体主锚点。`,confidence:'high'},
      {region:'相邻结构与非接地侧墙',observed:'主形在相邻实体、骨架窗口、品牌载体或侧墙形成连续或回声。',technique:'按材料改变覆盖密度并在缝隙处分段对位',transfer:'宽厚鞋帮主动参与；中薄鞋帮只在构图自然经过时衔接，不人为画厚。',confidence:'high'},
      {region:'开放网面与保护区',observed:'网面保留孔隙，实体配件不作为设计能力。',technique:'透明薄喷、稀疏点层或保持原样',transfer:'鞋舌、鞋口、快速鞋带、拉环、金属Logo与接地外底保持原图。',confidence:'high'},
    ],
    innovationDirections:['保持认证关系并改变主场的尺度与重心','在同一综合色关系内交换前后或高低角色','按当前鞋材料把同一方向转换为高、中、低三档覆盖'],
  };
  if (Math.abs(dna.colors.reduce((sum,color)=>sum+color.percent,0)-100)>0.001) throw new Error(`Invalid colors: ${id}`);
  runtimeEntries.push({
    id, name:`${example.name}｜C组解构`, category:'historical', sourceType:'user_curated_c_43', status:'active',
    summary:`${example.composition} ${example.meaning}`, emotion:example.emotion,
    palette:example.colors.map(color=>`${color[0]} ${color[2]}%`), composition:example.composition,
    techniques:[example.technique], cultureElements:[], materialFit:['按当前原鞋材料重新判断'],
    creativeRisk:0.6, trendScore:0, observedAt:date, createdAt:stamp, updatedAt:stamp, designDna:dna,
  });
  const row = [id,`${example.name}｜C组解构`,'historical','user_curated_c_43','active',`${example.composition} ${example.meaning}`,example.emotion,example.colors.map(color=>`${color[0]} ${color[2]}%`),example.composition,[example.technique],[],['按当前原鞋材料重新判断'],0.6,0,null,date,stamp,stamp,dna];
  return `INSERT INTO design_library_entries (${columns.join(',')}) VALUES (${row.map(sqlValue).join(',')}) ON CONFLICT(id) DO NOTHING;`;
});

const output = new URL('../drizzle/0049_v366_reference_c_43_dna.sql', import.meta.url);
fs.writeFileSync(output, rows.join('\n--> statement-breakpoint\n')+'\n--> statement-breakpoint\nPRAGMA optimize;\n');
fs.writeFileSync(new URL('../lib/reference-c-seeds.json', import.meta.url), JSON.stringify(runtimeEntries, null, 2)+'\n');
console.log(`Prepared ${examples.length} Design DNA entries from ${new Set(allFiles).size} C-group image records.`);
