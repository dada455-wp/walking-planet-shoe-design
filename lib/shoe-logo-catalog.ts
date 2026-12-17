/** Official reference examples, never a detector or permission to add a brand. */
export const LOGO_KINDS = [
  {id:'symbol',label:'独立图标'}, {id:'outline-mark',label:'空心轮廓／斜纹原标'}, {id:'wordmark',label:'完整品牌字标'},
  {id:'monogram',label:'字母组合／徽记'}, {id:'brand-stripe',label:'品牌识别条纹'},
  {id:'combined',label:'图标＋文字组合'}, {id:'repeat-pattern',label:'原有品牌重复纹样'},
  {id:'technology',label:'型号／功能文字（原样）'},
] as const;
export const LOGO_LOCATIONS = [
  {id:'side',label:'本图可见侧面主标',editable:true},
  {id:'toe',label:'鞋头上的标识',editable:true},
  {id:'heel',label:'独立后跟裁片上的标识',editable:true},
  {id:'side-badge',label:'独立底侧圆章内的非金属标识（仅标识本体）',editable:true},
  {id:'tongue',label:'鞋舌／鞋舌织标',editable:false},
  {id:'collar',label:'鞋口／领口',editable:false},
  {id:'pull-tab',label:'拉环／提带',editable:false},
  {id:'outsole',label:'鞋底／底边',editable:false},
  {id:'inside',label:'内里／鞋垫',editable:false},
] as const;
export type LogoKind = typeof LOGO_KINDS[number]['id'];
export type LogoLocation = typeof LOGO_LOCATIONS[number]['id'];
export const SHOE_LOGO_CATALOG = [
 {id:'nike',name:'Nike',marks:'Swoosh 勾形；NIKE 字标；NIKE AIR 组合',positions:'鞋身侧面、鞋舌、后跟、鞋底；部分鞋头有小勾',confusion:'AIR 等文字也须保留；装饰弧线不能直接当成勾形。',source:'https://about.nike.com/en/newsroom/collections/nike-inc-logos/NIKE-Inc/'},
 {id:'jordan',name:'Jordan',marks:'Jumpman 人形；Air Jordan Wings 翅膀篮球组合',positions:'鞋舌、外侧鞋帮／鞋口附近、后跟等，依鞋款而异',confusion:'Wings 要保留完整图文组合；鞋口位置的原标仍受保护。',source:'https://www.nike.com/jordan'},
 {id:'adidas',name:'adidas',marks:'三条纹；Trefoil 三叶草；3 Bar 图标；adidas 字标',positions:'侧面三条纹、鞋舌织标、后跟；内外侧布局可能不同',confusion:'三条纹可能兼有实体覆片功能；不能把承载皮片一起当标涂平。',source:'https://www.adidas.co.uk/blog/967644-adidas-logos-history-and-meaning'},
 {id:'new-balance',name:'New Balance',marks:'侧面 N；NB 组合；new balance 字标',positions:'鞋身侧面、鞋舌、后跟；大小与两侧位置按鞋款核对',confusion:'不能把鞋身普通拼接折线误当 N；型号数字单独保留。',source:'https://www.newbalance.com/pd/327/WS327NKA-B-075.html'},
 {id:'puma',name:'PUMA',marks:'跃豹图标；PUMA 字标；Formstrip 弯曲品牌条',positions:'侧面 Formstrip、鞋舌、后跟；部分鞋头有跃豹',confusion:'品牌条与普通支撑条分别核对，文字和跃豹可同时存在。',source:'https://uk.puma.com/uk/en/pd/anzarun-20-formstrip-sneakers/390982'},
 {id:'converse',name:'Converse',marks:'Star Chevron 星＋箭形；Chuck Taylor 圆章；ALL STAR 字标',positions:'侧面、踝部圆章、鞋舌、后跟胶牌；各系列不同',confusion:'踝部圆章常在特定一侧，不按左右镜像补章；中底线不是 LOGO。',source:'https://www.converse.com/shop/p/star-player-76-unisex-low-top-shoe/A08540C_100.html'},
 {id:'vans',name:'Vans',marks:'Sidestripe 波浪侧条；VANS／Off The Wall 字标胶牌',positions:'鞋身侧面、后跟底边胶牌、鞋舌或小织标',confusion:'侧条不等于整块鞋面；后跟底边胶牌不因 LOGO 勾选开放。',source:'https://www.vans.com/en-us//categories/old-skool-c5205'},
 {id:'asics',name:'ASICS',marks:'ASICS 字标／旋纹图标；交叉侧条',positions:'侧面交叉条、鞋舌、后跟等',confusion:'交叉条同时可能是覆片；不把网面和支撑架一起并成 LOGO。',source:'https://www.asics.com/us/en-us/gel-quantum-180-vii/p/ANA_1201A914-001.html'},
 {id:'onitsuka-tiger',name:'Onitsuka Tiger',marks:'Onitsuka Tiger Stripes 交叉条；品牌文字／虎形组合',positions:'鞋身侧面交叉条、鞋舌、后跟；随具体鞋型变化',confusion:'与 ASICS 分开核对，不照搬另一品牌的条纹形状和字标。',source:'https://corp.asics.com/en/press/article/2026-06-15_infringing-onitsuka-tiger-products'},
 {id:'salomon',name:'Salomon',marks:'完整 SALOMON 字标；S 图标；原有组合品牌标',positions:'后腰／后跟侧面、鞋舌；联名鞋还可能有第二品牌标',confusion:'SensiFit 支撑条、Quicklace 导向件不是整排品牌字；3D Chassis 等功能文字另保护。',source:'https://salomon.com.au/blogs/salomon-blog/palace-x-salomon'},
 {id:'on',name:'On',marks:'On 组合字标；原有侧面小标／品牌文字',positions:'鞋身侧面、鞋舌、后跟等；须逐鞋核对',confusion:'小字母组合可能被看成几何图案；CloudTec 底部结构、鞋眼和反光条不直接当成品牌字标。',source:'https://www.on.com/en-it/explore/about-on'},
 {id:'mlb',name:'MLB 鞋款',marks:'NY 等球队字母组合；球队名称字标；MLB 字标',positions:'侧面大字母、后跟字标、鞋舌；依球队和鞋款核对',confusion:'侧面 NY 与后跟 YANKEES 是两项，保留一项不能代替另一项。',source:'https://en.mlb-korea.com/products/7arncb15n-50bks'},
 {id:'gucci',name:'Gucci',marks:'Interlocking G／双G；GUCCI 字标；Web 品牌条纹；GG 原有纹样',positions:'侧面、鞋舌、鞋眼附件、后跟、底部；按具体鞋款核对',confusion:'品牌条纹与中央徽记分项保留；金属标、鞋舌标和鞋底仍原样。',source:'https://www.gucci.com/us/en/pr/men/shoes-for-men/sneakers-for-men/low-top-sneakers-for-men/mens-gucci-re-web-sneaker-p-786186AADJ99097'},
] as const;
