import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compileFunction} from 'node:vm';
import ts from 'typescript';
import {modules,makeOriginals,createRouteFixture} from './helpers/design-workflow-fixture.mjs';
import {restoreProtectedColors,restoreBackground,restoreEdgeDistance,originalRestorePalette,protectedRestoreBase,protectedRestoreLayout,AUTOMATIC_PROTECTED_RESTORE_FORMAT,AUTOMATIC_PROTECTED_RESTORE_SIZE,ORIGINAL_PART_RESTORE_FORMAT} from '../lib/protected-restore.ts';
function fixture(){
 const w=40,h=30,base=new Uint8ClampedArray(w*h*4),map=new Uint8ClampedArray(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4,body=x>=4&&x<36&&y>=5&&y<26,delta=(x+y)%2*12; base.set(body?[150+delta,120+delta,130+delta,255]:[255,255,255,255],i);map.set([255,0,255,255],i);if(x>=12&&x<23&&y>=10&&y<15)map.set([24,24,24,255],i);}
 return {w,h,base,map};
}
test('original color is restored over existing texture; outside pixels and alpha stay exact',()=>{
 const {w,h,base,map}=fixture(),before=[...base],r=restoreProtectedColors(base,map,w,h,[255,0,255],[[24,24,24]]);
 assert.equal(r.selectedPixels,55);assert.equal(r.changedPixels,55);assert.deepEqual([...base],before);
 for(let p=0;p<w*h;p++){const i=p*4;if(map[i+1]===0)assert.deepEqual([...r.pixels.slice(i,i+4)],[...base.slice(i,i+4)]);else{assert.ok(r.pixels[i]<40);assert.equal(r.pixels[i],r.pixels[i+1]);assert.equal(r.pixels[i+3],base[i+3]);}}
 assert.notEqual(r.pixels[(11*w+14)*4],r.pixels[(11*w+15)*4],'preserves texture contrast rather than copying flat generated pixels');
});
test('color map cannot adopt a photo, foreign beige on a black original, full-shoe fill or shifted background',()=>{
 const {w,h,base,map}=fixture();
 assert.throws(()=>restoreProtectedColors(base,base,w,h,[255,0,255],[[24,24,24]]),/局部原色/);
 const beige=new Uint8ClampedArray(map);for(let i=0;i<beige.length;i+=4)if(beige[i+1]!==0)beige.set([180,170,150,255],i);
 assert.throws(()=>restoreProtectedColors(base,beige,w,h,[255,0,255],[[24,24,24]]),/颜色与本款原鞋不符/);
 const shifted=new Uint8ClampedArray(map);for(let x=0;x<20;x++)shifted.set([24,24,24,255],x*4);
 assert.throws(()=>restoreProtectedColors(base,shifted,w,h,[255,0,255],[[24,24,24]]),/偏离/);
 assert.throws(()=>restoreProtectedColors(base,new Uint8ClampedArray(base.length).fill(255),w,h,[255,0,255],[[24,24,24]]),/局部原色/);
});
test('white canvas padding cannot falsely turn a valid protected color map into an out-of-shoe result',()=>{
 const {w,h,base,map}=fixture(),palette=[[24,24,24]],expected=restoreProtectedColors(base,map,w,h,[255,0,255],palette),bg=restoreBackground(base,w,h),padded=new Uint8ClampedArray(map);
 for(let p=0;p<bg.length;p++)if(bg[p])padded.set([255,255,255,255],p*4);
 const actual=restoreProtectedColors(base,padded,w,h,[255,0,255],palette);
 assert.ok(actual.ignoredBackgroundPixels>0);assert.deepEqual(actual.pixels,expected.pixels);assert.equal(actual.changedPixels,55);
});
test('small boundary spill is clipped from the current photo without moving a mask or touching background',()=>{
 const {w,h,base,map}=fixture(),palette=[[24,24,24]],expected=restoreProtectedColors(base,map,w,h,[255,0,255],palette),spilled=new Uint8ClampedArray(map);
 for(let x=5;x<25;x++)spilled.set([24,24,24,255],(4*w+x)*4);
 const actual=restoreProtectedColors(base,spilled,w,h,[255,0,255],palette);
 assert.equal(actual.clippedEdgePixels,20);assert.equal(actual.changedPixels,55);assert.deepEqual(actual.pixels,expected.pixels);
});
test('a mostly displaced field still fails even if its background pixels are close to the shoe',()=>{
 const {w,h,base,map}=fixture();for(let y=3;y<5;y++)for(let x=4;x<36;x++)map.set([24,24,24,255],(y*w+x)*4);
 assert.throws(()=>restoreProtectedColors(base,map,w,h,[255,0,255],[[24,24,24]]),/明显偏离/);
});
test('white original parts inside the shoe remain eligible instead of being discarded as canvas',()=>{
 const {w,h,base,map}=fixture();for(let p=0;p<w*h;p++)if(map[p*4+1]!==0)map.set([235,235,235,255],p*4);
 const actual=restoreProtectedColors(base,map,w,h,[255,0,255],[[235,235,235]]);assert.equal(actual.selectedPixels,55);assert.equal(actual.ignoredBackgroundPixels,0);assert.ok(actual.changedPixels>0);
});
test('alternative reserved key colors get the same bounded background treatment',()=>{
 const {w,h,base,map}=fixture();for(const key of [[0,255,0],[0,255,255]]){
  const next=new Uint8ClampedArray(map);for(let i=0;i<next.length;i+=4)if(next[i+1]===0)next.set([...key,255],i);
  const actual=restoreProtectedColors(base,next,w,h,key,[[24,24,24]]);assert.equal(actual.changedPixels,55);assert.deepEqual([...actual.pixels.slice(0,4)],[255,255,255,255]);
 }
});
test('boundary distance never extends the shoe or approves distant colored components',()=>{
 const {w,h,base}=fixture(),bg=restoreBackground(base,w,h),d=restoreEdgeDistance(bg,w,h,2);assert.equal(d[10*w+10],0);assert.equal(d[4*w+10],1);assert.ok(d[0]>2);
});
test('antialiased key/color edges are decoded as color coverage rather than foreign donor paint',()=>{
 const {w,h,base,map}=fixture();for(let i=0;i<map.length;i+=4)if(map[i+1]!==0)map.set([140,12,140,255],i);
 const r=restoreProtectedColors(base,map,w,h,[255,0,255],[[24,24,24]]),i=(12*w+15)*4;
 assert.ok(r.pixels[i]<base[i]);assert.ok(r.pixels[i]>24,'partial edge coverage keeps current shading');
 assert.equal(r.selectedPixels,55);assert.deepEqual([...r.pixels.slice(0,4)],[255,255,255,255]);
});
test('existing black openings keep their location and darkness instead of receiving generated white holes',()=>{
 const {w,h,base,map}=fixture(),i=(12*w+15)*4;base.set([0,0,0,255],i);
 const r=restoreProtectedColors(base,map,w,h,[255,0,255],[[24,24,24]]);
 assert.deepEqual([...r.pixels.slice(i,i+4)],[0,0,0,255]);
});
test('actual original palette excludes connected white background, while openings stay empty',()=>{
 const {w,h,base}=fixture(),original=new Uint8ClampedArray(base);
 for(let i=0;i<original.length;i+=4)if(original[i]!==255)original.set([24,24,24,255],i);
 assert.deepEqual(originalRestorePalette(original,w,h),[[24,24,24]]);
 const bg=restoreBackground(original,w,h);assert.equal(bg[0],1);assert.equal(bg[12*w+16],0);
});
test('single-frame canvas fits the current photo without stacking or stretching',()=>{
 assert.deepEqual(protectedRestoreLayout(1536,1024),{width:1536,height:1024,x:0,y:0,drawWidth:1536,drawHeight:1024});
 const r=protectedRestoreLayout(1107,613);assert.equal(r.drawWidth,1536);assert.ok(Math.abs(r.drawWidth/r.drawHeight-1107/613)<.002);assert.throws(()=>protectedRestoreLayout(0,10));
});
test('trailing legacy restores use the clean design; newer edits and current color restores are kept',()=>{
 const old=[{imageUrl:'clean-design',instruction:'preset'},{imageUrl:'first-broken',instruction:'preset'}];
 assert.equal(protectedRestoreBase('broken',old,'preset'),'clean-design');
 assert.equal(protectedRestoreBase('new-edited',[...old,{imageUrl:'broken',instruction:'ordinary edit'}],'preset'),'new-edited');
 assert.equal(protectedRestoreBase('current',[...old,{imageUrl:'broken',instruction:'preset',restoreVersion:'V4.97'}],'preset'),'current');
 assert.equal(protectedRestoreBase('no-history',undefined,'preset'),'no-history');
});

test('both real transports automatically restore every listed protected part with two inputs, never ask for a region',async()=>{
 const originals=makeOriginals(),current=new File(['current single-frame photo'],'current.png'),plan=modules.planDesignImages('restore_protected',originals,undefined,current,'left_outer');
 assert.deepEqual(JSON.parse(plan.fields.imageRoles),['CURRENT_TARGET','ORIGINAL_LEFT_OUTER']);
 assert.throws(()=>modules.planDesignImages('restore_protected',originals,undefined,current,'left_inner'));
 const route=createRouteFixture();
 function request(transport,format=AUTOMATIC_PROTECTED_RESTORE_FORMAT,roles=plan.fields.imageRoles){
  const form=new FormData();Object.entries({...plan.fields,imageRoles:roles,mode:'restore_protected',targetView:'left_outer',clientBuild:'V4.103',protectedRestoreFormat:format,protectedRestoreKey:'#FF00FF',transport,imageCount:String(plan.files.length),relayBaseUrl:'https://fixture.invalid/v1',relayApiKey:'fixture',styleDirective:'MUST_NOT_REPLAY_CREATION',dna:'MUST_NOT_REPLAY_DNA'}).forEach(([k,v])=>form.set(k,v));plan.files.forEach(f=>form.append('images',f));return new Request('https://site.invalid/api/design',{method:'POST',body:form});
 }
 const prepared=await route.POST(request('prepare-direct'));assert.equal(prepared.status,200);const p=await prepared.json();
 const relay=await route.POST(request('relay'));await relay.text();assert.equal(relay.status,200);assert.equal(route.outbound.length,1);assert.equal(route.outbound[0].prompt,p.prompt);assert.equal(route.outbound[0].body.get('size'),AUTOMATIC_PROTECTED_RESTORE_SIZE);
 for(const phrase of [/CURRENT_TARGET IS THE ONLY CANVAS/,/normal photographic image/,/No segmentation or part-ID image/,/complete shoe tongue/,/whole original collar-wrap/,/Quicklace/,/visible lining/,/ground-contact outsole/,/Original eyelet rims/,/metal Logos/,/decorative thin cords/,/ordinary removable laces/i,/never adopts generated shoe pieces/])assert.match(p.prompt,phrase);
 assert.ok(p.prompt.includes(modules.PROTECTED_RESTORE_RULE_TEXT));assert.match(p.prompt,/textile, mesh, knit, leather or synthetic/);
 assert.doesNotMatch(p.prompt,/MUST_NOT_REPLAY|MASTER DESIGN TASK|AUTOMATIC_PROTECTED_COLOR_V1|AUTOMATIC_PROTECTED_PARTS_V2|reserved key color|RESTORE_PART_BOARD/);
 assert.deepEqual(route.outbound[0].body.getAll('image[]').map(f=>f.name),plan.files.map(f=>f.name));
 for(const transport of ['prepare-direct','relay']){const rejected=await route.POST(request(transport,''));assert.equal(rejected.status,400);assert.match((await rejected.json()).error,/不需要手动选区/);}
 const reversed=await route.POST(request('prepare-direct',AUTOMATIC_PROTECTED_RESTORE_FORMAT,'["ORIGINAL_LEFT_OUTER","CURRENT_TARGET"]'));assert.equal(reversed.status,409);
 assert.equal(route.outbound.length,1,'invalid requests never reach the service');
});

const page=readFileSync(new URL('../app/page.tsx',import.meta.url),'utf8'),ast=ts.createSourceFile('page.tsx',page,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
function extract(name){let text;const visit=n=>{if(ts.isFunctionDeclaration(n)&&n.name?.text===name)text=n.getText(ast);ts.forEachChild(n,visit);};visit(ast);assert.ok(text,name);return text;}
function restoreApp({prepareError=false,mergeError=false,late=false,history=undefined,unchanged=false,seed={},paused=false}={}){
 const initial={id:'fixture',imageUrl:'current-design',name:'keep-name',generationTheme:'keep-theme',dna:'old plan',viewVersion:modules.VIEW_CONTRACT_VERSION,views:['current-design','inner-design','heels-design'],viewStatus:['ready','ready','ready','waiting','waiting'],originals:makeOriginals(),designSurfaceIds:['midfoot','heel'],revisionDesignSurfaceIds:['midfoot','heel'],revisionScopeStatus:'recorded-edits',laceTreatment:'recolor',laceEdited:true,masterRevision:2,revisionHistory:history,...seed};
 const state={current:[initial]},calls=[],merges=[],messages=[],preparations=[];const update=(id,fn)=>state.current=state.current.map(d=>d.id===id?fn(d):d);
 const ctx={...modules,setViewTaskCount:()=>{},d:initial,picks:[0],prompt:'',draftsRef:state,fiveViewRuns:{current:new Set()},generationStarted:{current:false},pausedDraftIdsRef:{current:new Set(paused?['fixture']:[])},setDraftPaused:(id,value)=>{ctx.pausedDraftIdsRef.current[value?'add':'delete'](id);},runStateRef:{current:paused?'paused':'idle'},RESTORE_TONGUE_COLLAR_PROMPT:'restore-preset',setWorkflowState:value=>{ctx.runStateRef.current=value;},setMessage:m=>messages.push(m),updateDraft:update,updateDraftDurably:async(id,fn)=>update(id,fn),upgradeFiveViewDraft:async d=>d,waitForDraft:async()=>true,dataUrlToFile:async(s,n)=>new File([s],n),exactImageSignature:async s=>s,setPrompt:()=>{},setPicks:()=>{},setDraftRevisionPrompts:()=>{},
   ORIGINAL_PART_RESTORE_FORMAT,
   prepareMeasuredProtectedRestore:async(source,original)=>{preparations.push(source);assert.equal(original,initial.originals[0].file);if(prepareError)throw new Error('prepare failed');return new File(['paired evidence board'],'auto.png');},
  callDesignApiWithGeometry:async(fields,files)=>{calls.push({fields,files});if(late)state.current=state.current.map(d=>({...d,imageUrl:'newer-design',views:['newer-design',...d.views.slice(1)],masterRevision:3}));return 'automatic-restore-sheet';},
   compositeMeasuredProtectedRestore:async(source,original,image)=>{merges.push({source,original,image});assert.equal(original,initial.originals[0].file);if(mergeError)throw new Error('invalid map');return {image:unchanged?source:'bounded-composite',parts:[{name:'完整鞋舌',changed:unchanged?0:20}]};}
 };
 const code=ts.transpileModule(['draftInnerPolicy','revise','reviseUnlocked'].map(extract).join('\n'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
 const app=compileFunction(code+';return {revise};',Object.keys(ctx))(...Object.values(ctx));return {app,state,calls,merges,messages,initial,preparations,ctx};
}

test('one click with no selection adopts only the automatic composite and preserves design identity and undo',async()=>{
 const r=restoreApp();await r.app.revise([0],'restore-preset',r.initial,'independent');
 assert.equal(r.calls.length,1,r.messages.join(';'));assert.equal(r.merges.length,1);assert.deepEqual(r.preparations,['current-design']);
  assert.equal(r.calls[0].fields.mode,'restore_protected');assert.equal(r.calls[0].fields.styleDirective,'');assert.equal(r.calls[0].fields.dna,'');assert.equal(r.calls[0].fields.clientBuild,'V4.154');assert.equal(r.calls[0].fields.protectedRestoreFormat,ORIGINAL_PART_RESTORE_FORMAT);
 assert.deepEqual(JSON.parse(r.calls[0].fields.imageRoles),['CURRENT_TARGET','ORIGINAL_LEFT_OUTER']);
 const d=r.state.current[0];assert.equal(d.imageUrl,'bounded-composite');assert.equal(d.views[0],d.imageUrl);assert.equal(d.masterRevision,3);
  assert.equal(d.name,r.initial.name);assert.equal(d.laceEdited,true);assert.equal(d.laceTreatment,'recolor');assert.deepEqual(d.revisionDesignSurfaceIds,['midfoot','heel']);assert.equal(d.revisionScopeStatus,'recorded-edits');assert.equal(d.revisionHistory[0].imageUrl,'current-design');assert.equal(d.revisionHistory[0].restoreVersion,'V4.154');
  assert.match(r.messages.at(-1),/从本款原鞋取色.*完整鞋舌/);
});

test('failed preparation, failed automatic map and late responses keep the current image',async()=>{
 const prep=restoreApp({prepareError:true});await prep.app.revise([0],'restore-preset',prep.initial,'independent');assert.equal(prep.calls.length,0);assert.equal(prep.state.current[0].imageUrl,'current-design');
 const failed=restoreApp({mergeError:true});await failed.app.revise([0],'restore-preset',failed.initial,'independent');assert.equal(failed.state.current[0].imageUrl,'current-design');assert.equal(failed.state.current[0].masterRevision,2);assert.equal(failed.state.current[0].revisionHistory,undefined);assert.equal(failed.state.current[0].protectedRestoreAttempt.imageUrl,'automatic-restore-sheet');assert.equal(failed.state.current[0].protectedRestoreAttempt.status,'rejected');
 const late=restoreApp({late:true});await late.app.revise([0],'restore-preset',late.initial,'independent');assert.equal(late.merges.length,0);assert.equal(late.state.current[0].imageUrl,'newer-design');
});

test('the visible button directly restores without an editor, manual mask or selection argument',()=>{
 assert.doesNotMatch(page,/ProtectedRestorePicker|protectedRestoreOpen|restoreSelection|assertProtectedRestoreSelection/);
 assert.match(page,/onClick=\{\(\) => void revise\(\[0\], RESTORE_TONGUE_COLLAR_PROMPT,d,'independent'\)\}/);
 assert.match(extract('callDesignApi'),/fields.mode==='restore_protected'\?AUTOMATIC_PROTECTED_RESTORE_SIZE:'1536x1024'/);
});

test('automatic restoration returns one candidate without a whole-shoe geometry retry',async()=>{
 let calls=0;const ctx={prepareOriginalDetailEvidence:async(fields,files)=>({fields,files}),callDesignApi:async()=>{calls++;return 'result';},assertGeneratedGeometry:async()=>{throw new Error('must not retry a restoration');}};
 const code=ts.transpileModule(extract('callDesignApiWithGeometry'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
 const fn=compileFunction(code+';return callDesignApiWithGeometry;',Object.keys(ctx))(...Object.values(ctx));assert.equal(await fn({mode:'restore_protected'},[]),'result');assert.equal(calls,1);
});

test('actual restore controller retries legacy damage from the pre-restore design, not the broken image',async()=>{
 const r=restoreApp({history:[{imageUrl:'clean-pre-restore-design',instruction:'restore-preset'}]});
 await r.app.revise([0],'restore-preset',r.initial,'independent');assert.deepEqual(r.preparations,['clean-pre-restore-design']);assert.equal(r.merges[0].source,'clean-pre-restore-design');assert.equal(r.state.current[0].imageUrl,'bounded-composite');
});

test('old left-outer-only designs restore without requiring a medial original or upgrading their view protocol',async()=>{
 const outer=makeOriginals().find(p=>p.viewId==='left_outer');
 const r=restoreApp({seed:{viewVersion:'target-canvas-v3',originals:[outer],views:[],viewStatus:[]}});
 await r.app.revise([0],'restore-preset',r.initial,'independent');
 assert.equal(r.calls.length,1,r.messages.join(';'));assert.equal(r.state.current[0].imageUrl,'bounded-composite');assert.equal(r.state.current[0].viewVersion,'target-canvas-v3');
 assert.deepEqual(JSON.parse(r.calls[0].fields.imageRoles),['CURRENT_TARGET','ORIGINAL_LEFT_OUTER']);
});
test('legacy restore accepts documented unlabeled first-outer original but never borrows an explicitly different role',async()=>{
 const photo=makeOriginals()[0];
 assert.equal(modules.protectedRestoreOriginal([{file:photo.file}])[0].viewId,'left_outer');
 assert.throws(()=>modules.protectedRestoreOriginal([{viewId:'left_inner',file:photo.file}]),/左外侧/);
 assert.throws(()=>modules.protectedRestoreOriginal([photo,photo]),/重复/);
 for(const transport of ['prepare-direct','relay']){
  const plan=modules.planDesignImages('restore_protected',[photo],undefined,new File(['current'],'current.png'),'left_outer');assert.equal(plan.files.length,2);
 }
});
test('unchanged return is reported locally and does not claim success, revise history or discard completed views',async()=>{
 const r=restoreApp({unchanged:true});await r.app.revise([0],'restore-preset',r.initial,'independent');
 assert.equal(r.state.current[0].imageUrl,'current-design');assert.equal(r.state.current[0].masterRevision,2);assert.equal(r.state.current[0].revisionHistory,undefined);assert.equal(r.state.current[0].views[1],'inner-design');
  const notice=modules.getProtectedRestoreNotice('fixture');assert.equal(notice.status,'unchanged');assert.match(notice.text,/没有产生原色变化.*保留当前图/);
});
test('actual rejection reason stays visible beside the button and in the saved view failure',async()=>{
 const r=restoreApp({mergeError:true});await r.app.revise([0],'restore-preset',r.initial,'independent');
 assert.match(r.messages.at(-1),/invalid map/);assert.match(modules.getProtectedRestoreNotice('fixture').text,/invalid map/);assert.equal(modules.getProtectedRestoreNotice('fixture').status,'error');assert.equal(r.state.current[0].viewFailureMessages[0],'invalid map');
});
test('missing original has a visible reason and never calls the paid image service',async()=>{
 const r=restoreApp({seed:{originals:[]}});await r.app.revise([0],'restore-preset',r.initial,'independent');
 assert.equal(r.calls.length,0);assert.equal(r.state.current[0].imageUrl,'current-design');assert.match(modules.getProtectedRestoreNotice('fixture').text,/对应左外侧原鞋/);assert.equal(modules.getProtectedRestoreNotice('fixture').status,'error');
});
test('an explicitly clicked restore clears stale per-design pause without restarting another active queue',async()=>{
 const r=restoreApp({paused:true});await r.app.revise([0],'restore-preset',r.initial,'independent');
 assert.equal(r.ctx.pausedDraftIdsRef.current.has('fixture'),false);assert.equal(r.ctx.runStateRef.current,'idle');assert.equal(r.calls.length,1);
});
test('an active queue pause is respected and visibly explains why no image request has started',async()=>{
 const r=restoreApp({paused:true});r.ctx.generationStarted.current=true;let resume;
 r.ctx.waitForDraft=()=>new Promise(resolve=>{resume=resolve;});
 // Recompile with the controllable wait, keeping the actual page functions.
 const code=ts.transpileModule(['draftInnerPolicy','revise','reviseUnlocked'].map(extract).join('\n'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
 const app=compileFunction(code+';return {revise};',Object.keys(r.ctx))(...Object.values(r.ctx));
 const pending=app.revise([0],'restore-preset',r.initial,'independent');await new Promise(resolve=>setImmediate(resolve));
 assert.equal(r.ctx.runStateRef.current,'paused');assert.equal(r.calls.length,0);assert.match(modules.getProtectedRestoreNotice('fixture').text,/已暂停/);
 resume(false);await pending;assert.equal(r.calls.length,0);
});
test('a busy different view cannot silently swallow a restore click',async()=>{
 const r=restoreApp();r.ctx.fiveViewRuns.current.add('fixture');modules.reportProtectedRestore('fixture','done','previous action');
 await r.app.revise([0],'restore-preset',r.initial,'independent');assert.equal(r.calls.length,0);assert.match(modules.getProtectedRestoreNotice('fixture').text,/尚未提交恢复/);
});
