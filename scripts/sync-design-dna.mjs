import fs from 'node:fs/promises';

// Secrets stay in the caller's environment; never put them in the JSON feed or logs.
const [file,mode='submit']=process.argv.slice(2);
if(!file || !['submit','status','cleanup','dry-run'].includes(mode))throw new Error('Usage: node scripts/sync-design-dna.mjs batch.json [submit|status|cleanup|dry-run]');
const batch=JSON.parse(await fs.readFile(file,'utf8'));
const origin=process.env.DESIGN_DNA_SITE_URL || 'https://shoe-design-flow-v1.dada455653290.chatgpt.site';
const url=new URL('/api/library/ingest',origin);
if(url.protocol!=='https:' && !['localhost','127.0.0.1'].includes(url.hostname))throw new Error('HTTPS required');
if(!process.env.DESIGN_DNA_INGEST_TOKEN)throw new Error('Set DESIGN_DNA_INGEST_TOKEN in the calling environment');
const headers={'content-type':'application/json',authorization:`Bearer ${process.env.DESIGN_DNA_INGEST_TOKEN}`};
if(process.env.DESIGN_DNA_SITES_AUTH)headers['OAI-Sites-Authorization']=`Bearer ${process.env.DESIGN_DNA_SITES_AUTH}`;
const read=mode==='status',cleanup=mode==='cleanup';
if(read || cleanup){url.searchParams.set('source',batch.source);url.searchParams.set('batchId',batch.batchId);}
if(mode==='dry-run')batch.dryRun=true;
const response=await fetch(url,{method:read?'GET':cleanup?'DELETE':'POST',headers,redirect:'error',signal:AbortSignal.timeout(90000),...(!read&&!cleanup?{body:JSON.stringify(batch)}:{})});
const body=await response.text();
let result;try{result=JSON.parse(body);}catch{throw new Error(`Non-JSON response (${response.status}); verify Sites access credentials`);}
process.stdout.write(JSON.stringify({httpStatus:response.status,...result},null,2)+'\n');
if(!response.ok)process.exitCode=1;
