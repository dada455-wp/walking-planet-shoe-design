import {tongueReviewChecklistLabel} from './protected-surface-policy.ts';
// A human comparison record, never an automatic image-model quality score.
export const DETAIL_REVIEW_VERSION = 'original-detail-review-v3';
export const ORIGINAL_DETAIL_BOARD_ROLE = 'TARGET_ORIGINAL_DETAIL_BOARD';
export type DetailVerdict = 'pending' | 'matched' | 'failed' | 'uncertain';
export type DetailPoint = { x: number; y: number; zoom: number };
export type DetailObservation = { verdict: DetailVerdict; note: string; original: DetailPoint; result: DetailPoint };
export type OriginalDetailReview = {
  version: string; protocol: string; target: string;
  originalHash: string; resultHash: string; authorityKey: string; reviewedAt: string;
  observations: Record<string, DetailObservation>;
};
export function originalDetailChecklist(target: string) {
  return [
    { id: 'identity', label: target.startsWith('pair_') ? '逐只确认真实左右脚、可见内外侧与遮挡；不以画面左右代替脚别' : '确认这仍是原图同一只鞋、同一可见面与方向' },
    { id: 'original_marks_a', label: `${target.startsWith('pair_') ? '鞋只 A：' : ''}逐项核对整排字标、独立图标、品牌条纹及小字，平面印字也在内；不能只剩徽记而丢失整排品牌字` },
    ...(target.startsWith('pair_') ? [{ id: 'original_marks_b', label: '鞋只 B：单独按它自己的原图核对；保留与 A 不同的标记、位置和结构，不能镜像克隆 A' }] : []),
    { id: 'construction', label: '逐只与原鞋核对固定部件原色：完整鞋舌及其 Logo、字标、织标；鞋口和整片领口部件；内里、内衬；拉环、提带及原标识；原速开系统及导向件；原眼圈、孔口、金属件与金属 Logo；原装饰细绳、固定细带、彩色滚边、嵌条、对比色车线；接地外底、底纹、凸齿及外底侧边圈、包边和上翻边。普通鞋带按本稿设计核对。' },
    { id: 'tongue', label: tongueReviewChecklistLabel },
    { id: 'design_mapping', label: '只镜像新增设计层；内外侧来源、端点与完整鞋带状态正确，原品牌文字不随设计镜像' },
  ];
}
export function reviewBindingMatches(review: OriginalDetailReview | undefined, expected: { protocol: string; target: string; originalHash: string; resultHash: string; authorityKey: string }) {
  return Boolean(review && review.version === DETAIL_REVIEW_VERSION && review.protocol === expected.protocol && review.target === expected.target
    && review.originalHash === expected.originalHash && review.resultHash === expected.resultHash && review.authorityKey === expected.authorityKey);
}
export function reviewDisposition(review: OriginalDetailReview | undefined, expected: { protocol: string; target: string; originalHash: string; resultHash: string; authorityKey: string }): DetailVerdict {
  if (!review || !reviewBindingMatches(review, expected)) return 'pending';
  const observations = originalDetailChecklist(expected.target).map(item => review.observations[item.id]);
  if (observations.some(item => item?.verdict === 'failed')) return 'failed';
  if (observations.some(item => item?.verdict === 'uncertain')) return 'uncertain';
  if (observations.every(item => item?.verdict === 'matched' && item.note.trim().length >= 2
    && [item.original, item.result].every(point => point && Number.isFinite(point.x) && Number.isFinite(point.y)
      && point.x >= 0 && point.x <= 1 && point.y >= 0 && point.y <= 1 && point.zoom >= 1 && point.zoom <= 6))) return 'matched';
  return 'pending';
}
export function reviewRepairInstruction(review: OriginalDetailReview, targetLabel: string): string {
  const labels = new Map(originalDetailChecklist(review.target).map(item => [item.id, item.label]));
  const failures = Object.entries(review.observations).filter(([, item]) => item.verdict === 'failed' && item.note.trim());
  if (!failures.length) return '';
  const colorOnly = failures.some(([id]) => id === 'construction' || id === 'tongue')
    ? '固定部件原色问题只恢复点名部件的原鞋颜色，保留当前轮廓和纹理，不拼接重新生成的鞋片。普通鞋带及其他设计沿用当前稿，另有明确点名的返修项按其要求执行。\n' : '';
  return `只返修${targetLabel}中以下已核对的错误；逐项按目标角度原鞋及当前已确认的设计来源修正，未点名区域保持当前图：\n${colorOnly}${failures.map(([id, item], index) => `${index + 1}. ${id === 'construction' ? '固定部件原色（按备注范围）' : labels.get(id) || id}：${item.note.trim()}`).join('\n')}`;
}
export async function detailEvidenceHash(blob: Blob) {
  const digest = await crypto.subtle.digest('SHA-256', await blob.arrayBuffer());
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}
export const originalDetailCropRegions = [
  { id: 'A', x: 0, y: 0, width: .6, height: .6 },
  { id: 'B', x: .4, y: 0, width: .6, height: .6 },
  { id: 'C', x: 0, y: .4, width: .6, height: .6 },
  { id: 'D', x: .4, y: .4, width: .6, height: .6 },
] as const;
export const originalDetailEvidenceInstruction = `TARGET_ORIGINAL_DETAIL_BOARD仅含目标原图的四块重叠放大裁切：A左上、B右上、C左下、D右下。这是图像区域，绝非左右脚或内外侧；按可见地标对应回目标原图。它只作证据，不是输出画布或设计来源。逐只核对原标清单、小字、车线、网窗边界、装饰绳／交叉缝绳、彩色滚边与完整接地外底边圈的原色、路线、遮挡；每项留在原实体载体及相对位置，不抹去、不从实体片移到网窗。两只鞋的原有差异保留，仅新增设计层可镜像，原结构、Logo和可读字不能镜像。模糊或遮挡细节不猜造。此证据不是像素保护蒙版或自动视觉通过。`;
