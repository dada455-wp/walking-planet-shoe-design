import {requireInternalUser} from '@/lib/internal-auth';
const archive = {"version":0,"syncedAt":"","workbookSha256":"","notice":"","sheets":[],"paletteCandidates":0,"excludedPalettes":[],"originalSymbolConcepts":[]} as unknown as {"version":number;"syncedAt":string;"workbookSha256":string;"notice":string;"sheets":({"name":string;"headers":(string)[];"records":({"id":string;"fields":{"我的选择":string;"编号":string;"来源原图／预览":string;"作品／作者":string;"主题":string;"图案观察":string;"配色／排列建议":string;"鞋面应用建议（非生产稿）":string;"来源原页":string;"本轮证据与限制":string;"版权／使用边界":string;"我的备注":string};"images":({"src":string;"originalSha256":string})[]})[]})[];"paletteCandidates":number;"excludedPalettes":({"id":string;"reason":string})[];"originalSymbolConcepts":({"id":string;"name":string;"composition":string})[]};
export async function GET(request:Request){
 const auth=await requireInternalUser(request);if(auth.response)return auth.response;
 return Response.json(archive,{headers:{'cache-control':'no-store'}});
}
