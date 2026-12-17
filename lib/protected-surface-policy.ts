import {SNEAKER_PROTECTED_PARTS} from './sneaker-rulebook.ts';
/** Bounded text policy only: no segmentation, material detection or production approval. */
export type ProtectedSurfaceStage = 'master' | 'revision' | 'view';

/** One server-owned Logo boundary; creative cards do not duplicate this policy. */
export function logoSurfacePrompt(authorized: boolean, action: string, surrounding: readonly string[] = [], stage: ProtectedSurfaceStage = 'master', tongueBoundary = false): string {
  // This is an instruction to inspect the attached original, not a detector or
  // a claim that a visual inventory / pixel mask has already been computed.
  const inventory = 'ORIGINAL_MARKS_V1：看对应原图逐项保留所有原标：整排品牌字标、独立图标、组合徽记与品牌条纹；平面印字／褪色印花同样算原标，不是空白皮革。保留一个图标不能代替保留另一排字。先识别每项笔画、轮廓与负形；新主图、底色、喷绘及符号在原标后方或周围落位，遇笔画中断。可借空隙局部显露，以配色、遮挡和少量点缀突出原标；不封死整个裁片或添加矩形底牌。';
  const legacyIdentity = '原标身份只由对应目标原鞋决定，来源描述、参考图或设计母版不能新增另一品牌。禁止添加目标原图不存在的品牌图标、勾形商标、其他品牌的箭头商标、字标、签名、型号或品牌编号，不能以风格图形名义绕过；勾选Logo仅授权原标表面外观。原标保护不禁止本稿获准鞋面层的原创非品牌符号／图形，二者须分开，不仿商标、不替换原标。每项原Logo本体位置、形状、尺寸、比例、方向、拼写、字序、笔画、负形和凹凸结构不变；不能擦除、覆盖、像素化重画、替换为图案、移动、放大或复制，也不能把实心字改为空心轮廓或用同底色隐去。金属Logo及鞋舌、鞋口、拉环上的小标识保持原样。';
  const identity = tongueBoundary ? legacyIdentity.replace('小标识保持原样', '全部标识保持原样，不限大小，Logo勾选不开放这些部件') : legacyIdentity;
  const prefix = `LOGO: ${inventory}${identity}`;
  const transfer = '本体身份以目标原鞋为准，母版删标／换图案不算设计变化；不可迁移漏字或只剩单个徽记的状态。';
  if (!authorized) return `LOGO: Preserve all existing marks exactly, including original colors. Do not add new brand text. ${inventory}${identity}${stage === 'view' ? transfer : ''}`;
  if (stage === 'view') return `${prefix} Transfer only the approved visible color, gradient or surface finish. ${transfer} 外围回声仅迁移已存在且同一获准表面可见部分，不新建或补全；服从内侧策略。`;
  if (stage === 'revision') return `${prefix} Only an explicitly named Logo correction may change its non-metal color, gradient or surface finish; otherwise retain CURRENT_TARGET. 不因其他原标有错而扩大本次点名修改范围。同构只在点名获准周围面延伸相似形态，不放大或复制原标。`;
  const actionText = action === 'echo' ? '同构：在原标周围延伸相似形态，在相容的已选周围面画出可辨形状，不是放大原标本体。'
    : action === 'promote' ? '给可编辑原标落实可见的配色或渐变，以周围反差突出。'
      : '可编辑原标必须呈现可见的整体改色、渐变或相容表面效果。先用指定色，未指定时用本稿色组内与原标及背景可辨的颜色或明暗。';
  const area = surrounding.length ? `周围处理仅限已选相邻实体面[${surrounding.join('、')}]，遵守其原材料、接缝和保护区边界。` : '未选周围表面：仅原标轮廓内设计，不加外围回声或背景。';
  return `${prefix} 勾选后非金属原标可改色、渐变或表面处理；少量细节可强化笔画，保留完整实形、字间距和清晰对比，不能把主图铺进笔画或改变负形边界。${actionText}${area}`;
}

const protectedParts = 'PROTECTED_PARTS_V2 — FINAL NON-DESIGN BOUNDARY 独立保护：以下均以对应目标原鞋为准，保留原色、分色、材质、纹理、几何、原标与细节：' + SNEAKER_PROTECTED_PARTS.map(p=>p.name).join('；') + '。领口沿真实接缝取整片，包含网布／针织／皮革／合成材质，不仅一圈细边；原交叉缝绳也属于固定保护。原眼圈含非金属圈，保留原孔数量、孔口、边缘及车线。选择后跟只开放独立后跟实体片，不包括拉环或领口；中底选区只开放与外底有真实边界的非接地侧墙。普通可拆鞋带是独立实体，可按明确合同改色或替换，不随之改变鞋舌／原眼圈／原装饰绳。保护件不随鞋带颜色或主题色联动，鞋面整片改色、Logo授权、参考设计、主辅构图、材质选择与鞋带动作均不能覆盖本边界。不得用新底色、图案、阴影、描边或做旧吞没保护件；原立体遮挡与细部完整保留，新设计在其下方或周围止笔。';

/** Sole detailed tongue boundary, reused in generation/restoration and human review.
 * Describes anatomical correspondence; does not claim a detected pixel mask. */
export const TONGUE_PROTECTION = {
  extent: '鞋舌根部至顶端的完整舌体、鞋带交叉间隙露出的舌面、侧边和包边、顶部标签／织标／提拉织带及其全部标识（不限大小）',
  colors: '逐处按对应原鞋保留实际原色、原分色及纹理，不强制黑色或主题色',
  stop: '鞋面改色、渐变、图形、喷点、做旧和刮蹭均不得进入鞋舌；普通鞋带换色不连带染舌。沿真实鞋舌与鞋面／鞋眼片的遮挡和接缝停笔，前掌或中腰的大区域不包含舌面；不把独立鞋眼片整体误锁为鞋舌，不新造分界缝线',
} as const;
export const tongueReviewChecklistLabel = `单独对照原鞋放大核对${TONGUE_PROTECTION.extent}：${TONGUE_PROTECTION.colors}；检查改色、渐变、喷点、做旧及刮蹭是否越界，鞋带之间的舌面也要核对。看不清记为不确定，指令已发送不能代替看图。`;

/** One action inventory for generation and active restoration; never a detected mask.
 * R3 is retained byte-for-byte for historical saved requests. */
export function protectedComponentActionsPrompt(stage: ProtectedSurfaceStage | 'restore', tongueBoundary = false): string {
  const actions = SNEAKER_PROTECTED_PARTS.map(part => `${part.id}.${part.name}→原鞋本部件实际颜色、分色及原标`).join('；');
  const scope = stage === 'restore'
    ? '逐项恢复原鞋实际颜色；其他当前设计颜色保持 CURRENT_TARGET，不将未点名鞋身恢复原鞋。'
    : stage === 'revision'
      ? '本次设计不得给保护件重新配色；明确点名恢复时取对应原鞋颜色，未点名部分保持 CURRENT_TARGET，不借此重做。'
      : stage === 'view'
        ? '逐项使用目标角度原鞋颜色；仅在相应获准面延续已批准设计，母版误染保护件不迁移。'
        : '每个保护件独立保留原鞋颜色。其他未安排设计的部件、材料层及设计落笔范围外也保持原鞋颜色，不统一调成主题色或其他色。';
  const badge = stage === 'restore' ? '已授权非金属独立底侧圆章勾标保持CURRENT_TARGET已批准颜色，不还原其设计。'
    : stage === 'view' ? '已授权非金属独立底侧圆章勾标仅延续母版已批准的可见外观。'
      : stage === 'revision' ? '已授权非金属独立底侧圆章勾标仅按点名Logo动作修改，未点名保持CURRENT_TARGET。'
        : '已授权非金属独立底侧圆章勾标仅在原勾标本体内按Logo任务处理。';
  const tongue = tongueBoundary ? `鞋舌分界：${TONGUE_PROTECTION.extent}；${TONGUE_PROTECTION.colors}。${TONGUE_PROTECTION.stop}。${stage === 'revision' ? '返修只恢复明确点名部位的原色，未点名当前设计保持。' : ''}` : '';
  return `COMPONENT_ACTIONS_${tongueBoundary ? 'R4' : 'R3'}：${actions}。沿真实接缝取完整部件，领口含形成鞋口的整片皮革／织物，不是细边。各部件取自己的原色，保持颜色间的差异；不把深浅或色相不同的原色统一，不受主题、相邻鞋面或普通鞋带颜色联动。保留当前轮廓、纹理与结构，不拼接鞋片。${tongue}${scope}${badge}承载圆章及周围外底不因此开放；金属标和接地部件原样。`;
}

export function protectedPartsPrompt(stage: ProtectedSurfaceStage, componentActions = false, tongueBoundary = false,numberedSidewalls:readonly number[]=[]): string {
  if (componentActions) return protectedComponentActionsPrompt(stage, tongueBoundary)
    + '保护件不随鞋带颜色或主题色联动；选择后跟只开放独立后跟实体片，不包括拉环或领口；中底选区仅开放非接地侧墙。'+(numberedSidewalls.length?`本稿已逐区确认的非接地中底为编号${numberedSidewalls.map(n=>'#'+n).join('、')}：在其实际像素范围内执行本区颜色、图形或效果，不因笼统的“鞋底保护”把这整区留成原色。第8项保护的是实际接地外底及其自有包边，不包括这块已确认独立中底；该选区下方、周围未选外底仍全部保持原鞋，不跨边、不造缝、不改变起伏纹理。`:'')+'材料、整片改色、参考及Logo授权均不能覆盖保护部件，原眼圈含非金属圈，原交叉缝绳也保持。新设计在保护件下方或周围止笔。返回单张图片，不写检查文字；此为执行要求，非自动看图验收。';
  const scope = stage === 'view'
    ? '派生时逐只使用目标角度原鞋的保护部件；母版误改不属于可迁移设计，不镜像原标、原装饰绳或拉环。'
    : stage === 'revision'
      ? '局部修改不因点名鞋面、鞋带、后跟或中底而开放这些保护件；若点名恢复，仅从对应角度原鞋恢复该细节，未点名设计保持 CURRENT_TARGET。不借局部修改自动还原整鞋。'
      : '以原鞋为依据，参考图、配色、鞋带动作和后跟选区都不能覆盖此保护。';
  return protectedParts + scope + '返回前逐项对照目标原鞋：鞋舌完整、整片领口、原速开系统、全部原固定件及外底均保持；输出仍为单张图片，不写检查文字。本边界禁止扩大设计，不要求撤销保护件外已批准的设计。';
}

const negation = /不要|不能|不可|不许|不得|不准|不必|无需|不用|不想|不需要|不允许|不建议|不考虑|不希望|不授权|未允许|未授权|没有允许|没有授权|不是|不做|不改|不换|不涂|不染|不动|不(?:整片|整体|全部|全覆盖)|勿|别|禁止|避免|拒绝|保留原色|保持原色|原色不变|\b(?:no|not|never|avoid|without|cannot|can't|don't|do not)\b/iu;
const uncertainty = /是否|能否|可否|可以吗|可不可以|要不要|能不能|如果|假如|若|待确认|尚未|未确认|\?|？|\b(?:whether|if|could|maybe|might)\b/iu;
const clauses = (text: string) => text.split(/[，,。；;！!\n]|但是|不过|然而|但|并且|同时/u).map(value => value.trim()).filter(Boolean);

/** Extract only the user's request from the application's known revision wrapper. */
function requestedText(instruction: string): string {
  return instruction.match(/设计师要求：([\s\S]*?)。先锁定所选角度和点名部位/u)?.[1] || instruction;
}

/** Bounded explicit conflicts only, not a general language/part recognizer.
 * Ignore quoted examples, questions and requests to restore original color. */
export function findTongueDesignConflict(text: string, revision = 0): string | undefined {
  const request = requestedText(text).replace(/“[^”]*”|「[^」]*」|"[^"\n]*"/gu, '');
  const target = revision>=167 ? /鞋舌|舌面|舌体|舌侧|鞋口|领口|内里|内衬|\btongue\b/giu : /鞋舌|舌面|舌体|舌侧|\btongue\b/giu;
  const action = /改(?:色|成|为)|换(?:色|成|为)|涂(?:色|成|为|上)|染(?:色|成|为)|上色|渐变|喷点|做旧|刮蹭|绘制|画|添加|增加|加(?:上|入)?|设计(?:成|为)?|\b(?:recolou?r|paint|dye|distress|scuff|gradient|design)\b/giu;
  const otherTarget = /鞋面|鞋带|鞋眼片|鞋头|前掌|中腰|后腰|后跟|侧墙|领口|\b(?:laces?|upper|eyestay|heel)\b/iu;
  for (const clause of request.split(/[，,。；;！!\n]/u)) {
    if (uncertainty.test(clause) || /(?:恢复|还原|复原|改回|换回).*(?:原鞋|原色|本色)|\b(?:restore|revert)\b/iu.test(clause)) continue;
    const targets = [...clause.matchAll(target)], actions = [...clause.matchAll(action)];
    for (const t of targets) for (const a of actions) {
      const ti=t.index!, ai=a.index!, before=ai<ti;
      const gap=before ? clause.slice(ai+a[0].length,ti) : clause.slice(ti+t[0].length,ai);
      if (gap.length>28 || otherTarget.test(gap)) continue;
      // Verb-before-target must be immediate ("recolor the tongue" / "改色鞋舌").
      if (before && !/^(?:\s|the|整片|完整|全部|一下|这个|该|的)*$/iu.test(gap)) continue;
      const context=clause.slice(Math.max(0,Math.min(ti,ai)-12),ai+a[0].length);
      if (negation.test(context) || /(?:保持|保留).*(?:原色|原样|不变)|被|已经|已被|误染|误改/iu.test(context)) continue;
      if (!/鞋舌|舌面|舌体|舌侧|tongue/iu.test(t[0])) return '鞋口、领口或内里设计与固定保护规则冲突：须保留对应原鞋的颜色与纹理，请修改要求；尚未调用图片服务。';
      return '鞋舌设计与固定保护规则冲突：完整舌体、鞋带间露出面及顶部全部标识须保持对应原鞋颜色，不能安排改色、渐变、图形、喷点、做旧或刮蹭。请修改这项要求；尚未调用图片服务。';
    }
  }
  return undefined;
}

export function plasticRecolorPolicyPrompt(_intent = '', stage: ProtectedSurfaceStage = 'master'): string {
  if (stage === 'view') return '覆件派生：只迁移已批准母版在对应塑料／TPU／薄膜覆件上的改色，不撤销已批准处理，不扩大覆盖或重新创作；开放网面只延续母版已有的小范围低覆盖处理，原底色、网孔和纤维占主导。逐层按目标原图边界映射。';
  const decision = '分层改色：塑料／TPU／薄膜实体覆件是独立于下方网面的可设计表面，包括贴合在网面上的条带、骨架和覆膜。已选区域内、原图可确认边界且工艺相容的覆件，可按本稿设计整片改色、渐变或承载图案，无需另写一句塑料整体改色；明确要求保留的覆件仍原样。开放网面本体仅可小范围、低覆盖、透明或稀疏改色，原底色、网孔与纤维保持主导，禁止大范围统一换色、密集涂满或用实心图案封住网孔。覆件跨过网面不等于下方网面获准整片涂色。';
  const scope = stage === 'revision' ? '只约束本次点名的新改色；不重置未点名或已批准的塑料处理。' : '';
  return decision + scope + '品牌、型号和材质选项都不是实际材质或工艺适配证明；保留覆件材质身份、厚度、纹理、开口、边界及贴合结构，不填平间隙、不新增裁片；不改变其他相容材料的已授权设计。';
}

const logo = /Logo|品牌标识|商标|标志|原标|字标/iu;
const restore = /还原|恢复|改回|复原|\brestore\b|\brevert\b/iu;
const edit = /还原|恢复|改|复原|换|调整|加粗|加深|增加|添加|删除|去掉|移除|涂|描边|放大|缩小|\b(?:restore|revert|change|add|remove|recolou?r|paint)\b/iu;
const otherPart = /鞋带|拉环|提环|提带|鞋舌|鞋口|领口|内里|内衬|鞋头|后跟|鞋跟|鞋底|外底|中底|侧墙|鞋面|裁片|图案|花纹|符号|线条|渐变|装饰|底色|背景|\b(?:laces?|pull[- ]?tab|tongue|collar|heel|outsole|midsole|panel|pattern|background)\b/iu;
const logoWithLocation = /(?:(?:鞋舌|鞋头|后跟|鞋跟|外侧|内侧|中腰)(?:上面|上|处|的|上的|上面的)?\s*)?(?:Logo|品牌标识|商标|标志|原标|字标)(?:的)?(?:原色|颜色|色彩|形状|几何|边缘|细节|比例|位置|文字|字形|底色)*/giu;

/** Conservative fast path only. False falls back to the full named-region edit mask. */
export function isExclusiveLogoRestore(instruction: string): boolean {
  const parts = clauses(requestedText(instruction)).flatMap(part => part.split(/另外|然后|并(?!排)/u));
  let positiveRestore = false;
  for (const part of parts) {
    if (!part.trim()) continue;
    if (negation.test(part)) {
      if (logo.test(part) && restore.test(part)) return false;
      // A wholly preserved other part is not a second requested edit.
      if (/(?:保持|保留).*(?:不变|原样|当前)|不(?:要)?(?:改|动|变)|\b(?:unchanged|keep|preserve)\b/iu.test(part)) continue;
      return false;
    }
    if (/(?:保持|保留).*(?:不变|原样|当前)|\b(?:unchanged|keep|preserve)\b/iu.test(part) && !edit.test(part)) continue;
    if (uncertainty.test(part)) return false;
    const hasLogo = logo.test(part);
    if (otherPart.test(part.replace(logoWithLocation, ''))) return false;
    if (edit.test(part) && !hasLogo) return false;
    if (hasLogo && edit.test(part) && !restore.test(part)) return false;
    if (hasLogo && restore.test(part)) positiveRestore = true;
  }
  return positiveRestore;
}
