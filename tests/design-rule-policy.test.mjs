import * as lockedRules from '../lib/sneaker-rulebook.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import ts from 'typescript';
import * as policy from '../lib/design-rule-policy.ts';
const liveRules = [
  {
    "id": "aa40dbf9-2e45-4d34-afd1-7149c2effd3f",
    "name": "麂皮 网面要求2",
    "category": "rule",
    "status": "active",
    "sourceType": "live_rule",
    "summary": "麂皮不要大范围喷改色  网布面不要多色叠加喷涂 大范围改色"
  },
  {
    "id": "e7d27263-4899-43fb-84d4-2b89b325237f",
    "name": "实时设计规则 2026/9/8 13:44:51",
    "category": "rule",
    "status": "active",
    "sourceType": "live_rule",
    "summary": "原鞋品牌LOGO不可消除"
  },
  {
    "id": "rule-v242-bold-whole-panel-design",
    "name": "V2.42 大胆整片喷涂与整体裁片设计规则",
    "category": "rule",
    "status": "active",
    "sourceType": "system_rule",
    "summary": "提高适配实体裁片的整片设计出现比例。允许把一块或多块完整现有皮革、合成革、TPU／塑件或非接地橡胶外侧裁片作为大面积主视觉；网布、工程网布、飞织和开放针织明确排除在整片改色候选之外，保持原底色为主且只做局部低覆盖薄喷。所有真实裁片、接缝、开孔、车线与材质纹理必须保留，不能新增、删除或抹平结构。麂皮继续遵守小面积低覆盖限制。鞋型、鞋底、内侧主体、鞋舌、鞋口、鞋内和 Logo 身份保护规则继续生效。"
  },
  {
    "id": "rule-v243-batch-style-diversity",
    "name": "V2.43 同批风格分流与旧规则整合",
    "category": "rule",
    "status": "active",
    "sourceType": "system_rule",
    "summary": "每一批设计必须先分配互不重复的高层风格身份，再分别选择配色。五款批次的五个风格身份不得重复；十款批次优先覆盖十种不同风格。风格差异必须来自主构图、设计覆盖区域、边缘语言、工艺节奏、图形体系或 Logo 层级，不能用同一构图只换颜色冒充随机设计。V2.34 的外侧鞋帮工艺扩展、V2.35 的 Logo 完整与品牌主视觉、V2.36 的外侧主设计区域和鞋头规则继续有效；V2.36 旧绑带条款保持停用，绑带只服从 V2.37 四条件准入。生成后若去色的改动区域与本批已接收设计高度重合，自动拒收并重新生成一次。"
  },
  {
    "id": "rule-v244-aesthetic-style-library",
    "name": "V2.44 二十八种审美风格标签库",
    "category": "rule",
    "status": "active",
    "sourceType": "system_rule",
    "summary": "每款设计必须同时分配一个审美风格和一个构图风格族。审美风格必须实际改变视觉语言、主构图感受、色域和表面工艺，不能仅写在名称中或退化为同构图换色。同批前二十八款审美风格不重复；超过二十八款后重新洗牌循环。全部风格继续服从原鞋结构、Logo 原形、内侧保护、鞋头高磨损区和绑带准入规则。乳腺癌主题只按公益关怀表达，使用抽象粉红丝带、希望与支持关系，禁止病理图像、医疗承诺、募捐文字和戏谑表达。"
  },
  {
    "id": "rule-v245-black-white-color-dna",
    "name": "V2.45 黑白底高级色系与批次色彩分流",
    "category": "rule",
    "status": "active",
    "sourceType": "system_rule",
    "summary": "先检测上传左外侧原鞋的主底色，再从对应的黑底或白底色系DNA池分配方案。五款和十款批次的色系DNA不得重复；差异必须同时体现在主辅强调色、面积比例、Logo描边颜色、渐变路径或工艺光泽，不能只是颜色名称不同。黑底重点支持Tiffany蓝描边、电光蓝、古金、黑红旧银、紫洋红、酸绿、青紫渐变、黑灰白、关怀粉红、橄榄沙色、墨色朱砂与小面积彩虹折光；白底重点支持Tiffany蓝加银、完整彩虹渐变、钴蓝亮橙、海军蓝酒红、米白靛蓝、朱砂水墨、森林木色、奶油酒红香槟金、橄榄亮橙、关怀粉红、天空蓝淡紫、陶土绿松石与白黑金极简。项目已取得Tiffany蓝颜色使用许可，可直接使用Tiffany蓝作为实际配色；颜色许可不授权增加Tiffany文字或商标。参考DNA配色只保留可用比例关系并向本款色系转译。生成后比较本批实际强调色色相分布，实质重复则拒收并重试。"
  },
  {
    "id": "rule-v246-tiffany-blue-permission",
    "name": "V2.46 Tiffany蓝正式配色许可",
    "category": "rule",
    "status": "active",
    "sourceType": "system_rule",
    "summary": "项目已取得Tiffany蓝颜色使用许可。Tiffany蓝可作为明确颜色名称直接进入成品设计，不再改称珠宝盒蓝灵感。黑底可用Tiffany蓝完整描绘原Logo轮廓、形成外侧鞋帮主路径、局部整片或完整鞋带色；白底可用Tiffany蓝作为外侧主色，与冷银或原白形成主辅层级。Logo必须保持原形、比例、方向和品牌身份；颜色许可不授权添加Tiffany文字、Logo或其他品牌标识。"
  },
  {
    "id": "rule-v247-style-identity-enforcement",
    "name": "V2.47 风格身份独立执行与批次多样性",
    "category": "rule",
    "status": "active",
    "sourceType": "system_rule",
    "summary": "每款设计必须拥有独立风格身份，并在普通设计DNA之外作为最高创意优先级执行。风格差异必须在主形、覆盖区域、边缘语言、细节密度、表面工艺和视觉节奏上清楚可见；只改变主辅颜色、Logo颜色或渐变颜色均不算不同风格。五款批次使用五种不同审美风格；十款批次至少八种不同风格，当前优先十种；十款以上允许受控重复，但不同风格数不得低于批次数量的七成（最多按现有四十种风格计算）。每张设计图必须同时显示设计名称和设计风格，便于人工核对。生成结果若改动区域与本批已接收图片高度相似，收紧阈值并最多重新生成三次。"
  },
  {
    "id": "rule-v248-curated-reference-transfer",
    "name": "V2.48 五十一组原鞋到成品参考提炼规则",
    "category": "rule",
    "status": "active",
    "sourceType": "system_rule",
    "summary": "已人工核对用户提供的五十一组“原鞋—设计成品—风格标注”参考。只提炼可复用的主形、覆盖区域、边缘、密度、色彩层级与表面工艺，不复制具体作品、文字、角色、品牌图形或鞋型。新增高街、户外、硬核、幻彩、多巴胺、千禧、浪漫和繁花八种审美风格；V2.62 再加入亚文化、丧系、工业与重金属，总风格池四十种。金银、电镀观感只转译为表面金属漆与明暗模拟，不换材、不执行真实电镀。参考中出现的包绕线默认转译为表面路径，实体绑带仍须严格通过高帮、厚底、大纹路、前掌嵌入凹槽四条件。参考图若改变鞋底、鞋型、裁片或保护区，只采用视觉关系并舍弃结构变化。"
  },
  {
    "id": "rule-v258-customer-value-customization",
    "name": "V2.58 消费者定制价值与大小层级规则",
    "category": "rule",
    "status": "active",
    "sourceType": "system_rule",
    "summary": "每款设计先选择消费者动机，并建立远距离主焦点与一至三个近看专属细节。普通可拆织物鞋带只通过整条离鞋染色或整条换新参与联动；任何品牌的快速鞋带、细绳锁扣、弹性速系和旋钮钢索系统都必须保持上传原样，禁止改色、染色、喷绘、替换、改造或重排。小符号、鞋带、边缘、光泽与 Logo 对比必须服务同一主视觉。"
  },
  {
    "id": "rule-v261-material-fidelity-lace-retry",
    "name": "V2.61 网面成图核验、鞋带制作与有限重试规则",
    "category": "rule",
    "status": "active",
    "sourceType": "system_rule",
    "summary": "整片构图先按材质筛选，网布、工程网布、飞织和开放针织不得成为完整色面；生成后对比原图，高纹理网面出现连续大范围强改色时拒收并最多纠正一次。普通可拆织物鞋带只允许整条离鞋染色或整条换新；任何品牌的快速鞋带、细绳锁扣、弹性速系和旋钮钢索系统都必须保持上传原样，禁止改色、染色、喷绘、替换、改造或重排。临时图片服务错误只有在45秒内返回时快速续跑一次；慢失败不自动重复，质量核验最多纠正一次。"
  },
  {
    "id": "rule-v295-logo-color-field-scope",
    "name": "V2.95 大色面权限与非金属Logo主动设计",
    "category": "rule",
    "status": "active",
    "sourceType": "system_rule",
    "summary": "材质可制作表示表面可以进入当前整体构图。除明确的精准极简外，每稿必须先建立一个有足够面积或路径长度的主设计场，再按介入方法联动必要辅助表面；不得用小Logo、细描边、零散喷点或少量改色代替大图形、整片分区、跨裁片喷绘、骨架路径、Logo主导或侧墙叙事。未进入当前构图的无关实体可以保持原图。非金属Logo与原有文字参与时可完整改色、逐字配色、渐变、光泽反差或描边，同时锁定原形和文字内容。"
  },
  {
    "id": "rule-v298-partial-view-management",
    "name": "V2.98 五视图单张删除、返修与重新生成保护",
    "category": "rule",
    "status": "active",
    "sourceType": "system_rule",
    "summary": "五视图错误必须按角度单独处理。每个衍生角度可以独立删除、按修改要求原位返修或从对应上传原图重新生成。删除只清除所选错误角度并保留选择状态，左外侧主设计与其他未选成品图始终保留；无图角度只能重新生成，不能用其他角度图片冒充返修画布。"
  },
  {
    "id": "rule-v305-gothic-form-language",
    "name": "V3.05 哥特开放形态语言（已升级）",
    "category": "rule",
    "status": "active",
    "sourceType": "system_rule",
    "summary": "哥特继续作为开放形态语言，不固定颜色；V3.06 已将原具象素材升级为简单抽象符号，并将每稿风格数升级为三至四种。"
  },
  {
    "id": "rule-v307-color-first-nonliteral-styles",
    "name": "V3.07 风格综合色系优先与非具象规则",
    "category": "rule",
    "status": "active",
    "sourceType": "system_rule",
    "summary": "所有风格先确定一个核心主色系，再根据原鞋主色和认证配色增加相容辅助色、强调色或缓冲色。风格名称不得字面转成固定图案；山系户外不画山峰等高线与地貌，森系不默认画树叶藤蔓，国风不默认画山水书法，浪漫繁花不默认画花朵爱心。符号由构图判断，多数稿可不用；允许时只用一组简单抽象细节。"
  },
  {
    "id": "rule-v308-cage-surface-continuity",
    "name": "V3.12 外置骨架可选完整家族规则",
    "category": "rule",
    "status": "active",
    "sourceType": "system_rule",
    "summary": "覆盖网面的非金属支撑条、笼状骨架与外置框架按一个可选实体家族识别。只有本稿设计介入方法明确选中骨架时，相关主要条带才使用同一配色、路径、边缘或光泽关系；未选中时整组复制原图，不因整体性、完成度或负形留白要求被强制改色。始终保留原形、数量、开口、车线、厚度、重叠和网孔空隙。"
  },
  {
    "id": "rule-v311-intervention-method-randomization",
    "name": "V3.11 设计介入方法随机化与创意层级",
    "category": "rule",
    "status": "active",
    "sourceType": "system_rule",
    "summary": "每稿先确定独占设计介入方法，再在可选实体上建立整体设计版图。除精准极简外必须包含一个完整大主场或长路径，并用相关辅助表面形成远看主形、综合色彩关系和近看层级。丰富度来自大胆尺度、主辅面积、边缘、工艺和远近层级；禁止把表现型方法缩成谨慎小点缀。辅助风格在同一版图中贡献次级形态、工艺层、Logo关系或细节。"
  },
  {
    "id": "rule-v347-no-added-straps",
    "name": "不新增绑带与外附件",
    "category": "rule",
    "status": "active",
    "sourceType": "system_rule",
    "summary": "取消新增绑带能力。任何鞋型都不得生成、增加或延续原鞋不存在的绑带、包绕带、吊牌、鞋花或其他实体附件。参考图中的包绕线、绳索感和带状节奏只能转译为原有可设计表面上的二维色带、图形、渐变或表面纹理；不得改变鞋体结构、轮廓、裁片、孔洞、鞋带路径或接地外底。"
  },
  {
    "id": "rule-v357-surface-family-continuity",
    "name": "四层表面地图与连续表面家族",
    "category": "rule",
    "status": "active",
    "sourceType": "system_rule",
    "summary": "生成前用全部原鞋视图建立四层表面地图：锁定层、实体可设计层、条件参与层、连续关系层。七个纵向部位只作面积与纹理观察证据，不直接成为编辑遮罩。每稿只完成一个连续主表面家族和一个从属家族；鞋头、后包、骨架、Logo承载面与非接地鞋帮只在属于所选家族或真实相接时自然延续。宽厚鞋帮必须成为主家族或唯一从属家族并覆盖大部分可见长度；中薄鞋帮按构图衔接，侧墙叙事选中时薄鞋帮可成为完整长路径。开放网面保持原色与孔隙主导，致密闭合针织可承担更完整的低至中覆盖设计；金属件、鞋舌鞋口、内里、拉环、快速鞋带、内侧主体和接地外底保持原图。"
  }
];
const { resolveDesignRulePolicy: resolve, validateDesignRulePolicy: validate, validateDesignRuleRequest: requestConflicts, designRuleSupersedence, SUPERSEDED_DESIGN_RULE_IDS: retired } = policy;
const live = (id, summary, extra = {}) => ({ id, summary, category: 'rule', status: 'active', name: 'V100 同名规则', sourceType: 'live_rule', ...extra });

test('complete live 19-rule snapshot resolves by stable ID, retaining protections and replacing exactly two', () => {
  const result = resolve(liveRules);
  assert.equal(result.selected.length, 17);
  assert.deepEqual(result.replaced.map(rule => rule.id), retired);
  assert.equal(result.gaps.length, 0);
  assert.ok(result.constraints.some(rule => rule.id === 'preserve-logo-identity'));
  assert.ok(result.constraints.some(rule => rule.id === 'mesh-local-low-coverage'));
  assert.ok(result.constraints.some(rule => rule.id === 'suede-local-low-coverage'));
  assert.doesNotMatch(result.prompt, /取消新增绑带能力|每稿只完成一个连续主表面家族和一个从属家族/);
  assert.equal(resolve(liveRules.map(rule => ({...rule, name:'没有版本名称'}))).prompt, result.prompt);
  assert.deepEqual(requestConflicts(result.prompt, {laceTreatment:'external-loops',layerCount:4}), []);
});

test('all active unknown admin rules survive regardless of V prefix, shared name, age, or length', () => {
  const rules = Array.from({length: 8}, (_, index) => live(`new-${index}`, `管理员第${index}条独立要求`));
  rules.push(live('long', '完整原文'.repeat(1500)));
  const result = resolve(rules);
  assert.equal(result.selected.length, 9);
  assert.equal(result.gaps.length, 9);
  for (const rule of rules) assert.ok(result.prompt.includes(rule.summary));
  assert.equal(result.constraints.length, 0, 'unknown wording never becomes invented typed certainty');
});

test('scope/status are explicit; view tasks do not replay creative snapshots or force styles', () => {
  const result = resolve(liveRules, 'view');
  assert.equal(result.selected.length, 4);
  assert.deepEqual(result.replaced.map(rule => rule.id), retired);
  assert.doesNotMatch(result.prompt, /风格须|唯一配色|批次差异/);
  const unknown = [live('a','只用于新设计',{scopes:['generate']}), live('b','全范围原文'), live('c','已归档',{status:'archived'}), live('d','非规则',{category:'theme'})];
  assert.deepEqual(resolve(unknown,'repair').selected.map(rule=>rule.id), ['b']);
  assert.equal(resolve([live('empty-scope','明确无适用范围',{scopes:[]})]).selected.length,0);
});

test('new text at a reviewed ID is preserved with an uncertainty gap, never silently replaced', () => {
  const changed = {...liveRules.find(rule=>rule.id===retired[0]), summary:'管理员新要求：只在后跟增加小点'};
  assert.equal(designRuleSupersedence(changed), null);
  const result = resolve([changed]);
  assert.equal(result.replaced.length, 0);
  assert.equal(result.selected[0].instruction, changed.summary);
  assert.equal(result.gaps[0].code, 'changed-reviewed-rule');
  const sameNamed = live('different-id', liveRules.find(rule=>rule.id===retired[0]).summary, {name:'不新增绑带与外附件'});
  assert.equal(resolve([sameNamed]).replaced.length,0);
  assert.equal(resolve([sameNamed]).selected.length,1);
});

test('ID duplicates collapse only identical content; conflicting duplicates report a gap and keep both', () => {
  const a=live('same','第一条');
  const result=resolve([a,{...a},{...a,summary:'另一条'}]);
  assert.equal(result.selected.length,2);
  assert.ok(result.gaps.some(gap=>gap.code==='conflicting-duplicate-id'));
});

test('typed known protections reject explicit violating plan facts and accept compatible work', () => {
  const result=resolve(liveRules);
  assert.equal(validate({logo:{removed:true},materialEdits:[{material:'mesh',coverage:'full'},{material:'suede',coverage:'broad'},{material:'leather',replacesMaterial:true}],closureSystem:'quicklace',closureChanged:true},result).length,5);
  assert.deepEqual(validate({logo:{removed:false},materialEdits:[{material:'mesh',coverage:'local',effect:'thin'},{material:'leather',coverage:'full'}],closureSystem:'quicklace',closureChanged:false},result),[]);
  assert.deepEqual(validate({materialEdits:[{material:'unconfirmed',coverage:'full'}]},result),[], 'unknown fact is not upgraded to identified mesh');
});

test('narrow final request guard catches literal contradictory instructions, including edited same ID', () => {
  const source=liveRules.find(rule=>rule.id===retired[0]);
  const modified={...source,summary:source.summary+' 新增管理员补充。'};
  const result=resolve([modified]);
  assert.equal(result.selected[0].mode,'unparsed');
  assert.equal(requestConflicts(result.prompt,{laceTreatment:'external-loops'}).length,1);
  assert.deepEqual(requestConflicts(result.prompt,{laceTreatment:'original'}),[]);
  assert.equal(requestConflicts('每稿只完成一个连续主表面家族和一个从属家族。',{surfaceFamilyCount:4}).length,1);
  assert.match(requestConflicts('每稿只完成一个连续主表面家族和一个从属家族。',{coverage:'all-eligible',layerCount:2})[0],/没有已确认/);
  assert.deepEqual(requestConflicts('每稿只完成一个连续主表面家族和一个从属家族。',{surfaceFamilyCount:2}),[]);
  assert.deepEqual(requestConflicts('历史原文“取消新增绑带能力”。现在由完整附件合同判断。',{laceTreatment:'external-loops'}),[]);
  assert.deepEqual(requestConflicts('不再执行禁止新增绑带。每稿并非只完成一个连续主表面家族和一个从属家族。',{laceTreatment:'external-loops',layerCount:4}),[]);
});

globalThis.__ruleLifecyclePolicy = policy;
globalThis.__lockedRules = lockedRules;
let routeSource=readFileSync(new URL('../app/api/library/route.ts',import.meta.url),'utf8');
routeSource=routeSource.replace("import {lockedLibraryRuleMutation,LOCKED_RULE_MUTATION_MESSAGE} from '@/lib/sneaker-rulebook';",'const {lockedLibraryRuleMutation,LOCKED_RULE_MUTATION_MESSAGE}=globalThis.__lockedRules;');
routeSource=routeSource.replace(/import\s*\{\s*libraryAssets,[\s\S]*?\}\s*from '@\/lib\/library-db';/u, 'const {libraryAssets,libraryDb,parseList,rowToEntry}=globalThis.__ruleLifecycleTools;');
routeSource=routeSource.replace("import { requireInternalAdmin, requireInternalUser } from '@/lib/internal-auth';", 'const requireInternalUser=async()=>globalThis.__ruleLifecycleTools.auth(); const requireInternalAdmin=async()=>{const auth=await requireInternalUser();return auth.response||auth.user.role===\'admin\'?auth:{...auth,response:Response.json({error:"denied"},{status:403})}};');
routeSource=routeSource.replace("import { parseDesignDna } from '@/lib/library-dna';", 'const parseDesignDna=()=>undefined;');
routeSource=routeSource.replace("import referenceCSeeds from '@/lib/reference-c-seeds.json';", 'const referenceCSeeds=[];');
routeSource=routeSource.replace("import referenceDSeeds from '@/lib/reference-d-seeds.json';", 'const referenceDSeeds='+readFileSync(new URL('../lib/reference-d-seeds.json',import.meta.url),'utf8')+';');
routeSource=routeSource.replace("import { designRuleSupersedence, SUPERSEDED_DESIGN_RULE_IDS } from '@/lib/design-rule-policy';", 'const {designRuleSupersedence,SUPERSEDED_DESIGN_RULE_IDS}=globalThis.__ruleLifecyclePolicy;');
const transpiled=ts.transpileModule(routeSource,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
function createLifecycleFixture() {
  const sqlite=new DatabaseSync(':memory:');
  sqlite.exec(readFileSync(new URL('../drizzle/0000_design_library.sql',import.meta.url),'utf8').replaceAll('--> statement-breakpoint',''));
  sqlite.exec("ALTER TABLE design_library_entries ADD COLUMN design_dna TEXT; ALTER TABLE design_library_entries ADD COLUMN future_note TEXT; CREATE TABLE design_reference_intakes (id TEXT, entry_id TEXT, name TEXT, mode TEXT, status TEXT, original_keys TEXT, design_keys TEXT, source_note TEXT, analysis_json TEXT, analysis_error TEXT, analysis_token TEXT, created_at TEXT, updated_at TEXT);");
  for (const rule of liveRules) sqlite.prepare('INSERT INTO design_library_entries (id,name,category,source_type,status,summary,created_at,updated_at,design_dna,image_key,future_note) VALUES (?,?,?,?,?,?,?,?,?,?,?)').run(rule.id,rule.name,rule.category,rule.sourceType,rule.status,rule.summary,'old-created','old-updated','{"unparsed":"complete original DNA text"}','asset-keep','future schema field kept');
  const fixture={sqlite,role:'admin',denied:false,failArchive:false,failArchiveId:null,afterRead:null};
  const db={prepare(sql) { const op=(params=[])=>({bind(...values){return op(values)},async first(){return sqlite.prepare(sql).get(...params)||null},async all(){const results=sqlite.prepare(sql).all(...params);if(sql.startsWith('SELECT * FROM design_library_entries WHERE id IN')&&fixture.afterRead){const fn=fixture.afterRead;fixture.afterRead=null;fn()}return {results}},async run(){if((fixture.failArchive||(fixture.failArchiveId&&params.includes(fixture.failArchiveId)))&&sql.startsWith("UPDATE design_library_entries SET status = 'archived'"))throw Error('simulated archive failure');return {meta:sqlite.prepare(sql).run(...params)}}});return op()},async batch(statements){sqlite.exec('BEGIN');try {const result=[];for(const statement of statements)result.push(await statement.run());sqlite.exec('COMMIT');return result}catch(error){sqlite.exec('ROLLBACK');throw error}}};
  globalThis.__ruleLifecycleTools={libraryDb:()=>db,libraryAssets:()=>({delete(){throw Error('must not touch assets')}}),parseList:()=>[],rowToEntry:row=>({id:row.id,status:row.status,summary:row.summary,category:row.category}),auth:()=>fixture.denied?{response:Response.json({error:'denied'},{status:401})}:{user:{id:'admin-1',role:fixture.role}}};
  return fixture;
}
let moduleCounter=0;
async function withLifecycle(fn) {
  const fixture=createLifecycleFixture();
  const route=await import('data:text/javascript;base64,'+Buffer.from(transpiled+`\n//${moduleCounter++}`).toString('base64'));
  try {await fn(fixture,route)}finally{fixture.sqlite.close()}
}
const getLibrary=(route,query='')=>route.GET(new Request('https://site.test/api/library'+query));
const restoreRule=(route,id)=>route.POST(new Request('https://site.test/api/library',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action:'restore-superseded-rule',id})}));
const rawRow=(db,id)=>db.prepare('SELECT * FROM design_library_entries WHERE id=?').get(id);

test('locked R1 reads retain all rule rows and lifecycle backups without automatic writes',async()=>withLifecycle(async({sqlite},route)=>{
 const before=sqlite.prepare("SELECT * FROM design_library_entries WHERE category='rule' ORDER BY id").all();
 assert.equal((await getLibrary(route)).status,200);assert.equal((await getLibrary(route)).status,200);
 assert.deepEqual(sqlite.prepare("SELECT * FROM design_library_entries WHERE category='rule' ORDER BY id").all(),before);
 assert.equal(sqlite.prepare("SELECT count(*) AS n FROM library_meta WHERE key LIKE 'design-rule-lifecycle:%'").get().n,0);
}));

test('admin raw export preserves complete DNA and skips archival while withholding intake analysis tokens',async()=>withLifecycle(async({sqlite},route)=>{
  sqlite.prepare('INSERT INTO design_reference_intakes(id,entry_id,analysis_json,analysis_token) VALUES(?,?,?,?)').run('intake','example','{"detail":"full"}','must-not-export');
  const result=await (await getLibrary(route,'?export=raw-library')).json();
  assert.equal(result.schema,'design-library-raw-v1');
  assert.equal(result.entries.find(row=>row.id===retired[0]).design_dna,'{"unparsed":"complete original DNA text"}');
  assert.equal(result.referenceIntakes[0].analysis_json,'{"detail":"full"}');
  assert.equal(Object.hasOwn(result.referenceIntakes[0],'analysis_token'),false);
  assert.equal(rawRow(sqlite,retired[0]).status,'active');
  assert.equal(result.ruleLifecycle.length,0);
}));

test('unauthenticated and designer reads never run the archive; designer cannot export or restore',async()=>withLifecycle(async(fixture,route)=>{
  fixture.denied=true;assert.equal((await getLibrary(route)).status,401);
  fixture.denied=false;fixture.role='designer';assert.equal((await getLibrary(route)).status,200);
  assert.equal((await getLibrary(route,'?export=raw-library')).status,403);
  assert.equal((await restoreRule(route,retired[0])).status,403);
  assert.equal(rawRow(fixture.sqlite,retired[0]).status,'active');
}));

test('edited same-ID records and concurrent edits are not archived or overwritten',async()=>withLifecycle(async(fixture,route)=>{
  fixture.sqlite.prepare('UPDATE design_library_entries SET summary=? WHERE id=?').run('新管理员要求',retired[0]);
  fixture.afterRead=()=>fixture.sqlite.prepare('UPDATE design_library_entries SET future_note=? WHERE id=?').run('newer concurrent edit',retired[1]);
  await getLibrary(route);
  for(const id of retired)assert.equal(rawRow(fixture.sqlite,id).status,'active');
  assert.equal(fixture.sqlite.prepare("SELECT count(*) AS n FROM library_meta WHERE key LIKE 'design-rule-lifecycle:%'").get().n,0);
}));

test('all generic rule mutations stop before writes, including category disguise and lifecycle restore',async()=>withLifecycle(async({sqlite},route)=>{
 const before=sqlite.prepare('SELECT * FROM design_library_entries ORDER BY id').all();
 for(const body of [{category:'rule',name:'new',summary:'new rule'},{id:retired[0],category:'theme',name:'disguised'},{action:'restore-superseded-rule',id:retired[0]}]){
  const r=await route.POST(new Request('https://site.test/api/library',{method:'POST',body:JSON.stringify(body)}));assert.equal(r.status,409);assert.equal((await r.json()).code,'DESIGN_RULE_LOCKED');
 }
 assert.equal((await route.PATCH(new Request('https://site.test/api/library',{method:'PATCH',body:JSON.stringify({id:retired[0],status:'archived'})}))).status,409);
 assert.equal((await route.DELETE(new Request('https://site.test/api/library?id='+retired[0],{method:'DELETE'}))).status,409);
 assert.deepEqual(sqlite.prepare('SELECT * FROM design_library_entries ORDER BY id').all(),before);
}));
