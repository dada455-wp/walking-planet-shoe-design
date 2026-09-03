'use client';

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
  Maximize2,
  MessageSquareText,
  Plus,
  RefreshCw,
  Settings2,
  ShieldCheck,
  Sparkles,
  UploadCloud,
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
import type { LibraryEntry } from '@/lib/library-db';

type Upload = { file: File; url: string; name: string };
type Status = 'waiting' | 'generating' | 'ready' | 'error';
type ReviewResult = {
  status: 'waiting' | 'reviewing' | 'passed' | 'failed' | 'unavailable';
  score?: number;
  issues: string[];
  summary?: string;
};
type Draft = {
  id: string;
  name: string;
  dna: string;
  fingerprint: string;
  nonce: string;
  batch: number;
  status: Status;
  imageUrl?: string;
  views: Array<string | undefined>;
  viewStatus: Array<Status>;
  reviews: ReviewResult[];
  revised?: boolean;
};

const uploadAngles = [
  '左外侧',
  '右外侧',
  '俯视图',
  '脚后跟图',
  '整双鞋 45°（右外侧 + 左内侧）',
];
const designAngles = ['左外侧', '右外侧', '45°', '俯视', '后跟'];
const designSourceIndexes = [0, 1, 4, 2, 3];
const generationCounts = [1, 3, 5, 10, 15, 20];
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
  '皮面清晰颜料边缘',
  '干刷手绘笔触',
  '细颗粒空气喷绘',
  '局部滴落与飞溅',
  '半透明色层叠印',
  '极细手绘轮廓线',
  '遮罩式硬边分色',
  '低密度噪点过渡',
  '材料反光差异强化',
] as const;
const symbols = [
  '原创行星轨迹符号',
  '抽象声波编码',
  '无文字几何坐标',
  '原创速度箭头组',
  '拆解式星芒标记',
  '非品牌化数字节奏',
  '抽象磁力线',
  '手绘能量节点',
  '微型网格断片',
  '无角色潮流图腾',
] as const;
const energies = [
  '冷静克制',
  '高速强烈',
  '未来实验',
  '街头手作',
  '自然有机',
  '夜间机能',
] as const;
const distributions = [
  '主色 55% / 辅色 30% / 强调色 15%',
  '主色 65% / 辅色 25% / 强调色 10%',
  '原鞋留白 50% / 主题色 35% / 强调色 15%',
  '双主色各 40% / 中性色 20%',
  '低饱和底色 70% / 高亮信号色 30%',
] as const;
const logoTreatments = [
  'Logo 保持原比例，仅改变颜色形成清晰对比',
  'Logo 适度放大 8%，颜色与强调色呼应',
  'Logo 适度放大 12%，保留完整轮廓',
  'Logo 低对比融入主色但仍清晰可识别',
] as const;
const toeTreatments = [
  '鞋头延续主色但不增加图案',
  '鞋头只做轻微渐变以连接外侧主题',
  '鞋头保留原色作为留白',
  '鞋头使用强调色小面积收口',
] as const;
const developmentLog = [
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
function draftSeed(
  index: number,
  batch: number,
  used: Set<string>,
  library: LibraryEntry[],
): Draft {
  let fingerprint = '',
    name = '',
    dna = '';
  do {
    const palette = randomPick(palettes),
      composition = randomPick(compositions),
      techniqueA = randomPick(techniques);
    let techniqueB = randomPick(techniques);
    while (techniqueB === techniqueA) techniqueB = randomPick(techniques);
    const symbol = randomPick(symbols),
      energy = randomPick(energies),
      distribution = randomPick(distributions),
      logo = randomPick(logoTreatments),
      toe = randomPick(toeTreatments);
    const reference = library.length ? randomPick(library) : undefined;
    const libraryIdea = reference
      ? `；设计库灵感：${reference.name}（${reference.summary}）；参考情绪：${reference.emotion.join('、')}；参考文化元素：${reference.cultureElements.join('、')}；参考构图：${reference.composition}；只提取视觉关系，不复制来源作品`
      : '';
    fingerprint = [
      palette,
      composition,
      techniqueA,
      techniqueB,
      symbol,
      energy,
      distribution,
      logo,
      toe,
      reference?.id || 'no-library',
    ].join('|');
    name = `${randomPick(nameStarts)}${randomPick(nameEnds)} · ${String(randomIndex(900) + 100)}`;
    dna = `情绪：${energy}；配色：${palette}；比例：${distribution}；构图：${composition}；工艺：${techniqueA} + ${techniqueB}；符号：${symbol}；${logo}；${toe}${libraryIdea}`;
  } while (used.has(fingerprint));
  used.add(fingerprint);
  return {
    id: `B${String(batch).padStart(2, '0')}-${String(index + 1).padStart(2, '0')}`,
    name,
    dna,
    fingerprint,
    nonce: creativeNonce(),
    batch,
    status: 'waiting',
    views: Array(5),
    viewStatus: Array(5).fill('waiting'),
    reviews: Array.from({ length: 5 }, () => ({
      status: 'waiting',
      issues: [],
    })),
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

async function callDesignApi(fields: Record<string, string>, files: File[]) {
  const form = new FormData();
  Object.entries(fields).forEach(([key, value]) => form.append(key, value));
  const savedRelay = localStorage.getItem('soleform-relay');
  if (savedRelay) {
    const relay = JSON.parse(savedRelay) as {
      baseUrl?: string;
      apiKey?: string;
      model?: string;
    };
    if (relay.baseUrl) form.append('relayBaseUrl', relay.baseUrl);
    if (relay.apiKey) form.append('relayApiKey', relay.apiKey);
    if (relay.model) form.append('relayModel', relay.model);
  }
  files.forEach((file) => form.append('images', file, file.name));
  const response = await fetch('/api/design', { method: 'POST', body: form });
  const result = (await response.json()) as { image?: string; error?: string };
  if (!response.ok || !result.image)
    throw new Error(result.error || 'GPT 图片生成失败');
  return result.image;
}

async function callReviewApi(
  angle: string,
  files: File[],
): Promise<ReviewResult> {
  try {
    const savedRelay = localStorage.getItem('soleform-relay');
    if (!savedRelay)
      return { status: 'unavailable', issues: ['未配置视觉审稿模型'] };
    const relay = JSON.parse(savedRelay) as {
      baseUrl?: string;
      apiKey?: string;
      textModel?: string;
    };
    const form = new FormData();
    if (relay.baseUrl) form.append('relayBaseUrl', relay.baseUrl);
    if (relay.apiKey) form.append('relayApiKey', relay.apiKey);
    if (relay.textModel) form.append('relayReviewModel', relay.textModel);
    form.append('angle', angle);
    files.slice(0, 4).forEach((file) => form.append('images', file, file.name));
    const response = await fetch('/api/review', { method: 'POST', body: form });
    const result = (await response.json()) as {
      passed?: boolean;
      score?: number;
      issues?: string[];
      summary?: string;
      error?: string;
    };
    if (!response.ok)
      return {
        status: 'unavailable',
        issues: [result.error || '视觉审稿服务不可用'],
      };
    return {
      status: result.passed ? 'passed' : 'failed',
      score: result.score,
      issues: result.issues || [],
      summary: result.summary,
    };
  } catch (error) {
    return {
      status: 'unavailable',
      issues: [error instanceof Error ? error.message : '视觉审稿服务不可用'],
    };
  }
}

async function reviewAndCorrect({
  image,
  angle,
  theme,
  dna,
  target,
  siblings = [],
}: {
  image: string;
  angle: string;
  theme: string;
  dna: string;
  target: File;
  siblings?: File[];
}) {
  let candidate = image;
  let candidateFile = await dataUrlToFile(candidate, `${angle}-candidate.png`);
  let review = await callReviewApi(angle, [candidateFile, target, ...siblings]);
  if (review.status === 'failed') {
    candidate = await callDesignApi(
      {
        mode: 'repair',
        theme,
        dna,
        angle,
        instruction: `视觉审稿发现以下硬规则问题，请逐项修复：${review.issues.join('；')}`,
      },
      [candidateFile, target, ...siblings].slice(0, 6),
    );
    candidateFile = await dataUrlToFile(candidate, `${angle}-corrected.png`);
    review = await callReviewApi(angle, [candidateFile, target, ...siblings]);
  }
  return { image: candidate, review };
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
          <span>GPT 创作中</span>
        </div>
      )}
    </div>
  );
}

export default function Home() {
  const [uploads, setUploads] = useState<Upload[]>([]),
    [ready, setReady] = useState(false),
    [drafts, setDrafts] = useState<Draft[]>([]);
  const [activeId, setActiveId] = useState(''),
    [batch, setBatch] = useState(0),
    [amount, setAmount] = useState(5),
    [picks, setPicks] = useState<number[]>([]);
  const [settingsDialog, setSettingsDialog] = useState(false),
    [logDialog, setLogDialog] = useState(false),
    [libraryOpen, setLibraryOpen] = useState(false),
    [showKey, setShowKey] = useState(false);
  const [zoom, setZoom] = useState<{
    src: string;
    label: string;
    review?: ReviewResult;
  } | null>(null);
  const [prompt, setPrompt] = useState(''),
    [serviceReady, setServiceReady] = useState<boolean | null>(null),
    [message, setMessage] = useState('');
  const [relayBaseUrl, setRelayBaseUrl] = useState(''),
    [relayApiKey, setRelayApiKey] = useState(''),
    [relayModel, setRelayModel] = useState('gpt-image-2'),
    [relayTextModel, setRelayTextModel] = useState('gpt-4.1-mini');
  const [libraryEntries, setLibraryEntries] = useState<LibraryEntry[]>([]),
    [librarySaving, setLibrarySaving] = useState(false);
  const generationStarted = useRef(false),
    trendStarted = useRef(false),
    imageSignatures = useRef(new Set<string>()),
    input = useRef<HTMLInputElement>(null);
  const d = drafts.find((item) => item.id === activeId) || drafts[0];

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
          textModel?: string;
        };
        if (relay.baseUrl && relay.apiKey) {
          setRelayBaseUrl(relay.baseUrl);
          setRelayApiKey(relay.apiKey);
          setRelayModel(relay.model || 'gpt-image-2');
          setRelayTextModel(relay.textModel || 'gpt-4.1-mini');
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
    void loadLibrary();
  }, []);
  useEffect(() => {
    if (serviceReady !== true || trendStarted.current) return;
    const today = new Date().toISOString().slice(0, 10);
    if (localStorage.getItem('soleform-trend-refresh') === today) return;
    trendStarted.current = true;
    void refreshDailyTrends(false);
  }, [serviceReady]);
  useEffect(() => {
    if (uploads.length !== 5 || generationStarted.current) return;
    setReady(true);
    if (serviceReady === false) {
      setMessage('请在后台配置中转站 Base URL 和 API Key，随后即可自动生成。');
      return;
    }
    if (serviceReady === true) {
      generationStarted.current = true;
      void generateBatch(amount, uploads);
    }
  }, [uploads, serviceReady]);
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
            '在五张原鞋照片都已上传后，调用 GPT 继续生成 1、3、5、10、15 或 20 款独立鞋款主题主图。',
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
              throw new Error('count 必须是 1、3、5、10、15 或 20。');
            if (uploads.length !== 5)
              throw new Error('请先在页面左侧上传完整五张原鞋照片。');
            setAmount(count);
            await generateBatch(count);
            return { started: true, count, batch: batch + 1 };
          },
        },
        { signal: lifecycle.signal },
      ),
    ).catch(() => undefined);
    return () => lifecycle.abort();
  }, [uploads, batch]);

  async function add(files: FileList | null) {
    if (!files) return;
    setMessage('正在整理上传照片…');
    const selected = Array.from(files).slice(0, 5 - uploads.length);
    const prepared = await Promise.all(
      selected.map(async (file) => {
        const compressed = await compressImage(file);
        return {
          file: compressed,
          url: URL.createObjectURL(compressed),
          name: file.name,
        };
      }),
    );
    setUploads((current) => [...current, ...prepared].slice(0, 5));
    setMessage('');
  }
  function remove(index: number) {
    setUploads((current) => {
      const item = current[index];
      if (item) URL.revokeObjectURL(item.url);
      return current.filter((_, itemIndex) => itemIndex !== index);
    });
    setReady(false);
    generationStarted.current = false;
  }
  function updateDraft(id: string, updater: (draft: Draft) => Draft) {
    setDrafts((current) =>
      current.map((item) => (item.id === id ? updater(item) : item)),
    );
  }
  async function loadLibrary() {
    try {
      const response = await fetch('/api/library');
      const result = (await response.json()) as { entries?: LibraryEntry[] };
      if (response.ok) setLibraryEntries(result.entries || []);
    } catch {
      setMessage('设计库暂时无法读取，基础随机设计仍可继续使用。');
    }
  }
  async function refreshDailyTrends(force: boolean) {
    try {
      const saved = localStorage.getItem('soleform-relay');
      if (!saved) return;
      const relay = JSON.parse(saved) as {
        baseUrl?: string;
        apiKey?: string;
        textModel?: string;
      };
      const response = await fetch('/api/trends', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          baseUrl: relay.baseUrl,
          apiKey: relay.apiKey,
          textModel: relay.textModel || 'gpt-4.1-mini',
          force,
        }),
      });
      if (response.ok) {
        localStorage.setItem(
          'soleform-trend-refresh',
          new Date().toISOString().slice(0, 10),
        );
        await loadLibrary();
      }
    } catch {
      /* manual refresh remains available in the design library */
    }
  }

  async function generateBatch(count: number, sourceUploads = uploads) {
    if (sourceUploads.length !== 5) return;
    if (serviceReady === false) {
      setMessage('请在后台配置中转站 Base URL 和 API Key，随后即可自动生成。');
      return;
    }
    const nextBatch = batch + 1;
    setBatch(nextBatch);
    const used = new Set(drafts.map((item) => item.fingerprint));
    const activeLibrary = libraryEntries.filter(
      (item) => item.status === 'active',
    );
    const seeds = Array.from({ length: count }, (_, index) =>
      draftSeed(index, nextBatch, used, activeLibrary),
    );
    const avoid = drafts
      .slice(0, 12)
      .map((item) => `${item.name}：${item.dna}`)
      .join(' | ');
    setDrafts((current) => [...seeds, ...current]);
    setActiveId(seeds[0].id);
    setMessage(`GPT 正在创作 ${count} 款独立主题，可先查看已完成的设计。`);
    let cursor = 0;
    async function worker() {
      while (cursor < seeds.length) {
        const seed = seeds[cursor++];
        updateDraft(seed.id, (item) => ({ ...item, status: 'generating' }));
        try {
          let image = '';
          for (let attempt = 0; attempt < 3; attempt++) {
            image = await callDesignApi(
              {
                mode: 'master',
                theme: seed.name,
                dna: seed.dna,
                angle: '左鞋外侧主图',
                nonce: `${seed.nonce}-${attempt}-${creativeNonce()}`,
                avoid,
              },
              sourceUploads.map((item) => item.file),
            );
            const signature = `${image.length}:${image.slice(0, 80)}:${image.slice(-80)}`;
            if (!imageSignatures.current.has(signature)) {
              imageSignatures.current.add(signature);
              break;
            }
            if (attempt === 2)
              throw new Error('生成结果与旧稿完全重复，请再次发布任务。');
          }
          updateDraft(seed.id, (item) => {
            const reviews = [...item.reviews];
            reviews[0] = { status: 'reviewing', issues: [] };
            return { ...item, reviews };
          });
          const checked = await reviewAndCorrect({
            image,
            angle: designAngles[0],
            theme: seed.name,
            dna: seed.dna,
            target: sourceUploads[0].file,
          });
          image = checked.image;
          updateDraft(seed.id, (item) => {
            const views = [...item.views],
              viewStatus = [...item.viewStatus],
              reviews = [...item.reviews];
            views[0] = image;
            viewStatus[0] = 'ready';
            reviews[0] = checked.review;
            return {
              ...item,
              imageUrl: image,
              views,
              viewStatus,
              reviews,
              status: 'ready',
            };
          });
        } catch (error) {
          const text = error instanceof Error ? error.message : '生成失败';
          setMessage(text);
          updateDraft(seed.id, (item) => ({ ...item, status: 'error' }));
          if (/密钥|API key|配置/.test(text)) return;
        }
      }
    }
    await Promise.all([worker(), worker()]);
    setMessage((current) =>
      /密钥|配置/.test(current) ? current : '本批主图已生成完成。',
    );
  }

  async function ensureViews(draft: Draft) {
    if (!draft.imageUrl) return;
    const missing = [1, 2, 3, 4].filter(
      (index) =>
        !draft.views[index] && draft.viewStatus[index] !== 'generating',
    );
    if (!missing.length) return;
    const masterFile = await dataUrlToFile(
      draft.imageUrl,
      `${draft.id}-master.png`,
    );
    const workingViews = [...draft.views];
    for (const index of missing) {
      updateDraft(draft.id, (item) => {
        const state = [...item.viewStatus],
          reviews = [...item.reviews];
        state[index] = 'generating';
        reviews[index] = { status: 'reviewing', issues: [] };
        return { ...item, viewStatus: state, reviews };
      });
      try {
        const sourceIndex = designSourceIndexes[index];
        const siblingFiles: File[] = [];
        for (
          let siblingIndex = 1;
          siblingIndex < workingViews.length && siblingFiles.length < 3;
          siblingIndex++
        ) {
          if (siblingIndex !== index && workingViews[siblingIndex])
            siblingFiles.push(
              await dataUrlToFile(
                workingViews[siblingIndex]!,
                `${draft.id}-${designAngles[siblingIndex]}.png`,
              ),
            );
        }
        let image = await callDesignApi(
          {
            mode: 'view',
            theme: draft.name,
            dna: draft.dna,
            angle: designAngles[index],
          },
          [masterFile, uploads[sourceIndex].file, ...siblingFiles],
        );
        const checked = await reviewAndCorrect({
          image,
          angle: designAngles[index],
          theme: draft.name,
          dna: draft.dna,
          target: uploads[sourceIndex].file,
          siblings: [masterFile, ...siblingFiles].slice(0, 2),
        });
        image = checked.image;
        workingViews[index] = image;
        updateDraft(draft.id, (item) => {
          const views = [...item.views],
            state = [...item.viewStatus],
            reviews = [...item.reviews];
          views[index] = image;
          state[index] = 'ready';
          reviews[index] = checked.review;
          return { ...item, views, viewStatus: state, reviews };
        });
      } catch (error) {
        setMessage(error instanceof Error ? error.message : '五视角生成失败');
        updateDraft(draft.id, (item) => {
          const state = [...item.viewStatus],
            reviews = [...item.reviews];
          state[index] = 'error';
          reviews[index] = { status: 'failed', issues: ['图片生成或审稿失败'] };
          return { ...item, viewStatus: state, reviews };
        });
      }
    }
  }
  function selectDraft(id: string) {
    setActiveId(id);
    setPicks([]);
    const selected = drafts.find((item) => item.id === id);
    if (selected?.status === 'ready') void ensureViews(selected);
  }
  function toggle(index: number) {
    setPicks((current) =>
      current.includes(index)
        ? current.filter((item) => item !== index)
        : [...current, index],
    );
  }
  function safeDesignName(name: string) {
    return (
      name
        .trim()
        .replace(/[<>:"/\\|?*\u0000-\u001f]/g, '-')
        .replace(/[. ]+$/g, '') || '未命名设计'
    );
  }
  function downloadView(index: number) {
    if (!d?.views[index]) return;
    const link = document.createElement('a');
    link.download = `${safeDesignName(d.name)}-${designAngles[index]}.png`;
    link.href = d.views[index]!;
    link.click();
  }
  async function downloadSet() {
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
            `${folder}/${String(index + 1).padStart(2, '0')}-${designAngles[index]}.png`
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
          status: 'active',
          summary: d.dna,
          emotion: [],
          palette: [],
          composition: '沿原鞋外侧裁片重新映射',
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
      setMessage(`“${d.name}”已加入设计库，其他鞋款可抽取并重新映射。`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '加入设计库失败');
    } finally {
      setLibrarySaving(false);
    }
  }
  function renameActive(name: string) {
    if (d) updateDraft(d.id, (item) => ({ ...item, name }));
  }

  async function revise() {
    if (!d || !prompt.trim() || !picks.length) return;
    const selected = [...picks];
    const instruction = prompt.trim();
    updateDraft(d.id, (item) => {
      const state = [...item.viewStatus],
        reviews = [...item.reviews];
      selected.forEach((index) => {
        state[index] = 'generating';
        reviews[index] = { status: 'reviewing', issues: [] };
      });
      return { ...item, viewStatus: state, reviews };
    });
    setMessage(
      `GPT 正在原位返修 ${selected.length} 张图片，并与其他角度校对。`,
    );
    const workingViews = [...d.views];
    for (const index of selected) {
      const source = workingViews[index] || d.imageUrl;
      if (!source) continue;
      try {
        const designFile = await dataUrlToFile(source, `${d.id}-${index}.png`);
        const siblingFiles: File[] = [];
        for (
          let siblingIndex = 0;
          siblingIndex < workingViews.length && siblingFiles.length < 4;
          siblingIndex++
        ) {
          if (siblingIndex !== index && workingViews[siblingIndex])
            siblingFiles.push(
              await dataUrlToFile(
                workingViews[siblingIndex]!,
                `${d.id}-${designAngles[siblingIndex]}.png`,
              ),
            );
        }
        let image = await callDesignApi(
          {
            mode: 'modify',
            theme: d.name,
            dna: d.dna,
            angle: designAngles[index],
            instruction,
          },
          [
            designFile,
            uploads[designSourceIndexes[index]].file,
            ...siblingFiles,
          ].slice(0, 6),
        );
        const checked = await reviewAndCorrect({
          image,
          angle: designAngles[index],
          theme: d.name,
          dna: d.dna,
          target: uploads[designSourceIndexes[index]].file,
          siblings: siblingFiles.slice(0, 2),
        });
        image = checked.image;
        workingViews[index] = image;
        updateDraft(d.id, (item) => {
          const views = [...item.views],
            state = [...item.viewStatus],
            reviews = [...item.reviews];
          views[index] = image;
          state[index] = 'ready';
          reviews[index] = checked.review;
          return {
            ...item,
            imageUrl: index === 0 ? image : item.imageUrl,
            views,
            viewStatus: state,
            reviews,
            status: 'ready',
          };
        });
      } catch (error) {
        setMessage(error instanceof Error ? error.message : '修改失败');
        updateDraft(d.id, (item) => {
          const state = [...item.viewStatus],
            reviews = [...item.reviews];
          state[index] = 'error';
          reviews[index] = { status: 'failed', issues: ['返修失败'] };
          return { ...item, viewStatus: state, reviews };
        });
      }
    }
    setPrompt('');
    setPicks([]);
    setMessage('所选角度已在原位置完成返修，并结合其他视角重新审稿。');
  }
  function resetProject() {
    uploads.forEach((item) => URL.revokeObjectURL(item.url));
    setUploads([]);
    setDrafts([]);
    setReady(false);
    setActiveId('');
    setBatch(0);
    setPicks([]);
    setMessage('');
    generationStarted.current = false;
  }
  function saveRelaySettings() {
    const baseUrl = relayBaseUrl.trim().replace(/\/+$/, '');
    const apiKey = relayApiKey.trim();
    const model = relayModel.trim() || 'gpt-image-2';
    if (!baseUrl || !apiKey) {
      setMessage('请完整填写中转站 Base URL 和 API Key。');
      return;
    }
    if (!/^https:\/\//i.test(baseUrl)) {
      setMessage('线上中转站 Base URL 必须使用 https:// 地址。');
      return;
    }
    const textModel = relayTextModel.trim() || 'gpt-4.1-mini';
    localStorage.setItem(
      'soleform-relay',
      JSON.stringify({ baseUrl, apiKey, model, textModel }),
    );
    setRelayBaseUrl(baseUrl);
    setRelayModel(model);
    setServiceReady(true);
    setSettingsDialog(false);
    setMessage('中转站已连接，可上传五张原鞋照片开始生成。');
    generationStarted.current = false;
  }

  const completeViews = d ? d.views.filter(Boolean).length : 0;
  const passedViews = d
    ? d.reviews.filter((review) => review.status === 'passed').length
    : 0;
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
        <Button
          className="sf4-library-button"
          variant="outline"
          onClick={() => setLibraryOpen(true)}
        >
          <Database />
          设计库 <span>{libraryEntries.length}</span>
        </Button>
        <Button
          className="sf4-log-button"
          variant="outline"
          onClick={() => setLogDialog(true)}
        >
          <BookOpen />
          开发日志 <span>V2.0</span>
        </Button>
        <Button
          className="sf4-config-button"
          variant="outline"
          onClick={() => setSettingsDialog(true)}
        >
          <Settings2 />
          中转站设置
        </Button>
        <Button onClick={resetProject}>
          <Plus />
          新建项目
        </Button>
      </header>
      <div className="sf4-layout">
        <aside className="sf4-upload">
          <div className="sf4-panel-title">
            <span>01 · 原鞋照片</span>
            <h2>上传 5 个视角</h2>
            <p>满 5 张后自动调用 GPT 创作</p>
          </div>
          <input
            ref={input}
            hidden
            multiple
            type="file"
            accept="image/*"
            onChange={(event) => void add(event.target.files)}
          />
          <button className="sf4-drop" onClick={() => input.current?.click()}>
            {uploads.length === 0 ? (
              <>
                <i>
                  <UploadCloud />
                </i>
                <b>选择或拖入照片</b>
                <span>按下方顺序一次选择 5 张</span>
              </>
            ) : (
              <>
                <i>
                  <ImagePlus />
                </i>
                <b>补充原鞋照片</b>
                <span>{uploads.length}/5 已上传</span>
              </>
            )}
          </button>
          <div className="sf4-slots">
            {uploadAngles.map((angle, index) => (
              <article
                className={uploads[index] ? 'filled' : ''}
                key={angle}
                onClick={() => !uploads[index] && input.current?.click()}
              >
                {uploads[index] ? (
                  <img src={uploads[index].url} alt={angle} />
                ) : (
                  <FileImage />
                )}
                <div>
                  <span>0{index + 1}</span>
                  <b>{angle}</b>
                  <small>{uploads[index] ? '上传成功' : '未上传'}</small>
                </div>
                {uploads[index] && (
                  <button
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
                <span>已自动开始设计</span>
              </p>
            </div>
          ) : (
            <div className="sf4-pending">
              <span>{uploads.length}/5</span>
              <p>{message || '等待上传完整照片'}</p>
            </div>
          )}
        </aside>
        <section className="sf4-center">
          <div className="sf4-center-head">
            <div>
              <span>02 · GPT 设计主图</span>
              <h1>{ready ? '左鞋外侧设计主图' : '等待原鞋照片'}</h1>
              <p>
                {ready
                  ? '纯白背景大图；每次发布任务都会随机生成全新设计。'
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
                    <SelectItem
                      className="sf4-count-item"
                      value={String(count)}
                      key={count}
                    >
                      {count} 款
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                disabled={!ready}
                onClick={() => void generateBatch(amount)}
              >
                <RefreshCw />按 {amount} 款随机设计
              </Button>
            </div>
          </div>
          {!ready ? (
            <div className="sf4-empty">
              <i>
                <Sparkles />
              </i>
              <h2>第 5 张上传后自动开始</h2>
              <p>系统内部完成材质和结构分析，按上方数量直接生成白底设计图。</p>
            </div>
          ) : (
            <>
              <div className={`sf4-auto ${message ? 'busy' : ''}`}>
                {message && !/完成|下载/.test(message) ? (
                  <LoaderCircle />
                ) : (
                  <ShieldCheck />
                )}
                <span>
                  {message || '外侧设计、鞋舌内里保护与纯白背景硬规则已启用。'}
                </span>
              </div>
              <div className="sf4-grid">
                {drafts.map((item) => (
                  <article
                    className={`${item.id === d?.id ? 'active' : ''} ${item.status}`}
                    onClick={() => selectDraft(item.id)}
                    key={item.id}
                  >
                    <GeneratedImage
                      src={item.imageUrl}
                      label={`${item.name}左鞋外侧主图`}
                      onZoom={
                        item.imageUrl
                          ? () => {
                              setActiveId(item.id);
                              setZoom({
                                src: item.imageUrl!,
                                label: `${item.name} · 左外侧`,
                                review: item.reviews[0],
                              });
                            }
                          : undefined
                      }
                    />
                    <div className="sf4-card-copy">
                      <span>
                        {item.id} · 第 {item.batch} 批
                        {item.revised ? ' · 修改稿' : ''}
                      </span>
                      <h2>{item.name}</h2>
                      <p>{item.dna}</p>
                      <div>
                        <b>
                          {item.status === 'ready'
                            ? 'GPT 原创白底主图'
                            : item.status === 'error'
                              ? '生成失败'
                              : '正在生成'}
                        </b>
                        {item.status === 'ready' && (
                          <em>
                            <ShieldCheck />
                            {item.reviews[0]?.status === 'passed'
                              ? '自动审稿通过'
                              : item.reviews[0]?.status === 'failed'
                                ? '需要人工复核'
                                : item.reviews[0]?.status === 'unavailable'
                                  ? '审稿模型待配置'
                                  : '内部审稿中'}
                          </em>
                        )}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}
        </section>
        <aside className="sf4-review">
          <div className="sf4-panel-title">
            <span>03 · 指定角度返修</span>
            <h2>{d ? d.name : '选择设计稿'}</h2>
            <p>
              {d?.imageUrl
                ? `${d.id} · 可一次选择多个角度`
                : '点击中间已生成的主图'}
            </p>
            {d && (
              <label className="sf4-name">
                <span>最终设计名称</span>
                <input
                  value={d.name}
                  onChange={(event) => renameActive(event.target.value)}
                  placeholder="输入独立设计名称"
                />
              </label>
            )}
          </div>
          {d?.imageUrl ? (
            <>
              <div className="sf4-angle-section">
                <b>指定返修角度（可多选）</b>
                <div className="sf4-angle-menu">
                  {designAngles.map((angle, index) => (
                    <button
                      type="button"
                      aria-pressed={picks.includes(index)}
                      className={picks.includes(index) ? 'on' : ''}
                      onClick={() => toggle(index)}
                      key={angle}
                    >
                      {picks.includes(index) && <Check />}
                      {angle}
                    </button>
                  ))}
                </div>
              </div>
              <div className="sf4-review-list">
                {designAngles.map((angle, index) => (
                  <article
                    className={picks.includes(index) ? 'picked' : ''}
                    onClick={() => toggle(index)}
                    key={angle}
                  >
                    <GeneratedImage
                      src={d.views[index]}
                      label={`${d.name}${angle}`}
                      mini
                      onZoom={
                        d.views[index]
                          ? () =>
                              setZoom({
                                src: d.views[index]!,
                                label: `${d.name} · ${angle}`,
                                review: d.reviews[index],
                              })
                          : undefined
                      }
                    />
                    <div>
                      <span>{picks.includes(index) ? <Check /> : <i />}</span>
                      <b>
                        {angle}
                        <small
                          className={`sf4-review-badge ${d.reviews[index]?.status || 'waiting'}`}
                        >
                          {d.reviews[index]?.status === 'passed'
                            ? `审稿通过 ${d.reviews[index].score || ''}`
                            : d.reviews[index]?.status === 'failed'
                              ? '审稿未通过'
                              : d.reviews[index]?.status === 'unavailable'
                                ? '需人工复核'
                                : d.reviews[index]?.status === 'reviewing'
                                  ? '内部审稿中'
                                  : '等待生成'}
                        </small>
                      </b>
                    </div>
                    <button
                      aria-label={`下载${angle}`}
                      disabled={!d.views[index]}
                      onClick={(event) => {
                        event.stopPropagation();
                        downloadView(index);
                      }}
                    >
                      <Download />
                    </button>
                  </article>
                ))}
              </div>
              <div className="sf4-review-state">
                {completeViews === 5 ? <ShieldCheck /> : <LoaderCircle />}
                <p>
                  <b>
                    {completeViews === 5
                      ? `全套 5 张已生成 · 自动审稿通过 ${passedViews}/5`
                      : `正在建立一致视角 ${completeViews}/5`}
                  </b>
                  <span>左右外侧方向相反；设计状态镜像对应，鞋体不复制</span>
                </p>
              </div>
              <div className="sf4-review-actions">
                <span>
                  {picks.length
                    ? `已选择 ${picks.length} 个返修角度`
                    : '请在上方菜单选择需要返修的角度'}
                </span>
                <div className="sf4-inline-revise">
                  <label htmlFor="inline-revision">返修要求</label>
                  <Textarea
                    id="inline-revision"
                    rows={3}
                    value={prompt}
                    onChange={(event) => setPrompt(event.target.value)}
                    placeholder="例如：把右外侧纠正为真实右鞋外侧；保持与左外侧完全相同的镜像设计和原材质。"
                  />
                  <small>
                    修改只替换所选角度，并同时参考对应原鞋图与其他已生成视角。
                  </small>
                  <Button
                    disabled={!picks.length || !prompt.trim()}
                    onClick={() => void revise()}
                  >
                    <MessageSquareText />
                    提交原位返修
                  </Button>
                </div>
                <Button
                  variant="outline"
                  disabled={librarySaving}
                  onClick={() => void saveCurrentToLibrary()}
                >
                  <Database />
                  {librarySaving ? '正在沉淀…' : '加入设计库'}
                </Button>
                <Button
                  variant="outline"
                  disabled={completeViews !== 5}
                  onClick={() => void downloadSet()}
                >
                  <FolderDown />
                  下载完整文件夹
                </Button>
              </div>
            </>
          ) : (
            <div className="sf4-review-empty">
              <FileImage />
              <p>主图生成完成后，点击它即可建立、返修并下载完整 5 张效果图。</p>
            </div>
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
              {zoom?.review?.status === 'passed'
                ? `内部审稿通过 · ${zoom.review.score || 90} 分`
                : zoom?.review?.status === 'failed'
                  ? `内部审稿未通过：${zoom.review.issues.join('；')}`
                  : zoom?.review?.status === 'unavailable'
                    ? '视觉审稿模型不可用，请人工复核'
                    : '查看原尺寸设计图'}
            </DialogDescription>
          </DialogHeader>
          {zoom && <img src={zoom.src} alt={zoom.label} />}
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
                autoComplete="url"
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
            <label>
              <b>趋势分析 / 视觉审稿模型</b>
              <input
                value={relayTextModel}
                onChange={(event) => setRelayTextModel(event.target.value)}
                placeholder="gpt-4.1-mini"
              />
              <small>
                用于趋势解构和五视角内部审稿，需兼容 /chat/completions
                与图片输入。
              </small>
            </label>
          </div>
          <div className="sf4-settings-note">
            <ShieldCheck />
            <p>
              <b>已启用本设备记忆</b>
              <span>
                图片模型负责设计，文本模型负责趋势解构，两者共用中转站。
              </span>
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
      <DesignLibrary
        open={libraryOpen}
        onOpenChange={setLibraryOpen}
        entries={libraryEntries}
        onReload={loadLibrary}
        onNotice={setMessage}
      />
    </main>
  );
}
