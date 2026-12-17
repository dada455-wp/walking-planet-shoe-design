import test from 'node:test';
import assert from 'node:assert/strict';
import {workflow,makeOriginals,modules,createRouteFixture} from './helpers/design-workflow-fixture.mjs';
import {encodePartMask} from '../lib/part-mask.ts';
const rect=(x0,y0,x1,y1)=>encodePartMask(Uint8Array.from({length:1200},(_,i)=>i%40>=x0&&i%40<x1&&Math.floor(i/40)>=y0&&Math.floor(i/40)<y1?1:0),40,30);
async function fixture({material='leather',logo=false,count=1,note='',notes={},intent=''}={}){
 const originals=makeOriginals(),sourceHash=await modules.analysisSha256(await originals[0].file.arrayBuffer());
 const map={version:2,flow:'drawn-regions-v4127',sourceHash,width:40,height:30,viewId:'left_outer',parts:[['one','sidewall','rubber',rect(3,13,37,17)],['two','midfoot',material,rect(3,3,37,12)],['three','sidewall','foam',rect(3,19,37,28)]].map(([id,surface,material,mask])=>({id,name:id,kind:'surface',surface,material,mask,points:[],selected:true,confirmed:true,designMode:id==='three'?'independent':'linked',...(notes[id]||id==='two'&&note?{designNote:notes[id]||note}:{})}))};
 map.parts.push({id:'protected-cut',name:'外底保护',kind:'outsole',surface:'sidewall',material:'rubber',mask:rect(18,21,20,25),points:[],selected:false});
 const r=await workflow({count,seed:184,originals,originalPartMap:map,surfaces:logo?['logo']:[],uiDefaults:true,automaticDesignMix:false,intent});
 return {...r,map};
}
async function send(call,patch,transport){
 const route=createRouteFixture(),body=new FormData();
 for(const[k,v]of Object.entries({...call.fields,...patch,transport,imageCount:String(call.files.length),relayBaseUrl:'https://fixture.invalid/v1',relayApiKey:'fixture'}))body.append(k,String(v));
 for(const f of call.files)body.append('images',f);
 return {response:await route.POST(new Request('https://fixture.invalid/api/design',{method:'POST',body})),route};
}
test('each selected solid region has its own actual full-base-color action, geometry and layout in both real transports',async()=>{
 for(const logo of [false,true]){
  const r=await fixture({logo,count:3});assert.equal(r.calls.length,3,r.messages.join(';'));
  for(const c of r.calls){
   assert.equal(c.prepareStatus,200);assert.equal(c.relayStatus,200);assert.equal(c.prompt,c.outboundPrompt);assert.match(c.prompt,/^LOCKED_RULEBOOK R11/);assert.equal(c.fields.clientBuild,'V4.137');
   const p=JSON.parse(c.fields.partExecutionPlan);assert.equal(p.version,'material-regions-v4137');assert.equal(new Set(p.regions.map(p=>p.actionLayerId)).size,3);
   assert.deepEqual(p.regions.map(p=>p.material),['rubber','leather','foam']);assert.deepEqual(p.regions.map(p=>p.geometry.area),[136,306,298]);assert.notEqual(p.regions[0].geometry.aspect,p.regions[2].geometry.aspect);
   assert.equal(p.regions[2].mode,'independent');assert.equal(p.regions[2].group,'part:three');
   for(const part of p.regions){assert.equal(part.base,'planned-color');assert.ok(part.baseColor);assert.ok(part.shape);assert.match(part.coverage,/完整填充底色/);assert.equal(c.prompt.split('REGION_ACTION_V1 '+part.actionLayerId+'：').length,2);assert.ok(c.prompt.includes('底色='+part.baseColor));}
   assert.doesNotMatch(c.prompt,/SIDEWALL_EXECUTION_V1|长40–65%|高45–80%/);assert.equal(c.outbound.has('mask'),!logo);assert.equal(c.networkRequests.length,1);
  }
 }
});
test('suede retains original base and nap and receives a small complete motif while adjacent rubber and foam keep full fill',async()=>{
 const r=await fixture({material:'suede',count:10});assert.equal(r.calls.length,10,r.messages.join(';'));
 for(const d of r.drafts){const h=d.designHypothesis,p=h.concreteSurfacePlan.partExecution.regions;assert.deepEqual(h.originalComponentPlan.colorActions.rows.find(r=>r.resource==='region:midfoot').materials,['suede']);assert.equal(p[1].base,'original');assert.equal(p[1].baseColor,undefined);assert.equal(p[1].craft,'sparse-surface-trace');assert.match(p[1].shape,/小图案／小符号|小色岛或疏密色簇/);assert.match(p[1].coverage,/局部低覆盖/);assert.equal(p[0].base,'planned-color');assert.equal(p[2].base,'planned-color');}
 assert.ok(r.drafts.some(d=>d.designHypothesis.concreteSurfacePlan.partExecution.regions[1].shape.includes('小图案／小符号')));
 for(const c of r.calls){assert.match(c.prompt,/不能大范围改色或整体换色/);assert.match(c.prompt,/允许在已选区域增加与鞋型融合的小图案/);assert.equal(c.prepareStatus,200);assert.equal(c.relayStatus,200);}
});
test('a conflicting full suede fill is reported by numbered region before any generation call',async()=>{
 for(const options of [{note:'整片改色'},{intent:'所有已选区域整片改色'}]){
  const r=await fixture({material:'suede',...options});assert.equal(r.calls.length,0);assert.ok(r.messages.some(s=>/选区#2/.test(s)&&/低覆盖/.test(s)),r.messages.join(';'));
 }
});
test('same-category sidewall regions honor different explicit colors rather than copying one coarse task',async()=>{
 const r=await fixture({notes:{one:'整片改为红色',three:'整片改为蓝色'}});assert.equal(r.calls.length,1,r.messages.join(';'));
 const p=JSON.parse(r.calls[0].fields.partExecutionPlan).regions;assert.match(p[0].baseColor,/红/);assert.match(p[2].baseColor,/蓝/);assert.notDeepEqual(p[0].colors,p[2].colors);assert.match(r.calls[0].prompt,/整片改为红色/);assert.match(r.calls[0].outboundPrompt,/整片改为蓝色/);
});
test('small suede motifs are permitted but are not forced over an explicit no-graphics color-only request',async()=>{
 const r=await fixture({material:'suede',intent:'只做配色，不要图案，不要符号'});assert.equal(r.calls.length,1,r.messages.join(';'));
 const p=r.drafts[0].designHypothesis.concreteSurfacePlan.partExecution.regions[1];assert.equal(p.base,'original');assert.doesNotMatch(p.shape,/增加.*图案|小图案／小符号/);assert.match(p.shape,/小色岛或疏密色簇/);
});
test('changing per-region base, material, geometry or source material permission is rejected before either transport spends',async()=>{
 const r=await fixture({material:'suede'}),c=r.calls[0],plan=JSON.parse(c.fields.partExecutionPlan),component=JSON.parse(c.fields.originalComponentPlan);
 const changedBase=structuredClone(plan);changedBase.regions[1].base='planned-color';changedBase.regions[1].baseColor='red';
 const changedMaterial=structuredClone(plan);changedMaterial.regions[1].material='leather';
 const changedGeometry=structuredClone(plan);changedGeometry.regions[2].geometry.area++;
 const leaked=structuredClone(component);leaked.colorActions.rows[0].materials.push('rubber');
 const fullSuede=structuredClone(component);fullSuede.partIntent='所有已选区域整片改色';
 for(const transport of ['prepare-direct','relay'])for(const patch of [{partExecutionPlan:JSON.stringify(changedBase)},{partExecutionPlan:JSON.stringify(changedMaterial)},{partExecutionPlan:JSON.stringify(changedGeometry)},{originalComponentPlan:JSON.stringify(leaked)},{originalComponentPlan:JSON.stringify(fullSuede)}]){
  const {response,route}=await send(c,patch,transport);assert.equal(response.status,400);assert.equal(route.outbound.length,0);
 }
});
test('an old sidewall ratio or missing actual method cannot enter a new numbered design',async()=>{
 const r=await fixture(),c=r.calls[0],component=JSON.parse(c.fields.originalComponentPlan),id=component.partMethods[0].layerId;
 for(const transport of ['prepare-direct','relay'])for(const styleDirective of [c.fields.styleDirective+'\nSIDEWALL_EXECUTION_V1 old:长40–65%、高45–80%',c.fields.styleDirective.replace('REGION_METHOD_V1 '+id+'[','removed-method[')]){
  const {response,route}=await send(c,{styleDirective},transport);assert.equal(response.status,400);assert.equal(route.outbound.length,0);
 }
});
