import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {workflow,createRouteFixture,modules} from './helpers/design-workflow-fixture.mjs';
import {executeViewRequest} from './helpers/view-request-fixture.mjs';
import {reviewedLibrary as library} from './helpers/reviewed-library-fixture.mjs';
import {materialDesignContract} from '../lib/material-design-contract.ts';
const materials=['mesh','knit','woven','synthetic','leather','suede','film','rubber','foam','composite'];
const surfaces=['toe','forefoot','midfoot','quarter','heel','sidewall','logo'];
const count=(text,token)=>text.split(token).length-1;
function verify(result,n){
 assert.equal(result.calls.length,n,result.messages.join(';'));
 for(const c of result.calls){
  assert.equal(c.prepareStatus,200);assert.equal(c.relayStatus,200);assert.equal(c.prompt,c.outboundPrompt);
  assert.ok(c.fields.styleDirective.length<=5900);assert.ok(c.fields.materialDirective.length<=2400);
  assert.equal(count(c.prompt,'MATERIAL_PERMISSIONS_V1'),1);assert.equal(count(c.fields.styleDirective,'MATERIAL_PERMISSIONS_V1'),0);
  assert.equal(count(c.prompt,'SOURCE AND BUILD LOCKS:'),1);assert.match(c.prompt,/材料许可与位置许可取交集/);
  assert.doesNotMatch(c.prompt,/gloss category remain visibly intact|分层改色：塑料/);
  assert.match(c.prompt,/Surface gloss may change only through the assigned material-compatible finish|光泽仅由相容表面工艺改变/);
  assert.match(c.prompt,/接地外底是完整原部件/);assert.match(c.prompt,/原鞋已有装饰细绳/);
 }
}
for(const seed of [1,7,13,17,21])test(`all materials and all positions with reviewed library: seed ${seed}`,async()=>{
 verify(await workflow({seed,count:10,materials,surfaces,library,uiDefaults:true}),10);
});
test('six selected materials no longer exhaust the creative card',async()=>{
 verify(await workflow({count:10,materials:['leather','synthetic','mesh','film','foam','composite'],surfaces,library,uiDefaults:true}),10);
});
test('every nonempty combination of the five visible position groups works with compatible materials',async()=>{
 const groups=[['forefoot','midfoot','quarter'],['toe'],['heel'],['sidewall'],['logo']];
 for(let mask=1;mask<1<<groups.length;mask++){
  const chosen=groups.flatMap((group,i)=>mask&(1<<i)?group:[]);
  const r=await workflow({count:1,seed:mask,materials,surfaces:chosen,uiDefaults:true});verify(r,1);
  assert.deepEqual([...r.drafts[0].designSurfaceIds].filter(x=>x!=='laces').sort(),[...chosen].sort());
 }
});
test('material rules stay local to their actual layers; unconfirmed sidewall stays original while compatible upper remains usable',async()=>{
 const m=materialDesignContract(materials.map(id=>({id,name:id})));
 assert.match(m,/不把一种材料的限制套到其他层/);assert.match(m,/禁止整体换色、大面积渐变和密集填孔/);
 assert.match(m,/真实完整宽度/);assert.match(m,/未知层原样/);assert.match(m,/不借此标签开放中底或新增孔/);
 const r=await workflow({count:1,materials:['leather','mesh','composite'],surfaces,uiDefaults:true});
 assert.equal(r.calls.length,1,r.messages.join(';'));assert.ok(!r.drafts[0].designSurfaceIds.includes('sidewall'));assert.match(r.calls[0].prompt,/keep \[非接地中底侧面/);
});
async function post(fields,files){const route=createRouteFixture(),body=new FormData();Object.entries({...fields,transport:'prepare-direct',imageCount:String(files.length),relayBaseUrl:'https://fixture.invalid/v1',relayApiKey:'fixture'}).forEach(([k,v])=>body.append(k,String(v)));files.forEach(f=>body.append('images',f));const response=await route.POST(new Request('https://fixture.invalid/api/design',{method:'POST',body}));return {status:response.status,data:await response.json(),outbound:route.outbound};}
test('frozen material contract survives retry; missing new contract fails before billing and legacy cards keep their branch',async()=>{
 const r=await workflow({count:1,materials,surfaces,uiDefaults:true});verify(r,1);const c=r.calls[0];
 const saved=JSON.parse(JSON.stringify(r.drafts[0]));assert.equal(saved.materialDirective,c.fields.materialDirective);
 const retry=await post({...c.fields,materialDirective:saved.materialDirective},c.files);assert.equal(retry.status,200);assert.equal(retry.data.prompt,c.prompt);
 const missing=await post({...c.fields,materialDirective:''},c.files);assert.equal(missing.status,400);assert.match(missing.data.error,/材质合同缺失/);assert.equal(missing.outbound.length,0);
 const legacy=await post({...c.fields,clientBuild:'V4.57',materialDirective:'',styleDirective:'SHOE_HYPOTHESIS_V1\n历史已保存设计卡及材质许可'},c.files);
 assert.equal(legacy.status,200);assert.match(legacy.data.prompt,/历史已保存设计卡/);assert.match(legacy.data.prompt,/A material choice permits a process only/);
 const long=await post({...c.fields,styleDirective:'x'.repeat(6001)},c.files);assert.equal(long.status,400);assert.equal(long.outbound.length,0);
 const page=readFileSync(new URL('../app/page.tsx',import.meta.url),'utf8');assert.equal(count(page,"materialDirective: seed.materialDirective || ''"),2);assert.equal(count(page,"materialDirective: draft.materialDirective || ''"),1);
});
for(const inner of ['none','end_wrap_only','mirror_outer'])for(const target of ['left_outer','left_inner','pair_heels','pair_45','pair_top'])test(`five-view request isolation and exact transports: ${target}/${inner}`,async()=>{
 const base={target,inner,fields:{designSurfaceSelection:JSON.stringify(surfaces),logoTreatment:'recolor'}};
 const normal=await executeViewRequest(base);
 const extra=await executeViewRequest({...base,fields:{...base.fields,styleDirective:'UNUSED_CREATIVE'.repeat(700),dna:'UNUSED_DNA'.repeat(800),materialDirective:'UNUSED_MATERIAL'.repeat(700),laceMaterialSelections:JSON.stringify(materials)}});
 assert.equal(extra.prompt,normal.prompt);assert.ok(normal.prompt.length<=14000);
 for(const token of ['FIVE-VIEW TRANSFER CONTRACT','\nIMAGE ROLE MANIFEST','LACE STATE TRANSFER:','独立保护：','覆件派生：'])assert.equal(count(normal.prompt,token),1,token);
 assert.doesNotMatch(normal.prompt,/MASTER DESIGN EXECUTION|MATERIAL_PERMISSIONS|SHOE_HYPOTHESIS|FINAL AND LAST INSTRUCTION|允许保留原鞋带＋一条完整覆层鞋带/);
 assert.match(normal.prompt,/不能重新抽取动作、重新配色或增加新孔/);assert.match(normal.prompt,/恰有两个物理端/);
 assert.match(normal.prompt,/接地外底是完整原部件/);assert.match(normal.prompt,/原鞋已有装饰细绳/);
 if(target.startsWith('pair_')){assert.ok(normal.roles.includes('DESIGN_LEFT_INNER'));assert.match(normal.prompt,/mirrored once|mirrored anatomically/);}
 if(target==='left_inner'&&inner==='none')assert.match(normal.prompt,/No medial decoration is authorized/);
 if(target==='left_inner'&&inner==='end_wrap_only')assert.match(normal.prompt,/only the verified narrow seam-crossing endpoint fragment/);
 if(target==='left_inner'&&inner==='mirror_outer')assert.match(normal.prompt,/NOT an L-to-R foot mirror/);
});
test('a local repair does not restore unrelated protected parts or replay creative cards',async()=>{
 for(const target of ['left_outer','left_inner','pair_45']){
  const r=await executeViewRequest({mode:'modify',target,fields:{instruction:'只调整鞋头蓝色，其余保持当前稿',styleDirective:'old'.repeat(2200),dna:'old'.repeat(2200)}});
  assert.match(r.prompt,/restoration requires that part to be explicitly named/);assert.match(r.prompt,/未点名设计保持 CURRENT_TARGET/);
  assert.doesNotMatch(r.prompt,/restore their original color.*if CURRENT_TARGET has changed them accidentally/);
 }
});
test('missing current inner state remains a protocol error; no extra model call is used to compensate',async()=>{
 const r=await executeViewRequest({target:'pair_45'}),roles=r.roles.filter(x=>x!=='DESIGN_LEFT_INNER'),files=r.files.filter((_,i)=>r.roles[i]!=='DESIGN_LEFT_INNER');
 const invalid=await post({...r.plan.fields,mode:'view',targetView:'pair_45',imageRoles:JSON.stringify(roles)},files);
 assert.equal(invalid.status,409);assert.match(invalid.data.error,/缺少当前左内侧/);assert.equal(invalid.outbound.length,0);
 const key=modules.innerSourceKey('master','mirror_outer');assert.equal(modules.readyInnerDesign({image:'stale',status:'ready',sourceKey:'old'},key),undefined);
});
