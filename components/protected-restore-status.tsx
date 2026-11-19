'use client';
import {useEffect,useState} from 'react';
import {getProtectedRestoreNotice,PROTECTED_RESTORE_PROGRESS_EVENT,type ProtectedRestoreNotice} from '../lib/protected-restore';

export function ProtectedRestoreStatus({draftId,busy,failure}:{draftId:string;busy:boolean;failure?:string}){
 const [notice,setNotice]=useState<ProtectedRestoreNotice|undefined>(()=>getProtectedRestoreNotice(draftId)),[now,setNow]=useState(Date.now());
 useEffect(()=>{setNotice(getProtectedRestoreNotice(draftId));const receive=(event:Event)=>{const value=(event as CustomEvent<ProtectedRestoreNotice>).detail;if(value?.draftId===draftId){setNotice(value);setNow(Date.now());}};window.addEventListener(PROTECTED_RESTORE_PROGRESS_EVENT,receive);return()=>window.removeEventListener(PROTECTED_RESTORE_PROGRESS_EVENT,receive);},[draftId]);
 const working=notice?.status==='working';
 useEffect(()=>{if(!working)return;const timer=window.setInterval(()=>setNow(Date.now()),1000);return()=>window.clearInterval(timer);},[working]);
 if(!notice&&!busy&&!failure)return null;
 const seconds=notice?Math.max(0,Math.floor((now-notice.startedAt)/1000)):0;
 return <div role={notice?.status==='error'||!notice&&failure?'alert':'status'} aria-live="polite" style={{marginTop:8,padding:10,borderRadius:8,background:notice?.status==='error'||!notice&&failure?'#fff1ee':'#f0f5e9',color:'#29342a',fontSize:13,lineHeight:1.6}}>
  <strong>{notice?.text||failure||'本款图片任务仍在进行，请等待返回。'}</strong>
  {working&&<div>本次已用时：{seconds} 秒。{notice.stage==='waiting'?'当前在等待图片服务；返回后还会核对原色，未通过时保留当前图并显示原因。':''}</div>}
 </div>;
}
