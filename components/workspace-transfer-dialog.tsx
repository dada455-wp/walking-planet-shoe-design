'use client';
import {useEffect,useRef,useState} from 'react';
import {Button} from '@/components/ui/button';
import {Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription} from '@/components/ui/dialog';
import {createWorkspaceTransfer,readWorkspaceTransfer,type TransferWorkspace} from '@/lib/workspace-transfer';
import {leftExportFolderName} from '@/lib/page-left-export';

export function WorkspaceTransferDialog({disabled,capture,commit}:{disabled:boolean;capture:()=>Promise<TransferWorkspace>;commit:(workspace:TransferWorkspace)=>Promise<{added:number;skipped:number}>}){
 const [open,setOpen]=useState(false),[busy,setBusy]=useState(false),[notice,setNotice]=useState('');
 const [download,setDownload]=useState<{url:string;name:string;bytes:number;drafts:number}|null>(null);
 const [incoming,setIncoming]=useState<{workspace:TransferWorkspace;assets:number;drafts:number}|null>(null);
 const [imported,setImported]=useState(false),input=useRef<HTMLInputElement>(null),busyRef=useRef(false);
 useEffect(()=>()=>{if(download)URL.revokeObjectURL(download.url);},[download]);
 async function prepare(){
  if(busyRef.current)return;busyRef.current=true;setBusy(true);setNotice('正在打包完整图片和设计记录，请稍候…');setDownload(null);
  try{const workspace=await capture(),result=await createWorkspaceTransfer(workspace,setNotice);setDownload({url:URL.createObjectURL(result.blob),name:`球鞋设计迁移_${leftExportFolderName()}.shoe-backup`,bytes:result.blob.size,drafts:result.drafts});setNotice(`已准备 ${result.drafts} 款、${result.assets} 份去重图片。请点击下方“下载迁移文件”，完成后到另一浏览器导入。原稿保留。`);}
  catch(error){setNotice(`准备未完成：${error instanceof Error?error.message:String(error)}。原稿未清理。`);}
  finally{busyRef.current=false;setBusy(false);}
 }
 async function select(file?:File){
  if(!file||busyRef.current)return;busyRef.current=true;setBusy(true);setIncoming(null);setNotice('正在核对迁移文件及原图完整性…');
  try{const result=await readWorkspaceTransfer(file,setNotice);setIncoming(result);setNotice(`文件核对通过：${result.drafts} 款设计、${result.assets} 份图片。点击“确认导入”后才写入本浏览器；现有稿件保留。`);}
  catch(error){setNotice(`文件未通过：${error instanceof Error?error.message:String(error)}。未导入任何稿件。`);}
  finally{busyRef.current=false;setBusy(false);}
 }
 async function importSelected(){
  if(!incoming||busyRef.current)return;busyRef.current=true;setBusy(true);setNotice('正在追加保存到本浏览器，完成后自动重新载入…');
  try{const result=await commit(incoming.workspace);setIncoming(null);setImported(true);setNotice(`已保存 ${result.added} 款，跳过 ${result.skipped} 款相同设计。页面即将重新载入；若未跳转，请点击“载入已导入设计”。`);}
  catch(error){setNotice(`导入未完成：${error instanceof Error?error.message:String(error)}。原有稿件保留，请重试。`);}
  finally{busyRef.current=false;setBusy(false);}
 }
 return <>
  <Button variant="outline" disabled={disabled} onClick={()=>setOpen(true)}>跨浏览器迁移设计</Button>
  <Dialog open={open} onOpenChange={next=>{if(!busy&&!imported)setOpen(next);}}>
   <DialogContent style={{maxWidth:640,maxHeight:'90vh',overflow:'auto'}} showCloseButton={!busy&&!imported}>
    <DialogHeader><DialogTitle>跨浏览器迁移设计</DialogTitle><DialogDescription>Edge 导出文件，再到夸克打开同一网站、登录同一平台账号并导入。原浏览器设计保留。</DialogDescription></DialogHeader>
    <p>包含全部现存设计原图、已有五视图、名称、修改记录及每稿原鞋。迁移文件只在本机处理，不含中转站密钥。</p>
    <section style={{padding:14,border:'1px solid #c8d4c9',borderRadius:8}}>
     <strong>1. 在 Edge 导出</strong><p>准备后使用普通下载，不需要选择或拖动文件夹；在浏览器下载列表中找到此文件。</p>
     <Button disabled={busy||imported} onClick={()=>void prepare()}>准备全部设计迁移文件</Button>
     {download&&<p><a href={download.url} download={download.name} style={{display:'inline-block',padding:'12px 16px',borderRadius:6,background:'#244c36',color:'white'}}>下载迁移文件 · {download.drafts} 款 · {(download.bytes/1048576).toFixed(1)} MB</a></p>}
    </section>
    <section style={{padding:14,border:'1px solid #c8d4c9',borderRadius:8}}>
     <strong>2. 在夸克导入</strong><p>选择刚下载的迁移文件，核对数量后确认导入。已有设计追加保留，同编号不同稿另编编号，相同稿不重复。</p>
     <input ref={input} type="file" accept=".shoe-backup,.json,.shoe-backup.json,application/json,application/x-ndjson" hidden onChange={event=>{const file=event.target.files?.[0];event.target.value='';void select(file);}} />
     <Button variant="outline" disabled={busy||imported} onClick={()=>input.current?.click()}>选择迁移文件</Button>
     {incoming&&<Button disabled={busy||imported} onClick={()=>void importSelected()}>确认导入 {incoming.drafts} 款</Button>}
    </section>
    {notice&&<p role="status" aria-live="polite" style={{padding:12,background:'#eef3ed',borderRadius:6,overflowWrap:'anywhere'}}>{notice}</p>}
    {imported&&<Button onClick={()=>window.location.reload()}>载入已导入设计</Button>}
    <p>迁移后先核对设计数量与图片，再尝试原来的目录保存。迁移成功不代表夸克的目录授权已经通过。</p>
   </DialogContent>
  </Dialog>
 </>;
}
