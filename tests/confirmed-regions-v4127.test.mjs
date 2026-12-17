import {inactiveMaterialLearning} from './helpers/inactive-material-learning.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compileFunction} from 'node:vm';
import ts from 'typescript';
import * as geometry from '../lib/part-mask.ts';
import * as manual from '../lib/manual-shoe-parts.ts';
import * as drawn from '../lib/drawn-selection.ts';
import * as mixed from '../lib/mixed-region-operations.ts';
import * as curation from '../lib/part-candidate-curation.ts';
import * as conflicts from '../lib/part-region-conflicts.ts';
import * as reviewed from '../lib/reviewed-shoe-regions.ts';
import * as visible from '../lib/visible-material-regions.ts';
import {workflow,makeOriginals,modules,createRouteFixture} from './helpers/design-workflow-fixture.mjs';
const source=readFileSync(new URL('../components/smart-shoe-part-picker.tsx',import.meta.url),'utf8');
const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.React}}).outputText;
function editor(){
 const values=[],refs=[],props={source:{file:new File(['fixture'],'original.png'),url:'fixture'},value:undefined,materials:['foam','composite'],hashSource:async()=> 'a'.repeat(64),onChange:v=>props.value=v};let si=0,ri=0;
 const React={Fragment:'fragment',createElement:(type,props,...children)=>({type,props:{...props,children}})};
 const hooks={useState:init=>{const i=si++;if(!(i in values))values[i]=typeof init==='function'?init():init;return[values[i],next=>values[i]=typeof next==='function'?next(values[i]):next];},useRef:init=>refs[ri++]??=( {current:init}),useMemo:fn=>fn(),useEffect:()=>{}};
 const exports={};compileFunction(js,['require','exports','React'])(name=>name==='react'?hooks:name.endsWith('/material-learning-panel')?inactiveMaterialLearning:name.endsWith('/drawn-selection')?drawn:name.endsWith('/mixed-region-operations')?mixed:name.endsWith('/part-candidate-curation')?curation:name.endsWith('/part-region-conflicts')?conflicts:name.endsWith('/reviewed-shoe-regions')?reviewed:name.endsWith('/visible-material-regions')?visible:name.endsWith('/manual-shoe-parts')?manual:name.endsWith('/part-mask')?geometry:{ShoePartClient:class{constructor(){throw Error('Direct drawing must not load segmentation');}}},exports,React);
 const render=()=>{si=0;ri=0;return exports.SmartShoePartPicker(props)};render();values[1]='a'.repeat(64);values[2]={width:40,height:30};values[5]=false;
 const all=(node,fn,out=[])=>{if(Array.isArray(node)){node.forEach(n=>all(n,fn,out));return out;}if(!node||typeof node!=='object')return out;if(fn(node))out.push(node);all(node.props?.children,fn,out);return out;};
 const get=fn=>{const nodes=all(render(),fn);assert.equal(nodes.length,1);return nodes[0].props};
 const field=label=>get(n=>n.props?.['aria-label']===(label==='当前部件类别'?'当前范围类型':label));
 const confirm=()=>get(n=>n.type==='button'&&n.props.children.includes('确认材质并参与设计')).onClick();
 const circle=(x0,y0,x1,y1)=>{get(n=>n.type==='button'&&n.props.children.includes('圈选新区域')).onClick();const c=field('原鞋结构选区操作图'),target={getBoundingClientRect:()=>({left:0,top:0,width:40,height:30}),setPointerCapture:()=>{},hasPointerCapture:()=>false},event=(x,y)=>({button:0,pointerId:1,currentTarget:target,clientX:x,clientY:y});c.onPointerDown(event(x0,y0));for(const[x,y]of[[x1,y0],[x1,y1],[x0,y1]])c.onPointerMove(event(x,y));c.onPointerUp(event(x0,y0));};
 return{props,render,field,confirm,circle};
}
test('actual picker creates a filled pending region, requires its own material/position, and saves three distinct confirmations',()=>{
 const e=editor();e.circle(2,6,15,18);assert.equal(e.props.value.parts.length,1);let p=e.props.value.parts[0];assert.equal(p.selected,false);assert.equal(p.material,'unknown');assert.equal(p.surface,'unconfirmed');assert.ok(geometry.maskArea(p.mask)>100,'lasso fills inside, rather than selecting only a pen stroke');
 e.confirm();assert.equal(e.props.value.parts[0].confirmed,false);e.circle(22,6,35,18);assert.equal(e.props.value.parts.length,1,'pending part cannot swallow another region');
 for(const[surface,material,box]of [['midfoot','leather',null],['heel','film',[26,5,37,15]],['sidewall','foam',[3,22,37,28]]]){
  if(box)e.circle(...box);
  e.field('当前部件类别').onChange({target:{value:surface}});e.field('当前部件材质').onChange({target:{value:material}});e.confirm();
 }
 assert.equal(e.props.value.flow,'drawn-regions-v4127');assert.equal(e.props.value.parts.length,3);assert.equal(new Set(e.props.value.parts.map(p=>p.id)).size,3);
 assert.deepEqual(e.props.value.parts.map(p=>[p.surface,p.material,p.confirmed,p.selected]),[['midfoot','leather',true,true],['heel','film',true,true],['sidewall','foam',true,true]]);
 assert.deepEqual(manual.manualPartSelection(e.props.value).materials,['leather','film','foam']);
});

const rect=(x0,y0,x1,y1)=>geometry.encodePartMask(Uint8Array.from({length:1200},(_,i)=>i%40>=x0&&i%40<x1&&Math.floor(i/40)>=y0&&Math.floor(i/40)<y1?1:0),40,30);
const part=(id,surface,material,mask)=>({id,name:id,kind:'surface',surface,material,selected:true,confirmed:true,points:[],mask});
async function mapFor(parts,originals){return{version:2,flow:'drawn-regions-v4127',sourceHash:await modules.analysisSha256(await originals[0].file.arrayBuffer()),width:40,height:30,viewId:'left_outer',parts};}
test('three individually confirmed materials override coarse inventory and reach frozen DNA, native mask and both image requests',async()=>{
 const originals=makeOriginals(),map=await mapFor([part('upper','midfoot','leather',rect(2,6,15,18)),part('heel','heel','film',rect(26,5,37,15)),part('wall','sidewall','foam',rect(3,22,37,28))],originals);
 const r=await workflow({count:1,originals,originalPartMap:map,materials:['foam','composite'],surfaces:[],uiDefaults:true,automaticDesignMix:false});assert.equal(r.calls.length,1,r.messages.join(';'));const c=r.calls[0];assert.equal(c.prepareStatus,200);assert.equal(c.relayStatus,200);assert.equal(c.fields.clientBuild,'V4.137');assert.equal(c.prompt,c.outboundPrompt);assert.ok(c.prompt.startsWith('LOCKED_RULEBOOK R11'));assert.ok(c.outbound.has('mask'));
 assert.deepEqual(JSON.parse(c.fields.laceMaterialSelections),['leather','film','foam']);assert.deepEqual(JSON.parse(c.fields.partMaterialPlan),map.parts.map(manual.partMaterialAction));
 assert.deepEqual(r.drafts[0].designHypothesis.concreteSurfacePlan.regions.map(p=>p.materialAction.material),['leather','film','foam']);
 assert.equal(c.prompt.split('MANUAL_PARTS_V1').length-1,1);assert.match(c.prompt,/upper：本稿设计.*逐区材质任务/);assert.match(c.prompt,/wall：本稿设计.*非接地中底侧面/);
 for(const transport of ['prepare-direct','relay']){const route=createRouteFixture(),form=new FormData();for(const[k,v]of Object.entries({...c.fields,partMaterialPlan:'[]',transport,imageCount:String(c.files.length),relayBaseUrl:'https://fixture.invalid/v1',relayApiKey:'fixture'}))form.append(k,String(v));c.files.forEach(f=>form.append('images',f));const response=await route.POST(new Request('https://fixture.invalid/api/design',{method:'POST',body:form}));assert.equal(response.status,400);assert.equal(route.outbound.length,0);}
});
test('mesh and leather in the same coarse position retain distinct execution; mesh does not restrict the leather piece',async()=>{
 const originals=makeOriginals(),map=await mapFor([part('leather-zone','midfoot','leather',rect(2,7,17,25)),part('mesh-zone','midfoot','mesh',rect(23,7,38,25))],originals);
 const r=await workflow({count:1,originals,originalPartMap:map,uiDefaults:true,automaticDesignMix:false});assert.equal(r.calls.length,1,r.messages.join(';'));const c=r.calls[0];assert.equal(c.relayStatus,200);const tasks=JSON.parse(c.fields.partMaterialPlan);assert.deepEqual(tasks.map(t=>t.capability),['solid','limited']);assert.match(tasks[1].instruction,/稀疏低覆盖/);assert.doesNotMatch(tasks[0].instruction,/仅.*稀疏低覆盖/);assert.match(c.prompt,/网面低覆盖不限制其他实体片/);
});
test('unconfirmed, mismatched and invalid material regions stop by name before image requests; saved old maps still parse',async()=>{
 const originals=makeOriginals(),base=await mapFor([part('wrong-wall','midfoot','foam',rect(2,7,18,25))],originals);assert.throws(()=>manual.manualPartSelection(base),/wrong-wall.*不匹配/);
 const pending={...base,parts:[{...base.parts[0],surface:'unconfirmed',material:'unknown',confirmed:false,selected:false}]};assert.ok(manual.parseManualPartMap(pending));assert.throws(()=>manual.drawnRegionCount(pending),/先确认/);
 const r=await workflow({count:1,originals,originalPartMap:pending,uiDefaults:true});assert.equal(r.calls.length,0);assert.ok(r.messages.some(m=>m.includes('先确认')));
 const old={...base};delete old.flow;assert.ok(manual.parseManualPartMap(old));assert.throws(()=>manual.drawnRegionCount(old),/逐区确认/);
});
