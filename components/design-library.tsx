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
};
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
] as const;
const categoryNames: Record<string, string> = {
  theme: '设计主题',
  trend: '趋势信号',
  culture: '文化元素',
  material: '材质规则',
  historical: '历史 DNA',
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
  };
}

export function DesignLibrary({
  open,
  onOpenChange,
  entries,
  onReload,
  onNotice,
}: {
  open: boolean;
  onOpenChange: (value: boolean) => void;
  entries: LibraryEntry[];
  onReload: () => Promise<void>;
  onNotice: (value: string) => void;
}) {
  const [tab, setTab] = useState('all'),
    [editor, setEditor] = useState(false),
    [form, setForm] = useState<FormState>(blank),
    [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false),
    [deleting, setDeleting] = useState<LibraryEntry | null>(null);
  const visible = useMemo(
    () => entries.filter((entry) => tab === 'all' || entry.category === tab),
    [entries, tab],
  );
  const activeCount = entries.filter(
      (entry) => entry.status === 'active',
    ).length,
    draftCount = entries.filter((entry) => entry.status === 'draft').length;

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

  async function changeStatus(entry: LibraryEntry) {
    const status = entry.status === 'active' ? 'archived' : 'active';
    await fetch('/api/library', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ id: entry.id, status }),
    });
    await onReload();
    onNotice(
      status === 'active'
        ? '条目已启用，将参与后续随机设计。'
        : '条目已停用，历史数据仍然保留。',
    );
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
            <SheetTitle>鞋类设计趋势参考库</SheetTitle>
            <SheetDescription>
              在“鞋类设计趋势参考库”对话中上传参考照片；每日工作任务自动解构并同步为“待采用”内容，设计师启用后才参与生成。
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
                对话照片与每日趋势自动同步
              </span>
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
                  </div>
                  <div className="sf-library-actions">
                    <button
                      title="编辑"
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
                <p>当前分类还没有内容。</p>
              </div>
            )}
          </div>
        </SheetContent>
      </Sheet>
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
              <b>配色（顿号分隔）</b>
              <input
                value={form.palette}
                onChange={(event) =>
                  setForm({ ...form, palette: event.target.value })
                }
              />
            </label>
            <label className="wide">
              <b>构图方式</b>
              <input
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
