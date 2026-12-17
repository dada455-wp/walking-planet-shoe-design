import { validateLaceAttachmentContract, type LaceAttachmentContract } from './lace-design.ts';
import { laceMethodPhotoVersion, prepareApprovedLacePhoto } from './lace-photo-reference.ts';

export const LACE_METHOD_GUIDE_ROLE = 'LACE_METHOD_GUIDE';
export const LACE_METHOD_GUIDE_VERSION = 'outer-lace-guide-v4113';

export function laceMethodGuideKey(contract?: LaceAttachmentContract): string {
  if (!contract?.fixing || contract.path.visualShape !== 'continuous-return-arcs'
    || contract.path.topology !== 'cross-tongue-overlay'
    || !validateLaceAttachmentContract(contract).valid) return '';
  return `${LACE_METHOD_GUIDE_VERSION}:${contract.path.orderedAnchorIds.map(id => {
    const anchor = contract.anchors.find(item => item.id === id)!;
    return `${id}/${anchor.side}/${anchor.station}`;
  }).join(',')}`;
}

/** A connection diagram of the frozen plan, with no physical shoe or brand. */
export function laceMethodGuideSvg(contract: LaceAttachmentContract): string {
  if (!laceMethodGuideKey(contract)) throw new Error('外层鞋带走线不完整，尚未准备生图。');
  const stations = [...new Set(contract.anchors.map(anchor => anchor.station))];
  const points = contract.path.orderedAnchorIds.map(id => {
    const anchor = contract.anchors.find(item => item.id === id)!;
    return { x: anchor.side === 'lateral' ? 270 : 630, y: 690 - stations.indexOf(anchor.station) * (330 / Math.max(1, stations.length - 1)) };
  });
  const first = points[0], last = points[points.length - 1];
  const segments = points.slice(1).map((point, index) => {
    const previous = points[index];
    return previous.y === point.y
      ? `C ${previous.x + 55} ${point.y + 70} ${point.x - 55} ${point.y + 70} ${point.x} ${point.y}`
      : `C ${previous.x - 55} ${previous.y - 45} ${point.x + 55} ${point.y + 20} ${point.x} ${point.y}`;
  }).join(' ');
  const cord = `M ${first.x - 40} ${first.y + 55} Q ${first.x - 15} ${first.y + 45} ${first.x} ${first.y} ${segments} Q ${last.x + 20} ${last.y - 25} ${last.x + 55} ${last.y - 55}`;
  const originals = Array.from({ length: 5 }, (_, i) => {
    const y = 650 - i * 65;
    return `<path d="M 320 ${y} L 580 ${y - 60} M 580 ${y} L 320 ${y - 60}"/>`;
  }).join('');
  const anchors = points.map(point => {
    const holeX = point.x < 450 ? point.x - 30 : point.x + 30;
    return `<circle cx="${holeX}" cy="${point.y}" r="15" fill="white" stroke="#888" stroke-width="6"/>
      <ellipse cx="${(holeX + point.x) / 2}" cy="${point.y}" rx="23" ry="12" fill="none" stroke="#171717" stroke-width="7"/>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="880" viewBox="0 0 1400 880">
    <rect width="1400" height="880" fill="white"/>
    <g font-family="Arial, sans-serif" fill="#202020">
      <text x="55" y="54" font-size="30" font-weight="bold">LACE CONNECTION GUIDE</text>
      <text x="55" y="92" font-size="21">Topology only. Fit every station to the target shoe's real leather support.</text>
      <text x="55" y="124" font-size="21">Diagram color and spacing are illustrative. Use the draft's assigned cord color.</text>
      <rect x="218" y="205" width="75" height="535" rx="22" fill="#ededed"/>
      <rect x="607" y="205" width="75" height="535" rx="22" fill="#ededed"/>
      <rect x="310" y="205" width="280" height="535" rx="30" fill="#fafafa" stroke="#ddd"/>
      <text x="382" y="245" font-size="22">TONGUE AREA</text>
      <text x="190" y="790" font-size="21">FRONT / TOE END</text>
      <text x="190" y="185" font-size="21">TOP LACING ROW / BEFORE COLLAR</text>
      <g fill="none" stroke="#b8b8b8" stroke-width="12" stroke-linecap="round">${originals}</g>
      ${anchors}
      <path d="${cord}" fill="none" stroke="#2168bb" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/>
      <text x="750" y="230" font-size="25" font-weight="bold">A = complete original lacing</text>
      <text x="750" y="270" font-size="22">Grey crossing layer below B</text>
      <text x="750" y="330" font-size="25" font-weight="bold">B = ONE continuous outer cord</text>
      <text x="750" y="370" font-size="22">Cross the tongue through opposite loops.</text>
      <text x="750" y="405" font-size="22">Large return arcs + connected front turn.</text>
      <text x="750" y="440" font-size="22">All planned supports carry the same B.</text>
      <text x="750" y="500" font-size="25" font-weight="bold">Eyelet → small black cord loop → B</text>
      <circle cx="805" cy="563" r="20" fill="white" stroke="#888" stroke-width="8"/>
      <ellipse cx="841" cy="563" rx="38" ry="18" fill="none" stroke="#171717" stroke-width="9"/>
      <path d="M 865 520 Q 842 562 865 608" fill="none" stroke="#2168bb" stroke-width="17" stroke-linecap="round"/>
      <text x="750" y="665" font-size="22">Small black loop is flexible cord.</text>
      <text x="750" y="700" font-size="22">Use metal only around the drilled hole.</text>
      <text x="55" y="845" font-size="21">Keep the entire added system inside the lacing area. No heel wrap or loose unused fittings.</text>
    </g>
  </svg>`;
}

export async function prepareLaceMethodGuide(draft: { clientBuild?: string; laceTreatment?: string; laceAttachment?: LaceAttachmentContract }): Promise<{ file: File; key: string; version?: string } | undefined> {
  if (!(Number(draft.clientBuild?.replace('V4.', '')) >= 113) || draft.laceTreatment !== 'new-eyelets') return undefined;
  if (!draft.laceAttachment) throw new Error('缺少本稿外层鞋带连接方案，尚未调用生图。');
  if (Number(draft.clientBuild?.replace('V4.', '')) >= 114) {
    const photo = await prepareApprovedLacePhoto(draft.laceAttachment);
    return { ...photo, version: laceMethodPhotoVersion(draft.laceAttachment) };
  }
  const url = URL.createObjectURL(new Blob([laceMethodGuideSvg(draft.laceAttachment)], { type: 'image/svg+xml' }));
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = 1400;
    canvas.height = 880;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('鞋带走线示意图准备失败，尚未调用生图。');
    context.drawImage(image, 0, 0);
    const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(value => value ? resolve(value) : reject(new Error('鞋带走线示意图导出失败，尚未调用生图。')), 'image/png'));
    return { file: new File([blob], `${LACE_METHOD_GUIDE_VERSION}.png`, { type: 'image/png' }), key: laceMethodGuideKey(draft.laceAttachment) };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export const laceMethodGuideInstruction = 'LACE_METHOD_EXECUTION_V1：LACE_METHOD_GUIDE只展示本稿连接拓扑，不含鞋款，不是输出画布；示意色与站距不是本稿配色或实鞋坐标。灰带A对应原闭合；蓝带B代表本稿已指定颜色的一整根外层带；小黑环是柔软细黑绳，不是D形金属扣、登山扣或皮带挂环。新增孔与黑环均落在原系带区两侧可承接的既有皮片，最后一站仍邻近最后一排原鞋孔，不能延伸到鞋口、领口、后跟或侧墙。B从前端完整跨接回弯，依序跨脚背访问对侧黑环并大弧线折返；保持可追踪的立体绳体、上下遮挡与足够跨度，不沿鞋侧和后跟绕一圈，不贴边描线。每个实际采用的新孔和黑环必须承接完整B；只有扣件或黑环而没有B不算完成。若真实支撑不足以完成路线，整套新增孔、环与B一起取消，保留原闭合；禁止留下空挂件。只输出原鞋完整设计图。';
