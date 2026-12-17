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
import * as confirmedRegions from '../lib/confirmed-shoe-regions-store.ts';
import * as visible from '../lib/visible-material-regions.ts';
import {workflow} from './helpers/design-workflow-fixture.mjs';

const warning='可能合并围条或接地底部，请按真实分界拆分或修边';
const width=80,height=60,hash='a'.repeat(64);
const rect=(x,y,w,h)=>geometry.encodePartMask(Uint8Array.from({length:width*height},(_,i)=>i%width>=x&&i%width<x+w&&Math.floor(i/width)>=y&&Math.floor(i/width)<y+h?1:0),width,height);
const part=(patch={})=>({id:'macro_1',name:'底部混合候选',kind:'surface',surface:'sidewall',material:'foam',selected:false,confirmed:false,candidate:true,points:[],mask:rect(5,10,60,35),regionLabel:'1',boundaryWarning:warning,...patch});
const map=parts=>({version:2,flow:'drawn-regions-v4127',sourceHash:hash,width,height,viewId:'left_outer',parts});
const text=node=>Array.isArray(node)?node.map(text).join(''):node&&typeof node==='object'?text(node.props?.children):node==null||typeof node==='boolean'?'':String(node);
function findAll(node,predicate,out=[]){
  if(Array.isArray(node))node.forEach(child=>findAll(child,predicate,out));
  else if(node&&typeof node==='object'){if(predicate(node))out.push(node);findAll(node.props?.children,predicate,out);}
  return out;
}
const source=readFileSync(new URL('../components/smart-shoe-part-picker.tsx',import.meta.url),'utf8');
const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.React}}).outputText;

// Exercise the real picker callbacks with deterministic, already returned model masks.
function editor(initial,{macro=[],predict=[],photoWidth=width,photoHeight=height,photoHash=hash}={}){
  const values=[],refs=[],props={source:{file:new File(['fixture'],'shoe.png'),url:'fixture'},value:initial,hashSource:async()=>photoHash,onChange:value=>{props.value=value;}};
  let stateIndex=0,refIndex=0;
  const React={Fragment:'fragment',createElement:(type,props,...children)=>({type,props:{...props,children}})};
  const hooks={
    useState:init=>{const i=stateIndex++;if(!(i in values))values[i]=typeof init==='function'?init():init;return[values[i],next=>{values[i]=typeof next==='function'?next(values[i]):next;}];},
    useRef:init=>refs[refIndex++]??={current:init},useMemo:fn=>fn(),useEffect:()=>{},
  };
  const modules={react:hooks,'./joint-shoe-analysis-coordinator':{JointShoeAnalysisCoordinator:()=>null},'./material-learning-panel':inactiveMaterialLearning,'../lib/drawn-selection':drawn,'../lib/mixed-region-operations':mixed,'../lib/manual-shoe-parts':manual,'../lib/part-mask':geometry,'../lib/part-candidate-curation':curation,'../lib/part-region-conflicts':conflicts,'../lib/reviewed-shoe-regions':reviewed,'../lib/confirmed-shoe-regions-store':confirmedRegions,'../lib/visible-material-regions':visible,'../lib/shoe-part-client':{ShoePartClient:class{async init(){return{width,height};}async automatic(){return macro;}async predict(){return predict;}close(){}}}};
  const exports={};
  compileFunction(js,['require','exports','React'])(name=>{assert.ok(modules[name],name);return modules[name];},exports,React);
  const render=()=>{stateIndex=0;refIndex=0;return exports.SmartShoePartPicker(props);};
  render();values[1]=photoHash;values[2]={width:photoWidth,height:photoHeight};values[5]=false;
  const one=predicate=>{const nodes=findAll(render(),predicate);assert.equal(nodes.length,1);return nodes[0].props;};
  const field=label=>one(node=>node.props?.['aria-label']===label);
  const button=label=>one(node=>node.type==='button'&&text(node)===label);
  function stroke(points){
    const target={getBoundingClientRect:()=>({left:0,top:0,width,height}),setPointerCapture:()=>{},hasPointerCapture:()=>true,releasePointerCapture:()=>{}};
    const event=([x,y])=>({currentTarget:target,clientX:x,clientY:y,button:0,pointerId:1});
    field('原鞋结构选区操作图').onPointerDown(event(points[0]));
    for(const point of points.slice(1))field('原鞋结构选区操作图').onPointerMove(event(point));
    field('原鞋结构选区操作图').onPointerUp(event(points.at(-1)));
  }
  const inspect=label=>one(node=>node.type==='button'&&text(node).startsWith(label+'. ')).onClick();
  return{props,field,button,stroke,inspect,nodes:predicate=>findAll(render(),predicate),text:()=>text(render()),settle:()=>new Promise(resolve=>setImmediate(resolve))};
}

test('boundary warnings survive saving and reject invalid metadata without altering legacy maps',()=>{
  const current=map([part()]);
  assert.ok(manual.parseManualPartMap(current));
  assert.equal(manual.parseManualPartMap(JSON.parse(JSON.stringify(current))).parts[0].boundaryWarning,warning);
  for(const value of ['',123,'x'.repeat(161),'bad\nwarning'])assert.equal(manual.parseManualPartMap(map([part({boundaryWarning:value})])),undefined);
  const legacy=structuredClone(current);delete legacy.parts[0].boundaryWarning;
  assert.ok(manual.parseManualPartMap(legacy));
});

test('a material or confirmation flag cannot authorize an unresolved mixed boundary',()=>{
  const selected=part({selected:true,confirmed:true,candidate:false});
  assert.throws(()=>manual.partMaterialAction(selected),/先拆分或修边/);
  assert.throws(()=>manual.manualPartSelection(map([selected])),/先拆分或修边/);
  assert.throws(()=>manual.manualPartMaterialScope(map([selected])),/先拆分或修边/);
  const legacy=map([selected]);delete legacy.flow;
  assert.throws(()=>manual.manualPartSelection(legacy),/先拆分或修边/);
});

test('the actual automatic picker retains the model warning and waits for boundary correction before asking for material',async()=>{
  const e=editor(undefined,{macro:[{mask:rect(5,10,60,35),score:.94,hint:'底部边界候选',boundaryWarning:warning}]});
  e.button('从原图提取部件').onClick();await e.settle();
  assert.equal(e.props.value.parts[0].boundaryWarning,warning);
  assert.ok(!e.props.value.parts[0].selected&&!e.props.value.parts[0].confirmed);
  e.field('选择候选范围 1').onClick();assert.match(e.text(),/范围待修正/);
  assert.equal(e.nodes(n=>n.props?.['aria-label']==='当前部件材质').length,0);
  assert.equal(e.nodes(n=>n.type==='button'&&text(n)==='确认材质并参与设计').length,0);
  assert.ok(e.button('修正边界'));assert.ok(e.button('锁定并保留原样'));
  assert.equal(e.props.value.parts[0].boundaryWarning,warning);
  assert.equal(e.props.value.parts[0].selected,false);
  assert.match(e.text(),/先拆分或修边/);
});

test('a warned region may be kept original without becoming design permission',()=>{
  const e=editor(map([part()]));e.field('选择候选范围 1').onClick();
  e.button('锁定并保留原样').onClick();
  assert.equal(e.props.value.parts[0].boundaryWarning,warning);
  assert.equal(e.props.value.parts[0].selected,false);
  assert.equal(e.props.value.parts[0].confirmed,true);
  assert.deepEqual(manual.manualPartSelection(e.props.value).surfaces,[]);
});

test('explicit conflict subtraction clears only the revised warning and remains fully undoable',()=>{
  const original=part(),otherPart=part({id:'rubber',name:'已确认橡胶侧墙',material:'rubber',regionLabel:'2',mask:rect(5,35,60,10),candidate:false,confirmed:true,selected:true});
  delete otherPart.boundaryWarning;
  const initial=map([original,otherPart]),e=editor(initial);
  e.button('修边与高级设置').onClick();e.field('选择候选范围 1').onClick();e.button('从本区减去重叠范围').onClick();
  const revised=e.props.value.parts[0];
  assert.equal(revised.boundaryWarning,undefined);assert.equal(revised.confirmed,false);assert.equal(revised.selected,false);
  assert.equal(geometry.maskArea(revised.mask),geometry.maskArea(original.mask)-geometry.maskArea(otherPart.mask));
  assert.deepEqual(e.props.value.parts[1],otherPart);
  e.button('范围已核对，继续选材质').onClick();
  e.button('确认材质并参与设计').onClick();assert.equal(e.props.value.parts[0].selected,true);
  e.button('撤销').onClick();e.button('撤销').onClick();assert.deepEqual(e.props.value,initial);
});

test('brush operations clear warnings only when actual geometry changes and withdraw old permission',()=>{
  const original=part(),e=editor(map([original]));e.field('选择候选范围 1').onClick();
  e.button('修边与高级设置').onClick();e.button('画笔减选').onClick();
  e.stroke([[79,0]]);assert.equal(e.props.value.parts[0].boundaryWarning,warning);
  e.stroke([[30,20]]);
  assert.equal(e.props.value.parts[0].boundaryWarning,undefined);
  assert.equal(e.props.value.parts[0].selected,false);assert.equal(e.props.value.parts[0].confirmed,false);
  assert.ok(geometry.maskArea(e.props.value.parts[0].mask)<geometry.maskArea(original.mask));
  e.button('撤销').onClick();assert.equal(e.props.value.parts[0].boundaryWarning,warning);
});

test('a real material split clears the parent warning only on new unconfirmed child geometries',()=>{
  const e=editor(map([part()]));e.field('选择候选范围 1').onClick();
  e.button('这里有多种材质').onClick();assert.equal(e.props.value.parts[0].boundaryWarning,warning);e.button('沿交界画线').onClick();
  e.stroke([[35,0],[35,59]]);
  assert.equal(e.props.value.parts.length,2);
  assert.ok(e.props.value.parts.every(p=>!p.boundaryWarning&&!p.confirmed&&!p.selected&&p.material==='unknown'));
  assert.deepEqual(e.props.value.parts.map(p=>p.regionLabel),['1A','1B']);
  e.button('撤销').onClick();assert.equal(e.props.value.parts[0].boundaryWarning,warning);
});

const cleanPart = patch => {
  const value = part(patch);
  delete value.boundaryWarning;
  return value;
};

test('a known lock is removed before the material panel and automatic clipping keeps the unresolved boundary warning',()=>{
  const lock=cleanPart({id:'outsole',kind:'outsole',candidate:false,confirmed:true,regionLabel:'2',mask:rect(5,35,60,10)});
  const initial=map([part(),lock]),e=editor(initial);
  e.field('选择候选范围 1').onClick();
  assert.equal(conflicts.partMaskIntersectionArea(e.props.value.parts[0].mask,lock.mask),0);
  assert.equal(e.props.value.parts[0].boundaryWarning,warning);
  assert.equal(e.nodes(n=>n.props?.['aria-label']==='当前部件材质').length,0);assert.equal(e.props.value.parts[0].selected,false);
  assert.equal(e.nodes(n=>n.type==='button'&&text(n)==='范围已核对，继续选材质').length,0);
  e.inspect('2');assert.match(e.text(),/已锁定保留/);
  assert.equal(e.nodes(n=>n.props?.['aria-label']==='当前部件材质').length,0);
  assert.equal(e.nodes(n=>n.type==='button'&&text(n)==='这里有多种材质').length,0);
});

test('automatic boundary confirmation is temporary, leaves permission untouched and expires on a pixel edit',()=>{
  const initial=map([cleanPart({material:'unknown',surface:'unconfirmed'})]),e=editor(initial);
  e.field('选择候选范围 1').onClick();
  assert.equal(e.nodes(n=>n.props?.['aria-label']==='当前部件材质').length,0);
  assert.ok(e.button('锁定并保留原样'));assert.ok(e.button('修正边界'));assert.ok(e.button('这里有多种材质'));
  e.button('范围已核对，继续选材质').onClick();assert.deepEqual(e.props.value,initial);
  e.field('当前部件材质').onChange({target:{value:'leather'}});
  assert.ok(e.field('当前部件材质'));
  const reloaded=editor(structuredClone(e.props.value));reloaded.field('选择候选范围 1').onClick();
  assert.equal(reloaded.nodes(n=>n.props?.['aria-label']==='当前部件材质').length,0);
  e.button('修边与高级设置').onClick();e.button('画笔减选').onClick();e.stroke([[30,20]]);
  assert.equal(e.nodes(n=>n.props?.['aria-label']==='当前部件材质').length,0);
  assert.ok(e.button('范围已核对，继续选材质'));
  assert.equal(e.props.value.parts[0].selected,false);
});

test('locking an overlapping candidate clips other drafts and warns without changing previously confirmed design',()=>{
  const approved=cleanPart({id:'approved',candidate:false,confirmed:true,selected:true,regionLabel:'1',mask:rect(5,5,35,30)});
  const toLock=cleanPart({id:'macro_lock',regionLabel:'2',mask:rect(20,15,20,20),material:'unknown'});
  const draft=cleanPart({id:'macro_draft',regionLabel:'3',mask:rect(30,20,35,30),material:'unknown'});
  const initial=map([approved,toLock,draft]),e=editor(initial);
  e.button('修边与高级设置').onClick();e.field('选择候选范围 2').onClick();e.button('锁定并保留原样').onClick();
  assert.deepEqual(e.props.value.parts[0],approved);
  assert.equal(e.props.value.parts[1].confirmed,true);assert.equal(e.props.value.parts[1].selected,false);
  assert.equal(conflicts.partMaskIntersectionArea(e.props.value.parts[2].mask,toLock.mask),0);
  assert.match(e.text(),/已确认设计范围 1 与锁定区域有交叠/);
  e.inspect('2');assert.equal(e.nodes(n=>n.props?.['aria-label']==='当前部件材质').length,0);
  e.button('撤销').onClick();assert.deepEqual(e.props.value,initial);
});

test('automatic, hand drawn and model-assisted candidates always exclude the known lock without automatic edge refinement',async()=>{
  const lock=cleanPart({id:'tongue',kind:'tongue',candidate:false,confirmed:true,regionLabel:'9',mask:rect(15,15,20,12)});
  const mask=rect(5,5,50,38),e=editor(map([lock]),{macro:[{mask,score:.95},{mask:lock.mask,score:.99}],predict:[{mask,score:.94}]});
  e.button('从原图提取部件').onClick();await e.settle();
  assert.equal(e.props.value.parts.length,2);assert.equal(conflicts.partMaskIntersectionArea(e.props.value.parts[1].mask,lock.mask),0);
  e.button('我直接圈范围').onClick();e.stroke([[5,5],[55,5],[55,43],[5,43],[5,5]]);
  const draft=e.props.value.parts.at(-1);assert.equal(conflicts.partMaskIntersectionArea(draft.mask,lock.mask),0);
  e.button('修边与高级设置').onClick();e.button('画笔补选').onClick();e.stroke([[24,20]]);
  assert.equal(conflicts.partMaskIntersectionArea(e.props.value.parts.at(-1).mask,lock.mask),0);
  e.button('框选补选').onClick();e.stroke([[5,5],[55,43]]);await e.settle();
  assert.equal(conflicts.partMaskIntersectionArea(e.props.value.parts.at(-1).mask,lock.mask),0);
  assert.deepEqual(e.props.value.parts[0],lock);
});

test('a nested proposal becomes an optional material child and its original duplicate is removed',()=>{
  const hole=rect(8,8,4,4),base=geometry.combinePartMasks([rect(5,5,60,45),hole],'subtract');
  const parent=cleanPart({id:'macro_parent',mask:base,designGroup:'鞋侧联动'});
  const inset=cleanPart({id:'macro_alt_inset',mask:rect(23,20,17,12),regionLabel:'2'});
  const initial=map([parent,inset]),e=editor(initial);
  e.field('选择候选范围 1').onClick();e.button('这里有多种材质').onClick();e.button('使用内片范围 2').onClick();
  const children=e.props.value.parts;
  assert.deepEqual(children.map(p=>p.regionLabel),['1A','1B']);
  assert.ok(children.every(p=>p.parentId===parent.id&&p.designGroup==='鞋侧联动'&&p.candidate&&!p.selected&&!p.confirmed&&p.material==='unknown'));
  assert.equal(conflicts.partMaskIntersectionArea(children[0].mask,children[1].mask),0);
  assert.deepEqual(geometry.combinePartMasks(children.map(p=>p.mask)),base);
  assert.equal(conflicts.partMaskIntersectionArea(children[0].mask,hole),0);
  e.button('撤销').onClick();assert.deepEqual(e.props.value,initial);
});

test('model alternatives stay advanced after save and remain available when explicitly looking for an inset',async()=>{
  const e=editor(undefined,{macro:[{mask:rect(5,5,60,45),score:.95},{mask:rect(23,20,17,12),score:.91,alternative:true}]});
  e.button('从原图提取部件').onClick();await e.settle();
  assert.match(e.props.value.parts[1].id,/^macro_alt_/);
  const reopened=editor(structuredClone(e.props.value));
  assert.equal(reopened.nodes(n=>n.props?.['aria-label']==='选择候选范围 2').length,0);
  reopened.field('选择候选范围 1').onClick();reopened.button('这里有多种材质').onClick();
  assert.ok(reopened.button('使用内片范围 2'));
  reopened.button('取消拆分').onClick();reopened.button('修边与高级设置').onClick();
  assert.ok(reopened.field('选择候选范围 2'));
});

test('old saved macro candidates use the same display curation and prefer an unflagged competing mask',()=>{
  const warned=part({id:'macro_old_1',mask:rect(5,5,38,28)});
  const clean=cleanPart({id:'macro_old_2',mask:rect(17,8,38,28),regionLabel:'2'});
  const approved=cleanPart({id:'approved',mask:rect(5,45,16,10),regionLabel:'3',candidate:false,confirmed:true,selected:true});
  const initial=map([warned,clean,approved]),e=editor(initial);
  assert.equal(e.nodes(n=>n.props?.['aria-label']==='选择候选范围 1').length,0);
  assert.ok(e.field('选择候选范围 2'));
  assert.deepEqual(e.props.value,initial);
  e.button('修边与高级设置').onClick();e.field('选择候选范围 1').onClick();
  assert.match(e.text(),/范围待修正/);
  assert.equal(e.nodes(n=>n.props?.['aria-label']==='当前部件材质').length,0);
  assert.deepEqual(e.props.value,initial);
});

test('a confirmed inset keeps its saved geometry, material, task and participation while only the parent is clipped',()=>{
  const parent=cleanPart({id:'macro_parent',mask:rect(5,5,60,45)});
  const inset=cleanPart({id:'inset',mask:rect(23,20,17,12),material:'leather',regionLabel:'2',candidate:false,confirmed:true,selected:true,designNote:'保留原底，局部蓝色'});
  const initial=map([parent,inset]),e=editor(initial);
  e.button('修边与高级设置').onClick();e.field('选择候选范围 1').onClick();e.button('这里有多种材质').onClick();e.button('扣除已确认范围 2').onClick();
  assert.deepEqual(e.props.value.parts[1],inset);
  assert.equal(conflicts.partMaskIntersectionArea(e.props.value.parts[0].mask,inset.mask),0);
  assert.equal(e.props.value.parts[0].material,'unknown');assert.equal(e.props.value.parts[0].candidate,true);
  e.button('撤销').onClick();assert.deepEqual(e.props.value,initial);
});

test('borrowing a small inset does not remove the original warning from the remaining large region',()=>{
  const parent=part({id:'macro_parent',mask:rect(5,5,60,45)});
  const inset=cleanPart({id:'macro_inset',mask:rect(23,20,17,12),regionLabel:'2'});
  const e=editor(map([parent,inset]));
  e.button('修边与高级设置').onClick();e.field('选择候选范围 1').onClick();e.button('这里有多种材质').onClick();e.button('使用内片范围 2').onClick();
  const [remaining,child]=e.props.value.parts;
  assert.equal(remaining.boundaryWarning,warning);assert.equal(child.boundaryWarning,undefined);
  assert.equal(e.nodes(n=>n.props?.['aria-label']==='当前部件材质').length,0);
  e.field('选择候选范围 1B').onClick();assert.ok(e.field('当前部件材质'));
  e.field('当前部件材质').onChange({target:{value:'leather'}});e.button('确认材质并参与设计').onClick();
  assert.deepEqual(manual.freezeManualPartMap(e.props.value).parts.map(p=>p.regionLabel),['1B']);
});

test('closed material drawing keeps the original hole and declines a crossing candidate as an inset',()=>{
  const hole=rect(25,21,4,4),base=geometry.combinePartMasks([rect(5,5,55,45),hole],'subtract');
  const parent=cleanPart({id:'macro_parent',mask:base});
  const outside=cleanPart({id:'macro_outside',mask:rect(54,18,15,12),regionLabel:'2'});
  const e=editor(map([parent,outside]));
  e.field('选择候选范围 1').onClick();e.button('这里有多种材质').onClick();
  assert.equal(e.nodes(n=>n.type==='button'&&text(n)==='使用内片范围 2').length,0);
  e.button('我圈出一块材质').onClick();e.stroke([[18,16],[38,16],[38,32],[18,32],[18,16]]);
  const children=e.props.value.parts.filter(p=>p.parentId===parent.id);
  assert.equal(children.length,2);assert.deepEqual(geometry.combinePartMasks(children.map(p=>p.mask)),base);
  assert.ok(children.every(p=>conflicts.partMaskIntersectionArea(p.mask,hole)===0));
  assert.deepEqual(e.props.value.parts.find(p=>p.id===outside.id),outside);
});

test('selecting only one new material child reaches both real master request paths without freezing the other child',async()=>{
  const photoHash='7d902c0e3ac8e5b5a279daaba810bc9964c04d01613986db4197fd46b9aea0af';
  const initial=reviewed.getReviewedShoeRegions(photoHash,1293,654);
  const body=initial.parts[6],inset=initial.parts[7];
  initial.parts=[{...body,id:'macro_body',mask:geometry.combinePartMasks([body.mask,inset.mask])},inset];
  const e=editor(initial,{photoWidth:1293,photoHeight:654,photoHash});
  e.field('选择候选范围 7').onClick();e.button('这里有多种材质').onClick();e.button('使用内片范围 8').onClick();
  e.field('当前部件材质').onChange({target:{value:'rubber'}});e.button('确认材质并参与设计').onClick();
  assert.equal(manual.drawnRegionCount(e.props.value),1);
  const children=e.props.value.parts;assert.deepEqual(children.map(p=>[p.regionLabel,p.selected,p.candidate]),[['7A',true,false],['7B',false,true]]);
  const bytes=readFileSync(new URL('./fixtures/reviewed-shoe-v4142.png',import.meta.url));
  const originals=[{viewId:'left_outer',file:new File([bytes],'reviewed-shoe.png',{type:'image/png'})}];
  const result=await workflow({numberedRevision:144,count:1,seed:184,originals,originalPartMap:e.props.value,materials:[],surfaces:[],uiDefaults:true,automaticDesignMix:false});
  assert.equal(result.calls.length,1,result.messages.join(';'));
  const call=result.calls[0];assert.equal(call.prepareStatus,200,JSON.stringify(call.prepared));assert.equal(call.relayStatus,200);
  assert.match(call.prompt,/^LOCKED_RULEBOOK R17\n/);
  assert.deepEqual(JSON.parse(call.fields.originalPartMap).parts.map(p=>p.regionLabel),['7A']);
});
