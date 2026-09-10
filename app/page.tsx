'use client';

import { safeDesignName, planExportFolders, createExportDirectory } from '@/lib/design-export';

import { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  CheckCircle2,
  Database,
  Download,
  Eye,
  EyeOff,
  FileImage,
  FolderDown,
  ImagePlus,
  LoaderCircle,
  LogOut,
  Maximize2,
  MessageSquareText,
  Pause,
  Play,
  Plus,
  Settings2,
  ShieldCheck,
  Sparkles,
  Square,
  Trash2,
  UploadCloud,
  UserRoundCheck,
  Users,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { zipSync } from 'fflate';
import { DesignLibrary } from '@/components/design-library';
import { DesignDirectionControls } from '@/components/design-direction';
import { chooseDirectionReference, defaultDirection, directionPrompt, mutateColorRatios, makeProductionPlan, productionPlanPrompt, suedeRule, type ProductionPlan, type DesignDirection } from '@/lib/design-direction';
import {
  InternalAccessGate,
  UserManagementDialog,
  logoutInternalAccount,
  type AccountInfo,
} from '@/components/internal-access';
import type { LibraryEntry } from '@/lib/library-db';
import { designDnaPrompt } from '@/lib/library-dna';
import { uploadLibraryPhotos, analyzeLibraryPhotos, analyzeTargetShoeStructure, readJsonResponse } from '@/lib/library-client';
import { strapPhotoPrefilter, targetShoeStructurePrompt, type PhotoGroupSignal } from '@/lib/design-dna';
import { originalViews, finishedViews, validOriginalSet, uploadedViewId, snapshotOriginals, planDesignImages, planBatchUploads, boundaryNotice, VIEW_CONTRACT_VERSION, draftViewLabels, isCurrentDraft, isDeliverable, resetBoundaryChecks, leftInnerNeedsRendering, type BoundaryCheck, type OriginalViewId, type OriginalPhoto } from '@/lib/design-views';
import { compareSilhouettes, foregroundSilhouette } from '@/lib/design-geometry';
import { buildBatchDiversityPlan, changeMaskSimilarity, type DesignDiversityFamily } from '@/lib/design-diversity';
import { buildBatchStylePlan, styleReferenceDna, type DesignStyleTheme } from '@/lib/design-style-themes';
import { buildBatchColorPlan, colorDnaPrompt, colorDistributionSimilarity, type ColorDna, type ShoeBaseTone } from '@/lib/color-dna';

type Upload = { file: File; url: string; name: string; viewId?: OriginalViewId; assignedBy?: 'name' | 'order' | 'manual' };
type Status = 'waiting' | 'generating' | 'ready' | 'error';
type RunState = 'idle' | 'running' | 'paused' | 'ended';
type LiveUpdateMode = 'rule' | 'paired' | 'design_only';
type WritableImageFile = {
  write: (data: Blob) => Promise<void>;
  close: () => Promise<void>;
};
type ImageFileHandle = { createWritable: () => Promise<WritableImageFile> };
type ImageDirectoryHandle = {
  getDirectoryHandle: (
    name: string,
    options: { create: boolean },
  ) => Promise<ImageDirectoryHandle>;
  getFileHandle: (
    name: string,
    options: { create: boolean },
  ) => Promise<ImageFileHandle>;
};
type Draft = {
  id: string;
  name: string;
  dna: string;
  fingerprint: string;
  diversityKey?: string;
  designStyle?: string;
  designPalette?: string;
  styleDirective?: string;
  nonce: string;
  batch: number;
  status: Status;
  imageUrl?: string;
  views: Array<string | undefined>;
  viewStatus: Array<Status>;
  viewVersion?: string;
  boundaryChecks?: BoundaryCheck[];
  leftInnerMode?: 'original' | 'generated';
  revised?: boolean;
  designDna?: LibraryEntry['designDna'];
  sourceDnaIds?: string[];
  productionPlan?: ProductionPlan;
  // In-memory original evidence is fixed per design; never borrow later uploads.
  originals?: OriginalPhoto<File>[];
};
type RecoveryWorkspace = {
  version: 1;
  savedAt: string;
  drafts: Draft[];
  uploads: Array<Omit<Upload, 'url'> | undefined>;
  selectedMaterials: string[];
  direction: DesignDirection;
  batch: number;
  amount: number;
  activeId: string;
};
const RECOVERY_DB = 'soleform-design-recovery-v1';
const RECOVERY_STORE = 'workspaces';

function openRecoveryDb() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(RECOVERY_DB, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(RECOVERY_STORE))
        request.result.createObjectStore(RECOVERY_STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('无法打开设计恢复存储。'));
  });
}

async function readRecoveryWorkspace(userId: string) {
  const database = await openRecoveryDb();
  try {
    return await new Promise<RecoveryWorkspace | undefined>((resolve, reject) => {
      const request = database.transaction(RECOVERY_STORE, 'readonly').objectStore(RECOVERY_STORE).get(userId);
      request.onsuccess = () => resolve(request.result as RecoveryWorkspace | undefined);
      request.onerror = () => reject(request.error || new Error('无法读取设计恢复记录。'));
    });
  } finally { database.close(); }
}

async function writeRecoveryWorkspace(userId: string, workspace: RecoveryWorkspace) {
  const database = await openRecoveryDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const request = database.transaction(RECOVERY_STORE, 'readwrite').objectStore(RECOVERY_STORE).put(workspace, userId);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error || new Error('无法保存设计恢复记录。'));
    });
  } finally { database.close(); }
}
type MaterialSystem = {
  id: string;
  name: string;
  examples: string;
  traits: string;
  designLogic: string;
};
const uploadAngles = originalViews.map(view => view.label);
const RESTORE_TONGUE_COLLAR_PROMPT = '只修复当前左外侧主设计稿：严格恢复上传原鞋中的整片鞋舌（含标签、边缘与车线）、完整鞋口包边/滚边、靠近内里的上沿、鞋内/内里、鞋底与内侧主体。上述区域必须恢复为上传原图的颜色、纹理、结构和磨损状态；当前外侧设计的配色、图案、构图、Logo、材质表现、鞋带、鞋头鞋跟衔接、鞋型、角度、光线和纯白背景全部保持不变。';
const generationCounts = [1, 3, 5, 10, 15, 20, 30];
const CLIENT_DESIGN_TIMEOUT_MS = 16 * 60 * 1000;
const materialSystems: MaterialSystem[] = [
  {
    id: 'mesh',
    name: 'Mesh 网布类',
    examples: '工程网布、提花网布、三明治网、单层网布',
    traits: '轻、透气、运动感强',
    designLogic:
      '保留网孔、纤维与原材质；可把一整块现有网布裁片纳入大胆色域，以透孔薄层喷色或染色感处理呈现，也可局部绘制；不堵孔、不换材，并遵守当前启用的具体制作限制。',
  },
  {
    id: 'knit',
    name: 'Knit 针织类',
    examples: 'Flyknit 类针织、经编、袜套针织',
    traits: '柔软、连续、包裹感强',
    designLogic:
      '保留针织连续纹理；允许完整的现有针织区域形成连续主色域或大面积渐变，以低密度吸收式色层呈现并避免厚涂。',
  },
  {
    id: 'woven',
    name: 'Woven / Textile 织物类',
    examples: 'Ripstop、尼龙、涤纶、Canvas、Cordura 类织物',
    traits: '更平整、户外与机能感强',
    designLogic:
      '可对完整的现有织物裁片使用薄层柔边喷色、整片渐变、模板图形和结构线，保留织纹、折痕与纤维吸收感。',
  },
  {
    id: 'synthetic',
    name: 'Synthetic 合成革类',
    examples: 'PU、超纤、Synthetic Leather',
    traits: '表面完整、易做颜色与纹理、稳定性高',
    designLogic:
      '适合整块现有裁片大胆改色、跨裁片连续喷绘、清晰硬边分色、渐变喷绘和可控手绘，突出整体色域与颜料表面感。',
  },
  {
    id: 'leather',
    name: 'Natural Leather 天然皮革',
    examples: '光面牛皮、Nappa',
    traits: '自然、高级、有厚度与质感',
    designLogic:
      '可把完整的现有皮革裁片作为大面积主视觉，使用整片改色、喷绘或清晰遮罩；顺应原皮纹、不换材，颜料适配、附着和耐折仍需实物试样。',
  },
  {
    id: 'suede', name: '麂皮 / 反绒', examples: 'Suede、反绒皮', traits: '绒面必须保留；禁止整体改色', designLogic: suedeRule,
  },
  {
    id: 'film',
    name: 'Film / TPU 薄膜类',
    examples: 'TPU Film、PU Film、热熔膜、透明膜',
    traits: '薄、现代、科技感，可做透明效果',
    designLogic:
      '利用透明度、反光和叠层关系做小面积高光，不改变薄膜厚度、边界和贴合结构。',
  },
  {
    id: 'rubber',
    name: 'Rubber / Silicone 橡胶覆盖类',
    examples: 'Rubber Skin、Silicone Print、橡胶贴片',
    traits: '防护、立体、耐磨、视觉冲击强',
    designLogic:
      '保留橡胶厚度和哑光弹性质感，以局部高对比改色为主，避免伪造新增结构。',
  },
  {
    id: 'composite',
    name: 'Composite 复合鞋面',
    examples: '网布 + TPU、织物 + 热熔膜、皮革 + 网布、多层贴合',
    traits: '按不同材料分区解决结构、颜色与支撑',
    designLogic:
      '逐裁片使用对应区域和工艺规则，保留各层材料的反光与边缘差异；网布等不因材料名称被一律排除，具体限制仍优先。',
  },
];
const nameStarts = [
  '脉冲',
  '星际',
  '逆光',
  '漂移',
  '量子',
  '潮汐',
  '磁场',
  '夜航',
  '折光',
  '轨道',
  '幻色',
  '跃迁',
] as const;
const nameEnds = [
  '回声',
  '断层',
  '信号',
  '漫游',
  '切片',
  '序列',
  '流场',
  '残影',
  '协议',
  '边界',
  '频闪',
  '坐标',
] as const;
const palettes = [
  '钴蓝 × 酸性绿 × 橙红',
  '深紫 × 暖银 × 信号红',
  '沙岩米 × 湖水青 × 焦糖橙',
  '炭黑 × 荧光黄 × 电光蓝',
  '冰蓝 × 深紫 × 珊瑚粉',
  '暗红 × 原白 × 石墨黑',
  '墨绿 × 金属银 × 紫罗兰',
  '海军蓝 × 青绿 × 日落橙',
  '水泥灰 × 夜蓝 × 玫红',
  '焦糖棕 × 米白 × 钴蓝',
  '银白 × 黑色 × 冷蓝',
  '朱红 × 靛青 × 暖灰',
] as const;
const compositions = [
  '前低后高的不对称速度带',
  '沿原裁片边界展开的模块化色块',
  '由后跟向鞋头衰减的轨迹',
  '大留白中的单点视觉爆发',
  '上下分层的地质断面',
  '围绕 Logo 扩散的同心能量场',
  '断续跳跃的像素化路径',
  '顺应鞋身弧度的流体渐变',
  '克制的两段式撞色结构',
  '从鞋头回收至后段的反向运动线',
] as const;
const techniques = [
  '纤维吸收式柔边喷色',
  '透明色雾叠层渐变',
  '颗粒密度渐变',
  '皮面清晰颜料边缘',
  '干刷手绘笔触',
  '海绵拍染式斑驳层次',
  '干擦做旧与边缘褪色',
  '细颗粒空气喷绘',
  '局部滴落与飞溅',
  '少量半透明笔绘色层（先试样）',
  '可稳定复现的手绘轮廓线（线宽按实鞋试样）',
  '遮罩式硬边分色',
  '正负形遮罩留白',
  '断续遮罩形成的层叠边缘',
  '低密度噪点过渡',
  '材料反光差异强化',
] as const;
const outerUpperTreatments = [
  '沿外侧鞋帮现有裁片和车线做局部对比描边，线条不得伪造成新增结构',
  '在外侧前掌与中腰形成由密到疏的飞溅或颗粒带，跨缝时分段对位',
  '在外侧鞋帮建立局部色雾渐变，保留网孔、纤维、皮纹和原接缝',
  '在外侧后腰到前掌安排干刷或擦染节奏，以原裁片边界自然收束',
  '用遮罩留白把外侧鞋帮分成主区、呼吸区和小面积强调区',
  '围绕原有 Logo 或结构线建立克制的轮廓色层，不复制参考品牌图形',
] as const;
const wholePanelUpperTreatments = [
  '选择一至三块面积最大的现有外侧裁片做整片主色域，允许大胆喷涂、完整渐变或硬边遮罩；颜色覆盖整块裁片但必须保留其纹理、开孔、车线和真实边界',
  '以完整的外侧中腰裁片为主画布做大面积喷色，从高覆盖主色过渡到强对比强调色；相邻外侧裁片用同一边缘语言继续，不能缩成局部点缀',
  '把外侧前掌、中腰与后腰的完整现有裁片组织成一套三段式整片构图，每段可整片改色，但面积、明暗和喷涂边缘必须共同形成一张完整设计',
  '使用跨越多个现有外侧裁片的大尺度连续色场，接缝处按原结构分段对位；允许整片喷涂、整片擦染或整片渐变，不能新增或抹掉裁片',
  '建立大胆的主辅整片对撞：一个完整外侧大裁片承担主色，另一个完整裁片承担对比色，Logo 与鞋头鞋面用同一强调色把两者连接',
  '沿原有裁片边界进行整片色块重组，并在其中一块完整裁片加入喷涂密度、做旧擦染或遮罩留白，使整片改色仍有工艺层次而非普通平涂',
] as const;
const holisticUpperSystems = [
  '一体式外侧框架：以中腰为主视觉，把外侧鞋眼片、前掌外侧和后腰用同一组线宽、转折与留白连接；鞋头鞋面只做一个缩小呼应，形成清楚的一主两辅层级',
  '大面积主形加局部回声：在外侧中腰建立一个占主导的大形，鞋眼片与外后跟各用同一形态语言的小面积回声；不能把三个区域做成互不相关的色块',
  '顺裁片连续带：沿现有裁片和车线组织一条可分段对位的连续视觉带，从外侧前掌经过中腰到后腰；跨缝保持方向和节奏，鞋头鞋面延续同一终止方式',
  '技术分区系统：把现有鞋眼、开孔、接缝与外侧裁片作为一个完整的信息层级，用统一描边、节点和疏密变化强化；只能做表面视觉处理，不能新增五金、开孔或物理裁片',
  '主次材质感系统：利用原鞋已有材质和反光差异建立主区、缓冲区、强调区，再用同一种喷色边缘或笔触贯穿外侧鞋帮；不换材、不覆盖原纹理',
  '负形切入系统：用一个大尺度留白切入外侧主视觉，并在鞋眼片、后腰或鞋头鞋面重复相同切角或曲率；每个小呼应都服务同一轮廓逻辑',
  'Logo 中心系统：保持 Logo 原形和比例，以 Logo 为唯一品牌焦点，周围外侧鞋帮的色层、轮廓与颗粒方向共同把视线导向 Logo；鞋头鞋面和后腰只做克制回声',
  '前后平衡系统：外侧前掌与后腰形成重量不同但语言相同的两端，中腰用连续线、渐变密度或留白把两端连接，避免只给每块裁片换一种颜色',
] as const;
const wholePanelUpperSystems = [
  '整片主场系统：选择面积最大的一个现有外侧鞋帮裁片整片改色或整片喷涂作为绝对主视觉，再让外侧前掌与后腰各用同色边缘或喷雾收尾呼应；主场必须明显占据鞋帮，不能退缩为小面积装饰',
  '多裁片整体色域：外侧前掌、中腰和后腰各选完整现有裁片形成大面积主辅色块，利用统一的喷涂软边、遮罩硬边或明暗渐变把它们组织成一个完整设计；保留每块真实接缝与纹理',
  '连续整片喷绘系统：一个大尺度喷涂色场跨过两至三块现有外侧裁片，跨缝处分段对位并保持方向、密度和色彩连续；允许高覆盖大胆颜色，但不能覆盖接缝、开孔或材料质感',
  '整片渐变系统：用一块完整外侧主裁片承载清楚可见的双色或三色渐变，邻接的完整裁片延续渐变终点色，形成从前掌到后腰的整体色域，而不是零散局部渐变',
  '主辅整片对撞系统：用两个完整现有外侧裁片建立大胆的高对比面积关系，一个为大面积主色、一个为强强调色，中间以 Logo、鞋眼片或留白边界连接，整体一眼可辨',
] as const;
const strapTreatments = [
  '增加一条包绕鞋整体前半部分的功能绑带；绑带从鞋底前半部可用凹槽嵌入并回到鞋面，不能悬空经过鞋底接地区',
  '增加两段组成同一闭合路径的前掌绑带；整体包绕鞋前半部分并嵌入鞋底大纹路凹槽，避免绑带接触地面磨损',
  '用一条宽幅前掌绑带包绕鞋整体前半部分；只沿鞋底前掌已有深凹槽嵌入，保持鞋底接地纹路和原鞋轮廓',
] as const;
const symbolFamilies = [
  { name: '宇宙天象', motifs: ['原创行星轨迹与引力节点', '日食月相的抽象叠圆', '非星座原图的自创星点连线', '彗尾与空间尘埃路径'], meanings: ['探索未知', '超越边界', '保持好奇'] },
  { name: '自然地貌', motifs: ['地形等高线与断层纹', '水面涟漪与潮汐弧线', '矿物晶体裂隙', '沙丘风纹与沉积层'], meanings: ['人与自然的平衡', '适应变化', '时间沉淀'] },
  { name: '植物生命', motifs: ['叶脉式分叉网络', '种子扩散与生长节点', '花瓣几何的抽象拆解', '藤蔓曲线与负空间'], meanings: ['成长与更新', '生命韧性', '温柔扩张'] },
  { name: '声音音乐', motifs: ['无文字声波频谱', '鼓点强弱形成的点线节奏', '唱片沟槽式同心弧', '回声扩散与静音留白'], meanings: ['表达自我', '寻找同频', '节奏与释放'] },
  { name: '城市文化', motifs: ['原创街区路径与路口节点', '建筑窗格与天际线切片', '地铁换乘逻辑的抽象线路', '夜间霓虹反射条带'], meanings: ['走自己的路径', '城市归属', '流动中的秩序'] },
  { name: '运动动势', motifs: ['冲刺轨迹与制动切线', '球场边界的抽象重组', '空气流线与转向节点', '计时分段的无数字节奏'], meanings: ['坚持与突破', '行动力', '团队连接'] },
  { name: '科技科学', motifs: ['电路节点与断续连接', '磁力线和场强波纹', '分子拓扑的原创结构', '数据包脉冲与扫描断片'], meanings: ['理性探索', '连接未来', '精密创造'] },
  { name: '手工艺术', motifs: ['自由手势笔触与干刷痕迹', '纸片拼贴的错位边缘', '缝线节奏与织补路径', '无文字印章块与拓印肌理'], meanings: ['真实与独特', '修复与新生', '手作温度'] },
  { name: '东方抽象', motifs: ['非文字书写的墨迹节奏', '云气曲线与山形留白', '折扇放射结构的几何转译', '窗棂秩序的现代拆解'], meanings: ['平衡与克制', '内在安定', '传统的当代表达'] },
  { name: '情绪叙事', motifs: ['心跳式起伏路径', '记忆碎片与渐隐边界', '冲突色块之间的修复缝线', '聚散节点表达情绪转场'], meanings: ['接纳情绪', '记忆与成长', '从冲突走向和解'] },
  { name: '节庆社群', motifs: ['原创彩带与飘带节奏', '灯光阵列的抽象光点', '纸屑爆发与大面积留白', '非宗教性的庆典几何图腾'], meanings: ['分享快乐', '社群归属', '共同庆祝'] },
  { name: '图形编码', motifs: ['非品牌化数字节奏', '无语义字母切片', '原创方向标与坐标刻度', '条码式疏密线组'], meanings: ['个人坐标', '秩序与身份', '信息时代的节奏'] },
] as const;
const conceptModes = [
  { name: '整体线面层级', useSymbol: false, brief: '不用符号，但必须通过一个主形、两个跨部位呼应和统一边界语言完成整鞋外侧构图；禁止把平涂换色当成完整设计' },
  { name: '结构线视觉系统', useSymbol: false, brief: '沿原裁片、车线、鞋眼片和开孔建立连续视觉秩序，只做表面处理且不新增物理结构；至少连接三个外侧部位' },
  { name: '材质与工艺层级', useSymbol: false, brief: '用原有材质反光、喷色边缘、纹理显隐和留白建立主次关系；颜色必须服从整体工艺骨架，不能只做不同配色' },
  { name: '整片配色与材质', useSymbol: false, brief: '允许把一块或多块完整现有外侧裁片大胆改色、整片喷涂或整片渐变；必须形成主辅面积层级和统一工艺边缘，不能把每块裁片平均平涂成互不相关的颜色' },
  { name: '文化叙事', useSymbol: true, brief: '先确定文化来源与意义，再把它抽象为服务于整体风格的原创符号' },
  { name: '意义主形', useSymbol: true, brief: '用一个有明确意义的大尺度原创主形统领中腰，鞋眼片、鞋头鞋面或后腰以缩小、裁切或密度变化进行呼应，不贴散乱装饰' },
  { name: '故事化手绘', useSymbol: true, brief: '用一组连续手绘语言形成主视觉和跨部位回声，线宽、方向与收尾方式统一，其余区域由留白支撑' },
] as const;
const audienceProfiles = [
  { name: '16–22 岁学生·男女通用', scene: '校园、社交与日常出行', direction: '年轻但不幼稚，具备辨识度和可分享性' },
  { name: '18–28 岁年轻女性', scene: '校园、城市休闲与社交', direction: '可选择轻盈、精致或大胆表达，不用刻板女性化符号' },
  { name: '18–30 岁年轻男性', scene: '校园、运动休闲与城市出行', direction: '可选择力量、速度或克制表达，不用刻板男性化符号' },
  { name: '23–32 岁年轻白领·男女通用', scene: '通勤、工作与周末社交', direction: '兼顾质感、个性和多场景穿着' },
  { name: '28–40 岁品质客群·男女通用', scene: '工作、旅行与品质生活', direction: '强调材料真实、克制细节和长期耐看' },
  { name: '16–40 岁创意表达客群', scene: '艺术、音乐、潮流活动与日常收藏', direction: '允许更强叙事和视觉焦点，但保持原创与可制作' },
] as const;
const valueThemes = ['成长与韧性', '探索与自由', '自信与自我表达', '平衡与内在安定', '归属与连接', '行动与突破', '真实与独特', '记忆与新生'] as const;
const energies = [
  '冷静克制',
  '高速强烈',
  '未来实验',
  '街头手作',
  '自然有机',
  '夜间机能',
] as const;
const styleSystems = [
  '动势速度带：长线条连续切过外侧裁片，强调向前运动和方向感',
  '地形等高线：以原创连续轮廓线建立有机层级和局部密度变化',
  '粗野主义模块：大体块、硬边切割和明显重量对比，画面直接有力',
  '街头手写：使用原创手势笔触、涂写节奏和不规则留白，禁止复制现成字样',
  '新装饰主义：精确几何、放射秩序和金属感细线构成克制华丽感',
  '生物有机：细胞、液态边界和自然生长路径形成柔软流动构图',
  '数字故障：错位色块、断续像素和扫描节奏形成数字破坏感',
  '行星轨道：原创轨迹、引力节点和大留白构成空间叙事',
  '工业警示：功能分区、方向标记和机械节奏形成机能语言',
  '水墨晕染：控制喷色浓淡、干湿边界和呼吸留白，保持材料真实',
  '极简色域：只用一个主形和大面积原鞋留白，以比例而不是装饰取胜',
  '原创部落节奏：非文化挪用的抽象重复线、刻痕和方向图腾',
  '声波频谱：波形、脉冲间隔和强弱节奏转化为外侧视觉路径',
  '彩窗分割：不规则透明色域以细边界连接，形成光学层次',
  '工程蓝图：结构线、节点、测量节奏和材料分区形成理性技术感',
  '复古竞速：号码节奏、斜向条带和包边结构形成赛事速度感，不复制品牌',
  '宇宙雾化：颗粒喷色、深浅云团和单点高光形成纵深',
  '纸片拼贴：不同尺度的硬边形块叠压，保留清晰层级和手工错位感',
  '视觉波纹：原创光学条纹、疏密变化和弧线干涉形成动感',
  '植物脉络：叶脉式分叉、微小节点和自然非对称构成生命感',
] as const;
const distributions = [
  '主色 55% / 辅色 30% / 强调色 15%',
  '主色 65% / 辅色 25% / 强调色 10%',
  '原鞋留白 50% / 主题色 35% / 强调色 15%',
  '双主色各 40% / 中性色 20%',
  '低饱和底色 70% / 高亮信号色 30%',
] as const;
const logoTreatments = [
  'Logo 保持原尺寸和完整形态，仅用喷涂换色形成清晰对比',
  'Logo 保持原尺寸和完整形态，增加一层克制的对比描边使品牌更显眼',
  'Logo 依原形等比放大约 15%，可从原位置延伸到其他外侧鞋帮区域并与强调色呼应',
  'Logo 依原形等比放大约 25% 作为外侧主视觉；允许被原鞋接缝或结构自然遮挡少量，但整体必须明确可识别',
  '原 Logo 较小时，可等比扩展到其他外侧允许区域；不变形、不替换、不主动删减，也不进入任何保护区',
  'Logo 用局部渐变或双色喷涂提升显眼度，完整形态、比例、方向和内容不变',
] as const;
const toeTreatments = [
  '鞋头前包边保持原样，鞋头鞋面用主色连接外侧主题，原结构不变',
  '鞋头前包边保持原样，鞋头鞋面增加一个独立的大图案作为第二视觉焦点',
  '鞋头鞋面延续主设计的新图案，前包边仅保留极少量边缘呼应',
  '鞋头鞋面使用主色到辅色的渐变，前包边作为高磨损留白区',
  '鞋头鞋面保留原色作为整体留白，前包边不设计',
] as const;
const developmentLog = [
  {
    version: 'V2.52', date: '2026-09-10', title: '五视图主稿映射与原图纠偏',
    items: [
      '俯视、45°、后跟和左内侧改为只映射已通过的左外侧主稿，不再把风格 DNA 当成新一轮独立创作要求',
      '整双鞋俯视图强制识别左右鞋与内外侧，将主稿已出现的外侧鞋帮、鞋头鞋面、外后跟和整条鞋带同步到所有真实可见部位',
      '整双鞋 45° 逐块判断左右鞋的外侧与内侧，右脚外侧按解剖方向镜像主稿，所有可见内侧主体继续使用对应原图',
      '左内侧明确写了无需生成时直接采用上传原图；鞋型核验失败会显示原因，并把偏移数据送入第二次自动纠正提示',
    ],
  },
  {
    version: 'V2.51', date: '2026-09-10', title: '设计保险箱与关闭断网恢复',
    items: [
      '每次上传、任务状态变化以及主图或五视图返回后，自动把设计稿、生成图片、五张原鞋和材质选择保存到浏览器持久存储',
      '保险箱按登录账号隔离；重新打开网页会恢复原来的设计名称、DNA、各角度图片、检查状态与上传原图',
      '浏览器关闭或断网时仍在等待的主图与角度会保留为可续跑任务，重新进入后明确标记并可点击“生成／继续”恢复',
      '页面关闭时额外触发一次保存，并申请浏览器持久存储，降低自动清理造成的丢失风险',
    ],
  },
  {
    version: 'V2.50', date: '2026-09-10', title: '浏览器直连生图与逐十五秒进度反馈',
    items: [
      'V2.49 上线实测确认 Sites 服务器执行仍会在约 125 秒结束，页面随后静默重试，导致等待很久却看不到反馈',
      '生成时优先由浏览器直接连接已配置的图片服务，绕开 Sites 服务器的 125 秒执行上限；服务未开放跨域时自动回退网站转发',
      '主图和五视图每 15 秒显示当前设计、角度、等待秒数和尝试次数；自动续跑与直连回退均给出明确状态',
      '提示词仍由站点按五张原图角色和完整生产规则生成，浏览器直连只改变传输路径，不改变设计规则与鞋型核验',
    ],
  },
  {
    version: 'V2.49', date: '2026-09-10', title: '慢速生图不断线与缺图自动续跑',
    items: [
      '根据正式站点日志定位：超过约 125 秒仍未返回首个响应体时，站点网关会返回 524，造成批次少图与五视图失败',
      '生图接口改为立即确认接收并每 15 秒反馈等待状态，允许中转站用 2–15 分钟完成图片后再返回结果',
      '临时网络错误、限流、服务错误及长耗时后返回的 400 会自动续跑一次，减少单张主图或单个角度缺失',
      '继续执行逐角度原图画布与鞋型核验；未降低鞋型、鞋底、摆位、角度或完整画幅的验收标准',
    ],
  },
  {
    version: 'V2.48', date: '2026-09-10', title: '五十一组风格参考提炼与 DNA 扩充',
    items: [
      '人工核对 51 组原鞋、设计成品与风格标注，提炼九组可复用的构图、配色和表面工艺 DNA',
      '新增高街、户外、硬核、幻彩、多巴胺、千禧、浪漫和繁花八种风格，风格池由 28 种扩展到 36 种',
      '每种有参考证据的风格新增具体主场、覆盖区域、边缘、密度与工艺说明，并进入独立风格强指令',
      '金银与电镀观感只转译为表面金属漆视觉；包绕线默认是表面路径，实体绑带继续执行四条件准入',
      '参考图中的鞋型、鞋底、裁片或保护区变化全部舍弃，只迁移可在原鞋上实现的视觉关系',
      '80 项逻辑测试、1–30 条批量队列、数据库迁移校验、类型检查和正式构建通过，并更新现有 Sites 站点',
    ],
  },
  {
    version: 'V2.47', date: '2026-09-10', title: '风格身份独立执行与批次多样性可核对',
    items: [
      '风格从长篇 DNA 中拆为独立最高创意指令，明确约束主形、覆盖区域、边缘语言、细节密度与工艺节奏；只换颜色判定失败',
      '五款批次五种不同风格，十款批次至少八种且当前分配十种；十款以上按七成以上不同风格受控重复',
      '每张设计图下方明确显示设计名称、设计风格与配色色系，生成时发送的身份可直接人工核对',
      '同批构图相似阈值收紧，并把自动重试从两次增加到三次，减少同一构图只改颜色的结果',
    ],
  },
  {
    version: 'V2.46', date: '2026-09-10', title: 'Tiffany 蓝正式进入配色 DNA',
    items: [
      '根据已取得的颜色使用许可，将 Tiffany 蓝作为明确颜色名称直接写入配色 DNA，不再改称珠宝盒蓝灵感',
      '黑底可用 Tiffany 蓝进行 Logo 完整描边、外侧鞋帮主路径、局部整片喷色或完整鞋带配色',
      '白底可用 Tiffany 蓝作为外侧主色，与冷银或原白建立清亮、高级的主辅关系',
      '颜色许可只用于配色；原鞋 Logo 继续保持原形、比例、方向与品牌身份，不增加 Tiffany 文字或商标',
      '80 项逻辑测试、1–30 条批量队列、类型检查和正式构建通过，并更新现有 Sites 站点',
    ],
  },
  {
    version: 'V2.45', date: '2026-09-09', title: '黑白底高级色系 DNA 与十款色彩分流',
    items: [
      '新增黑白底检测，并建立二十五组可制作的色系 DNA；黑底与白底分别使用对应色池，其他底色按色彩关系转译',
      '加入珠宝盒蓝描边、电光蓝、古金、黑红旧银、白底彩虹渐变、钴蓝亮橙、奶油酒红香槟金等高级配色',
      '五款和十款批次的色系 DNA 保证不重复，并分别约束面积比例、Logo 描边、渐变路径、工艺与光泽',
      '参考 DNA 的配色不再覆盖本款色系；只保留可用比例关系，并向当前审美风格和黑白底色系转译',
      '名称改为“审美风格｜色系 DNA｜独立名称”，便于直接核对风格、颜色和方案是否重复',
      '80 项逻辑测试、1–30 条批量队列、类型检查和正式构建通过，并更新现有 Sites 站点',
    ],
  },
  {
    version: 'V2.44', date: '2026-09-09', title: '28 种审美风格标签库',
    items: [
      '新增甜酷、甜美、废土、军旅、工装、山系、做旧、森系、复古油滑风、波西米亚风、朋克、暗黑、赛博、哥特等 28 种审美风格',
      '每种风格包含独立视觉语言、色域、工艺和禁止退化条件，不作为空名称或单纯换色标签',
      '每款同时分配审美风格与构图风格族；同批前 28 款审美风格不重复，并继续执行相似构图拒收',
      '乳腺癌主题按公益关怀方向表达，以抽象粉红丝带、希望和支持为核心，禁止病理图像、医疗承诺与戏谑表达',
      '78 项逻辑测试、1–30 条批量队列、类型检查和正式构建通过，并更新现有 Sites 站点',
    ],
  },
  {
    version: 'V2.43', date: '2026-09-09', title: '同批风格强制分流与相似构图拒收',
    items: [
      '修复同批随机参数独立抽取却可能落入相近高层风格的问题；五款任务现在先分配五个互不重复的风格身份',
      '新增整片色域、雾化喷涂、硬边模块、整片渐变、Logo 主场、做旧擦染、速度线带、负形留白、有机网络、工程分区、手势笔触和光学波纹十二类分流',
      '每款明确自己的必须特征与禁止退化方式，并收到同批其他款式的保留身份，禁止借用相同构图、覆盖区域、边缘和工艺节奏',
      '生成后新增去色改动区域检查；同一构图只换颜色会被判为相似并自动重试一次，不再只检查文件是否完全相同',
      '已核对线上 DNA 库；V2.36 因旧绑带规则被 V2.37 归档，V2.34–V2.36 其余有效规则由 V2.43 重新整合为启用中的全局规则',
      '76 项逻辑测试、1–30 条批量队列、类型检查和正式构建通过，并更新现有 Sites 站点',
    ],
  },
  {
    version: 'V2.42', date: '2026-09-09', title: '大胆整片喷涂与整体裁片设计',
    items: [
      '提高整片设计出现比例：多数新稿优先选择完整现有外侧裁片作为大面积主视觉，不再只做局部点缀',
      '新增整片主场、多裁片整体色域、连续整片喷绘、整片渐变和主辅整片对撞五类构图骨架',
      '允许适配材料使用大胆高覆盖喷色、整片改色和跨裁片连续色场，同时保留真实裁片、接缝、开孔和材质纹理',
      '设计库新增 V2.42 全局规则，现有与以后新增的 DNA 均接受整片设计方法；鞋型、鞋底、内侧、鞋舌、鞋口和 Logo 保护继续生效',
      '72 项逻辑测试、1–30 条批量队列、类型检查和正式构建通过，并更新现有 Sites 站点',
    ],
  },
  {
    version: 'V2.41', date: '2026-09-09', title: '五视图可直接重新生成',
    items: [
      '新增“重新生成所选角度”，无需填写返修要求；从对应角度原鞋和当前左外侧主设计重新出图',
      '一次可选择一个或多个衍生角度，只替换所选图片，未选角度和左外侧主设计保持不变',
      '左内侧仅在已有鞋头、鞋跟或合格绑带延续设计时允许重新生成；使用原图的左内侧继续保持原图',
      '重新生成后的角度恢复为待人工边界检查；俯视图临时失败仍自动重试一次并最长等待 15 分钟',
      '71 项逻辑测试、1–30 条批量队列、类型检查和正式构建通过，并更新现有 Sites 站点',
    ],
  },
  {
    version: 'V2.40', date: '2026-09-09', title: '鞋头鞋跟跨角度延续与俯视图恢复',
    items: [
      '左内侧继续禁止独立设计；主稿若设计鞋头鞋面或外后跟，只在左内侧真实可见的同一部位延续，其他内侧鞋帮保持上传原图',
      '主稿没有设计鞋头鞋面、外后跟且没有合格绑带时，左内侧直接使用上传原图，不额外调用生图',
      '兼容夜航切片等已经生成的 V2.39 设计：再次点击开始／继续时会识别旧 DNA 中的鞋头、后腰设计并补生成左内侧',
      '俯视图由最后一张提前到左内侧之后生成，临时失败会自动重试一次；15 分钟超时不会自动重复消耗等待时间',
      '俯视图严格使用上传的整双鞋俯视原图，只延续真实可见的外侧、鞋头鞋面和外后跟设计，保持鞋数、方向、间距、鞋舌与鞋带',
      '70 项逻辑测试、1–30 条批量队列、类型检查和正式构建通过，并更新现有 Sites 站点',
    ],
  },
  {
    version: 'V2.39', date: '2026-09-09', title: '整体鞋帮设计骨架与跨部位呼应',
    items: [
      '降低纯配色方案出现比例；即使选择克制配色，也必须改变色域边界、面积层级和工艺节奏',
      '每款随机选择独立的整体鞋帮设计骨架，先建立一个主视觉，再在至少两个不同部位形成统一的次级呼应',
      '新增外侧框架、大面积主形、连续视觉带、技术分区、材质层级、负形切入、Logo 中心和前后平衡八类整体方法',
      '生成规则明确禁止逐裁片平涂换色后结束，必须呈现遮罩留白、沿缝轮廓、密度变化、统一笔触或材质反光关系之一',
      '继续锁定原鞋楦、鞋底、裁片、接缝、开孔、材质、内侧、鞋舌、鞋口与 Logo，不用新增物理结构冒充设计变化',
      '69 项逻辑测试、1–30 条批量队列、类型检查和正式构建通过，并更新现有 Sites 站点',
    ],
  },
  {
    version: 'V2.38', date: '2026-09-09', title: '慢速生图延长等待与状态反馈',
    items: [
      '中转站单张生图等待上限延长到 15 分钟，适配接近 3 分钟及更慢的图片模型',
      '浏览器等待上限同步延长到 16 分钟，保证服务器仍有时间返回图片或明确错误',
      '主图与五视角生成中明确提示慢速模型可能需要 3–15 分钟，并提醒保持页面打开',
      '批量任务仍按完成顺序更新；单张慢图不会被提前判定失败，返回后自动进入下一张',
      '67 项逻辑测试、1–30 条批量队列、类型检查和正式构建通过，并更新现有 Sites 站点',
    ],
  },
  {
    version: 'V2.37', date: '2026-09-09', title: '绑带多条件准入与前掌包绕',
    items: [
      '绑带取消普通随机使用；只有照片同时确认高帮、厚底和鞋底大纹路时才进入候选',
      '候选鞋还必须从五视角确认鞋底前半部存在可嵌入绑带的连续凹槽，任一条件不明确就不加绑带',
      '绑带必须包绕鞋整体前半部分并嵌入鞋底凹槽，不能悬空经过接地区，以减少落地磨损',
      '使用绑带时，左内侧只生成这条功能绑带，内侧原鞋颜色、图案、材质与结构保持上传原图',
      'DNA 库启用 V2.37 全局规则并停用 V2.36 旧绑带规则，避免历史 DNA 放宽准入条件',
      '65 项逻辑测试、1–30 条批量队列、类型检查和正式构建通过，并更新现有 Sites 站点',
    ],
  },
  {
    version: 'V2.36', date: '2026-09-09', title: '外侧鞋帮、绑带、Logo 与鞋头 DNA',
    items: [
      '主要设计区域统一为左右外侧及外侧鞋帮；左右内侧不设计，左内侧成品直接使用上传原图',
      '允许在不改变鞋楦、鞋底和整体轮廓的前提下增加受控绑带风格，绑带不得进入内侧、鞋舌、鞋口、鞋内或鞋底',
      'Logo 可依原样等比放大并扩展到其他外侧允许区域；鞋体结构可自然遮挡少量，但整体必须明确可识别且不能主动删减或变形',
      '鞋头前包边作为高磨损保护区减少设计；鞋头鞋面可增加独立大图案，或使用与主设计延续的新图案',
      '新增全局 DNA 规则迁移，使历史成品 DNA、已解构照片 DNA 和以后新增的 DNA 共同遵守本版边界',
      '64 项逻辑测试、1–30 条批量队列、类型检查和正式构建通过，并更新现有 Sites 站点',
    ],
  },
  {
    version: 'V2.35', date: '2026-09-09', title: 'Logo 完整性与品牌主视觉',
    items: [
      'Logo 轮廓、比例、字形、方向和全部构成设为绝对保留，禁止删除、裁切、拆解、替换或变形',
      '允许通过喷涂换色、对比描边、Logo 内渐变和背景色差提升品牌显眼度',
      '新增 Logo 放大主视觉策略：小 Logo 可围绕原中心等比放大到外侧允许区域内的最大完整尺寸',
      '随机设计会在参考 Logo 关系与新 Logo 策略之间变化，使部分款式以品牌识别为视觉重点',
      '放大 Logo 不能跨入内侧、鞋舌、鞋口、鞋内或鞋底等保护区，也不能遮挡鞋体结构',
    ],
  },
  {
    version: 'V2.34', date: '2026-09-09', title: '外侧鞋帮设计语言扩展',
    items: [
      '允许在左右外侧前掌、中腰、后腰和外侧鞋眼片等现有鞋帮表面增加更明显的设计',
      '新增沿裁片描边、遮罩留白、局部渐变、颗粒飞溅、干刷和擦染等鞋帮处理方式',
      '每款随机选择一项外侧鞋帮构图策略，并与已有工艺 DNA、配色和材质规则共同生成',
      '所有处理仍是原位表面改色或绘制，不得增加裁片、开孔、绑带、填充或改变鞋型结构',
      '继续保护内侧、鞋舌、鞋口、鞋内和鞋底；鞋头与外后跟只承担同一设计的必要衔接',
    ],
  },
  {
    version: 'V2.33', date: '2026-09-09', title: '外侧限定与五视图鞋型锁定',
    items: [
      '设计范围固定为左右外侧；左内侧成品继续直接使用上传原图，内侧主体不进入模型设计',
      '鞋头与外后跟只允许延续同一外侧设计以保持完整性，不得新增独立图案或改变结构',
      '五视图继续固定为左外侧、左内侧、双脚后跟、整双鞋45°和整双鞋俯视，并逐张使用对应上传照片作为画布',
      '新增像素配准提示与生成后轮廓核验，检测鞋型、摆位、画幅或长宽比例变化；不合格结果自动再生成一次，连续失败则拒收',
      '俯视图额外锁定两鞋长度、宽度、鞋头方向、旋转、间距、鞋口、鞋带路径和左右差异',
    ],
  },
  {
    version: 'V2.32', date: '2026-09-09', title: '照片视觉工艺 DNA 重提炼',
    items: [
      '重新读取已上传成品照片，按鞋部位计算软硬边、局部斑驳、颗粒变化和方向差异，不再只从颜色推测工艺',
      '新增柔边渐变／晕染、硬边遮罩、做旧擦染／斑驳、喷点／飞溅和方向性干刷／笔触五类视觉工艺候选',
      '原鞋＋成品模式会扣除原鞋本身纹理，只把成品新增或增强的表面效果作为可复用工艺线索',
      '生成时若照片DNA检出特殊工艺，会在材料与保护边界允许的部位至少转译一种，拒绝只换纯色',
      '随机工艺库增加色雾渐变、颗粒密度渐变、海绵拍染、干擦做旧和多种遮罩留白手段',
      '已有V1/V2照片分析会自动升级为V3工艺DNA，无需重新上传照片',
      '59项逻辑测试、1–30条批量队列、类型检查和正式构建通过；静态检查仍为既有问题',
    ],
  },
  {
    version: 'V2.31', date: '2026-09-09', title: '鞋型、部位与工艺 DNA',
    items: [
      '照片解构从整体配色扩展为鞋型轮廓，以及鞋头、前掌外侧、中腰／Logo 区、后腰外侧、外后跟和鞋底候选区六个部位',
      '原鞋＋成品会逐部位比较主色、面积、对比和线条密度，并为每个部位形成工艺候选与新鞋转译规则',
      '每次生成先读取当前上传原鞋的轮廓和可见部位，再选择、变异或舍弃历史成品因素，避免把不同鞋型生硬套用',
      '每款只选1–3项适配的历史因素，并增加至少一个库外的新构图、节奏、笔触、留白或配色关系',
      '已有V1照片分析在管理员刷新后自动升级为V2部位DNA，无需重新上传照片',
      '58项逻辑测试、1–30条批量队列、类型检查和正式构建通过；静态检查仍为既有问题',
    ],
  },
  {
    version: 'V2.30', date: '2026-09-08', title: '项目内照片解构与 DNA 更新',
    items: [
      '设计库直接读取项目已保存的照片，在网页内提取主辅色、比例、明暗、饱和度和对比结构',
      '项目接口根据照片结构生成完整 DNA，并与参考库启用状态一次写入；不读取或调用中转站',
      '已有待采用照片无需重传，管理员刷新网页后自动顺序解构并逐条更新 DNA 库，也可手动重试',
      '补充项目内解构、失败重试、旧照片复用和中转站隔离回归测试',
      '57项逻辑测试、1–30条批量队列、类型检查和正式构建通过；静态检查仍为既有问题',
    ],
  },
  {
    version: 'V2.29', date: '2026-09-08', title: '左外侧主设计与左内侧五视角',
    items: [
      '五张上传与五张成品统一为左外侧、左内侧、双脚后跟、整双鞋45°和整双鞋俯视，移除右外侧单图',
      '生成主设计稿严格使用左外侧原图；左内侧直接保留上传原图，不调用模型、不复制外侧图案或改色',
      '修改区提供明确的重新生成按钮；恢复鞋舌与鞋口边缘可直接生成修复稿，并锁定其他设计不变',
      '线上确认原有中转站看图模型持续返回503，照片和待采用记录完整保留；V2.30 已改为项目内解构',
    ],
  },
  {
    version: 'V2.28', date: '2026-09-07', title: '修复正式环境解构请求',
    items: [
      '根据线上失败记录定位到边缘运行环境不支持解构请求使用 redirect:error',
      '改用正式环境支持的安全重定向模式，照片分析请求现在可以实际发送到中转站',
      '失败照片继续保留，可直接重新执行全部待采用任务',
    ],
  },
  {
    version: 'V2.27', date: '2026-09-07', title: '上传即入库并自动解构',
    items: [
      '图片上传后直接进入鞋类设计趋势参考库，系统自动选择看图模型并开始解构',
      '移除照片解构模型的手工配置，已有待采用照片可直接批量重试并更新 DNA 库',
      '仅需保存中转站地址和 Key；照片、失败记录和重试能力继续保留',
    ],
  },
  {
    version: 'V2.26', date: '2026-09-07', title: '中转站配置可见校验',
    items: [
      '修复设置未保存却显示“已启用”的误导状态，直接在设置窗口提示缺少或无效字段',
      '管理员保存时必须填写 HTTPS 地址、Key、图片模型和支持看图的照片解构模型',
      '配置不完整时不再把待采用照片改成失败，补齐设置后可直接继续批量解构',
      '60 项逻辑测试、30 款队列、类型检查和正式构建通过；静态检查保持 86 项既有错误',
    ],
  },
  {
    version: 'V2.25', date: '2026-09-07', title: '批量完成待采用照片 DNA',
    items: [
      '设计库新增“一次解构全部待采用”，按顺序处理未完成照片并实时显示进度',
      '批量任务遇到缺少中转站照片模型配置时立即停止，避免 30 条记录重复失败',
      '每条完整结构写入成功后立即启用并更新 DNA 库，失败照片继续保留以便重试',
      '线上核对 32 组照片：2 组已完成、30 组待采用；60 项测试、30 款队列、类型检查与正式构建通过，静态检查仍为 86 项既有错误',
    ],
  },
  {
    version: 'V2.24', date: '2026-09-07', title: '照片自动解构并更新跨品类 DNA',
    items: [
      '单组灵感图支持汽车、服装、包袋、运动、艺术、游戏视觉和鞋类等来源，不再错误限定为鞋类成品',
      '照片上传后自动生成颜色比例与 HEX、来源类别、表达、意义、转译、制作和证据等完整 Design DNA 结构',
      '完整结构与照片分析结果一次写入并立即启用；结构不完整时保留照片、拒绝污染 DNA 库并支持重试',
      '60 项逻辑测试、1–30 款队列检查、类型检查与正式构建通过；静态检查保持 86 项既有错误，无新增；由 V2.25 一并发布',
    ],
  },
  {
    version: 'V2.23', date: '2026-09-07', title: '设计导出防覆盖与换机接续',
    items: [
      '全部草稿导出时，同名及清理后重名的设计自动编号，每款图片独立保留',
      '选择本地保存位置时避开已有同名文件和文件夹，并兼容 Windows 保留名称',
      '同步项目上下文中的右外侧成品定义，保留旧稿角度名称和人工边界检查',
      '59 项测试、1–30 款队列检查、类型检查与正式构建通过；静态检查仍有 86 项既有错误，无新增；尚未发布，未调用付费真实生图',
    ],
  },
  {
    version: 'V2.22', date: '2026-09-05', title: '设计稿修改分支与鞋口硬锁定',
    items: [
      '右侧增加“修改当前设计稿”：结合当前主图、五张原鞋和修改意见生成一张新的独立设计稿，旧稿完整保留',
      '整片鞋舌、鞋舌标签与边缘、鞋口包边/滚边及靠近内里的上沿列为硬锁定区，禁止改色、喷色、图形覆盖或主题色渗入',
      '新修改稿重新进入五角度生成流程，并将全部角度的边界检查重置为待人工确认',
      '54 项逻辑测试、类型检查与正式构建通过，覆盖设计稿分支、图片角色、锁定区提示与原有五角度返修；未调用付费真实生图，实际边界效果仍需人工检查',
    ],
  },
  {
    version: 'V2.21', date: '2026-09-05', title: '原图画布与人工边界检查',
    items: [
      '五成品对应五原图：左外侧、右外侧、后跟、45°与俯视；旧稿内侧不静默重标，仍可查看和导出',
      '派生角度以目标原鞋为第一画布，返修以当前图为第一画布、目标原鞋紧随；主稿仅参考设计状态，旧协议拒绝发送',
      '麂皮禁止整体改色，仅小面积低覆盖薄喷或局部笔绘并保留绒面；显色、附着、耐折与绒面恢复待实物试样',
      '逐角度人工标记边界，五张全部合格才可完整交付；生成或返修后重置检查，提供恢复锁定区预设',
      '51 项测试通过；没有像素遮罩或自动视觉验收，真实模型与保护区域成图效果尚待人工实测',
    ],
  },
  {
    version: 'V2.20',
    date: '2026-09-05',
    title: '批量上传与中文设计方向菜单',
    items: [
      '原鞋支持一次选择五张，按明确角度文件名分配；无法识别时按文件列表顺序放入并提示核对，保留单张删除和替换',
      '上传区改为紧凑缩略图列表，显示角度、文件名与上传反馈；整组处理失败保留原组，避免新旧鞋照片混用',
      '设计方向菜单全部显示中文，使用不透明底色、清晰选中态、受限滚动高度和靠近控件的稳定展开位置',
      '保留五视角协议、设计库和制作规则；49 项逻辑测试与类型检查通过，覆盖角度分配、菜单中文及既有功能；未调用付费生图，页面实际操作效果待使用者核对',
    ],
  },
  {
    version: 'V2.19', date: '2026-09-05', title: '制作边界优先',
    items: [
      '原鞋保护与喷涂、绘画制作路径先于审美；所有风险等级排除明确超能力工艺，未知条件保持待评估',
      '每款记录遮罩、曲面接缝、图形尺度、左右复现、工序和返工风险，随设计指令与入库摘要保留',
      '候选标为待制作评估 / 试样；颜料适配、附着及耐折未验证时不得判为可投产；制作预案为文字规则推导，不替代实物评估',
      '42 项测试及类型检查通过；保留原库和五视角协议；真实模型、遮挡区域与实际制作效果仍需人工检查',
    ],
  },
  {
    version: 'V2.18',
    date: '2026-09-05',
    title: '跨品类设计 DNA 与生成方向',
    items: [
      '在原素材库兼容增加跨品类 DNA，保留照片自动解构、旧资料与既有图片',
      '29 条 DNA 包含 27 条新增与 2 条原资料增强，支持别名、来源、层级与关键词筛选',
      '配色比例、表达、Logo 与情绪实际进入生成；新增方向控件及 30 款选项，保留 10/20 款',
      '按情绪、配色语言、风险与趋势偏好选择参考，允许跨品类表达组合及有界颜色比例变异，保存每款来源与比例',
      '统一鞋头可参与整体配色，保留原鞋结构及多角度约束；未实现区域地图、自动视觉审稿和销售反馈学习',
      '原鞋第二图为右外侧，成品第二图为推导左内侧；分离角度角色、固定每款原鞋依据，45°与俯视保留原摆位，内侧主体不设计，鞋头鞋跟仅延续主稿；旧角度不静默重标，实际图像待人工检查',
      '40 项行为测试与类型检查通过，设计库搜索、筛选和详情已本地验证；真实看图模型与五视角图像效果尚待联调及人工检查',
    ],
  },
  {
    version: 'V2.17',
    date: '2026-09-05',
    title: '照片自动解构与实时 DNA 入库',
    items: [
      '上传原鞋＋成品或仅成品后自动调用中转站看图模型，分析成功即保存并启用设计 DNA',
      '新增解构报告和参考照片查看，包含设计边界、配色比例、构图、工艺、可复用模式与不确定项',
      '失败保留照片并提供重试；历史待解构记录无需重传，可直接自动解构',
      '每个新设计批次先读取最新库，解构边界和模式进入设计指令；其他页面定时同步库状态',
      '中转站设置增加照片解构模型，沿用已有地址和 Key；需中转站开通图片输入与文字分析能力',
      '已通过上传、启用、重试、超时、重复请求及权限的模拟联调；真实模型开通后需验证其照片识别效果',
    ],
  },
  {
    version: 'V2.16',
    date: '2026-09-04',
    title: '非强制符号、意义价值与受众分层',
    items: [
      '设计主题分为纯配色与材质、色彩情绪、克制层次、文化叙事、意义符号和故事化手绘，符号不再是每款必选项',
      '无符号主题明确禁止数字、文字与图腾，只用配色比例、喷色、材质边界和留白完成设计',
      '使用符号时必须建立“文化来源＋风格体系＋原创符号＋意义价值”的完整关系，禁止无意义贴图',
      '在情绪价值之外增加成长、探索、自信、平衡、归属、突破、真实与新生等意义价值',
      '增加学生、年轻女性、年轻男性、年轻白领、品质客群和创意表达客群定位，覆盖 16–40 岁中产及以上定制受众',
      '系统新增设计库条目只在缺失时补入，不再覆盖管理员后续修改、停用或调整过的内容',
    ],
  },
  {
    version: 'V2.15',
    date: '2026-09-04',
    title: '连续照片入库与文化符号扩展',
    items: [
      '修复原鞋＋设计成品上传成功后，同一批或同名照片无法再次触发选择的问题',
      '每组照片保存后自动清空文件选择，可在左侧连续上传下一组而无需刷新页面',
      '设计库待解构照片增加明确的“填写解构结果并更新”入口，保存时直接启用分析后的 DNA',
      '符号体系扩展为宇宙、自然、植物、音乐、城市、运动、科技、手工、东方抽象、情绪与节庆等方向',
      '数字与字母降为低频可选类别，未明确选择图形编码主题时禁止模型自行添加号码、日期或型号文字',
    ],
  },
  {
    version: 'V2.14',
    date: '2026-09-04',
    title: '首次管理员注册修复',
    items: [
      '修复线上密码加密迭代次数超过运行平台上限，导致首次管理员注册接口中断的问题',
      '密码加密参数调整为平台支持的最高迭代次数，管理员账号可正常建立并登录',
      '登录与注册接口即使遇到空响应，也会显示明确失败提示，不再出现 JSON 解析错误',
      '失败发生在账号写入之前，不会产生残缺管理员记录，可直接重新提交注册',
    ],
  },
  {
    version: 'V2.13',
    date: '2026-09-04',
    title: '内部账号、邀请码与用户管理',
    items: [
      '在网站外层身份验证之后增加内部登录页，使用独立登录名和密码区分不同使用者',
      '首次访问由主管理员建立 xzxq1 账号并自行设置密码，登录状态可保留 30 天',
      '管理员可以生成一次性邀请码，新用户凭邀请码自行设定登录名、显示名称和密码',
      '增加内部用户管理，可查看账号、区分管理员与普通设计师、停用账号并重置密码',
      '生成、设计库和图片接口统一校验内部账号，普通设计师不能绕过页面访问管理员功能',
    ],
  },
  {
    version: 'V2.12',
    date: '2026-09-04',
    title: '多账户角色权限与任务隔离',
    items: [
      '接入网站登录身份，支持 2 个主管理员账号与 8 个普通设计账号并行使用',
      '主管理员拥有设计库实时更新、照片入库、条目修改删除和材质库维护权限',
      '普通设计账号仅显示上传、生成、暂停、修改、查看和下载工作区',
      '设计库写入、状态修改、照片入库、素材上传与删除全部增加后台管理员校验',
      '每个浏览器登录会话独立维护上传照片、设计队列、返修选择和下载任务，互不覆盖',
    ],
  },
  {
    version: 'V2.11',
    date: '2026-09-04',
    title: '五角度槽位锁定与风格体系扩展',
    items: [
      '五张原鞋照片改为逐角度独立上传槽位，不再依赖文件选择顺序，杜绝俯视与 45°互换',
      '输入与成品顺序统一为左外侧、左内侧、双脚后跟、整双鞋 45°、整双鞋俯视并一一映射',
      '左内侧完整保留原鞋外观，只允许同步整条鞋带颜色；外侧设计不得复制到内侧',
      '鞋带允许配合主题改色，但必须从鞋孔交叉段到鞋带末端整体连续一致',
      '建立 20 种独立风格体系，风格差异由构图、笔触、密度、节奏和情绪决定，不以换色代替换风格',
      '五角度生成继续锁定各自上传原图的鞋数、方向、构图、材料和白色背景',
    ],
  },
  {
    version: 'V2.10',
    date: '2026-09-04',
    title: '批量队列修正、材质推荐与鞋头耐磨保护',
    items: [
      '修复 PNG 仅按长度和首尾片段判断重复导致正常设计稿被误判并重新提交的问题',
      '改用整张图片 SHA-256 精确指纹，并把重复结果的自动重试限制为一次',
      '区分等待队列和已发送中转站状态，批次结束显示完成数量，残留任务自动转为可重试',
      '验证 5、10、15、20 款双并发任务全部领取、无遗漏、无重复和无队列残留',
      '上传五张原鞋图后自动分析表面纹理并推荐材质，设计师仍可手动增减',
      '鞋头正面、前包边和中央上方设为耐磨保护区；只允许外侧边缘窄幅延续配色',
    ],
  },
  {
    version: 'V2.9',
    date: '2026-09-04',
    title: '左侧设计库实时更新',
    items: [
      '在网站左侧固定增加设计库实时更新对话窗口，不需要离开当前设计工作区',
      '支持直接输入设计要求或硬规则，提交后立即启用并同步到线上设计库',
      '所有已启用的实时规则都会写入下一批每款 Design DNA，不再随机漏用',
      '支持原鞋加设计成品、仅设计成品两种照片上传方式，照片实时进入待解构区',
      '提交后自动刷新设计库数量和状态，照片未经确认不会直接污染正式生成规则',
    ],
  },
  {
    version: 'V2.8',
    date: '2026-09-04',
    title: '生成任务防卡死与单稿重试',
    items: [
      '修复中转站或上游请求无响应时，单张设计图永久停留在生成中的问题',
      '每个生图请求增加独立任务编号，线上日志可判断请求是否发出、完成、失败或超时',
      '中转站等待超过 12 分钟自动结束并显示明确原因，不再无限占用任务队列',
      '失败的设计稿可直接点击重试，只重新生成该稿，不影响其他已完成任务',
      '中转站返回非标准错误页面时显示 HTTP 状态，方便继续定位线路问题',
    ],
  },
  {
    version: 'V2.7',
    date: '2026-09-04',
    title: '照片解构入库',
    items: [
      '设计库新增照片解构入库入口，提供标准入库和快速入库两种模式',
      '标准模式支持原鞋与设计成品各 1 至 5 张，推荐上传同角度五角度完整组',
      '快速模式允许仅上传设计成品，并标记为视觉参考，不能作为准确生产边界',
      '上传照片保存到线上素材库，元数据先进入待解构和待采用状态，不立即参与生成',
      '删除待解构条目时同步清理对应的原鞋图和设计成品图',
    ],
  },
  {
    version: 'V2.6',
    date: '2026-09-04',
    title: '三页面工作流与可维护材质库',
    items: [
      '把材质选项、设计稿和五角度成品从页签改为三个独立工作页面，并增加清晰的上一步、下一步导航',
      '材质选择页面增加鞋类材质说明，可新增自定义材质或删除不需要的材质，修改保存在当前浏览器设备',
      '设计稿页面每款只展示一张左外侧主图，继续保持桌面端一行三款供快速选择',
      '五角度成品页面按当前设计稿集中展示五张图片，并支持悬停放大和点击全屏检查',
      '提高页面标题、正文、按钮、状态和表单字号，改善长时间设计工作的可读性',
    ],
  },
  {
    version: 'V2.5',
    date: '2026-09-03',
    title: '材质驱动生成与中央分页工作台',
    items: [
      '依据八大鞋面材质体系新增可多选材质面板，流程调整为上传照片、选择材质、开始生成',
      '材质选择写入每款 Design DNA，并按网布、针织、织物、合成革、天然皮革、薄膜 TPU、橡胶和复合鞋面分别制定设计策略',
      '中间工作区调整为材质选项、设计稿、五角度成品三个页签，桌面端设计稿固定每行三款',
      '五角度成品从右侧移动到中央页签，可点击放大、选择返修角度和单张下载',
      '右侧只保留设计名称、返修角度、修改要求和提交操作',
    ],
  },
  {
    version: 'V2.4',
    date: '2026-09-03',
    title: '单款控制与全部图片归档',
    items: [
      '每张设计主图下方新增单款开始、暂停和删除控制，单款状态互不影响',
      '顶部增加开始全部、暂停全部、结束全部和删除全部，统一管理当前批次',
      '新增一键下载全部已生成图片，并优先弹出本地保存位置选择',
      '全部下载按设计名称建立独立文件夹，图片统一命名为设计名称加视角位置',
      '浏览器不支持目录选择时自动下载保持相同文件夹结构的 ZIP 压缩包',
    ],
  },
  {
    version: 'V2.3',
    date: '2026-09-03',
    title: '设计任务控制与网面保护',
    items: [
      '上传完成后由设计师点击开始设计，不再自动启动生成任务',
      '新增暂停、继续和结束控制；暂停后已发出的单张任务完成，其余队列停止等待',
      '中间每款设计稿可独立删除，删除不会打断其他设计稿的生成进度',
      '设计库新增网面保护硬规则：网布与飞织保持原色，禁止整面喷色或大面积覆盖',
    ],
  },
  {
    version: 'V2.2',
    date: '2026-09-03',
    title: '对话照片自动解构入库',
    items: [
      '指定“鞋类设计趋势参考库”对话作为设计参考照片投递入口',
      '每日工作任务识别对话中的新照片并解构配色、情绪、构图、工艺、文化元素和材质适配',
      '分析结果连同原参考图自动上传网页设计库，并统一以待采用状态保存',
      '网页设计库明确展示照片入口和自动同步方式，设计师启用后才参与生成',
    ],
  },
  {
    version: 'V2.1',
    date: '2026-09-03',
    title: '人工审稿与独立每日趋势任务',
    items: [
      '移除视觉模型自动审稿与自动纠错，不再要求中转站支持图片理解或 chat/completions',
      '五张设计图继续支持点击放大，由设计师在同一工作台中人工检查',
      '中转站只负责图片设计和返修，设置中移除趋势/视觉审稿模型',
      '每日趋势更新移出网站生成链路，改为独立工作任务研究、整理并上传到网页设计库',
      '趋势资料先以待采用状态进入设计库，设计师启用后才参与鞋款随机生成',
    ],
  },
  {
    version: 'V2.0',
    date: '2026-09-03',
    title: '五视角一致性与原位返修',
    items: [
      '右外侧明确锁定为真实右鞋外侧/小脚趾侧，禁止把右内侧或另一只左鞋当作右外侧',
      '左右外侧强制共享同一设计状态，颜色比例、边界、符号、Logo 和材质表现做真实双侧镜像映射',
      '45°固定输出一双共两只鞋：右鞋外侧设计与左鞋内侧原貌同时可见',
      '五个结果分别以对应上传原图为底图，只增加允许的设计元素并保持原鞋、材质、构图与纯白背景',
      '返修改为右侧原位输入，不打开新窗口；结合原图和其他角度，仅替换所选角度',
      '五张图片均增加点击放大与视觉模型内部审稿状态，发现硬规则问题会自动纠正一次',
    ],
  },
  {
    version: 'V1.9',
    date: '2026-09-03',
    title: '可管理设计库与每日趋势引擎',
    items: [
      '网页顶部新增“设计库”入口，在侧边工作区中新增、编辑、启用、停用和删除设计 DNA',
      '设计库结构化保存情绪、配色、构图、工艺、文化元素、适用材质、风险、趋势分和来源',
      '参考图片保存至线上素材存储，设计库数据跨刷新和浏览器长期保留',
      '每日首次打开自动读取官方趋势来源，经文本模型解构后进入待采用区，人工启用后参与设计',
      '随机设计引擎自动抽取已启用的趋势、文化、材质和历史 DNA 作为灵感来源',
      '已生成设计可连同主图一键沉淀为历史 DNA，供其他鞋款重新映射',
    ],
  },
  {
    version: 'V1.8',
    date: '2026-09-03',
    title: '左右鞋方向与镜像映射修正',
    items: [
      '五角度前两项明确为左外侧、右外侧',
      '左外侧母版固定建立在上传的左鞋外侧原图上',
      '右外侧必须使用上传的右鞋外侧原图建立真实右脚，禁止重复输出左鞋',
      '同一主题在左右外侧做物理镜像映射，但鞋体方向、左右鞋楦和 Logo 朝向以各自原图为准',
    ],
  },
  {
    version: 'V1.7',
    date: '2026-09-03',
    title: '随机创作与操作修正',
    items: [
      '右侧新增清晰的“指定返修角度”多选菜单：内侧、外侧、45°、俯视、后跟',
      '中转站配置改为记住当前浏览器设备，下次打开自动连接',
      '缩小并约束设计数量下拉菜单，避免弹层超出选取范围',
      '移除固定主题轮换，改为每稿独立随机 DNA、唯一创意码、旧稿避重和重复结果自动重试',
    ],
  },
  {
    version: 'V1.6',
    date: '2026-09-03',
    title: '行走星球设计工作台升级',
    items: [
      '品牌更换为行走星球 Logo，缩小左侧上传区域并放大白底设计主图',
      '生成数量改为 1、3、5、10、15、20 下拉选择，重新设计沿用当前数量',
      '强化外侧设计、内侧保护、鞋舌与内里原色、纯白背景硬规则',
      '支持多角度指定返修、独立命名和按设计名称下载完整文件夹',
    ],
  },
  {
    version: 'V1.5',
    date: '2026-09-03',
    title: '开发日志随时调出',
    items: [
      '顶部增加“开发日志”常驻入口',
      '固定每次网站更新必须同步追加版本记录',
    ],
  },
  {
    version: 'V1.4',
    date: '2026-09-03',
    title: '网站内配置中转站',
    items: [
      '增加 Base URL、API Key、图片模型配置窗口',
      'API Key 仅在当前浏览器会话保存',
      '网站后端代理转发生成请求',
    ],
  },
  {
    version: 'V1.3',
    date: '2026-09-03',
    title: 'OpenAI 兼容中转模式',
    items: [
      '支持自定义 OPENAI_BASE_URL、API Key 和图片模型',
      '兼容 /v1 与完整 /images/edits 地址',
    ],
  },
  {
    version: 'V1.2',
    date: '2026-09-03',
    title: '接入真实图片生成',
    items: [
      '上传五张原鞋照片后自动生成主题主图',
      '设计母版驱动五视角生成和局部修改',
    ],
  },
  {
    version: 'V1.1',
    date: '2026-09-03',
    title: '三栏鞋款设计工作台',
    items: [
      '左侧五视角上传、中间设计墙、右侧全套与修改',
      '设计稿持续保留并支持下载',
    ],
  },
  {
    version: 'V1.0',
    date: '2026-09-03',
    title: '鞋类定制工作流原型',
    items: ['建立原鞋保护、材质表现和设计 DNA 基础规则'],
  },
] as Array<{ version: string; date: string; title: string; items: string[] }>;

function randomIndex(length: number) {
  const value = new Uint32Array(1);
  crypto.getRandomValues(value);
  return value[0] % length;
}
function randomPick<T>(items: readonly T[]) {
  return items[randomIndex(items.length)];
}
function creativeNonce() {
  return `${Date.now().toString(36)}-${crypto.randomUUID()}`;
}
function draftStyleDirective(draft: Draft) {
  return draft.styleDirective || `设计风格：${draft.designStyle || draft.diversityKey || draft.name}。风格必须通过构图、形状语言、密度、边缘和工艺清楚呈现；只换颜色不算完成。`;
}
function draftSeed(
  index: number,
  batch: number,
  used: Set<string>,
  library: LibraryEntry[],
  selectedMaterials: string[],
  materialCatalog: MaterialSystem[],
  liveRules: LibraryEntry[],
  direction: DesignDirection = defaultDirection,
  targetStructure?: PhotoGroupSignal,
  diversityFamily?: DesignDiversityFamily,
  styleTheme?: DesignStyleTheme,
  colorDna?: ColorDna,
  baseTone: ShoeBaseTone = 'other',
): Draft {
  let fingerprint = '',
    name = '',
    dna = '';
  let savedDna: LibraryEntry['designDna'];
  let productionPlan: ProductionPlan | undefined;
  let sourceDnaIds: string[] = [];
  let diversityKey = '';
  let designStyle = '';
  let designPalette = '';
  let styleDirective = '';
  do {
    const family = diversityFamily || buildBatchDiversityPlan(1, randomIndex)[0];
    const theme = styleTheme || buildBatchStylePlan(1, randomIndex)[0];
    const referenceStyleDna = styleReferenceDna(theme?.name || '');
    const color = colorDna || buildBatchColorPlan(theme ? [theme] : [], baseTone, randomIndex)[0];
    const styleSystem = `${theme?.name || '自由风格'}：${theme?.visualLanguage || styleSystems[(index + batch * 7) % styleSystems.length]}；构图分流：${family?.style || styleSystems[(index + batch * 7) % styleSystems.length]}`,
      palette = randomPick(palettes),
      composition = randomPick(compositions),
      techniqueA = randomPick(techniques),
      wholePanelMode = family?.wholePanel ?? randomIndex(5) < 3,
      outerUpperTreatment = randomPick(wholePanelMode ? wholePanelUpperTreatments : outerUpperTreatments),
      holisticUpperSystem = randomPick(wholePanelMode ? wholePanelUpperSystems : holisticUpperSystems);
    const strapFilter = strapPhotoPrefilter(targetStructure);
    const strapTreatment = strapFilter.eligible && randomIndex(4) === 0
      ? `${randomPick(strapTreatments)}；${strapFilter.note}；模型检查不到连续嵌入凹槽时必须取消绑带`
      : `本款不增加绑带；${strapFilter.note}`;
    const innerViewRule = strapTreatment.startsWith('本款不增加绑带')
      ? '左右内侧主体不设计；左内侧仅按“左内侧可见延续”处理鞋头鞋面或外后跟，其余区域直接使用上传原图'
      : '左右内侧主体不设计；左内侧只生成包绕前掌的同一条功能绑带及“左内侧可见延续”指定的鞋头鞋面或外后跟，其他颜色、图案、材质和结构保持上传原图';
    let techniqueB = randomPick(techniques);
    while (techniqueB === techniqueA) techniqueB = randomPick(techniques);
    const conceptMode = direction.graphic === '自动' ? randomPick(conceptModes)
        : direction.graphic === '无图形' ? conceptModes[0]
        : { name: direction.graphic, useSymbol: true, brief: '只用所选原创图形语言辅助配色，不复制IP，图形不能拯救失败配色' },
      symbolFamily = conceptMode.useSymbol ? randomPick(symbolFamilies) : undefined,
      symbol = symbolFamily ? randomPick(symbolFamily.motifs) : '无符号',
      meaning = symbolFamily ? randomPick(symbolFamily.meanings) : randomPick(valueThemes),
      audience = randomPick(audienceProfiles),
      energy = randomPick(energies),
      distribution = randomPick(distributions),
      logo = randomPick(logoTreatments),
      toe = randomPick(toeTreatments);
    const toeDesigned = !toe.includes('保留原色作为整体留白');
    const heelDesigned = /后腰|外后跟|前后平衡/.test(holisticUpperSystem);
    const leftInnerContinuity = toeDesigned || heelDesigned
      ? `左内侧可见延续：需要生成；只延续${toeDesigned ? '主稿已经设计的鞋头鞋面' : ''}${toeDesigned && heelDesigned ? '与' : ''}${heelDesigned ? '主稿已经设计的外后跟' : ''}，其他左内侧鞋帮保持上传原图`
      : '左内侧可见延续：无需生成；鞋头鞋面、鞋跟及其他左内侧区域全部保持上传原图';
    const reference = chooseDirectionReference(library, direction);
    const logoStrategy = direction.logo === '自动'
      ? (randomIndex(2) === 0 ? logo : reference?.designDna?.logoStrategy || logo)
      : direction.logo === '放大主视觉'
        ? 'Logo 依原形等比放大并可从原位置延伸到其他外侧允许区域；鞋体结构可自然遮挡少量但整体必须明确可识别，不变形、不替换、不主动删减、不进入保护区'
        : `Logo ${direction.logo}，保持完整轮廓、比例、字形、方向和品牌识别`;
    const materialBrief = materialCatalog
      .filter((item) => selectedMaterials.includes(item.id))
      .map((item) => `${item.name}：${item.designLogic}`)
      .join('；');
    const partnerCandidates = reference?.designDna && direction.risk !== 'Safe'
      ? library.filter(item => item.id !== reference.id && item.designDna?.sourceCategories.some(category => !reference.designDna!.sourceCategories.includes(category))) : [];
    const partner = partnerCandidates.length && direction.composition === '自动'
      ? chooseDirectionReference(partnerCandidates, direction) : undefined;
    const crossDna = reference?.designDna ? {
      ...reference.designDna,
      colors: mutateColorRatios(reference.designDna.colors, direction.risk),
      expression: direction.composition !== '自动' ? direction.composition : partner?.designDna?.expression || reference.designDna.expression,
      logoStrategy,
    } : undefined;
    savedDna = crossDna;
    sourceDnaIds = [reference?.id, partner?.id].filter((id): id is string => Boolean(id));
    const libraryIdea = reference
      ? `；设计库灵感：${reference.name}（${reference.summary}）；参考情绪：${reference.emotion.join('、')}；参考配色关系：${reference.palette.join('、')}；参考文化元素：${reference.cultureElements.join('、')}；参考构图：${reference.composition}；参考工艺：${reference.techniques.join('、')}；材质适配：${reference.materialFit.join('、')}${crossDna ? `；${designDnaPrompt(crossDna)}` : ''}；只提取视觉关系，不复制来源作品，不得推翻本款无符号策略或原鞋保护规则${reference.analysis?.dna ? `；照片解构的可复用模式：${reference.analysis.dna.reusablePatterns.join('；')}；设计边界：${reference.analysis.dna.boundaries.join('；')}；禁止搬用：${reference.analysis.dna.avoidCopying.join('；')}；不确定项（不可当事实）：${reference.analysis.dna.uncertainties.join('；')}` : ''}`
      : '';
    fingerprint = [
      styleSystem,
      family?.name || '未分配风格族',
      theme?.name || '未分配审美风格',
      color?.name || '未分配色系DNA',
      palette,
      composition,
      techniqueA,
      techniqueB,
      outerUpperTreatment,
      holisticUpperSystem,
      strapTreatment,
      conceptMode.name,
      symbolFamily?.name || 'no-symbol',
      symbol,
      meaning,
      audience.name,
      energy,
      distribution,
      logoStrategy,
      toe,
      reference?.id || 'no-library',
      materialBrief,
      JSON.stringify(direction),
      JSON.stringify(crossDna),
      partner?.id || 'no-mix',
      targetStructure?.silhouette?.candidate || 'target-unclassified',
    ].join('|');
    name = `${randomPick(nameStarts)}${randomPick(nameEnds)} · ${String(randomIndex(900) + 100)}`;
    designStyle = `${theme?.name || '自由风格'} · ${family?.name || '独立随机构图'}`;
    designPalette = color?.name || '自由色系';
    styleDirective = `本款唯一风格身份：${designStyle}。审美语言：${theme?.visualLanguage || styleSystem}。主构图必须符合：${family?.required || styleSystem}。表面工艺必须符合：${theme?.craftDirection || `${techniqueA}＋${techniqueB}`}。已确认参考图提炼：${referenceStyleDna || '按本款审美风格建立独立主形和工艺层级'}。配色采用：${designPalette}，${color ? colorDnaPrompt(color, baseTone) : theme?.paletteDirection || palette}。禁止：${theme?.forbidden || '只换颜色'}；${family?.forbidden || '不得沿用同批其他款的构图'}。即使把成图转为灰度，也必须能从主形、覆盖区域、边缘语言、细节密度与工艺节奏辨认出本款风格；只改变颜色、Logo 颜色或渐变颜色均判定失败。`;
    const liveRuleText = liveRules.length
      ? `；实时规则（每款必须遵守）：${liveRules
          .map((item) => `${item.name}：${item.summary}`)
          .join('；')}`
      : '';
    const symbolBrief = direction.graphic !== '自动'
      ? `图形策略：${direction.graphic}；以本批设计方向为准，不混入其他随机符号体系`
      : symbolFamily
      ? `文化来源：${symbolFamily.name}；原创符号：${symbol}；符号意义：${meaning}；符号必须同时服务于“${symbolFamily.name}＋${styleSystem}＋${meaning}”，只作为必要的叙事组成，不能像贴纸一样强加；只有“图形编码”体系允许出现少量原创数字或字母，其他体系严禁号码、日期、型号或文字`
      : `符号策略：本款不使用任何符号、数字、字母、日期、型号、文字或图腾；意义价值“${meaning}”只能通过配色、比例、材质、构图、喷色和留白表达`;
    dna = `${targetStructure ? targetShoeStructurePrompt(targetStructure) : '当前鞋型必须从上传左外侧原图重新判断'}；同批构图身份（最高优先视觉方向）：${family?.name || '独立随机'}；必须特征：${family?.required || styleSystem}；禁止退化：${family?.forbidden || '不得只换颜色'}；审美风格标签（必须实际落到画面）：${theme?.name || '自由风格'}；视觉语言：${theme?.visualLanguage || styleSystem}；风格色域：${theme?.paletteDirection || palette}；风格工艺：${theme?.craftDirection || `${techniqueA} + ${techniqueB}`}；风格禁区：${theme?.forbidden || '不得仅改色'}；同批其他设计会被分配不同构图身份和审美风格，本款不得借用它们的主构图、改动区域、覆盖方式、边缘语言或工艺节奏；${directionPrompt(direction)}；表达方式：${conceptMode.name}（${conceptMode.brief}）；整体鞋帮设计骨架：${holisticUpperSystem}；整片设计模式：${wholePanelMode ? '本款必须采用明显的整片设计：至少一块完整现有外侧裁片承担大面积主色、整片喷涂、整片渐变或连续色场，不能把方案缩成局部点缀' : '本款可使用局部主形，但仍须形成完整外侧构图'}；整体性硬要求：先确定一个主视觉和贯穿外侧鞋帮的统一语言，再让至少两个不同部位以相同线宽、边界、曲率、密度或收尾方式形成次级呼应；允许对完整现有裁片大胆改色和喷涂，但不能平均逐片换色后就结束；${leftInnerContinuity}；市場定位：16–40 岁中产及以上定制客群；目标受众：${audience.name}；主要场景：${audience.scene}；意义价值：${crossDna?.meaning || meaning}；风格体系：${styleSystem}；鞋面材质策略：${materialBrief}；主要设计区域：左右外侧及外侧鞋帮；外侧鞋帮设计：${outerUpperTreatment}；绑带策略：${strapTreatment}；${innerViewRule}；情绪：${direction.emotion !== '自动' ? direction.emotion : crossDna ? reference!.emotion.join('、') : energy}；配色：${crossDna ? crossDna.colors.map(c => `${c.name} ${c.percent}%`).join(' / ') : palette}；比例：${crossDna ? '按本款已变异比例，原参考比例仅作来源证据' : distribution}；构图：${direction.composition !== '自动' ? direction.composition : crossDna?.expression || composition}；工艺：${crossDna ? reference!.techniques.join(' + ') : `${techniqueA} + ${techniqueB}`}；${symbolBrief}；Logo策略：${logoStrategy}；鞋带必须整条统一改色或完整保留原色；鞋头策略：${toe}${libraryIdea}；DNA血缘：${sourceDnaIds.join(', ')}；${partner ? `跨品类表达来源：${partner.name}，只借其构图，不混入其配色、图形、Logo或工艺` : '使用单一参考关系'}；历史成品因素只作为可选基因，每款按当前鞋型选用、变异或舍弃，并加入新的构图、节奏、笔触或留白因素，不限于设计库已有做法；参考照片检测到渐变、做旧、喷点、笔触或遮罩候选时，在材料和保护边界允许的部位至少转译一种，不能只改变纯色搭配；参考文字不覆盖本批方向；整体设计骨架、构图和工艺变化优先于配色差异${liveRuleText}`;
    dna = `审美风格执行优先级：${theme?.name || '自由风格'}必须同时改变视觉语言、主构图感受和表面工艺；优先采用${theme?.paletteDirection || palette}，参考 DNA 配色只保留可用比例关系并向该色域转译，不得用参考配色冲掉本款风格；${dna}`;
    dna = `批次色彩分流（高优先级且必须可见）：${color ? colorDnaPrompt(color, baseTone) : '使用独立于同批其他款的主辅强调色关系'}；同批其他款拥有不同色系DNA，本款不得复用其主辅色组合、面积比例、Logo描边颜色或渐变路径；${dna}`;
    productionPlan = makeProductionPlan({ expression: direction.composition !== '自动' ? direction.composition : crossDna?.expression || composition, techniques: crossDna ? reference!.techniques : [techniqueA, techniqueB], materials: materialBrief, sourceProduction: crossDna?.production, rules: liveRules.map(rule => `${rule.name}：${rule.summary}`) });
    dna = `${productionPlanPrompt(productionPlan)}；通过以上边界后才考虑以下视觉方向：${dna}`;
    diversityKey = `${theme?.name || '自由风格'}｜${color?.name || '自由色系'}｜${family?.name || '独立随机'}｜${styleSystem}｜${holisticUpperSystem}｜${techniqueA}＋${techniqueB}`;
  } while (used.has(fingerprint));
  used.add(fingerprint);
  return {
    id: `B${String(batch).padStart(2, '0')}-${String(index + 1).padStart(2, '0')}`,
    name,
    dna,
    fingerprint,
    diversityKey,
    designStyle,
    designPalette,
    styleDirective,
    designDna: savedDna,
    productionPlan,
    sourceDnaIds,
    nonce: creativeNonce(),
    batch,
    status: 'waiting',
    viewVersion: VIEW_CONTRACT_VERSION,
    boundaryChecks: Array(5).fill('pending'),
    views: Array(5),
    viewStatus: Array(5).fill('waiting'),
  };
}

async function compressImage(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file);
  const ratio = Math.min(1, 1400 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * ratio);
  canvas.height = Math.round(bitmap.height * ratio);
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (value) => (value ? resolve(value) : reject(new Error('图片处理失败'))),
      'image/jpeg',
      0.86,
    ),
  );
  return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.jpg', {
    type: 'image/jpeg',
  });
}

function dataUrlToFile(dataUrl: string, name: string) {
  return fetch(dataUrl)
    .then((response) => response.blob())
    .then((blob) => new File([blob], name, { type: blob.type || 'image/png' }));
}

async function detectShoeBaseTone(file?: File): Promise<ShoeBaseTone> {
  if (!file) return 'other';
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) return 'other';
    context.drawImage(bitmap, 0, 0, 64, 64);
    const pixels = context.getImageData(0, 0, 64, 64).data;
    let luminanceTotal = 0, saturationTotal = 0, count = 0;
    for (let y = 4; y < 61; y++) {
      for (let x = 3; x < 61; x++) {
        const offset = (y * 64 + x) * 4;
        const red = pixels[offset], green = pixels[offset + 1], blue = pixels[offset + 2];
        if (red > 248 && green > 248 && blue > 248) continue;
        luminanceTotal += red * 0.299 + green * 0.587 + blue * 0.114;
        saturationTotal += Math.max(red, green, blue) - Math.min(red, green, blue);
        count++;
      }
    }
    if (count < 80) return 'other';
    const luminance = luminanceTotal / count, saturation = saturationTotal / count;
    if (luminance < 92) return 'black';
    if (luminance > 148 && saturation < 48) return 'white';
    return 'other';
  } finally {
    bitmap.close();
  }
}
function fileToDataUrl(file: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('图片读取失败。'));
    reader.onerror = () => reject(new Error('图片读取失败。'));
    reader.readAsDataURL(file);
  });
}

async function recoverySafeImage(image: string) {
  if (image.startsWith('data:')) return image;
  const response = await fetch(image);
  if (!response.ok) throw new Error('生成图已返回，但无法写入设计保险箱。');
  return fileToDataUrl(await response.blob());
}

async function exactImageSignature(image: string) {
  const bytes = new TextEncoder().encode(image);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((value) => value.toString(16).padStart(2, '0'))
    .join('');
}

async function recommendMaterialsFromPhotos(files: File[]) {
  let edgeTotal = 0,
    edgePairs = 0,
    highlightPixels = 0,
    shoePixels = 0;
  for (const file of files.slice(0, 2)) {
    const bitmap = await createImageBitmap(file);
    const canvas = document.createElement('canvas');
    canvas.width = 96;
    canvas.height = 96;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) {
      bitmap.close();
      continue;
    }
    context.drawImage(bitmap, 0, 0, 96, 96);
    bitmap.close();
    const pixels = context.getImageData(0, 0, 96, 96).data;
    const gray = new Float32Array(96 * 96).fill(-1);
    for (let index = 0; index < 96 * 96; index++) {
      const offset = index * 4,
        red = pixels[offset],
        green = pixels[offset + 1],
        blue = pixels[offset + 2];
      if (red > 242 && green > 242 && blue > 242) continue;
      gray[index] = red * 0.299 + green * 0.587 + blue * 0.114;
      shoePixels++;
      const average = (red + green + blue) / 3;
      if (average > 185 && Math.max(red, green, blue) - Math.min(red, green, blue) < 28)
        highlightPixels++;
    }
    for (let y = 0; y < 95; y++) {
      for (let x = 0; x < 95; x++) {
        const index = y * 96 + x;
        if (gray[index] < 0) continue;
        const right = gray[index + 1],
          down = gray[index + 96];
        if (right >= 0) {
          edgeTotal += Math.abs(gray[index] - right);
          edgePairs++;
        }
        if (down >= 0) {
          edgeTotal += Math.abs(gray[index] - down);
          edgePairs++;
        }
      }
    }
  }
  const textureScore = edgePairs ? edgeTotal / edgePairs : 0;
  const highlightRatio = shoePixels ? highlightPixels / shoePixels : 0;
  const recommendations =
    textureScore > 22
      ? ['mesh', 'woven', 'composite']
      : textureScore > 13
        ? ['woven', 'synthetic', 'composite']
        : ['leather', 'synthetic', 'composite'];
  if (highlightRatio > 0.22) recommendations.splice(1, 0, 'film');
  return Array.from(new Set(recommendations)).slice(0, 3);
}

function reportDesignProgress(fields: Record<string, string>, message: string) {
  window.dispatchEvent(new CustomEvent('soleform-design-progress', {
    detail: `“${fields.theme || '当前设计'}”${fields.angle ? ` ${fields.angle}` : ''}：${message}`,
  }));
}

async function callDesignApi(fields: Record<string, string>, files: File[]) {
  type DesignResponse = { type?: string; image?: string; error?: string; requestTag?: string; retryable?: boolean; status?: number; elapsedMs?: number };
  class RelayGenerationError extends Error {
    retryable: boolean;
    constructor(message: string, retryable = false) { super(message); this.retryable = retryable; }
  }
  class DirectConnectionUnavailable extends Error {}
  const savedRelay = localStorage.getItem('soleform-relay');
  const relay = savedRelay
    ? JSON.parse(savedRelay) as { baseUrl?: string; apiKey?: string; model?: string }
    : {};
  const appendRelay = (form: FormData) => {
    if (relay.baseUrl) form.append('relayBaseUrl', relay.baseUrl);
    if (relay.apiKey) form.append('relayApiKey', relay.apiKey);
    if (relay.model) form.append('relayModel', relay.model);
  };
  async function prepareDirect(requestTag: string) {
    const form = new FormData();
    Object.entries(fields).forEach(([key, value]) => form.append(key, value));
    form.append('requestTag', requestTag);
    form.append('transport', 'prepare-direct');
    form.append('imageCount', String(files.length));
    appendRelay(form);
    const response = await fetch('/api/design', { method: 'POST', body: form });
    const result = await response.json() as { endpoint?: string; model?: string; prompt?: string; error?: string };
    if (!response.ok || !result.endpoint || !result.model || !result.prompt)
      throw new RelayGenerationError(result.error || '无法准备图片生成任务。');
    return result as { endpoint: string; model: string; prompt: string };
  }
  async function requestDirect(attempt: number) {
    const requestTag = `${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 8)}-direct-${attempt}`;
    const prepared = await prepareDirect(requestTag);
    const outbound = new FormData();
    outbound.append('model', prepared.model);
    outbound.append('prompt', prepared.prompt);
    outbound.append('quality', 'medium');
    outbound.append('size', '1536x1024');
    outbound.append('output_format', 'png');
    files.forEach((file) => outbound.append('image[]', file, file.name));
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), CLIENT_DESIGN_TIMEOUT_MS);
    const startedAt = Date.now();
    reportDesignProgress(fields, `正在直接等待图片服务，第 ${attempt + 1} 次尝试，已等待 0 秒`);
    const progress = window.setInterval(() => {
      reportDesignProgress(fields, `正在直接等待图片服务，第 ${attempt + 1} 次尝试，已等待 ${Math.floor((Date.now() - startedAt) / 1000)} 秒`);
    }, 15_000);
    try {
      let response: Response;
      try {
        response = await fetch(prepared.endpoint, {
          method: 'POST',
          headers: { Authorization: `Bearer ${relay.apiKey || ''}` },
          body: outbound,
          signal: controller.signal,
        });
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError')
          throw new RelayGenerationError(`任务 ${requestTag} 已等待超过 16 分钟，已停止等待；系统已保留该设计。`);
        throw new DirectConnectionUnavailable(error instanceof Error ? error.message : '浏览器无法直连图片服务');
      }
      const raw = await response.text();
      let result: { data?: Array<{ b64_json?: string; url?: string }>; error?: { message?: string } } = {};
      try { result = JSON.parse(raw) as typeof result; } catch { /* converted below */ }
      if (!response.ok)
        throw new RelayGenerationError(
          result.error?.message || `图片服务返回 HTTP ${response.status}。`,
          response.status === 408 || response.status === 425 || response.status === 429 || response.status >= 500,
        );
      const first = result.data?.[0];
      if (!first?.b64_json && !first?.url)
        throw new RelayGenerationError('图片服务没有返回图片。', true);
      return first.b64_json ? `data:image/png;base64,${first.b64_json}` : first.url!;
    } finally {
      window.clearTimeout(timeout);
      window.clearInterval(progress);
    }
  }
  async function requestThroughSite(attempt: number) {
    const form = new FormData();
    Object.entries(fields).forEach(([key, value]) => form.append(key, value));
    const requestTag = `${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 8)}-${attempt}`;
    form.append('requestTag', requestTag);
    appendRelay(form);
    files.forEach((file) => form.append('images', file, file.name));
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), CLIENT_DESIGN_TIMEOUT_MS);
    try {
      const response = await fetch('/api/design', { method: 'POST', body: form, signal: controller.signal });
      let result: DesignResponse = {};
      if (response.headers.get('content-type')?.includes('application/x-ndjson') && response.body) {
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        while (true) {
          const { done, value } = await reader.read();
          buffer += decoder.decode(value, { stream: !done });
          const lines = buffer.split('\n');
          buffer = done ? '' : lines.pop() || '';
          for (const line of lines) {
            if (!line.trim()) continue;
            const record = JSON.parse(line) as DesignResponse;
            if (record.type === 'accepted')
              reportDesignProgress(fields, `已由网站转发，第 ${attempt + 1} 次尝试，正在等待图片服务`);
            if (record.type === 'heartbeat')
              reportDesignProgress(fields, `网站正在等待图片服务，第 ${attempt + 1} 次尝试，已等待 ${Math.floor(Number(record.elapsedMs || 0) / 1000)} 秒`);
            if (record.type === 'result' || record.type === 'error') result = record;
          }
          if (done) break;
        }
      } else {
        const raw = await response.text();
        try { result = JSON.parse(raw) as DesignResponse; } catch { /* converted below */ }
      }
      if (!response.ok || !result.image)
        throw new RelayGenerationError(
          result.error || `中转站请求失败（HTTP ${response.status}）`,
          Boolean(result.retryable) || (response.ok && !result.error) || response.status === 408 || response.status === 425 || response.status === 429 || response.status >= 500,
        );
      return result.image;
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError')
        throw new RelayGenerationError(`任务 ${requestTag} 已等待超过 16 分钟，已停止等待；系统已保留该设计，可点击“重试”或“生成／继续”。`);
      throw error;
    } finally {
      window.clearTimeout(timeout);
    }
  }
  let directAvailable = Boolean(relay.baseUrl && relay.apiKey);
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      if (directAvailable) {
        try { return await recoverySafeImage(await requestDirect(attempt)); }
        catch (error) {
          if (!(error instanceof DirectConnectionUnavailable)) throw error;
          directAvailable = false;
          reportDesignProgress(fields, '图片服务未开放浏览器直连，已切换网站转发');
        }
      }
      return await recoverySafeImage(await requestThroughSite(attempt));
    }
    catch (error) {
      if (!(error instanceof RelayGenerationError) || !error.retryable || attempt === 1) throw error;
      reportDesignProgress(fields, `第 ${attempt + 1} 次未完成，正在自动续跑`);
    }
  }
  throw new Error('图片生成未返回结果。');
}

async function designChangeMask(original: File, image: string) {
  const response = await fetch(image);
  if (!response.ok) throw new Error('无法读取生成图进行风格差异检查。');
  const [source, candidate] = await Promise.all([
    createImageBitmap(original),
    createImageBitmap(await response.blob()),
  ]);
  const width = 64, height = 40, columns = 8, rows = 5;
  const read = (bitmap: ImageBitmap) => {
    const canvas = document.createElement('canvas');
    canvas.width = width; canvas.height = height;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) throw new Error('浏览器无法执行风格差异检查。');
    context.fillStyle = '#fff'; context.fillRect(0, 0, width, height);
    context.drawImage(bitmap, 0, 0, width, height);
    return context.getImageData(0, 0, width, height).data;
  };
  const originalPixels = read(source), candidatePixels = read(candidate);
  source.close(); candidate.close();
  const mask = new Uint8Array(columns * rows);
  const blockWidth = width / columns, blockHeight = height / rows;
  for (let blockY = 0; blockY < rows; blockY++) {
    for (let blockX = 0; blockX < columns; blockX++) {
      let changed = 0, shoe = 0;
      for (let y = blockY * blockHeight; y < (blockY + 1) * blockHeight; y++) {
        for (let x = blockX * blockWidth; x < (blockX + 1) * blockWidth; x++) {
          const offset = (y * width + x) * 4;
          const originalWhite = originalPixels[offset] > 242 && originalPixels[offset + 1] > 242 && originalPixels[offset + 2] > 242;
          if (originalWhite) continue;
          shoe++;
          const difference = Math.abs(originalPixels[offset] - candidatePixels[offset])
            + Math.abs(originalPixels[offset + 1] - candidatePixels[offset + 1])
            + Math.abs(originalPixels[offset + 2] - candidatePixels[offset + 2]);
          if (difference > 150) changed++;
        }
      }
      if (shoe && changed / shoe > 0.28) mask[blockY * columns + blockX] = 1;
    }
  }
  return mask;
}

async function designAccentColorSignature(image: string) {
  const response = await fetch(image);
  if (!response.ok) throw new Error('无法读取生成图进行配色差异检查。');
  const bitmap = await createImageBitmap(await response.blob());
  try {
    const width = 64, height = 40;
    const canvas = document.createElement('canvas');
    canvas.width = width; canvas.height = height;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) throw new Error('浏览器无法执行配色差异检查。');
    context.drawImage(bitmap, 0, 0, width, height);
    const pixels = context.getImageData(0, 0, width, height).data;
    const bins = new Float32Array(12);
    let total = 0;
    for (let index = 0; index < width * height; index++) {
      const offset = index * 4;
      const red = pixels[offset] / 255, green = pixels[offset + 1] / 255, blue = pixels[offset + 2] / 255;
      const maximum = Math.max(red, green, blue), minimum = Math.min(red, green, blue), delta = maximum - minimum;
      if (maximum > 0.97 && minimum > 0.97) continue;
      const saturation = maximum ? delta / maximum : 0;
      if (saturation < 0.18 || maximum < 0.13) continue;
      let hue = 0;
      if (delta) {
        if (maximum === red) hue = ((green - blue) / delta) % 6;
        else if (maximum === green) hue = (blue - red) / delta + 2;
        else hue = (red - green) / delta + 4;
        hue = (hue * 60 + 360) % 360;
      }
      const weight = 0.5 + saturation * 0.5;
      bins[Math.min(11, Math.floor(hue / 30))] += weight;
      total += weight;
    }
    if (total) for (let index = 0; index < bins.length; index++) bins[index] /= total;
    return bins;
  } finally {
    bitmap.close();
  }
}

function draftAvoidanceSummary(draft: Draft) {
  return `${draft.name}：${draft.diversityKey || draft.dna.slice(0, 180)}`;
}

async function readSilhouette(source: File | string) {
  const blob = source instanceof File ? source : await fetch(source).then(response => {
    if (!response.ok) throw new Error('无法读取生成图进行鞋型核验。');
    return response.blob();
  });
  const bitmap = await createImageBitmap(blob);
  const width = 192, height = 128;
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) { bitmap.close(); throw new Error('浏览器无法执行鞋型轮廓核验。'); }
  context.fillStyle = '#fff'; context.fillRect(0, 0, width, height);
  context.drawImage(bitmap, 0, 0, width, height);
  const aspectRatio = bitmap.width / bitmap.height;
  bitmap.close();
  return { mask: foregroundSilhouette(context.getImageData(0, 0, width, height).data, width, height), width, height, aspectRatio };
}

class GeometryMismatchError extends Error {
  correction: string;
  constructor(message: string, correction: string) {
    super(message);
    this.correction = correction;
  }
}

async function assertGeneratedGeometry(original: File, generated: string, angle: string) {
  const [reference, candidate] = await Promise.all([readSilhouette(original), readSilhouette(generated)]);
  const strict = ['pair_heels', 'pair_45', 'pair_top'].includes(angle);
  const check = compareSilhouettes(reference.mask, candidate.mask, reference.width, reference.height, strict);
  const aspectShift = Math.abs(Math.log(candidate.aspectRatio / reference.aspectRatio));
  if (!check.ok || aspectShift > 0.08) {
    const label = finishedViews.find(view => view.id === angle)?.label || angle;
    const overlap = Math.round(check.intersectionOverUnion * 100);
    const shift = Math.round(check.maxBoundsShift * 1000) / 10;
    const size = Math.round(check.areaRatio * 100);
    throw new GeometryMismatchError(
      `“${label}”与上传原图的鞋型、摆位或完整画幅不一致（轮廓重合 ${overlap}%、边界偏移 ${shift}%、画面占比 ${size}%）。`,
      `The previous ${label} result failed registration: silhouette overlap ${overlap}%, maximum boundary shift ${shift}%, relative foreground area ${size}%, and aspect-ratio shift ${Math.round(aspectShift * 1000) / 10}%. Preserve the target original's two-dimensional shoe outlines, count, positions, scale, crop, spacing, overlap, rotations and canvas aspect exactly.`,
    );
  }
}

async function callDesignApiWithGeometry(fields: Record<string, string>, files: File[]) {
  const originalIndex = fields.mode === 'master' || fields.mode === 'view' ? 0 : 1;
  let geometryCorrection = fields.geometryCorrection || '';
  for (let attempt = 0; attempt < 2; attempt++) {
    const image = await callDesignApi({ ...fields, geometryCorrection, nonce: `${fields.nonce || 'view'}-shape-${attempt}` }, files);
    try {
      await assertGeneratedGeometry(files[originalIndex], image, fields.targetView);
      return image;
    } catch (error) {
      if (!(error instanceof GeometryMismatchError) || attempt === 1) {
        if (error instanceof GeometryMismatchError) throw new Error(`${error.message} 系统连续两次核验未通过，已拒收结果，请重试该设计。`);
        throw error;
      }
      geometryCorrection = error.correction;
      reportDesignProgress(fields, `第一次结果与上传原图的鞋型或摆位不一致，已拒收；正在按原图画布自动纠正`);
    }
  }
  throw new Error('生成图鞋型核验失败。');
}

function GeneratedImage({
  src,
  label,
  mini = false,
  onZoom,
}: {
  src?: string;
  label: string;
  mini?: boolean;
  onZoom?: () => void;
}) {
  return (
    <div
      className={`sf4-shoe ${mini ? 'mini' : ''} ${src && onZoom ? 'zoomable' : ''}`}
      role={src && onZoom ? 'button' : undefined}
      tabIndex={src && onZoom ? 0 : undefined}
      aria-label={src && onZoom ? `放大查看${label}` : undefined}
      onClick={(event) => {
        if (src && onZoom) {
          event.stopPropagation();
          onZoom();
        }
      }}
      onKeyDown={(event) => {
        if (src && onZoom && (event.key === 'Enter' || event.key === ' ')) {
          event.preventDefault();
          onZoom();
        }
      }}
    >
      <i />
      {src ? (
        <>
          <img src={src} alt={label} />
          {onZoom && (
            <span className="sf4-zoom-cue">
              <Maximize2 />
              放大审稿
            </span>
          )}
        </>
      ) : (
        <div className="sf4-image-loading">
          <LoaderCircle />
          <span>GPT 创作中 · 每 15 秒更新进度 · 任务已存入设计保险箱</span>
        </div>
      )}
    </div>
  );
}

function ShoeWorkspace({ account }: { account: AccountInfo }) {
  const [uploadBusy, setUploadBusy] = useState(false);
  const uploadBusyRef = useRef(false);
  const [uploadFeedback, setUploadFeedback] = useState<{ text: string; error?: boolean } | null>(null);
  const [direction, setDirection] = useState<DesignDirection>({ ...defaultDirection });
  const [uploads, setUploads] = useState<Array<Upload | undefined>>(
      Array.from({ length: 5 }),
    ),
    [ready, setReady] = useState(false),
    [drafts, setDrafts] = useState<Draft[]>([]);
  const [activeId, setActiveId] = useState(''),
    [batch, setBatch] = useState(0),
    [amount, setAmount] = useState(5),
    [picks, setPicks] = useState<number[]>([]),
    [centerTab, setCenterTab] = useState('materials'),
    [selectedMaterials, setSelectedMaterials] = useState<string[]>([]);
  const [settingsDialog, setSettingsDialog] = useState(false),
    [logDialog, setLogDialog] = useState(false),
    [libraryOpen, setLibraryOpen] = useState(false),
    [materialDialog, setMaterialDialog] = useState(false),
    [showKey, setShowKey] = useState(false);
  const [materialCatalog, setMaterialCatalog] = useState<MaterialSystem[]>(materialSystems),
    [recommendedMaterials, setRecommendedMaterials] = useState<string[]>([]),
    [materialName, setMaterialName] = useState(''),
    [materialExamples, setMaterialExamples] = useState(''),
    [materialTraits, setMaterialTraits] = useState(''),
    [materialLogic, setMaterialLogic] = useState('');
  const [zoom, setZoom] = useState<{ src: string; label: string } | null>(null);
  const [prompt, setPrompt] = useState(''),
    [masterRevisionPrompt, setMasterRevisionPrompt] = useState(''),
    [redesigningId, setRedesigningId] = useState(''),
    [serviceReady, setServiceReady] = useState<boolean | null>(null),
    [message, setMessage] = useState(''),
    [runState, setRunState] = useState<RunState>('idle'),
    [pausedDraftIds, setPausedDraftIds] = useState<string[]>([]);
  const [relayBaseUrl, setRelayBaseUrl] = useState(''),
    [relayApiKey, setRelayApiKey] = useState(''),
    [relayModel, setRelayModel] = useState('gpt-image-2'),
    [settingsError, setSettingsError] = useState('');
  const analyzingRef = useRef(new Set<string>());
  const pendingAutoAnalysisStarted = useRef(false);
  const [analyzingIds, setAnalyzingIds] = useState<string[]>([]),
    [batchAnalyzing, setBatchAnalyzing] = useState(false);
  const [libraryEntries, setLibraryEntries] = useState<LibraryEntry[]>([]),
    [librarySaving, setLibrarySaving] = useState(false);
  const [userDialog, setUserDialog] = useState(false);
  const [liveUpdateMode, setLiveUpdateMode] = useState<LiveUpdateMode>('rule'),
    [liveUpdateName, setLiveUpdateName] = useState(''),
    [liveUpdateText, setLiveUpdateText] = useState(''),
    [liveOriginalFiles, setLiveOriginalFiles] = useState<File[]>([]),
    [liveDesignFiles, setLiveDesignFiles] = useState<File[]>([]),
    [liveUpdateStatus, setLiveUpdateStatus] = useState(''),
    [liveUpdating, setLiveUpdating] = useState(false);
  const generationStarted = useRef(false),
    materialRecommendationDone = useRef(false),
    runStateRef = useRef<RunState>('idle'),
    pausedDraftIdsRef = useRef(new Set<string>()),
    deletedDraftIds = useRef(new Set<string>()),
    imageSignatures = useRef(new Set<string>()),
    designChangeMasks = useRef<Uint8Array[]>([]),
    designColorSignatures = useRef<Float32Array[]>([]);
  const recoveryLoaded = useRef(false);
  const recoveryWriteChain = useRef<Promise<void>>(Promise.resolve());
  const recoveryErrorShown = useRef(false);
  const latestRecovery = useRef<RecoveryWorkspace | null>(null);
  const d = drafts.find((item) => item.id === activeId) || drafts[0];
  const isAdmin = account?.role === 'admin';

  useEffect(() => {
    const showProgress = (event: Event) => {
      const detail = (event as CustomEvent<string>).detail;
      if (detail) setMessage(detail);
    };
    window.addEventListener('soleform-design-progress', showProgress);
    return () => window.removeEventListener('soleform-design-progress', showProgress);
  }, []);

  useEffect(() => {
    let active = true;
    void navigator.storage?.persist?.();
    void readRecoveryWorkspace(account.id).then((saved) => {
      if (!active) return;
      if (!saved || saved.version !== 1) {
        recoveryLoaded.current = true;
        return;
      }
      let interrupted = 0;
      const restoredDrafts = (saved.drafts || []).map((draft) => {
        const wasInterrupted = draft.status === 'waiting' || draft.status === 'generating';
        const viewStatus = draft.viewStatus.map((status) => {
          if (status !== 'generating') return status;
          interrupted += 1;
          return 'error' as Status;
        });
        if (wasInterrupted) interrupted += 1;
        return {
          ...draft,
          imageUrl: draft.imageUrl || draft.views?.[0],
          status: wasInterrupted ? 'error' as Status : draft.status,
          viewStatus,
        };
      });
      const restoredUploads = (saved.uploads || []).map((item) => item
        ? { ...item, url: URL.createObjectURL(item.file) }
        : undefined);
      setDrafts(restoredDrafts);
      setUploads(restoredUploads);
      setReady(validOriginalSet(restoredUploads));
      setSelectedMaterials(saved.selectedMaterials || []);
      setDirection(saved.direction || { ...defaultDirection });
      setBatch(saved.batch || 0);
      setAmount(saved.amount || 5);
      setActiveId(saved.activeId && restoredDrafts.some((draft) => draft.id === saved.activeId) ? saved.activeId : restoredDrafts[0]?.id || '');
      setCenterTab(restoredDrafts.length ? 'designs' : 'materials');
      if (restoredDrafts.length || validOriginalSet(restoredUploads))
        setMessage(interrupted
          ? `已从设计保险箱恢复 ${restoredDrafts.length} 款；${interrupted} 个生成步骤曾被关闭或断网打断，可点击对应设计“生成／继续”续跑。`
          : restoredDrafts.length
            ? `已从设计保险箱恢复 ${restoredDrafts.length} 款及全部已生成图片。`
            : '已从设计保险箱恢复五张原鞋照片和材质选择，可以继续创作。');
      recoveryLoaded.current = true;
    }).catch(() => {
      if (!active) return;
      recoveryLoaded.current = true;
      setMessage('设计保险箱暂时无法读取；本次生成仍会继续尝试保存。');
    });
    return () => { active = false; };
  }, [account.id]);

  useEffect(() => {
    if (!recoveryLoaded.current) return;
    const workspace: RecoveryWorkspace = {
      version: 1,
      savedAt: new Date().toISOString(),
      drafts,
      uploads: uploads.map((item) => item ? {
        file: item.file,
        name: item.name,
        viewId: item.viewId,
        assignedBy: item.assignedBy,
      } : undefined),
      selectedMaterials,
      direction,
      batch,
      amount,
      activeId,
    };
    latestRecovery.current = workspace;
    recoveryWriteChain.current = recoveryWriteChain.current
      .catch(() => undefined)
      .then(() => writeRecoveryWorkspace(account.id, workspace))
      .catch(() => {
        if (!recoveryErrorShown.current) {
          recoveryErrorShown.current = true;
          setMessage('设计保险箱保存失败，可能是浏览器存储空间不足；请先下载已完成图片。');
        }
      });
  }, [account.id, activeId, amount, batch, direction, drafts, selectedMaterials, uploads]);

  useEffect(() => {
    const flushRecovery = () => {
      if (latestRecovery.current)
        void writeRecoveryWorkspace(account.id, latestRecovery.current).catch(() => undefined);
    };
    window.addEventListener('pagehide', flushRecovery);
    return () => window.removeEventListener('pagehide', flushRecovery);
  }, [account.id]);

  useEffect(() => {
    const previousSession = sessionStorage.getItem('soleform-relay');
    if (previousSession && !localStorage.getItem('soleform-relay'))
      localStorage.setItem('soleform-relay', previousSession);
    sessionStorage.removeItem('soleform-relay');
    const saved = localStorage.getItem('soleform-relay');
    if (saved) {
      try {
        const relay = JSON.parse(saved) as {
          baseUrl?: string;
          apiKey?: string;
          model?: string;
        };
        if (relay.baseUrl && relay.apiKey) {
          setRelayBaseUrl(relay.baseUrl);
          setRelayApiKey(relay.apiKey);
          setRelayModel(relay.model || 'gpt-image-2');
          setServiceReady(true);
          return;
        }
      } catch {
        localStorage.removeItem('soleform-relay');
      }
    }
    fetch('/api/design')
      .then((response) => response.json() as Promise<{ configured?: boolean }>)
      .then((result) => {
        const configured = Boolean(result.configured);
        setServiceReady(configured);
        if (!configured) setSettingsDialog(true);
      })
      .catch(() => {
        setServiceReady(false);
        setSettingsDialog(true);
      });
  }, []);
  useEffect(() => {
    const saved = localStorage.getItem('walking-planet-materials');
    if (!saved) return;
    try {
      const parsed = JSON.parse(saved) as MaterialSystem[];
      if (Array.isArray(parsed)) setMaterialCatalog(parsed);
    } catch {
      localStorage.removeItem('walking-planet-materials');
    }
  }, []);
  useEffect(() => {
    void loadLibrary().then((entries) => {
      if (!isAdmin || pendingAutoAnalysisStarted.current) return;
      const pending = entries.filter((entry) => entry.sourceType === 'photo_intake' && (entry.analysis?.status !== 'completed' || entry.analysis?.dna?.version !== 3));
      if (!pending.length) return;
      pendingAutoAnalysisStarted.current = true;
      void runAllLibraryAnalysis(pending.map((entry) => entry.id));
    });
    const timer = setInterval(() => { if (!document.hidden) void loadLibrary(); }, 15_000);
    const refresh = () => { if (!document.hidden) void loadLibrary(); };
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => { clearInterval(timer); window.removeEventListener('focus', refresh); document.removeEventListener('visibilitychange', refresh); };
  }, [isAdmin]);
  useEffect(() => {
    const complete = validOriginalSet(uploads);
    setReady(complete);
    if (!complete) {
      materialRecommendationDone.current = false;
      setRecommendedMaterials([]);
      if (uploads[1] && uploadedViewId(uploads[1], 1) !== 'left_inner') setMessage('旧批次第二张为右外侧，照片仍保留；新任务请在第二格上传左内侧。');
      return;
    }
    if (!materialRecommendationDone.current) {
      materialRecommendationDone.current = true;
      setMessage('系统正在分析鞋面纹理并推荐材质…');
      void recommendMaterialsFromPhotos(uploads.map((item) => item!.file))
        .then((recommendations) => {
          setRecommendedMaterials(recommendations);
          setSelectedMaterials(recommendations);
          const names = materialCatalog
            .filter((item) => recommendations.includes(item.id))
            .map((item) => item.name)
            .join('、');
          setMessage(`系统初步推荐：${names || '复合鞋面'}。请核对后开始设计。`);
        })
        .catch(() => {
          setRecommendedMaterials(['composite']);
          setSelectedMaterials(['composite']);
          setMessage('图像材质分析未完成，已默认推荐复合鞋面，请人工核对。');
        });
    }
    if (serviceReady === false) {
      setMessage('请配置中转站 Base URL 和 API Key，随后点击开始设计。');
      return;
    }
    if (serviceReady === true && !generationStarted.current) {
      setCenterTab('materials');
      setMessage('五张照片已就绪，请先选择鞋面材质，再点击开始设计。');
    }
  }, [uploads, serviceReady, materialCatalog]);
  useEffect(() => {
    type ToolContext = {
      registerTool: (
        tool: unknown,
        options?: { signal?: AbortSignal },
      ) => void | Promise<void>;
    };
    const context = (document as Document & { modelContext?: ToolContext })
      .modelContext;
    if (!context?.registerTool) return;
    const lifecycle = new AbortController();
    void Promise.resolve(
      context.registerTool(
        {
          name: 'continue_shoe_design_generation',
          title: '继续生成鞋款设计',
          description:
            '在五张原鞋照片都已上传后，按当前设计方向生成 1、3、5、10、15、20 或 30 款独立鞋款主题主图。',
          inputSchema: {
            type: 'object',
            properties: { count: { type: 'integer', enum: generationCounts } },
            required: ['count'],
            additionalProperties: false,
          },
          annotations: { readOnlyHint: false, untrustedContentHint: false },
          async execute(value: unknown) {
            const count = Number((value as { count?: unknown })?.count);
            if (!generationCounts.includes(count))
              throw new Error('count 必须是 1、3、5、10、15、20 或 30。');
            if (!validOriginalSet(uploads))
              throw new Error('请先在页面左侧上传完整五张原鞋照片。');
            setAmount(count);
            await startDesign(count);
            return { started: true, count, batch: batch + 1 };
          },
        },
        { signal: lifecycle.signal },
      ),
    ).catch(() => undefined);
    return () => lifecycle.abort();
  }, [uploads, batch, direction, selectedMaterials, materialCatalog, serviceReady]);

  async function setUploadAt(index: number, file?: File) {
    if (!file || uploadBusyRef.current) return;
    uploadBusyRef.current = true; setUploadBusy(true);
    setUploadFeedback({ text: `正在处理“${uploadAngles[index]}”…` });
    try {
      const compressed = await compressImage(file);
      const prepared: Upload = { file: compressed, url: URL.createObjectURL(compressed), name: file.name, viewId: originalViews[index].id, assignedBy: 'manual' };
      setUploads(current => {
        const next = [...current];
        if (next[index]) URL.revokeObjectURL(next[index]!.url);
        next[index] = prepared;
        return next;
      });
      materialRecommendationDone.current = false;
      setUploadFeedback({ text: `“${uploadAngles[index]}”已上传。其他角度保持不变。` });
    } catch {
      setUploadFeedback({ text: `“${file.name}”无法读取，原照片未更改。请使用有效的 JPG、PNG 或 WebP 照片重试。`, error: true });
    } finally { uploadBusyRef.current = false; setUploadBusy(false); }
  }
  async function setUploadBatch(files: File[]) {
    if (!files.length || uploadBusyRef.current) return;
    let plan: ReturnType<typeof planBatchUploads<File>>;
    try { plan = planBatchUploads(files); } catch (error) {
      setUploadFeedback({ text: error instanceof Error ? error.message : '请选择正确的五张原鞋照片。', error: true }); return;
    }
    uploadBusyRef.current = true; setUploadBusy(true);
    const prepared: Upload[] = [];
    let committed = false;
    let currentName = '';
    try {
      for (const [step, item] of plan.entries()) {
        currentName = item.file.name;
        setUploadFeedback({ text: `正在整理照片 ${step + 1}/5…` });
        const compressed = await compressImage(item.file);
        prepared[item.index] = { file: compressed, url: URL.createObjectURL(compressed), name: item.file.name, viewId: originalViews[item.index].id, assignedBy: item.byName ? 'name' : 'order' };
      }
      // Commit the whole set only after every image decoded successfully.
      setUploads(previous => { previous.forEach(item => item && URL.revokeObjectURL(item.url)); return prepared; });
      committed = true;
      materialRecommendationDone.current = false;
      const guessed = plan.filter(item => !item.byName).length;
      setUploadFeedback({ text: guessed ? `5 张已上传，其中 ${guessed} 张按文件列表顺序放入，请核对角度；错误的可单独删除或替换。` : '5 张已按角度文件名放入，请核对缩略图；需要调整的可单独删除或替换。' });
    } catch {
      setUploadFeedback({ text: `“${currentName}”无法读取，本次整组未替换，原照片仍保留。请检查图片格式后重新选择五张。`, error: true });
    } finally {
      if (!committed) prepared.forEach(item => item && URL.revokeObjectURL(item.url));
      uploadBusyRef.current = false; setUploadBusy(false);
    }
  }
  function remove(index: number) {
    if (uploadBusyRef.current) return;
    setUploads((current) => {
      const item = current[index];
      if (item) URL.revokeObjectURL(item.url);
      const next = [...current];
      next[index] = undefined;
      return next;
    });
    setReady(false);
    setUploadFeedback({ text: `已移除“${uploadAngles[index]}”。点击该角度补传，其他照片保留。` });
  }
  function updateDraft(id: string, updater: (draft: Draft) => Draft) {
    setDrafts((current) =>
      current.map((item) => (item.id === id ? updater(item) : item)),
    );
  }
  async function loadLibrary(strict = false): Promise<LibraryEntry[]> {
    try {
      const result = await readJsonResponse<{ entries: LibraryEntry[] }>(await fetch('/api/library', { cache: 'no-store' }));
      if (!Array.isArray(result.entries)) throw new Error('设计库内容不完整');
      setLibraryEntries(result.entries);
      return result.entries;
    } catch {
      if (strict) throw new Error('最新设计库暂时无法读取，请稍后重新开始设计。');
      return [];
    }
  }

  async function runLibraryAnalysis(entryId: string) {
    if (analyzingRef.current.has(entryId)) return;
    analyzingRef.current.add(entryId); setAnalyzingIds([...analyzingRef.current]);
    setLiveUpdateStatus('照片已保存，正在自动解构；可继续上传下一组。');
    try {
      await analyzeLibraryPhotos(entryId, setLiveUpdateStatus);
      setMessage('照片解构成功，设计 DNA 已入库并启用，下一次设计会读取最新库。');
    } catch (error) {
      const text = error instanceof Error ? error.message : '解构失败，请在设计库重试。';
      setLiveUpdateStatus(text); setMessage(text);
    } finally {
      analyzingRef.current.delete(entryId); setAnalyzingIds([...analyzingRef.current]);
      await loadLibrary();
    }
  }

  async function runAllLibraryAnalysis(entryIds: string[]) {
    const queue = entryIds.filter((entryId) => !analyzingRef.current.has(entryId));
    if (!queue.length) return;
    setBatchAnalyzing(true);
    let completed = 0;
    let failed = 0;
    try {
      for (let index = 0; index < queue.length; index += 1) {
        const entryId = queue[index];
        analyzingRef.current.add(entryId);
        setAnalyzingIds([...analyzingRef.current]);
        setLiveUpdateStatus(`正在解构第 ${index + 1}/${queue.length} 组照片，已完成 ${completed} 组。`);
        try {
          await analyzeLibraryPhotos(entryId, (message) =>
            setLiveUpdateStatus(`第 ${index + 1}/${queue.length} 组：${message}`),
          );
          completed += 1;
        } catch (error) {
          failed += 1;
          const text = error instanceof Error ? error.message : '照片解构失败。';
          setLiveUpdateStatus(text);
        } finally {
          analyzingRef.current.delete(entryId);
          setAnalyzingIds([...analyzingRef.current]);
        }
      }
      await loadLibrary();
      if (!failed) {
        setMessage(`批量解构完成：${completed} 组 Design DNA 已入库并启用。`);
        setLiveUpdateStatus(`批量解构完成，共更新 ${completed} 组。`);
      } else {
        setMessage(`批量解构已结束：完成 ${completed} 组，失败 ${failed} 组；失败照片已保留。`);
      }
    } finally {
      setBatchAnalyzing(false);
    }
  }

  async function submitLiveLibraryUpdate() {
    const text = liveUpdateText.trim();
    const name =
      liveUpdateName.trim() ||
      (liveUpdateMode === 'rule'
        ? `实时设计规则 ${new Date().toLocaleString('zh-CN', { hour12: false })}`
        : `照片设计参考 ${new Date().toLocaleString('zh-CN', { hour12: false })}`);
    if (liveUpdateMode === 'rule' && !text) {
      setLiveUpdateStatus('请先输入要新增的设计要求或硬规则。');
      return;
    }
    if (liveUpdateMode !== 'rule' && !liveDesignFiles.length) {
      setLiveUpdateStatus(liveUpdateMode === 'design_only' ? '跨品类入库至少需要 1 张灵感图。' : '照片入库至少需要 1 张设计成品图。');
      return;
    }
    if (liveUpdateMode === 'paired' && !liveOriginalFiles.length) {
      setLiveUpdateStatus('标准照片入库还需要至少 1 张原鞋图。');
      return;
    }
    setLiveUpdating(true);
    setLiveUpdateStatus('正在写入线上设计库…');
    try {
      if (liveUpdateMode !== 'rule') {
        const result = await uploadLibraryPhotos(liveUpdateMode, name, text, liveOriginalFiles, liveDesignFiles);
        setLiveUpdateName(''); setLiveUpdateText(''); setLiveOriginalFiles([]); setLiveDesignFiles([]);
        await loadLibrary();
        void runLibraryAnalysis(result.entryId);
        return;
      }
      const response = await fetch('/api/library', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            name,
            category: 'rule',
            sourceType: 'live_rule',
            status: 'active',
            summary: text,
            composition: '全局实时设计要求，每款新设计都必须遵守',
            techniques: [],
            emotion: [],
            palette: [],
            cultureElements: [],
            materialFit: [],
            creativeRisk: 0.1,
            trendScore: 0,
          }),
        });
      await readJsonResponse(response);
      await loadLibrary();
      setLiveUpdateName('');
      setLiveUpdateText('');
      setLiveOriginalFiles([]);
      setLiveDesignFiles([]);
      setLiveUpdateStatus('规则已实时启用，将应用于下一次发布的每款设计。');
    } catch (error) {
      setLiveUpdateStatus(
        error instanceof Error ? error.message : '更新设计库失败，请重试。',
      );
    } finally {
      setLiveUpdating(false);
    }
  }

  function setWorkflowState(state: RunState) {
    runStateRef.current = state;
    setRunState(state);
  }

  async function waitWhilePaused() {
    while (runStateRef.current === 'paused')
      await new Promise((resolve) => setTimeout(resolve, 250));
    return runStateRef.current === 'running';
  }

  async function waitForDraft(id: string) {
    while (
      runStateRef.current === 'paused' ||
      pausedDraftIdsRef.current.has(id)
    )
      await new Promise((resolve) => setTimeout(resolve, 250));
    return runStateRef.current !== 'ended' && !deletedDraftIds.current.has(id);
  }

  function setDraftPaused(id: string, paused: boolean) {
    if (paused) pausedDraftIdsRef.current.add(id);
    else pausedDraftIdsRef.current.delete(id);
    setPausedDraftIds(Array.from(pausedDraftIdsRef.current));
  }

  async function startDesign(count = amount) {
    if (uploadBusyRef.current) { setMessage('照片正在处理，请完成后再开始设计。'); return; }
    if (!ready || !validOriginalSet(uploads)) {
      setMessage('请先上传完整的五张原鞋照片。');
      return;
    }
    if (serviceReady !== true) {
      setMessage('请先配置并连接中转站。');
      setSettingsDialog(true);
      return;
    }
    if (!selectedMaterials.length) {
      setCenterTab('materials');
      setMessage('请先根据原鞋照片选择至少一种鞋面材质。');
      return;
    }
    if (runStateRef.current === 'paused') {
      setWorkflowState('running');
      setMessage('设计任务已继续，等待队列正在恢复。');
      return;
    }
    if (runStateRef.current === 'running') return;
    generationStarted.current = true;
    setWorkflowState('running');
    setCenterTab('designs');
    await generateBatch(count);
  }

  function pauseDesign() {
    if (runStateRef.current === 'ended' || !drafts.length) return;
    setWorkflowState('paused');
    setMessage('全部设计已暂停；正在生成的单张完成后，其余任务继续等待。');
  }

  function endDesign() {
    if (!drafts.length) return;
    setWorkflowState('ended');
    generationStarted.current = false;
    pausedDraftIdsRef.current.clear();
    setPausedDraftIds([]);
    setDrafts((current) =>
      current.filter(
        (item) =>
          item.imageUrl || !['waiting', 'generating'].includes(item.status),
      ),
    );
    setMessage('本轮设计任务已结束，已完成的设计稿继续保留。');
  }

  function pauseDraft(id: string) {
    setDraftPaused(id, true);
    setMessage('该设计已单独暂停，其他设计任务继续。');
  }

  function startDraft(draft: Draft) {
    setDraftPaused(draft.id, false);
    setActiveId(draft.id);
    if (runStateRef.current === 'ended') setWorkflowState('idle');
    if (draft.status === 'ready') {
      setCenterTab('views');
      setMessage(`“${draft.name}”正在继续生成尚未完成的角度。`);
      void ensureViews(draft);
    } else if (draft.status === 'error') {
      setCenterTab('designs');
      setMessage(`“${draft.name}”正在重新生成，其他设计稿不受影响。`);
      void retryDraftMaster(draft);
    } else {
      setMessage(
        runStateRef.current === 'paused'
          ? `“${draft.name}”已开启，等待“继续全部”。`
          : `“${draft.name}”已开启并加入生成队列。`,
      );
    }
  }

  async function retryDraftMaster(draft: Draft) {
    if (!isCurrentDraft(draft.viewVersion) || !draft.originals || !validOriginalSet(draft.originals) || serviceReady !== true) {
      setMessage('该旧稿缺少已绑定的原鞋角度记录，或中转站未配置；旧图可继续下载，请使用新版五张原鞋新建一批。');
      return;
    }
    updateDraft(draft.id, (item) => ({ ...item, status: 'generating' }));
    try {
      const plan = planDesignImages('master', draft.originals);
      const image = await callDesignApiWithGeometry(
        {
          ...plan.fields,
          mode: 'master',
          theme: draft.name,
          styleDirective: draftStyleDirective(draft),
          dna: draft.dna,
          angle: '左鞋外侧主图',
          targetView: 'left_outer',
          nonce: `${draft.nonce}-retry-${creativeNonce()}`,
          avoid: drafts
            .filter((item) => item.id !== draft.id)
            .slice(0, 12)
            .map(draftAvoidanceSummary)
            .join(' | '),
        },
        plan.files,
      );
      if (deletedDraftIds.current.has(draft.id)) return;
      updateDraft(draft.id, (item) => {
        const views = [...item.views],
          viewStatus = [...item.viewStatus];
        views[0] = image;
        viewStatus[0] = 'ready';
        const boundaryChecks: BoundaryCheck[] = Array(5).fill('pending');
        return { ...item, imageUrl: image, views, viewStatus, boundaryChecks, status: 'ready' };
      });
      setMessage(`“${draft.name}”重试成功。`);
    } catch (error) {
      const text = error instanceof Error ? error.message : '重新生成失败';
      updateDraft(draft.id, (item) => ({ ...item, status: 'error' }));
      setMessage(text);
    }
  }

  function deleteAllDrafts() {
    drafts.forEach((item) => deletedDraftIds.current.add(item.id));
    pausedDraftIdsRef.current.clear();
    setPausedDraftIds([]);
    setDrafts([]);
    setActiveId('');
    setPicks([]);
    setMessage('全部设计稿已删除，原鞋照片仍然保留。');
  }

  async function generateBatch(
    count: number,
    sourceUploads: Array<Upload | undefined> = uploads,
  ) {
    if (!validOriginalSet(sourceUploads)) return;
    const originals = snapshotOriginals(sourceUploads);
    if (serviceReady === false) {
      setMessage('请在后台配置中转站 Base URL 和 API Key，随后即可自动生成。');
      return;
    }
    const nextBatch = batch + 1;
    setBatch(nextBatch);
    const used = new Set(drafts.map((item) => item.fingerprint));
    let freshLibrary: LibraryEntry[];
    try { freshLibrary = await loadLibrary(true); } catch (error) {
      setMessage(error instanceof Error ? error.message : '设计库读取失败'); setWorkflowState('idle'); return;
    }
    const activeLibrary = freshLibrary.filter(
      (item) => item.status === 'active',
    );
    const liveRules = activeLibrary.filter((item) => item.category === 'rule');
    const inspirationLibrary = activeLibrary.filter(
      (item) => item.category !== 'rule',
    );
    let targetStructure: PhotoGroupSignal | undefined;
    try { targetStructure = await analyzeTargetShoeStructure(originals.map(item => item.file)); } catch { /* generation still reads the original images directly */ }
    designChangeMasks.current = [];
    designColorSignatures.current = [];
    const diversityPlan = buildBatchDiversityPlan(count, randomIndex);
    const stylePlan = buildBatchStylePlan(count, randomIndex);
    let baseTone: ShoeBaseTone = 'other';
    try { baseTone = await detectShoeBaseTone(originals.find(item => item.viewId === 'left_outer')?.file || originals[0]?.file); } catch { /* use adaptable black/white color DNA when sampling fails */ }
    const colorPlan = buildBatchColorPlan(stylePlan, baseTone, randomIndex);
    const seeds = Array.from({ length: count }, (_, index) => ({
      ...draftSeed(
        index,
        nextBatch,
        used,
        inspirationLibrary,
        selectedMaterials,
        materialCatalog,
        liveRules,
        { ...direction },
        targetStructure,
        diversityPlan[index],
        stylePlan[index],
        colorPlan[index],
        baseTone,
      ),
      originals,
    }));
    const previousAvoid = drafts
      .slice(0, 12)
      .map(draftAvoidanceSummary)
      .join(' | ');
    setDrafts((current) => [...seeds, ...current]);
    setActiveId(seeds[0].id);
    setMessage(`GPT 正在创作 ${count} 款独立主题；慢速模型单张可能需要 3–15 分钟，请保持页面打开，可先查看已完成的设计。`);
    const pending = [...seeds];
    const outcomes = { completed: 0, failed: 0 };
    async function worker() {
      while (pending.length) {
        if (!(await waitWhilePaused())) return;
        for (let index = pending.length - 1; index >= 0; index--)
          if (deletedDraftIds.current.has(pending[index].id))
            pending.splice(index, 1);
        if (!pending.length) return;
        const availableIndex = pending.findIndex(
          (item) => !pausedDraftIdsRef.current.has(item.id),
        );
        if (availableIndex < 0) {
          await new Promise((resolve) => setTimeout(resolve, 250));
          continue;
        }
        const [seed] = pending.splice(availableIndex, 1);
        const siblingAvoid = seeds
          .filter((item) => item.id !== seed.id)
          .map(draftAvoidanceSummary)
          .join(' | ');
        const avoid = [previousAvoid, siblingAvoid].filter(Boolean).join(' | ');
        updateDraft(seed.id, (item) => ({ ...item, status: 'generating' }));
        try {
          let image = '';
          const plan = planDesignImages('master', seed.originals);
          for (let attempt = 0; attempt < 3; attempt++) {
            image = await callDesignApiWithGeometry(
              {
                ...plan.fields,
                mode: 'master',
                theme: seed.name,
                styleDirective: draftStyleDirective(seed),
                dna: seed.dna,
                angle: '左鞋外侧主图',
                targetView: 'left_outer',
                nonce: `${seed.nonce}-${attempt}-${creativeNonce()}`,
                avoid: `${avoid}${attempt ? ' | PRIOR ATTEMPT REJECTED: its changed-region layout or rendered accent palette was too similar to another design; switch to this identity\'s required geometry, color DNA, area ratio, logo outline color, gradient path and craft rhythm.' : ''}`,
              },
              plan.files,
            );
            const [signature, changeMask, colorSignature] = await Promise.all([
              exactImageSignature(image),
              designChangeMask(plan.files[0], image),
              designAccentColorSignature(image),
            ]);
            const visuallyRepeated = designChangeMasks.current.some(existing => changeMaskSimilarity(existing, changeMask) >= 0.8);
            const colorRepeated = designColorSignatures.current.some(existing => colorDistributionSimilarity(existing, colorSignature) >= 0.96);
            if (!imageSignatures.current.has(signature) && !visuallyRepeated && !colorRepeated) {
              imageSignatures.current.add(signature);
              designChangeMasks.current.push(changeMask);
              designColorSignatures.current.push(colorSignature);
              break;
            }
            if (attempt === 2)
              throw new Error('生成结果连续三次与本批其他款式的构图区域或实际强调色过于相似，已拒收；请单独重试该款。');
          }
          if (
            deletedDraftIds.current.has(seed.id) ||
            runStateRef.current === 'ended'
          )
            continue;
          updateDraft(seed.id, (item) => {
            const views = [...item.views],
              viewStatus = [...item.viewStatus];
            views[0] = image;
            viewStatus[0] = 'ready';
        const boundaryChecks: BoundaryCheck[] = Array(5).fill('pending');
            return {
              ...item,
              imageUrl: image,
              views,
              viewStatus,
              boundaryChecks,
              status: 'ready',
            };
          });
          outcomes.completed++;
        } catch (error) {
          const text = error instanceof Error ? error.message : '生成失败';
          setMessage(text);
          updateDraft(seed.id, (item) => ({ ...item, status: 'error' }));
          outcomes.failed++;
          if (/密钥|API key|配置/.test(text)) return;
        }
      }
    }
    await Promise.all([worker(), worker()]);
    const unfinishedIds = new Set(pending.map((item) => item.id));
    if (unfinishedIds.size) {
      outcomes.failed += unfinishedIds.size;
      setDrafts((current) =>
        current.map((item) =>
          unfinishedIds.has(item.id) ? { ...item, status: 'error' } : item,
        ),
      );
    }
    generationStarted.current = false;
    if (runStateRef.current !== 'ended') {
      setWorkflowState('idle');
      setMessage(
        outcomes.failed
          ? `本批已完成 ${outcomes.completed}/${count} 款，${outcomes.failed} 款可单独点击“重试”。`
          : `本批 ${outcomes.completed}/${count} 款主图已全部生成完成。`,
      );
    }
  }

  async function ensureViews(draft: Draft) {
    if (!draft.imageUrl) return;
    if (!isCurrentDraft(draft.viewVersion) || !draft.originals || !validOriginalSet(draft.originals)) {
      setMessage('该旧稿未记录原鞋角度依据，不能直接套用当前上传照片。已有图片仍可下载，请用新版五张原鞋新建一批。');
      return;
    }
    const needsLeftInner = leftInnerNeedsRendering(draft.dna);
    const missing = [1, 4, 2, 3].filter(
      (index) => draft.viewStatus[index] !== 'generating' && (
        !draft.views[index]
        || draft.viewStatus[index] === 'error'
        || (index === 1 && needsLeftInner && draft.leftInnerMode !== 'generated')
      ),
    );
    if (!missing.length) return;
    const masterFile = await dataUrlToFile(
      draft.imageUrl,
      `${draft.id}-master.png`,
    );
    for (const index of missing) {
      if (finishedViews[index].id === 'left_inner' && !needsLeftInner) {
        const original = draft.originals.find(item => item.viewId === 'left_inner');
        if (!original) { setMessage('缺少左内侧原图，无法完成五视角。'); return; }
        const image = await fileToDataUrl(original.file);
        updateDraft(draft.id, (item) => {
          const views = [...item.views], state = [...item.viewStatus];
          views[index] = image; state[index] = 'ready';
          return { ...item, views, viewStatus: state, leftInnerMode: 'original', boundaryChecks: resetBoundaryChecks(item.boundaryChecks, index) };
        });
        continue;
      }
      const plan = planDesignImages('view', draft.originals, masterFile, undefined, finishedViews[index].id);
      if (!(await waitForDraft(draft.id))) return;
      updateDraft(draft.id, (item) => {
        const state = [...item.viewStatus];
        state[index] = 'generating';
        return { ...item, viewStatus: state };
      });
      try {
        if (index === 4) setMessage(`“${draft.name}”正在优先生成整双鞋俯视图；失败时会自动重试一次。`);
        let image = '';
        const attempts = index === 4 ? 2 : 1;
        for (let attempt = 0; attempt < attempts; attempt++) {
          try {
            image = await callDesignApiWithGeometry(
              {
                ...plan.fields,
                mode: 'view',
                theme: draft.name,
                styleDirective: draftStyleDirective(draft),
                dna: draft.dna,
                angle: draftViewLabels(draft.viewVersion)[index],
                targetView: finishedViews[index].id,
                nonce: `${draft.nonce}-${finishedViews[index].id}-${attempt}-${creativeNonce()}`,
              },
              plan.files,
            );
            break;
          } catch (error) {
            const retryable = index === 4 && attempt === 0 && !/超过 15 分钟|已停止等待/.test(error instanceof Error ? error.message : '');
            if (!retryable) throw error;
            setMessage(`“${draft.name}”俯视图第一次未完成，正在自动重试。`);
          }
        }
        if (!image) throw new Error('整双鞋俯视图未返回图片。');
        if (!(await waitForDraft(draft.id))) return;
        updateDraft(draft.id, (item) => {
          const views = [...item.views],
            state = [...item.viewStatus];
          views[index] = image;
          state[index] = 'ready';
          const boundaryChecks = resetBoundaryChecks(item.boundaryChecks, index);
          return { ...item, views, viewStatus: state, leftInnerMode: index === 1 ? 'generated' : item.leftInnerMode, boundaryChecks };
        });
      } catch (error) {
        setMessage(error instanceof Error ? error.message : '五视角生成失败');
        updateDraft(draft.id, (item) => {
          const state = [...item.viewStatus];
          state[index] = 'error';
          return { ...item, viewStatus: state };
        });
      }
    }
  }
  function selectDraft(id: string) {
    setActiveId(id);
    setPicks([]);
    setMasterRevisionPrompt('');
  }
  function toggleMaterial(id: string) {
    setSelectedMaterials((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    );
  }
  function addMaterial() {
    const name = materialName.trim(),
      examples = materialExamples.trim(),
      traits = materialTraits.trim(),
      designLogic = materialLogic.trim();
    if (!name || !examples || !traits || !designLogic) {
      setMessage('请完整填写材质名称、常见材料、视觉特点和设计规则。');
      return;
    }
    const next = [
      ...materialCatalog,
      {
        id: `custom-${crypto.randomUUID()}`,
        name,
        examples,
        traits,
        designLogic,
      },
    ];
    setMaterialCatalog(next);
    localStorage.setItem('walking-planet-materials', JSON.stringify(next));
    setMaterialName('');
    setMaterialExamples('');
    setMaterialTraits('');
    setMaterialLogic('');
    setMaterialDialog(false);
    setMessage(`已新增材质“${name}”，可立即用于设计生成。`);
  }
  function deleteMaterial(id: string) {
    const target = materialCatalog.find((item) => item.id === id);
    const next = materialCatalog.filter((item) => item.id !== id);
    setMaterialCatalog(next);
    setSelectedMaterials((current) => current.filter((item) => item !== id));
    localStorage.setItem('walking-planet-materials', JSON.stringify(next));
    setMessage(target ? `已删除材质“${target.name}”。` : '材质已删除。');
  }
  function deleteDraft(id: string) {
    deletedDraftIds.current.add(id);
    setDraftPaused(id, false);
    setDrafts((current) => current.filter((item) => item.id !== id));
    if (activeId === id) setActiveId('');
    setPicks([]);
    setMessage('该设计稿已单独删除，其他任务继续生成。');
  }
  function toggle(index: number) {
    setPicks((current) =>
      current.includes(index)
        ? current.filter((item) => item !== index)
        : [...current, index],
    );
  }
  function downloadView(index: number) {
    if (!d?.views[index]) return;
    const link = document.createElement('a');
    link.download = `${safeDesignName(d.name)}-${draftViewLabels(d?.viewVersion)[index]}.png`;
    link.href = d.views[index]!;
    link.click();
  }
  async function downloadSet() {
    if (!d || !isDeliverable(d.views, d.boundaryChecks)) { setMessage('完整交付需五张图片均标记边界合格；未检查与旧稿仍可单张下载或全部草稿导出。'); return; }
    if (!d || d.views.some((view) => !view)) {
      setMessage('请等待本设计的 5 个角度全部生成后再下载文件夹。');
      return;
    }
    try {
      const folder = safeDesignName(d.name),
        files: Record<string, Uint8Array> = {};
      await Promise.all(
        d.views.map(async (source, index) => {
          const response = await fetch(source!);
          if (!response.ok) throw new Error('图片读取失败');
          files[
            `${folder}/${String(index + 1).padStart(2, '0')}-${draftViewLabels(d?.viewVersion)[index]}.png`
          ] = new Uint8Array(await response.arrayBuffer());
        }),
      );
      const archive = zipSync(files, { level: 0 });
      const blob = new Blob(
        [
          archive.buffer.slice(
            archive.byteOffset,
            archive.byteOffset + archive.byteLength,
          ) as ArrayBuffer,
        ],
        { type: 'application/zip' },
      );
      const link = document.createElement('a');
      link.download = `${folder}.zip`;
      link.href = URL.createObjectURL(blob);
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
      setMessage(`“${d.name}”完整设计文件夹已下载。`);
    } catch {
      setMessage('文件夹打包失败，可先单张下载后重试。');
    }
  }

  async function downloadAllAsZip(available: Draft[]) {
    const files: Record<string, Uint8Array> = {};
    for (const { draft, folderName: folder } of planExportFolders(available)) {
      for (let index = 0; index < draft.views.length; index++) {
        const source = draft.views[index];
        if (!source) continue;
        const response = await fetch(source);
        if (!response.ok) throw new Error('图片读取失败');
        files[`${folder}/${folder}-${draftViewLabels(draft.viewVersion)[index]}.png`] =
          new Uint8Array(await response.arrayBuffer());
      }
    }
    const archive = zipSync(files, { level: 0 });
    const blob = new Blob(
      [
        archive.buffer.slice(
          archive.byteOffset,
          archive.byteOffset + archive.byteLength,
        ) as ArrayBuffer,
      ],
      { type: 'application/zip' },
    );
    const link = document.createElement('a');
    link.download = `行走星球-全部设计-${new Date().toISOString().slice(0, 10)}.zip`;
    link.href = URL.createObjectURL(blob);
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  async function downloadAllGenerated() {
    const available = drafts.filter((draft) => draft.views.some(Boolean));
    if (!available.length) {
      setMessage('当前还没有可下载的设计图片。');
      return;
    }
    setMessage('请选择保存位置，正在按设计名称建立独立文件夹…');
    try {
      const picker = (
        window as Window & {
          showDirectoryPicker?: (options: {
            mode: 'readwrite';
          }) => Promise<ImageDirectoryHandle>;
        }
      ).showDirectoryPicker;
      if (!picker) {
        await downloadAllAsZip(available);
        setMessage('浏览器不支持选择文件夹，已改为导出全部草稿 ZIP。');
        return;
      }
      const root = await picker({ mode: 'readwrite' });
      let total = 0;
      for (const { draft, folderName: plannedName } of planExportFolders(available)) {
        const { folder, folderName } = await createExportDirectory(root, plannedName);
        for (let index = 0; index < draft.views.length; index++) {
          const source = draft.views[index];
          if (!source) continue;
          const response = await fetch(source);
          if (!response.ok) throw new Error('图片读取失败');
          const file = await folder.getFileHandle(
            `${folderName}-${draftViewLabels(draft.viewVersion)[index]}.png`,
            { create: true },
          );
          const writable = await file.createWritable();
          await writable.write(await response.blob());
          await writable.close();
          total++;
        }
      }
      setMessage(
        `已将 ${total} 张图片保存到您选择的位置，共 ${available.length} 个设计文件夹。`,
      );
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        setMessage('已取消选择下载位置。');
        return;
      }
      try {
        await downloadAllAsZip(available);
        setMessage('文件夹保存不可用，已改为导出全部草稿 ZIP。');
      } catch {
        setMessage('全部图片下载失败，请稍后重试。');
      }
    }
  }

  async function saveCurrentToLibrary() {
    if (!d?.imageUrl || librarySaving) return;
    setLibrarySaving(true);
    setMessage(`正在将“${d.name}”沉淀为历史设计 DNA…`);
    try {
      const imageFile = await dataUrlToFile(
        d.imageUrl,
        `${safeDesignName(d.name)}-主图.png`,
      );
      const assetData = new FormData();
      assetData.append('file', imageFile);
      const upload = await fetch('/api/library/assets', {
        method: 'POST',
        body: assetData,
      });
      const asset = (await upload.json()) as { key?: string; error?: string };
      if (!upload.ok || !asset.key)
        throw new Error(asset.error || '设计主图保存失败');
      const response = await fetch('/api/library', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          name: d.name,
          category: 'historical',
          sourceType: 'generated_design',
          status: 'draft',
          summary: d.dna,
          emotion: [],
          palette: d.designDna?.colors.map(c => `${c.name} ${c.percent}%`) || [],
          composition: d.designDna?.expression || '沿原鞋外侧裁片重新映射',
          designDna: d.designDna ? { ...d.designDna, tier: 'daily', production: d.productionPlan ? d.productionPlan.regions.map(r => `${r.region}：${r.method} ${r.check}`).join('；') + '；待制作评估 / 试样；颜料适配、附着与耐折未验证。' : d.designDna.production, season: '生成候选 / 待验证', sourceNote: `本工作台生成候选；来源 DNA：${d.sourceDnaIds?.join(' / ') || '未记录'}`, evidence: '生成参数记录，不代表图片实测结果，尚未确认制作与销售。', commercialEvidence: '生成候选，未验证制作、销售或转化率。', commercialTags: ['生成候选', '待制作验证', '待销售验证'] } : undefined,
          techniques: ['颜色重组', '喷色', '手绘'],
          cultureElements: [],
          materialFit: ['按原鞋材质响应'],
          creativeRisk: 0.55,
          trendScore: 0,
          imageKey: asset.key,
          observedAt: new Date().toISOString().slice(0, 10),
        }),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error || '历史 DNA 保存失败');
      await loadLibrary();
      setMessage(`“${d.name}”已保存为待采用历史 DNA，审核启用后才参与后续设计。`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '加入设计库失败');
    } finally {
      setLibrarySaving(false);
    }
  }
  function renameActive(name: string) {
    if (d) updateDraft(d.id, (item) => ({ ...item, name }));
  }

  async function redesignMaster(instructionOverride?: string) {
    const instruction = (instructionOverride || masterRevisionPrompt).trim();
    if (!d?.imageUrl || !instruction || redesigningId) return;
    const source = d;
    if (!isCurrentDraft(source.viewVersion) || !source.originals || !validOriginalSet(source.originals)) {
      setMessage('该旧稿未绑定新版五角度原鞋记录，保留查看下载；请用新版原鞋重新生成后再修改设计稿。');
      return;
    }
    const revisionCount = drafts.filter(item => item.name.startsWith(`${source.name} · 修改稿`)).length + 1;
    const nextName = `${source.name} · 修改稿 ${revisionCount}`;
    setRedesigningId(source.id);
    setMessage(`GPT 正在根据修改意见生成“${nextName}”，原设计稿继续保留。`);
    try {
      const currentFile = await dataUrlToFile(source.imageUrl!, `${source.id}-current-master.png`);
      const plan = planDesignImages('redesign', source.originals, undefined, currentFile, 'left_outer');
      const image = await callDesignApiWithGeometry({
        ...plan.fields,
        mode: 'redesign',
        theme: nextName,
        styleDirective: draftStyleDirective(source),
        dna: source.dna,
        angle: '左鞋外侧主设计稿',
        targetView: 'left_outer',
        instruction,
        nonce: `${source.nonce}-redesign-${creativeNonce()}`,
      }, plan.files);
      const nextId = `R-${crypto.randomUUID().slice(0, 8)}`;
      const nextDraft: Draft = {
        ...source,
        id: nextId,
        name: nextName,
        dna: `${source.dna}；设计师修改要求：${instruction}`,
        fingerprint: `${source.fingerprint}|redesign|${creativeNonce()}`,
        nonce: creativeNonce(),
        status: 'ready',
        imageUrl: image,
        views: [image, ...Array(4)],
        viewStatus: ['ready', ...Array(4).fill('waiting')],
        boundaryChecks: Array(5).fill('pending'),
        revised: true,
        originals: source.originals.map(item => ({ ...item })),
      };
      setDrafts(current => [nextDraft, ...current]);
      setActiveId(nextId);
      setCenterTab('designs');
      setPicks([]);
      setMasterRevisionPrompt('');
      setMessage(`“${nextName}”已生成并作为新设计稿保留；原稿未覆盖。请先检查鞋舌与鞋口边缘。`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '设计稿修改失败，原稿保持不变。');
    } finally {
      setRedesigningId('');
    }
  }

  async function revise() {
    if (!d || !prompt.trim() || !picks.length) return;
    if (!isCurrentDraft(d.viewVersion) || !d.originals || !validOriginalSet(d.originals)) {
      setMessage('该旧稿未绑定原鞋角度记录，保留下载；请用新版原鞋照片新建一批后返修。');
      return;
    }
    if (picks.some(index => !d.views[index] || d.viewStatus[index] === 'generating')) {
      setMessage('请选择已经生成完成的照片返修；不能用外侧主图冒充尚未生成的其他角度。');
      return;
    }
    const selected = [...picks];
    const instruction = prompt.trim();
    updateDraft(d.id, (item) => {
      const state = [...item.viewStatus];
      selected.forEach((index) => {
        state[index] = 'generating';
      });
      return { ...item, viewStatus: state };
    });
    setMessage(
      `GPT 正在原位返修 ${selected.length} 张图片，参考本款原鞋与主稿。`,
    );
    const workingViews = [...d.views];
    let failed = 0;
    for (const index of selected) {
      const source = workingViews[index];
      if (!source) continue;
      try {
        const designFile = await dataUrlToFile(source, `${d.id}-${index}.png`);
        const masterFile = await dataUrlToFile(workingViews[0] || d.imageUrl!, `${d.id}-master.png`);
        const plan = planDesignImages('modify', d.originals, masterFile, designFile, finishedViews[index].id);
        const image = await callDesignApiWithGeometry(
          {
            ...plan.fields,
            mode: 'modify',
            theme: d.name,
            styleDirective: draftStyleDirective(d),
            dna: d.dna,
            angle: draftViewLabels(d?.viewVersion)[index],
            targetView: finishedViews[index].id,
            instruction,
          },
          plan.files,
        );
        workingViews[index] = image;
        updateDraft(d.id, (item) => {
          const views = [...item.views],
            state = [...item.viewStatus];
          views[index] = image;
          state[index] = 'ready';
          const boundaryChecks = resetBoundaryChecks(item.boundaryChecks, index);
          return {
            ...item,
            imageUrl: index === 0 ? image : item.imageUrl,
            views,
            viewStatus: state,
            boundaryChecks,
            status: 'ready',
          };
        });
      } catch (error) {
        failed++;
        setMessage(error instanceof Error ? error.message : '修改失败');
        updateDraft(d.id, (item) => {
          const state = [...item.viewStatus];
          state[index] = 'error';
          return { ...item, viewStatus: state };
        });
      }
    }
    if (!failed) { setPrompt(''); setPicks([]); }
    setMessage(failed ? `${selected.length - failed}/${selected.length} 张返修完成，${failed} 张失败，已保留原图和修改要求，可重试。` : '所选角度已原位返修，使用本款主稿与全部原鞋依据；请放大人工检查。');
  }

  async function regenerateViews(indices: number[] = picks) {
    if (!d?.imageUrl) return;
    if (serviceReady !== true) {
      setMessage('请先完成本设备的中转站配置，再重新生成五视图。');
      return;
    }
    if (!isCurrentDraft(d.viewVersion) || !d.originals || !validOriginalSet(d.originals)) {
      setMessage('该旧稿未绑定新版五角度原鞋记录，不能重新生成；已有图片仍可下载。');
      return;
    }
    const selected = [...new Set(indices)].filter(index =>
      index > 0
      && index < finishedViews.length
      && d.viewStatus[index] !== 'generating'
      && (index !== 1 || d.leftInnerMode === 'generated'),
    );
    if (!selected.length) {
      setMessage('左外侧是当前主设计，请在“修改当前设计稿”中重新生成；没有延续设计的左内侧继续使用上传原图。');
      return;
    }
    const masterFile = await dataUrlToFile(d.imageUrl, `${d.id}-master.png`);
    updateDraft(d.id, (item) => {
      const state = [...item.viewStatus];
      selected.forEach(index => { state[index] = 'generating'; });
      return { ...item, viewStatus: state };
    });
    setMessage(`正在重新生成 ${selected.length} 个所选角度；未选图片保持不变，慢速模型最长等待 15 分钟。`);
    const failedIndices: number[] = [];
    for (const index of selected) {
      const target = finishedViews[index].id;
      const plan = planDesignImages('view', d.originals, masterFile, undefined, target);
      try {
        let image = '';
        const attempts = index === 4 ? 2 : 1;
        for (let attempt = 0; attempt < attempts; attempt++) {
          try {
            image = await callDesignApiWithGeometry(
              {
                ...plan.fields,
                mode: 'view',
                theme: d.name,
                styleDirective: draftStyleDirective(d),
                dna: d.dna,
                angle: draftViewLabels(d.viewVersion)[index],
                targetView: target,
                nonce: `${d.nonce}-regenerate-${target}-${attempt}-${creativeNonce()}`,
              },
              plan.files,
            );
            break;
          } catch (error) {
            const retryable = index === 4 && attempt === 0 && !/超过 15 分钟|已停止等待/.test(error instanceof Error ? error.message : '');
            if (!retryable) throw error;
            setMessage(`“${d.name}”俯视图第一次未完成，正在自动重试；其他角度不受影响。`);
          }
        }
        if (!image) throw new Error('所选角度未返回图片。');
        updateDraft(d.id, (item) => {
          const views = [...item.views], state = [...item.viewStatus];
          views[index] = image;
          state[index] = 'ready';
          return {
            ...item,
            views,
            viewStatus: state,
            leftInnerMode: index === 1 ? 'generated' : item.leftInnerMode,
            boundaryChecks: resetBoundaryChecks(item.boundaryChecks, index),
          };
        });
      } catch (error) {
        failedIndices.push(index);
        updateDraft(d.id, (item) => {
          const state = [...item.viewStatus];
          state[index] = 'error';
          return { ...item, viewStatus: state };
        });
        setMessage(error instanceof Error ? error.message : '五视图重新生成失败，原图片仍保留。');
      }
    }
    setPicks(failedIndices);
    const completed = selected.length - failedIndices.length;
    setMessage(failedIndices.length
      ? `${completed}/${selected.length} 个所选角度已重新生成，${failedIndices.length} 个失败并已保留原图片，可再次重试。`
      : `${completed} 个所选角度已重新生成；未选角度保持不变，请重新进行边界检查。`);
  }
  function resetProject() {
    if (uploadBusyRef.current) return;
    setUploadFeedback(null);
    uploads.forEach((item) => item && URL.revokeObjectURL(item.url));
    setUploads(Array.from({ length: 5 }));
    setDrafts([]);
    setReady(false);
    setActiveId('');
    setBatch(0);
    setPicks([]);
    setMasterRevisionPrompt('');
    setRedesigningId('');
    setCenterTab('materials');
    setSelectedMaterials([]);
    setMessage('');
    generationStarted.current = false;
    pausedDraftIdsRef.current.clear();
    setPausedDraftIds([]);
    deletedDraftIds.current.clear();
    setWorkflowState('idle');
  }
  function saveRelaySettings() {
    const baseUrl = relayBaseUrl.trim().replace(/\/+$/, '');
    const apiKey = relayApiKey.trim();
    const model = relayModel.trim() || 'gpt-image-2';
    setSettingsError('');
    if (!baseUrl || !apiKey) {
      setSettingsError('请完整填写中转站 Base URL 和 API Key。');
      return;
    }
    if (picks.includes(1)) {
      setMessage('左内侧为上传原鞋锁定视图，不参与设计或返修。');
      return;
    }
    try {
      const parsed = new URL(baseUrl);
      if (parsed.protocol !== 'https:' || !parsed.hostname) throw new Error('invalid');
    } catch {
      setSettingsError('Base URL 必须是完整的 HTTPS 地址，例如 https://example.com/v1。');
      return;
    }
    localStorage.setItem(
      'soleform-relay',
      JSON.stringify({ baseUrl, apiKey, model }),
    );
    setRelayBaseUrl(baseUrl);
    setRelayModel(model);
    setServiceReady(true);
    setSettingsDialog(false);
    setMessage('中转站已连接，可上传五张原鞋照片开始生成。');
    generationStarted.current = false;
  }

  const completeViews = d ? d.views.filter(Boolean).length : 0;
  const regenerativePicks = d ? picks.filter(index => index > 0 && index < finishedViews.length && d.viewStatus[index] !== 'generating' && (index !== 1 || d.leftInnerMode === 'generated')) : [];
  const uploadedCount = uploads.filter((photo, index) => uploadedViewId(photo, index) === originalViews[index].id).length;
  return (
    <main className="sf4">
      <header>
        <button className="sf4-brand">
          <img src="/walking-planet-logo.png" alt="行走星球 Logo" />
          <strong>
            行走星球<small>鞋类定制设计工作台</small>
          </strong>
        </button>
        <div>
          <span>WALKING PLANET / DESIGN</span>
          <b>GPT 鞋款重构实验</b>
        </div>
        <p className={serviceReady ? '' : 'offline'}>
          <i />
          {serviceReady === null
            ? '检查生成服务'
            : serviceReady
              ? 'OpenAI 兼容中转已连接'
              : '中转服务待配置'}
        </p>
        <div className="sf4-account" title={`内部账号：${account.username}`}>
          <UserRoundCheck />
          <span>
            <b>{account.role === 'admin' ? '主管理员' : '设计账号'}</b>
            <small>{account.displayName || account.username} · @{account.username}</small>
          </span>
        </div>
        {isAdmin && (
          <Button className="sf4-user-button" variant="outline" onClick={() => setUserDialog(true)}>
            <Users />用户管理
          </Button>
        )}
        {isAdmin && (
          <Button
            className="sf4-library-button"
            variant="outline"
            onClick={() => setLibraryOpen(true)}
          >
            <Database />
            设计库 <span>{libraryEntries.length}</span>
          </Button>
        )}
        {isAdmin && (
          <Button
            className="sf4-log-button"
            variant="outline"
            onClick={() => setLogDialog(true)}
          >
            <BookOpen />
            开发日志 <span>V2.52</span>
          </Button>
        )}
        <Button
          className="sf4-config-button"
          variant="outline"
          onClick={() => setSettingsDialog(true)}
        >
          <Settings2 />
          中转站设置
        </Button>
        <Button onClick={resetProject} disabled={uploadBusy}>
          <Plus />
          新建项目
        </Button>
        <Button className="sf4-logout-button" variant="outline" onClick={() => void logoutInternalAccount()} title="退出内部账号">
          <LogOut />退出
        </Button>
      </header>
      <div className="sf4-layout">
        <aside className="sf4-upload">
          <div className="sf4-panel-title sf-upload-intro">
            <span>01 · 原鞋照片</span>
            <h2>上传 5 个视角</h2>
            <p>满 5 张后点击“开始设计”</p>
          </div>
          <div className="sf-batch-upload">
            <input id="shoe-batch-upload" type="file" accept="image/*" multiple hidden disabled={uploadBusy} onChange={event => { const files = Array.from(event.target.files || []); event.target.value = ''; void setUploadBatch(files); }} />
            <button type="button" disabled={uploadBusy} onClick={() => document.getElementById('shoe-batch-upload')?.click()}>{uploadBusy ? <LoaderCircle /> : <UploadCloud />}{uploadBusy ? '正在处理照片…' : '一次选择 5 张照片'}</button>
            <p>优先按角度文件名分配；未识别的按文件列表顺序放入。上传后可单张删除、替换。</p>
            <p>左外侧 · 左内侧 · 双脚后跟 · 整双鞋45° · 整双鞋俯视</p>
          </div>
          {uploadFeedback && <div className="sf-upload-feedback" role="status" aria-live="polite" data-error={Boolean(uploadFeedback.error)}>{uploadFeedback.text}</div>}
          <div className="sf4-slots sf-upload-slots" aria-busy={uploadBusy}>
            {uploadAngles.map((angle, index) => (
              <article
                className={uploads[index] ? 'filled' : ''}
                key={angle}
              >
                <input
                  id={`shoe-angle-${index}`}
                  hidden
                  type="file"
                  accept="image/*"
                  disabled={uploadBusy}
                  onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ''; void setUploadAt(index, file); }}
                />
                <button type="button" className="sf-photo-pick" disabled={uploadBusy} aria-label={`${uploads[index] ? '替换' : '上传'}${angle}照片`} onClick={() => document.getElementById(`shoe-angle-${index}`)?.click()}>{uploads[index] ? (
                  <img src={uploads[index].url} alt={uploadedViewId(uploads[index], index) === 'right_outer' ? '旧版右外侧原图，尚未更换' : angle} />
                ) : (
                  <FileImage />
                )}</button>
                <div className="sf-photo-info">
                  <b>{index + 1}. {angle}</b>
                  {uploads[index] && <span className="sf-photo-name" title={uploads[index].name}>{uploads[index].name}</span>}
                  <small>{uploads[index] ? uploadedViewId(uploads[index], index) !== originalViews[index].id ? '旧版右外侧 · 请更换左内侧' : uploads[index].assignedBy === 'order' ? '按列表顺序放入 · 请核对' : uploads[index].assignedBy === 'name' ? '按文件名分配 · 请核对' : '已上传' : '尚未上传'}</small>
                  <button type="button" disabled={uploadBusy} onClick={() => document.getElementById(`shoe-angle-${index}`)?.click()}>{uploads[index] ? '替换照片' : '单张上传'}</button>
                </div>
                {uploads[index] && (
                  <button
                    type="button"
                    className="sf-remove-photo"
                    aria-label={`删除${angle}照片`}
                    title={`删除${angle}照片`}
                    disabled={uploadBusy}
                    onClick={(event) => {
                      event.stopPropagation();
                      remove(index);
                    }}
                  >
                    <X />
                  </button>
                )}
              </article>
            ))}
          </div>
          {ready ? (
            <div className="sf4-success">
              <CheckCircle2 />
              <p>
                <b>5/5 上传成功</b>
                <span>下一步选择鞋面材质</span>
              </p>
            </div>
          ) : (
            <div className="sf4-pending">
              <span>{uploadedCount}/5</span>
              <p>{message || '等待上传完整照片'}</p>
            </div>
          )}
          {isAdmin && <section className="sf4-live-library" aria-labelledby="live-library-title">
            <div className="sf4-live-library-head">
              <Database />
              <div>
                <b id="live-library-title">设计库实时更新</b>
                <span>{libraryEntries.length} 条资料已同步</span>
              </div>
            </div>
            <div className="sf4-live-modes" aria-label="选择更新方式">
              <button type="button" className={liveUpdateMode === 'rule' ? 'on' : ''} onClick={() => setLiveUpdateMode('rule')}>要求／规则</button>
              <button type="button" className={liveUpdateMode === 'paired' ? 'on' : ''} onClick={() => setLiveUpdateMode('paired')}>原鞋＋成品</button>
              <button type="button" className={liveUpdateMode === 'design_only' ? 'on' : ''} onClick={() => setLiveUpdateMode('design_only')}>跨品类灵感</button>
            </div>
            <input
              className="sf4-live-name"
              value={liveUpdateName}
              onChange={(event) => setLiveUpdateName(event.target.value)}
              placeholder={liveUpdateMode === 'rule' ? '规则名称（可自动命名）' : '参考组名称（可自动命名）'}
            />
            <Textarea
              rows={4}
              value={liveUpdateText}
              onChange={(event) => setLiveUpdateText(event.target.value)}
              placeholder={liveUpdateMode === 'rule' ? '直接输入新的设计要求，例如：鞋头只允许使用一种强调色，禁止大面积覆盖网面。' : '说明照片来源、希望提取的颜色比例、构图、情绪、材质或重点位置。'}
            />
            {liveUpdateMode !== 'rule' && (
              <div className="sf4-live-files">
                {liveUpdateMode === 'paired' && (
                  <label>
                    <UploadCloud />
                    <span>{liveOriginalFiles.length ? `原鞋 ${liveOriginalFiles.length}/5` : '上传原鞋 1–5 张'}</span>
                    <input type="file" accept="image/*" multiple onChange={(event) => { setLiveOriginalFiles(Array.from(event.currentTarget.files || []).slice(0, 5)); event.currentTarget.value = ''; }} />
                  </label>
                )}
                <label>
                  <ImagePlus />
                  <span>{liveDesignFiles.length ? `参考图 ${liveDesignFiles.length}/5` : liveUpdateMode === 'paired' ? '上传成品 1–5 张' : '上传跨品类灵感图 1–5 张'}</span>
                  <input type="file" accept="image/*" multiple onChange={(event) => { setLiveDesignFiles(Array.from(event.currentTarget.files || []).slice(0, 5)); event.currentTarget.value = ''; }} />
                </label>
              </div>
            )}
            <button className="sf4-live-submit" type="button" disabled={liveUpdating} onClick={() => void submitLiveLibraryUpdate()}>
              {liveUpdating ? <LoaderCircle /> : <Sparkles />}
              {liveUpdating ? '正在同步…' : liveUpdateMode === 'rule' ? '立即启用规则' : '上传并更新设计库'}
            </button>
            <p className={/失败|请先|需要/.test(liveUpdateStatus) ? 'error' : ''}>
              {liveUpdateStatus || (liveUpdateMode === 'rule' ? '新规则会应用于之后生成的每一款设计。' : '上传后自动解构并更新完整 DNA；成功后立即用于下一批设计。')}
            </p>
          </section>}
        </aside>
        <section className="sf4-center">
          <div className="sf4-center-head">
            <div>
              <span>02 · 材质与设计</span>
              <h1>{ready ? '鞋款设计工作区' : '等待原鞋照片'}</h1>
              <p>
                {ready
                  ? '先选择鞋面材质，再让 GPT 依据对应工艺边界创作。'
                  : '请先在左侧上传完整 5 张照片。'}
              </p>
            </div>
            <div className="sf4-generate">
              <label>设计任务数量</label>
              <Select
                value={String(amount)}
                onValueChange={(value) => value && setAmount(Number(value))}
              >
                <SelectTrigger size="sm" aria-label="选择设计任务数量">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent
                  className="sf4-count-menu"
                  align="start"
                  alignItemWithTrigger={false}
                >
                  {generationCounts.map((count) => (
                    <SelectItem className="sf4-count-item" value={String(count)} key={count}>
                      {count} 款
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                className="sf4-start"
                disabled={!ready || runState === 'running'}
                onClick={() => void startDesign(amount)}
              >
                <Play />
                {runState === 'paused' ? '继续全部' : `开始全部 ${amount} 款`}
              </Button>
              <Button
                variant="outline"
                disabled={!drafts.length || runState === 'paused'}
                onClick={pauseDesign}
              >
                <Pause />
                暂停全部
              </Button>
              <Button
                className="sf4-end"
                variant="outline"
                disabled={!drafts.length}
                onClick={endDesign}
              >
                <Square />
                结束全部
              </Button>
            </div>
          </div>
          <DesignDirectionControls value={direction} onChange={setDirection} disabled={runState === 'running' || runState === 'paused'} />
          <div className="sf4-page-workspace">
            <nav className="sf4-page-navigation" aria-label="鞋类设计三个工作页面">
              <button
                type="button"
                className={centerTab === 'materials' ? 'active' : ''}
                onClick={() => setCenterTab('materials')}
              >
                <span>页面 01</span>
                <b>材质选择</b>
                <small>{selectedMaterials.length}/{materialCatalog.length} 已选</small>
              </button>
              <i />
              <button
                type="button"
                className={centerTab === 'designs' ? 'active' : ''}
                disabled={!ready || !selectedMaterials.length}
                onClick={() => setCenterTab('designs')}
              >
                <span>页面 02</span>
                <b>设计稿选择</b>
                <small>{drafts.length || amount} 款单图设计</small>
              </button>
              <i />
              <button
                type="button"
                className={centerTab === 'views' ? 'active' : ''}
                disabled={!d?.imageUrl}
                onClick={() => setCenterTab('views')}
              >
                <span>页面 03</span>
                <b>五角度成品</b>
                <small>{completeViews}/5 已生成</small>
              </button>
            </nav>
            <div className="sf4-selection-bar">
              <div>
                <b>
                  {centerTab === 'materials'
                    ? '鞋面材质分类'
                    : centerTab === 'designs'
                      ? '白底左外侧主图'
                      : d?.name || '五角度成品'}
                </b>
                <span>
                  {centerTab === 'materials'
                    ? `已选择 ${selectedMaterials.length} 项，可多选复合材质`
                    : `${drafts.filter((item) => item.imageUrl).length}/${drafts.length || amount} 款已生成`}
                </span>
              </div>
              <div>
                <Button
                  className="sf4-download-all"
                  variant="outline"
                  disabled={!drafts.some((draft) => draft.views.some(Boolean))}
                  onClick={() => void downloadAllGenerated()}
                >
                  <FolderDown />
                  选择位置下载全部
                </Button>
                <Button
                  className="sf4-delete-all"
                  variant="outline"
                  disabled={!drafts.length}
                  onClick={deleteAllDrafts}
                >
                  <Trash2 />
                  删除全部
                </Button>
              </div>
            </div>
            {centerTab === 'materials' && (
            <section className="sf4-page-content" aria-labelledby="materials-page-title">
              <div className="sf4-page-title">
                <div>
                  <span>页面 01 / 鞋面材质</span>
                  <h2 id="materials-page-title">选择原鞋表面材质</h2>
                  <p>可多选。材质规则将直接进入本批次每款 Design DNA 和 GPT 生成要求。</p>
                </div>
                {isAdmin && (
                  <Button variant="outline" onClick={() => setMaterialDialog(true)}>
                    <Plus />新增材质
                  </Button>
                )}
              </div>
              {!ready ? (
                <div className="sf4-empty">
                  <i><Sparkles /></i>
                  <h2>上传五张照片后选择材质</h2>
                  <p>上传完成后，这里会开放鞋面材质分类。</p>
                </div>
              ) : (
                <div className="sf4-materials">
                  <div className={`sf4-auto ${message ? 'busy' : ''}`}>
                    <ShieldCheck />
                    <span>{message || '可选择一种或多种实际鞋面材质，生成时自动应用对应设计规则。'}</span>
                  </div>
                  <div className="sf4-material-grid">
                    {materialCatalog.map((material, index) => {
                      const selected = selectedMaterials.includes(material.id);
                      return (
                        <button
                          type="button"
                          className={selected ? 'selected' : ''}
                          aria-pressed={selected}
                          onClick={() => toggleMaterial(material.id)}
                          key={material.id}
                        >
                          <span>0{index + 1}</span>
                          <div>
                            <h3>{material.name}</h3>
                            <p>{material.examples}</p>
                            <b>{material.traits}</b>
                            <small>{material.designLogic}</small>
                          </div>
                          <i>{selected && <Check />}</i>
                          {recommendedMaterials.includes(material.id) && (
                            <em className="sf4-material-recommended">系统推荐</em>
                          )}
                          {isAdmin && <span
                            className="sf4-material-delete"
                            role="button"
                            tabIndex={0}
                            aria-label={`删除材质 ${material.name}`}
                            onClick={(event) => {
                              event.stopPropagation();
                              deleteMaterial(material.id);
                            }}
                            onKeyDown={(event) => {
                              if (event.key === 'Enter' || event.key === ' ') {
                                event.preventDefault();
                                event.stopPropagation();
                                deleteMaterial(material.id);
                              }
                            }}
                          >
                            <Trash2 />
                          </span>}
                        </button>
                      );
                    })}
                  </div>
                  <div className="sf4-material-next">
                    <span>已选 {selectedMaterials.length} 类材质 · 设计数量 {amount} 款</span>
                    <Button disabled={!selectedMaterials.length} onClick={() => void startDesign(amount)}>
                      <Play /> 开始生成设计稿
                    </Button>
                  </div>
                </div>
              )}
            </section>
            )}
            {centerTab === 'designs' && (
            <section className="sf4-page-content" aria-labelledby="designs-page-title">
              <div className="sf4-page-title">
                <div>
                  <span>页面 02 / 设计方案</span>
                  <h2 id="designs-page-title">选择设计稿</h2>
                  <p>每款只显示一张左鞋外侧白底主图；选中后可继续生成对应五角度成品。</p>
                </div>
                <Button variant="outline" onClick={() => setCenterTab('materials')}>返回材质选择</Button>
              </div>
              {!ready || !selectedMaterials.length ? (
                <div className="sf4-empty">
                  <i><Sparkles /></i>
                  <h2>{ready ? '请先选择鞋面材质' : '请先上传五张原鞋照片'}</h2>
                  <p>完成材质选择后，GPT 才会依据正确的表面工艺边界开始设计。</p>
                  {ready && <Button onClick={() => setCenterTab('materials')}>返回选择材质</Button>}
                </div>
              ) : (
                <>
                  <div className={`sf4-auto ${message ? 'busy' : ''}`}>
                    {message && !/完成|下载/.test(message) ? <LoaderCircle /> : <ShieldCheck />}
                    <span>{message || '材质、外侧设计、鞋舌内里保护与纯白背景硬规则已启用。'}</span>
                  </div>
                  <div className="sf4-grid">
                    {drafts.map((item) => (
                      <article
                        className={`${item.id === d?.id ? 'active' : ''} ${item.status} ${pausedDraftIds.includes(item.id) ? 'paused' : ''}`}
                        onClick={() => selectDraft(item.id)}
                        key={item.id}
                      >
                        <GeneratedImage
                          src={item.imageUrl}
                          label={`${item.name}左鞋外侧主图`}
                          onZoom={item.imageUrl ? () => {
                            setActiveId(item.id);
                            setZoom({ src: item.imageUrl!, label: `${item.name} · 左外侧` });
                          } : undefined}
                        />
                        <div className="sf4-card-copy">
                          <span>{item.id} · 第 {item.batch} 批{item.revised ? ' · 修改稿' : ''}</span>
                          <div className="sf4-design-identity">
                            <p><span>设计名称</span><strong>{item.name}</strong></p>
                            <p><span>设计风格</span><strong>{item.designStyle || '旧稿未记录风格'}</strong></p>
                            {item.designPalette && <p><span>配色色系</span><strong>{item.designPalette}</strong></p>}
                          </div>
                          <strong>待制作评估 / 试样</strong>
                          {item.productionPlan && <details onClick={event => event.stopPropagation()}><summary>查看本款制作预案</summary>{item.productionPlan.regions.map(region => <p key={region.region}><b>{region.region}</b>：{region.method} {region.check}</p>)}<ol>{item.productionPlan.sequence.map(step => <li key={step}>{step}</li>)}</ol>{item.productionPlan.risks.map((risk, i) => <p key={i}>{risk}</p>)}<p>{item.productionPlan.evidence}</p></details>}
                          <p>{item.dna}</p>
                          <div>
                            <b>
                              {pausedDraftIds.includes(item.id)
                                ? '该设计已暂停'
                                : item.status === 'ready'
                                  ? 'GPT 原创白底主图'
                                  : item.status === 'error'
                                    ? '生成失败，可单独重试'
                                    : item.status === 'waiting'
                                      ? '等待进入生成队列'
                                      : '已发送中转站，网站会持续等待最多 15 分钟'}
                            </b>
                            {item.status === 'ready' && <em><Maximize2 /> 点击放大人工检查</em>}
                          </div>
                        </div>
                        <div className="sf4-card-actions">
                          <button type="button" onClick={(event) => { event.stopPropagation(); startDraft(item); }}>
                            <Play />{item.status === 'error' ? '重试' : pausedDraftIds.includes(item.id) ? '继续' : '开始'}
                          </button>
                          <button type="button" disabled={pausedDraftIds.includes(item.id)} onClick={(event) => { event.stopPropagation(); pauseDraft(item.id); }}>
                            <Pause />暂停
                          </button>
                          <button className="danger" type="button" aria-label={`删除设计稿 ${item.name}`} title="只删除这一款，不影响其他任务" onClick={(event) => { event.stopPropagation(); deleteDraft(item.id); }}>
                            <Trash2 />删除
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                </>
              )}
            </section>
            )}
            {centerTab === 'views' && (
            <section className="sf4-page-content" aria-labelledby="views-page-title">
              <div className="sf4-page-title">
                <div>
                  <span>页面 03 / 全套成品</span>
                  <h2 id="views-page-title">{d?.name || '五角度成品'}</h2>
                  <p>五张图集中对应当前设计稿；鼠标悬停可放大细节，点击可进入全屏检查。</p>
                  <p>{boundaryNotice}</p>
                </div>
                <Button variant="outline" onClick={() => setCenterTab('designs')}>返回设计稿选择</Button>
              </div>
              {d?.imageUrl ? (
                <div className="sf4-finished">
                  <div className="sf4-finished-head">
                    <div>
                      <b>{d.name}</b>
                      <span>{completeViews === 5 ? '全套 5 张已生成；逐角度标记边界后才能完整交付' : `正在建立一致视角 ${completeViews}/5`}</span>
                    </div>
                    <div>
                      <Button variant="outline" onClick={() => startDraft(d)}><Play />生成 / 继续五角度</Button>
                      {isAdmin && <Button variant="outline" disabled={librarySaving} onClick={() => void saveCurrentToLibrary()}><Database />{librarySaving ? '正在沉淀…' : '加入设计库'}</Button>}
                      <Button disabled={!isDeliverable(d.views, d.boundaryChecks)} onClick={() => void downloadSet()}><FolderDown />下载完整文件夹</Button>
                    </div>
                  </div>
                  <div className="sf4-finished-grid">
                    {draftViewLabels(d?.viewVersion).map((angle, index) => (
                      <article className={picks.includes(index) ? 'picked' : ''} onClick={() => toggle(index)} key={angle}>
                        <GeneratedImage
                          src={d.views[index]}
                          label={`${d.name}${angle}`}
                          onZoom={d.views[index] ? () => setZoom({ src: d.views[index]!, label: `${d.name} · ${angle}` }) : undefined}
                        />
                        <div>
                          <span className={picks.includes(index) ? 'on' : ''}>{picks.includes(index) && <Check />}</span>
                          <b>{angle}</b>
                          {!isCurrentDraft(d.viewVersion) && index === 1 && <small>旧版第二视角保持原标签；保留查看下载</small>}
                          <small className={`sf4-review-badge ${d.viewStatus[index]}`}>
                            {d.viewStatus[index] === 'ready' ? d.boundaryChecks?.[index] === 'passed' ? '人工标记：边界合格' : d.boundaryChecks?.[index] === 'failed' ? '人工标记：边界不合格' : '待边界人工检查' : d.viewStatus[index] === 'error' ? '生成失败' : d.viewStatus[index] === 'generating' ? '生成中 · 最长等待 15 分钟' : '等待生成'}
                          </small>
                          {isCurrentDraft(d.viewVersion) && <select aria-label={`${angle}边界检查`} disabled={!d.views[index] || d.viewStatus[index] !== 'ready'} value={d.boundaryChecks?.[index] || 'pending'} onClick={event => event.stopPropagation()} onChange={event => { const value = event.target.value as BoundaryCheck; updateDraft(d.id, item => { const checks = [...(item.boundaryChecks || Array(5).fill('pending'))]; checks[index] = value; return { ...item, boundaryChecks: checks }; }); }}><option value="pending">待边界人工检查</option><option value="passed">边界合格（人工）</option><option value="failed">边界不合格（人工）</option></select>}
                          <button aria-label={`下载${angle}`} disabled={!d.views[index]} onClick={(event) => { event.stopPropagation(); downloadView(index); }}><Download /></button>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="sf4-empty"><FileImage /><h2>请先选择一款已完成主图</h2><p>点击设计稿下方“开始”，即可在此生成和查看全套五角度成品。</p></div>
              )}
            </section>
            )}
          </div>
        </section>
        <aside className="sf4-review">
          <div className="sf4-panel-title">
            <span>03 · 设计调整</span>
            <h2>{d ? d.name : '选择设计稿'}</h2>
            <p>{d?.imageUrl ? `${d.id} · 可生成新设计稿，也可返修成品角度` : '请先在中间选择已生成的设计稿'}</p>
            {d && (
              <label className="sf4-name">
                <span>最终设计名称</span>
                <input value={d.name} onChange={(event) => renameActive(event.target.value)} placeholder="输入独立设计名称" />
              </label>
            )}
          </div>
          {d?.imageUrl ? (
            <div className="sf4-review-actions sf4-adjust-only">
              <section className="sf4-master-revision">
                <div>
                  <b>修改当前设计稿</b>
                  <span>生成一张新主稿，旧稿不覆盖</span>
                </div>
                <label htmlFor="master-revision">设计稿修改意见</label>
                <Textarea id="master-revision" rows={5} value={masterRevisionPrompt} onChange={(event) => setMasterRevisionPrompt(event.target.value)} placeholder="例如：保留当前配色，把外侧粉色线条减少一半；整片鞋舌、鞋口包边和靠近内里的上沿恢复原鞋，不得改色。" />
                <Button variant="outline" disabled={Boolean(redesigningId)} onClick={() => void redesignMaster(RESTORE_TONGUE_COLLAR_PROMPT)}>恢复鞋舌与鞋口边缘</Button>
                <small>“恢复鞋舌与鞋口边缘”会直接重新生成修复稿，只恢复上传原鞋的锁定区，其他外侧设计保持不变。生成后仍需人工放大检查。</small>
                <Button disabled={!masterRevisionPrompt.trim() || Boolean(redesigningId)} onClick={() => void redesignMaster()}><Sparkles />{redesigningId === d.id ? '正在重新生成…' : '按修改要求重新生成'}</Button>
              </section>
              <div className="sf4-adjust-divider"><span>五角度成品重新生成与返修</span></div>
              <div className="sf4-angle-section">
                <b>选择五视图角度（可多选）</b>
                <div className="sf4-angle-menu">
                  {draftViewLabels(d?.viewVersion).map((angle, index) => (
                    <button type="button" disabled={(index === 1 && d.leftInnerMode !== 'generated') || !d.views[index] || d.viewStatus[index] === 'generating'} aria-pressed={picks.includes(index)} className={picks.includes(index) ? 'on' : ''} onClick={() => toggle(index)} key={angle}>
                      {picks.includes(index) && <Check />}{angle}
                    </button>
                  ))}
                </div>
              </div>
              <span>{picks.length ? `已选择 ${picks.length} 个角度` : '请先选择需要处理的角度'}</span>
              <Button disabled={!regenerativePicks.length} onClick={() => void regenerateViews()}><Sparkles />重新生成所选角度</Button>
              <small>无需填写返修要求。系统以对应角度的上传原图为画布，延续当前左外侧主设计，只替换所选衍生角度。左外侧主稿请在上方修改；未设计的左内侧继续使用原图。</small>
              <div className="sf4-inline-revise">
                <label htmlFor="inline-revision">返修要求</label>
                <Button variant="outline" onClick={() => setPrompt("恢复锁定区：整片鞋舌（含标签、边缘与车线）、鞋口包边/滚边、靠近内里的上沿、鞋底、鞋内/内里和内侧主体按该角度原鞋恢复，去除主题色扩散；其余设计、构图和摆位不变。")}>恢复锁定区</Button>
                <Textarea id="inline-revision" rows={6} value={prompt} onChange={(event) => setPrompt(event.target.value)} placeholder="例如：45°图保留原鞋摆位，左外侧与可见右外侧延续主稿；右内侧恢复原鞋，鞋头鞋跟仅保留必要衔接。" />
                <small>当前照片作为返修画布，各自原鞋作为保护区基准；主稿只参考设计状态。系统自动核验整体轮廓和画幅，部位边界仍需人工放大检查。</small>
                <Button disabled={!picks.length || !prompt.trim()} onClick={() => void revise()}><MessageSquareText />提交原位返修</Button>
              </div>
              <Button variant="outline" onClick={() => setCenterTab('views')}><FileImage />查看五角度成品</Button>
            </div>
          ) : (
            <div className="sf4-review-empty"><MessageSquareText /><p>选中设计稿后，可在这里生成修改稿或返修五角度成品。</p></div>
          )}
        </aside>
      </div>
      <Dialog
        open={Boolean(zoom)}
        onOpenChange={(open) => !open && setZoom(null)}
      >
        <DialogContent className="sf4-zoom-dialog">
          <DialogHeader>
            <DialogTitle>{zoom?.label}</DialogTitle>
            <DialogDescription>
              点击放大检查左右方向、设计一致性、原鞋材质、保护区域和纯白背景。
            </DialogDescription>
          </DialogHeader>
          {zoom && <img src={zoom.src} alt={zoom.label} />}
        </DialogContent>
      </Dialog>
      <Dialog open={materialDialog} onOpenChange={setMaterialDialog}>
        <DialogContent className="sf4-dialog sf4-material-dialog">
          <DialogHeader>
            <DialogTitle>新增鞋面材质</DialogTitle>
            <DialogDescription>
              新材质会保存在当前浏览器，并参与之后每款设计的 Design DNA 和生成要求。
            </DialogDescription>
          </DialogHeader>
          <div className="sf4-material-form">
            <label>
              <b>材质名称</b>
              <input value={materialName} onChange={(event) => setMaterialName(event.target.value)} placeholder="例如：漆皮 / Patent Leather" />
            </label>
            <label>
              <b>常见具体材料</b>
              <input value={materialExamples} onChange={(event) => setMaterialExamples(event.target.value)} placeholder="例如：高光 PU、镜面漆皮" />
            </label>
            <label>
              <b>视觉与触感特点</b>
              <input value={materialTraits} onChange={(event) => setMaterialTraits(event.target.value)} placeholder="例如：高反光、表面完整、边缘清晰" />
            </label>
            <label>
              <b>设计与制作规则</b>
              <Textarea rows={5} value={materialLogic} onChange={(event) => setMaterialLogic(event.target.value)} placeholder="说明适合的改色、喷绘、手绘方式，以及必须保留的材质表现。" />
            </label>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setMaterialDialog(false)}>取消</Button>
            <Button onClick={addMaterial}><Plus />保存材质</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={settingsDialog} onOpenChange={setSettingsDialog}>
        <DialogContent className="sf4-dialog sf4-settings">
          <DialogHeader>
            <DialogTitle>配置 OpenAI 兼容中转站</DialogTitle>
            <DialogDescription>
              保存一次后会记住当前浏览器设备，下次打开网站自动连接；只有清除网站数据后才需重填。
            </DialogDescription>
          </DialogHeader>
          <div className="sf4-settings-fields">
            <label>
              <b>Base URL</b>
              <input
                value={relayBaseUrl}
                onChange={(event) => setRelayBaseUrl(event.target.value)}
                placeholder="https://your-relay.example.com/v1"
                autoComplete="off"
                spellCheck={false}
              />
              <small>可填写到 /v1，或填写完整的 /images/edits 地址。</small>
            </label>
            <label>
              <b>API Key</b>
              <div className="sf4-secret">
                <input
                  value={relayApiKey}
                  onChange={(event) => setRelayApiKey(event.target.value)}
                  type={showKey ? 'text' : 'password'}
                  placeholder="填写中转站 API Key"
                  autoComplete="off"
                />
                <button
                  type="button"
                  aria-label={showKey ? '隐藏 API Key' : '显示 API Key'}
                  onClick={() => setShowKey((value) => !value)}
                >
                  {showKey ? <EyeOff /> : <Eye />}
                </button>
              </div>
              <small>
                仅保存在当前浏览器设备，不写入网页代码、开发日志、设计稿或下载文件。
              </small>
            </label>
            <label>
              <b>图片模型</b>
              <input
                value={relayModel}
                onChange={(event) => setRelayModel(event.target.value)}
                placeholder="gpt-image-2"
              />
              <small>填写中转站实际支持的图片编辑模型。</small>
            </label>
          </div>
          {settingsError && <p className="sf4-settings-error" role="alert">{settingsError}</p>}
          <div className="sf4-settings-note">
            <ShieldCheck />
            <p>
              <b>{serviceReady ? '本设备配置已保存' : '尚未完成本设备配置'}</b>
              <span>这里的地址、Key 和图片模型只用于鞋款设计与角度返修；设计库照片由本项目直接解构并更新 DNA，不使用中转站。</span>
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSettingsDialog(false)}>
              稍后配置
            </Button>
            <Button onClick={saveRelaySettings}>
              <Settings2 />
              保存并记住
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={logDialog} onOpenChange={setLogDialog}>
        <DialogContent className="sf4-dialog sf4-devlog">
          <DialogHeader>
            <DialogTitle>网站开发日志</DialogTitle>
            <DialogDescription>
              每次功能、界面或接口更新都会新增版本并永久记录。
            </DialogDescription>
          </DialogHeader>
          <div className="sf4-devlog-list">
            {developmentLog.map((entry, index) => (
              <article
                key={entry.version}
                className={index === 0 ? 'latest' : ''}
              >
                <div>
                  <b>{entry.version}</b>
                  <span>{entry.date}</span>
                  {index === 0 && <em>当前开发版</em>}
                </div>
                <h3>{entry.title}</h3>
                <ul>
                  {entry.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
          <DialogFooter>
            <Button onClick={() => setLogDialog(false)}>关闭日志</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {isAdmin && <DesignLibrary
          open={libraryOpen}
          onOpenChange={setLibraryOpen}
          entries={libraryEntries}
          onReload={async () => { await loadLibrary(); }}
          onAnalyze={runLibraryAnalysis}
          onAnalyzeAll={runAllLibraryAnalysis}
          analyzingIds={analyzingIds}
          batchAnalyzing={batchAnalyzing}
          onNotice={setMessage}
        />}
      {isAdmin && <UserManagementDialog open={userDialog} onOpenChange={setUserDialog} currentUserId={account.id} />}
    </main>
  );
}

export default function Home() {
  return <InternalAccessGate>{(account) => <ShoeWorkspace account={account} />}</InternalAccessGate>;
}
