// Keep the existing database/store. V4 records are atomic split manifests;
// readWorkspace returns the original v1–v3 application shape to its safety gate.
const DB='soleform-design-recovery-v1', STORE='workspaces', FORMAT='split-workspace-v1';
type Workspace={version:number;drafts:Array<{id:string}>;uploads:unknown[];[key:string]:unknown};
type Manifest={version:4;format:typeof FORMAT;token:string;draftIds:string[];meta:Record<string,unknown>};
type Writer={token:string|undefined;refs:Map<string,object>;encoded:Map<string,unknown>;strings:Map<string,string>;blobs:WeakMap<Blob,string>;pending:Map<string,unknown>;meta?:string;chain:Promise<unknown>};
const writers=new Map<string,Writer>();
const plain=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&(Object.getPrototypeOf(v)===Object.prototype||Object.getPrototypeOf(v)===null);
const resource=(id:string)=>({$soleformAsset:id});
const assetId=(v:unknown):string|undefined=>plain(v)&&Object.keys(v).length===1&&typeof v.$soleformAsset==='string'?v.$soleformAsset:undefined;
const key=(user:string,kind:string,id:string)=>[user,kind,id];
function open(){return new Promise<IDBDatabase>((resolve,reject)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains(STORE))r.result.createObjectStore(STORE);};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
function getMany(db:IDBDatabase,keys:IDBValidKey[]){return new Promise<unknown[]>((resolve,reject)=>{const tx=db.transaction(STORE,'readonly'),values:unknown[]=Array(keys.length);keys.forEach((k,i)=>{const r=tx.objectStore(STORE).get(k);r.onsuccess=()=>{values[i]=r.result;};});tx.oncomplete=()=>resolve(values);tx.onabort=tx.onerror=()=>reject(tx.error||Error('恢复记录读取失败'));});}
function isManifest(v:unknown):v is Manifest{return !!v&&typeof v==='object'&&(v as Manifest).version===4&&(v as Manifest).format===FORMAT&&typeof (v as Manifest).token==='string'&&Array.isArray((v as Manifest).draftIds)&&!!(v as Manifest).meta;}
function supported(v:unknown):v is Workspace{return !!v&&typeof v==='object'&&[1,2,3].includes((v as Workspace).version)&&Array.isArray((v as Workspace).drafts)&&Array.isArray((v as Workspace).uploads);}
function token(v:unknown){return v===undefined?undefined:isManifest(v)?v.token:supported(v)?'legacy:'+String(v.savedAt):'unsupported';}
function writer(current:unknown):Writer{return{token:token(current),refs:new Map(),encoded:new Map(),strings:new Map(),blobs:new WeakMap(),pending:new Map(),chain:Promise.resolve()};}
function pack(v:unknown,w:Writer):unknown{
 if(typeof v==='string'&&v.startsWith('data:image/')){let id=w.strings.get(v);if(!id){id=crypto.randomUUID();w.strings.set(v,id);w.pending.set(id,v);}return resource(id);}
 if(v instanceof Blob){let id=w.blobs.get(v);if(!id){id=crypto.randomUUID();w.blobs.set(v,id);w.pending.set(id,v);}return resource(id);}
 if(Array.isArray(v))return v.map(item=>pack(item,w));
 if(plain(v)){const result:Record<string,unknown>={};for(const [k,value] of Object.entries(v))result[k]=pack(value,w);return result;}
 return v;
}
function collect(v:unknown,ids:Set<string>){const id=assetId(v);if(id){ids.add(id);return;}if(Array.isArray(v))v.forEach(x=>collect(x,ids));else if(plain(v))Object.values(v).forEach(x=>collect(x,ids));}
function unpack(v:unknown,assets:Map<string,unknown>):unknown{const id=assetId(v);if(id){if(!assets.has(id))throw Error('恢复图片记录缺失，未覆盖原记录');return assets.get(id);}if(Array.isArray(v))return v.map(x=>unpack(x,assets));if(plain(v)){const out:Record<string,unknown>={};for(const [k,x]of Object.entries(v))out[k]=unpack(x,assets);return out;}return v;}
async function hydrate(db:IDBDatabase,user:string,stored:unknown,remember:boolean){
 if(!isManifest(stored)){if(remember)writers.set(user,writer(stored));return stored;}
 if(!supported({...stored.meta,drafts:[]}))throw Error('恢复索引版本不受支持');
 if(new Set(stored.draftIds).size!==stored.draftIds.length||stored.draftIds.some(id=>typeof id!=='string'))throw Error('恢复索引不完整');
 const encoded=await getMany(db,stored.draftIds.map(id=>key(user,'draft',id)));
 if(encoded.some((value,i)=>!value||typeof value!=='object'||(value as {id:string}).id!==stored.draftIds[i]))throw Error('恢复稿件记录缺失，原记录保留');
 const ids=new Set<string>();collect([stored.meta,...encoded],ids);
 const ordered=[...ids],values=ordered.length?await getMany(db,ordered.map(id=>key(user,'asset',id))):[];
 if(values.some(v=>v===undefined))throw Error('恢复图片记录缺失，原记录保留');
 const assets=new Map(ordered.map((id,i)=>[id,values[i]])),meta=unpack(stored.meta,assets) as Record<string,unknown>;
 const drafts=encoded.map(x=>unpack(x,assets)) as Workspace['drafts'];
 if(remember){const w=writer(stored);for(const [id,value]of assets){if(typeof value==='string')w.strings.set(value,id);else if(value instanceof Blob)w.blobs.set(value,id);}drafts.forEach((d,i)=>{w.refs.set(d.id,d);w.encoded.set(d.id,encoded[i]);});w.meta=JSON.stringify(stored.meta);writers.set(user,w);}
 return {...meta,drafts};
}
export async function readWorkspace(user:string){const db=await open();try{const [stored]=await getMany(db,[user]);return await hydrate(db,user,stored,true);}finally{db.close();}}
export async function readOtherWorkspaces(user:string){const db=await open();try{
 const keys=await new Promise<string[]>((resolve,reject)=>{const tx=db.transaction(STORE,'readonly'),out:string[]=[],r=tx.objectStore(STORE).openKeyCursor();r.onsuccess=()=>{const c=r.result;if(c){if(typeof c.key==='string'&&c.key!==user)out.push(c.key);c.continue();}};tx.oncomplete=()=>resolve(out);tx.onabort=tx.onerror=()=>reject(tx.error);});
 const stored=keys.length?await getMany(db,keys):[],out:Array<{storageKey:string;workspace:unknown}>=[];
 for(let i=0;i<keys.length;i++){try{const value=await hydrate(db,keys[i],stored[i],false);if(supported(value)&&value.drafts.length)out.push({storageKey:keys[i],workspace:value});}catch{/* Optional discovery cannot discard this account's successful read. */}}
 return out;
 }finally{db.close();}}
export function forgetWorkspaceWriter(user:string){writers.delete(user);}
export async function writeWorkspace(user:string,value:Workspace,options?:{purgeImageUrls?:readonly string[]}){
 if(!supported(value)||new Set(value.drafts.map(d=>d.id)).size!==value.drafts.length||value.drafts.some(d=>!d.id))throw Error('不能覆盖不完整恢复记录');
 let w=writers.get(user);if(!w){await readWorkspace(user);w=writers.get(user)!;}
 const state=w;
 const job=async()=>{const db=await open();try{
  if(state.token==='unsupported')throw Error('原恢复记录版本不受支持，已停止写入');
  const changed=value.drafts.filter(d=>state.refs.get(d.id)!==d),encoded=new Map(changed.map(d=>[d.id,pack(d,state)]));
  const {drafts:_,...rest}=value,meta=pack(rest,state) as Record<string,unknown>,metaText=JSON.stringify(meta),ids=value.drafts.map(d=>d.id);
  const next:Manifest={version:4,format:FORMAT,token:crypto.randomUUID(),draftIds:ids,meta};
  const assets=[...state.pending];
  // Explicitly downloaded images only. Shared images, originals and other pages stay referenced.
  let purge:string[]=[];
  if(options?.purgeImageUrls?.length){
    const referenced=new Set<string>();collect(meta,referenced);
    for(const draft of value.drafts)collect(encoded.get(draft.id)||state.encoded.get(draft.id),referenced);
    purge=[...new Set(options.purgeImageUrls.map(url=>state.strings.get(url)).filter((id):id is string=>Boolean(id)&&!referenced.has(id!)))];
  }
  let committed=false;
  await new Promise<void>((resolve,reject)=>{const tx=db.transaction(STORE,'readwrite'),store=tx.objectStore(STORE),r=store.get(user);let conflict=false;
   r.onsuccess=()=>{if(token(r.result)!==state.token){conflict=true;tx.abort();return;}if(!changed.length&&!assets.length&&!purge.length&&state.meta===metaText&&isManifest(r.result)&&JSON.stringify(r.result.draftIds)===JSON.stringify(ids))return;
    for(const [id,v]of assets)store.put(v,key(user,'asset',id));for(const [id,v]of encoded)store.put(v,key(user,'draft',id));for(const id of purge)store.delete(key(user,'asset',id));store.put(next,user);committed=true;
   };
   tx.oncomplete=()=>resolve();tx.onabort=tx.onerror=()=>reject(Error(conflict?'另一页面已更新设计，请刷新后继续；本次未覆盖原记录。':'设计保险箱保存失败，原记录保留。'));
  });
  // A no-op transaction retains the previous token.
  if(committed)state.token=next.token;
  state.meta=metaText;state.refs=new Map(value.drafts.map(d=>[d.id,d]));for(const [id,v]of encoded)state.encoded.set(id,v);for(const [id]of assets)state.pending.delete(id);
  if(committed)for(const [url,id]of state.strings)if(purge.includes(id))state.strings.delete(url);
 }finally{db.close();}};
 const result=state.chain.then(job,job);state.chain=result.catch(()=>undefined);return result;
}
