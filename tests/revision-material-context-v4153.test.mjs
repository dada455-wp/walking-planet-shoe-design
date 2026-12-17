import test from 'node:test';
import assert from 'node:assert/strict';
import {modules,createRouteFixture,makeOriginals} from './helpers/design-workflow-fixture.mjs';

const originals=makeOriginals();
const outerHash=await modules.analysisSha256(await originals[0].file.arrayBuffer());
const draft={originalPartMap:{version:2,flow:'drawn-regions-v4127',viewId:'left_outer',sourceHash:outerHash,width:40,height:30,parts:[
  {id:'suede-panel',regionLabel:'1',name:'前掌绒片',surface:'forefoot',material:'suede',kind:'surface',selected:true,confirmed:true,points:[],designNote:'旧要求整片蓝色，不应重放'},
  {id:'film-panel',regionLabel:'2',name:'中腰覆件',surface:'midfoot',material:'film',kind:'surface',selected:true,confirmed:true,points:[]},
  {id:'heel-panel',regionLabel:'3',name:'后跟皮片',surface:'heel',material:'leather',kind:'surface',selected:false,confirmed:true,points:[]},
  {id:'mesh-panel',regionLabel:'4',name:'中腰网片',surface:'midfoot',material:'mesh',kind:'surface',selected:false,confirmed:true,points:[]},
]},laceMaterialSelections:['suede','film','leather','mesh'],styleDirective:'旧全鞋蓝黄配色',designHypothesis:{concreteSurfacePlan:{partExecution:{old:'do not replay'}}}};

async function request(instruction,{transport='prepare-direct',source=draft,target='left_outer',build='V4.153',mutate,metadataOnly=false}={}){
  const plan=modules.planDesignImages('modify',originals,new File(['current master'],'master.png'),new File(['current target'],'current.png'),target,['pair_45','pair_top','pair_heels'].includes(target)?new File(['current inner'],'inner.png'):undefined);
  const targetOriginal=originals.find(p=>p.viewId===target).file;
  const fields={...plan.fields,mode:'modify',targetView:target,clientBuild:build,instruction:modules.buildRevisionInstruction(instruction),transport,imageCount:String(plan.files.length),innerDesignMode:'mirror_outer',relayBaseUrl:'https://fixture.invalid/v1',relayApiKey:'fixture',...build==='V4.153'?{revisionIntent:instruction,...modules.revisionMaterialRequestFields(source,target,await modules.analysisSha256(await targetOriginal.arrayBuffer()),outerHash)}:{}};
  if(mutate)mutate(fields);
  const body=new FormData();Object.entries(fields).forEach(([k,v])=>body.append(k,v));
  if(!metadataOnly)plan.files.forEach(file=>body.append('images',file));
  return new Request('https://site.test/api/design',{method:'POST',body});
}
async function run(instruction,options){const route=createRouteFixture();const response=await route.POST(await request(instruction,options));const result=options?.transport==='relay'&&response.status===200?(await response.text(),undefined):await response.json();return {route,response,result,prompt:result?.prompt||route.outbound.at(-1)?.prompt};}

for(const transport of ['prepare-direct','relay']){
  test(`${transport}: named suede broad recolour is rejected before an image request`,async()=>{
    for(const text of ['把麂皮鞋面整片改成红色','第1区整片改成红色','前掌整块喷色','整鞋改成红色']){
      const {response,result,route}=await run(text,{transport});assert.equal(response.status,400);assert.match(result.error,/麂皮.*低覆盖/);assert.equal(route.outbound.length,0);
    }
  });
  test(`${transport}: compatible overlay edit preserves the named scope and does not replay frozen design`,async()=>{
    const {response,prompt,route}=await run('第2区塑料覆件整片改成红色，其他设计保持',{transport});
    assert.equal(response.status,200);assert.match(prompt,/REVISION_MATERIAL_PERMISSIONS_V1/);assert.match(prompt,/麂皮／反绒：不能大范围改色或整体换色/);assert.match(prompt,/CURRENT_TARGET 的所有未点名成功设计保持/);assert.match(prompt,/每种材料|一种材料的限制/);assert.doesNotMatch(prompt,/旧全鞋蓝黄配色|旧要求整片蓝色|do not replay|TARGET_PART_MAP|PART_EXECUTION/);assert.equal(route.outbound.length,transport==='relay'?1:0);
  });
  test(`${transport}: an explicitly named new region may exceed initial selection while retaining its material limit`,async()=>{
    const legal=await run('第3区后跟皮片增加绿色小符号',{transport});assert.equal(legal.response.status,200);assert.match(legal.prompt,/新范围可以超出初始选区/);assert.match(legal.prompt,/3\/后跟皮片\/heel\/leather\/surface\/原未选/);
    const illegal=await run('第4区整片改成绿色',{transport});assert.equal(illegal.response.status,400);assert.match(illegal.result.error,/开放网面.*低覆盖/);assert.equal(illegal.route.outbound.length,0);
  });
  test(`${transport}: local suede motifs and original colour restoration remain available`,async()=>{
    for(const text of ['第1区增加一个轮廓清楚的红色小符号','把麂皮整片恢复原鞋原色','不要把麂皮整片改色，只在第2区塑料上增加小符号'])assert.equal((await run(text,{transport})).response.status,200,text);
  });
  test(`${transport}: frozen material identity cannot be overwritten by wording`,async()=>{
    const {response,result,route}=await run('把第1区皮革整片改红',{transport});assert.equal(response.status,400);assert.match(result.error,/已记录为麂皮.*材质不一致/);assert.equal(route.outbound.length,0);
  });
  test(`${transport}: legacy draft with no new metadata still has a factual fallback without replanning`,async()=>{
    const {response,prompt}=await run('鞋头增加小符号，其他保持当前设计',{transport,source:{}});assert.equal(response.status,200);assert.match(prompt,/无逐部件记录/);assert.match(prompt,/材料未知或无法在原图确认时不猜造/);assert.match(prompt,/REVISION_MATERIAL_PERMISSIONS_V1/);
  });
  test(`${transport}: source mismatch and corrupt context fail before image generation`,async()=>{
    for(const mutate of [fields=>{delete fields.revisionMaterialContext;},fields=>{const c=JSON.parse(fields.revisionMaterialContext);c.targetOriginalHash='0'.repeat(64);fields.revisionMaterialContext=JSON.stringify(c);},fields=>{const c=JSON.parse(fields.revisionMaterialContext);c.facts[0].material='paint-everything';fields.revisionMaterialContext=JSON.stringify(c);}]){
      const {response,route}=await run('鞋头增加小符号',{transport,mutate});assert.equal(response.status,400);assert.equal(route.outbound.length,0);
    }
  });
  test(`${transport}: other views do not treat outer part coordinates or material labels as their own`,async()=>{
    const {response,prompt}=await run('按当前设计修正内侧鞋头符号的位置',{transport,target:'pair_45'});assert.equal(response.status,200);assert.match(prompt,/不直接套用左外侧的编号或材料/);assert.match(prompt,/DESIGN_LEFT_INNER/);assert.match(prompt,/Every unmentioned pixel/);
  });
  test(`${transport}: added holes require their own bound support while existing-hole route repair remains available`,async()=>{
    const supported={...draft,laceAttachment:{originalMethod:{targetOriginalHash:outerHash,supportMaterial:'leather'}}};
    assert.equal((await run('在原鞋眼邻近皮革补强片新增两个孔',{transport,source:supported})).response.status,200);
    for(const source of [draft,{...supported,laceAttachment:{originalMethod:{targetOriginalHash:'0'.repeat(64),supportMaterial:'leather'}}}]){
      const result=await run('新增两个固定孔',{transport,source});assert.equal(result.response.status,400);assert.match(result.result.error,/独立皮革.*固定支撑事实/);assert.match(result.result.error,/可在返修框补充实际情况/);assert.equal(result.route.outbound.length,0);
    }
    assert.equal((await run('保持现有孔和固定点，只修正外层鞋带走线',{transport,source:{}})).response.status,200);
    const mesh=await run('在网面新增两个孔',{transport,source:supported});assert.equal(mesh.response.status,400);assert.match(mesh.result.error,/不能新增穿透孔/);
    for(const text of ['原鞋眼旁既有补强片是皮革，新增两孔','在原鞋眼邻近已确认的合成革补强片新增两个固定孔'])assert.equal((await run(text,{transport,source:{}})).response.status,200,text);
    for(const text of ['这双鞋是皮革的，新增两孔','原鞋眼旁既有补强片是网布，新增两孔','原鞋眼旁既有补强片不是皮革，新增两孔']){
      const rejected=await run(text,{transport,source:{}});assert.equal(rejected.response.status,400,text);assert.equal(rejected.route.outbound.length,0);
    }
  });
}

test('direct preflight without image bytes still rejects named incompatible material and accepts factual legacy repair',async()=>{
  assert.equal((await run('麂皮整片改红',{metadataOnly:true,source:{}})).response.status,400);
  assert.equal((await run('鞋头增加小符号',{metadataOnly:true,source:{}})).response.status,200);
});
test('frozen pre-153 request retains its original prompt route',async()=>{
  const {response,prompt}=await run('鞋头增加小符号',{build:'V4.122'});assert.equal(response.status,200);assert.match(prompt,/LOCKED_RULEBOOK R4/);assert.doesNotMatch(prompt,/REVISION_FACTS_V1|REVISION_MATERIAL_PERMISSIONS_V1/);
});
test('material facts bind to this saved original and never include old creative data or masks',()=>{
  assert.throws(()=>modules.revisionMaterialRequestFields(draft,'left_outer',outerHash,'0'.repeat(64)),/冻结原鞋不一致/);
  const fields=modules.revisionMaterialRequestFields(draft,'left_outer',outerHash,outerHash);assert.doesNotMatch(fields.revisionMaterialContext,/designNote|points|mask|styleDirective|partExecution|旧要求/);
});
test('position material facts constrain the named region without opening every region with the same material',async()=>{
  const source={positionSelection:{version:1,flow:'position-materials-v4138',sourceHash:outerHash,rows:[{position:'upper',material:'suede'},{position:'sidewall',material:'rubber'}]}};
  assert.equal((await run('前掌整片改红',{source})).response.status,400);
  assert.equal((await run('中底橡胶侧墙整片改红，主要鞋面保持',{source})).response.status,200);
});
test('new revision rebuilds the bounded raw instruction without truncating its final preservation rules',async()=>{
  const text='鞋头添加小符号。'+'保留其余设计。'.repeat(130);
  const accepted=await run(text,{source:{}});assert.equal(accepted.response.status,200);assert.match(accepted.prompt,/若原图细节无法辨认，不得猜造/);
  const rejected=await run('鞋头'.repeat(601),{source:{}});assert.equal(rejected.response.status,400);assert.match(rejected.result.error,/1200/);assert.equal(rejected.route.outbound.length,0);
});
