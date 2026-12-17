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
const rect=(x0,y0,x1,y1)=>geometry.encodePartMask(Uint8Array.from({length:1200},(_,i)=>i%40>=x0&&i%40<x1&&Math.floor(i/40)>=y0&&Math.floor(i/40)<y1?1:0),40,30);
const p=(id,mask,patch={})=>({id,name:id,kind:'surface',surface:'midfoot',material:'leather',selected:true,confirmed:true,candidate:false,points:[],mask,...patch});
const map=parts=>({version:2,flow:'drawn-regions-v4127',sourceHash:'a'.repeat(64),width:40,height:30,viewId:'left_outer',parts});

test('material children replace the parent, never overlap, clear guessed permissions and retain one linked design group',()=>{
 const original=map([p('before',rect(1,1,4,4)),p('parent',rect(5,5,35,25),{designMode:'independent',regionLabel:'2'}),p('after',rect(36,26,39,29))]),snapshot=structuredClone(original);let id=0;
 const r=mixed.splitMaterialRegion(original,'parent',[rect(5,5,20,25),rect(20,5,35,25)],()=>`child${++id}`);
 assert.deepEqual(original,snapshot);assert.deepEqual(r.map.parts.map(p=>p.id),['before','child1','child2','after']);
 assert.ok(manual.parseManualPartMap(r.map),'child metadata persists through the real strict parser');
 assert.deepEqual(r.children.map(p=>p.regionLabel),['2A','2B']);
 for(const child of r.children){assert.equal(child.parentId,'parent');assert.equal(child.material,'unknown');assert.equal(child.confirmed,false);assert.equal(child.selected,false);assert.equal(child.candidate,false);assert.equal(child.designMode,'linked');assert.equal(child.designGroup,'分区 2');}
 assert.equal(geometry.maskArea(geometry.combinePartMasks(r.children.map(p=>p.mask),'intersect')),0);
 assert.equal(geometry.maskArea(geometry.combinePartMasks(r.children.map(p=>p.mask))),geometry.maskArea(original.parts[1].mask));
 assert.equal(mixed.nextRegionNumber(r.map.parts),5);
});
test('material splits preserve parent holes, reject overlap, invalid dimensions and tiny fragments',()=>{
 const parent=geometry.combinePartMasks([rect(5,5,35,25),rect(11,11,15,15)],'subtract');
 const source=map([p('parent',parent)]);let n=0;
 const r=mixed.splitMaterialRegion(source,'parent',[rect(0,0,20,30),rect(20,0,40,30)],()=>`new${++n}`);
 assert.equal(geometry.maskArea(geometry.combinePartMasks(r.children.map(p=>p.mask))),geometry.maskArea(parent));
 assert.throws(()=>mixed.splitMaterialRegion(source,'parent',[rect(5,5,23,25),rect(20,5,35,25)]),/重叠/);
 assert.throws(()=>mixed.splitMaterialRegion(source,'parent',[rect(0,0,1,1),rect(20,5,35,25)]),/过小/);
 assert.throws(()=>mixed.splitMaterialRegion(source,'parent',[rect(5,5,20,25)]),/贯穿/);
 assert.throws(()=>mixed.splitMaterialRegion(source,'parent',[rect(5,5,20,25),geometry.encodePartMask(new Uint8Array(100).fill(1),10,10)]),/尺寸/);
});

const source=readFileSync(new URL('../components/smart-shoe-part-picker.tsx',import.meta.url),'utf8');
const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.React}}).outputText;
function editor(initial){
 const values=[],refs=[],props={source:{file:new File(['fixture'],'original.png'),url:'fixture'},value:initial,materials:['leather','mesh','foam'],hashSource:async()=> 'a'.repeat(64),onChange:v=>props.value=v};let si=0,ri=0;
 const React={Fragment:'fragment',createElement:(type,props,...children)=>({type,props:{...props,children}})};
 const hooks={useState:init=>{const i=si++;if(!(i in values))values[i]=typeof init==='function'?init():init;return[values[i],next=>values[i]=typeof next==='function'?next(values[i]):next];},useRef:init=>refs[ri++]??={current:init},useMemo:fn=>fn(),useEffect:()=>{}};
 const exports={};compileFunction(js,['require','exports','React'])(name=>name==='react'?hooks:name.endsWith('/material-learning-panel')?inactiveMaterialLearning:name.endsWith('/drawn-selection')?drawn:name.endsWith('/mixed-region-operations')?mixed:name.endsWith('/part-candidate-curation')?curation:name.endsWith('/part-region-conflicts')?conflicts:name.endsWith('/reviewed-shoe-regions')?reviewed:name.endsWith('/visible-material-regions')?visible:name.endsWith('/manual-shoe-parts')?manual:name.endsWith('/part-mask')?geometry:{ShoePartClient:class{constructor(){throw Error('This path must not load segmentation');}}},exports,React);
 const render=()=>{si=0;ri=0;return exports.SmartShoePartPicker(props)};render();values[1]='a'.repeat(64);values[2]={width:40,height:30};values[5]=false;
 const all=(node,fn,out=[])=>{if(Array.isArray(node)){node.forEach(n=>all(n,fn,out));return out;}if(!node||typeof node!=='object')return out;if(fn(node))out.push(node);all(node.props?.children,fn,out);return out;};
 const get=fn=>{const nodes=all(render(),fn);assert.equal(nodes.length,1);return nodes[0].props};
 const field=label=>get(n=>n.props?.['aria-label']===label),button=text=>get(n=>n.type==='button'&&n.props.children.includes(text));
 const stroke=points=>{const c=field('原鞋结构选区操作图'),target={getBoundingClientRect:()=>({left:0,top:0,width:40,height:30}),setPointerCapture:()=>{},hasPointerCapture:()=>false},event=(x,y)=>({button:0,pointerId:1,currentTarget:target,clientX:x,clientY:y});c.onPointerDown(event(...points[0]));for(const point of points.slice(1))c.onPointerMove(event(...point));c.onPointerUp(event(...points.at(-1)));};
 const draw=(x0,y0,x1,y1)=>stroke([[x0,y0],[x1,y0],[x1,y1],[x0,y1]]);
 return{props,render,field,button,draw,stroke};
}
test('actual candidate confirmation needs only material for upper or foam while rubber asks its visible surface type',()=>{
 for(const [material,expected]of [['leather','midfoot'],['foam','sidewall'],['rubber','unconfirmed']]){
  const e=editor(map([p('candidate',rect(5,5,30,24),{surface:'unconfirmed',material:'unknown',candidate:true,confirmed:false,selected:false})]));
  e.draw(10,10,10,10);e.field('当前部件材质').onChange({target:{value:material}});
  assert.equal(e.props.value.parts[0].surface,expected);assert.equal(e.props.value.parts[0].confirmed,false);
  if(material==='rubber')e.field('当前范围类型').onChange({target:{value:'sidewall'}});
  e.button('确认材质并参与设计').onClick();assert.equal(e.props.value.parts[0].selected,true);assert.equal(e.props.value.parts[0].confirmed,true);
 }
});
test('actual multi-material command splits disconnected candidate into unconfirmed A/B instead of inheriting leather',()=>{
 const joined=geometry.combinePartMasks([rect(4,7,16,24),rect(24,7,36,24)]);
 const e=editor(map([p('parent',joined,{regionLabel:'1'})]));e.draw(9,12,9,12);e.button('这里有多种材质').onClick();
 assert.deepEqual(e.props.value.parts.map(p=>p.regionLabel),['1A','1B']);assert.ok(e.props.value.parts.every(p=>p.material==='unknown'&&!p.confirmed&&!p.selected));assert.ok(!e.props.value.parts.some(p=>p.id==='parent'));
});
test('direct drawing stays available without loading a model and preservation requires no material guess',()=>{
 const e=editor();e.button('我直接圈范围').onClick();e.draw(5,6,26,24);assert.equal(e.props.value.parts.length,1);assert.equal(e.props.value.parts[0].material,'unknown');
 e.button('锁定并保留原样').onClick();assert.equal(e.props.value.parts[0].confirmed,true);assert.equal(e.props.value.parts[0].selected,false);assert.equal(e.props.value.parts[0].material,'unknown');
});
test('marking a continuous confirmed area as mixed immediately revokes its material, then a drawn boundary creates distinct child permissions',()=>{
 const e=editor(map([p('parent',rect(5,5,35,25),{regionLabel:'1'})]));e.draw(9,9,9,9);
 assert.equal(e.props.value.parts[0].selected,true,'inspection must not toggle an approved selection');
 e.button('这里有多种材质').onClick();assert.equal(e.props.value.parts[0].material,'unknown');assert.equal(e.props.value.parts[0].confirmed,false);assert.equal(e.props.value.parts[0].selected,false);
 e.button('沿交界画线').onClick();
 e.stroke([[20,3],[20,27]]);
 assert.deepEqual(e.props.value.parts.map(p=>p.regionLabel),['1A','1B']);assert.ok(e.props.value.parts.every(p=>p.material==='unknown'&&!p.selected&&!p.confirmed));assert.equal(geometry.maskArea(geometry.combinePartMasks(e.props.value.parts.map(p=>p.mask),'intersect')),0);
});
