/** Isolated transaction adapter; never connects to a user's browser database. */
export function memoryIndexedDb(){
 const data=new Map(),key=k=>JSON.stringify(k);
 function database(){return {objectStoreNames:{contains:()=>true},close(){},transaction(_name,mode){let pending=0,closed=false;const working=mode==='readwrite'?new Map(data):data;
  const tx={error:null,oncomplete:null,onabort:null,onerror:null,abort(){if(closed)return;closed=true;setImmediate(()=>tx.onabort?.());},objectStore(){return {get(k){return request(r=>r.result=structuredClone(working.get(key(k))));},put(value,k){const copy=structuredClone(value);return request(r=>{working.set(key(k),copy);r.result=k;});},delete(k){return request(()=>working.delete(key(k)));}};}};
  function request(fn){const r={result:undefined,error:null,onsuccess:null,onerror:null};pending++;setImmediate(()=>{if(closed)return;try{fn(r);r.onsuccess?.();}catch(e){tx.error=e;tx.abort();}finally{pending--;if(!pending&&!closed)setImmediate(()=>{if(pending||closed)return;closed=true;if(mode==='readwrite'){data.clear();for(const [k,v]of working)data.set(k,v);}tx.oncomplete?.();});}});return r;}
  setImmediate(()=>{if(!pending&&!closed){closed=true;if(mode==='readwrite'){data.clear();for(const [k,v]of working)data.set(k,v);}tx.oncomplete?.();}});return tx;
 }};}
 return {open(){const r={result:database(),onsuccess:null,onerror:null,onupgradeneeded:null};setImmediate(()=>r.onsuccess?.());return r;}};
}
