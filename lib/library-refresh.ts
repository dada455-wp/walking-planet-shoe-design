import {readJsonResponse} from './library-client';
export type LibraryReadState<T>={entries?:T[];etag?:string;signature?:string;pending?:Promise<{entries:T[];warning:string;changed:boolean}>;warning:string};
export const newLibraryReadState=<T>():LibraryReadState<T>=>({warning:''});
export async function readLibrary<T>(state:LibraryReadState<T>,fresh=false,fetcher:typeof fetch=fetch):Promise<{entries:T[];warning:string;changed:boolean}>{
 if(state.pending){if(!fresh)return state.pending;await state.pending.catch(()=>undefined);}
 const job=(async()=>{const response=await fetcher('/api/library',{cache:'no-store',headers:!fresh&&state.etag?{'if-none-match':state.etag}:{}});
  if(response.status===304){if(!state.entries)throw Error('设计库尚未完整读取，请重试。');return{entries:state.entries,warning:state.warning,changed:false};}
  const data=await readJsonResponse<{entries:T[];warning?:string}>(response);if(!Array.isArray(data.entries))throw Error('设计库内容不完整，尚未开始生图。');
  const warning=typeof data.warning==='string'?data.warning:'',signature=JSON.stringify([data.entries,warning]),changed=state.signature!==signature;
  if(changed){state.entries=data.entries;state.signature=signature;state.warning=warning;}state.etag=response.headers.get('etag')||undefined;
  return{entries:state.entries!,warning,changed};})();state.pending=job;try{return await job;}finally{if(state.pending===job)state.pending=undefined;}
}
