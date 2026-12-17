import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {workflow,createRouteFixture} from './helpers/design-workflow-fixture.mjs';
import {executeViewRequest} from './helpers/view-request-fixture.mjs';
import {SNEAKER_GENERATION_RULEBOOK_VERSION} from '../lib/sneaker-rulebook.ts';
import {TONGUE_PROTECTION,findTongueDesignConflict,protectedPartsPrompt,protectedComponentActionsPrompt,logoSurfacePrompt} from '../lib/protected-surface-policy.ts';
import {changeDesignScope} from '../lib/position-design.ts';

test('new revision blocks explicit collar design but preserves prior behavior and original-color instructions',()=>{
 for(const text of ['鞋口改色为红色','领口整体改色','内里画花纹']){
  assert.equal(findTongueDesignConflict(text,166),undefined);
  assert.match(findTongueDesignConflict(text,167),/保护规则冲突/);
 }
 for(const text of ['领口保持原色','鞋面改色，领口保持原样','恢复内里原鞋颜色']) assert.equal(findTongueDesignConflict(text,167),undefined);
});
import {protectedPhotoRestorePrompt} from '../lib/protected-photo-restore.ts';
import {originalDetailChecklist,reviewDisposition,DETAIL_REVIEW_VERSION,reviewRepairInstruction} from '../lib/original-detail-review.ts';
const once=(text,token)=>assert.equal(text.split(token).length,2,token);
const base={count:1,seed:81,closureSystem:'ordinary',materials:['leather','foam'],surfaces:['toe','forefoot','midfoot','quarter','heel','sidewall'],lace:'original'};
async function send(call,fields,transport){
 const route=createRouteFixture(),body=new FormData();
 for(const[k,v]of Object.entries({...call.fields,...fields,transport,imageCount:String(call.files.length),relayBaseUrl:'https://fixture.invalid/v1',relayApiKey:'fixture'}))body.append(k,String(v));
 for(const f of call.files)body.append('images',f);
 return {response:await route.POST(new Request('https://fixture.invalid/api/design',{method:'POST',body})),route};
}
function boundary(text){once(text,'COMPONENT_ACTIONS_R4');once(text,TONGUE_PROTECTION.extent);assert.ok(text.includes(TONGUE_PROTECTION.stop));assert.match(text,/不强制黑色或主题色/);assert.match(text,/不把独立鞋眼片整体误锁为鞋舌/);}

test('actual master page sends full tongue protection once after color/art/craft plans through both transports',async()=>{
 for(const intent of ['粉色整片改色',undefined]){
  const r=await workflow({...base,intent,seed:intent?81:82});assert.equal(r.calls.length,1,r.messages.join(';'));
  const c=r.calls[0];assert.equal(c.fields.clientBuild,'V4.125');assert.equal(c.prepareStatus,200);assert.equal(c.relayStatus,200);assert.equal(c.prompt,c.outboundPrompt);
  boundary(c.prompt);assert.ok(c.prompt.includes('LOCKED_RULEBOOK '+(c.fields.clientBuild==='V4.125'?'R7':SNEAKER_GENERATION_RULEBOOK_VERSION)));
  assert.ok(c.prompt.indexOf('COMPONENT_ACTIONS_R4')>c.prompt.indexOf('COMPONENT_COLOR_ACTIONS_V1'));
  assert.ok(JSON.parse(c.fields.originalComponentPlan).colorActions.rows.length,'compatible selected body still has design actions');
 }
});

test('tongue, gaps, side edges and labels of any size share a single definition in all active modes',async()=>{
 for(const mode of ['view','modify','repair','redesign','restore_protected']){
  const r=await executeViewRequest({mode,target:'left_outer',fields:{clientBuild:'V4.122',instruction:mode==='restore_protected'?'自动恢复保护部件原色':'只恢复鞋舌原色，其他设计保持'}});
  boundary(r.prompt);assert.match(r.prompt,/LOCKED_RULEBOOK R4/);
  if(mode==='restore_protected')assert.match(r.prompt,/ordinary removable laces|其他当前设计颜色保持 CURRENT_TARGET/);
  else assert.doesNotMatch(r.prompt,/鞋舌、鞋口、拉环上的小标识/);
 }
});

test('current-page derived views of old drafts use R4 protection without changing old creative protocol',async()=>{
 const r=await executeViewRequest({fields:{clientBuild:'V4.118',protectedBoundaryVersion:'R4'}});boundary(r.prompt);
 const page=readFileSync(new URL('../app/page.tsx',import.meta.url),'utf8');
 assert.equal((page.match(/protectedBoundaryVersion:'R4'/g)||[]).length,2);
 assert.match(page,/clientBuild:'V4\.122'/);assert.match(page,/restoreVersion:'V4\.122'/);
});

test('explicit new tongue paint/finish conflicts are rejected; preserving, restoring, quoting and other body design stay available',()=>{
 for(const text of ['鞋舌改成粉色','把鞋舌顶部标签做旧','舌面喷点','完整鞋舌渐变','保留鞋舌纹理但改成绿色','只给鞋舌画小熊','在鞋舌增加图形','recolor the tongue blue','paint tongue red','设计师要求：把鞋舌改为蓝色。先锁定所选角度和点名部位'])assert.ok(findTongueDesignConflict(text),text);
 for(const text of ['不要改鞋舌，只改鞋面','鞋舌不能改色','鞋舌不做旧','保留鞋舌原色，鞋带改红','只恢复完整鞋舌原色','鞋舌改回原色','鞋舌是否可以改色？','参考说明“鞋舌改成粉色”，本稿保留原色','鞋舌被染红，请还原原鞋颜色','鞋带交叉处后面的鞋舌保持原样','鞋舌保留，鞋面图形做旧','Do not recolor the tongue','keep tongue unchanged; paint upper blue'])assert.equal(findTongueDesignConflict(text),undefined,text);
});

test('conflicts in actual task card, DNA or revision stop both paths before outbound generation',async()=>{
 const r=await workflow(base),call=r.calls[0];assert.ok(call);
 for(const transport of ['prepare-direct','relay'])for(const overrides of [{instruction:'鞋舌改成粉色'},{styleDirective:call.fields.styleDirective+'；鞋舌顶部标签做旧'},{dna:call.fields.dna+'；鞋舌喷点'}]){
  const {response,route}=await send(call,overrides,transport);assert.equal(response.status,400);assert.match((await response.json()).error,/鞋舌设计.*冲突/);assert.equal(route.outbound.length,0);
 }
});

test('V4.167 collar conflicts stop both real request paths before image service',async()=>{
 const position=changeDesignScope(undefined,'positions',{version:2,flow:'position-materials-v4138',rows:[{id:'frame',position:'upper',component:'overlay-frame',material:'film'}]});
 const r=await workflow({generationKind:'batch',count:1,seed:184,numberedRevision:167,materials:[],surfaces:[],uiDefaults:true,automaticDesignMix:false,uiLaceTreatment:'original',intent:'【构图参考:free】',originalPartMap:position}),call=r.calls[0];assert.ok(call,r.messages.join(';'));
 for(const transport of ['prepare-direct','relay']){
  for(const instruction of ['领口整体改色为红色','鞋口画花纹','内里染成蓝色']){
   const {response,route}=await send(call,{clientBuild:'V4.167',instruction},transport);
   assert.equal(response.status,400,await response.clone().text());
   assert.match((await response.json()).error,/保护规则冲突/);
   assert.equal(route.outbound.length,0);
  }
  for(const instruction of ['领口保持原色','鞋面改色，领口保持原样']){
   const {response}=await send(call,{clientBuild:'V4.167',instruction},transport);
   assert.notEqual(response.status,400,await response.clone().text());
  }
 }
});

test('saved R3 serializers and R1/R2/R3 headers remain frozen rather than being silently relabelled R4',async()=>{
 const old=JSON.parse(readFileSync(new URL('./fixtures/protected-prompts-r3.json',import.meta.url),'utf8'));
 for(const stage of ['master','view','revision']){
  assert.equal(protectedPartsPrompt(stage,true),old.parts[stage]);
  for(const auth of [false,true])assert.equal(logoSurfacePrompt(auth,'recolor',['midfoot'],stage),old.logos[stage+':'+auth]);
 }
 for(const stage of ['master','view','revision','restore'])assert.equal(protectedComponentActionsPrompt(stage),old.actions[stage]);
 assert.equal(protectedPhotoRestorePrompt(true,true),old.restore);
 for(const [rev,rule] of [[117,'R1'],[118,'R2'],[119,'R3'],[121,'R3']]){
  const r=await executeViewRequest({fields:{clientBuild:'V4.'+rev}});assert.match(r.prompt,new RegExp('LOCKED_RULEBOOK '+rule));assert.doesNotMatch(r.prompt,/COMPONENT_ACTIONS_R4|鞋舌分界：/);
 }
});

test('image review is separate: no auto-pass, enlarged tongue check and original-color-only repair',()=>{
 const expected={protocol:'v',target:'left_outer',originalHash:'a',resultHash:'b',authorityKey:'k'};
 assert.equal(reviewDisposition(undefined,expected),'pending');
 const list=originalDetailChecklist('left_outer'),tongue=list.find(x=>x.id==='tongue');assert.ok(tongue);assert.ok(tongue.label.includes(TONGUE_PROTECTION.extent));assert.match(tongue.label,/不确定.*不能代替看图/);
 const point={x:.5,y:.5,zoom:3};const record={...expected,version:DETAIL_REVIEW_VERSION,reviewedAt:'now',observations:Object.fromEntries(list.map(x=>[x.id,{verdict:'matched',note:'已按原图核对',original:point,result:point}]))};
 assert.equal(reviewDisposition(record,expected),'matched');assert.equal(reviewDisposition({...record,version:'original-detail-review-v2'},expected),'pending');
 delete record.observations.tongue;assert.equal(reviewDisposition(record,expected),'pending');
 record.observations.tongue={verdict:'failed',note:'只恢复鞋带间舌面原色',original:point,result:point};
 assert.equal(reviewDisposition(record,expected),'failed');assert.match(reviewRepairInstruction(record,'当前外侧'),/只恢复点名部件.*不拼接.*普通鞋带及其他设计沿用当前稿/s);
});
