import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compileFunction} from 'node:vm';
import ts from 'typescript';
import {PART_MATERIALS} from '../lib/manual-shoe-parts.ts';
import {encodePartMask} from '../lib/part-mask.ts';
import {buildJointShoeAnalysis,jointMaskHash} from '../lib/joint-shoe-analysis.ts';

// Actual pure React render and event handlers. Supplied geometry/evidence are
// contract fixtures, not a claim about photograph-recognition accuracy.
const source=readFileSync(new URL('../components/joint-shoe-analysis-panel.tsx',import.meta.url),'utf8');
const code=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022}}).outputText;
const jsx=(type,props)=>({type,props}),exports={};
compileFunction(code,['exports','require'])(exports,name=>{assert.ok(['react/jsx-runtime','../lib/manual-shoe-parts'].includes(name),name);return name==='react/jsx-runtime'?{jsx,jsxs:jsx,Fragment:'fragment'}:{PART_MATERIALS};});
const render=props=>exports.JointShoeAnalysisPanel(props);
function walk(value,all=[]){if(Array.isArray(value))value.forEach(child=>walk(child,all));else if(value&&typeof value==='object'){if(value.type)all.push(value);walk(value.props?.children,all);}return all;}
const text=value=>typeof value==='string'||typeof value==='number'?String(value):Array.isArray(value)?value.map(text).join(''):value&&typeof value==='object'?text(value.props?.children):'';
const sourceHash='a'.repeat(64),width=80,height=16;
function mask(index){return encodePartMask(Uint8Array.from({length:width*height},(_,i)=>Math.floor((i%width)/8)===index?1:0),width,height);}
function part(index,extra={}){return{id:'region-'+index,name:'本鞋部件'+index,regionLabel:String(index+1),kind:'surface',surface:'midfoot',material:'unknown',selected:false,confirmed:false,candidate:true,points:[],mask:mask(index),...extra};}
const input=parts=>({sourceHash,width,height,partMap:{version:2,flow:'drawn-regions-v4127',sourceHash,width,height,viewId:'left_outer',parts},requiredCoreRoles:['main-surface','overlay-frame','exposed-textile']});

test('empty and busy panel states identify missing evidence without implying successful analysis',()=>{
 const empty=render({}),busy=render({busy:true});
 assert.match(text(empty),/尚未获得本图的材质初判与部件核对报告/);assert.match(text(busy),/报告尚未完成/);
 assert.equal(walk(busy).find(n=>n.props.role==='status').type,'p');
 assert.equal(empty.props.style.fontSize,16);assert.doesNotMatch(text(empty)+text(busy),/识别成功|完整理解|可靠识别/);
});

test('seven concise material states distinguish known receipts from unverified defaults and photo candidates',async()=>{
 const parts=[part(0,{material:'film',confirmed:true,candidate:false}),part(1,{material:'foam',confirmed:true,candidate:false})],args=input(parts);
 args.observations={['region-1']:{sourceHash,maskHash:await jointMaskHash(parts[1].mask),materialConfirmation:{material:'foam',authority:'user-confirmation',recordId:'explicit-receipt'}}};
 args.photoOverview={sourceHash,width,height,probes:[{id:'photo-probe',bounds:{x:.1,y:.1,width:.2,height:.2},suggestion:{status:'ambiguous',candidates:[{material:'mesh',support:.6}],evidence:[],reason:'未核实照片候选'}}]};
 const analysis=await buildJointShoeAnalysis(args),tree=render({analysis}),nodes=walk(tree),chips=nodes.find(n=>n.props['aria-label']==='七类材质初判').props.children;
 assert.equal(chips.length,7);assert.match(text(chips),/发泡棉 · 本人已核/);assert.match(text(chips),/网面 · 初判待核/);assert.match(text(chips),/塑料 · 待判断/);
 assert.match(text(tree),/已填塑料/);assert.match(text(tree),/尚未核实/);assert.match(text(tree),/不表示没有这种材料/);
 assert.doesNotMatch(text(tree),new RegExp(sourceHash+'|explicit-receipt|photo-probe|region-1|joint-shoe-analysis-v1'));
});

test('actual region buttons only locate their original part and do not mutate materials, masks or authority',async()=>{
 const analysis=await buildJointShoeAnalysis(input([part(0)])),before=structuredClone(analysis),selected=[];
 const button=walk(render({analysis,onSelect:id=>selected.push(id)})).find(n=>n.type==='button');
 assert.equal(button.props['aria-label'],'定位部件 1 本鞋部件0');button.props.onClick();
 assert.deepEqual(selected,['region-0']);assert.deepEqual(analysis,before);assert.match(text(render({analysis})),/载体尚未识别/);
 assert.doesNotMatch(source,/useEffect|useState|recordSample|fetch\(|onChange|onConfirm/);
});

test('main region table is capped at six actual ranges and additional/protected ranges stay in details',async()=>{
 const parts=Array.from({length:8},(_,i)=>part(i));parts.push(part(8,{kind:'logo'}),part(9,{selected:false,confirmed:true,candidate:false}));
 const tree=render({analysis:await buildJointShoeAnalysis(input(parts))}),nodes=walk(tree),main=nodes.find(n=>n.type==='table'&&n.props['aria-label']==='主要部件与范围状态'),other=nodes.find(n=>n.type==='table'&&n.props['aria-label']==='其他范围与保护部件');
 assert.equal(walk(main).filter(n=>n.type==='tr').length,7);assert.equal(walk(other).filter(n=>n.type==='tr').length,5);
 const details=nodes.find(n=>n.type==='details'&&text(n.props.children[0]).startsWith('其他范围与保护部件'));
 assert.equal(details.props.open,undefined);assert.match(text(details),/原标保护范围/);assert.match(text(details),/保留原鞋/);
});

test('unlocated structure is expressed in Chinese as a review need; repeated issue codes combine region numbers',async()=>{
 const analysis=await buildJointShoeAnalysis(input([part(0),part(1)]));analysis.issues.push({code:'same-review',severity:'review',partIds:['region-0'],message:'这一类边界需要核对'},{code:'same-review',severity:'review',partIds:['region-1'],message:'这一类边界需要核对'});
 const tree=render({analysis}),visible=text(tree);
 assert.equal(visible.split('这一类边界需要核对').length-1,1);assert.match(visible,/范围 1、2：这一类边界需要核对/);
 assert.match(visible,/主体表面：尚未定位，需补查或补圈/);assert.match(visible,/覆件／骨架/);assert.match(visible,/露出织物／网面/);
 assert.match(visible,/不取消其他已确认部件的设计/);assert.doesNotMatch(visible,/main-surface|overlay-frame|exposed-textile|结构核对通过|整鞋不可设计/);
});
