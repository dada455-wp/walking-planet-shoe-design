// Portable, local-only design data. This format never reads browser settings or credentials.
export const TRANSFER_FORMAT = 'walking-planet-workspace-v2';
const LEGACY_FORMAT = 'walking-planet-workspace-v1';
const CONFIRMED_REGIONS_FEATURE='confirmed-shoe-regions-v1';
export const TRANSFER_CHUNK_CHARS=256*1024;
const MAX_RECORD_CHARS=4*1024*1024,READ_BYTES=256*1024;
type RecordValue = Record<string, unknown>;
export type TransferWorkspace = {version:number;drafts:Array<{id:string;name:string;[key:string]:unknown}>;uploads:unknown[];[key:string]:unknown};
type Asset = {id:string;encoding:'data-url'|'base64';content:string};
type Payload = {workspace:unknown;assets:Asset[]};
type Envelope = {format:typeof LEGACY_FORMAT;createdAt:string;payload:Payload;sha256:string};
const plain=(value:unknown):value is RecordValue=>!!value&&typeof value==='object'&&(Object.getPrototypeOf(value)===Object.prototype||Object.getPrototypeOf(value)===null);
const reserved=new Set(['__proto__','constructor','prototype','$walkingAsset','$walkingUndefined']);
const secretKey=/^(?:api[_-]?key|relay[_-]?(?:api[_-]?key|profiles?|settings|baseurl|model|slot)|access[_-]?token|refresh[_-]?token|authorization|password|credential|token|secret)$/i;
const image=/^data:image\/(?:png|jpeg|jpg|webp|gif|avif|bmp);base64,[A-Za-z0-9+/=\r\n]+$/i;
const status=new Set(['waiting','generating','ready','error']);
const hash=async(value:string)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),n=>n.toString(16).padStart(2,'0')).join('');
function bytesToBase64(bytes:Uint8Array){let text='';for(let i=0;i<bytes.length;i+=32768)text+=String.fromCharCode(...bytes.subarray(i,i+32768));return btoa(text);}
function base64ToBytes(value:string){if(value.length%4||!/^[A-Za-z0-9+/]*={0,2}$/.test(value))throw Error('迁移文件中的原图编码无效');const text=atob(value),out=new Uint8Array(text.length);for(let i=0;i<text.length;i++)out[i]=text.charCodeAt(i);return out;}

export function assertTransferWorkspace(value:unknown):asserts value is TransferWorkspace {
 if(!plain(value)||![1,2,3].includes(value.version as number)||!Array.isArray(value.drafts)||!Array.isArray(value.uploads)||!value.drafts.length)throw Error('迁移文件没有完整的设计工作区');
 const ids=new Set<string>();
 const photo=(entry:unknown)=>{if(!plain(entry)||!(entry.file instanceof Blob))throw Error('迁移文件中的原鞋照片不完整');};
 for(const entry of value.uploads)if(entry!=null)photo(entry);
 for(const draft of value.drafts){
  if(!plain(draft)||typeof draft.id!=='string'||!draft.id||ids.has(draft.id)||typeof draft.name!=='string'||!status.has(draft.status as string)||!Array.isArray(draft.views)||!Array.isArray(draft.viewStatus)||draft.views.length>5||draft.viewStatus.length>5||draft.viewStatus.some(s=>!status.has(s as string)))throw Error('迁移文件中的设计稿结构不完整或编号重复');
  ids.add(draft.id);
  for(const url of [draft.imageUrl,...draft.views])if(url!=null&&(typeof url!=='string'||!image.test(url)))throw Error('设计图片不是可携带的完整图片，尚未导出或导入');
  if(draft.originals!==undefined){if(!Array.isArray(draft.originals))throw Error('原鞋照片记录无效');draft.originals.forEach(photo);}
 }
}

function encoder(){
 const assets=new Map<string,Asset>(),strings=new Map<string,Promise<string>>(),blobs=new WeakMap<Blob,Promise<string>>();
 const asset=(encoding:Asset['encoding'],content:string)=>{let pending=strings.get(encoding+':'+content);if(!pending){pending=hash(encoding+':'+content).then(id=>{assets.set(id,{id,encoding,content});return id;});strings.set(encoding+':'+content,pending);}return pending;};
 const encode=async(value:unknown):Promise<unknown>=>{
  if(value===undefined)return {$walkingUndefined:true};
  if(typeof value==='string'&&value.startsWith('data:image/')){if(!image.test(value))throw Error('发现无法完整携带的图片编码');return {$walkingAsset:await asset('data-url',value),kind:'image'};}
  if(typeof value==='string'&&value.startsWith('blob:'))throw Error('发现临时图片链接，不能把失效链接当作原图迁移');
  if(value instanceof Blob){let pending=blobs.get(value);if(!pending){pending=value.arrayBuffer().then(bytes=>asset('base64',bytesToBase64(new Uint8Array(bytes))));blobs.set(value,pending);}return {$walkingAsset:await pending,kind:typeof File!=='undefined'&&value instanceof File?'file':'blob',type:value.type,...(typeof File!=='undefined'&&value instanceof File?{name:value.name,lastModified:value.lastModified}:{})};}
  if(Array.isArray(value)){const result=[];for(const item of value)result.push(await encode(item));return result;}
  if(plain(value)){const result:RecordValue={};for(const name of Object.keys(value).sort()){if(reserved.has(name))throw Error('迁移记录包含保留字段');if(!secretKey.test(name))result[name]=await encode(value[name]);}return result;}
  if(value===null||typeof value==='string'||typeof value==='boolean'||typeof value==='number'&&Number.isFinite(value))return value;
  throw Error('迁移记录包含不支持的数据类型，原稿未改动');
 };
 return {encode,assets};
}

export async function createWorkspaceTransfer(workspace:unknown,onProgress?:(message:string)=>void){
 assertTransferWorkspace(workspace);
 const {encode,assets}=encoder();
 const splitRegions=Array.isArray(workspace.confirmedShoeRegions)&&workspace.confirmedShoeRegions.length>0;
 const {confirmedShoeRegions,...withoutRegions}=workspace;
 const encoded=await encode(splitRegions?withoutRegions:workspace) as RecordValue,{drafts,...metadata}=encoded;
 // One confirmed-photo snapshot at a time; never stringify the complete boundary library.
 // Existing v2 readers reject this new record type, so they cannot silently omit it.
 const regionSegments:{type:'confirmed-shoe-region';index:number;part:number;total:number;sha256:string;content:string}[]=[];
 if(splitRegions)for(const [index,value]of (confirmedShoeRegions as unknown[]).entries()){
  const content=JSON.stringify(await encode(value)),sha256=await hash(content),total=Math.max(1,Math.ceil(content.length/TRANSFER_CHUNK_CHARS));
  for(let part=0;part<total;part++)regionSegments.push({type:'confirmed-shoe-region',index,part,total,sha256,content:content.slice(part*TRANSFER_CHUNK_CHARS,(part+1)*TRANSFER_CHUNK_CHARS)});
 }
 // Each Blob part and hash input is bounded. Never stringify the complete archive.
 const parts:Blob[]=[];let chain='',records=0;
 const add=async(record:unknown)=>{const line=JSON.stringify(record);if(line.length>MAX_RECORD_CHARS)throw Error('单条设计记录过大，尚未生成迁移文件');chain=await hash(chain+':'+await hash(line));records++;parts.push(new Blob([line,'\n']));};
 await add({format:TRANSFER_FORMAT,createdAt:new Date().toISOString(),drafts:workspace.drafts.length,assets:assets.size,...(splitRegions?{requiredFeatures:[CONFIRMED_REGIONS_FEATURE],confirmedRegions:{version:1,count:(confirmedShoeRegions as unknown[]).length}}:{})});
 await add({type:'workspace',value:metadata});
 for(const segment of regionSegments)await add(segment);
 for(const draft of drafts as unknown[])await add({type:'draft',value:draft});
 let done=0;
 for(const entry of assets.values()){
  const total=Math.max(1,Math.ceil(entry.content.length/TRANSFER_CHUNK_CHARS));
  for(let part=0;part<total;part++)await add({type:'asset',id:entry.id,encoding:entry.encoding,part,total,content:entry.content.slice(part*TRANSFER_CHUNK_CHARS,(part+1)*TRANSFER_CHUNK_CHARS)});
  onProgress?.(`已分段打包 ${++done}/${assets.size} 份图片…`);
  await new Promise<void>(resolve=>setTimeout(resolve,0));
 }
 parts.push(new Blob([JSON.stringify({type:'end',records,sha256:chain}),'\n']));
 return {blob:new Blob(parts,{type:'application/x-ndjson'}),drafts:workspace.drafts.length,assets:assets.size};
}

function decodeWorkspace(encoded:unknown,assets:Map<string,Asset>){
 const files=new Map<string,Blob>();
 const decode=(value:unknown):unknown=>{
  if(Array.isArray(value))return value.map(decode);
  if(plain(value)){
   if('$walkingUndefined'in value){if(Object.keys(value).length!==1||value.$walkingUndefined!==true)throw Error('迁移空值记录无效');return undefined;}
   if('$walkingAsset'in value){
    const entry=assets.get(String(value.$walkingAsset));if(!entry)throw Error('迁移文件缺少原图，未写入任何稿件');
    if(value.kind==='image'&&entry.encoding==='data-url')return entry.content;
    if(entry.encoding!=='base64'||!['file','blob'].includes(String(value.kind))||typeof value.type!=='string'||value.kind==='file'&&(typeof value.name!=='string'||typeof value.lastModified!=='number'))throw Error('原鞋照片类型无效');
    const key=JSON.stringify(value);let restored=files.get(key);if(!restored){const bytes=base64ToBytes(entry.content);restored=value.kind==='file'?new File([bytes],value.name as string,{type:value.type,lastModified:value.lastModified as number}):new Blob([bytes],{type:value.type});files.set(key,restored);}return restored;
   }
   const out:RecordValue={};for(const [name,item]of Object.entries(value)){if(reserved.has(name)||secretKey.test(name))throw Error('迁移文件包含不允许的字段');out[name]=decode(item);}return out;
  }
  return value;
 };
 const workspace=decode(encoded);assertTransferWorkspace(workspace);
 return {workspace,assets:assets.size,drafts:workspace.drafts.length};
}

async function readLegacyWorkspaceTransfer(file:Blob){
 if(file.size>256*1024*1024)throw Error('旧版迁移文件过大，请回原浏览器使用新版重新导出');
 let envelope:Envelope;try{envelope=JSON.parse(await file.text()) as Envelope;}catch{throw Error('不是完整的设计迁移文件，请重新下载后选择');}
 if(envelope?.format!==LEGACY_FORMAT||!plain(envelope.payload)||!Array.isArray(envelope.payload.assets)||typeof envelope.sha256!=='string')throw Error('迁移文件格式不受支持');
 if(await hash(JSON.stringify(envelope.payload))!==envelope.sha256)throw Error('迁移文件校验失败，未写入设计保险箱');
 const assets=new Map<string,Asset>();
 for(const entry of envelope.payload.assets){
  if(!plain(entry)||typeof entry.id!=='string'||assets.has(entry.id)||!['data-url','base64'].includes(entry.encoding)||typeof entry.content!=='string'||await hash(entry.encoding+':'+entry.content)!==entry.id)throw Error('迁移图片校验失败');
  if(entry.encoding==='data-url'&&!image.test(entry.content))throw Error('迁移图片类型不受支持');
  assets.set(entry.id,entry);
 }
 return decodeWorkspace(envelope.payload.workspace,assets);
}

async function* transferLines(file:Blob){
 const decoder=new TextDecoder('utf-8',{fatal:true});let buffer='';
 for(let offset=0;offset<file.size;offset+=READ_BYTES){
  buffer+=decoder.decode(await file.slice(offset,offset+READ_BYTES).arrayBuffer(),{stream:true});
  let end:number;while((end=buffer.indexOf('\n'))>=0){const line=buffer.slice(0,end);buffer=buffer.slice(end+1);if(!line||line.length>MAX_RECORD_CHARS)throw Error('迁移文件记录长度无效');yield line;}
  if(buffer.length>MAX_RECORD_CHARS)throw Error('迁移文件记录过大或格式不受支持');
 }
 buffer+=decoder.decode();if(buffer)throw Error('不是完整的设计迁移文件，请重新下载后选择');
}

export async function readWorkspaceTransfer(file:Blob,onProgress?:(message:string)=>void){
 const prefix=await file.slice(0,256).text();
 if(/^\s*\{\s*"format"\s*:\s*"walking-planet-workspace-v1"/.test(prefix))return readLegacyWorkspaceTransfer(file);
 if(!/^\s*\{\s*"format"\s*:\s*"walking-planet-workspace-v2"/.test(prefix))throw Error('迁移文件格式不受支持');
 const assets=new Map<string,Asset>(),drafts:unknown[]=[];let metadata:RecordValue|undefined,header:RecordValue|undefined,chain='',records=0,ended=false;
 let building:{id:string;encoding:Asset['encoding'];total:number;parts:string[]}|undefined;
 const confirmedRegions:unknown[]=[];let regionCount=0,hasRegions=false,buildingRegion:{index:number;sha256:string;total:number;parts:string[]}|undefined;
 for await(const line of transferLines(file)){
  let record:RecordValue;try{const parsed=JSON.parse(line);if(!plain(parsed))throw Error();record=parsed;}catch{throw Error('迁移文件格式不受支持或记录损坏');}
  if(ended)throw Error('迁移文件结束标记后仍有数据，校验失败');
  if(!header){
   if(record.format!==TRANSFER_FORMAT||!Number.isInteger(record.drafts)||Number(record.drafts)<1||!Number.isInteger(record.assets)||Number(record.assets)<0)throw Error('迁移文件格式不受支持');
   if(record.requiredFeatures!==undefined&&(!Array.isArray(record.requiredFeatures)||record.requiredFeatures.some(feature=>feature!==CONFIRMED_REGIONS_FEATURE)))throw Error('迁移文件需要更新版本支持，未写入任何记录');
   hasRegions=Array.isArray(record.requiredFeatures)&&record.requiredFeatures.includes(CONFIRMED_REGIONS_FEATURE);
   if(hasRegions){if(!plain(record.confirmedRegions)||Object.keys(record.confirmedRegions).sort().join()!=='count,version'||record.confirmedRegions.version!==1||!Number.isInteger(record.confirmedRegions.count)||Number(record.confirmedRegions.count)<1)throw Error('已确认分区迁移清单无效');regionCount=Number(record.confirmedRegions.count);}
   else if(record.confirmedRegions!==undefined)throw Error('已确认分区迁移能力标识缺失');
   header=record;
  }
  else if(record.type==='end'){
   if(record.records!==records||record.sha256!==chain||!metadata||building||buildingRegion||confirmedRegions.length!==regionCount||drafts.length!==header.drafts||assets.size!==header.assets)throw Error('迁移文件校验失败或缺少原图，未写入设计保险箱');
   ended=true;continue;
  }else if(record.type==='workspace'){
   if(metadata||drafts.length||assets.size||!plain(record.value)||'drafts'in record.value||hasRegions&&'confirmedShoeRegions'in record.value)throw Error('迁移工作区记录无效');metadata=record.value;
  }else if(record.type==='confirmed-shoe-region'){
   if(!hasRegions||!metadata||drafts.length||assets.size||building||confirmedRegions.length>=regionCount||record.index!==confirmedRegions.length||!Number.isInteger(record.part)||!Number.isInteger(record.total)||Number(record.total)<1||typeof record.sha256!=='string'||!/^[a-f0-9]{64}$/.test(record.sha256)||typeof record.content!=='string'||record.content.length>TRANSFER_CHUNK_CHARS)throw Error('已确认分区分段记录无效');
   if(!buildingRegion)buildingRegion={index:Number(record.index),sha256:record.sha256,total:Number(record.total),parts:[]};
   if(buildingRegion.index!==record.index||buildingRegion.sha256!==record.sha256||buildingRegion.total!==record.total||buildingRegion.parts.length!==record.part)throw Error('已确认分区分段缺失或次序不符');
   buildingRegion.parts.push(record.content);
   if(buildingRegion.parts.length===buildingRegion.total){const content=buildingRegion.parts.join('');if(await hash(content)!==buildingRegion.sha256)throw Error('已确认分区分段校验失败');let value:unknown;try{value=JSON.parse(content);}catch{throw Error('已确认分区记录损坏');}confirmedRegions.push(value);buildingRegion=undefined;onProgress?.(`已核对 ${confirmedRegions.length}/${regionCount} 份已确认分区…`);}
  }else if(record.type==='draft'){
   if(!metadata||assets.size||building||buildingRegion||confirmedRegions.length!==regionCount)throw Error('迁移稿件记录顺序无效');drafts.push(record.value);
  }else if(record.type==='asset'){
   if(!metadata||buildingRegion||confirmedRegions.length!==regionCount||drafts.length!==header.drafts||typeof record.id!=='string'||!['data-url','base64'].includes(String(record.encoding))||!Number.isInteger(record.part)||!Number.isInteger(record.total)||Number(record.total)<1||typeof record.content!=='string'||record.content.length>TRANSFER_CHUNK_CHARS||assets.has(record.id))throw Error('迁移图片分段记录无效');
   if(!building)building={id:record.id,encoding:record.encoding as Asset['encoding'],total:Number(record.total),parts:[]};
   if(building.id!==record.id||building.encoding!==record.encoding||building.total!==record.total||building.parts.length!==record.part)throw Error('迁移图片分段缺失或次序不符');
   building.parts.push(record.content);
   if(building.parts.length===building.total){
    const content=building.parts.join(''),entry={id:building.id,encoding:building.encoding,content};
    if(await hash(entry.encoding+':'+content)!==entry.id||entry.encoding==='data-url'&&!image.test(content))throw Error('迁移图片校验失败');assets.set(entry.id,entry);building=undefined;
    onProgress?.(`已分段核对 ${assets.size}/${header.assets} 份图片…`);
   }
  }else throw Error('迁移文件包含不支持的记录');
  chain=await hash(chain+':'+await hash(line));records++;
 }
 if(!ended||!metadata)throw Error('不是完整的设计迁移文件，请重新下载后选择');
 return decodeWorkspace({...metadata,...(hasRegions?{confirmedShoeRegions:confirmedRegions}:{}),drafts},assets);
}

// Append to an occupied destination; never replace a target draft or its uploads/settings.
export async function mergeTransferredWorkspace(current:TransferWorkspace,incoming:TransferWorkspace){
 assertTransferWorkspace(incoming);
 if(!current.drafts.length&&!current.uploads.some(Boolean))return {workspace:incoming,added:incoming.drafts.length,skipped:0};
 const {encode}=encoder(),signatures=new Set<string>(),used=new Set(current.drafts.map(d=>d.id));
 const signature=async(draft:TransferWorkspace['drafts'][number])=>{const {id:_,...body}=draft;return hash(JSON.stringify(await encode(body)));};
 for(const draft of current.drafts)signatures.add(await signature(draft));
 const additions=[];let skipped=0;
 for(const draft of incoming.drafts){const fingerprint=await signature(draft);if(signatures.has(fingerprint)){skipped++;continue;}signatures.add(fingerprint);let id=draft.id,suffix=2;while(used.has(id))id=`${draft.id}-转入${suffix++}`;used.add(id);additions.push({...draft,id});}
 return {workspace:{...current,drafts:[...current.drafts,...additions],batch:Math.max(Number(current.batch)||0,Number(incoming.batch)||0),activeId:current.activeId||additions[0]?.id||''},added:additions.length,skipped};
}
