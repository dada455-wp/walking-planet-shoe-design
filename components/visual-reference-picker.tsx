"use client";

import { useState } from 'react';
import { referenceChoice, replaceReferenceChoice, visualReferenceChoices } from '../lib/visual-reference-policy';

export function VisualReferencePicker({ intent, onChange }: { intent: string; onChange: (value: string) => void }) {
  const [open, setOpen] = useState(false);
  const [choosingReference, setChoosingReference] = useState(false);
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const choice = referenceChoice(intent);
  const selected = visualReferenceChoices.find(reference => reference.ids.includes(choice));
  const pending = open && choosingReference && !selected;
  const mode = pending || choice.startsWith('N') ? 'selected' : choice;
  const search = query.trim().toLowerCase();
  const rows = visualReferenceChoices.filter(reference => `${reference.id} ${reference.description}`.toLowerCase().includes(search));

  function choose(value: string) {
    setChoosingReference(false);
    onChange(replaceReferenceChoice(intent.replace(/【(?:开放方法|资料DNA):[^】]+】/gu, ''), value));
  }

  return <section className="sf4-surface-selector" aria-label="设计参考方向">
    <b>选设计参考 · 文字要求可留空</b>
    <p>手选时可用相近鞋型。生成只使用提炼出的配色关系、表现方式和部位关系，在原鞋已选且材质相容的位置重新设计主色与主形。你指定的颜色优先。原参考图可在设计稿中回看。</p>
    <label>参考方式 <select aria-label="参考方式" value={mode} onChange={event => {
      if (event.target.value === 'selected') {
        setChoosingReference(true);
        setOpen(true);
        return;
      }
      setOpen(false);
      choose(event.target.value);
    }}>
      <option value="auto">自动从适配参考安排不同方向</option>
      <option value="selected">{pending ? '手选参考 · 待点选图片' : '手选一张参考'}</option>
      <option value="free">自由创作 · 不发送参考图片</option>
    </select></label>
    {pending && <p role="status">点一张图片即可应用。当前仍使用{choice === 'free' ? '自由创作' : '自动参考'}。</p>}
    {selected && <div style={{ marginTop: 10 }}>
      <b>{selected.id}</b> · {selected.description}
      <img src={selected.url} alt="当前选择的完整构图及同稿工艺细节" loading="lazy" style={{ display: 'block', width: '100%', maxWidth: 380, height: 220, objectFit: 'contain', background: 'white' }} />
    </div>}
    <details open={open} onToggle={event => {
      const next = event.currentTarget.open;
      setOpen(next);
      if (!next) setChoosingReference(false);
    }}>
      <summary>浏览已有参考图片</summary>
      {open && <>
        <input aria-label="搜索参考" value={query} onChange={event => { setQuery(event.target.value); setPage(0); }} placeholder="搜颜色、骨架、符号、做旧等" />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))', gap: 10, marginTop: 12 }}>
          {rows.slice(page * 9, page * 9 + 9).map(reference => <button type="button" key={reference.id} aria-pressed={reference.ids.includes(choice)} onClick={() => choose(reference.id)} style={{ display: 'grid', gap: 6, padding: 8, textAlign: 'left' }}>
            <img src={reference.url} alt={reference.description} loading="lazy" style={{ width: '100%', height: 125, objectFit: 'contain', background: 'white' }} />
            <b>{reference.id}</b><span>{reference.description}</span>
          </button>)}
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginTop: 10 }}>
          <button type="button" disabled={!page} onClick={() => setPage(page - 1)}>上一页</button>
          <span>{page + 1}/{Math.max(1, Math.ceil(rows.length / 9))}</span>
          <button type="button" disabled={(page + 1) * 9 >= rows.length} onClick={() => setPage(page + 1)}>下一页</button>
        </div>
      </>}
    </details>
  </section>;
}
