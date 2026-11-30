'use client';
import {useEffect,useRef,useState} from 'react';
import {analyzeJointShoePhoto} from '../lib/joint-shoe-analysis-client';
import {readSamples,MATERIAL_LEARNING_EVENT} from '../lib/material-learning-store';
import {readConfirmedShoeRegions,CONFIRMED_SHOE_REGIONS_EVENT} from '../lib/confirmed-shoe-regions-store';
import type {ManualPartMap} from '../lib/manual-shoe-parts';
import type {JointShoeAnalysis} from '../lib/joint-shoe-analysis';
import {JointShoeAnalysisPanel} from './joint-shoe-analysis-panel';

/** Source/account/map changes invalidate the whole report, including late work.
 * This report checks evidence; it does not silently rewrite the user's masks. */
export function JointShoeAnalysisCoordinator({accountId,source,map,onSelect}:{accountId?:string;source?:{file:File;url:string};map?:ManualPartMap;onSelect?:(partId:string)=>void}){
 const [result,setResult]=useState<{owner?:string;file:File;mapKey:string;analysis:JointShoeAnalysis}>(),[busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[revision,setRevision]=useState(0);
 const ticket=useRef(0),mapKey=map?JSON.stringify(map):'';
 useEffect(()=>{const changed=(event:Event)=>{if((event as CustomEvent).detail?.account===accountId)setRevision(n=>n+1);};window.addEventListener(MATERIAL_LEARNING_EVENT,changed);window.addEventListener(CONFIRMED_SHOE_REGIONS_EVENT,changed);return()=>{window.removeEventListener(MATERIAL_LEARNING_EVENT,changed);window.removeEventListener(CONFIRMED_SHOE_REGIONS_EVENT,changed);};},[accountId]);
 useEffect(()=>{
  const run=++ticket.current;let live=true;
  setResult(undefined);setNotice('');setBusy(false);
  if(!source)return;
  setBusy(true);
  const timer=setTimeout(()=>{void(async()=>{
   const [records,confirmedRegions]=accountId?await Promise.all([readSamples(accountId),readConfirmedShoeRegions(accountId)]):[[],[]];
   if(!live||run!==ticket.current)return;
   const result=await analyzeJointShoePhoto(source.file,map,records,{confirmedRegions,cancelled:()=>!live||run!==ticket.current,notice:text=>{if(live&&run===ticket.current)setNotice(text);}});
   if(live&&run===ticket.current){setResult({owner:accountId,file:source.file,mapKey,analysis:result.analysis});setNotice('');}
  })().catch(error=>{if(live&&run===ticket.current)setNotice('本次联合核对未完成，当前分区和已确认材质保留：'+(error instanceof Error?error.message:'请重新核对原图'));}).finally(()=>{if(live&&run===ticket.current)setBusy(false);});},200);
  return()=>{live=false;ticket.current++;clearTimeout(timer);};
 },[accountId,source?.file,mapKey,revision]);
 const analysis=result?.owner===accountId&&result?.file===source?.file&&result?.mapKey===mapKey?result.analysis:undefined;
 return <div aria-label="原鞋联合分析"><JointShoeAnalysisPanel analysis={analysis} busy={busy} onSelect={onSelect}/>{notice&&<p role="status" style={{fontSize:'1rem'}}>{notice}</p>}</div>;
}
