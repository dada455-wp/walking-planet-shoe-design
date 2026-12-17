'use client';

import {useRef,useState} from 'react';
import {createExportDirectory} from '@/lib/design-export';
import {leftExportFolderName,type ExportDirectory} from '@/lib/page-left-export';

function pickerContext(){
  return {origin:window.location.origin,secure:window.isSecureContext,topLevel:window.top===window,
    focused:document.hasFocus(),visibility:document.visibilityState,userActivation:navigator.userActivation?.isActive??null};
}
function failure(stage:string,error:unknown){const cause=error as {name?:string;message?:string};return `${stage}未通过：${cause?.name||'Error'}：${cause?.message||String(error)}`;}

/** Same-origin diagnosis only: never loads, exports, or cleans the design vault. */
export function SaveAccessCheck(){
  const directory=useRef<ExportDirectory|null>(null),busy=useRef(false);
  const [folder,setFolder]=useState(''),[permission,setPermission]=useState('unknown');
  const [result,setResult]=useState('先点击第1步，选择 D:\\AI\\球鞋保存测试。');
  const [report,setReport]=useState<Record<string,unknown>>({});

  async function chooseFolder(){
    if(busy.current)return;busy.current=true;
    const context=pickerContext();
    try{
      const picker=(window as unknown as {showDirectoryPicker?:()=>Promise<ExportDirectory>}).showDirectoryPicker;
      if(!picker)throw Error('当前浏览器没有提供文件夹选择接口');
      // Deliberately call the plain native API before any React state update.
      // No remembered picker ID, modal, history rendering or focus listener.
      const selected=await picker.call(window);
      directory.current=selected;setFolder(selected.name);setPermission('unknown');
      setResult(`第1步通过：浏览器已返回“${selected.name}”。接着点第2步。`);setReport({...context,stage:'directory-returned',folder:selected.name});
    }catch(error){directory.current=null;setFolder('');setPermission('unknown');const message=failure('第1步：文件夹选择',error);setResult(message+'。尚未开始写入。');setReport({...context,stage:'directory-picker',error:message});}
    finally{busy.current=false;}
  }

  async function allowWrites(){
    const selected=directory.current;if(!selected||busy.current)return;busy.current=true;
    try{
      // Must start directly in this button click, not after another await.
      const request=selected.requestPermission?.({mode:'readwrite'});
      if(!request)throw Error('浏览器没有提供目录写入授权接口');
      const state=await request;setPermission(state);setResult(state==='granted'?'第2步通过：已允许写入。可点击第3步保存测试文件。':'第2步未通过：浏览器没有授予写入权限，未创建文件。');
      setReport(previous=>({...previous,stage:'write-permission',permission:state}));
    }catch(error){setPermission('unknown');const message=failure('第2步：写入授权',error);setResult(message);setReport(previous=>({...previous,stage:'write-permission',error:message}));}
    finally{busy.current=false;}
  }

  async function saveTestFile(){
    const selected=directory.current;if(!selected||permission!=='granted'||busy.current)return;busy.current=true;
    let stage='第3步：创建时间文件夹';
    try{
      setResult(stage+'…');
      const {folder:destination,folderName}=await createExportDirectory<ExportDirectory>(selected,'保存检查_'+leftExportFolderName());
      stage='第3步：写入测试文件';
      setResult(stage+'…');
      const name='保存测试.txt',content='行走星球保存检查：这是测试文件，不含设计稿。\n';
      const file=await destination.getFileHandle(name,{create:true}),stream=await file.createWritable();
      try{await stream.write(new Blob([content],{type:'text/plain;charset=utf-8'}));await stream.close();}
      catch(error){try{void stream.abort?.().catch(()=>{});}catch{}throw error;}
      stage='第3步：读回核对';
      setResult(stage+'…');
      if(await (await file.getFile()).text()!==content)throw Error('保存的测试文件内容与原文不一致');
      setResult(`第3步通过：已创建 ${selected.name}/${folderName}/${name}，并读回核对成功。`);
      setReport(previous=>({...previous,stage:'saved-and-verified',folderName,file:name}));
    }catch(error){const message=failure(stage,error);setResult(message+'。可能已有测试文件，设计稿未改动。');setReport(previous=>({...previous,stage,error:message}));}
    finally{busy.current=false;}
  }

  const buttonStyle={padding:'12px 16px',border:'1px solid #9bafa0',borderRadius:8,background:'#fff',color:'#18382b',fontSize:15,cursor:'pointer'};
  return <main style={{maxWidth:840,margin:'48px auto',padding:24,fontFamily:'sans-serif',lineHeight:1.8}}>
    <p>行走星球 · V4.134</p><h1 style={{fontSize:26}}>独立保存检查</h1>
    <p>请在原来的 Edge 独立窗口打开。此页不读取设计历史，也不会下载或清理设计稿；第3步只创建一个单独的时间文件夹和测试文本。</p>
    <div style={{display:'flex',gap:12,flexWrap:'wrap',margin:'24px 0'}}>
      <button style={buttonStyle} onClick={()=>void chooseFolder()}>1. 选择文件夹</button>
      <button style={{...buttonStyle,opacity:folder?1:.45}} disabled={!folder} onClick={()=>void allowWrites()}>2. 允许写入</button>
      <button style={{...buttonStyle,opacity:permission==='granted'?1:.45}} disabled={permission!=='granted'} onClick={()=>void saveTestFile()}>3. 保存测试文件</button>
    </div>
    <p role="status" aria-live="polite" style={{padding:16,background:'#eef4ee',borderRadius:8,overflowWrap:'anywhere'}}>{result}</p>
    <details><summary>查看检查详情</summary><pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{JSON.stringify(report,null,2)}</pre></details>
    <p>如果第1步仍报 AbortError，请把结果发回当前对话。若第3步通过，说明这个目录的原生选择和写入都可用，下一步再定位主工作台的差异。</p>
    <a href="/">返回设计工作台</a>
  </main>;
}
