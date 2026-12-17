import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';

// Executes the actual components with a small hook/JSX harness. No browser, network or image model.
function component(path){
 const source=readFileSync(new URL('../'+path,import.meta.url),'utf8');let allocations=0,slot=0;const state=[];
 const runtime={jsx:(type,props)=>{allocations++;return{type,props};},jsxs:(type,props)=>{allocations++;return{type,props};},Fragment:'fragment'};
 const hooks={useMemo:f=>f(),useState:initial=>{const id=slot++;if(!(id in state))state[id]=typeof initial==='function'?initial():initial;return[state[id],value=>{state[id]=typeof value==='function'?value(state[id]):value;}];}};
 const req=name=>name==='react'?hooks:name==='react/jsx-runtime'?runtime:name==='@/lib/library-dna'?{matchesLibraryFilters:(entry,filters)=>!filters.query||entry.name.includes(filters.query),libraryTiers:{},sourceCategories:[]}:name==='@/lib/design-execution'?{designExecutionParentNames:[],inferDesignExecutionProfile:()=>({parentDna:'fixture'})}:new Proxy({},{get:(_t,key)=>String(key)});
 const exports={};new Function('require','exports',ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText)(req,exports);
 return {render(name,props){slot=0;allocations=0;const tree=exports[name](props);return{tree,allocations};}};
}
function nodes(tree){const found=[];function walk(node){if(Array.isArray(node))node.forEach(walk);else if(node&&typeof node==='object'){found.push(node);walk(node.props?.children);}}walk(tree);return found;}
const entries=Array.from({length:500},(_,i)=>({id:'row-'+i,name:'月色资料'+i,category:'theme',status:'active',summary:'UI负载测试',emotion:[],palette:[],techniques:[],cultureElements:[],materialFit:[],creativeRisk:.1,trendScore:0}));
const props={open:false,onOpenChange:()=>{},entries,onReload:async()=>{},onNotice:()=>{},onAnalyze:async()=>{},onAnalyzeAll:async()=>{},analyzingIds:[],batchAnalyzing:false};

test('20 task switches do not allocate any closed-library list elements or inspect its entries',()=>{
 const c=component('components/design-library.tsx');
 const unreadable=new Proxy(entries,{get(target,key){if(key==='filter'||key===Symbol.iterator)throw Error('closed list inspected');return Reflect.get(target,key);}});
 for(let i=0;i<20;i++){const result=c.render('DesignLibrary',{...props,entries:unreadable});assert.equal(result.tree,null);assert.equal(result.allocations,0);}
});
test('opening the library still shows its contents and closing it preserves filter state',()=>{
 const c=component('components/design-library.tsx');const opened=c.render('DesignLibrary',{...props,open:true});assert.ok(opened.allocations>5000);
 const input=nodes(opened.tree).find(n=>n.props?.['aria-label']==='搜索设计 DNA');assert.ok(input);input.props.onChange({target:{value:'月色资料4'}});
 assert.equal(c.render('DesignLibrary',props).tree,null);
 const reopened=c.render('DesignLibrary',{...props,open:true});assert.equal(nodes(reopened.tree).find(n=>n.props?.['aria-label']==='搜索设计 DNA').props.value,'月色资料4');
});
test('an open unsaved library editor survives closing the library sheet',()=>{
 const c=component('components/design-library.tsx'),opened=c.render('DesignLibrary',{...props,open:true});
 const button=nodes(opened.tree).find(n=>Array.isArray(n.props?.children)&&n.props.children.includes('新增内容'));assert.ok(button);button.props.onClick();
 const closing=c.render('DesignLibrary',props);assert.notEqual(closing.tree,null);assert.ok(nodes(closing.tree).some(n=>n.type==='Dialog'&&n.props.open===true));
});
test('closed card details build only their summary and expanded details use current task data',()=>{
 const c=component('components/deferred-details.tsx');let builds=0,task='first';const props={summary:'本稿整鞋构图',children:()=>{builds++;return task;}};
 for(let i=0;i<20;i++)c.render('DeferredDetails',props);assert.equal(builds,0);
 let r=c.render('DeferredDetails',props);r.tree.props.onToggle({currentTarget:{open:true}});
 r=c.render('DeferredDetails',props);assert.equal(builds,1);assert.equal(r.tree.props.children[1],'first');
 task='latest';r=c.render('DeferredDetails',props);assert.equal(r.tree.props.children[1],'latest');
 r.tree.props.onToggle({currentTarget:{open:false}});c.render('DeferredDetails',props);assert.equal(builds,2);
});
test('the history uses deferred read-only panels and the closed development log is gated',()=>{
 const page=readFileSync(new URL('../app/page.tsx',import.meta.url),'utf8');assert.equal((page.match(/<DeferredDetails /g)||[]).length,9);assert.match(page,/logDialog && developmentLog\.map/);
 for(const label of ['本稿整鞋构图','选区设计安排','本稿实际设计 DNA','本款设计执行步骤','修改本款设计稿'])assert.ok(page.includes(label));
});
