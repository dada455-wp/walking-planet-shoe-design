'use client';

import { useMemo, useState } from 'react';
import {
  Archive,
  Check,
  Database,
  ExternalLink,
  ImagePlus,
  Pencil,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  TrendingUp,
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
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import type { LibraryEntry } from '@/lib/library-db';
import { libraryDesignApplication } from '@/lib/library-design-application';
import { libraryTiers, sourceCategories, matchesLibraryFilters, type DesignDna } from '@/lib/library-dna';
import { DnaDetails, DnaEditor } from '@/components/library-dna-details';
import { designExecutionParentNames, inferDesignExecutionProfile } from '@/lib/design-execution';
import { uploadLibraryPhotos, readJsonResponse } from '@/lib/library-client';

type FormState = {
  id?: string;
  name: string;
  category: LibraryEntry['category'];
  status: LibraryEntry['status'];
  summary: string;
  emotion: string;
  palette: string;
  composition: string;
  techniques: string;
  cultureElements: string;
  materialFit: string;
  creativeRisk: string;
  trendScore: string;
  sourceUrl: string;
  imageKey?: string;
  observedAt?: string;
  createdAt?: string;
  designDna?: DesignDna;
};
type IntakeMode = 'paired' | 'design_only';
const blank: FormState = {
  name: '',
  category: 'theme',
  status: 'active',
  summary: '',
  emotion: '',
  palette: '',
  composition: '',
  techniques: '',
  cultureElements: '',
  materialFit: '',
  creativeRisk: '0.5',
  trendScore: '0',
  sourceUrl: '',
};
const tabs = [
  ['all', '全部'],
  ['theme', '主题'],
  ['trend', '趋势'],
  ['culture', '文化'],
  ['material', '材质'],
  ['historical', '历史'],
  ['rule', '规则'],
] as const;
const categoryNames: Record<string, string> = {
  theme: '设计主题',
  trend: '趋势信号',
  culture: '文化元素',
  material: '材质规则',
  historical: '历史 DNA',
  rule: '实时规则',
};

function csv(value: string) {
  return value
    .split(/[,，、]/)
    .map((item) => item.trim())
    .filter(Boolean);
}
function editState(entry: LibraryEntry): FormState {
  return {
    id: entry.id,
    name: entry.name,
    category: entry.category,
    status: entry.status,
    summary: entry.summary,
    emotion: entry.emotion.join('、'),
    palette: entry.palette.join('、'),
    composition: entry.composition,
    techniques: entry.techniques.join('、'),
    cultureElements: entry.cultureElements.join('、'),
    materialFit: entry.materialFit.join('、'),
    creativeRisk: String(entry.creativeRisk),
    trendScore: String(entry.trendScore),
    sourceUrl: entry.sourceUrl || '',
    imageKey: entry.imageKey,
    observedAt: entry.observedAt,
    createdAt: entry.createdAt,
    designDna: entry.designDna ? structuredClone(entry.designDna) : undefined,
  };
}

export function DesignLibrary({
  open,
  onOpenChange,
  entries,
  onReload,
  onNotice,
  onAnalyze,
  onAnalyzeAll,
  analyzingIds,
  batchAnalyzing,
}: {
  open: boolean;
  onOpenChange: (value: boolean) => void;
  entries: LibraryEntry[];
  onReload: () => Promise<void>;
  onNotice: (value: string) => void;
  onAnalyze: (entryId: string) => Promise<void>;
  onAnalyzeAll: (entryIds: string[]) => Promise<void>;
  analyzingIds: string[];
  batchAnalyzing: boolean;
}) {
  const [tab, setTab] = useState('all'),
    [editor, setEditor] = useState(false),
    [intakeOpen, setIntakeOpen] = useState(false),
    [form, setForm] = useState<FormState>(blank),
    [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false),
    [deleting, setDeleting] = useState<LibraryEntry | null>(null);
  const [intakeMode, setIntakeMode] = useState<IntakeMode>('paired'),
    [intakeName, setIntakeName] = useState(''),
    [intakeNote, setIntakeNote] = useState(''),
    [originalFiles, setOriginalFiles] = useState<File[]>([]),
    [designFiles, setDesignFiles] = useState<File[]>([]);
  const [query, setQuery] = useState(''), [tier, setTier] = useState('all'), [source, setSource] = useState('all'), [parentDna, setParentDna] = useState('all'), [statusFilter, setStatusFilter] = useState('all');
  const visible = useMemo(
    () => open ? entries.filter(entry => matchesLibraryFilters(entry, { category: tab, tier, source, query, status: statusFilter })
      && (parentDna === 'all' || Boolean(entry.designDna && inferDesignExecutionProfile(entry.designDna, undefined, entry.name).parentDna === parentDna))) : [],
    [open, entries, tab, tier, source, parentDna, query, statusFilter],
  );
  const applicationStatus = useMemo(() => new Map(visible.map(entry => [entry.id, libraryDesignApplication(entry)])), [visible]);
  // Keep all hooks and editor state mounted; a closed library has no list to render.
  if (!open && !editor && !intakeOpen && !deleting) return null;
  const activeCount = entries.filter(
      (entry) => entry.status === 'active',
    ).length,
    draftCount = entries.filter((entry) => entry.status === 'draft').length;
  const pendingPhotoEntries = entries.filter(
    (entry) => entry.sourceType === 'photo_intake' && (entry.analysis?.status !== 'completed' || entry.analysis?.dna?.version !== 3),
  );

  async function save() {
    if (!form.name.trim()) {
      onNotice('请填写设计库条目名称。');
      return;
    }
    setBusy(true);
    try {
      let imageKey = form.imageKey;
      if (file) {
        const data = new FormData();
        data.append('file', file);
        const upload = await fetch('/api/library/assets', {
          method: 'POST',
          body: data,
        });
        const uploaded = (await upload.json()) as {
          key?: string;
          error?: string;
        };
        if (!upload.ok || !uploaded.key)
          throw new Error(uploaded.error || '参考图上传失败');
        imageKey = uploaded.key;
      }
      const response = await fetch('/api/library', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          ...form,
          imageKey,
          status: form.status,
          sourceType: form.id
            ? entries.find((item) => item.id === form.id)?.sourceType ||
              'manual'
            : 'manual',
          emotion: csv(form.emotion),
          palette: csv(form.palette),
          techniques: csv(form.techniques),
          cultureElements: csv(form.cultureElements),
          materialFit: csv(form.materialFit),
          creativeRisk: Number(form.creativeRisk),
          trendScore: Number(form.trendScore),
        }),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error || '保存失败');
      await onReload();
      setEditor(false);
      setForm(blank);
      setFile(null);
      onNotice('设计库条目已保存并参与后续设计。');
    } catch (error) {
      onNotice(error instanceof Error ? error.message : '保存失败');
    } finally {
      setBusy(false);
    }
  }

  async function submitIntake() {
    if (!intakeName.trim()) {
      onNotice('请填写这组参考照片的名称。');
      return;
    }
    if (!designFiles.length) {
      onNotice(intakeMode === 'design_only' ? '请至少上传 1 张跨品类灵感照片。' : '请至少上传 1 张设计成品照片。');
      return;
    }
    if (intakeMode === 'paired' && !originalFiles.length) {
      onNotice('标准入库需要至少上传 1 张原鞋照片。');
      return;
    }
    setBusy(true);
    try {
      const result = await uploadLibraryPhotos(intakeMode, intakeName.trim(), intakeNote.trim(), originalFiles, designFiles);
      await onReload();
      setIntakeOpen(false);
      setIntakeName('');
      setIntakeNote('');
      setOriginalFiles([]);
      setDesignFiles([]);
      onNotice('照片已保存，正在自动解构，可继续上传下一组。');
      void onAnalyze(result.entryId);
    } catch (error) {
      onNotice(error instanceof Error ? error.message : '照片入库失败');
    } finally {
      setBusy(false);
    }
  }

  async function changeStatus(entry: LibraryEntry) {
    const status = entry.status === 'active' ? 'archived' : 'active';
    try {
    await readJsonResponse(await fetch('/api/library', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ id: entry.id, status }),
    }));
    await onReload();
    onNotice(
      status === 'active'
        ? '条目已启用，将参与后续随机设计。'
        : '条目已停用，历史数据仍然保留。',
    );
    } catch (error) { onNotice(error instanceof Error ? error.message : '状态更新失败'); }
  }
  async function remove() {
    if (!deleting) return;
    setBusy(true);
    const response = await fetch(
      `/api/library?id=${encodeURIComponent(deleting.id)}`,
      { method: 'DELETE' },
    );
    if (response.ok) {
      await onReload();
      onNotice('设计库条目已删除。');
    } else onNotice('删除失败，请稍后重试。');
    setDeleting(null);
    setBusy(false);
  }
  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent className="sf-library" side="right">
          <SheetHeader>
            <SheetTitle>跨品类 Design DNA 设计库</SheetTitle>
            <SheetDescription>
              上传鞋类或跨品类灵感图后自动解构；颜色比例、表达、来源、转译和制作约束会直接写入 Design DNA。
            </SheetDescription>
          </SheetHeader>
          <div className="sf-library-toolbar">
            <div>
              <span>
                <Database />
                {entries.length} 条资料
              </span>
              <span>
                <Check />
                {activeCount} 条启用
              </span>
              <span>
                <TrendingUp />
                {draftCount} 条待采用
              </span>
            </div>
            <div>
              <span className="sf-library-daily">
                <TrendingUp />
                照片解构成功即启用
              </span>
              {pendingPhotoEntries.length > 0 && (
                <Button
                  variant="outline"
                  disabled={batchAnalyzing || analyzingIds.length > 0}
                  onClick={() => void onAnalyzeAll(pendingPhotoEntries.map((entry) => entry.id))}
                >
                  <RefreshCw className={batchAnalyzing ? 'animate-spin' : ''} />
                  {batchAnalyzing ? '正在批量解构…' : `解构全部待采用（${pendingPhotoEntries.length}）`}
                </Button>
              )}
              <Button
                variant="outline"
                onClick={() => setIntakeOpen(true)}
              >
                <ImagePlus />
                照片解构入库
              </Button>
              <Button
                onClick={() => {
                  setForm(blank);
                  setFile(null);
                  setEditor(true);
                }}
              >
                <Plus />
                新增内容
              </Button>
            </div>
          </div>
          <Tabs value={tab} onValueChange={(value) => setTab(String(value))}>
            <TabsList className="sf-library-tabs">
              {tabs.map(([value, label]) => (
                <TabsTrigger value={value} key={value}>
                  {label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <div className="sf-dna-filters">
            <label>搜索<input aria-label="搜索设计 DNA" placeholder="名称、别名、颜色或文化" value={query} onChange={e => setQuery(e.target.value)} /></label>
            <label>资料层级<select aria-label="资料层级" value={tier} onChange={e => setTier(e.target.value)}><option value="all">全部层级</option>{Object.entries(libraryTiers).map(([v,l]) => <option key={v} value={v}>{l}</option>)}<option value="unclassified">原有资料 / 未分层</option></select></label>
            <label>来源类别<select aria-label="来源类别" value={source} onChange={e => setSource(e.target.value)}><option value="all">全部来源</option>{sourceCategories.map(v => <option key={v}>{v}</option>)}</select></label>
            <label>执行母 DNA<select aria-label="执行母 DNA" value={parentDna} onChange={e => setParentDna(e.target.value)}><option value="all">全部母 DNA</option>{designExecutionParentNames.map(v => <option key={v}>{v}</option>)}</select></label>
            <label>状态<select aria-label="条目状态" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}><option value="all">全部状态</option><option value="active">已启用</option><option value="draft">待采用</option><option value="archived">已停用</option></select></label>
            <span role="status">显示 {visible.length} / {entries.length} 条</span>
            <button type="button" onClick={() => { setQuery(''); setTier('all'); setSource('all'); setParentDna('all'); setStatusFilter('all'); setTab('all'); }}>清除筛选</button>
          </div>
          <div className="sf-library-list">
            {visible.length ? (
              visible.map((entry) => (
                <article className={entry.status} key={entry.id}>
                  {entry.imageKey ? (
                    <img
                      src={`/api/library/assets?key=${encodeURIComponent(entry.imageKey)}`}
                      alt={entry.name}
                    />
                  ) : (
                    <div className="sf-library-mark">
                      <Sparkles />
                    </div>
                  )}
                  <div className="sf-library-copy">
                    <div>
                      <span>{categoryNames[entry.category]}</span>
                      <em>
                        {entry.status === 'active'
                          ? '已启用'
                          : entry.status === 'draft'
                            ? '待采用'
                            : '已停用'}
                      </em>
                      {entry.trendScore > 0 && (
                        <b>趋势 {entry.trendScore.toFixed(1)}</b>
                      )}
                    </div>
                    <h3>{entry.name}</h3>
                    <details>
                      <summary>设计用途：{applicationStatus.get(entry.id)?.labels.join(' · ')}</summary>
                      {applicationStatus.get(entry.id)?.details.map(detail => <p key={detail}>{detail}</p>)}
                    </details>
                    {entry.designDna && <DnaDetails dna={entry.designDna} name={entry.name} observedAt={entry.observedAt} />}
                    <p>{entry.summary}</p>
                    <ul>
                      {[
                        ...entry.emotion,
                        ...entry.palette,
                        ...entry.cultureElements,
                      ]
                        .slice(0, 6)
                        .map((tag) => (
                          <li key={tag}>{tag}</li>
                        ))}
                    </ul>
                    <small>
                      {entry.composition || '未设置构图'} ·{' '}
                      {entry.techniques.join(' / ') || '未设置工艺'}
                    </small>
                    {entry.sourceType === 'photo_intake' && entry.analysis?.status !== 'completed' && (
                      <button
                        className="sf-library-analysis-button"
                        disabled={analyzingIds.includes(entry.id) || entry.analysis?.status === 'analyzing'}
                        onClick={() => void onAnalyze(entry.id)}
                      >
                        <Sparkles /> {analyzingIds.includes(entry.id) || entry.analysis?.status === 'analyzing' ? '正在自动解构…' : entry.analysis?.status === 'failed' || entry.analysis?.status === 'interrupted' ? '重试解构' : '自动解构并启用'}
                      </button>
                    )}
                    {entry.analysis?.error && <p className="sf-dna-error" role="status">{entry.analysis.error}</p>}
                    {entry.analysis && <details className="sf-dna-details">
                      <summary>{entry.analysis.dna ? '查看解构结果与参考照片' : '查看已保存的参考照片'}</summary>
                      <div className="sf-dna-photos">
                        {([['原鞋', entry.analysis.originalKeys], ['成品', entry.analysis.designKeys]] as const).map(([label, keys]) => <section key={label}><b>{label} · {keys.length} 张</b><div>{keys.map((key, i) => <a key={key} href={`/api/library/assets?key=${encodeURIComponent(key)}`} target="_blank" rel="noreferrer"><img src={`/api/library/assets?key=${encodeURIComponent(key)}`} alt={`${label} ${i + 1}`} loading="lazy" /></a>)}</div></section>)}
                      </div>
                      {entry.analysis.dna && <div className="sf-dna-report">
                        <p>{entry.analysis.dna.mode === 'paired' ? '原鞋与成品对比' : entry.analysis.dna.referenceType === 'cross_category' ? '跨品类灵感解构' : '鞋类单组参考'} · 鞋型：{entry.analysis.dna.shoeType || '待人工确认'} · 分析把握：{({ high: '较高', medium: '中等', low: '有限' })[entry.analysis.dna.confidence]}</p>
                        {[
                          ['观察到的设计变化', entry.analysis.dna.observedChanges],
                          ['各部位设计与工艺', entry.analysis.dna.regionAnalysis?.map((item) => `${item.region}：${item.observed}；工艺候选=${item.technique}；新鞋转译=${item.transfer}`) || []],
                          ['设计边界', entry.analysis.dna.boundaries],
                          ['配色与比例', entry.palette],
                          ['构图', [entry.composition]],
                          ['工艺与材质', [...entry.techniques, ...entry.materialFit]],
                          ['情绪与文化', [...entry.emotion, ...entry.cultureElements]],
                          ['意义价值', [entry.analysis.dna.meaning]],
                          ['可复用设计模式', entry.analysis.dna.reusablePatterns],
                          ['可继续创新', entry.analysis.dna.innovationDirections || []],
                          ['不可直接搬用', entry.analysis.dna.avoidCopying],
                          ['不确定的部分', entry.analysis.dna.uncertainties],
                        ].map(([title, values]) => <section key={title as string}><b>{title}</b><ul>{(values as string[]).filter(Boolean).map((value, i) => <li key={i}>{value}</li>)}</ul></section>)}
                      </div>}
                    </details>}
                  </div>
                  <div className="sf-library-actions">
                    <button
                      title="编辑"
                      disabled={entry.sourceType === 'photo_intake' && entry.analysis?.status !== 'completed'}
                      onClick={() => {
                        setForm(editState(entry));
                        setFile(null);
                        setEditor(true);
                      }}
                    >
                      <Pencil />
                    </button>
                    <button
                      title={entry.status === 'active' ? '停用' : '启用'}
                      disabled={analyzingIds.includes(entry.id) || entry.analysis?.status === 'analyzing' || (entry.sourceType === 'photo_intake' && !entry.analysis?.dna)}
                      onClick={() => void changeStatus(entry)}
                    >
                      {entry.status === 'active' ? <Archive /> : <Check />}
                    </button>
                    <button title="删除" onClick={() => setDeleting(entry)}>
                      <Trash2 />
                    </button>
                    {entry.sourceUrl && (
                      <a
                        href={entry.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        title="查看来源"
                      >
                        <ExternalLink />
                      </a>
                    )}
                  </div>
                </article>
              ))
            ) : (
              <div className="sf-library-empty">
                <Database />
                <p>没有符合当前筛选的资料，请调整条件或清除筛选。</p>
              </div>
            )}
          </div>
        </SheetContent>
      </Sheet>
      <Dialog open={intakeOpen} onOpenChange={setIntakeOpen}>
        <DialogContent className="sf-library-intake">
          <DialogHeader>
            <DialogTitle>照片解构入库</DialogTitle>
            <DialogDescription>
              原鞋＋成品用于识别鞋型、各部位设计增量，以及渐变、遮罩、做旧、喷点和笔触工艺；单组灵感图可来自鞋、汽车、服装、包袋、运动、艺术等品类。正式生成只读取解构后的 Design DNA。
            </DialogDescription>
          </DialogHeader>
          <div className="sf-intake-modes">
            <button
              type="button"
              className={intakeMode === 'paired' ? 'active' : ''}
              onClick={() => setIntakeMode('paired')}
            >
              <span>推荐 · 边界最准确</span>
              <b>原鞋＋设计成品</b>
              <small>比较设计前后差异，按鞋头、前掌、中腰、后腰、后跟和鞋底提取颜色、边界、工艺与可复用设计模式。</small>
            </button>
            <button
              type="button"
              className={intakeMode === 'design_only' ? 'active' : ''}
              onClick={() => setIntakeMode('design_only')}
            >
              <span>跨品类 · 自动转译</span>
              <b>单组灵感图</b>
              <small>识别来源品类，提取颜色比例、构图和文化关系，再转译为鞋面 DNA。</small>
            </button>
          </div>
          <div className="sf-intake-guide">
            <strong>{intakeMode === 'paired' ? '需要上传什么照片' : '跨品类照片要求'}</strong>
            {intakeMode === 'paired' ? (
              <ol>
                <li><b>最低要求：</b>1 张原鞋左外侧＋1 张同角度设计成品。</li>
                <li><b>推荐完整组：</b>原鞋和成品各 5 张——左外侧、左内侧、双脚后跟、整双鞋 45°、整双鞋俯视。</li>
                <li><b>必须对应：</b>设计前后尽量保持相同角度、距离、构图与纯白背景，鞋体完整且不裁切。</li>
              </ol>
            ) : (
              <ol>
                <li>上传 1–5 张同一主题的产品、服装、包袋、运动、艺术或鞋类灵感图。</li>
                <li>主体清晰、颜色准确，避免把多个无关主题混在同一组。</li>
                <li>系统自动识别来源类别，生成可用于鞋外侧的完整结构化 DNA。</li>
              </ol>
            )}
          </div>
          <div className="sf-intake-form">
            <label className="wide">
              <b>参考组名称</b>
              <input value={intakeName} onChange={(event) => setIntakeName(event.target.value)} placeholder="例如：红黑后跟动势设计参考" />
            </label>
            {intakeMode === 'paired' && (
              <label className="sf-intake-upload">
                <b>原鞋照片</b>
                <span><ImagePlus />{originalFiles.length ? `已选择 ${originalFiles.length}/5 张` : '选择 1–5 张原鞋照片'}<input type="file" accept="image/*" multiple onChange={(event) => { setOriginalFiles(Array.from(event.currentTarget.files || []).slice(0, 5)); event.currentTarget.value = ''; }} /></span>
                <small>{originalFiles.map((item) => item.name).join('、') || '推荐从左外侧开始，完整组按五角度顺序选择。'}</small>
              </label>
            )}
            <label className="sf-intake-upload">
              <b>{intakeMode === 'paired' ? '设计成品照片' : '跨品类灵感照片'}</b>
              <span><Sparkles />{designFiles.length ? `已选择 ${designFiles.length}/5 张` : intakeMode === 'paired' ? '选择 1–5 张设计成品' : '选择 1–5 张同主题灵感图'}<input type="file" accept="image/*" multiple onChange={(event) => { setDesignFiles(Array.from(event.currentTarget.files || []).slice(0, 5)); event.currentTarget.value = ''; }} /></span>
              <small>{designFiles.map((item) => item.name).join('、') || (intakeMode === 'paired' ? '与原鞋角度一一对应，第一张优先选择左外侧。' : '可上传汽车、服装、包袋、运动、艺术、游戏视觉或鞋类参考。')}</small>
            </label>
            <label className="wide">
              <b>来源或补充说明（可选）</b>
              <Textarea rows={3} value={intakeNote} onChange={(event) => setIntakeNote(event.target.value)} placeholder="例如：本工作室历史成品；重点分析鞋头和后跟的颜色呼应。" />
            </label>
          </div>
          <div className="sf-intake-boundary">
            <Check />
            <p><b>上传后自动解构并更新 DNA 库</b><span>完整结构写入成功后自动启用；结构不完整不会污染设计库。失败可重试，已上传照片保留。</span></p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIntakeOpen(false)}>取消</Button>
            <Button disabled={busy} onClick={() => void submitIntake()}>{busy ? <RefreshCw /> : <ImagePlus />}{busy ? '正在上传…' : '上传并自动解构'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={editor} onOpenChange={setEditor}>
        <DialogContent className="sf-library-editor">
          <DialogHeader>
            <DialogTitle>
              {form.id ? '编辑设计库内容' : '新增设计库内容'}
            </DialogTitle>
            <DialogDescription>
              结构化信息会作为后续随机设计的灵感来源和边界。
            </DialogDescription>
          </DialogHeader>
          <div className="sf-library-form">
            <label>
              <b>名称</b>
              <input
                value={form.name}
                onChange={(event) =>
                  setForm({ ...form, name: event.target.value })
                }
              />
            </label>
            <label>
              <b>分类</b>
              <select
                value={form.category}
                onChange={(event) =>
                  setForm({
                    ...form,
                    category: event.target.value as LibraryEntry['category'],
                  })
                }
              >
                {Object.entries(categoryNames).map(([value, label]) => (
                  <option value={value} key={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <b>状态</b>
              <select
                value={form.status}
                onChange={(event) =>
                  setForm({
                    ...form,
                    status: event.target.value as LibraryEntry['status'],
                  })
                }
              >
                <option value="active">已启用</option>
                <option value="draft">待采用</option>
                <option value="archived">已停用</option>
              </select>
            </label>
            <label className="wide">
              <b>设计说明</b>
              <Textarea
                rows={3}
                value={form.summary}
                onChange={(event) =>
                  setForm({ ...form, summary: event.target.value })
                }
              />
            </label>
            <label>
              <b>情绪（顿号分隔）</b>
              <input
                value={form.emotion}
                onChange={(event) =>
                  setForm({ ...form, emotion: event.target.value })
                }
              />
            </label>
            <label>
              <b>{form.designDna ? '配色摘要（由下方 DNA 色卡保存更新）' : '配色（顿号分隔）'}</b>
              <input
                readOnly={Boolean(form.designDna)}
                value={form.palette}
                onChange={(event) =>
                  setForm({ ...form, palette: event.target.value })
                }
              />
            </label>
            <label className="wide">
              <b>{form.designDna ? '构图摘要（由下方 DNA 表达保存更新）' : '构图方式'}</b>
              <input
                readOnly={Boolean(form.designDna)}
                value={form.composition}
                onChange={(event) =>
                  setForm({ ...form, composition: event.target.value })
                }
              />
            </label>
            <label>
              <b>制作工艺</b>
              <input
                value={form.techniques}
                onChange={(event) =>
                  setForm({ ...form, techniques: event.target.value })
                }
              />
            </label>
            <label>
              <b>文化元素</b>
              <input
                value={form.cultureElements}
                onChange={(event) =>
                  setForm({ ...form, cultureElements: event.target.value })
                }
              />
            </label>
            <label>
              <b>适用材质</b>
              <input
                value={form.materialFit}
                onChange={(event) =>
                  setForm({ ...form, materialFit: event.target.value })
                }
              />
            </label>
            <label>
              <b>来源网址</b>
              <input
                value={form.sourceUrl}
                onChange={(event) =>
                  setForm({ ...form, sourceUrl: event.target.value })
                }
              />
            </label>
            <label>
              <b>创意风险 0–1</b>
              <input
                type="number"
                min="0"
                max="1"
                step="0.05"
                value={form.creativeRisk}
                onChange={(event) =>
                  setForm({ ...form, creativeRisk: event.target.value })
                }
              />
            </label>
            <label>
              <b>趋势分 0–10</b>
              <input
                type="number"
                min="0"
                max="10"
                step="0.1"
                value={form.trendScore}
                onChange={(event) =>
                  setForm({ ...form, trendScore: event.target.value })
                }
              />
            </label>
            {form.designDna && <DnaEditor dna={form.designDna} onChange={designDna => setForm({ ...form, designDna })} />}
            <label className="wide sf-library-file">
              <b>参考图片（可选）</b>
              <span>
                <ImagePlus />
                {file?.name ||
                  (form.imageKey ? '保留现有参考图' : '选择 10MB 以内图片')}
                <input
                  type="file"
                  accept="image/*"
                  onChange={(event) => setFile(event.target.files?.[0] || null)}
                />
              </span>
            </label>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditor(false)}>
              取消
            </Button>
            <Button disabled={busy} onClick={() => void save()}>
              {busy ? <RefreshCw /> : <Check />}保存内容
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog
        open={Boolean(deleting)}
        onOpenChange={(value) => !value && setDeleting(null)}
      >
        <DialogContent className="sf-library-confirm">
          <DialogHeader>
            <DialogTitle>确认删除设计库内容</DialogTitle>
            <DialogDescription>
              “{deleting?.name}
              ”将从设计库永久删除。若只是暂时不用，建议选择停用。
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleting(null)}>
              取消
            </Button>
            <Button disabled={busy} onClick={() => void remove()}>
              <Trash2 />
              确认删除
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
