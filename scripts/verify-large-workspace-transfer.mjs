// Explicit large-volume regression; synthetic image payloads, no browser/user data.
// Run separately: node --expose-gc --experimental-strip-types scripts/verify-large-workspace-transfer.mjs
import assert from 'node:assert/strict';
import {constants} from 'node:buffer';
import {createWorkspaceTransfer,readWorkspaceTransfer} from '../lib/workspace-transfer.ts';
const count=74,chars=8*1024*1024;
let source={version:3,uploads:[],drafts:Array.from({length:count},(_,i)=>{
 const image='data:image/png;base64,'+'A'.repeat(chars)+String(i).padStart(8,'0');
 return {id:'large-'+i,name:'大体积回归 '+i,status:'ready',imageUrl:image,views:[image],viewStatus:['ready'],originals:[],revisionHistory:[{imageUrl:image}],nonce:'frozen-'+i};
})};
const started=Date.now(),result=await createWorkspaceTransfer(source,message=>{if(/\b(?:1|20|40|60|74)\//.test(message))process.stdout.write(message+'\n');});
assert.ok(result.blob.size>constants.MAX_STRING_LENGTH,'Archive must exceed actual runtime single-string limit');
source=null;global.gc?.();
let maximumRead=0;const file={size:result.blob.size,slice(a,b){maximumRead=Math.max(maximumRead,b-a);return result.blob.slice(a,b);},text(){throw Error('Whole-file read would repeat V4.132 bug');}};
const restored=await readWorkspaceTransfer(file);
assert.equal(restored.drafts,count);
for(let i=0;i<count;i++){const draft=restored.workspace.drafts[i];assert.equal(draft.imageUrl.length,chars+30);assert.equal(draft.imageUrl.slice(-8),String(i).padStart(8,'0'));assert.equal(draft.views[0],draft.imageUrl);assert.equal(draft.revisionHistory[0].imageUrl,draft.imageUrl);assert.equal(draft.nonce,'frozen-'+i);}
assert.ok(maximumRead<=256*1024);
process.stdout.write(JSON.stringify({passed:true,designs:count,archiveBytes:result.blob.size,singleStringLimit:constants.MAX_STRING_LENGTH,maxReadBytes:maximumRead,elapsedMs:Date.now()-started})+'\n');
