'use client';

import { useEffect, useRef, useState } from 'react';
import {
  PART_MATERIALS,
  parseManualPartMap,
  partPixelMask,
  type ManualPartMap,
} from '../lib/manual-shoe-parts';
import { designScopeChoice } from '../lib/position-design';
import { isLockedShoePart } from '../lib/visible-material-regions';
import {
  MATERIAL_TEXTURE_VERSION,
  type MaterialTextureSuggestion,
} from '../lib/material-texture-classifier';
import { extractOriginalMaterialFeatures } from '../lib/material-learning-client';
import { suggestOriginalMaterialModel } from '../lib/material-model-client';
import type { MaterialModelSuggestion } from '../lib/material-model-types';
import {
  MATERIAL_LEARNING_EVENT,
  materialOriginalHash,
  materialMaskHash,
  mineHistoricalSamples,
  readSamples,
  recordSample,
  type HistoricalMaterialInput,
  type MaterialLearningSample,
} from '../lib/material-learning-store';

export type RegionMaterialSuggestion = MaterialTextureSuggestion & {
  model?: MaterialModelSuggestion;
};
export type RegionMaterialSuggestions = Record<string, RegionMaterialSuggestion>;
type Fill = {
  id: string;
  material: string;
  mask: ReturnType<typeof partPixelMask>;
};
type Props = {
  accountId: string;
  source?: { file: File; url: string };
  map?: ManualPartMap;
  history?: HistoricalMaterialInput;
  eligiblePartIds?: string[];
  onSuggestions: (value: RegionMaterialSuggestions) => void;
  onFill: (sourceHash: string, values: Fill[]) => void;
};
export const MODEL_MATERIAL_NAMES: Record<string, string> = {
  leather: '皮革候选',
  'synthetic-material': '合成材料（具体类型待确认）',
  mesh: '网面候选',
  fabric: '织物（布/针织待确认）',
  suede: '绒面候选',
  'plastic-film': '薄膜/覆层候选',
  rubber: '橡胶候选',
  foam: '泡棉候选',
};
// 核对项摘自 methodology-v3/contributions；它们是查看原图的方法，不是已观察事实。
export const MATERIAL_DETAIL_CHECKS: Record<string, string> = {
  leather: '看细纹、毛孔和已露边缘；压纹或涂层不能单独证明皮革。',
  'synthetic-material': '看覆层、已露背衬与边缘是否连续；不能只凭皮纹判为合成革或某种塑料。',
  mesh: '追踪网孔与孔间纱线，区分下层和打孔片材；网面也可能是针织。',
  fabric: '看能否分辨经纬交织或相互套接的线圈；模糊格纹仍保留布/针织待确认。',
  suede: '看短绒方向、纤维与表面明暗；绒面外观不能区分天然皮或合成基材。',
  'plastic-film': '看连续薄边、叠层和透底纹理；反光本身不能证明薄膜或TPU。',
  rubber: '看模压纹理、连续表皮和真实边界；静态照片不能证明橡胶成分或弹性。',
  foam: '看可见泡孔或表皮、模压纹理；未见泡孔不能排除泡棉，也不能仅凭白色厚底判材。',
};
export const materialCandidateNames = (
  suggestion?: RegionMaterialSuggestion,
) =>
  suggestion?.model?.rawCandidates.length
    ? suggestion.model.rawCandidates.slice(0, 3).map(item => MODEL_MATERIAL_NAMES[item.label]).join(' / ')
    : suggestion?.candidates
    .slice(0, 3)
    .map((item) => PART_MATERIALS[item.material])
    .join(' / ') || '尚无稳定候选';

export function MaterialCandidateDetail({ source, suggestion }: {
  source?: { file: File; url: string };
  suggestion?: RegionMaterialSuggestion;
}) {
  const model = suggestion?.model, sample = model?.samples[0];
  if (!source || !model || !sample) return null;
  const [l, t, r, b] = sample.nativeCrop,
    [pl, pt, pr, pb] = sample.nativePatchBounds,
    width = r - l, height = b - t;
  if (!(width > 0 && height > 0)) return null;
  const scale = Math.min(2, 240 / width, 180 / height);
  return <details aria-label="当前候选原图细节" style={{ flexBasis: '100%' }}>
    <summary>放大原图核对</summary>
    <div style={{ position: 'relative', width: width * scale, height: height * scale, overflow: 'hidden', marginTop: 8 }}>
      <img src={source.url} alt="当前部件模型采样位置的原图局部" style={{ position: 'absolute', maxWidth: 'none', width: model.quality.sourceWidth * scale, height: model.quality.sourceHeight * scale, left: -l * scale, top: -t * scale }} />
      <span aria-label="模型内部采样片" style={{ position: 'absolute', left: (pl - l) * scale, top: (pt - t) * scale, width: (pr - pl) * scale, height: (pb - pt) * scale, border: '1px dashed #245bff', pointerEvents: 'none' }} />
    </div>
    <small>本张原图局部 {width}×{height} 像素；虚线是内部采样片。显示放大不增加原图细节。</small>
    {model.rawCandidates.slice(0, 2).map(item => <p key={item.label}><b>{MODEL_MATERIAL_NAMES[item.label]}：</b>{MATERIAL_DETAIL_CHECKS[item.label]}</p>)}
    <small>以上是待核对项，并非模型已看到这些特征。照片外观不能独自确认基材成分。</small>
  </details>;
}

const learningIntents = new Map<string, symbol>();
const learningWrites = new Map<string, Promise<unknown>>();
export async function learnConfirmedMaterial(
  accountId: string,
  source: File,
  map: ManualPartMap,
  partId: string,
) {
  const part = map.parts.find((item) => item.id === partId);
  if (
    !part ||
    part.kind !== 'surface' ||
    part.material === 'unknown' ||
    part.material === 'composite'
  )
    return;
  const mask = partPixelMask(map, part);
  const key = JSON.stringify([
    accountId,
    map.sourceHash,
    mask.width,
    mask.height,
    mask.runs,
  ]);
  const intent = Symbol();
  learningIntents.set(key, intent);
  try {
    const extracted = await extractOriginalMaterialFeatures(source, mask);
    if (learningIntents.get(key) !== intent) return;
    const previous = learningWrites.get(accountId) || Promise.resolve();
    const writing = previous
      .catch(() => undefined)
      .then(() => {
        if (learningIntents.get(key) !== intent) return;
        return recordSample(accountId, {
          original: source,
          map,
          partId,
          features: extracted.features,
          featureVersion: MATERIAL_TEXTURE_VERSION,
          provenance: 'user-confirmed',
          replaceConflict: true,
        });
      });
    learningWrites.set(accountId, writing);
    try {
      return await writing;
    } finally {
      if (learningWrites.get(accountId) === writing)
        learningWrites.delete(accountId);
    }
  } finally {
    if (learningIntents.get(key) === intent) learningIntents.delete(key);
  }
}

export function MaterialLearningPanel({
  accountId,
  source,
  map,
  history,
  eligiblePartIds,
  onSuggestions,
  onFill,
}: Props) {
  const [samples, setSamples] = useState<MaterialLearningSample[]>([]),
    [sampleOwner, setSampleOwner] = useState(''),
    [revision, setRevision] = useState(0),
    [notice, setNotice] = useState(''),
    [progress, setProgress] = useState(''),
    [busy, setBusy] = useState(false),
    [learning, setLearning] = useState(false);
  const identity = useRef(accountId);
  identity.current = accountId;
  const refreshVersion = useRef(0);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  const callbacks = useRef({ onSuggestions, onFill, history });
  callbacks.current = { onSuggestions, onFill, history };
  const mapKey = map ? JSON.stringify(map) : '';
  const eligibleKey = eligiblePartIds ? JSON.stringify(eligiblePartIds) : '';
  const analysisController = useRef<AbortController | undefined>(undefined);
  const analysisIdentity = useRef({ accountId, file: source?.file, mapKey, eligibleKey });
  analysisIdentity.current = { accountId, file: source?.file, mapKey, eligibleKey };
  const published = useRef<{ accountId: string; file?: File; mapKey: string; eligibleKey: string; value: RegionMaterialSuggestions } | undefined>(undefined);
  useEffect(() => {
    let live = true;
    setSampleOwner('');
    setSamples([]);
    setReview(undefined);
    setNotice('');
    setLearning(false);
    const refresh = () => {
      const request = ++refreshVersion.current;
      void readSamples(accountId)
        .then((rows) => {
          if (
            live &&
            request === refreshVersion.current &&
            identity.current === accountId
          ) {
            setSamples(rows);
            setSampleOwner(accountId);
            setRevision((n) => n + 1);
          }
        })
        .catch((error) => {
          if (live && request === refreshVersion.current)
            setNotice(
              error instanceof Error ? error.message : '学习记录读取失败',
            );
        });
    };
    const changed = (event: Event) => {
      if ((event as CustomEvent).detail?.account === accountId) refresh();
    };
    refresh();
    window.addEventListener(MATERIAL_LEARNING_EVENT, changed);
    return () => {
      live = false;
      window.removeEventListener(MATERIAL_LEARNING_EVENT, changed);
    };
  }, [accountId]);
  useEffect(() => {
    let live = true;
    const controller = new AbortController();
    analysisController.current = controller;
    const context = analysisIdentity.current;
    const current = () => live && !controller.signal.aborted && analysisIdentity.current.accountId === accountId && analysisIdentity.current.file === context.file && analysisIdentity.current.mapKey === mapKey && analysisIdentity.current.eligibleKey === eligibleKey;
    const previous = published.current;
    const suggestions: RegionMaterialSuggestions = previous?.accountId === accountId && previous.file === context.file && previous.mapKey === mapKey && previous.eligibleKey === eligibleKey ? Object.fromEntries(Object.entries(previous.value).filter(([, suggestion]) => suggestion.model)) : {};
    callbacks.current.onSuggestions(suggestions);
    setProgress('');
    if (sampleOwner !== accountId || !source || !map || map.version !== 2) {
      setBusy(false);
      return () => { live = false; controller.abort(); };
    }
    const original = source.file,
      snapshot = map;
    setBusy(true);
    setNotice('');
    void (async () => {
      if ((await materialOriginalHash(original)) !== snapshot.sourceHash)
        throw Error('原鞋与编号范围不对应，请重新分析当前照片。');
      if (!current()) return;
      const fills: Fill[] = [], pending: Array<{ id: string; mask: ReturnType<typeof partPixelMask>; maskHash: string }> = [];
      const publish = () => {
        if (!current()) return;
        published.current = { accountId, file: original, mapKey, eligibleKey, value: { ...suggestions } };
        callbacks.current.onSuggestions({ ...suggestions });
      };
      for (const part of snapshot.parts) {
        if (!current()) return;
        if (
          part.kind !== 'surface' ||
          isLockedShoePart(part) ||
          part.boundaryWarning ||
          (eligiblePartIds && !eligiblePartIds.includes(part.id))
        )
          continue;
        const mask = partPixelMask(snapshot, part),
          maskHash = await materialMaskHash(mask);
        if (!current()) return;
        const exact = samples.find(
          (sample) =>
            sample.status === 'active' &&
            sample.provenance === 'user-confirmed' &&
            sample.sourceHash === snapshot.sourceHash &&
            sample.maskHash === maskHash &&
            sample.featureVersion === MATERIAL_TEXTURE_VERSION,
        );
        if (exact && (!part.confirmed || part.material === exact.material)) {
          suggestions[part.id] = {
            status: 'known',
            candidates: [{ material: exact.material, support: 1 }],
            evidence: [
              {
                sampleId: exact.id,
                groupId: exact.sourceHash,
                sourceHash: exact.sourceHash,
                sourceLabel: '本张原鞋已确认的相同范围',
                distance: 0,
              },
            ],
            reason: '复用你在本张原鞋相同范围确认过的材质。',
          };
          if (part.material === 'unknown' && !part.confirmed) fills.push({
            id: part.id,
            material: exact.material,
            mask,
          });
        } else if (!part.confirmed) pending.push({ id: part.id, mask, maskHash });
      }
      publish();
      if (current() && fills.length) callbacks.current.onFill(snapshot.sourceHash, fills);
      for (const [index, part] of pending.entries()) {
        if (!current()) return;
        setProgress(`正在本机分析第 ${index + 1}/${pending.length} 个部件…`);
        try {
          const model = await suggestOriginalMaterialModel(original, part.mask, {
            signal: controller.signal,
            onProgress: (message: string) => { if (current()) setProgress(message); },
          });
          if (!current()) return;
          if (model.sourceHash !== snapshot.sourceHash || model.maskHash !== part.maskHash)
            throw Error('模型结果与当前原图或范围不对应，请重试。');
          suggestions[part.id] = {
            status: model.status === 'draft' ? 'ambiguous' : 'insufficient',
            candidates: [], evidence: [], model,
            reason: `${model.reason} 候选需本人核对，不代表成分确证，也不授予设计权限。`,
          };
        } catch (error) {
          if (!current()) return;
          const reason = error instanceof Error ? error.message : '本机材质模型暂不可用';
          if (!suggestions[part.id]) suggestions[part.id] = { status: 'insufficient', candidates: [], evidence: [], reason: `${reason}；可继续手动选择材质。` };
          setNotice(`${reason}；原有材质与设计稿保持，可手动选择或重试。`);
        }
        publish();
      }
    })()
      .catch((error) => {
        if (current())
          setNotice(
            error instanceof Error ? error.message : '材质学习样本暂时无法读取',
          );
      })
      .finally(() => {
        if (current()) { setBusy(false); setProgress(''); }
      });
    return () => {
      live = false;
      controller.abort();
    };
  }, [accountId, sampleOwner, source?.file, mapKey, eligibleKey, revision]);
  const active = samples.filter((sample) => sample.status === 'active').length,
    pending = samples.filter(
      (sample) => sample.status === 'needs-review',
    ).length;
  async function collectHistory() {
    const owner = accountId;
    setLearning(true);
    try {
      const result = await mineHistoricalSamples(
        accountId,
        callbacks.current.history || {},
        {
          featureVersion: MATERIAL_TEXTURE_VERSION,
          extractFeatures: async (original, mask) =>
            (await extractOriginalMaterialFeatures(original, mask)).features,
        },
      );
      if (alive.current && identity.current === owner)
        setNotice(
          `从历史记录整理出 ${result.recorded} 条待核对材质记录，去重 ${result.duplicates} 条。`,
        );
    } catch (error) {
      if (alive.current && identity.current === owner)
        setNotice(error instanceof Error ? error.message : '历史材质整理失败');
    } finally {
      if (alive.current && identity.current === owner) setLearning(false);
    }
  }
  async function reviewHistorical(sample: MaterialLearningSample) {
    const input = callbacks.current.history,
      records = [
        ...(input?.drafts || []),
        { originals: input?.uploads, originalPartMap: input?.originalPartMap },
      ];
    for (const value of records) {
      if (!value || typeof value !== 'object') continue;
      const record = value as {
          originals?: { viewId: string; file: File }[];
          originalPartMap?: unknown;
        },
        candidate = parseManualPartMap(
          designScopeChoice(record.originalPartMap).drawn,
        );
      if (
        !candidate ||
        candidate.version !== 2 ||
        candidate.sourceHash !== sample.sourceHash
      )
        continue;
      const original = record.originals?.find(
        (photo) => photo?.viewId === 'left_outer',
      )?.file;
      if (!original) continue;
      for (const part of candidate.parts) {
        if (
          part.material !== sample.material ||
          !part.mask ||
          (await materialMaskHash(part.mask)) !== sample.maskHash
        )
          continue;
        return { original, map: candidate, part };
      }
    }
  }
  const [review, setReview] = useState<
    | {
        owner: string;
        sample: MaterialLearningSample;
        original: File;
        map: ManualPartMap;
        partId: string;
        image: string;
      }
    | undefined
  >();
  useEffect(
    () => () => {
      if (review?.image) URL.revokeObjectURL(review.image);
    },
    [review?.image],
  );
  async function openReview(sample: MaterialLearningSample) {
    const owner = accountId;
    try {
      const found = await reviewHistorical(sample);
      if (!found)
        throw Error('原鞋与对应范围当前不可读，请打开该鞋原稿后重新确认。');
      const bitmap = await createImageBitmap(found.original);
      try {
        const canvas = document.createElement('canvas'),
          b = sample.bounds;
        canvas.width = Math.max(1, Math.round(b.width * sample.width));
        canvas.height = Math.max(1, Math.round(b.height * sample.height));
        const ctx = canvas.getContext('2d')!;
        ctx.drawImage(
          bitmap,
          b.x * bitmap.width,
          b.y * bitmap.height,
          b.width * bitmap.width,
          b.height * bitmap.height,
          0,
          0,
          canvas.width,
          canvas.height,
        );
        const blob = await new Promise<Blob>((resolve, reject) =>
          canvas.toBlob(
            (value) =>
              value ? resolve(value) : reject(Error('局部图无法读取')),
            'image/png',
          ),
        );
        if (alive.current && identity.current === owner)
          setReview({
            owner,
            sample,
            original: found.original,
            map: found.map,
            partId: found.part.id,
            image: URL.createObjectURL(blob),
          });
      } finally {
        bitmap.close();
      }
    } catch (error) {
      if (alive.current && identity.current === owner)
        setNotice(error instanceof Error ? error.message : '无法查看历史局部');
    }
  }
  return (
    <div aria-label="网站材质学习" style={{ padding: '12px 0' }}>
      <b>材质候选与确认记录</b>
      <p>
        {busy
          ? progress || '正在读取当前原鞋部件…'
          : `已记录你确认的 ${active} 个原鞋部件，同图可复用。`}{' '}
        新模型在本机给出待确认候选，原图不上传。材质可在编号处修改；确认后保存记录，不会即时重训模型。
      </p>
      {busy ? <button type="button" onClick={() => { analysisController.current?.abort(); setBusy(false); setProgress(''); setNotice('已取消材质分析，可继续手动选择。'); }}>取消材质分析</button> : source && map?.version === 2 && <button type="button" onClick={() => setRevision(n => n + 1)}>重试材质分析</button>}
      <details>
        <summary>
          学习记录{pending ? ` · ${pending} 条历史记录待核对` : ''}
        </summary>
        <p>同一原鞋重复设计按部件去重。历史记录先查看原鞋局部再收录。</p>
        <button
          type="button"
          disabled={learning}
          onClick={() => void collectHistory()}
        >
          {learning ? '正在整理历史…' : '整理本浏览器历史材质'}
        </button>
        {samples
          .filter((sample) => sample.status === 'needs-review')
          .slice(0, 30)
          .map((sample) => (
            <div key={sample.id} style={{ padding: 6 }}>
              {PART_MATERIALS[sample.material]} ·{' '}
              {sample.sourceDraftId || '已上传原鞋'}{' '}
              <button type="button" onClick={() => void openReview(sample)}>
                查看原鞋局部
              </button>
            </div>
          ))}
        {review && review.owner === accountId && (
          <div>
            <img
              src={review.image}
              alt="待核对材质的原鞋局部"
              style={{ maxWidth: 360, maxHeight: 220, objectFit: 'contain' }}
            />
            <p>
              记录材质为 {PART_MATERIALS[review.sample.material]}
              。核对不符时，可在该鞋部件的材质菜单更正。
            </p>
            <button
              type="button"
              onClick={() => {
                if (identity.current !== review.owner) return;
                void learnConfirmedMaterial(
                  review.owner,
                  review.original,
                  review.map,
                  review.partId,
                )
                  .then(() => {
                    if (alive.current && identity.current === review.owner) {
                      setReview(undefined);
                      setNotice('已收录你确认的原鞋材质。');
                    }
                  })
                  .catch((error) => {
                    if (alive.current && identity.current === review.owner)
                      setNotice(error.message);
                  });
              }}
            >
              材质正确，加入学习
            </button>
            <button type="button" onClick={() => setReview(undefined)}>
              关闭
            </button>
          </div>
        )}
      </details>
      {notice && <p role="status">{notice}</p>}
    </div>
  );
}
