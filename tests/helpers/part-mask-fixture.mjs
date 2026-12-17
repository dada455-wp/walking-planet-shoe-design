import { deflateSync } from 'node:zlib';
import { decodePartMask } from '../../lib/part-mask.ts';
import { selectedPartMask } from '../../lib/manual-shoe-parts.ts';
const crc32 = (bytes) => {
  let c = 0xffffffff;
  for (const b of bytes) {
    c ^= b;
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
  }
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (name, data) => {
  const type = Buffer.from(name),
    n = Buffer.alloc(4),
    crc = Buffer.alloc(4);
  n.writeUInt32BE(data.length);
  crc.writeUInt32BE(crc32(Buffer.concat([type, data])));
  return Buffer.concat([n, type, data, crc]);
};
/** A valid RGBA PNG, generated offline from the actual frozen selection. */
export function fixturePartMask(map) {
  const mask = selectedPartMask(map);
  if (!mask) throw Error('No selected fixture pixels');
  const bits = decodePartMask(mask),
    header = Buffer.alloc(13);
  header.writeUInt32BE(mask.width);
  header.writeUInt32BE(mask.height, 4);
  header[8] = 8;
  header[9] = 6;
  const raw = Buffer.alloc(mask.height * (1 + mask.width * 4));
  for (let y = 0; y < mask.height; y++)
    for (let x = 0; x < mask.width; x++) {
      const at = y * (1 + mask.width * 4) + 1 + x * 4;
      raw[at] = 255;
      raw[at + 1] = 255;
      raw[at + 2] = 255;
      raw[at + 3] = bits[y * mask.width + x] ? 0 : 255;
    }
  return (
    'data:image/png;base64,' +
    Buffer.concat([
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
      chunk('IHDR', header),
      chunk('IDAT', deflateSync(raw)),
      chunk('IEND', Buffer.alloc(0)),
    ]).toString('base64')
  );
}

export function fixtureOriginalPng(label='original',width=40,height=30){const header=Buffer.alloc(13);header.writeUInt32BE(width);header.writeUInt32BE(height,4);header[8]=8;header[9]=6;const raw=Buffer.alloc(height*(1+width*4));for(let y=0;y<height;y++)for(let x=0;x<width;x++){const i=y*(1+width*4)+1+x*4;raw.set([160,155,150,255],i);}return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),chunk('tEXt',Buffer.from('view\0'+label)),chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]);}
