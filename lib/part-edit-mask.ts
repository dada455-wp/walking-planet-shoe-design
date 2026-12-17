import {validateMaskPng} from './mask-png.ts';
import type {PartMask} from './part-mask';
/** Real PNG alpha mask transport. This is not the numbered visual guide. */
export function partMaskTransportMode(fields: {
  logoTreatment?: string;
  laceTreatment?: string;
}) {
  return (!fields.logoTreatment || fields.logoTreatment === 'original') &&
    (!fields.laceTreatment || fields.laceTreatment === 'original')
    ? 'native-edit-mask'
    : 'guide-with-independent-actions';
}
export async function decodePartEditMask(
  data: unknown,
  expectedHash: unknown,
  context?:{selection?:PartMask;originalSize?:{width:number;height:number}},
): Promise<File> {
  if (
    typeof data !== 'string' ||
    data.length > 2000000 ||
    !/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(data) ||
    typeof expectedHash !== 'string' ||
    !/^[a-f0-9]{64}$/.test(expectedHash)
  )
    throw Error('部件编辑遮罩缺失或格式无效');
  const bytes = Uint8Array.from(atob(data.split(',')[1]), (c) =>
    c.charCodeAt(0),
  );
  validateMaskPng(bytes,context);
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
  if(hash!==expectedHash)throw Error('部件遮罩内容与冻结记录不一致');
  return new File([bytes],'target-edit-mask.png',{type:'image/png'});
}
