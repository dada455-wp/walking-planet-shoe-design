'use client';

import { useEffect, useRef, useState } from 'react';
import { BookOpen, Check, CheckCircle2, CircleDot, Download, Eye, EyeOff, FileImage, ImagePlus, LoaderCircle, LockKeyhole, MessageSquareText, Plus, RefreshCw, Settings2, ShieldCheck, Sparkles, UploadCloud, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';

type Upload = { file: File; url: string; name: string };
type Status = 'waiting' | 'generating' | 'ready' | 'error';
type Draft = { id: string; name: string; dna: string; batch: number; status: Status; imageUrl?: string; views: Array<string | undefined>; viewStatus: Array<Status>; revised?: boolean };

const angles = ['左外侧', '右外侧', '俯视图', '脚后跟图', '整双鞋 45°'];
const themes = [
  ['电流切片', '钴蓝、酸性绿与橙红的高速切片，喷色边缘'], ['夜航信号', '黑紫底色、红色航标与银灰手绘线'],
  ['酸性轨道', '酸性黄绿、炭灰轨道和局部粗颗粒喷绘'], ['赤焰流场', '红橙流场、黑色留白与热感渐变'],
  ['蓝噪折线', '深蓝噪点、冰蓝折线和白色呼吸区'], ['珊瑚脉冲', '珊瑚橙、紫蓝脉冲和柔和喷色叠层'],
  ['银色回声', '银灰金属感、冷蓝回声线与低饱和留白'], ['轨道余温', '焦糖棕、暗红轨道和米白结构呼应'],
  ['暗夜像素', '黑蓝像素、荧光绿符号和局部数字纹理'], ['冷焰漂移', '冰蓝冷焰、深紫漂移带和透明喷雾边缘'],
  ['绿洲信号', '沙色基底、绿洲青和橙色信号点'], ['紫雾标记', '紫色雾化、玫红标记和灰白呼吸区'],
  ['红线协议', '克制黑白结构、红线协议和小面积符号'], ['都市残影', '水泥灰、夜蓝残影和手写涂鸦'],
  ['荧光地层', '黑色地层、荧光黄绿和蓝紫断面'], ['失重拼图', '蓝橙失重色块、拼图边界与干净留白'],
  ['数字潮汐', '海军蓝、青色潮汐与数字编码符号'], ['霓虹回路', '深黑底、紫粉霓虹回路和电蓝节点'],
  ['原点喷绘', '原白鞋面、红蓝原点和颗粒喷绘'], ['波段跳跃', '亮蓝、橙黄波段和跳跃式分色'],
  ['磁场漫游', '墨绿、紫色磁场线和银色微粒'], ['高速留白', '大面积原色留白、红蓝高速笔触'],
  ['逆光序列', '暗灰逆光、暖橙序列和冷蓝边缘'], ['蓝橙频闪', '高对比蓝橙频闪与切割喷色'],
  ['金属心跳', '银黑基调、红色心跳线和金属颗粒'], ['沙丘电波', '沙丘米棕、钴蓝电波和橙色强调'],
  ['夜色撞击', '夜蓝、荧光黄撞击块和白色飞溅'], ['异色轨迹', '青紫异色轨迹与深灰结构线'],
  ['未来残片', '银白未来残片、黑色断面和蓝色光点'], ['边界漫射', '灰白底色、红紫边界和柔和漫射喷色'],
] as const;
const developmentLog = [
  { version: 'V1.5', date: '2026-09-03', title: '开发日志随时调出', items: ['顶部增加“开发日志”常驻入口', '固定每次网站更新必须同步追加版本记录'] },
  { version: 'V1.4', date: '2026-09-03', title: '网站内配置中转站', items: ['增加 Base URL、API Key、图片模型配置窗口', 'API Key 仅在当前浏览器会话保存', '网站后端代理转发生成请求'] },
  { version: 'V1.3', date: '2026-09-03', title: 'OpenAI 兼容中转模式', items: ['支持自定义 OPENAI_BASE_URL、API Key 和图片模型', '兼容 /v1 与完整 /images/edits 地址'] },
  { version: 'V1.2', date: '2026-09-03', title: '接入真实图片生成', items: ['上传五张原鞋照片后自动生成主题主图', '设计母版驱动五视角生成和局部修改'] },
  { version: 'V1.1', date: '2026-09-03', title: '三栏鞋款设计工作台', items: ['左侧五视角上传、中间设计墙、右侧全套与修改', '设计稿持续保留并支持下载'] },
  { version: 'V1.0', date: '2026-09-03', title: '鞋类定制工作流原型', items: ['建立原鞋保护、材质表现和设计 DNA 基础规则'] },
] as Array<{ version: string; date: string; title: string; items: string[] }>;

function draftSeed(index: number, batch: number): Draft {
  const theme = themes[(index + (batch - 1) * 7) % themes.length];
  return { id: `B${String(batch).padStart(2, '0')}-${String(index + 1).padStart(2, '0')}`, name: theme[0], dna: theme[1], batch, status: 'waiting', views: Array(5), viewStatus: Array(5).fill('waiting') };
}

async function compressImage(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file);
  const ratio = Math.min(1, 1400 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * ratio); canvas.height = Math.round(bitmap.height * ratio);
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height); bitmap.close();
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((value) => value ? resolve(value) : reject(new Error('图片处理失败')), 'image/jpeg', 0.86));
  return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' });
}

function dataUrlToFile(dataUrl: string, name: string) {
  return fetch(dataUrl).then((response) => response.blob()).then((blob) => new File([blob], name, { type: blob.type || 'image/png' }));
}

async function callDesignApi(fields: Record<string, string>, files: File[]) {
  const form = new FormData();
  Object.entries(fields).forEach(([key, value]) => form.append(key, value));
  const savedRelay = sessionStorage.getItem('soleform-relay');
  if (savedRelay) {
    const relay = JSON.parse(savedRelay) as { baseUrl?: string; apiKey?: string; model?: string };
    if (relay.baseUrl) form.append('relayBaseUrl', relay.baseUrl);
    if (relay.apiKey) form.append('relayApiKey', relay.apiKey);
    if (relay.model) form.append('relayModel', relay.model);
  }
  files.forEach((file) => form.append('images', file, file.name));
  const response = await fetch('/api/design', { method: 'POST', body: form });
  const result = await response.json() as { image?: string; error?: string };
  if (!response.ok || !result.image) throw new Error(result.error || 'GPT 图片生成失败');
  return result.image;
}

function GeneratedImage({ src, label, mini = false }: { src?: string; label: string; mini?: boolean }) {
  return <div className={`sf4-shoe ${mini ? 'mini' : ''}`}><i />{src ? <img src={src} alt={label} /> : <div className="sf4-image-loading"><LoaderCircle /><span>GPT 创作中</span></div>}</div>;
}

export default function Home() {
  const [uploads, setUploads] = useState<Upload[]>([]), [ready, setReady] = useState(false), [drafts, setDrafts] = useState<Draft[]>([]);
  const [activeId, setActiveId] = useState(''), [batch, setBatch] = useState(0), [amount, setAmount] = useState(10), [picks, setPicks] = useState<number[]>([]);
  const [dialog, setDialog] = useState(false), [settingsDialog, setSettingsDialog] = useState(false), [logDialog, setLogDialog] = useState(false), [showKey, setShowKey] = useState(false);
  const [prompt, setPrompt] = useState(''), [serviceReady, setServiceReady] = useState<boolean | null>(null), [message, setMessage] = useState('');
  const [relayBaseUrl, setRelayBaseUrl] = useState(''), [relayApiKey, setRelayApiKey] = useState(''), [relayModel, setRelayModel] = useState('gpt-image-2');
  const generationStarted = useRef(false), input = useRef<HTMLInputElement>(null);
  const d = drafts.find((item) => item.id === activeId) || drafts[0];

  useEffect(() => {
    const saved = sessionStorage.getItem('soleform-relay');
    if (saved) {
      try {
        const relay = JSON.parse(saved) as { baseUrl?: string; apiKey?: string; model?: string };
        if (relay.baseUrl && relay.apiKey) { setRelayBaseUrl(relay.baseUrl); setRelayApiKey(relay.apiKey); setRelayModel(relay.model || 'gpt-image-2'); setServiceReady(true); return; }
      } catch { sessionStorage.removeItem('soleform-relay'); }
    }
    fetch('/api/design').then((response) => response.json()).then((result) => { const configured = Boolean(result.configured); setServiceReady(configured); if (!configured) setSettingsDialog(true); }).catch(() => { setServiceReady(false); setSettingsDialog(true); });
  }, []);
  useEffect(() => {
    if (uploads.length !== 5 || generationStarted.current) return;
    setReady(true);
    if (serviceReady === false) { setMessage('请在后台配置中转站 Base URL 和 API Key，随后即可自动生成。'); return; }
    if (serviceReady === true) { generationStarted.current = true; void generateBatch(amount, uploads); }
  }, [uploads, serviceReady]);
  useEffect(() => {
    type ToolContext = { registerTool: (tool: unknown, options?: { signal?: AbortSignal }) => void | Promise<void> };
    const context = (document as Document & { modelContext?: ToolContext }).modelContext;
    if (!context?.registerTool) return;
    const lifecycle = new AbortController();
    void Promise.resolve(context.registerTool({
      name: 'continue_shoe_design_generation',
      title: '继续生成鞋款设计',
      description: '在五张原鞋照片都已上传后，调用 GPT 继续生成 10、20 或 30 款独立鞋款主题主图。',
      inputSchema: { type: 'object', properties: { count: { type: 'integer', enum: [10, 20, 30] } }, required: ['count'], additionalProperties: false },
      annotations: { readOnlyHint: false, untrustedContentHint: false },
      async execute(value: unknown) {
        const count = Number((value as { count?: unknown })?.count);
        if (![10, 20, 30].includes(count)) throw new Error('count 必须是 10、20 或 30。');
        if (uploads.length !== 5) throw new Error('请先在页面左侧上传完整五张原鞋照片。');
        setAmount(count); await generateBatch(count);
        return { started: true, count, batch: batch + 1 };
      },
    }, { signal: lifecycle.signal })).catch(() => undefined);
    return () => lifecycle.abort();
  }, [uploads, batch]);

  async function add(files: FileList | null) {
    if (!files) return; setMessage('正在整理上传照片…');
    const selected = Array.from(files).slice(0, 5 - uploads.length);
    const prepared = await Promise.all(selected.map(async (file) => { const compressed = await compressImage(file); return { file: compressed, url: URL.createObjectURL(compressed), name: file.name }; }));
    setUploads((current) => [...current, ...prepared].slice(0, 5)); setMessage('');
  }
  function remove(index: number) { setUploads((current) => { const item = current[index]; if (item) URL.revokeObjectURL(item.url); return current.filter((_, itemIndex) => itemIndex !== index); }); setReady(false); generationStarted.current = false; }
  function updateDraft(id: string, updater: (draft: Draft) => Draft) { setDrafts((current) => current.map((item) => item.id === id ? updater(item) : item)); }

  async function generateBatch(count: number, sourceUploads = uploads) {
    if (sourceUploads.length !== 5) return;
    if (serviceReady === false) { setMessage('请在后台配置中转站 Base URL 和 API Key，随后即可自动生成。'); return; }
    const nextBatch = batch + 1; setBatch(nextBatch);
    const seeds = Array.from({ length: count }, (_, index) => draftSeed(index, nextBatch));
    setDrafts((current) => [...seeds, ...current]); setActiveId(seeds[0].id); setMessage(`GPT 正在创作 ${count} 款独立主题，可先查看已完成的设计。`);
    let cursor = 0;
    async function worker() {
      while (cursor < seeds.length) {
        const seed = seeds[cursor++]; updateDraft(seed.id, (item) => ({ ...item, status: 'generating' }));
        try {
          const image = await callDesignApi({ mode: 'master', theme: seed.name, dna: seed.dna, angle: '右外侧' }, sourceUploads.map((item) => item.file));
          updateDraft(seed.id, (item) => { const views = [...item.views], viewStatus = [...item.viewStatus]; views[1] = image; viewStatus[1] = 'ready'; return { ...item, imageUrl: image, views, viewStatus, status: 'ready' }; });
        } catch (error) {
          const text = error instanceof Error ? error.message : '生成失败'; setMessage(text); updateDraft(seed.id, (item) => ({ ...item, status: 'error' })); if (/密钥|API key|配置/.test(text)) return;
        }
      }
    }
    await Promise.all([worker(), worker()]); setMessage((current) => /密钥|配置/.test(current) ? current : '本批主图已生成完成。');
  }

  async function ensureViews(draft: Draft) {
    if (!draft.imageUrl) return;
    const missing = [0, 2, 3, 4].filter((index) => !draft.views[index] && draft.viewStatus[index] !== 'generating'); if (!missing.length) return;
    const masterFile = await dataUrlToFile(draft.imageUrl, `${draft.id}-master.png`);
    for (const index of missing) {
      updateDraft(draft.id, (item) => { const state = [...item.viewStatus]; state[index] = 'generating'; return { ...item, viewStatus: state }; });
      try {
        const image = await callDesignApi({ mode: 'view', theme: draft.name, dna: draft.dna, angle: angles[index] }, [masterFile, uploads[index].file, ...uploads.filter((_, i) => i !== index).map((item) => item.file)]);
        updateDraft(draft.id, (item) => { const views = [...item.views], state = [...item.viewStatus]; views[index] = image; state[index] = 'ready'; return { ...item, views, viewStatus: state }; });
      } catch (error) { setMessage(error instanceof Error ? error.message : '五视角生成失败'); updateDraft(draft.id, (item) => { const state = [...item.viewStatus]; state[index] = 'error'; return { ...item, viewStatus: state }; }); }
    }
  }
  function selectDraft(id: string) { setActiveId(id); setPicks([]); const selected = drafts.find((item) => item.id === id); if (selected?.status === 'ready') void ensureViews(selected); }
  function toggle(index: number) { setPicks((current) => current.includes(index) ? current.filter((item) => item !== index) : [...current, index]); }
  function downloadView(index: number) { if (!d?.views[index]) return; const link = document.createElement('a'); link.download = `${d.name}-${angles[index]}.png`; link.href = d.views[index]!; link.click(); }
  function downloadSet() { const list = picks.length ? picks : [0, 1, 2, 3, 4]; list.filter((index) => d?.views[index]).forEach((index, order) => setTimeout(() => downloadView(index), order * 250)); }

  async function revise() {
    if (!d || !prompt.trim()) return; const selected = picks.length ? picks : [1]; setDialog(false);
    const revisionNumber = drafts.filter((item) => item.id.startsWith(`${d.id}-R`)).length + 1;
    const revision: Draft = { ...d, id: `${d.id}-R${revisionNumber}`, name: `${d.name} · 修订 ${revisionNumber}`, revised: true, views: [...d.views], viewStatus: [...d.viewStatus] };
    selected.forEach((index) => { revision.viewStatus[index] = 'generating'; }); setDrafts((current) => [revision, ...current]); setActiveId(revision.id); setMessage(`GPT 正在修改 ${selected.length} 张图片，原稿已保留。`);
    for (const index of selected) {
      const source = d.views[index] || d.imageUrl; if (!source) continue;
      try {
        const designFile = await dataUrlToFile(source, `${d.id}-${index}.png`);
        const image = await callDesignApi({ mode: 'modify', theme: revision.name, dna: d.dna, angle: angles[index], instruction: prompt.trim() }, [designFile, uploads[index].file]);
        updateDraft(revision.id, (item) => { const views = [...item.views], state = [...item.viewStatus]; views[index] = image; state[index] = 'ready'; return { ...item, imageUrl: index === 1 ? image : item.imageUrl, views, viewStatus: state, status: 'ready' }; });
      } catch (error) { setMessage(error instanceof Error ? error.message : '修改失败'); }
    }
    setPrompt(''); setPicks([]); setMessage('修改稿已生成，原设计仍保留在设计墙中。');
  }
  function resetProject() { uploads.forEach((item) => URL.revokeObjectURL(item.url)); setUploads([]); setDrafts([]); setReady(false); setActiveId(''); setBatch(0); setPicks([]); setMessage(''); generationStarted.current = false; }
  function saveRelaySettings() {
    const baseUrl = relayBaseUrl.trim().replace(/\/+$/, '');
    const apiKey = relayApiKey.trim(); const model = relayModel.trim() || 'gpt-image-2';
    if (!baseUrl || !apiKey) { setMessage('请完整填写中转站 Base URL 和 API Key。'); return; }
    if (!/^https:\/\//i.test(baseUrl)) { setMessage('线上中转站 Base URL 必须使用 https:// 地址。'); return; }
    sessionStorage.setItem('soleform-relay', JSON.stringify({ baseUrl, apiKey, model }));
    setRelayBaseUrl(baseUrl); setRelayModel(model); setServiceReady(true); setSettingsDialog(false); setMessage('中转站已连接，可上传五张原鞋照片开始生成。'); generationStarted.current = false;
  }

  const completeViews = d ? d.views.filter(Boolean).length : 0;
  return <main className="sf4"><header><button className="sf4-brand"><i><CircleDot /></i><strong>SOLE/FORM<small>鞋类定制设计工作台</small></strong></button><div><span>PROJECT / 025</span><b>GPT 鞋款重构实验</b></div><p className={serviceReady ? '' : 'offline'}><i />{serviceReady === null ? '检查生成服务' : serviceReady ? 'OpenAI 兼容中转已连接' : '中转服务待配置'}</p><Button className="sf4-log-button" variant="outline" onClick={() => setLogDialog(true)}><BookOpen />开发日志 <span>V1.5</span></Button><Button className="sf4-config-button" variant="outline" onClick={() => setSettingsDialog(true)}><Settings2 />中转站设置</Button><Button onClick={resetProject}><Plus />新建项目</Button></header>
    <div className="sf4-layout"><aside className="sf4-upload"><div className="sf4-panel-title"><span>01 · 原鞋照片</span><h2>上传 5 个视角</h2><p>满 5 张后自动调用 GPT 创作</p></div><input ref={input} hidden multiple type="file" accept="image/*" onChange={(event) => void add(event.target.files)} /><button className="sf4-drop" onClick={() => input.current?.click()}>{uploads.length === 0 ? <><i><UploadCloud /></i><b>选择或拖入照片</b><span>按下方顺序一次选择 5 张</span></> : <><i><ImagePlus /></i><b>补充原鞋照片</b><span>{uploads.length}/5 已上传</span></>}</button>
      <div className="sf4-slots">{angles.map((angle, index) => <article className={uploads[index] ? 'filled' : ''} key={angle} onClick={() => !uploads[index] && input.current?.click()}>{uploads[index] ? <img src={uploads[index].url} alt={angle} /> : <FileImage />}<div><span>0{index + 1}</span><b>{angle}</b><small>{uploads[index] ? '已就绪' : '待上传'}</small></div>{uploads[index] && <button onClick={(event) => { event.stopPropagation(); remove(index); }}><X /></button>}</article>)}</div>
      {ready ? <div className="sf4-success"><CheckCircle2 /><p><b>自动解析已在后台完成</b><span>GPT 正在生成设计，不需人工确认</span></p></div> : <div className="sf4-pending"><span>{uploads.length}/5</span><p>{message || '上传完成后，中间自动显示设计主图。'}</p></div>}<div className="sf4-rules"><strong><ShieldCheck />生成硬规则</strong><p><LockKeyhole />鞋型与解构禁止改变</p><p>鞋舌、鞋内、鞋底不设计</p><p>布面保留纤维吸收，皮面保留颜料边缘</p><p>TPU、橡胶、泡棉分别表现</p><p>左右外侧对称；Logo 可改色和适度放大</p></div></aside>
      <section className="sf4-center"><div className="sf4-center-head"><div><span>02 · GPT 设计主图</span><h1>{ready ? '多款右外侧设计图' : '等待原鞋照片'}</h1><p>{ready ? '已完成的主图会依次出现；点击后生成完整 5 视角。' : '请先在左侧上传完整 5 张照片。'}</p></div>{ready && <div className="sf4-generate"><label>继续生成</label>{[10, 20, 30].map((count) => <button className={amount === count ? 'on' : ''} onClick={() => setAmount(count)} key={count}>{count}</button>)}<Button onClick={() => void generateBatch(amount)}><RefreshCw />开始</Button></div>}</div>
      {!ready ? <div className="sf4-empty"><i><Sparkles /></i><h2>第 5 张上传后自动开始</h2><p>系统内部完成材质和结构分析，直接调用 GPT 生成设计。</p></div> : <><div className={`sf4-auto ${message ? 'busy' : ''}`}>{message && !/完成/.test(message) ? <LoaderCircle /> : <ShieldCheck />}<span>{message || 'GPT 材质感知生成已应用；每套五视角共用同一设计母版。'}</span></div><div className="sf4-grid">{drafts.map((item) => <article className={`${item.id === d?.id ? 'active' : ''} ${item.status}`} onClick={() => selectDraft(item.id)} key={item.id}><GeneratedImage src={item.imageUrl} label={`${item.name}右外侧主图`} /><div className="sf4-card-copy"><span>{item.id} · 第 {item.batch} 批{item.revised ? ' · 修改稿' : ''}</span><h2>{item.name}</h2><p>{item.dna}</p><div><b>{item.status === 'ready' ? 'GPT 原创主图' : item.status === 'error' ? '生成失败' : '正在生成'}</b>{item.status === 'ready' && <em><ShieldCheck />设计母版</em>}</div></div></article>)}</div></>}</section>
      <aside className="sf4-review"><div className="sf4-panel-title"><span>03 · 全套与修改</span><h2>{d ? d.name : '选择设计稿'}</h2><p>{d?.imageUrl ? `${d.id} · 勾选一张或多张` : '点击中间已生成的主图'}</p></div>{d?.imageUrl ? <><div className="sf4-review-list">{angles.map((angle, index) => <article className={picks.includes(index) ? 'picked' : ''} onClick={() => toggle(index)} key={angle}><GeneratedImage src={d.views[index]} label={`${d.name}${angle}`} mini /><div><span>{picks.includes(index) ? <Check /> : <i />}</span><b>{angle}</b></div><button disabled={!d.views[index]} onClick={(event) => { event.stopPropagation(); downloadView(index); }}><Download /></button></article>)}</div><div className="sf4-review-state">{completeViews === 5 ? <ShieldCheck /> : <LoaderCircle />}<p><b>{completeViews === 5 ? '全套 5 张已生成' : `正在建立一致视角 ${completeViews}/5`}</b><span>同一设计母版约束配色、Logo、边界与材质</span></p></div><div className="sf4-review-actions"><span>{picks.length ? `已选择 ${picks.length} 张` : '未勾选时默认下载全部已完成图片'}</span><Button variant="outline" onClick={downloadSet}><Download />{picks.length ? '下载所选' : '下载全套'}</Button><Button onClick={() => setDialog(true)}><MessageSquareText />修改所选图片</Button></div></> : <div className="sf4-review-empty"><FileImage /><p>主图生成完成后，点击它即可在这里建立并下载完整 5 张效果图。</p></div>}</aside></div>
    <Dialog open={dialog} onOpenChange={setDialog}><DialogContent className="sf4-dialog"><DialogHeader><DialogTitle>调用 GPT 重新修改设计</DialogTitle><DialogDescription>只修改勾选角度；原设计和未选图片继续保留。</DialogDescription></DialogHeader><div className="sf4-dialog-main"><GeneratedImage src={d?.imageUrl} label={d?.name || '设计稿'} mini /><div><span>{d?.id}</span><h3>{d?.name}</h3><p>修改角度：{(picks.length ? picks : [1]).map((index) => angles[index]).join('、')}</p></div></div><div className="sf4-dialog-picks">{angles.map((angle, index) => <button className={picks.includes(index) ? 'on' : ''} onClick={() => toggle(index)} key={angle}>{picks.includes(index) && <Check />}{angle}</button>)}</div><label><b>输入修改要求</b><Textarea rows={4} value={prompt} onChange={(event) => setPrompt(event.target.value)} placeholder="例如：将蓝色改为深紫色；Logo 放大 10%；保留皮面颜料边缘和原鞋结构。" /><small>材质、保护区域和鞋型硬规则会自动附加到每次 GPT 请求。</small></label><DialogFooter><Button variant="outline" onClick={() => setDialog(false)}>取消</Button><Button disabled={!prompt.trim()} onClick={() => void revise()}><Sparkles />生成修改稿</Button></DialogFooter></DialogContent></Dialog>
    <Dialog open={settingsDialog} onOpenChange={setSettingsDialog}><DialogContent className="sf4-dialog sf4-settings"><DialogHeader><DialogTitle>配置 OpenAI 兼容中转站</DialogTitle><DialogDescription>配置仅保存在当前浏览器会话，并通过本站后端转发；关闭浏览器后需要重新填写。</DialogDescription></DialogHeader><div className="sf4-settings-fields"><label><b>Base URL</b><input value={relayBaseUrl} onChange={(event) => setRelayBaseUrl(event.target.value)} placeholder="https://your-relay.example.com/v1" autoComplete="url" /><small>可填写到 /v1，或填写完整的 /images/edits 地址。</small></label><label><b>API Key</b><div className="sf4-secret"><input value={relayApiKey} onChange={(event) => setRelayApiKey(event.target.value)} type={showKey ? 'text' : 'password'} placeholder="填写中转站 API Key" autoComplete="off" /><button type="button" aria-label={showKey ? '隐藏 API Key' : '显示 API Key'} onClick={() => setShowKey((value) => !value)}>{showKey ? <EyeOff /> : <Eye />}</button></div><small>不会写入网页代码、设计稿或下载文件。</small></label><label><b>图片模型</b><input value={relayModel} onChange={(event) => setRelayModel(event.target.value)} placeholder="gpt-image-2" /><small>填写中转站实际支持的图片编辑模型名称。</small></label></div><div className="sf4-settings-note"><ShieldCheck /><p><b>需要兼容图片编辑接口</b><span>中转站需支持 multipart 请求、/images/edits 和多个 image[] 输入。</span></p></div><DialogFooter><Button variant="outline" onClick={() => setSettingsDialog(false)}>稍后配置</Button><Button onClick={saveRelaySettings}><Settings2 />保存并连接</Button></DialogFooter></DialogContent></Dialog>
    <Dialog open={logDialog} onOpenChange={setLogDialog}><DialogContent className="sf4-dialog sf4-devlog"><DialogHeader><DialogTitle>网站开发日志</DialogTitle><DialogDescription>每次功能、界面或接口更新都会新增版本并永久记录。</DialogDescription></DialogHeader><div className="sf4-devlog-list">{developmentLog.map((entry, index) => <article key={entry.version} className={index === 0 ? 'latest' : ''}><div><b>{entry.version}</b><span>{entry.date}</span>{index === 0 && <em>当前开发版</em>}</div><h3>{entry.title}</h3><ul>{entry.items.map((item) => <li key={item}>{item}</li>)}</ul></article>)}</div><DialogFooter><Button onClick={() => setLogDialog(false)}>关闭日志</Button></DialogFooter></DialogContent></Dialog>
  </main>;
}
