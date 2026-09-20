import { env } from 'cloudflare:workers';
import { requireInternalAdmin } from '@/lib/internal-auth';
import { libraryDb } from '@/lib/library-db';
import { cleanupSupplyTest, ingestSupply, readSupplyResult } from '@/lib/dna-supply-service';
import { SupplyError } from '@/lib/dna-supply';

export const dynamic = 'force-dynamic';
const headers={'cache-control':'no-store'};
async function authorize(request:Request) {
  const authorization=request.headers.get('authorization');
  if(authorization!==null) {
    const token=authorization.startsWith('Bearer ') ? authorization.slice(7) : '';
    const expected=(env as unknown as {DESIGN_DNA_INGEST_TOKEN?:string}).DESIGN_DNA_INGEST_TOKEN;
    if(!expected || expected.length<32 || token.length>512) return Response.json({error:'Invalid supply credential'},{status:401,headers});
    const hash=async(s:string)=>new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)));
    const [a,b]=await Promise.all([hash(token),hash(expected)]);
    let diff=0;for(let i=0;i<a.length;i++)diff|=a[i]^b[i];
    return diff ? Response.json({error:'Invalid supply credential'},{status:401,headers}) : null;
  }
  const origin=request.headers.get('origin');
  if(origin && origin!==new URL(request.url).origin) return Response.json({error:'Cross-origin write denied'},{status:403,headers});
  return (await requireInternalAdmin(request)).response;
}
function failure(error:unknown) {
  if(error instanceof SupplyError) return Response.json({error:error.message},{status:error.status,headers});
  console.error('DNA supply operation failed',error instanceof Error ? error.name : 'storage-error');
  return Response.json({error:'Sync unavailable or concurrent edit; retry with the same batchId. Query the batch result before resubmitting.'},{status:503,headers});
}
export async function POST(request:Request) {
  const denied=await authorize(request);if(denied)return denied;
  try {
    if(!request.headers.get('content-type')?.includes('application/json')) throw new SupplyError('application/json required',415);
    // Bound streamed bodies even when Content-Length is missing or untrusted.
    const reader=request.body?.getReader();if(!reader)throw new SupplyError('JSON body required');
    const chunks:Uint8Array[]=[];let size=0;
    while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>256_000){await reader.cancel();throw new SupplyError('batch exceeds 256KB',413);}chunks.push(value);}
    const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
    let body:unknown;try{body=JSON.parse(new TextDecoder().decode(bytes));}catch{throw new SupplyError('invalid JSON');}
    return Response.json(await ingestSupply(libraryDb(),body),{headers});
  }catch(error){return failure(error);}
}
export async function GET(request:Request) {
  const denied=await authorize(request);if(denied)return denied;
  try {
    const url=new URL(request.url),source=url.searchParams.get('source'),batchId=url.searchParams.get('batchId');
    if(!source || !batchId || source.length>80 || batchId.length>120)throw new SupplyError('source and batchId required');
    return Response.json(await readSupplyResult(libraryDb(),source,batchId),{headers});
  }catch(error){return failure(error);}
}
export async function DELETE(request:Request) {
  const denied=await authorize(request);if(denied)return denied;
  try {
    const url=new URL(request.url),source=url.searchParams.get('source'),batchId=url.searchParams.get('batchId');
    if(!source || !batchId || source.length>80 || batchId.length>120)throw new SupplyError('source and batchId required');
    return Response.json(await cleanupSupplyTest(libraryDb(),source,batchId),{headers});
  }catch(error){return failure(error);}
}
