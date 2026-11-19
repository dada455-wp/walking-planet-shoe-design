import { parseOriginalLogoPlan } from './shoe-logo-plan.ts';
import { originalDetailCropRegions, ORIGINAL_DETAIL_BOARD_ROLE } from './original-detail-review.ts';
import { MANUAL_PART_MAP_ROLE } from './manual-shoe-parts.ts';

// Evidence only: does not segment shoes, assign foot identity, or modify outputs.
export async function prepareOriginalDetailEvidence(fields: Record<string, string>, files: File[]) {
  const roles: string[] = JSON.parse(fields.imageRoles || '[]');
  if (roles.length !== files.length) throw new Error('原鞋细节证据与参考角色不一致。');
  if (roles.includes(ORIGINAL_DETAIL_BOARD_ROLE)) return { fields, files };
  const originalIndex = roles.indexOf(`ORIGINAL_${fields.targetView.toUpperCase()}`);
  if (originalIndex < 0 || !files[originalIndex]) throw new Error('缺少目标角度原鞋，不能建立细节证据。');
  const logoPlan = fields.mode === 'master' && fields.logoTreatment !== 'original'
    && Number((fields.clientBuild || '').replace('V4.', '')) >= 109
    && JSON.parse(fields.designSurfaceSelection || '[]').includes('logo')
    ? parseOriginalLogoPlan(JSON.parse(fields.originalLogoPlan || 'null')) : undefined;
  const logoCrops = logoPlan?.marks.flatMap((mark, index) => mark.editable
    ? [{ ...mark.box, id: String(index + 1) }] : []) || [];
  const source = await createImageBitmap(files[originalIndex]);
  try {
    const canvas = document.createElement('canvas');
    const isLogoBoard = logoCrops.length > 0;
    const crops = isLogoBoard ? logoCrops : originalDetailCropRegions;
    const columns = isLogoBoard && crops.length > 6 ? 4 : 2;
    const rows = Math.ceil(crops.length / columns);
    const cellWidth = 2400 / columns;
    const cellHeight = Math.floor(1600 / rows);
    canvas.width = 2400;
    canvas.height = rows * cellHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('浏览器无法建立原鞋细节证据，请重新打开页面。');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    crops.forEach((region, index) => {
      const x = (index % columns) * cellWidth;
      const y = Math.floor(index / columns) * cellHeight;
      const sw = source.width * region.width;
      const sh = source.height * region.height;
      const scale = Math.min((cellWidth - 24) / sw, (cellHeight - 46) / sh);
      const dw = sw * scale;
      const dh = sh * scale;
      ctx.drawImage(source, source.width * region.x, source.height * region.y, sw, sh,
        x + (cellWidth - dw) / 2, y + 34 + (cellHeight - 46 - dh) / 2, dw, dh);
      ctx.fillStyle = '#171717';
      ctx.font = '18px sans-serif';
      ctx.fillText(isLogoBoard ? `ORIGINAL LOGO #${region.id}` : `ORIGINAL ${fields.targetView} / CROP ${region.id}`, x + 12, y + 24);
    });
    const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(value => value ? resolve(value) : reject(new Error('原鞋细节证据编码失败。')), 'image/png'));
    // The request contract puts source crops before the target part map. Keep
    // each file paired with its role even when the map was prepared first.
    const at = roles.includes(MANUAL_PART_MAP_ROLE) ? roles.indexOf(MANUAL_PART_MAP_ROLE) : roles.length;
    return {
      files: [...files.slice(0, at), new File([blob], `${fields.targetView}-original-detail-evidence.png`, { type: 'image/png' }), ...files.slice(at)],
      fields: { ...fields, ...(isLogoBoard ? { originalDetailKind: 'marked-logo-crops' } : {}), imageRoles: JSON.stringify([...roles.slice(0, at), ORIGINAL_DETAIL_BOARD_ROLE, ...roles.slice(at)]) },
    };
  } finally { source.close(); }
}
