import {safeDesignName,createExportDirectory} from './design-export.ts';

type LeftDraft={id:string;name:string;imageUrl?:string;views:(string|undefined)[];status:string;viewStatus:string[];masterRevision?:number;
  revisionHistory?:{imageUrl:string;[key:string]:unknown}[];[key:string]:unknown};
export type LeftExportSnapshot={id:string;name:string;imageUrl?:string;viewImage?:string;revision:number;images:string[]};
export type SavedLeftImage={source:string;name:string;bytes:number;sha256:string};
export type LeftExportReceipt={snapshot:LeftExportSnapshot;files:SavedLeftImage[]};
export type ExportDirectory={name:string;getDirectoryHandle(name:string,options:{create:boolean}):Promise<ExportDirectory>;
  queryPermission?:(options:{mode:'readwrite'})=>Promise<string>;requestPermission?:(options:{mode:'readwrite'})=>Promise<string>;
  getFileHandle(name:string,options:{create:boolean}):Promise<{createWritable():Promise<{write(data:Blob):Promise<void>;close():Promise<void>;abort?():Promise<void>}>;getFile():Promise<Blob>}>};
export type DirectoryPickerWindow={showDirectoryPicker?:(options:{mode:'read'|'readwrite';id:string})=>Promise<ExportDirectory>};
export type PendingPageLeftExport={root:ExportDirectory;snapshots:LeftExportSnapshot[];accountId:string};

/** Explain the same gates displayed beside the export button; never relax cleanup checks. */
export function pageLeftExportBlockReason(state:{progress:string;generating:boolean;viewTasks:number;runState:string;importing:boolean;uploading:boolean;available:number}){
  if(state.progress)return state.progress;
  if(state.uploading)return '照片正在处理，完成后可下载。';
  if(state.importing)return '正在读取或追加本机设计，完成后可下载。';
  if(state.runState==='paused')return '任务已暂停：请继续完成或点击“结束全部”，再下载。';
  if(state.generating||state.runState==='running')return '设计任务正在进行，完成后可下载。';
  if(state.viewTasks>0)return '还有五视图、重试或修改任务，全部结束后可下载。';
  if(!state.available)return '当前页没有可下载的左外侧图片；可切换到有图片的批次或页面。';
  return '';
}

/** Called with the current rendered page only; capture before opening the picker. */
export function capturePageLeftImages(drafts:readonly LeftDraft[]):LeftExportSnapshot[]{
  return drafts.filter(d=>d.status!=='generating'&&d.status!=='waiting'&&!d.viewStatus.includes('generating')).flatMap(d=>{
    const images=[...new Set([d.imageUrl,d.views[0]].filter((v):v is string=>Boolean(v)))];
    return images.length?[{id:d.id,name:d.name,imageUrl:d.imageUrl,viewImage:d.views[0],revision:d.masterRevision||0,images}]:[];
  });
}
const digest=async(bytes:ArrayBuffer)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
const extension=(type:string)=>({'image/png':'png','image/jpeg':'jpg','image/webp':'webp','image/gif':'gif','image/avif':'avif'}[type.split(';')[0].toLowerCase()]);
export function leftExportFolderName(date=new Date()){
  const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(date);
  const get=(type:string)=>parts.find(p=>p.type===type)!.value;
  return `${get('year')}-${get('month')}-${get('day')}_${get('hour')}-${get('minute')}-${get('second')}`;
}

/** Verify closed destination files byte-for-byte before issuing deletion receipts. */
export async function savePageLeftImages(root:ExportDirectory,snapshots:readonly LeftExportSnapshot[],folderName:string,
  progress:(done:number,total:number)=>void=()=>{},fetcher:typeof fetch=fetch,options:{onStage?:(message:string)=>void;timeoutMs?:number}={}){
  if(!snapshots.length)throw Error('当前页没有可下载的左外侧图片。');
  const step=async<T,>(label:string,action:()=>Promise<T>)=>{options.onStage?.(label);let timer:ReturnType<typeof setTimeout>|undefined;try{return await Promise.race([action(),new Promise<never>((_,reject)=>{timer=setTimeout(()=>reject(Error(label+'超时，网页图片未清理；请检查所选文件夹和浏览器写入授权')),options.timeoutMs??30000);})]);}catch(error){const cause=error as {name?:string;message?:string};throw new Error(`${label}失败${cause?.name?'（'+cause.name+'）':''}：${cause?.message||String(error)}`,{cause:error});}finally{if(timer)clearTimeout(timer);}};
  if(!root||typeof root.getDirectoryHandle!=='function')throw Error('没有取得有效的保存文件夹，请重新点击并选择文件夹');
  if(root.queryPermission){let permission=await step('核对所选文件夹写入权限',()=>root.queryPermission!({mode:'readwrite'}));if(permission==='prompt'&&root.requestPermission)permission=await step('请在浏览器中允许写入所选文件夹',()=>root.requestPermission!({mode:'readwrite'}));if(permission!=='granted')throw Error('所选文件夹尚未允许写入，请允许后重试；网页图片未清理');}
  const {folder,folderName:createdName}=await step('正在创建保存时间文件夹',()=>createExportDirectory<ExportDirectory>(root,folderName));
  const total=snapshots.reduce((sum,s)=>sum+s.images.length,0),receipts:LeftExportReceipt[]=[],names=new Set<string>();let done=0;
  for(const snapshot of snapshots){
    const files:SavedLeftImage[]=[];
    for(const source of snapshot.images){
      const response=await step(`正在读取原图 ${done+1}/${total}`,()=>fetcher(source));if(!response.ok)throw Error('原始图片读取失败；网页图片已保留。');
      const blob=await step('正在读取原图内容',()=>response.blob()),ext=extension(blob.type);if(!ext||!blob.size)throw Error('未读到完整原始图片；网页图片已保留。');
      const label=Array.from(safeDesignName(snapshot.name)).slice(0,120).join('');let name=`${label}.${ext}`,suffix=2;
      while(names.has(name.toLowerCase()))name=`${label} (${suffix++}).${ext}`;
      names.add(name.toLowerCase());
      const file=await step('正在创建图片：'+name,()=>folder.getFileHandle(name,{create:true})),stream=await step('正在打开图片写入：'+name,()=>file.createWritable());
      try{await step('正在写入图片：'+name,()=>stream.write(blob));await step('正在完成文件保存：'+name,()=>stream.close());}catch(error){try{void stream.abort?.().catch(()=>{});}catch{}throw error;}
      const saved=await step('正在读回核对：'+name,()=>file.getFile()),sha256=await digest(await blob.arrayBuffer());
      if(saved.size!==blob.size||await digest(await saved.arrayBuffer())!==sha256)throw Error('保存文件核对失败；网页图片已保留。');
      files.push({source,name,bytes:blob.size,sha256});progress(++done,total);
    }
    receipts.push({snapshot,files});
  }
  return {receipts,folderName:createdName,total};
}

/** Pure commit preparation; never deletes a newer result, another page, or another view. */
export function clearSavedPageLeftImages<T extends LeftDraft>(drafts:readonly T[],receipts:readonly LeftExportReceipt[],folderName:string,savedAt:string){
  const byId=new Map(receipts.map(r=>[r.snapshot.id,r])),removed:string[]=[],retained:string[]=[];
  const next=drafts.map(d=>{
    const receipt=byId.get(d.id);if(!receipt)return d;
    const s=receipt.snapshot;
    if(d.imageUrl!==s.imageUrl||d.views[0]!==s.viewImage||(d.masterRevision||0)!==s.revision||d.status==='waiting'||d.status==='generating'||d.viewStatus.includes('generating')){retained.push(d.id);return d;}
    if(receipt.files.length!==s.images.length||s.images.some(source=>!receipt.files.some(f=>f.source===source&&f.bytes>0&&/^[a-f0-9]{64}$/u.test(f.sha256))))throw Error('下载记录不完整，网页图片已保留。');
    removed.push(d.id);
    const sources=new Set(s.images),views=[...d.views];views[0]=undefined;
    const reviews=Array.isArray(d.originalDetailReviews)?[...d.originalDetailReviews]:undefined;if(reviews)reviews[0]=undefined;
    const checks=Array.isArray(d.boundaryChecks)?[...d.boundaryChecks]:undefined;if(checks)checks[0]='pending';
    return {...d,imageUrl:undefined,views,thumbnailReview:undefined,originalDetailReviews:reviews,boundaryChecks:checks,
      revisionHistory:d.revisionHistory?.filter(h=>!sources.has(h.imageUrl)),
      leftOuterDownload:{savedAt,folderName,files:receipt.files.map(({source:_,...file})=>file)}} as T;
  });
  return {drafts:next,removed,retained,purgeImageUrls:receipts.filter(r=>removed.includes(r.snapshot.id)).flatMap(r=>r.snapshot.images)};
}
