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

const width=80,height=60;
const rect=(x0,y0,x1,y1)=>geometry.encodePartMask(Uint8Array.from({length:width*height},(_,i)=>i%width>=x0&&i%width<x1&&Math.floor(i/width)>=y0&&Math.floor(i/width)<y1?1:0),width,height);
const part=(id,mask,patch={})=>({id,name:id,kind:'surface',surface:'midfoot',material:'leather',selected:true,confirmed:true,candidate:false,points:[],mask,regionLabel:id.replace(/\D/g,'')||'1',...patch});
const candidate=(id,mask,patch={})=>part(id,mask,{surface:'unconfirmed',material:'unknown',selected:false,confirmed:false,candidate:true,...patch});
const map=parts=>({version:2,flow:'drawn-regions-v4127',sourceHash:'a'.repeat(64),width,height,viewId:'left_outer',parts});
const source=readFileSync(new URL('../components/smart-shoe-part-picker.tsx',import.meta.url),'utf8');
const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.React}}).outputText;
const content=node=>Array.isArray(node)?node.map(content).join(''):node&&typeof node==='object'?content(node.props?.children):node==null||typeof node==='boolean'?'':String(node);
const all=(node,predicate,out=[])=>{if(Array.isArray(node))node.forEach(n=>all(n,predicate,out));else if(node&&typeof node==='object'){if(predicate(node))out.push(node);all(node.props?.children,predicate,out);}return out;};

// Executes the actual component handlers with React's state/ref interfaces.
// It does not load an image model, perform a paid call, or represent browser QA.
function editor(initial,{modelItems=[]}={}){
 const values=[],refs=[],props={source:{file:new File(['fixture'],'shoe.png'),url:'fixture'},value:initial,hashSource:async()=> 'a'.repeat(64),onChange:value=>{props.value=value;}};
 let si=0,ri=0,modelCalls=0,effects=[];
 const React={Fragment:'fragment',createElement:(type,props,...children)=>({type,props:{...props,children}})};
 const hooks={useState:init=>{const i=si++;if(!(i in values))values[i]=typeof init==='function'?init():init;return[values[i],next=>{values[i]=typeof next==='function'?next(values[i]):next;}];},useRef:init=>refs[ri++]??={current:init},useMemo:fn=>fn(),useEffect:fn=>effects.push(fn)};
 const modules={react:hooks,'./joint-shoe-analysis-coordinator':{JointShoeAnalysisCoordinator:()=>null},'./material-learning-panel':inactiveMaterialLearning,'../lib/drawn-selection':drawn,'../lib/mixed-region-operations':mixed,'../lib/manual-shoe-parts':manual,'../lib/part-mask':geometry,'../lib/part-candidate-curation':curation,'../lib/part-region-conflicts':conflicts,'../lib/reviewed-shoe-regions':reviewed,'../lib/confirmed-shoe-regions-store':confirmedRegions,'../lib/visible-material-regions':visible,'../lib/shoe-part-client':{ShoePartClient:class{constructor(){modelCalls++;}async init(){return{width,height};}async automatic(){return modelItems;}close(){}}}};
 const exports={};compileFunction(js,['require','exports','React'])(name=>{assert.ok(modules[name],'Unexpected component dependency: '+name);return modules[name];},exports,React);
 const render=()=>{si=0;ri=0;effects=[];return exports.SmartShoePartPicker(props);};
 render();values[1]='a'.repeat(64);values[2]={width,height};values[5]=false;
 const nodes=predicate=>all(render(),predicate);
 const one=predicate=>{const found=nodes(predicate);assert.equal(found.length,1);return found[0].props;};
 const field=label=>one(n=>n.props?.['aria-label']===label);
 const button=label=>one(n=>n.type==='button'&&content(n)===label);
 const clickCandidate=label=>field('选择候选范围 '+label).onClick();
 const inspect=label=>one(n=>n.type==='button'&&content(n).startsWith(label+'. ')).onClick();
 const stroke=points=>{const canvas=field('原鞋结构选区操作图'),target={getBoundingClientRect:()=>({left:0,top:0,width,height}),setPointerCapture:()=>{},hasPointerCapture:()=>false},event=(x,y)=>({button:0,pointerId:1,currentTarget:target,clientX:x,clientY:y});canvas.onPointerDown(event(...points[0]));for(const point of points.slice(1))canvas.onPointerMove(event(...point));canvas.onPointerUp(event(...points.at(-1)));};
 const paint=()=>{
  const canvas=field('原鞋结构选区操作图');
  let pixels,color;
  const context={
   createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
   putImageData:data=>{pixels=data.data;},
   fillRect(){assert.equal(this.globalCompositeOperation,'source-in');color=this.fillStyle;},
  };
  canvas.ref.current={getContext:()=>context};
  effects.at(-1)();
  return{color,alpha:(x,y)=>pixels?.[(y*width+x)*4+3]||0};
 };
 return{props,render,nodes,field,button,clickCandidate,inspect,stroke,paint,modelCalls:()=>modelCalls,text:()=>content(render())};
}

test('clicking an image number or a list number paints only that region in its matching color',()=>{
 const initial=map([
  part('p1',rect(5,10,37,36)),
  part('p2',rect(25,10,60,36),{material:'rubber'}),
  candidate('c3',rect(60,10,72,22)),
 ]),e=editor(initial);
 const first=e.field('在原图选择范围 1'),second=e.field('在原图选择范围 2');
 const third=e.field('在原图选择范围 3');
 assert.notEqual(first.style.background,second.style.background);
 assert.equal(third.style.background,e.field('选择候选范围 3').style.borderColor);
 assert.equal(e.paint().alpha(10,18),0);
 first.onClick();
 assert.equal(e.nodes(n=>n.props?.['aria-label']==='在原图选择范围 2').length,0);
 const focused=e.paint();
 assert.equal(focused.color,first.style.background);
 assert.ok(focused.alpha(10,18)>0 && focused.alpha(30,18)>0);
 assert.equal(focused.alpha(50,18),0);
 assert.match(content({props:e.field('当前范围相交编号')}),/范围 2/);
 e.field('原鞋结构选区操作图').onPointerMove({
  clientX:50,clientY:18,currentTarget:{getBoundingClientRect:()=>({left:0,top:0,width,height})},
 });
 assert.equal(e.paint().alpha(50,18),0);
 e.inspect('2');
 assert.equal(e.paint().color,second.style.background);
 assert.equal(e.paint().alpha(10,18),0);
 e.button('查看全部编号').onClick();
 assert.equal(e.field('在原图选择范围 1').style.background,first.style.background);
 assert.equal(e.paint().alpha(50,18),0);
 e.clickCandidate('3');
 assert.equal(e.paint().color,third.style.background);
 assert.equal(e.paint().alpha(50,18),0);
 assert.deepEqual(e.props.value,initial);
});

test('older duplicate numbers are distinct in the image and list without rewriting saved parts',()=>{
 const initial=map([part('p1',rect(5,10,18,22)),part('duplicate1',rect(25,10,38,22)),part('p2',rect(45,10,58,22))]),e=editor(initial);
 e.field('在原图选择范围 3').onClick();
 assert.match(e.text(),/仅显示范围 3/);
 assert.equal(e.paint().alpha(10,16),0);
 assert.ok(e.paint().alpha(28,16)>0);
 assert.deepEqual(e.props.value,initial);
});

test('a mislabeled shoe sidewall can be corrected and assigned rubber without unlocking neighboring protection',()=>{
 const first=part('macro_alt_5',rect(10,20,66,26),{kind:'outsole',selected:false,material:'unknown'});
 const second=part('macro_6',rect(10,26,66,42),{kind:'outsole',selected:false,material:'unknown'});
 const tread=part('p7',rect(10,42,66,50),{kind:'outsole',selected:false,material:'unknown'});
 const upper=part('p2',rect(10,5,66,20),{material:'suede'});
 const e=editor(map([upper,first,second,tread]));
 assert.doesNotMatch(content({props:e.field('设计区域列表')}),/5\. |6\. |7\. /);
 assert.match(content({props:e.field('保护区域列表')}),/5\. /);
 for (const [label,material,original] of [['5','rubber',first],['6','foam',second]]) {
  e.inspect(label);
  assert.equal(e.nodes(n=>n.props?.['aria-label']==='当前部件材质').length,0);
  e.button('更正为非接地鞋帮').onClick();
  assert.ok(e.field('在原图选择范围 '+label));
  const reopened=e.props.value.parts.find(p=>p.id===original.id);
  assert.equal(reopened.surface,'sidewall');
  assert.equal(reopened.selected,false);
  assert.deepEqual(reopened.mask,original.mask);
  assert.equal(e.nodes(n=>n.props?.['aria-label']==='当前部件材质').length,0);
  e.button('范围已核对，继续选材质').onClick();
  const materials=e.field('当前部件材质');
  assert.equal(content(all({props:materials},n=>n.type==='option'&&n.props.value==='rubber')[0]),'橡胶');
  e.field('当前部件材质').onChange({target:{value:material}});
  e.button('确认材质并参与设计').onClick();
  assert.equal(e.props.value.parts.find(p=>p.id===original.id).selected,true);
 }
 assert.deepEqual(e.props.value.parts.find(p=>p.id==='p7'),tread);
 e.inspect('2');
 const upperMaterials=e.field('当前部件材质');
 assert.equal(content(all({props:upperMaterials},n=>n.type==='option'&&n.props.value==='rubber')[0]),'橡胶');
});

test('actual picker keeps all genuine separate candidates and all confirmed regions without enforcing six pieces',()=>{
 const candidates=Array.from({length:8},(_,i)=>candidate('c'+(i+1),rect(2+i*9,3,9+i*9,12)));
 const confirmed=Array.from({length:7},(_,i)=>part('p'+(i+20),rect(2+i*10,40,9+i*10,50)));
 const initial=map([...confirmed,...candidates]),snapshot=structuredClone(initial),e=editor(initial);
 assert.equal(e.nodes(n=>n.type==='button'&&String(n.props?.['aria-label']).startsWith('选择候选范围 ')).length,8);
 for(const p of confirmed)assert.ok(e.text().includes(p.regionLabel+'. '+p.name));
 assert.match(e.text(),/不固定为6个/);
 assert.deepEqual(e.props.value,snapshot,'presentation never rewrites old confirmed masks');
 e.button('修边与高级设置').onClick();
 assert.equal(e.nodes(n=>n.type==='button'&&String(n.props?.['aria-label']).startsWith('选择候选范围 ')).length,8);
 assert.ok(e.props.value.parts.filter(p=>p.candidate).every(p=>p.material==='unknown'&&!p.confirmed&&!p.selected));
 assert.equal(e.modelCalls(),0);
});

test('nested old candidates are alternatives rather than two default parts and no material is inferred',()=>{
 const initial=map([candidate('c13',rect(5,5,65,45)),candidate('c26',rect(20,15,40,35))]),e=editor(initial);
 assert.equal(e.nodes(n=>n.type==='button'&&String(n.props?.['aria-label']).startsWith('选择候选范围 ')).length,1);
 e.button('修边与高级设置').onClick();
 assert.equal(e.nodes(n=>n.type==='button'&&String(n.props?.['aria-label']).startsWith('选择候选范围 ')).length,2);
 assert.ok(e.props.value.parts.every(p=>p.material==='unknown'&&p.surface==='unconfirmed'&&!p.selected));
 assert.match(e.text(),/候选数量按本鞋结构/);
});

test('six position groups are one common control, editable without opening advanced settings',()=>{
 const e=editor(map([candidate('c1',rect(5,5,40,35))]));e.clickCandidate('1');
 const group=e.field('当前范围类型'),options=all({props:group},n=>n.type==='option');
 assert.deepEqual(options.map(n=>n.props.value),['unconfirmed',...Object.keys(manual.PART_SURFACES)]);
 e.field('当前部件材质').onChange({target:{value:'leather'}});e.field('当前范围类型').onChange({target:{value:'forefoot'}});
 assert.equal(e.props.value.parts[0].surface,'forefoot');assert.equal(e.props.value.parts[0].confirmed,false);
 e.button('确认材质并参与设计').onClick();assert.equal(e.props.value.parts[0].selected,true);
 e.inspect('1');e.button('修边与高级设置').onClick();
 assert.equal(e.nodes(n=>n.type==='select'&&n.props['aria-label']==='当前范围类型').length,1);
 const protectedOptions=all({props:e.field('当前部件保护类型')},n=>n.type==='option');
 assert.ok(!protectedOptions.some(n=>n.props.value==='forefoot'),'advanced protection types do not duplicate position groups');
});

test('hidden alternatives are excluded from canvas hit testing until the user opens advanced settings',()=>{
 const candidates=Array.from({length:8},(_,i)=>candidate((i<6?'c':'detail_')+(i+1),rect(2+i*9,3,9+i*9,12))),initial=map(candidates);
 const hidden=candidates[6];
 const bounds=geometry.maskBounds(hidden.mask),point=[(bounds.x+bounds.width/2)*width,(bounds.y+bounds.height/2)*height],e=editor(initial);
 e.stroke([point]);assert.match(e.text(),/这里没有候选部件/);assert.equal(e.nodes(n=>n.props?.['aria-label']==='当前部件材质').length,0);
 e.button('修边与高级设置').onClick();e.stroke([point]);assert.ok(e.button('范围已核对，继续选材质'));assert.equal(e.nodes(n=>n.props?.['aria-label']==='当前部件材质').length,0);
});

test('the image overview shows confirmed and visible candidate numbers on their own pixels',()=>{
 const initial=map([part('p90',rect(5,40,20,50)),...Array.from({length:8},(_,i)=>candidate((i<6?'c':'detail_')+(i+1),rect(2+i*9,3,9+i*9,12)))]),e=editor(initial);
 const marks=()=>e.nodes(n=>n.type==='button'&&String(n.props?.['aria-label']).startsWith('在原图选择范围 '));
 assert.equal(marks().length,7);
 assert.ok(e.field('在原图选择范围 90'));
 e.button('修边与高级设置').onClick();
 assert.equal(marks().length,9);
 for (const marker of marks()) {
  const p=initial.parts.find(part=>part.regionLabel===content(marker));
  assert.ok(geometry.maskAt(p.mask,parseFloat(marker.props.style.left)/100,parseFloat(marker.props.style.top)/100));
 }
});

test('actual automatic callback curates before persisting and retains confirmed regions without model material claims',async()=>{
 const existing=part('p90',rect(2,40,20,52));
 const items=Array.from({length:8},(_,i)=>({mask:rect(2+i*9,3,9+i*9,12),score:.8+i*.01}));
 const e=editor(map([existing]),{modelItems:items});e.button('从原图提取部件').onClick();await new Promise(resolve=>setImmediate(resolve));
 assert.equal(e.modelCalls(),1);assert.deepEqual(e.props.value.parts.find(p=>p.id===existing.id),existing);
 assert.equal(e.nodes(n=>n.type==='button'&&String(n.props?.['aria-label']).startsWith('选择候选范围 ')).length,8);
 assert.ok(e.props.value.parts.filter(p=>p.candidate).every(p=>!p.selected&&!p.confirmed&&p.material==='unknown'));
 assert.match(e.text(),/数量按本鞋结构/);
});

const overlapping=()=>map([part('p13',rect(5,5,40,35),{name:'候选部件13'}),candidate('c26',rect(25,20,65,50),{name:'候选部件26'})]);
function chooseDifferentMaterial(e){e.button('修边与高级设置').onClick();e.clickCandidate('26');e.field('当前部件材质').onChange({target:{value:'mesh'}});}

test('13/26 incompatible overlap is stopped at the real confirmation handler instead of at generation',()=>{
 const e=editor(overlapping()),before=structuredClone(e.props.value.parts[0]);chooseDifferentMaterial(e);
 e.button('确认材质并参与设计').onClick();
 const proposed=e.props.value.parts.find(p=>p.id==='c26');assert.equal(proposed.confirmed,false);assert.equal(proposed.selected,false);
 assert.deepEqual(e.props.value.parts.find(p=>p.id==='p13'),before);
 assert.match(content(e.field('当前范围重叠冲突').children),/13.*26|26.*13/);
 assert.match(e.text(),/不同材质不能直接合并/);
 assert.equal(e.nodes(n=>n.type==='button'&&/合为同一联动范围/.test(content(n))).length,0);
 assert.equal(e.modelCalls(),0);
});

test('explicit subtraction changes only the current region, needs reconfirmation, then undo restores exact pixels',()=>{
 const e=editor(overlapping());chooseDifferentMaterial(e);
 const original=e.props.value.parts.find(p=>p.id==='c26').mask,other=structuredClone(e.props.value.parts.find(p=>p.id==='p13'));
 e.button('从本区减去重叠范围').onClick();
 const reduced=e.props.value.parts.find(p=>p.id==='c26');assert.ok(geometry.maskArea(reduced.mask)<geometry.maskArea(original));
 assert.equal(geometry.maskArea(geometry.combinePartMasks([reduced.mask,other.mask],'intersect')),0);
 assert.equal(reduced.selected,false);assert.equal(reduced.confirmed,false);assert.deepEqual(e.props.value.parts.find(p=>p.id==='p13'),other);
 e.button('确认材质并参与设计').onClick();assert.equal(e.props.value.parts.find(p=>p.id==='c26').selected,true);
 e.button('撤销').onClick();e.button('撤销').onClick();assert.deepEqual(e.props.value.parts.find(p=>p.id==='c26').mask,original);
 assert.deepEqual(e.props.value.parts.find(p=>p.id==='p13'),other);
});

test('a fully contained incompatible duplicate cannot be subtracted into an empty permission',()=>{
 const e=editor(map([part('p13',rect(5,5,65,45)),candidate('c26',rect(20,15,40,35))]));chooseDifferentMaterial(e);
 const before=structuredClone(e.props.value);e.button('从本区减去重叠范围').onClick();
 assert.deepEqual(e.props.value,before);assert.match(e.text(),/完全|过小|不足|没有|8/);
});

test('same-material same-task overlap can be explicitly merged once without silently retaining permission',()=>{
 const e=editor(map([part('p13',rect(5,5,40,35)),candidate('c26',rect(25,20,65,50))]));
 e.button('修边与高级设置').onClick();e.clickCandidate('26');e.field('当前部件材质').onChange({target:{value:'leather'}});
 e.button('与范围 13 合为同一联动范围').onClick();
 assert.equal(e.props.value.parts.length,1);const merged=e.props.value.parts[0];
 assert.equal(merged.designMode,'linked');assert.equal(merged.confirmed,false);assert.equal(merged.selected,false);
 assert.equal(geometry.maskArea(merged.mask),geometry.maskArea(geometry.combinePartMasks([rect(5,5,40,35),rect(25,20,65,50)])));
 e.button('确认材质并参与设计').onClick();assert.equal(e.props.value.parts[0].selected,true);
});

test('advanced merging uses the shared atomic operation, revokes permission and refuses independent tasks',()=>{
 const same=map([part('p13',rect(5,5,40,35)),part('p26',rect(25,20,65,50))]),e=editor(same);
 e.button('修边与高级设置').onClick();assert.equal(e.button('合并已选同类部件').disabled,false);e.button('合并已选同类部件').onClick();
 assert.equal(e.props.value.parts.length,1);assert.equal(e.props.value.parts[0].confirmed,false);assert.equal(e.props.value.parts[0].selected,false);
 e.button('撤销').onClick();assert.deepEqual(e.props.value,same);
 const independent=map(same.parts.map(p=>({...p,designMode:'independent'}))),i=editor(independent);i.button('修边与高级设置').onClick();
 assert.equal(i.button('合并已选同类部件').disabled,true);i.button('合并已选同类部件').onClick();assert.deepEqual(i.props.value,independent);
});

test('a locked region requires explicit reopening and cannot bypass early task conflicts',()=>{
 const original=part('p26',rect(25,20,65,50),{material:'mesh',selected:false});
 const e=editor(map([part('p13',rect(5,5,40,35)),original]));
 const row=e.nodes(n=>n.type==='div'&&n.props?.className==='sp-row'&&content(n).includes('26. '))[0];assert.ok(row);
 assert.equal(all(row,n=>n.type==='input'&&n.props.type==='checkbox').length,0);
 e.inspect('26');assert.equal(e.nodes(n=>n.props?.['aria-label']==='当前部件材质').length,0);
 e.button('解除本次锁定').onClick();e.button('确认材质并参与设计').onClick();
 assert.equal(e.props.value.parts.find(p=>p.id==='p26').selected,false);assert.match(e.text(),/这次确认未保存/);
 assert.ok(e.nodes(n=>n.props?.['aria-label']==='当前范围重叠冲突').length);
});

test('old confirmed conflicts remain intact and are shown when inspecting either numbered area',()=>{
 const initial=map([part('p13',rect(5,5,40,35)),part('p26',rect(25,20,65,50),{material:'mesh'})]),snapshot=structuredClone(initial),e=editor(initial);
 e.inspect('26');assert.deepEqual(e.props.value,snapshot);assert.match(e.text(),/请先处理范围重叠/);
 assert.equal(e.props.value.parts.filter(p=>p.selected&&p.confirmed).length,2);
});

test('protected and explicitly preserved regions are removed before material confirmation and never merge',()=>{
 for(const patch of [{kind:'tongue',selected:false},{selected:false}]){
  const e=editor(map([part('p13',rect(5,5,40,35),patch),candidate('c26',rect(25,20,65,50))]));
  e.clickCandidate('26');
  const [lock,draft]=e.props.value.parts;
  assert.equal(conflicts.partMaskIntersectionArea(lock.mask,draft.mask),0);
  e.field('当前部件材质').onChange({target:{value:'leather'}});e.button('确认材质并参与设计').onClick();
  assert.equal(e.props.value.parts.find(p=>p.id==='c26').selected,true);
  assert.equal(e.nodes(n=>n.type==='button'&&/合为同一联动范围/.test(content(n))).length,0);
  e.inspect('13');assert.equal(e.nodes(n=>n.props?.['aria-label']==='当前部件材质').length,0);
 }
});

test('mixed materials still replace a parent with unconfirmed, separately numbered children',()=>{
 const e=editor(map([part('p1',geometry.combinePartMasks([rect(5,5,25,30),rect(40,5,60,30)]))]));e.inspect('1');e.button('这里有多种材质').onClick();
 assert.deepEqual(e.props.value.parts.map(p=>p.regionLabel),['1A','1B']);
 assert.ok(e.props.value.parts.every(p=>p.material==='unknown'&&!p.selected&&!p.confirmed));
 assert.equal(geometry.maskArea(geometry.combinePartMasks(e.props.value.parts.map(p=>p.mask),'intersect')),0);
 assert.equal(e.modelCalls(),0);
});
