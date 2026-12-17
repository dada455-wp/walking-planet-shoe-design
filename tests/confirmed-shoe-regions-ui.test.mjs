import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compileFunction} from 'node:vm';
import {createHash} from 'node:crypto';
import ts from 'typescript';
import {memoryIndexedDb} from './helpers/memory-indexeddb.mjs';
import * as manual from '../lib/manual-shoe-parts.ts';
import * as geometry from '../lib/part-mask.ts';
import * as visible from '../lib/visible-material-regions.ts';
import * as drawn from '../lib/drawn-selection.ts';
import * as mixed from '../lib/mixed-region-operations.ts';
import * as curation from '../lib/part-candidate-curation.ts';
import * as conflicts from '../lib/part-region-conflicts.ts';
import * as reviewed from '../lib/reviewed-shoe-regions.ts';
import * as confirmed from '../lib/confirmed-shoe-regions-store.ts';

const databases=new Map();globalThis.indexedDB={open(name){if(!databases.has(name))databases.set(name,memoryIndexedDb());return databases.get(name).open();}};
const width=32,height=24,bytes=Buffer.from('same original shoe pixels');
const original=()=>new File([bytes],'white-smooth-original.png',{type:'image/png'});
const sourceHash=createHash('sha256').update(bytes).digest('hex');
const mask=(left=2,right=16)=>geometry.encodePartMask(Uint8Array.from({length:width*height},(_,i)=>Number(i%width>=left&&i%width<right&&Math.floor(i/width)>2&&Math.floor(i/width)<22)),width,height);
const part=(patch={})=>({id:'hand_region',name:'白色光滑片',kind:'surface',surface:'midfoot',material:'leather',selected:false,confirmed:false,candidate:true,points:[],mask:mask(),regionLabel:'1',...patch});
const map=(patch={})=>({version:2,flow:'drawn-regions-v4127',sourceHash,width,height,viewId:'left_outer',parts:[part(patch)]});
const tick=()=>new Promise(resolve=>setTimeout(resolve,3));
let sequence=0;const account=()=>`confirmed-ui-${++sequence}`;
const text=node=>Array.isArray(node)?node.map(text).join(''):node&&typeof node==='object'?text(node.props?.children):node==null||typeof node==='boolean'?'':String(node);
function all(node,predicate,result=[]){if(Array.isArray(node))node.forEach(child=>all(child,predicate,result));else if(node&&typeof node==='object'){if(predicate(node))result.push(node);all(node.props?.children,predicate,result);}return result;}
const js=ts.transpileModule(readFileSync(new URL('../components/smart-shoe-part-picker.tsx',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.React}}).outputText;
function fixture({owner=account(),file=original(),value=map(),read=confirmed.readConfirmedShoeRegions,record=confirmed.recordConfirmedShoeRegions}={}){
 const values=[],refs=[],effects=[],memos=[],changes=[],listeners=new Map();let si=0,ri=0,ei=0,mi=0,dirty=true,tree;
 const props={accountId:owner,source:{file,url:'blob:original'},value,hashSource:async()=>sourceHash,onChange:next=>{props.value=next;changes.push(next);dirty=true;}};
 const context={drawImage(){},getImageData(_x,_y,w,h){return {data:new Uint8ClampedArray(w*h*4).fill(255),width:w,height:h};},createImageData(w,h){return this.getImageData(0,0,w,h);},putImageData(){},fillRect(){},fillText(){}};
 const canvas=()=>({width,height,getContext:()=>context,getBoundingClientRect:()=>({left:0,top:0,width,height})});
 const hooks={useState(init){const i=si++;if(!(i in values))values[i]=typeof init==='function'?init():init;return [values[i],next=>{const v=typeof next==='function'?next(values[i]):next;if(!Object.is(v,values[i])){values[i]=v;dirty=true;}}];},useRef:init=>(refs[ri++]??={current:init}),useMemo(fn,deps){const i=mi++,old=memos[i];if(!old||deps.some((v,n)=>!Object.is(v,old.deps[n])))memos[i]={deps,value:fn()};return memos[i].value;},useEffect(fn,deps){const i=ei++,old=effects[i];if(!old||deps.some((v,n)=>!Object.is(v,old.deps[n])))effects[i]={deps,fn,cleanup:old?.cleanup,pending:true};}};
 const fakeWindow={addEventListener(name,fn){const set=listeners.get(name)||new Set();set.add(fn);listeners.set(name,set);},removeEventListener(name,fn){listeners.get(name)?.delete(fn);},dispatchEvent(event){for(const fn of listeners.get(event.type)||[])fn(event);return true;}};
 const React={Fragment:'fragment',createElement:(type,p,...children)=>{if(type==='canvas'&&p?.ref&&!p.ref.current)p.ref.current=canvas();return {type,props:{...p,children}};}};
 let learningCalls=0;
 const modules={react:hooks,'../lib/drawn-selection':drawn,'../lib/mixed-region-operations':mixed,'../lib/manual-shoe-parts':manual,'../lib/part-mask':geometry,'../lib/part-candidate-curation':curation,'../lib/part-region-conflicts':conflicts,'../lib/reviewed-shoe-regions':reviewed,'../lib/visible-material-regions':visible,'../lib/confirmed-shoe-regions-store':{...confirmed,readConfirmedShoeRegions:read,recordConfirmedShoeRegions:record},'./joint-shoe-analysis-coordinator':{JointShoeAnalysisCoordinator:()=>null},'./material-learning-panel':{MaterialLearningPanel:()=>null,materialCandidateNames:()=>'',learnConfirmedMaterial:async()=>{learningCalls++;throw Error('smooth patch has no usable texture');}},'../lib/shoe-part-client':{ShoePartClient:class{constructor(){throw Error('confirmed reuse must not run a segmentation model');}}}};
 const exports={};compileFunction(js,['require','exports','React','window','document','createImageBitmap'])(name=>{assert.ok(modules[name],name);return modules[name];},exports,React,fakeWindow,{createElement:()=>canvas()},async()=>({width,height,close(){}}));
 const previousWindow=globalThis.window;globalThis.window=fakeWindow;
 const render=()=>{si=ri=ei=mi=0;dirty=false;tree=exports.SmartShoePartPicker(props);for(const effect of effects)if(effect.pending){effect.pending=false;effect.cleanup?.();effect.cleanup=effect.fn();}return tree;};
 const flush=async()=>{for(let i=0;i<25;i++){if(dirty)render();await tick();if(!dirty){await tick();if(!dirty)return;}}assert.fail('picker updates did not settle');};
 const button=label=>{const nodes=all(render(),n=>n.type==='button'&&text(n)===label);assert.equal(nodes.length,1,label);return nodes[0].props;};
 const select=()=>{const nodes=all(render(),n=>n.type==='button'&&n.props?.['aria-label']==='选择候选范围 1');assert.equal(nodes.length,1);nodes[0].props.onClick();render();};
 return {props,changes,render,flush,button,select,refresh:()=>fakeWindow.dispatchEvent({type:confirmed.CONFIRMED_SHOE_REGIONS_EVENT,detail:{account:props.accountId}}),body:()=>text(render()),learningCalls:()=>learningCalls,update:patch=>{Object.assign(props,patch);dirty=true;render();},close(){for(const effect of effects)effect.cleanup?.();if(previousWindow===undefined)delete globalThis.window;else globalThis.window=previousWindow;}};
}

test('the real picker saves confirmed boundary pixels when a smooth-photo texture extraction fails',async()=>{
 const f=fixture();try{await f.flush();assert.deepEqual(await confirmed.readConfirmedShoeRegions(f.props.accountId),[]);f.select();f.button('确认材质并参与设计').onClick();await f.flush();const [saved]=await confirmed.readConfirmedShoeRegions(f.props.accountId);assert.ok(saved);assert.deepEqual(saved.map.parts[0].mask,mask());assert.equal(saved.map.parts[0].material,'leather');assert.equal(f.learningCalls(),1);assert.equal(f.props.value.parts[0].confirmed,true);assert.match(f.body(),/已保存本图已确认边界与材质/);}finally{f.close();}
});

test('a saved same-photo map is previewed without mutation and applied only explicitly, with undo restoring the current map',async()=>{
 const owner=account(),file=original(),saved=await confirmed.recordConfirmedShoeRegions(owner,{original:file,map:map({confirmed:true,candidate:false,selected:true}),confirmedPartId:'hand_region',provenance:'user-confirmed'}),current=map({material:'mesh',mask:mask(18,30)}),f=fixture({owner,file,value:current});
 try{await f.flush();assert.equal(f.changes.length,0);f.button('预览已确认边界与材质').onClick();await f.flush();assert.equal(f.changes.length,0);assert.deepEqual(f.props.value,current);assert.match(f.body(),/仅预览保存快照/);f.button('应用此图已确认范围').onClick();await f.flush();assert.equal(f.changes.length,1);const candidate=f.props.value.parts.find(p=>p.candidate);assert.deepEqual(candidate.mask,mask());assert.equal(candidate.material,'leather');assert.equal(candidate.selected,false);assert.equal(candidate.confirmed,false);f.button('撤销').onClick();await f.flush();assert.deepEqual(f.props.value,current);assert.deepEqual(await confirmed.readConfirmedShoeRegions(owner),[saved]);}finally{f.close();}
});

test('keeping a suggested region unchanged never records its material or boundary as a human confirmation',async()=>{
 const f=fixture();try{await f.flush();f.select();f.button('锁定并保留原样').onClick();await f.flush();assert.deepEqual(await confirmed.readConfirmedShoeRegions(f.props.accountId),[]);assert.equal(f.learningCalls(),0);}finally{f.close();}
});

test('switching account while a confirmation hash is pending cannot save a late map into either account or show old success',async()=>{
 let release;const wait=new Promise(resolve=>{release=resolve;}),file=original();file.arrayBuffer=()=>wait;
 const owner=account(),other=account(),f=fixture({owner,file});try{await f.flush();f.select();f.button('确认材质并参与设计').onClick();f.update({accountId:other});release(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));await f.flush();assert.deepEqual(await confirmed.readConfirmedShoeRegions(owner),[]);assert.deepEqual(await confirmed.readConfirmedShoeRegions(other),[]);assert.doesNotMatch(f.body(),/已保存本图已确认/);}finally{f.close();}
});

test('a late previous-photo record lookup cannot display or apply its snapshot on the next photo',async()=>{
 const owner=account(),file=original(),saved=await confirmed.recordConfirmedShoeRegions(owner,{original:file,map:map({confirmed:true,candidate:false,selected:true}),confirmedPartId:'hand_region',provenance:'user-confirmed'});let release,calls=0;const wait=new Promise(resolve=>{release=resolve;}),f=fixture({owner,file,read:()=>++calls===1?wait:Promise.resolve([])});
 try{await f.flush();f.update({source:{file:new File(['other shoe'],'next.png'),url:'blob:next'},value:undefined});await f.flush();release([saved]);await f.flush();assert.doesNotMatch(f.body(),/同一原图已确认/);assert.equal(f.changes.length,0);}finally{f.close();}
});


test('a slower same-photo library read cannot roll the visible preview back after a newer correction',async()=>{
 const owner=account(),file=original(),old=await confirmed.recordConfirmedShoeRegions(owner,{original:file,map:map({name:'旧边界记录',confirmed:true,candidate:false,selected:true}),confirmedPartId:'hand_region',provenance:'user-confirmed'}),newer=await confirmed.recordConfirmedShoeRegions(owner,{original:file,map:map({name:'本人最新修正',confirmed:true,candidate:false,selected:true,mask:mask(18,30)}),confirmedPartId:'hand_region',provenance:'user-confirmed'});let release,calls=0;const wait=new Promise(resolve=>{release=resolve;}),f=fixture({owner,file,read:()=>++calls===1?wait:Promise.resolve([newer])});
 try{await f.flush();f.refresh();await f.flush();release([old]);await f.flush();f.button('预览已确认边界与材质').onClick();await f.flush();assert.match(f.body(),/本人最新修正/);assert.doesNotMatch(f.body(),/旧边界记录/);}finally{f.close();}
});


test('an old same-photo save rejection cannot overwrite the newer successful confirmation status',async()=>{
 let rejectOld,calls=0;const delayed=new Promise((_resolve,reject)=>{rejectOld=reject;}),f=fixture({record:(...args)=>++calls===1?delayed:confirmed.recordConfirmedShoeRegions(...args)});
 try{await f.flush();f.select();f.button('确认材质并参与设计').onClick();await f.flush();f.update({value:map({material:'mesh'})});await f.flush();f.select();f.button('确认材质并参与设计').onClick();await f.flush();assert.match(f.body(),/已保存本图已确认边界与材质/);rejectOld(Error('已有更新的确认，本次旧边界未覆盖新记录'));await f.flush();assert.match(f.body(),/已保存本图已确认边界与材质/);assert.doesNotMatch(f.body(),/本次旧边界未覆盖新记录/);assert.equal((await confirmed.readConfirmedShoeRegions(f.props.accountId))[0].map.parts[0].material,'mesh');}finally{f.close();}
});
