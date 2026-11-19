export {lockedLiveRuleReferences} from './sneaker-rulebook.ts';
/**
 * Reviewed rule lifecycle, shared by planning and request construction.
 * IDs and exact reviewed text carry authority, never display-name/version regexes.
 * This is a bounded registry, not a semantic parser or an image/material validator.
 * Resolution is pure; archiving requires the separate controlled DB migration.
 */
export type DesignRuleScope = 'generate' | 'modify' | 'view' | 'repair';
export type DesignRuleInput = {
  id: string;
  name?: string;
  category?: string;
  status?: string;
  sourceType?: string;
  summary?: string;
  updatedAt?: string;
  /** Explicit metadata only; unknown legacy/admin rules default to all scopes. */
  scopes?: readonly DesignRuleScope[];
};
export type DesignRuleConstraintId =
  | 'preserve-logo-identity' | 'mesh-local-low-coverage' | 'suede-local-low-coverage'
  | 'preserve-original-material' | 'preserve-quick-closure';
export type DesignRuleConstraint = {
  id: DesignRuleConstraintId;
  instruction: string;
  sourceRuleIds: string[];
  enforcement: 'typed';
};
export type EffectiveDesignRule = {
  id: string;
  name: string;
  summary: string;
  instruction: string;
  mode: 'integrated' | 'live' | 'unparsed';
  scope: DesignRuleScope;
  authority: string;
};
export type ReplacedDesignRule = {
  id: string;
  name: string;
  replacedBy: string;
  reason: string;
  /** The resolver keeps original wording for audit, never sends it as instruction. */
  originalSummary: string;
};
export type DesignRuleGap = {
  ruleId: string;
  code: 'unparsed-rule' | 'changed-reviewed-rule' | 'conflicting-duplicate-id' | 'empty-rule';
  detail: string;
};
export type DesignRuleResolution = {
  version: 1;
  scope: DesignRuleScope;
  selected: EffectiveDesignRule[];
  replaced: ReplacedDesignRule[];
  gaps: DesignRuleGap[];
  constraints: DesignRuleConstraint[];
  prompt: string;
};
export const SUPERSEDED_DESIGN_RULE_IDS = [
  'rule-v347-no-added-straps',
  'rule-v357-surface-family-continuity',
] as const;

type ReviewedRule = {
  summary: string;
  sourceType: string;
  scopes: readonly DesignRuleScope[];
  instruction: string;
  authority: string;
  constraints?: readonly DesignRuleConstraintId[];
  replacedBy?: string;
};
const allScopes: readonly DesignRuleScope[] = ['generate', 'modify', 'view', 'repair'];
const generationScopes: readonly DesignRuleScope[] = ['generate'];
const constraintInstructions: Record<DesignRuleConstraintId, string> = {
  'preserve-logo-identity': '原鞋每个原有Logo与文字继续可识别，原位置、轮廓、比例、字形和身份不变；设计只能按本稿已授权动作执行，不删除、重造或复制品牌标记。',
  'mesh-local-low-coverage': '开放网布、工程网布、飞织与开放针织保留原底色、网孔与纤维主导，只能在获准小范围低覆盖薄喷或稀疏手绘，不做整片强改色。',
  'suede-local-low-coverage': '麂皮与反绒只允许获准小面积低覆盖处理并保留绒面，不作大范围喷改色。',
  'preserve-original-material': '逐块服从当前原鞋的实际材质与授权；不换材、填孔或抹平结构，材质未知不获得新增施工权限。',
  'preserve-quick-closure': '原快速鞋带、细绳锁扣和旋钮闭合保持原色、规格、路径与零件；独立外层只按另行成立的完整附件合同执行，不借原闭合系统冒充新增承接。',
};
/** Exact active-rule snapshots reviewed against DEVELOPMENT_LOG and current contracts. */
const reviewedRules: Record<string, ReviewedRule> = {
  "aa40dbf9-2e45-4d34-afd1-7149c2effd3f": {
    summary: "麂皮不要大范围喷改色  网布面不要多色叠加喷涂 大范围改色",
    sourceType: "live_rule", scopes: allScopes,
    instruction: "保留管理员的麂皮／网面限制，按当前目标原鞋逐块核对，不能因整体改色意图取消材料边界。",
    authority: "管理员实时材质规则",
    constraints: ["mesh-local-low-coverage", "suede-local-low-coverage"],
  },
  "e7d27263-4899-43fb-84d4-2b89b325237f": {
    summary: "原鞋品牌LOGO不可消除",
    sourceType: "live_rule", scopes: allScopes,
    instruction: "原鞋品牌LOGO不可消除。",
    authority: "管理员实时Logo规则",
    constraints: ["preserve-logo-identity"],
  },
  "rule-v242-bold-whole-panel-design": {
    summary: "提高适配实体裁片的整片设计出现比例。允许把一块或多块完整现有皮革、合成革、TPU／塑件或非接地橡胶外侧裁片作为大面积主视觉；网布、工程网布、飞织和开放针织明确排除在整片改色候选之外，保持原底色为主且只做局部低覆盖薄喷。所有真实裁片、接缝、开孔、车线与材质纹理必须保留，不能新增、删除或抹平结构。麂皮继续遵守小面积低覆盖限制。鞋型、鞋底、内侧主体、鞋舌、鞋口、鞋内和 Logo 身份保护规则继续生效。",
    sourceType: "system_rule", scopes: generationScopes,
    instruction: "适配且已授权的实体裁片可作为整片或跨区主场；保留真实裁片、缝线、开孔与材质，开放网面和麂皮仍按各自限制处理。",
    authority: "现行材质／区域合同",
    constraints: ["mesh-local-low-coverage", "suede-local-low-coverage", "preserve-original-material", "preserve-logo-identity"],
  },
  "rule-v243-batch-style-diversity": {
    summary: "每一批设计必须先分配互不重复的高层风格身份，再分别选择配色。五款批次的五个风格身份不得重复；十款批次优先覆盖十种不同风格。风格差异必须来自主构图、设计覆盖区域、边缘语言、工艺节奏、图形体系或 Logo 层级，不能用同一构图只换颜色冒充随机设计。V2.34 的外侧鞋帮工艺扩展、V2.35 的 Logo 完整与品牌主视觉、V2.36 的外侧主设计区域和鞋头规则继续有效；V2.36 旧绑带条款保持停用，绑带只服从 V2.37 四条件准入。生成后若去色的改动区域与本批已接收设计高度重合，自动拒收并重新生成一次。",
    sourceType: "system_rule", scopes: generationScopes,
    instruction: "批次差异比较实际构图、尺度、覆盖、边缘与工艺，不把同构图换色当作结构差异；不从历史快照恢复固定数量或自动图像拒收。",
    authority: "V3.69／V3.71与现行批次计划",
  },
  "rule-v244-aesthetic-style-library": {
    summary: "每款设计必须同时分配一个审美风格和一个构图风格族。审美风格必须实际改变视觉语言、主构图感受、色域和表面工艺，不能仅写在名称中或退化为同构图换色。同批前二十八款审美风格不重复；超过二十八款后重新洗牌循环。全部风格继续服从原鞋结构、Logo 原形、内侧保护、鞋头高磨损区和绑带准入规则。乳腺癌主题只按公益关怀表达，使用抽象粉红丝带、希望与支持关系，禁止病理图像、医疗承诺、募捐文字和戏谑表达。",
    sourceType: "system_rule", scopes: generationScopes,
    instruction: "选定风格须转为可见形态、边缘、密度、节奏与意义；只用名称不算完成。相容性与用户意图决定风格数量。",
    authority: "V3.89／V4.20风格表达合同",
  },
  "rule-v245-black-white-color-dna": {
    summary: "先检测上传左外侧原鞋的主底色，再从对应的黑底或白底色系DNA池分配方案。五款和十款批次的色系DNA不得重复；差异必须同时体现在主辅强调色、面积比例、Logo描边颜色、渐变路径或工艺光泽，不能只是颜色名称不同。黑底重点支持Tiffany蓝描边、电光蓝、古金、黑红旧银、紫洋红、酸绿、青紫渐变、黑灰白、关怀粉红、橄榄沙色、墨色朱砂与小面积彩虹折光；白底重点支持Tiffany蓝加银、完整彩虹渐变、钴蓝亮橙、海军蓝酒红、米白靛蓝、朱砂水墨、森林木色、奶油酒红香槟金、橄榄亮橙、关怀粉红、天空蓝淡紫、陶土绿松石与白黑金极简。项目已取得Tiffany蓝颜色使用许可，可直接使用Tiffany蓝作为实际配色；颜色许可不授权增加Tiffany文字或商标。参考DNA配色只保留可用比例关系并向本款色系转译。生成后比较本批实际强调色色相分布，实质重复则拒收并重试。",
    sourceType: "system_rule", scopes: generationScopes,
    instruction: "由当前原色职责、明确颜色意图及合格色种决定唯一配色；色种中的比例是转译证据，不恢复按黑白底硬分、固定原色配额或自动图片拒收。",
    authority: "V3.69／V3.89／V4.20配色合同",
  },
  "rule-v246-tiffany-blue-permission": {
    summary: "项目已取得Tiffany蓝颜色使用许可。Tiffany蓝可作为明确颜色名称直接进入成品设计，不再改称珠宝盒蓝灵感。黑底可用Tiffany蓝完整描绘原Logo轮廓、形成外侧鞋帮主路径、局部整片或完整鞋带色；白底可用Tiffany蓝作为外侧主色，与冷银或原白形成主辅层级。Logo必须保持原形、比例、方向和品牌身份；颜色许可不授权添加Tiffany文字、Logo或其他品牌标识。",
    sourceType: "system_rule", scopes: generationScopes,
    instruction: "可使用Tiffany蓝颜色名称及色值，但颜色许可不授权新增Tiffany文字、商标或复制品牌图形。",
    authority: "颜色名称许可与原Logo保护",
    constraints: ["preserve-logo-identity"],
  },
  "rule-v247-style-identity-enforcement": {
    summary: "每款设计必须拥有独立风格身份，并在普通设计DNA之外作为最高创意优先级执行。风格差异必须在主形、覆盖区域、边缘语言、细节密度、表面工艺和视觉节奏上清楚可见；只改变主辅颜色、Logo颜色或渐变颜色均不算不同风格。五款批次使用五种不同审美风格；十款批次至少八种不同风格，当前优先十种；十款以上允许受控重复，但不同风格数不得低于批次数量的七成（最多按现有四十种风格计算）。每张设计图必须同时显示设计名称和设计风格，便于人工核对。生成结果若改动区域与本批已接收图片高度相似，收紧阈值并最多重新生成三次。",
    sourceType: "system_rule", scopes: generationScopes,
    instruction: "风格须在主形、边缘、细节密度和工艺节奏中可见；计划比较真实表达差异，不恢复旧批次数额或三次自动重试。",
    authority: "现行风格与有界生成合同",
  },
  "rule-v248-curated-reference-transfer": {
    summary: "已人工核对用户提供的五十一组“原鞋—设计成品—风格标注”参考。只提炼可复用的主形、覆盖区域、边缘、密度、色彩层级与表面工艺，不复制具体作品、文字、角色、品牌图形或鞋型。新增高街、户外、硬核、幻彩、多巴胺、千禧、浪漫和繁花八种审美风格；V2.62 再加入亚文化、丧系、工业与重金属，总风格池四十种。金银、电镀观感只转译为表面金属漆与明暗模拟，不换材、不执行真实电镀。参考中出现的包绕线默认转译为表面路径，实体绑带仍须严格通过高帮、厚底、大纹路、前掌嵌入凹槽四条件。参考图若改变鞋底、鞋型、裁片或保护区，只采用视觉关系并舍弃结构变化。",
    sourceType: "system_rule", scopes: generationScopes,
    instruction: "参考只提供相容的形态、尺度、疏密、边缘及表面关系，不复制品牌、鞋型或未知结构；实体关系有能力缺口时明确报告，不假称二维替代已实现。",
    authority: "V4.20–V4.27参考能力合同",
    constraints: ["preserve-logo-identity", "preserve-original-material"],
  },
  "rule-v258-customer-value-customization": {
    summary: "每款设计先选择消费者动机，并建立远距离主焦点与一至三个近看专属细节。普通可拆织物鞋带只通过整条离鞋染色或整条换新参与联动；任何品牌的快速鞋带、细绳锁扣、弹性速系和旋钮钢索系统都必须保持上传原样，禁止改色、染色、喷绘、替换、改造或重排。小符号、鞋带、边缘、光泽与 Logo 对比必须服务同一主视觉。",
    sourceType: "system_rule", scopes: generationScopes,
    instruction: "消费者动机、远看主场与近看细节服务同一设计关系；普通鞋带是否参与服从当前动作合同，快速闭合系统保持原样。",
    authority: "V4.18／V4.24／V4.26鞋带合同",
    constraints: ["preserve-quick-closure"],
  },
  "rule-v261-material-fidelity-lace-retry": {
    summary: "整片构图先按材质筛选，网布、工程网布、飞织和开放针织不得成为完整色面；生成后对比原图，高纹理网面出现连续大范围强改色时拒收并最多纠正一次。普通可拆织物鞋带只允许整条离鞋染色或整条换新；任何品牌的快速鞋带、细绳锁扣、弹性速系和旋钮钢索系统都必须保持上传原样，禁止改色、染色、喷绘、替换、改造或重排。临时图片服务错误只有在45秒内返回时快速续跑一次；慢失败不自动重复，质量核验最多纠正一次。",
    sourceType: "system_rule", scopes: allScopes,
    instruction: "开放网面与快速闭合保持现行限制；物理试样和人工图片核对仍需要，不把历史自动材质检查或重试次数当作当前已实现能力。",
    authority: "现行材质、闭合与图像核对合同",
    constraints: ["mesh-local-low-coverage", "preserve-quick-closure"],
  },
  "rule-v295-logo-color-field-scope": {
    summary: "材质可制作表示表面可以进入当前整体构图。除明确的精准极简外，每稿必须先建立一个有足够面积或路径长度的主设计场，再按介入方法联动必要辅助表面；不得用小Logo、细描边、零散喷点或少量改色代替大图形、整片分区、跨裁片喷绘、骨架路径、Logo主导或侧墙叙事。未进入当前构图的无关实体可以保持原图。非金属Logo与原有文字参与时可完整改色、逐字配色、渐变、光泽反差或描边，同时锁定原形和文字内容。",
    sourceType: "system_rule", scopes: generationScopes,
    instruction: "主设计场尺度和辅助关系由本稿意图与相容方法决定；Logo仅按所选动作参与，原有字形和轮廓保持，不强制所有Logo改色。",
    authority: "V4.20／V4.21授权范围合同",
    constraints: ["preserve-logo-identity"],
  },
  "rule-v298-partial-view-management": {
    summary: "五视图错误必须按角度单独处理。每个衍生角度可以独立删除、按修改要求原位返修或从对应上传原图重新生成。删除只清除所选错误角度并保留选择状态，左外侧主设计与其他未选成品图始终保留；无图角度只能重新生成，不能用其他角度图片冒充返修画布。",
    sourceType: "system_rule", scopes: allScopes,
    instruction: "单角度返修只替换点名画布；无图角度从该角度原鞋与批准设计状态重新生成，其他成图保留。",
    authority: "现行逐角度画布与已批准来源合同",
  },
  "rule-v305-gothic-form-language": {
    summary: "哥特继续作为开放形态语言，不固定颜色；V3.06 已将原具象素材升级为简单抽象符号，并将每稿风格数升级为三至四种。",
    sourceType: "system_rule", scopes: generationScopes,
    instruction: "哥特以开放形态、锐柔、疏密和暗浪漫关系表达，颜色由唯一配色合同确定；不恢复旧风格数量或单一素材配额。",
    authority: "V3.69／V4.20风格表达合同",
  },
  "rule-v307-color-first-nonliteral-styles": {
    summary: "所有风格先确定一个核心主色系，再根据原鞋主色和认证配色增加相容辅助色、强调色或缓冲色。风格名称不得字面转成固定图案；山系户外不画山峰等高线与地貌，森系不默认画树叶藤蔓，国风不默认画山水书法，浪漫繁花不默认画花朵爱心。符号由构图判断，多数稿可不用；允许时只用一组简单抽象细节。",
    sourceType: "system_rule", scopes: generationScopes,
    instruction: "风格名称不直接等同物件图案；符号与表面表达按构图、意义及当前意图选择，共享唯一配色，不强制一组简单符号或固定色系。",
    authority: "V4.20开放表达与配色合同",
  },
  "rule-v308-cage-surface-continuity": {
    summary: "覆盖网面的非金属支撑条、笼状骨架与外置框架按一个可选实体家族识别。只有本稿设计介入方法明确选中骨架时，相关主要条带才使用同一配色、路径、边缘或光泽关系；未选中时整组复制原图，不因整体性、完成度或负形留白要求被强制改色。始终保留原形、数量、开口、车线、厚度、重叠和网孔空隙。",
    sourceType: "system_rule", scopes: generationScopes,
    instruction: "实际选中的骨架沿原有几何、开口和材料建立连续关系；未选骨架保持原图，不能因整体感而强制改色。",
    authority: "现行实际载体与范围合同",
    constraints: ["preserve-original-material"],
  },
  "rule-v311-intervention-method-randomization": {
    summary: "每稿先确定独占设计介入方法，再在可选实体上建立整体设计版图。除精准极简外必须包含一个完整大主场或长路径，并用相关辅助表面形成远看主形、综合色彩关系和近看层级。丰富度来自大胆尺度、主辅面积、边缘、工艺和远近层级；禁止把表现型方法缩成谨慎小点缀。辅助风格在同一版图中贡献次级形态、工艺层、Logo关系或细节。",
    sourceType: "system_rule", scopes: generationScopes,
    instruction: "设计方法的主场、尺度、边缘与工艺服务本稿意图，表达型方法不得无理由缩成小点缀；局部或留白亦可成立，不强制面积／层数模板。",
    authority: "V4.20／V4.21开放表达合同",
  },
  "rule-v347-no-added-straps": {
    summary: "取消新增绑带能力。任何鞋型都不得生成、增加或延续原鞋不存在的绑带、包绕带、吊牌、鞋花或其他实体附件。参考图中的包绕线、绳索感和带状节奏只能转译为原有可设计表面上的二维色带、图形、渐变或表面纹理；不得改变鞋体结构、轮廓、裁片、孔洞、鞋带路径或接地外底。",
    sourceType: "system_rule", scopes: allScopes,
    instruction: "",
    authority: "V4.16／V4.18／V4.24–V4.27完整实体与附件合同",
    replacedBy: 'lace-attachment-contract/current',
  },
  "rule-v357-surface-family-continuity": {
    summary: "生成前用全部原鞋视图建立四层表面地图：锁定层、实体可设计层、条件参与层、连续关系层。七个纵向部位只作面积与纹理观察证据，不直接成为编辑遮罩。每稿只完成一个连续主表面家族和一个从属家族；鞋头、后包、骨架、Logo承载面与非接地鞋帮只在属于所选家族或真实相接时自然延续。宽厚鞋帮必须成为主家族或唯一从属家族并覆盖大部分可见长度；中薄鞋帮按构图衔接，侧墙叙事选中时薄鞋帮可成为完整长路径。开放网面保持原色与孔隙主导，致密闭合针织可承担更完整的低至中覆盖设计；金属件、鞋舌鞋口、内里、拉环、快速鞋带、内侧主体和接地外底保持原图。",
    sourceType: "system_rule", scopes: allScopes,
    instruction: "",
    authority: "V3.61／V4.20／V4.21／V4.27动态关系与授权范围",
    replacedBy: 'design-hypothesis/current',
  },
};

/** Exact-ID and reviewed-content guard shared with the controlled archive path. */
export function designRuleSupersedence(entry: DesignRuleInput): { replacedBy: string; reason: string } | null {
  const reviewed = reviewedRules[entry.id];
  if (entry.category !== 'rule' || !reviewed?.replacedBy || entry.sourceType !== reviewed.sourceType || entry.summary !== reviewed.summary) return null;
  return { replacedBy: reviewed.replacedBy, reason: reviewed.authority };
}

export function resolveDesignRulePolicy(
  entries: readonly DesignRuleInput[],
  scope: DesignRuleScope = 'generate',
): DesignRuleResolution {
  const selected: EffectiveDesignRule[] = [], replaced: ReplacedDesignRule[] = [], gaps: DesignRuleGap[] = [];
  const constraintSources = new Map<DesignRuleConstraintId, Set<string>>();
  const seen = new Map<string, string>();
  for (const entry of entries) {
    if (entry.category !== 'rule' || entry.status !== 'active') continue;
    if (entry.scopes && !entry.scopes.includes(scope)) continue;
    const summary = typeof entry.summary === 'string' ? entry.summary : '';
    // Duplicate names are not identities. Identical ID+text records collapse;
    // conflicting copies stay visible and are never silently won by array order.
    if (seen.get(entry.id) === summary) continue;
    if (seen.has(entry.id)) gaps.push({ ruleId: entry.id, code: 'conflicting-duplicate-id', detail: '同一规则ID包含不同正文，均保留供人工核对，不能按名称或数组顺序决定胜者。' });
    seen.set(entry.id, summary);
    const reviewed = reviewedRules[entry.id];
    const matched = reviewed && entry.sourceType === reviewed.sourceType && summary === reviewed.summary;
    const supersedence = designRuleSupersedence(entry);
    if (supersedence) {
      replaced.push({ id: entry.id, name: entry.name || entry.id, originalSummary: summary, ...supersedence });
      continue;
    }
    if (matched && !reviewed.scopes.includes(scope)) continue;
    if (!summary.trim()) {
      gaps.push({ ruleId: entry.id, code: 'empty-rule', detail: '已启用规则没有正文，没有编造执行要求。' });
      continue;
    }
    const mode = matched ? (entry.sourceType === 'live_rule' ? 'live' : 'integrated') : 'unparsed';
    selected.push({
      id: entry.id, name: entry.name || entry.id, summary,
      instruction: matched ? reviewed.instruction : summary,
      mode, scope, authority: matched ? reviewed.authority : '管理员原文，尚未编译为确定的计划约束',
    });
    if (!matched) {
      gaps.push({ ruleId: entry.id, code: reviewed ? 'changed-reviewed-rule' : 'unparsed-rule', detail: reviewed ? '已登记ID的来源或正文有变，保留新原文；不套用历史替代关系或伪称已解析。' : '未登记规则完整保留为当前指令，尚无可靠结构化解析；按当前任务范围与保护边界执行并人工核对。' });
    } else {
      for (const id of reviewed.constraints || []) {
        const sources = constraintSources.get(id) || new Set<string>();
        sources.add(entry.id); constraintSources.set(id, sources);
      }
    }
  }
  const constraints = [...constraintSources].map(([id, sources]) => ({ id, instruction: constraintInstructions[id], sourceRuleIds: [...sources], enforcement: 'typed' as const }));
  const prompt = selected.length ? [
    '【当前有效规则：在计划前生效，与本稿授权范围共同执行】',
    ...selected.map(rule => `[${rule.id}] ${rule.instruction}`),
    ...constraints.map(rule => `[${rule.id}] ${rule.instruction}`),
    ...(gaps.length ? ['未解析规则保留原文；只完成已知限制的程序核对，不代表任意新规则已被理解或成图已通过。'] : []),
  ].join('\n') : '';
  return { version: 1, scope, selected, replaced, gaps, constraints, prompt };
}

/** Only explicit plan facts are checked; no untrusted wording is guessed as a fact. */
export type DesignRulePlanFacts = {
  logo?: { removed?: boolean; recreated?: boolean; geometryChanged?: boolean };
  materialEdits?: readonly {
    material: string;
    coverage?: 'local' | 'broad' | 'full';
    effect?: 'thin' | 'opaque';
    replacesMaterial?: boolean;
  }[];
  closureSystem?: string;
  closureChanged?: boolean;
};
export function validateDesignRulePolicy(facts: DesignRulePlanFacts, resolution: DesignRuleResolution): string[] {
  const active = new Set(resolution.constraints.map(rule => rule.id));
  const errors: string[] = [];
  if (active.has('preserve-logo-identity') && (facts.logo?.removed || facts.logo?.recreated || facts.logo?.geometryChanged)) errors.push('当前计划与原Logo身份保护冲突：不能删除、重造或改变原有标记几何。');
  for (const edit of facts.materialEdits || []) {
    if (active.has('preserve-original-material') && edit.replacesMaterial) errors.push('当前计划与原材质保护冲突：不能替换原材质身份。');
    if (active.has('mesh-local-low-coverage') && ['mesh', 'open-knit', 'engineered-mesh', 'flyknit', 'open_knit', 'knit-open'].includes(edit.material) && (edit.coverage === 'broad' || edit.coverage === 'full' || edit.effect === 'opaque')) errors.push('当前计划与开放网面保护冲突：只能获准小范围低覆盖处理。');
    if (active.has('suede-local-low-coverage') && ['suede', 'nubuck'].includes(edit.material) && (edit.coverage === 'broad' || edit.coverage === 'full' || edit.effect === 'opaque')) errors.push('当前计划与麂皮保护冲突：只能获准小面积低覆盖处理。');
  }
  if (active.has('preserve-quick-closure') && facts.closureChanged && ['quicklace', 'dial', 'boa', 'speedlace', 'quick-lace'].includes(facts.closureSystem || '')) errors.push('当前计划与快速闭合保护冲突：原闭合系统不能改色、替换或重排；独立外层须单独成立。');
  return [...new Set(errors)];
}

export type DesignRuleRequestContext = {
  laceTreatment?: string;
  coverage?: string;
  layerCount?: number;
  surfaceFamilyCount?: number;
};
/**
 * Last-mile guard for a small reviewed set of literal contradictions. Quoted
 * history and negated discussion are not interpreted as new commands. Unknown
 * language still has an unparsed gap; passing this check is not semantic proof.
 */
export function validateDesignRuleRequest(text: string, context: DesignRuleRequestContext = {}): string[] {
  const clauses = text.split(/[。；;！？!?\n]/u).map(value => value.trim().replace(/^\[[^\]\n]+\]\s*/u, '').trim());
  const exact = (values: readonly string[]) => clauses.some(clause => values.includes(clause));
  const addingPhysical = ['front-back', 'double-existing', 'new-eyelets', 'external-loops', 'external-hangers', 'forefoot-wrap'].includes(context.laceTreatment || '');
  const errors: string[] = [];
  if (addingPhysical && exact([
    '取消新增绑带能力',
    '禁止新增绑带',
    '不得新增绑带',
    '任何鞋型都不得新增绑带',
    '任何鞋型都不得生成、增加或延续原鞋不存在的绑带、包绕带、吊牌、鞋花或其他实体附件',
    '参考图中的包绕线、绳索感和带状节奏只能转译为原有可设计表面上的二维色带、图形、渐变或表面纹理',
  ])) errors.push('当前有效规则仍包含全面禁止新增实体带／强制二维替代，但本稿已选择完整实体鞋带动作。请核对冲突规则后再生成。');
  const fixedFamilyLimit = exact([
    '每稿只完成一个连续主表面家族和一个从属家族',
    '每稿只执行一个连续主表面家族和一个从属家族',
    '每稿只能一个主家族和一个从属家族',
    '每稿只能一个主家族+一个从属家族',
  ]);
  if (fixedFamilyLimit && (context.surfaceFamilyCount == null || context.surfaceFamilyCount > 2)) errors.push(context.surfaceFamilyCount == null ? '当前规则要求固定一主一辅，但本稿没有已确认的连续表面家族计数。请确认该规则适用范围后再生成，不将层数或部位数冒充家族证据。' : '当前有效规则仍要求固定一主一辅，但本稿计划已包含更多独立表面家族。请核对冲突规则后再生成。');
  return errors;
}
export function assertDesignRuleRequest(text: string, context: DesignRuleRequestContext = {}): void {
  const errors = validateDesignRuleRequest(text, context);
  if (errors.length) throw new Error(errors.join('\n'));
}
