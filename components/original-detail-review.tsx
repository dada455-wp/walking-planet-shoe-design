'use client';
// oxlint-disable next/no-img-element -- Evidence must display the original local bytes without an image optimizer.

import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { DETAIL_REVIEW_VERSION, originalDetailChecklist, reviewDisposition, reviewBindingMatches, type DetailObservation, type DetailPoint, type OriginalDetailReview } from '@/lib/original-detail-review';

export type DetailReviewInput = {
  draftId: string; index: number; label: string; original: File; result: string;
  binding: { protocol: string; target: string; originalHash: string; resultHash: string; authorityKey: string };
  previous?: OriginalDetailReview;
};
const initialPoint: DetailPoint = { x: .5, y: .5, zoom: 1 };
function DetailPane({ source, label, point, onPoint, onImageState }: { source: string; label: string; point: DetailPoint; onPoint: (point: DetailPoint) => void; onImageState: (ready: boolean) => void }) {
  return <section className="original-detail-pane">
    <b>{label}</b>
    <button type="button" className="original-detail-image" onClick={event => {
      if (event.detail === 0) { onPoint({ ...point, zoom: 2 }); return; }
      const bounds = event.currentTarget.getBoundingClientRect();
      const x = Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width));
      const y = Math.max(0, Math.min(1, (event.clientY - bounds.top) / bounds.height));
      onPoint({ x, y, zoom: Math.max(point.zoom, 2) });
    }} aria-label={`${label}，点击选择细节；也可用下方位置控件`}>
      <img src={source || undefined} alt={label} onLoad={event => onImageState(event.currentTarget.naturalWidth > 0)} onError={() => onImageState(false)} style={{ transform: `scale(${point.zoom})`, transformOrigin: `${point.x * 100}% ${point.y * 100}%` }} />
    </button>
    <label>放大 {point.zoom.toFixed(1)}× <input aria-label={`${label}放大`} type="range" min="1" max="6" step=".25" value={point.zoom} onChange={event => onPoint({ ...point, zoom: Number(event.target.value) })} /></label>
    <label>横向位置 <input aria-label={`${label}横向位置`} type="range" min="0" max="1" step=".01" value={point.x} onChange={event => onPoint({ ...point, x: Number(event.target.value) })} /></label>
    <label>纵向位置 <input aria-label={`${label}纵向位置`} type="range" min="0" max="1" step=".01" value={point.y} onChange={event => onPoint({ ...point, y: Number(event.target.value) })} /></label>
    <button type="button" onClick={() => onPoint(initialPoint)}>显示完整原比例</button>
  </section>;
}
type ReviewDialogProps = { input: DetailReviewInput | null; onClose: () => void; onSave: (review: OriginalDetailReview) => Promise<void> };
export function OriginalDetailReviewDialog({ input, onClose, onSave }: ReviewDialogProps) {
  return input ? <DetailReviewSession key={`${input.draftId}:${input.index}:${input.binding.originalHash}:${input.binding.resultHash}:${input.binding.authorityKey}`} input={input} onClose={onClose} onSave={onSave} /> : null;
}
function DetailReviewSession({ input, onClose, onSave }: Omit<ReviewDialogProps, 'input'> & { input: DetailReviewInput }) {
  const [originalUrl, setOriginalUrl] = useState('');
  const [observations, setObservations] = useState<Record<string, DetailObservation>>(() => input.previous && reviewBindingMatches(input.previous, input.binding) ? input.previous.observations : {});
  const [active, setActive] = useState('identity');
  const [originalPoint, setOriginalPoint] = useState<DetailPoint>(() => input.previous && reviewBindingMatches(input.previous, input.binding) ? input.previous.observations.identity?.original || initialPoint : initialPoint);
  const [resultPoint, setResultPoint] = useState<DetailPoint>(() => input.previous && reviewBindingMatches(input.previous, input.binding) ? input.previous.observations.identity?.result || initialPoint : initialPoint);
  const [saving, setSaving] = useState(false);
  const [originalLoaded, setOriginalLoaded] = useState('');
  const [resultLoaded, setResultLoaded] = useState('');
  useEffect(() => {
    const url = URL.createObjectURL(input.original);
    // oxlint-disable-next-line react/react-compiler -- Mirror an external Blob URL resource; recreate it after StrictMode cleanup.
    setOriginalUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [input.original]);
  const imagesReady = Boolean(originalUrl && originalLoaded === originalUrl && resultLoaded === input.result);
  const rows = originalDetailChecklist(input.binding.target);
  const current = observations[active];
  const update = (changes: Partial<DetailObservation>) => setObservations(previous => ({ ...previous, [active]: {
    verdict: previous[active]?.verdict || 'pending', note: previous[active]?.note || '', original: originalPoint, result: resultPoint, ...changes,
  } }));
  const review: OriginalDetailReview = { ...input.binding, version: DETAIL_REVIEW_VERSION, reviewedAt: new Date().toISOString(), observations };
  const disposition = reviewDisposition(review, input.binding);
  return <Dialog open onOpenChange={open => { if (!open && !saving) onClose(); }}><DialogContent className="original-detail-dialog">
    <DialogHeader><DialogTitle>{input.label} · 原鞋细节对照</DialogTitle><DialogDescription>这是人工核对，不是自动识别通过。两图裁切或比例可能不同，请分别定位同一实体细节；不能把相同画面坐标当作相同部位。只镜像新设计，原鞋两只不同的标记必须分别保留。</DialogDescription></DialogHeader>
    <div className="original-detail-layout">
      <nav aria-label="细节核对项目">{rows.map(row => <button key={row.id} type="button" className={active === row.id ? 'active' : ''} onClick={() => { setActive(row.id); setOriginalPoint(observations[row.id]?.original || initialPoint); setResultPoint(observations[row.id]?.result || initialPoint); }}><span>{observations[row.id]?.verdict === 'matched' ? '已核对' : observations[row.id]?.verdict === 'failed' ? '不一致' : observations[row.id]?.verdict === 'uncertain' ? '看不清' : '待核对'}</span>{row.label}</button>)}</nav>
      <div><div className="original-detail-panes"><DetailPane source={originalUrl} label="目标角度原鞋" point={originalPoint} onPoint={setOriginalPoint} onImageState={ready => setOriginalLoaded(ready ? originalUrl : '')} /><DetailPane source={input.result} label="当前生成结果" point={resultPoint} onPoint={setResultPoint} onImageState={ready => setResultLoaded(ready ? input.result : '')} /></div>
        <p className="original-detail-warning">{!imagesReady && '图片尚未完整加载或无法显示，不能确认一致。'}只核对两图都实际显示的对应区域。细节被遮挡、原图不清或找不到对应部位时，选择“无法判断”，不要推断通过。A/B 是你核对的鞋只，不预设左右脚。</p>
        <label className="original-detail-note">本项观察（发现不一致时写明鞋只、错误部位和差异）<textarea value={current?.note || ''} placeholder="例如：鞋只 A 内缘的 X 形原标被色块遮盖。系统会对照本角度原鞋与已确认设计返修此处。" onChange={event => update({ note: event.target.value })} /></label>
        <div className="original-detail-verdicts">{([['matched', '对应细节一致'], ['failed', '发现不一致'], ['uncertain', '无法判断']] as const).map(([value, label]) => <button key={value} type="button" disabled={value === 'matched' && !imagesReady} className={current?.verdict === value ? 'active' : ''} onClick={() => update({ verdict: value })}>{label}</button>)}</div>
      </div>
    </div>
    <DialogFooter><p>{disposition === 'matched' ? '全部项目已人工核对；仍是概念效果图，不代表像素级或生产验证。' : input.index === 0 ? '左外侧主设计问题请在设计阶段调整；五视图不会重做设计方案。' : '发现不一致并写明部位后，保存即开始返修本视角；无法判断不会触发返修。'}</p><Button variant="outline" disabled={saving} onClick={onClose}>关闭</Button><Button disabled={saving || !Object.keys(observations).length || (disposition === 'matched' && !imagesReady) || Object.values(observations).some(item => item.verdict === 'failed' && item.note.trim().length < 4)} onClick={async () => { setSaving(true); try { await onSave(review); } finally { setSaving(false); } }}>{saving ? '保存中…' : disposition === 'matched' ? '保存人工核对结果' : disposition === 'failed' && input.index > 0 ? '保存并直接返修本视角' : '保存问题与待核对状态'}</Button></DialogFooter>
  </DialogContent></Dialog>;
}
