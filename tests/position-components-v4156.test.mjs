import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compileFunction} from 'node:vm';
import ts from 'typescript';
import * as positions from '../lib/position-design.ts';
import * as semantics from '../lib/semantic-shoe-components.ts';
import {PART_MATERIALS} from '../lib/manual-shoe-parts.ts';
import {parseDesignIntentContract} from '../lib/design-intent-contract.ts';

const hash='a'.repeat(64);
const overlay={id:'frame-one',position:'upper',component:'overlay-frame',material:'film'};
const textile={id:'textile-one',position:'upper',component:'exposed-textile',material:'mesh'};
const selection=(rows=[overlay,textile])=>({version:2,flow:'position-materials-v4138',sourceHash:hash,rows});

test('semantic components share a coarse position but retain stable IDs, separate materials and conditional image boundaries',()=>{
 const value=selection(),before=structuredClone(value),frozen=positions.freezePositionSelection(value,hash);
 assert.deepEqual(frozen,value);assert.deepEqual(value,before);assert.deepEqual(positions.positionMaterialScope(frozen),{forefoot:['film','mesh'],midfoot:['film','mesh'],quarter:['film','mesh']});
 assert.deepEqual(positions.positionDesignMaterials(frozen),['film','mesh']);assert.equal(positions.designInputCount(positions.changeDesignScope(undefined,'positions',value)),2);
 const tasks=positions.positionColorIntent(frozen,'配色自由');assert.deepEqual(tasks.map(t=>t.partId),['frame-one','textile-one']);assert.ok(tasks.every(t=>t.mode==='independent'&&!('geometry' in t)));assert.equal(tasks[0].component,'overlay-frame');assert.match(tasks[0].scopeHint,/下层织物不属于/);
});

test('same-role components require distinct user labels and reject unstable IDs, mixed materials or fake masks',()=>{
 const bad=[
  selection([{...overlay},{...textile,id:overlay.id}]),
  selection([overlay,{...overlay,id:'frame-two'}]),
  selection([{...overlay,label:'黑色骨架'},{...overlay,id:'frame-two',label:'黑色骨架'}]),
  selection([{...overlay,label:'x'.repeat(61)}]),selection([{...overlay,note:'x'.repeat(161)}]),
  selection([{...overlay,material:'composite'}]),selection([{...overlay,material:'unknown'}]),
  selection([{...overlay,mask:{width:10,height:10,runs:[100]}}]),selection([{...overlay,component:'fixed-salomon-panel'}]),
  {...selection(),version:'2'},
 ];
 for(const value of bad)assert.throws(()=>positions.freezePositionSelection(value,hash));
 const labeled=selection([{...overlay,label:'黑色骨架'},{...overlay,id:'frame-two',label:'灰色骨架',material:'synthetic'}]);assert.equal(positions.freezePositionSelection(labeled,hash).rows.length,2);
 assert.throws(()=>positions.freezePositionSelection(labeled,'b'.repeat(64)),/不属于本次原鞋/);
});

test('row notes isolate colour, preserve and coverage; motif colour is not lost after a base-colour clause',()=>{
 const value=selection([{...overlay,note:'整片使用橙色，绘制一个黑色方块'},{...textile,note:'保留原色，只画蓝色小星星'}]);
 const tasks=positions.positionColorIntent(value,'风格自由');
 assert.deepEqual(tasks[0].requested,['橙色','黑色']);assert.equal(tasks[0].preserve,false);assert.equal(tasks[0].requirement,value.rows[0].note);
 assert.deepEqual(tasks[1].requested,['蓝色']);assert.equal(tasks[1].preserve,true);assert.equal(tasks[1].local,true);
 assert.ok(!tasks[0].globalIntent.includes('星星'));assert.ok(!tasks[1].globalIntent.includes('方块'));
});

test('role-targeted global text is assigned per component while shared prohibitions and independent Logo actions remain in planning',()=>{
 const value=selection(),raw='骨架整片使用蓝色；网面保留原色并画橙色小星星；后侧SALOMON字标改成绿色；不要覆盖原标；不添加鞋带；鞋舌保持原样';
 const planning=positions.semanticPositionPlanningIntent(value,raw);assert.doesNotMatch(planning,/骨架整片|网面保留/);assert.match(planning,/原Logo：后侧SALOMON字标/);assert.match(planning,/不要覆盖原标/);assert.match(planning,/不添加鞋带/);assert.match(planning,/鞋舌保持原样/);assert.deepEqual(parseDesignIntentContract(planning,true).conflicts,[]);
 const tasks=positions.positionColorIntent(value,raw);assert.match(tasks[0].globalIntent,/骨架整片/);assert.doesNotMatch(tasks[0].globalIntent,/网面|SALOMON|字标/);assert.match(tasks[1].globalIntent,/网面保留/);assert.doesNotMatch(tasks[1].globalIntent,/骨架|SALOMON|字标/);assert.deepEqual(tasks[0].requested,['蓝色']);assert.ok(tasks[1].requested.includes('橙色'));assert.equal(tasks[1].preserve,true);
});

test('exact user labels distinguish two overlay materials without a reference shoe template',()=>{
 const value=selection([{...overlay,label:'黑色骨架'},{...overlay,id:'frame-two',label:'灰色骨架',material:'synthetic'}]);
 const tasks=positions.positionColorIntent(value,'黑色骨架使用蓝色；灰色骨架使用红色；不要图案');
 assert.match(tasks[0].globalIntent,/黑色骨架/);assert.doesNotMatch(tasks[0].globalIntent,/灰色骨架/);assert.match(tasks[1].globalIntent,/灰色骨架/);assert.doesNotMatch(tasks[1].globalIntent,/黑色骨架/);assert.ok(tasks.every(t=>t.globalIntent.includes('不要图案')));
});

test('a row-specific colour does not bypass global only-colour limits and local contradictions stay local errors',()=>{
 assert.throws(()=>positions.positionColorIntent(selection([{...overlay,note:'画橙色小星星'}]),'只用蓝色'),/全局限定色组/);
 assert.throws(()=>positions.positionColorIntent(selection([{...textile,note:'整片改色'}]),''),/低覆盖/);
 assert.throws(()=>positions.positionColorIntent(selection([{...overlay,note:'保留原色；整片改色'}]),''),/冲突/);
});

test('legacy v1 selections retain exact schema, scope and source rejection; UI mode caches are not frozen into the task',()=>{
 const legacy={version:1,flow:'position-materials-v4138',sourceHash:hash,rows:[{position:'upper',material:'composite'}]};
 assert.deepEqual(positions.freezePositionSelection(legacy,hash),legacy);assert.equal(positions.semanticPositionPlanningIntent(legacy,'骨架蓝，网面保留'),'骨架蓝，网面保留');
 let scope=positions.changeDesignScope(undefined,'positions',legacy);scope=positions.changePositionInput(scope,2);scope=positions.savePositionInput(scope,selection());scope=positions.changePositionInput(scope,1);assert.deepEqual(scope.positions,legacy);scope=positions.changePositionInput(scope,2);assert.deepEqual(scope.positions,selection());
 assert.equal(positions.freezePositionSelection(scope.positions,hash).positionInputs,undefined);assert.throws(()=>positions.freezePositionSelection(scope.positions,'b'.repeat(64)),/不属于本次原鞋/);
});

const source=readFileSync(new URL('../components/position-material-picker.tsx',import.meta.url),'utf8');
const code=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022}}).outputText;
const jsx=(type,props)=>({type,props}),exports={};const dependencies={'react/jsx-runtime':{jsx,jsxs:jsx,Fragment:'fragment'},'../lib/position-design':positions,'../lib/manual-shoe-parts':{PART_MATERIALS},'../lib/semantic-shoe-components':semantics};
compileFunction(code,['exports','require'])(exports,name=>{assert.ok(dependencies[name],name);return dependencies[name];});
function walk(value,all=[]){if(Array.isArray(value))value.forEach(child=>walk(child,all));else if(value&&typeof value==='object'){if(value.type)all.push(value);walk(value.props?.children,all);}return all;}
function mount(initial){let value=initial;return{get value(){return value;},tree:()=>walk(exports.PositionMaterialPicker({value,onChange:next=>{value=next;}}))};}
const text=node=>typeof node==='string'?node:Array.isArray(node)?node.map(text).join(''):node&&typeof node==='object'?text(node.props?.children):'';

test('actual UI starts with no assumed shoe parts, then independently edits materials/notes and keeps row IDs stable',()=>{
 assert.doesNotMatch(source,/shoe-part-model|shoe-part-client|onnx|createImageBitmap|fetch\(/);
 const ui=mount(positions.changeDesignScope(undefined,'positions'));
 assert.equal(ui.tree().filter(node=>node.type==='fieldset').length,0);
 const button=name=>ui.tree().find(node=>node.type==='button'&&text(node)===name);
 const control=(kind,name)=>ui.tree().find(node=>node.type===kind&&node.props['aria-label']===name);
 button('添加要设计的部件').props.onClick();const id=ui.value.positions.rows[0].id;
 control('select','部件1类型').props.onChange({target:{value:'overlay-frame'}});control('select','部件1材质').props.onChange({target:{value:'film'}});control('textarea','部件1要求').props.onChange({target:{value:'整片使用蓝色'}});
 button('添加要设计的部件').props.onClick();control('select','部件2类型').props.onChange({target:{value:'exposed-textile'}});control('select','部件2材质').props.onChange({target:{value:'mesh'}});control('textarea','部件2要求').props.onChange({target:{value:'保留原底，只画橙色小星星'}});
 assert.equal(ui.value.positions.rows[0].id,id);assert.equal(ui.value.positions.version,2);assert.equal(positions.freezePositionSelection(ui.value.positions).rows.length,2);assert.ok(ui.value.positions.rows[0].note.includes('蓝色'));assert.ok(ui.value.positions.rows[1].note.includes('橙色'));
 control('textarea','部件1要求').props.onChange({target:{value:''}});assert.ok(!Object.hasOwn(ui.value.positions.rows[0],'note'));assert.equal(positions.freezePositionSelection(ui.value.positions).rows.length,2);
});

test('actual UI preserves old-position choices when switching; each semantic menu offers only single compatible materials',()=>{
 const old={version:1,flow:'position-materials-v4138',rows:[{position:'upper',material:'leather'}]},ui=mount(positions.changeDesignScope(undefined,'positions',old));
 const button=name=>ui.tree().find(node=>node.type==='button'&&text(node)===name);button('按部件直接设计').props.onClick();button('添加要设计的部件').props.onClick();
 let material=ui.tree().find(node=>node.type==='select'&&node.props['aria-label']==='部件1材质');assert.ok(!walk(material).some(node=>node.type==='option'&&node.props.value==='composite'));
 button('按大位置设计（旧）').props.onClick();assert.deepEqual(ui.value.positions,old);button('按部件直接设计').props.onClick();assert.equal(ui.value.positions.rows.length,1);
});
