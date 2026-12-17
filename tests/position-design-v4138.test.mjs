import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {compileFunction} from 'node:vm';import ts from 'typescript';
import {memoryIndexedDb} from './helpers/memory-indexeddb.mjs';
import {workflow,createRouteFixture} from './helpers/design-workflow-fixture.mjs';
import {changeDesignScope,designScopeChoice,activeManualPartMap,freezePositionSelection,designInputCount,positionPlanRequestFields} from '../lib/position-design.ts';
import {writeWorkspace,readWorkspace,forgetWorkspaceWriter} from '../lib/workspace-storage.ts';
import * as positionModule from '../lib/position-design.ts';
import * as semanticModule from '../lib/semantic-shoe-components.ts';
import {PART_MATERIALS} from '../lib/manual-shoe-parts.ts';
const rows=[{position:'upper',material:'leather'},{position:'sidewall',material:'foam'}];
const settings=(r=rows)=>({version:1,flow:'position-materials-v4138',rows:r});
async function run(options={}){return workflow({count:3,seed:184,originalPartMap:changeDesignScope(undefined,'positions',settings(options.rows||rows)),materials:[],surfaces:[],uiDefaults:true,automaticDesignMix:false,...options});}
async function send(c,patch,transport){const route=createRouteFixture(),body=new FormData();for(const[k,v]of Object.entries({...c.fields,...patch,transport,imageCount:String(c.files.length),relayBaseUrl:'https://fixture.invalid/v1',relayApiKey:'fixture'}))body.append(k,String(v));for(const f of c.files)body.append('images',f);return {route,response:await route.POST(new Request('https://fixture.invalid/api/design',{method:'POST',body}))};}
test('user-selected positions and each material generate through both transports without a drawn region, model segmenter or mask',async()=>{
 const r=await run();assert.equal(r.calls.length,3,r.messages.join(';'));
 for(const c of r.calls){assert.equal(c.prepareStatus,200);assert.equal(c.relayStatus,200);assert.equal(c.prompt,c.outboundPrompt);assert.match(c.prompt,/^LOCKED_RULEBOOK R12/);assert.equal(c.fields.clientBuild,'V4.138');assert.equal(c.fields.originalPartMap,undefined);assert.equal(c.fields.partEditMask,undefined);assert.equal(c.outbound.has('mask'),false);assert.ok(!JSON.parse(c.fields.imageRoles).includes('TARGET_PART_MAP'));assert.equal(c.networkRequests.length,1);assert.ok(c.fields.styleDirective.length<=5900);
  const selection=JSON.parse(c.fields.positionDesignSelection),p=JSON.parse(c.fields.positionExecutionPlan);assert.match(selection.sourceHash,/^[a-f0-9]{64}$/);assert.deepEqual(selection.rows,rows);assert.equal(p.version,'position-materials-v4138');assert.equal(p.regions.length,2);
  for(const row of p.regions){assert.equal(row.geometry,undefined);assert.equal(row.base,'planned-color');assert.ok(row.baseColor);assert.match(row.coverage,/完整填充底色/);assert.equal(c.prompt.split('REGION_ACTION_V1 '+row.actionLayerId+'：').length,2);assert.match(row.shape,/原图/);}
  assert.match(c.prompt,/位置名称不是精确遮罩/);assert.doesNotMatch(c.prompt,/SIDEWALL_EXECUTION_V1|MANUAL_PARTS_V1/);
 }
});
test('all four selectable positions have separate actual tasks and confirmed material bindings',async()=>{
 const r=await run({count:1,rows:[{position:'toe',material:'synthetic'},{position:'upper',material:'film'},{position:'heel',material:'woven'},{position:'sidewall',material:'rubber'}]});assert.equal(r.calls.length,1,r.messages.join(';'));
 const p=JSON.parse(r.calls[0].fields.positionExecutionPlan);assert.deepEqual(p.regions.map(p=>p.partId),['toe','upper','heel','sidewall']);assert.deepEqual(p.regions.map(p=>p.material),['synthetic','film','woven','rubber']);assert.ok(p.regions.every(p=>p.baseColor&&p.shape&&p.layerIds.length));
});
test('an explicit independent Logo-only action does not require inventing a body position in the new mode',async()=>{
 const r=await run({count:1,rows:[],surfaces:['logo'],intent:'只改Logo，Logo渐变'});assert.equal(r.calls.length,1,r.messages.join(';'));const c=r.calls[0];assert.equal(c.prepareStatus,200);assert.equal(c.relayStatus,200);assert.equal(c.fields.positionDesignSelection,undefined);assert.equal(c.fields.originalPartMap,undefined);assert.deepEqual(JSON.parse(c.fields.designSurfaceSelection),['logo']);
});
test('composite positions stay conditional on real solid layers and automatic batch mixing keeps position and independent Logo permissions',async()=>{
 const mixed=await run({count:1,rows:[{position:'upper',material:'composite'},{position:'sidewall',material:'rubber'}]});assert.equal(mixed.calls.length,1,mixed.messages.join(';'));const p=JSON.parse(mixed.calls[0].fields.positionExecutionPlan).regions;assert.equal(p[0].base,'conditional');assert.match(p[0].coverage,/网层局部低覆盖、未知层原样/);
 const batch=await run({count:5,automaticDesignMix:true,generationKind:'batch',surfaces:['logo']});assert.equal(batch.calls.length,5,batch.messages.join(';'));for(const c of batch.calls){assert.equal(c.prepareStatus,200);assert.equal(c.relayStatus,200);assert.equal(JSON.parse(c.fields.positionExecutionPlan).regions.length,2);assert.equal(c.fields.partEditMask,undefined);assert.equal(c.outbound.has('mask'),false);assert.equal(c.networkRequests.length,1);}
});
test('suede selected by position remains local, supports small motifs, and never restricts the selected foam wall fill',async()=>{
 const r=await run({rows:[{position:'upper',material:'suede'},{position:'sidewall',material:'foam'}],count:5});assert.equal(r.calls.length,5,r.messages.join(';'));
 for(const c of r.calls){const p=JSON.parse(c.fields.positionExecutionPlan).regions;assert.equal(p[0].base,'original');assert.equal(p[0].craft,'sparse-surface-trace');assert.match(p[0].coverage,/小面积低覆盖/);assert.equal(p[1].base,'planned-color');assert.match(p[1].coverage,/完整填充底色/);assert.equal(c.prepareStatus,200);assert.equal(c.relayStatus,200);}
});
test('missing material, incompatible material and an explicit whole-suede fill fail before any image request without falling back to a saved drawing',async()=>{
 for(const options of [{rows:[{position:'upper',material:'unknown'}]},{rows:[{position:'sidewall',material:'leather'}]},{rows:[{position:'upper',material:'suede'}],intent:'主要鞋面整片改色'}]){const r=await run({...options,count:1});assert.equal(r.calls.length,0);assert.ok(r.messages.some(s=>/材质|低覆盖/.test(s)),r.messages.join(';'));}
});
test('a changed position, task, source or hidden drawing cannot bypass either position transport validation',async()=>{
 const r=await run({count:1}),c=r.calls[0],s=JSON.parse(c.fields.positionDesignSelection),p=JSON.parse(c.fields.positionExecutionPlan);
 const changed=structuredClone(p);changed.regions.pop();const wrongSource=structuredClone(s);wrongSource.sourceHash='a'.repeat(64);
 for(const transport of ['prepare-direct','relay'])for(const patch of [{positionExecutionPlan:JSON.stringify(changed)},{positionExecutionPlan:'null'},{positionDesignSelection:JSON.stringify(wrongSource)},{originalPartMap:'{}'},{partEditMask:'data:image/png;base64,AA=='},{designSurfaceSelection:JSON.stringify(['midfoot'])}]){const {route,response}=await send(c,patch,transport);assert.equal(response.status,400);assert.equal(route.outbound.length,0);}
});
test('switching and clearing a mode preserves the other mode; structured workspace save and reload preserve both settings',async()=>{
 const drawn={version:2,flow:'drawn-regions-v4127',sourceHash:'b'.repeat(64),parts:[]};let value=changeDesignScope(drawn,'positions',settings());assert.equal(activeManualPartMap(value),undefined);assert.equal(designInputCount(value),2);value=changeDesignScope(value,'drawn');assert.deepEqual(activeManualPartMap(value),drawn);assert.deepEqual(designScopeChoice(value).positions,settings());const cleared=changeDesignScope(value,'drawn',undefined);assert.equal(activeManualPartMap(cleared),undefined);assert.deepEqual(designScopeChoice(cleared).positions,settings());
 const old=globalThis.indexedDB;globalThis.indexedDB=memoryIndexedDb();const account='position-scope-fixture';try{const workspace={version:3,savedAt:new Date().toISOString(),drafts:[],uploads:[],selectedMaterials:[],originalPartMap:value};await writeWorkspace(account,workspace);const loaded=await readWorkspace(account);assert.deepEqual(loaded.originalPartMap,value);assert.equal(designInputCount(changeDesignScope(loaded.originalPartMap,'positions')),2);}finally{forgetWorkspaceWriter(account);globalThis.indexedDB=old;}
});
test('saved position drafts send their frozen selection and task after current settings change',async()=>{
 const r=await run({count:1}),c=r.calls[0],draft=structuredClone(r.drafts[0]);const frozen=positionPlanRequestFields(draft);assert.equal(frozen.positionDesignSelection,c.fields.positionDesignSelection);assert.equal(frozen.positionExecutionPlan,c.fields.positionExecutionPlan);freezePositionSelection(settings([{position:'heel',material:'film'}]));assert.deepEqual(positionPlanRequestFields(draft),frozen);
 for(const transport of ['prepare-direct','relay']){const {response}=await send(c,{...frozen,masterRequestKind:'saved-retry'},transport);assert.equal(response.status,200);}
});
const pickerSource=readFileSync(new URL('../components/position-material-picker.tsx',import.meta.url),'utf8');
const pickerCode=ts.transpileModule(pickerSource,{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022}}).outputText;
const jsx=(type,props)=>({type,props});
const pickerExports={};
const pickerModules={'react/jsx-runtime':{jsx,jsxs:jsx,Fragment:'fragment'},'../lib/position-design':positionModule,'../lib/manual-shoe-parts':{PART_MATERIALS},'../lib/semantic-shoe-components':semanticModule};
compileFunction(pickerCode,['exports','require'])(pickerExports,name=>pickerModules[name]);
function walkPicker(value,all=[]){
 if(Array.isArray(value))value.forEach(child=>walkPicker(child,all));
 else if(value&&typeof value==='object'){
  if(value.type)all.push(value);
  walkPicker(value.props?.children,all);
 }
 return all;
}
function mountPositionPicker(initial){
 let value=initial,writes=0;
 const tree=()=>walkPicker(pickerExports.PositionMaterialPicker({value,onChange:next=>{value=next;writes++;}}));
 const material=position=>tree().find(node=>node.type==='select'&&node.props['aria-label']===positionModule.POSITION_DESIGN_AREAS[position].name+'材质');
 return {tree,material,get value(){return value;},get writes(){return writes;}};
}

test('the actual picker callbacks choose per-position material without importing segmentation and preserve choice on rerender',()=>{
 assert.doesNotMatch(pickerSource,/shoe-part-model|shoe-part-client|onnx|canvas/);
 const picker=mountPositionPicker(changeDesignScope(undefined,'positions'));
 picker.tree().find(node=>node.type==='button'&&node.props.children==='按大位置设计（旧）').props.onClick();
 picker.tree().find(node=>node.type==='input').props.onChange({target:{checked:true}});
 picker.material('upper').props.onChange({target:{value:'suede'}});
 assert.deepEqual(designScopeChoice(picker.value).positions.rows,[{position:'upper',material:'suede'}]);
});

test('the actual position menus offer exactly the materials accepted for each of the four positions',()=>{
 const positions=Object.keys(positionModule.POSITION_DESIGN_AREAS);
 const picker=mountPositionPicker(changeDesignScope(undefined,'positions',settings(positions.map(position=>({position,material:'unknown'})))));
 for(const position of positions){
  const offered=walkPicker(picker.material(position)).filter(node=>node.type==='option'&&!node.props.disabled&&node.props.value!=='unknown').map(node=>node.props.value);
  const accepted=Object.keys(PART_MATERIALS).filter(material=>{
   try{freezePositionSelection(settings([{position,material}]));return true;}catch{return false;}
  });
  assert.deepEqual(offered,accepted,position);
  if(position==='sidewall')assert.deepEqual(offered,['rubber','foam']);
  else assert.ok(!offered.includes('foam'));
 }
});

test('saved incompatible materials remain visible until the user explicitly replaces them',()=>{
 const oldDrawing={version:2,flow:'drawn-regions-v4127',sourceHash:'b'.repeat(64),parts:[]};
 const initial=changeDesignScope(oldDrawing,'positions',settings([{position:'sidewall',material:'leather'},{position:'heel',material:'foam'}]));
 const picker=mountPositionPicker(initial);
 assert.equal(picker.material('sidewall').props.value,'leather');
 assert.equal(picker.material('sidewall').props['aria-invalid'],true);
 assert.equal(walkPicker(picker.material('sidewall')).find(node=>node.type==='option'&&node.props.value==='leather').props.disabled,true);
 assert.equal(picker.material('heel').props.value,'foam');
 assert.deepEqual(picker.value,initial);
 assert.equal(picker.writes,0);
 const issue=position=>picker.tree().find(node=>node.props.id==='position-material-issue-'+position).props.children;
 assert.match(issue('sidewall'),/中底泡棉或非接地橡胶.*皮革嵌片.*独立圈选/);
 assert.match(issue('heel'),/独立后跟.*中底泡棉只适用于非接地中底侧面/);
 assert.throws(()=>designInputCount(picker.value),/皮革嵌片.*独立圈选/);
 picker.material('sidewall').props.onChange({target:{value:'leather'}});
 assert.equal(picker.writes,0);
 picker.material('sidewall').props.onChange({target:{value:'rubber'}});
 picker.material('heel').props.onChange({target:{value:'leather'}});
 assert.equal(designInputCount(picker.value),2);
 assert.equal(picker.tree().filter(node=>node.props.role==='alert').length,0);
 assert.deepEqual(designScopeChoice(picker.value).drawn,oldDrawing);
});
