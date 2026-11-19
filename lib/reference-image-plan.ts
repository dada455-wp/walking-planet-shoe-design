const boards = [] as unknown as ({"sourceIds":(string)[];"sha256":string;"url":string;"sourceSize":(number)[];"crop":(number)[];"detailCrops":((number)[])[];"frame":number;"throughFrame":number;"size":(number)[];"boardSha256":string})[];

export type ReferenceImagePlan = {
  version: 'completed-frame-v477';
  sourceId: string;
  sourceSha256: string;
  boardSha256: string;
  url: string;
  width: number;
  height: number;
  selection?: 'manual';
};

// Exact source identity only; no nearest-source, random or program-wide fallback.
export function prepareReferenceImagePlan(hypothesis?: {
  referenceProgram?: unknown;
  referenceVariant?: {sourceId: string; sha256: string};
}): ReferenceImagePlan | undefined {
  const source=hypothesis?.referenceVariant;
  if (!hypothesis?.referenceProgram || !source) return undefined;
  const board=boards.find(item=>item.sha256===source.sha256 && item.sourceIds.includes(source.sourceId));
  if (!board) return undefined;
  return referenceImagePlan(board,source.sourceId);
}

export function prepareSelectedReferenceImagePlan(sourceId:string):ReferenceImagePlan|undefined {
  const board=boards.find(item=>item.sourceIds.includes(sourceId));
  return board&&{...referenceImagePlan(board,sourceId),selection:'manual'};
}

function referenceImagePlan(board:typeof boards[number],sourceId:string):ReferenceImagePlan {
  return {version:'completed-frame-v477',sourceId,sourceSha256:board.sha256,
    boardSha256:board.boardSha256,url:board.url,width:board.size[0],height:board.size[1]};
}

export function validateReferenceImagePlan(plan: ReferenceImagePlan): boolean {
  return plan.version==='completed-frame-v477' && (plan.selection===undefined||plan.selection==='manual') && boards.some(board=>
    board.sha256===plan.sourceSha256 && board.sourceIds.includes(plan.sourceId) &&
    board.boardSha256===plan.boardSha256 && board.url===plan.url &&
    board.size[0]===plan.width && board.size[1]===plan.height);
}

export async function preparedReferenceFile(plan: ReferenceImagePlan, name: string,
  read: typeof fetch=fetch): Promise<File> {
  if (!validateReferenceImagePlan(plan)) throw new Error('参考完成稿与已保存来源不匹配，请重新生成方案');
  const response=await read(plan.url,{cache:'no-store'});
  if (!response.ok) throw new Error('放大参考完成稿读取失败，请稍后重试；尚未调用生图');
  const bytes=await response.arrayBuffer();
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),byte=>byte.toString(16).padStart(2,'0')).join('');
  if (hash!==plan.boardSha256) throw new Error('参考完成稿校验失败，请刷新网站后重试；尚未调用生图');
  // Already prepared from original pixels. Do not recompress the full sheet here.
  return new File([bytes],name,{type:'image/jpeg'});
}
