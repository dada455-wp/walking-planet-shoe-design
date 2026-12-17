import {requireInternalUser} from '@/lib/internal-auth';
import archive from '@/lib/inspiration-v10.json';
export async function GET(request:Request){
 const auth=await requireInternalUser(request);if(auth.response)return auth.response;
 return Response.json(archive,{headers:{'cache-control':'no-store'}});
}
