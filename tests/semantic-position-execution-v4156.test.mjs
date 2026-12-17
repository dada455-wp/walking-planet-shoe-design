import test from 'node:test';
import assert from 'node:assert/strict';
import {workflow,createRouteFixture} from './helpers/design-workflow-fixture.mjs';
import {changeDesignScope} from '../lib/position-design.ts';

const frame={id:'frame',position:'upper',component:'overlay-frame',material:'film',note:'整片改色为橙色，绘制一个黑色方块'};
const textile={id:'windows',position:'upper',component:'exposed-textile',material:'mesh',note:'保留原底色，局部绘制一枚蓝色小星形'};
const selection=rows=>({version:2,flow:'position-materials-v4138',rows});
function run(rows=[frame,textile],options={}){
 return workflow({count:1,seed:184,numberedRevision:156,materials:[],surfaces:[],uiDefaults:true,automaticDesignMix:false,intent:'【构图参考:free】',originalPartMap:changeDesignScope(undefined,'positions',selection(rows)),...options});
}
function success(result){
 assert.equal(result.calls.length,1,result.messages.join('\n'));
 const call=result.calls[0];
 assert.equal(call.prepareStatus,200,JSON.stringify(call.prepared));
 assert.equal(call.relayStatus,200,JSON.stringify(call.relayRecords));
 assert.equal(call.networkRequests.length,1);
 assert.equal(call.prompt,call.outboundPrompt);
 assert.equal(call.fields.clientBuild,'V4.156');
 const plan=JSON.parse(call.fields.positionExecutionPlan);
 assert.equal(plan.version,'position-components-v4156');
 assert.equal(JSON.parse(call.fields.originalComponentPlan).partProtocol,plan.version);
 assert.equal(plan.sourceHash,call.fields.targetOriginalHash);
 return {call,plan};
}
function taskText(call,task){
 const marker='REGION_ACTION_V1 '+task.actionLayerId+'：';
 assert.equal(call.prompt.split(marker).length,2,'one actual execution owner per semantic row');
 return call.prompt.split(marker)[1].split(/REGION_ACTION_V1 |各行颜色/)[0];
}
async function send(call,{fields={},files=call.files,transport='relay'}={}){
 const route=createRouteFixture(),body=new FormData();
 for(const[key,value]of Object.entries({...call.fields,...fields,transport,imageCount:String(files.length),relayBaseUrl:'https://fixture.invalid/v1',relayApiKey:'fixture'}))body.append(key,String(value));
 files.forEach(file=>body.append('images',file));
 const response=await route.POST(new Request('https://site.invalid/api/design',{method:'POST',body}));
 return {response,route,body:await response.json()};
}

test('actual page and both transports keep film frame and mesh window colors, shapes and coverage independent at the same upper position',async()=>{
 const {call,plan}=success(await run()),[solid,mesh]=plan.regions;
 assert.deepEqual(plan.regions.map(p=>[p.partId,p.component,p.material,p.mode]),[['frame','overlay-frame','film','independent'],['windows','exposed-textile','mesh','independent']]);
 assert.deepEqual(solid.colors,['橙色','黑色']);assert.deepEqual(mesh.colors,['蓝色']);
 assert.match(solid.shape,/方块/);assert.doesNotMatch(solid.shape,/星形|蓝色/);assert.doesNotMatch(solid.coverage,/低覆盖/);
 assert.equal(solid.base,'planned-color');assert.equal(solid.baseColor,'橙色');
 assert.match(mesh.shape,/星形/);assert.doesNotMatch(mesh.shape,/方块|橙色/);assert.match(mesh.coverage,/小面积|低覆盖/);
 assert.equal(mesh.base,'original');assert.equal(mesh.baseColor,undefined);assert.equal(mesh.craft,'sparse-surface-trace');assert.notEqual(solid.craft,'sparse-surface-trace');
 assert.notEqual(solid.group,mesh.group);
 const solidText=taskText(call,solid),meshText=taskText(call,mesh);
 assert.match(solidText,/橙色\/黑色/);assert.match(solidText,/方块/);assert.doesNotMatch(solidText,/蓝色小星/);
 assert.match(meshText,/蓝色/);assert.match(meshText,/星形/);assert.doesNotMatch(meshText,/橙色|黑色方块/);
 assert.ok(plan.regions.every(p=>!p.geometry&&!('mask'in p)));
 assert.ok(!call.fields.originalPartMap&&!call.fields.partEditMask);assert.equal(call.outbound.has('mask'),false);
 assert.doesNotMatch(call.fields.imageRoles,/MANUAL_PART|PART_CROP/);
 assert.match(call.prompt,/语义子部件.*不是检测结果或像素遮罩/);
 assert.ok(call.prompt.split('\n').filter(line=>line.startsWith('颜色：')).every(line=>!line.includes('色种=')),'explicit semantic-row palettes cannot coexist with another random global palette');
});

test('different material pieces of the same component role keep distinct labels, colors and original-image targets',async()=>{
 const {call,plan}=success(await run([
  {...frame,id:'dark-frame',label:'黑色骨架',note:'本区画一只蓝色蝴蝶，保留原底色'},
  {...frame,id:'light-frame',label:'灰色骨架',material:'synthetic',note:'本区画一个橙色方块，保留原底色'},
  {...textile,note:'局部加一枚紫色小星形'},
 ]));
 assert.deepEqual(plan.regions.map(p=>p.partId),['dark-frame','light-frame','windows']);
 assert.deepEqual(plan.regions.map(p=>p.colors),[['蓝色'],['橙色'],['紫色']]);
 assert.equal(new Set(plan.regions.map(p=>p.actionLayerId)).size,3);
 assert.equal(new Set(plan.regions.map(p=>p.group)).size,3);
 assert.match(taskText(call,plan.regions[0]),/蝴蝶/);assert.doesNotMatch(taskText(call,plan.regions[0]),/橙色方块/);
 assert.match(taskText(call,plan.regions[1]),/方块/);assert.doesNotMatch(taskText(call,plan.regions[1]),/蓝色蝴蝶/);
 assert.match(plan.regions[0].name,/黑色骨架/);assert.match(plan.regions[1].name,/灰色骨架/);
 assert.match(plan.regions[0].scopeHint,/黑色骨架/);assert.match(plan.regions[1].scopeHint,/灰色骨架/);
});

test('role-scoped global text colors only the selected frame and preserves the separately selected visible textile base',async()=>{
 const {plan}=success(await run([{...frame,note:''},{...textile,note:'局部画一枚蓝色小星形'}],{intent:'【构图参考:free】骨架整片使用橙色，露出网面保留原色'}));
 assert.deepEqual(plan.regions[0].colors,['橙色']);
 assert.deepEqual(plan.regions[1].colors,['蓝色']);
 assert.equal(plan.regions[1].base,'original');
 assert.doesNotMatch(plan.regions[1].coverage,/整个获准相容|整片.*填/);
});

test('an explicitly requested film gradient owns its direction, color sequence and technique in both actual transports',async()=>{
 const {call,plan}=success(await run([
  {...frame,note:'骨架整片从前向后由橙色到蓝色渐变，不做旧'},
  {...textile,note:'保留原底色，局部画一枚紫色小星形'},
 ],{surfaces:['logo'],logoTreatment:'recolor',intent:'【构图参考:free】Logo改为绿色'}));
 const [gradient,mesh]=plan.regions;
 assert.equal(gradient.namedTreatment,true);assert.equal(gradient.craft,'transparent-airbrush');
 assert.deepEqual(gradient.colors,['橙色','蓝色']);assert.equal(gradient.baseColor,'橙色');
 assert.match(gradient.shape,/渐变/);assert.match(gradient.shape,/从前向后/);assert.match(gradient.shape,/透明度|厚度|贴合/);
 const actual=taskText(call,gradient);assert.match(actual,/从前向后/);assert.match(actual,/橙色\/蓝色/);assert.match(actual,/transparent-airbrush/);assert.match(actual,/不做旧/);assert.doesNotMatch(actual,/drybrush-patina|绿色/);
 assert.deepEqual(mesh.colors,['紫色']);assert.match(mesh.shape,/小星形/);assert.doesNotMatch(mesh.shape,/渐变|橙色|从前向后/);
 assert.doesNotMatch(taskText(call,mesh),/橙色|渐变/);assert.equal(mesh.craft,'sparse-surface-trace');
});

test('unspecified solid rows share the frozen palette but use distinct default base roles without another color draw',async()=>{
 const {plan}=success(await run([
  {...frame,note:''},
  {id:'main',position:'upper',component:'main-surface',material:'synthetic',note:''},
 ]));
 const [first,second]=plan.regions;
 assert.deepEqual(first.colors,second.colors);assert.ok(first.colors.length>=2);
 assert.equal(first.base,'planned-color');assert.equal(second.base,'planned-color');
 assert.equal(first.baseColor,first.colors[0]);assert.equal(second.baseColor,second.colors[1]);
 assert.notEqual(first.baseColor,second.baseColor);
});

test('whole-mesh filling fails by the specific semantic row while a solid-frame-only request needs no fabricated textile row',async()=>{
 const rejected=await run([{...frame,note:'整片使用橙色'},{...textile,label:'中央网窗',note:'整片用蓝色填满'}]);
 assert.equal(rejected.calls.length,0);assert.equal(rejected.networkRequests.length,0);
 assert.match(rejected.messages.join('\n'),/中央网窗|网面|织物/);assert.match(rejected.messages.join('\n'),/低覆盖|整片|整块/);
 const {call,plan}=success(await run([{...frame,note:'整片使用橙色'}]));
 assert.equal(plan.regions.length,1);assert.equal(plan.regions[0].component,'overlay-frame');
 assert.match(call.prompt,/未选层保留原鞋/);assert.equal(call.outbound.has('mask'),false);
});

test('server recomputation rejects swapped local notes or materials and tampered execution in both transports',async()=>{
 const {call}=success(await run([{...frame,id:'dark',label:'黑色骨架'},{...frame,id:'light',material:'synthetic',label:'灰色骨架',note:'保留原底色，画蓝色蝴蝶'}]));
 const frozen=JSON.parse(call.fields.positionDesignSelection),plan=JSON.parse(call.fields.positionExecutionPlan);
 const notes=structuredClone(frozen);[notes.rows[0].note,notes.rows[1].note]=[notes.rows[1].note,notes.rows[0].note];
 const materials=structuredClone(frozen);[materials.rows[0].material,materials.rows[1].material]=[materials.rows[1].material,materials.rows[0].material];
 const wrongPlan=structuredClone(plan);wrongPlan.regions[0].colors=['绿色'];
 for(const transport of ['prepare-direct','relay'])for(const fields of [{positionDesignSelection:JSON.stringify(notes)},{positionDesignSelection:JSON.stringify(materials)},{positionExecutionPlan:JSON.stringify(wrongPlan)}]){
  const result=await send(call,{transport,fields});assert.equal(result.response.status,400,JSON.stringify(result.body));assert.equal(result.route.outbound.length,0);assert.match(result.body.error,/任务|材质|不一致/);
 }
});

test('source identity and the minimum semantic protocol are checked before either image transport',async()=>{
 const {call}=success(await run());
 for(const transport of ['prepare-direct','relay']){
  const wrongHash=await send(call,{transport,fields:{targetOriginalHash:'f'.repeat(64)}});
  assert.equal(wrongHash.response.status,400);assert.equal(wrongHash.route.outbound.length,0);assert.match(wrongHash.body.error,/原鞋/);
  const oldClient=await send(call,{transport,fields:{clientBuild:'V4.155'}});
  assert.equal(oldClient.response.status,400);assert.equal(oldClient.route.outbound.length,0);assert.match(oldClient.body.error,/V4.156|语义子部件/);
 }
 const files=[...call.files];files[0]=new File(['changed original shoe'],'changed.png',{type:'image/png'});
 const changed=await send(call,{files});assert.equal(changed.response.status,400);assert.equal(changed.route.outbound.length,0);assert.match(changed.body.error,/实际上传原鞋/);
});

test('semantic body rows preserve the existing independent Logo authorization without inheriting its green color',async()=>{
 const {call,plan}=success(await run([frame],{surfaces:['logo'],logoTreatment:'recolor',intent:'【构图参考:free】Logo改为绿色'}));
 assert.equal(plan.regions.length,1);assert.equal(plan.regions[0].component,'overlay-frame');
 assert.deepEqual(plan.regions[0].colors,['橙色','黑色']);assert.doesNotMatch(taskText(call,plan.regions[0]),/绿色/);
 assert.ok(JSON.parse(call.fields.designSurfaceSelection).includes('logo'));
 assert.equal(call.fields.logoTreatment,'recolor');
 assert.ok(JSON.parse(call.fields.originalComponentPlan).bindings.some(b=>b.target==='logo-finish'));
 assert.match(call.prompt,/勾选后非金属原标可改色/);assert.match(call.prompt,/Logo改为绿色/);
 assert.equal(call.outbound.has('mask'),false);
});

test('new semantic rows cannot borrow Logo or pixel-map authority, and old position contracts retain their original protocol',async()=>{
 const rejected=await run([{...frame,component:'logo'}]);
 assert.equal(rejected.calls.length,0);assert.equal(rejected.networkRequests.length,0);
 for(const note of ['鞋舌改成蓝色','Logo改成蝴蝶图案']){
  const invalid=await run([{...frame,note}]);
  assert.equal(invalid.calls.length,0,invalid.messages.join('\n'));assert.equal(invalid.networkRequests.length,0);
  assert.match(invalid.messages.join('\n'),/保护|Logo/);
 }
 for(const numberedRevision of [138,139,155]){
  const r=await run(undefined,{numberedRevision,originalPartMap:changeDesignScope(undefined,'positions',{version:1,flow:'position-materials-v4138',rows:[{position:'upper',material:'leather'}]})});
  assert.equal(r.calls.length,1,r.messages.join('\n'));const c=r.calls[0];assert.equal(c.prepareStatus,200,JSON.stringify(c.prepared));assert.equal(c.relayStatus,200);
  const plan=JSON.parse(c.fields.positionExecutionPlan);assert.equal(plan.version,numberedRevision===138?'position-materials-v4138':'position-materials-v4139');
  assert.ok(plan.regions.every(p=>!p.component&&!p.label&&!p.requirement&&!p.scopeHint));
 }
});
