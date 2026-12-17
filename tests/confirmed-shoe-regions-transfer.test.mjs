import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createWorkspaceTransfer,readWorkspaceTransfer,TRANSFER_CHUNK_CHARS} from '../lib/workspace-transfer.ts';

const image='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aelcAAAAASUVORK5CYII=';
const original=new File([Buffer.from(image.split(',')[1],'base64')],'original.png',{type:'image/png'});
const reviewed=JSON.parse(readFileSync(new URL('../lib/reviewed-shoe-regions-v4142.json',import.meta.url),'utf8'));
const workspace=()=>({version:3,drafts:[{id:'kept',name:'落日余温',status:'ready',imageUrl:image,views:[image],viewStatus:['ready'],originals:[{viewId:'left_outer',file:original}]}],uploads:[{viewId:'left_outer',file:original}],futureMetadata:{version:91,opaque:['保留未知元数据']}});
const sha=value=>createHash('sha256').update(value).digest('hex');
async function rows(blob){return (await blob.text()).trimEnd().split('\n').map(line=>JSON.parse(line));}
function repack(values){const body=values.filter(r=>r.type!=='end');let chain='';const lines=body.map(record=>{const line=JSON.stringify(record);chain=sha(chain+':'+sha(line));return line;});lines.push(JSON.stringify({type:'end',records:body.length,sha256:chain}));return new Blob([lines.join('\n')+'\n']);}

test('a boundary library exceeding 4Mi characters round-trips by per-snapshot chunks with bounded reads and no whole-library JSON record',async()=>{
 const source=workspace();
 // Deliberate volume fixture: real reviewed masks repeated with opaque future
 // fields exercise transport; these are not additional independently reviewed shoes.
 source.confirmedShoeRegions=Array.from({length:9},(_,index)=>({version:999,futureIndex:index,sourceHash:reviewed.sourceHash,parts:reviewed.parts,futureNotes:'边'.repeat(500000)}));
 const stringify=JSON.stringify;let transfer;
 JSON.stringify=function(value,...args){assert.ok(!(value?.type==='workspace'&&value.value?.confirmedShoeRegions?.length),'the complete boundary library must not be embedded in one metadata record');assert.ok(!(Array.isArray(value)&&value.length===9&&value.every(v=>v?.futureNotes)),'the complete boundary library must not be stringified at once');return stringify(value,...args);};
 try{transfer=await createWorkspaceTransfer(source);}finally{JSON.stringify=stringify;}
 assert.ok(transfer.blob.size>4*1024*1024);const encoded=await rows(transfer.blob),header=encoded[0];assert.deepEqual(header.requiredFeatures,['confirmed-shoe-regions-v1']);assert.deepEqual(header.confirmedRegions,{version:1,count:9});assert.ok(!('confirmedShoeRegions' in encoded.find(r=>r.type==='workspace').value));
 for(const row of encoded.filter(r=>r.type==='confirmed-shoe-region'))assert.ok(row.content.length<=TRANSFER_CHUNK_CHARS);
 let maxRead=0;const file=new Blob([transfer.blob]),slice=file.slice.bind(file);file.text=async()=>assert.fail('reader must not load the entire archive as text');file.arrayBuffer=async()=>assert.fail('reader must not load the entire archive as bytes');file.slice=(start,end,...args)=>{maxRead=Math.max(maxRead,end-start);return slice(start,end,...args);};
 const decoded=await readWorkspaceTransfer(file);assert.ok(maxRead<=256*1024);assert.deepEqual(decoded.workspace.confirmedShoeRegions,source.confirmedShoeRegions);assert.deepEqual(decoded.workspace.futureMetadata,source.futureMetadata);assert.equal(decoded.workspace.drafts[0].imageUrl,image);assert.deepEqual(Buffer.from(await decoded.workspace.uploads[0].file.arrayBuffer()),Buffer.from(await original.arrayBuffer()));
});

test('even one future boundary snapshot larger than the 4Mi record ceiling is split without raising that ceiling',async()=>{
 const source=workspace();source.confirmedShoeRegions=[{version:999,futureMap:reviewed,futureEvidence:'x'.repeat(4*1024*1024+37)}];const transfer=await createWorkspaceTransfer(source),encoded=await rows(transfer.blob);assert.ok(encoded.filter(r=>r.type==='confirmed-shoe-region').length>16);assert.ok(encoded.every(r=>JSON.stringify(r).length<=4*1024*1024));assert.deepEqual((await readWorkspaceTransfer(transfer.blob)).workspace.confirmedShoeRegions,source.confirmedShoeRegions);
});

test('missing, reordered, duplicate or edited boundary chunks and an incorrect capability manifest all fail closed',async()=>{
 const source=workspace();source.confirmedShoeRegions=[{version:999,opaque:'图'.repeat(TRANSFER_CHUNK_CHARS+33)}];const encoded=await rows((await createWorkspaceTransfer(source)).blob),indices=encoded.flatMap((r,i)=>r.type==='confirmed-shoe-region'?[i]:[]);assert.ok(indices.length>=2);
 const mutations=[
  records=>{records.splice(indices[0],1);},
  records=>{[records[indices[0]],records[indices[1]]]=[records[indices[1]],records[indices[0]]];},
  records=>{records.splice(indices[0],0,structuredClone(records[indices[0]]));},
  records=>{records[indices[0]].content+='x';},
  records=>{records[0].confirmedRegions.count++;},
  records=>{delete records[0].requiredFeatures;},
  records=>{records[0].requiredFeatures=['unknown-future-required-feature'];},
  records=>{records[0].confirmedRegions.version=999;},
 ];
 for(const mutate of mutations){const changed=structuredClone(encoded);mutate(changed);await assert.rejects(readWorkspaceTransfer(repack(changed)),/分区|迁移|更新版本/);}
});

test('v2 backups with no boundary field, an empty list or unknown non-array boundary metadata remain compatible and lossless',async()=>{
 for(const value of [undefined,[],{version:999,opaque:['future boundary shape']}]){const source=workspace();if(value!==undefined)source.confirmedShoeRegions=value;const transfer=await createWorkspaceTransfer(source),encoded=await rows(transfer.blob);assert.ok(!encoded[0].requiredFeatures);const decoded=(await readWorkspaceTransfer(transfer.blob)).workspace;assert.deepEqual(decoded.confirmedShoeRegions,value);assert.deepEqual(decoded.futureMetadata,source.futureMetadata);}
});
