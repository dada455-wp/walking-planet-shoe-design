import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorkspaceTransfer,readWorkspaceTransfer,TRANSFER_CHUNK_CHARS} from '../lib/workspace-transfer.ts';
const image='data:image/png;base64,'+'A'.repeat(TRANSFER_CHUNK_CHARS*3);
const workspace=()=>({version:3,uploads:[{file:new File([new Uint8Array(2*1024*1024)],'原鞋.png',{type:'image/png',lastModified:17}),name:'原鞋.png'}],drafts:[{id:'one',name:'薄荷假日🙂中文跨块',status:'ready',views:[image],viewStatus:['ready'],imageUrl:image,designHypothesis:{instruction:'完整保留原LOGO'},revisionHistory:[{imageUrl:image}]}]});
const digest=async value=>Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))).toString('hex');
const linesOf=async blob=>(await blob.text()).trimEnd().split('\n').map(line=>JSON.parse(line));
async function archive(records){let chain='';for(const r of records)chain=await digest(chain+':'+await digest(JSON.stringify(r)));return new Blob([...records.map(r=>JSON.stringify(r)+'\n'),JSON.stringify({type:'end',records:records.length,sha256:chain})+'\n']);}

test('assets are emitted in bounded pieces and imported with bounded reads, never whole-file text',async()=>{
 const source=workspace(),progress=[],result=await createWorkspaceTransfer(source,m=>progress.push(m)),records=await linesOf(result.blob);
 const assets=records.filter(r=>r.type==='asset');assert.ok(assets.length>5);assert.ok(assets.every(r=>r.content.length<=TRANSFER_CHUNK_CHARS));assert.ok(progress.length===2);
 let maximum=0;const slicedOnly={size:result.blob.size,slice(start,end){maximum=Math.max(maximum,end-start);assert.ok(end-start<=256*1024);return result.blob.slice(start,end);},text(){throw Error('Whole archive string allocation is forbidden');}};
 const restored=await readWorkspaceTransfer(slicedOnly);assert.equal(maximum,256*1024);assert.equal(restored.workspace.drafts[0].imageUrl,image);assert.equal(restored.workspace.drafts[0].name,'薄荷假日🙂中文跨块');assert.equal(restored.workspace.uploads[0].file.size,2*1024*1024);assert.equal(restored.workspace.uploads[0].file.lastModified,17);
 assert.deepEqual(Buffer.from(await restored.workspace.uploads[0].file.arrayBuffer()),Buffer.from(await source.uploads[0].file.arrayBuffer()));
});

test('UTF-8 text split inside a read boundary is decoded without corrupting names or instructions',async()=>{
 const source=workspace();source.drafts[0].designHypothesis.instruction='汉🙂'.repeat(60000);const result=await createWorkspaceTransfer(source),restored=await readWorkspaceTransfer(result.blob);assert.deepEqual(restored.workspace.drafts[0],source.drafts[0]);
});

test('missing, reordered, duplicated pieces, footer truncation and trailing records all fail closed',async()=>{
 const {blob}=await createWorkspaceTransfer(workspace()),records=(await linesOf(blob)).slice(0,-1),at=records.findIndex(r=>r.type==='asset'&&r.part===1);
 const missing=records.filter((_,i)=>i!==at);await assert.rejects(readWorkspaceTransfer(await archive(missing)),/分段/);
 const reordered=records.slice();[reordered[at],reordered[at+1]]=[reordered[at+1],reordered[at]];await assert.rejects(readWorkspaceTransfer(await archive(reordered)),/分段/);
 const duplicate=records.slice();duplicate.splice(at,0,duplicate[at]);await assert.rejects(readWorkspaceTransfer(await archive(duplicate)),/分段/);
 await assert.rejects(readWorkspaceTransfer(blob.slice(0,blob.size-10)),/不是完整/);
 await assert.rejects(readWorkspaceTransfer(new Blob([blob,'{}\n'])),/结束标记后/);
});

test('legacy small V4.132 archives still restore; oversized legacy files request re-export before reading',async()=>{
 const {blob}=await createWorkspaceTransfer(workspace()),records=await linesOf(blob),metadata=records.find(r=>r.type==='workspace').value,encodedDrafts=records.filter(r=>r.type==='draft').map(r=>r.value),assets=[];
 for(const r of records.filter(r=>r.type==='asset')){let a=assets.find(a=>a.id===r.id);if(!a){a={id:r.id,encoding:r.encoding,content:''};assets.push(a);}a.content+=r.content;}
 const payload={workspace:{...metadata,drafts:encodedDrafts},assets},legacy=new Blob([JSON.stringify({format:'walking-planet-workspace-v1',createdAt:'past',payload,sha256:await digest(JSON.stringify(payload))})]);
 assert.equal((await readWorkspaceTransfer(legacy)).workspace.drafts[0].imageUrl,image);
 const tooBig={size:300*1024*1024,slice(){return new Blob(['{"format":"walking-planet-workspace-v1"']);},text(){throw Error('Must reject before full read');}};
 await assert.rejects(readWorkspaceTransfer(tooBig),/新版重新导出/);
});
