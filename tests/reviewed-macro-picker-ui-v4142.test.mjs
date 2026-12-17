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

const reviewedHash='7d902c0e3ac8e5b5a279daaba810bc9964c04d01613986db4197fd46b9aea0af';
const text=node=>Array.isArray(node)?node.map(text).join(''):node&&typeof node==='object'?text(node.props?.children):node==null||typeof node==='boolean'?'':String(node);
const all=(node,predicate,out=[])=>{if(Array.isArray(node))node.forEach(n=>all(n,predicate,out));else if(node&&typeof node==='object'){if(predicate(node))out.push(node);all(node.props?.children,predicate,out);}return out;};
const source=readFileSync(new URL('../components/smart-shoe-part-picker.tsx',import.meta.url),'utf8');
const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.React}}).outputText;
const rect=(x,y,w,h,width=80,height=60)=>geometry.encodePartMask(Uint8Array.from({length:width*height},(_,i)=>i%width>=x&&i%width<x+w&&Math.floor(i/width)>=y&&Math.floor(i/width)<y+h?1:0),width,height);
const candidate=(id,mask,patch={})=>({id,name:id,kind:'surface',surface:'unconfirmed',material:'unknown',selected:false,confirmed:false,candidate:true,points:[],mask,regionLabel:id.replace(/\D/g,'')||'1',...patch});
const map=(parts,hash='a'.repeat(64),width=80,height=60)=>({version:2,flow:'drawn-regions-v4127',sourceHash:hash,width,height,viewId:'left_outer',parts});

// Runs the real component callbacks with deterministic model responses.
// No browser, image inference, model download or image service is used here.
function editor(initial,{hash='a'.repeat(64),width=80,height=60,macro=[],details=[]}={}){
 const values=[],refs=[],calls=[],props={source:{file:new File(['UI fixture'],'shoe.png'),url:'fixture'},value:initial,hashSource:async()=>hash,onChange:value=>{props.value=value;}};let si=0,ri=0;
 const React={Fragment:'fragment',createElement:(type,props,...children)=>({type,props:{...props,children}})},hooks={useState:init=>{const i=si++;if(!(i in values))values[i]=typeof init==='function'?init():init;return[values[i],next=>{values[i]=typeof next==='function'?next(values[i]):next;}];},useRef:init=>refs[ri++]??={current:init},useMemo:fn=>fn(),useEffect:()=>{}};
 const modules={react:hooks,'./joint-shoe-analysis-coordinator':{JointShoeAnalysisCoordinator:()=>null},'./material-learning-panel':inactiveMaterialLearning,'../lib/drawn-selection':drawn,'../lib/mixed-region-operations':mixed,'../lib/manual-shoe-parts':manual,'../lib/part-mask':geometry,'../lib/part-candidate-curation':curation,'../lib/part-region-conflicts':conflicts,'../lib/reviewed-shoe-regions':reviewed,'../lib/confirmed-shoe-regions-store':confirmedRegions,'../lib/visible-material-regions':visible,'../lib/shoe-part-client':{ShoePartClient:class{async init(){calls.push('init');return{width,height};}async automatic(){calls.push('macro');return macro;}async automaticDetails(){calls.push('details');return details;}close(){}}}};
 const exports={};compileFunction(js,['require','exports','React'])(name=>{assert.ok(modules[name],name);return modules[name];},exports,React);
 const render=()=>{si=0;ri=0;return exports.SmartShoePartPicker(props);};render();values[1]=hash;values[2]={width,height};values[5]=false;
 const nodes=predicate=>all(render(),predicate),one=predicate=>{const found=nodes(predicate);assert.equal(found.length,1);return found[0].props;},field=label=>one(n=>n.props?.['aria-label']===label),button=label=>one(n=>n.type==='button'&&text(n)===label),inspect=label=>one(n=>n.type==='button'&&text(n).startsWith(label+'. ')).onClick();
 return{props,calls,render,nodes,field,button,inspect,text:()=>text(render()),settle:()=>new Promise(resolve=>setImmediate(resolve))};
}

test('the reviewed photo has an explicit eight-region entry and applying it does not invoke segmentation',()=>{
 const e=editor(undefined,{hash:reviewedHash,width:1293,height:654});assert.match(e.text(),/已核本鞋 · 8个实际范围/);assert.equal(e.props.value,undefined);
 e.button('应用已核本鞋分区').onClick();assert.equal(e.props.value.parts.length,8);assert.ok(manual.parseManualPartMap(e.props.value));
 assert.deepEqual(e.props.value.parts.map(p=>p.material),['leather','suede','leather','film','film','rubber','rubber','leather']);
 assert.deepEqual(e.props.value.parts.map(p=>p.regionLabel),['1','2','3','4','5','6','7','8']);
 assert.ok(e.props.value.parts.every(p=>!p.confirmed&&!p.selected&&p.candidate));assert.deepEqual(e.calls,[]);
});

test('the ordinary candidate button uses the reviewed geometry for this exact photo instead of rerunning fragment search',async()=>{
 const e=editor(undefined,{hash:reviewedHash,width:1293,height:654});e.button('从原图提取部件').onClick();await e.settle();
 assert.equal(e.props.value.parts.length,8);assert.deepEqual(e.calls,[]);
});

test('reviewed geometry is never applied to another photo or a differently sized original',async()=>{
 for(const options of [{hash:'b'.repeat(64),width:1293,height:654},{hash:reviewedHash,width:1292,height:654}]){
  const e=editor(undefined,{...options,macro:[]});assert.equal(e.nodes(n=>n.props?.['aria-label']==='已核本鞋分区').length,0);
  e.button('从原图提取部件').onClick();await e.settle();assert.ok(e.calls.includes('macro'));assert.equal(e.props.value.parts.length,0);
 }
});

test('replacing a current confirmed partition requires its explicit confirmation and remains exactly undoable',()=>{
 const old=map([candidate('old9',rect(40,40,100,80,1293,654),{surface:'midfoot',material:'leather',candidate:false,confirmed:true,selected:true,designNote:'保留本稿安排'})],reviewedHash,1293,654),before=structuredClone(old),e=editor(old,{hash:reviewedHash,width:1293,height:654});
 e.button('应用已核本鞋分区').onClick();assert.deepEqual(e.props.value,before);assert.match(e.text(),/确认替换当前分区/);
 e.button('保留当前分区').onClick();assert.deepEqual(e.props.value,before);
 e.button('应用已核本鞋分区').onClick();e.button('确认替换当前分区').onClick();assert.equal(e.props.value.parts.length,8);
 e.button('撤销').onClick();assert.deepEqual(e.props.value,before);
});

test('reviewed areas become permission only on explicit participation and the leather inset keeps its true sidewall location',()=>{
 const e=editor(undefined,{hash:reviewedHash,width:1293,height:654});e.button('应用已核本鞋分区').onClick();
 for(let n=1;n<=8;n++){e.field('选择候选范围 '+n).onClick();if(n===8)assert.match(e.text(),/非接地皮革嵌片，仅当前像素区/);e.button('确认材质并参与设计').onClick();assert.equal(e.props.value.parts.find(p=>p.regionLabel===String(n)).selected,true);}
 assert.ok(e.props.value.parts.every(p=>p.selected&&p.confirmed));
 const body=e.props.value.parts.find(p=>p.regionLabel==='7'),inset=e.props.value.parts.find(p=>p.regionLabel==='8');
 assert.equal(body.surface,'sidewall');assert.equal(body.material,'rubber');assert.equal(inset.surface,'sidewall');assert.equal(inset.material,'leather');
 assert.equal(conflicts.partMaskIntersectionArea(body.mask,inset.mask),0);assert.equal(manual.partMaterialAction(inset).capability,'solid');
 assert.equal(manual.manualPartSelection(e.props.value).surfaces.includes('sidewall'),true);assert.deepEqual(e.calls,[]);
});

test('confirming just one reviewed inset starts the actual master workflow while the seven unused proposals never freeze',async()=>{
 const e=editor(undefined,{hash:reviewedHash,width:1293,height:654});e.button('应用已核本鞋分区').onClick();
 e.field('选择候选范围 8').onClick();e.button('确认材质并参与设计').onClick();
 assert.equal(e.props.value.parts.filter(p=>p.selected&&p.confirmed&&!p.candidate).length,1);
 assert.equal(e.props.value.parts.filter(p=>p.candidate&&!p.selected&&!p.confirmed).length,7);
 assert.doesNotThrow(()=>manual.manualPartSelection(e.props.value));assert.equal(manual.drawnRegionCount(e.props.value),1);
 const frozen=manual.freezeManualPartMap(e.props.value);assert.deepEqual(frozen.parts.map(p=>p.regionLabel),['8']);
 const bytes=readFileSync(new URL('./fixtures/reviewed-shoe-v4142.png',import.meta.url)),originals=[{viewId:'left_outer',file:new File([bytes],'reviewed-shoe.png',{type:'image/png'})}];
 const result=await workflow({numberedRevision:142,count:1,seed:184,originals,originalPartMap:e.props.value,materials:[],surfaces:[],uiDefaults:true,automaticDesignMix:false});
 assert.equal(result.calls.length,1,result.messages.join(';'));const call=result.calls[0];assert.equal(call.prepareStatus,200,JSON.stringify(call.prepared));assert.equal(call.relayStatus,200);
 assert.deepEqual(JSON.parse(call.fields.originalPartMap).parts.map(p=>p.regionLabel),['8']);assert.equal(JSON.parse(call.fields.partExecutionPlan).regions.length,1);
 assert.equal(JSON.parse(call.fields.partMaterialPlan).length,1);assert.deepEqual(result.drafts[0].originalPartMap.parts.map(p=>p.regionLabel),['8']);
 assert.equal(e.props.value.parts.length,8,'the editing workspace retains optional proposals for a later design');assert.deepEqual(e.calls,[]);
});

test('eight actual macro parts all remain primary and suggested names never become material or position facts',async()=>{
 const macro=Array.from({length:8},(_,i)=>({mask:rect(i*9+1,4,7,12),score:.9,hint:'完整候选 '+(i+1),surfaceHint:'forefoot'})),e=editor(undefined,{macro});
 e.button('从原图提取部件').onClick();await e.settle();
 assert.equal(e.props.value.parts.length,8);assert.equal(e.nodes(n=>n.type==='button'&&String(n.props?.['aria-label']).startsWith('选择候选范围 ')).length,8);
 assert.ok(e.props.value.parts.every(p=>p.material==='unknown'&&p.surface==='unconfirmed'&&!p.selected&&!p.confirmed));assert.match(e.text(),/数量按本鞋结构/);
});

test('overlapping macro candidates stay available for explicit inspection and conflicting tasks cannot confirm',async()=>{
 const macro=[{mask:rect(5,5,55,40),score:.9,hint:'主体边界候选'},{mask:rect(25,20,14,10),score:.95,hint:'内嵌边界候选'}],e=editor(undefined,{macro});
 e.button('从原图提取部件').onClick();await e.settle();assert.equal(e.nodes(n=>n.type==='button'&&String(n.props?.['aria-label']).startsWith('选择候选范围 ')).length,1);
 const restored=editor(structuredClone(e.props.value));assert.equal(restored.nodes(n=>n.type==='button'&&String(n.props?.['aria-label']).startsWith('选择候选范围 ')).length,1);
 restored.field('选择候选范围 1').onClick();restored.button('范围已核对，继续选材质').onClick();restored.field('当前部件材质').onChange({target:{value:'rubber'}});restored.field('当前范围类型').onChange({target:{value:'sidewall'}});restored.button('确认材质并参与设计').onClick();
 restored.button('修边与高级设置').onClick();restored.field('选择候选范围 2').onClick();restored.button('范围已核对，继续选材质').onClick();restored.field('当前部件材质').onChange({target:{value:'leather'}});restored.field('当前范围类型').onChange({target:{value:'sidewall'}});restored.button('确认材质并参与设计').onClick();
 assert.equal(restored.props.value.parts[1].selected,false);assert.match(restored.text(),/请先处理范围重叠/);
});

test('old grid details require an advanced action, stay outside the main list and remain advanced after reload',async()=>{
 const macro=[{mask:rect(2,3,20,20),score:.9}],details=[{mask:rect(45,4,8,8),score:.9}],e=editor(undefined,{macro,details});
 assert.equal(e.nodes(n=>n.type==='button'&&text(n)==='查找细节备选（高级）').length,0);
 e.button('从原图提取部件').onClick();await e.settle();const main=e.props.value.parts[0];
 e.button('修边与高级设置').onClick();e.button('查找细节备选（高级）').onClick();await e.settle();
 assert.deepEqual(e.calls,['init','macro','details']);assert.deepEqual(e.props.value.parts.find(p=>p.id===main.id),main);
 const detail=e.props.value.parts.find(p=>p.id.startsWith('detail_'));assert.ok(detail);assert.equal(detail.material,'unknown');assert.ok(manual.parseManualPartMap(e.props.value));
 e.button('收起修边与高级设置').onClick();assert.equal(e.nodes(n=>n.type==='button'&&String(n.props?.['aria-label']).startsWith('选择候选范围 ')).length,1);
 const restored=editor(structuredClone(e.props.value));assert.equal(restored.nodes(n=>n.type==='button'&&String(n.props?.['aria-label']).startsWith('选择候选范围 ')).length,1);
 restored.button('修边与高级设置').onClick();restored.field('选择候选范围 '+detail.regionLabel).onClick();restored.button('范围已核对，继续选材质').onClick();restored.field('当前部件材质').onChange({target:{value:'film'}});restored.button('确认材质并参与设计').onClick();
 restored.button('收起修边与高级设置').onClick();assert.ok(restored.text().includes(detail.regionLabel+'. '),'an explicitly confirmed detail is a normal visible region');
});

test('broad rubber body and leather inset remain distinct permissions and subtraction preserves an interior hole',()=>{
 const inset=rect(25,20,14,10),body=rect(5,10,60,35),m=map([candidate('body7',body,{candidate:false,surface:'sidewall',material:'rubber',confirmed:true,selected:true}),candidate('inset8',inset,{candidate:false,surface:'sidewall',material:'leather',confirmed:true,selected:true})]),e=editor(m);
 e.inspect('7');assert.match(e.text(),/请先处理范围重叠/);e.button('从本区减去重叠范围').onClick();
 const reduced=e.props.value.parts.find(p=>p.id==='body7');assert.equal(conflicts.partMaskIntersectionArea(reduced.mask,inset),0);assert.equal(geometry.maskArea(reduced.mask),geometry.maskArea(body)-geometry.maskArea(inset));
 assert.equal(e.props.value.parts.find(p=>p.id==='inset8').material,'leather');assert.equal(e.props.value.parts.find(p=>p.id==='inset8').selected,true);
 e.button('确认材质并参与设计').onClick();assert.equal(e.props.value.parts.find(p=>p.id==='body7').selected,true);
});
