import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {workflow,makeOriginals,modules,createRouteFixture} from './helpers/design-workflow-fixture.mjs';
import {parseManualPartMap,assertManualPartSource,manualPartSelection,validPartPolygon,withManualPartEvidence,manualPartExecutionIssues} from '../lib/manual-shoe-parts.ts';
import {compileConcreteSurfaceExecution,concreteSurfaceText,sourceExecutionRecords} from '../lib/concrete-surface-execution.ts';
const square=[{x:.2,y:.3},{x:.7,y:.3},{x:.7,y:.7},{x:.2,y:.7}];
const piece=(patch={})=>({id:'side',name:'外侧独立皮片',kind:'surface',surface:'midfoot',material:'leather',selected:true,points:square,...patch});
async function mapFor(originals=makeOriginals(),parts=[piece()]){return {version:1,sourceHash:await modules.analysisSha256(await originals[0].file.arrayBuffer()),parts};}
async function send(call,fields={},transport='prepare-direct',files=call.files){
 const route=createRouteFixture(),body=new FormData();
 for(const[k,v]of Object.entries({...call.fields,...fields,transport,imageCount:String(files.length),relayBaseUrl:'https://fixture.invalid/v1',relayApiKey:'fixture'}))body.append(k,String(v));
 for(const f of files)body.append('images',f);
 const response=await route.POST(new Request('https://site.invalid/api/design',{method:'POST',body}));
 return {response,route};
}

test('manual contours reject crossed, touching, duplicated, too small and stale photo boundaries',async()=>{
 const map=await mapFor();assert.deepEqual(parseManualPartMap(map),map);assert.equal(validPartPolygon(square),true);
 for(const points of [square.slice(0,2),[square[0],square[2],square[1],square[3]],[...square,square[0]],square.map(p=>({x:p.x*1e-4,y:p.y*1e-4})),[{x:.1,y:.1},{x:.8,y:.1},{x:.8,y:.8},{x:.4,y:.1},{x:.1,y:.8}]])assert.equal(validPartPolygon(points),false);
 assert.equal(parseManualPartMap({...map,parts:[piece(),piece()]}),undefined);
 assert.equal(parseManualPartMap({...map,parts:[piece({name:'bad\nname'})]}),undefined);
 assert.throws(()=>assertManualPartSource(map,'b'.repeat(64)),/不匹配/);
 assert.equal(assertManualPartSource(undefined,'b'.repeat(64)),undefined);
});

test('part names cannot open tongue/Logo/outsole; unknown and wrong sidewall materials stop before generation',async()=>{
 for(const kind of ['tongue','collar','pull','speed','hardware','trim','outsole','logo']){
  const map=await mapFor(undefined,[piece({kind,selected:true})]);assert.equal(parseManualPartMap(map),undefined);
 }
 assert.throws(()=>manualPartSelection({parts:[piece({material:'unknown'})]}),/未确认/);
 assert.throws(()=>manualPartSelection({parts:[piece({surface:'sidewall',material:'leather'})]}),/中底/);
 const map=await mapFor(undefined,[piece({material:'unknown'})]);const r=await workflow({originalPartMap:map,count:1});assert.equal(r.calls.length,0);assert.match(r.messages.join(';'),/未确认/);
 const stale=await workflow({originalPartMap:{...map,sourceHash:'b'.repeat(64)},count:1});assert.equal(stale.calls.length,0);assert.match(stale.messages.join(';'),/不匹配/);
});

test('real planner binds only clicked pieces, freezes contours, preserves protected/unselected pieces and sends same guide through both transports',async()=>{
 const originals=makeOriginals();const map=await mapFor(originals,[piece(),piece({id:'back',name:'保留后片',surface:'quarter',selected:false}),piece({id:'tongue',name:'完整鞋舌',kind:'tongue',surface:'forefoot',selected:false,material:'unknown'})]);
 const r=await workflow({originals,originalPartMap:map,count:3,uiDefaults:true,generationKind:'batch'});
 assert.equal(r.calls.length,3,r.messages.join(';'));
 for(const [i,c]of r.calls.entries()){
  assert.equal(c.prepareStatus,200);assert.equal(c.relayStatus,200);assert.equal(c.prompt,c.outboundPrompt);
  assert.deepEqual(JSON.parse(c.fields.designSurfaceSelection),['midfoot']);assert.deepEqual(JSON.parse(c.fields.laceMaterialSelections),['leather']);
  assert.deepEqual(JSON.parse(c.fields.imageRoles),['ORIGINAL_LEFT_OUTER',modules.ORIGINAL_DETAIL_BOARD_ROLE,'TARGET_PART_MAP']);
  assert.deepEqual(JSON.parse(c.fields.originalPartMap),map);assert.deepEqual(r.drafts[i].originalPartMap,map);
  assert.equal(c.prompt.split('MANUAL_PARTS_V1').length,2);
  for(const text of ['外侧独立皮片：本稿设计','保留后片：保留原鞋颜色','完整鞋舌：固定／独立权限','未选部件和分区之外保持原鞋','不沿分区边界加线'])assert.ok(c.prompt.includes(text),text);
  assert.equal(c.files.at(-1).name,'target-manual-parts.png');assert.match(c.fields.manualPartGuideHash,/^[a-f0-9]{64}$/);
  assert.ok(c.fields.styleDirective.includes('人工部件#1'));
 }
});

test('map scope, material, guide role and missing concrete plan are rejected in both transports without image calls',async()=>{
 const map=await mapFor();const r=await workflow({originalPartMap:map,count:1,uiDefaults:true});const call=r.calls[0];assert.ok(call,r.messages.join(';'));
 for(const transport of ['prepare-direct','relay'])for(const fields of [
  {designSurfaceSelection:'["midfoot","quarter"]'},
  {originalPartMap:JSON.stringify({...map,sourceHash:'b'.repeat(64)})},
  {originalPartMap:JSON.stringify({...map,parts:[piece({material:'mesh'})]})},
  {imageRoles:JSON.stringify(['ORIGINAL_LEFT_OUTER','DESIGN_REFERENCE',modules.ORIGINAL_DETAIL_BOARD_ROLE])},
  {concreteSurfaceVersion:''},
 ]){const x=await send(call,fields,transport);assert.equal(x.response.status,400,await x.response.clone().text());assert.equal(x.route.outbound.length,0);}
 const changed=call.files.map((f,i)=>i===call.files.length-1?new File(['different guide'],'guide.png',{type:'image/png'}):f);
 const x=await send(call,{},'relay',changed);assert.equal(x.response.status,400);assert.match(await x.response.text(),/查找图内容/);assert.equal(x.route.outbound.length,0);
});

test('two pieces sharing a coarse position keep separate names/boundaries; limited material cannot inherit broad layer',async()=>{
 const map=await mapFor(undefined,[piece(),piece({id:'window',name:'网窗',material:'mesh'})]);
 const h={layers:[{id:'p',medium:'surface',role:'primary',resourceIds:['region:midfoot'],craftKey:'opaque-brush-field'}]};assert.match(manualPartExecutionIssues(h,map).join(';'),/网窗/);
 const x=await workflow({originalPartMap:map,count:1,uiDefaults:true});
 if(x.calls.length){const c=x.calls[0];assert.ok(c.prompt.includes('网窗'));const rows=JSON.parse(c.fields.originalComponentPlan).colorActions.rows;assert.ok(rows.filter(r=>r.resource==='region:midfoot').every(r=>r.effects.every(e=>e.craft==='sparse-surface-trace')));}
 else assert.match(x.messages.join(';'),/足够|不相容/);
});

test('source details cover same 152 originals and distinguish observed geometry from target proposal and unknowns',()=>{
 const review=JSON.parse(readFileSync(new URL('../lib/reference-review-v475.json',import.meta.url),'utf8'));
 const prior=Array.isArray(review)?review:review.rows||review.sources;
 assert.equal(sourceExecutionRecords.length,152);assert.deepEqual(new Set(sourceExecutionRecords.map(r=>r.sha256)),new Set(prior.map(r=>r.sha256)));
 for(const r of sourceExecutionRecords){for(const k of ['carriers','coloredRegions','boundary','paintShape','negativeSpace','colorArea','paletteRelation','craftAppearance','adaptation'])assert.ok(r[k]?.length>3,r.sourceIds+':'+k);assert.ok(r.unverified.length);}
 const fresh=sourceExecutionRecords.filter(r=>r.basis==='original-crop-review-2026-11-09');assert.equal(fresh.length,4);
 assert.ok(sourceExecutionRecords.find(r=>r.sourceIds.includes('N080')).surfaceShape.includes('色团'));
 assert.equal(sourceExecutionRecords.find(r=>r.sourceIds.includes('N083')).surfaceShape,null,'physical lacing is not a new paint shape');
});

test('new compiler drops automatic direction prose, keeps exact line method and physical lace, and never recompiles a frozen new plan',async()=>{
 const r=await workflow({count:3,uiDefaults:true});assert.equal(r.calls.length,3);
 for(const d of r.drafts){assert.equal(compileConcreteSurfaceExecution(d.designHypothesis),d.designHypothesis);assert.ok(d.designHypothesis.concreteSurfacePlan);}
 for(const c of r.calls){assert.doesNotMatch(c.fields.styleDirective,/前后接续|沿鞋长推进|同源方向|局部呼应/);assert.match(c.prompt,/COMPONENT_ACTIONS_R4/);}
 const physical={id:'lace',medium:'physical-lace',instruction:'同一根B按固定环访问顺序穿行',resourceIds:['closure']};
 const h={layers:[{id:'line',medium:'surface',role:'primary',resourceIds:['region:midfoot'],instruction:'明确选择漫画线画；前后接续；完整圆形轮廓及厚薄线变化；局部呼应。'},physical],formalStrategy:'沿鞋长推进；圆形主图',supportRole:'同源方向；实色对照'};
 const n=compileConcreteSurfaceExecution(h);assert.equal(n.layers[1],physical);assert.match(n.layers[0].instruction,/漫画线画.*完整圆形轮廓/);assert.equal(h.layers[0].instruction.includes('前后接续'),true);
 assert.match(concreteSurfaceText('实体片整片着色；同源方向；圆形留白。'),/整片着色.*圆形留白/);
});

test('part guides never attach to old requests without a frozen map and do not mutate file/role arrays',async()=>{
 const original=makeOriginals()[0].file,plan={files:[original],fields:{imageRoles:'["ORIGINAL_LEFT_OUTER"]'}};
 assert.equal(await withManualPartEvidence(plan,undefined,original),plan);
 const map=await mapFor();let calls=0;
 const p=await withManualPartEvidence(plan,map,original,async()=>{calls++;return new File(['guide'],'guide.png',{type:'image/png'});});
 assert.equal(calls,1);assert.equal(plan.files.length,1);assert.equal(p.files.length,2);assert.equal(plan.fields.imageRoles,'["ORIGINAL_LEFT_OUTER"]');
 await assert.rejects(withManualPartEvidence(plan,map,new File(['other'],'other.png'),async()=>{throw Error('must not render');}),/不匹配/);
});

test('old open pages refresh before new plans; saved requests retain their frozen protocol',async()=>{
 const r=await workflow({count:1,uiDefaults:true}),call=r.calls[0];assert.ok(call);
 for(const transport of ['prepare-direct','relay']){
  const blocked=await send(call,{clientBuild:'V4.122'},transport);assert.equal(blocked.response.status,400);assert.match(await blocked.response.text(),/刷新/);assert.equal(blocked.route.outbound.length,0);
  const old=await send(call,{clientBuild:'V4.122',masterRequestKind:'saved-retry'},transport);assert.equal(old.response.status,200);
 }
});

test('manual part lookup and approved physical lace evidence keep distinct roles and one unchanged lace contract',async()=>{
 const map=await mapFor(undefined,['forefoot','midfoot','quarter'].map((surface,i)=>piece({id:'p'+i,surface})));
 const r=await workflow({count:1,originalPartMap:map,closureSystem:'ordinary',structureProfile:{familyIds:['ordinary_with_outer_panel_stations'],evidence:'user-confirmed'},lace:'new-eyelets',automaticDesignMix:false});
 assert.equal(r.calls.length,1,r.messages.join(';'));const c=r.calls[0];assert.equal(c.prepareStatus,200);assert.equal(c.relayStatus,200);
 assert.deepEqual(JSON.parse(c.fields.imageRoles),['ORIGINAL_LEFT_OUTER','LACE_METHOD_GUIDE',modules.ORIGINAL_DETAIL_BOARD_ROLE,'TARGET_PART_MAP']);
 assert.equal(c.prompt.split('ONE_ADDED_LACE_V4116').length,2);assert.equal(c.prompt.split('MANUAL_PARTS_V1').length,2);
 const entity=JSON.parse(c.fields.laceEntityPlan);assert.equal(modules.validateLaceEntityPlan(entity).valid,true);assert.equal(entity.entities[1].physicalEndCount,2);
});
