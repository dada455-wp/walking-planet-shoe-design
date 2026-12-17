import { validateLaceAttachmentContract, type LaceAttachmentContract } from './lace-design.ts';
import {isOriginalLaceMethod,ORIGINAL_LACE_METHOD_VERSION,ORIGINAL_LACE_SOURCES} from './original-lace-data.ts';

export const APPROVED_LACE_PHOTO_VERSION = 'approved-lace-photo-v4114';
export const APPROVED_LACE_PHOTO_URL = '/lace-references/approved-lace-v4114.png';
export const APPROVED_LACE_PHOTO_SHA256 = '74b5c80e862cb681aac7844b5816f104fd7dd79b80b45098a0afa23a1ede9ccd';

export function approvedLacePhotoKey(contract?: LaceAttachmentContract): string {
  if(contract?.originalMethod){
    if(!isOriginalLaceMethod(contract.originalMethod)||!validateLaceAttachmentContract(contract).valid)return '';
    const m=contract.originalMethod;
    return `${m.version}:${m.sourceId}:${m.sha256}:${m.targetOriginalHash}:${m.layout}:${m.holeEdge}:${contract.anchors.map(a=>a.id).join(',')}`;
  }
  if (!contract?.fixing || contract.path.visualShape !== 'continuous-return-arcs'
    || contract.path.topology !== 'cross-tongue-overlay'
    || !validateLaceAttachmentContract(contract).valid) return '';
  return `${APPROVED_LACE_PHOTO_VERSION}:${APPROVED_LACE_PHOTO_SHA256}:${contract.path.orderedAnchorIds.map(id => {
    const anchor = contract.anchors.find(item => item.id === id)!;
    return `${id}/${anchor.side}/${anchor.station}`;
  }).join(',')}`;
}

/** Verified user-approved pixels, never a substitute illustration. */
export async function readApprovedLacePhoto(read: typeof fetch = fetch): Promise<Blob> {
  const response = await read(APPROVED_LACE_PHOTO_URL, { cache: 'force-cache' });
  if (!response.ok) throw new Error('认可鞋带照片读取失败，尚未调用生图。');
  const bytes = await response.arrayBuffer();
  const digest = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), byte => byte.toString(16).padStart(2, '0')).join('');
  if (digest !== APPROVED_LACE_PHOTO_SHA256) throw new Error('认可鞋带照片校验失败，尚未调用生图。');
  return new Blob([bytes], { type: 'image/png' });
}

// The wide crop follows the lacing and excludes the tongue mark and side brand.
export const approvedLaceRouteClip = [[0,185],[1130,185],[1380,370],[1260,500],[1220,625],[1050,690],[1000,780],[940,895],[0,895]] as const;
let approvedBoard: Promise<Blob> | undefined;

async function renderApprovedLaceBoard(): Promise<Blob> {
  const photo = await createImageBitmap(await readApprovedLacePhoto());
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 1800;
    canvas.height = 1120;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('认可鞋带照片准备失败，尚未调用生图。');
    context.fillStyle = 'white';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = '#171717';
    context.font = 'bold 32px sans-serif';
    context.fillText('USER-APPROVED LACING PHOTO', 25, 45);
    context.font = '23px sans-serif';
    context.fillText('Construction reference only. Edit INPUT 1 target shoe. Use its own brand, panels and draft colors.', 25, 85);
    context.save();
    context.translate(25, 135);
    context.scale(1300 / 1380, 1300 / 1380);
    context.translate(0, -185);
    context.beginPath();
    approvedLaceRouteClip.forEach(([x, y], index) => index ? context.lineTo(x, y) : context.moveTo(x, y));
    context.closePath();
    context.clip();
    context.drawImage(photo, 0, 0);
    context.restore();
    context.drawImage(photo, 1410, 275, 220, 240, 1370, 165, 360, 393);
    context.drawImage(photo, 630, 650, 260, 245, 1370, 650, 360, 339);
    context.fillStyle = '#171717';
    context.font = 'bold 23px sans-serif';
    context.fillText('1. Continuous outer cord ABOVE original lacing', 25, 125);
    context.fillText('2. Upper anchor / return', 1370, 140);
    context.fillText('3. Eyelet / black cord loop', 1370, 625);
    context.font = '25px sans-serif';
    context.fillText('A = original cream lace. B = continuous taupe outer cord. Black = small flexible fixing loops.', 25, 885);
    context.fillText('Follow the photographed loop-through connection, outward return and raised broad arcs over A.', 25, 935);
    context.fillText('Fit anchors beside the original eyelet panel. Every used black loop carries B.', 25, 985);
    context.fillText('Visible-side holes do not form a side-panel polygon, heel wrap or decorative line.', 25, 1035);
    return await new Promise<Blob>((resolve, reject) => canvas.toBlob(value => value ? resolve(value) : reject(new Error('认可鞋带照片导出失败，尚未调用生图。')), 'image/png'));
  } finally {
    photo.close();
  }
}

export async function prepareApprovedLacePhoto(contract: LaceAttachmentContract): Promise<{ file: File; key: string }> {
  const key = approvedLacePhotoKey(contract);
  if (!key) throw new Error('新增鞋带与认可照片方法不一致，尚未调用生图。');
  if(contract.originalMethod)return {file:new File([await renderOriginalMethodBoard(contract)],ORIGINAL_LACE_METHOD_VERSION+'.png',{type:'image/png'}),key};
  approvedBoard ??= renderApprovedLaceBoard().catch(error => { approvedBoard = undefined; throw error; });
  return { file: new File([await approvedBoard], `${APPROVED_LACE_PHOTO_VERSION}.png`, { type: 'image/png' }), key };
}

export function laceMethodPhotoVersion(contract?:LaceAttachmentContract):string{return contract?.originalMethod?ORIGINAL_LACE_METHOD_VERSION:APPROVED_LACE_PHOTO_VERSION;}
export const originalLacePhotoCrops={N073:[[400,960,195,170],[610,855,250,115]],N005:[[350,855,250,185],[630,800,250,185]]} as const;
export async function readOriginalLaceSource(contract:LaceAttachmentContract,read:typeof fetch=fetch):Promise<Blob>{
 const m=contract.originalMethod!;if(!isOriginalLaceMethod(m))throw Error('原D鞋带照片来源无效');
 const response=await read(ORIGINAL_LACE_SOURCES[m.sourceId].url,{cache:'force-cache'});if(!response.ok)throw Error('原D固定细绳照片读取失败，尚未调用生图');
 const bytes=await response.arrayBuffer(),hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
 if(hash!==m.sha256)throw Error('原D固定细绳照片校验失败，尚未调用生图');
 return new Blob([bytes],{type:'image/png'});
}
async function renderOriginalMethodBoard(contract:LaceAttachmentContract):Promise<Blob>{
 const m=contract.originalMethod!;
 const photo=await createImageBitmap(await readOriginalLaceSource(contract));
 try{const canvas=document.createElement('canvas');canvas.width=1160;canvas.height=640;const c=canvas.getContext('2d');if(!c)throw Error('固定细绳照片准备失败');c.fillStyle='white';c.fillRect(0,0,1160,640);c.fillStyle='#202020';c.font='bold 28px sans-serif';c.fillText('ORIGINAL D METHOD / CONNECTION DETAILS ONLY',24,42);c.font='21px sans-serif';c.fillText('A preserved. Separate thin black fixing cord carries one complete single-color B.',24,83);
 originalLacePhotoCrops[m.sourceId].forEach(([sx,sy,sw,sh],i)=>{const scale=Math.min(544/sw,390/sh),w=sw*scale,h=sh*scale;c.drawImage(photo,sx,sy,sw,sh,24+i*568+(544-w)/2,120+(390-h)/2,w,h);});
 c.fillStyle='#202020';c.font='21px sans-serif';c.fillText('Do not copy source shoe, colors, hole count or coordinates. Use target leather supports.',24,552);c.fillText('Groups are not holes. No universal metal eyelet, four-station or return-route template.',24,591);
 return await new Promise<Blob>((ok,no)=>canvas.toBlob(b=>b?ok(b):no(Error('固定细绳照片导出失败')),'image/png'));}finally{photo.close();}
}

// Recovered from the approved Oct 22 request and its V4.29 route construction.
// The saved pre-V4.115 instruction remains available for historical retries.
export const restoredLaceSeparationInstruction = 'RESTORED_LACE_ROUTE_V4115：沿用此前确认的两套独立鞋带。A及原孔是完整原闭合，原孔数量、孔位、孔口和原穿法逐项保留；B全部位于A上方，永不进入原孔、永不钻到A下方、永不与A交替编织，不以B替换A任一横段或回折。新孔排与原孔排之间保留清楚、连续的皮面间隔；新增黑绳环只固定在新孔，不能套住原鞋带或原眼圈。恢复两路跨舌、前端相连的连续走线：从一侧最后的新孔站出发，交替跨侧向前，经过最前端同一站的内外侧跨接，再沿另一组交替站位向后回程，两个物理端都归于上方系带区，不能留一端在鞋头或拉到后跟。最前端明确显示B自身同色的来去两腿及圆弯，不能借A补回程。完整是同一根实体完整，不要求一张侧图露出整只鞋两侧所有孔、环或绳段；内侧和隐藏段随原鞋透视遮挡，不移到外侧补画、不为展示全路径改镜头。只画本角度真实可见的新增孔与黑环，仍按认可照片保留B在A上方的大弧线和层次。';

export function approvedLacePhotoExecutionInstruction(revision: number,attachment?:LaceAttachmentContract): string {
  if(revision>=139&&attachment?.originalMethod)return 'LACE_METHOD_EXECUTION_V1 ORIGINAL_D_PHOTO_V4139：两个局部均来自原始资料的连接细节，不是两只鞋或目标孔位图。只借鉴新增孔→独立细黑绳环→完整单色外层B的连接方式；原鞋、A、固定点适配和孔上限由本稿唯一鞋带合同决定，不从局部照复制固定孔数、金属孔排、字样、品牌或参考鞋结构。';
  if (revision < 115) return approvedLacePhotoInstruction;
  return approvedLacePhotoInstruction.replace('正常整鞋尺度仍须看见完整B及其跨脚背体量，', '正常整鞋尺度呈现本角度可见的B及其跨脚背体量，')
    + restoredLaceSeparationInstruction;
}

export const approvedLacePhotoInstruction = 'LACE_METHOD_EXECUTION_V1 APPROVED_PHOTO_V4114：LACE_METHOD_GUIDE是用户明确认可照片的走线及固定点放大裁切，必须先看照片再落带。照片中的奶白带为A、灰棕粗带为B、细黑绳为固定环；目标原带A保持原色与原穿法。只借鉴照片中的立体连接、回弯和绳体层次，B改用本稿已选颜色。孔位沿原鞋眼片向鞋面外偏的实体皮片排列，按目标原鞋自己的边界与原孔排核对。rear仅指最后一排原系带孔邻近，严禁移到后跟；不在大侧片中央、底边、领口安排孔。每个金属孔眼只穿细黑绳环，B通过黑环，在固定环处形成照片那样的回弯和两腿，向原鞋带上方拱起，连续形成宽大松弧与前端完整跨接。不要把孔之间的连接画成贴在同侧鞋面上的长直线、三角形、多边形、同侧X或环绕后跟；不能把B穿进原A的孔排、编进原A或只加黑扣。正常整鞋尺度仍须看见完整B及其跨脚背体量，每个采用的新孔/黑环都承接B；整套新增孔、环与B一起成立，支撑不足则整套新增孔、环与B一起取消，禁止留下空挂件。照片中的鞋型、品牌、原带颜色、材质和孔位坐标不移植，鞋型与原标只看INPUT 1。此照片只用于新主图的新增鞋带施工，输出一张完整原鞋设计图。';
