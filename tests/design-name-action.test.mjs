import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { compileFunction } from 'node:vm';
import ts from 'typescript';
import { buildDistinctDesignName } from '../lib/design-naming.ts';
import { designTitleCandidates } from '../lib/design-title-catalog.ts';
import { designNameColours, executedDesignNameMotifs } from '../lib/design-name-evidence.ts';
import { normalizeNameHistory, mergeNameHistory } from '../lib/design-name-history.ts';

const page=readFileSync(new URL('../app/page.tsx',import.meta.url),'utf8');
const ast=ts.createSourceFile('page.tsx',page,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
const actual=name=>{
 let source;const walk=n=>{if(ts.isFunctionDeclaration(n)&&n.name?.text===name)source=n.getText(ast);ts.forEachChild(n,walk);};walk(ast);
 assert.ok(source,name);return source;
};
function harness({history,account='owner',loaded=true,legacy=false}={}) {
 const draft=Object.freeze({id:'old-draft',name:'旧意新生',...(legacy?{}:{generationTheme:'original-generation-identity'}),batch:1,
   paletteContract:{name:'白底蓝',colors:'蓝＋白'},primaryStyle:'简约',masterRevision:4,imageUrl:'original:master',
   views:['master','inner','heels','pair','top'],viewStatus:Array(5).fill('done'),originalDetailReviews:['approved'],
   designHypothesis:{layers:[],semanticCues:[]},productionPlan:{surface:'frozen'},styleDirective:'frozen prompt',clientBuild:'V4.69'});
 const draftsRef={current:[draft]};const historyRef={current:history};const saves=[],messages=[];
 const context={d:draft,draftsRef,account:{id:account},nameHistoryAccountRef:{current:'owner'},recoveryLoaded:{current:loaded},
   designNameHistoryRef:historyRef,nameReservationsRef:{current:new Set()},libraryEntries:[],colorRelationFamilies:[],
   buildDistinctDesignName,designNameColours,executedDesignNameMotifs,normalizeNameHistory,mergeNameHistory,
   setMessage:m=>messages.push(m),setDrafts:()=>{},latestRecovery:{current:undefined},
   invalidateOriginalDetailReviews:(before,after)=>{for(const key of Object.keys(before).filter(k=>!['name','generationTheme'].includes(k)))assert.deepEqual(after[key],before[key],key);return after;},
   recoverySnapshot:next=>({drafts:next,designNameHistory:historyRef.current}),queueRecoveryWrite:next=>{saves.push(structuredClone(next));return Promise.resolve();},
 };
 const source=['recordDesignNames','updateDraftDurably','suggestActiveName'].map(actual).join('\n');
 const code=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
 const click=compileFunction(code+'\nreturn suggestActiveName;',Object.keys(context))(...Object.values(context));
 return {click,draft,draftsRef,historyRef,saves,messages,context};
}
test('actual change-name action persists consecutive unique names without changing images, contracts or generation identity',()=>{
 const h=harness();const names=[];
 for(let i=0;i<12;i++){h.click();names.push(h.draftsRef.current[0].name);}
 assert.equal(new Set(names).size,12);assert.equal(h.saves.length,12);
 assert.equal(h.saves.at(-1).drafts[0].name,names.at(-1));
 assert.equal(h.draft.name,'旧意新生');assert.equal(h.draftsRef.current[0].generationTheme,h.draft.generationTheme);
 assert.ok(names.every(n=>h.historyRef.current.names.includes(n)));
 assert.ok(h.messages.every(m=>m.includes('图片保持不变')));
});
test('legacy draft captures its old image-facing name once across repeated user renames',()=>{
 const h=harness({legacy:true});h.click();h.click();assert.equal(h.draftsRef.current[0].generationTheme,h.draft.name);
});
test('action cannot use another account history or run before recovery is loaded',()=>{
 for(const options of [{account:'another-user'},{loaded:false}]){const h=harness(options);h.click();assert.equal(h.saves.length,0);assert.strictEqual(h.draftsRef.current[0],h.draft);}
});
test('unavailable suggestions retain the existing title and never start or fail image work',()=>{
 const h=harness();const candidates=designTitleCandidates({poeticRoots:[],serial:1,mainColor:'蓝',paletteColors:['蓝','白'],style:'简约'});
 h.context.nameReservationsRef.current=new Set(candidates.map(c=>c.name));h.click();
 assert.equal(h.saves.length,0);assert.strictEqual(h.draftsRef.current[0],h.draft);assert.match(h.messages[0],/直接输入/);
});
test('future history survives a user rename verbatim, with session reservations still preventing repeats',()=>{
 const history={version:99,names:['opaque'],future:{keep:true}};const h=harness({history});h.click();const first=h.draftsRef.current[0].name;h.click();
 assert.strictEqual(h.historyRef.current,history);assert.notEqual(h.draftsRef.current[0].name,first);
});
test('rendered control invokes only display naming and shows blank titles as editable',()=>{
 assert.match(page,/onClick=\{suggestActiveName\}>换个名字/);
 assert.match(page,/item\.name \|\| '待命名'/);
 assert.doesNotMatch(actual('suggestActiveName'),/fetch\(|generate\(|revise\(|buildDesignNaming\(/);
});
