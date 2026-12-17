import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compileFunction} from 'node:vm';
import {createHash} from 'node:crypto';
import ts from 'typescript';
import * as views from '../lib/design-views.ts';
import {workflow,makeOriginals} from './helpers/design-workflow-fixture.mjs';
const hash=async file=>createHash('sha256').update(Buffer.from(await file.arrayBuffer())).digest('hex');
const photos=()=>views.originalViews.map(view=>({viewId:view.id,file:new File([view.id],`${view.id}.png`)}));
test('one left-outer canvas can start a master; duplicates, wrong slots and legacy right views still fail',()=>{
 const all=photos(),outer=all.slice(0,1);
 assert.equal(views.validMasterOriginalSet(outer),true);assert.equal(views.validOriginalSet(outer),false);
 assert.deepEqual(views.planDesignImages('master',outer).files,[outer[0].file]);
 assert.deepEqual(JSON.parse(views.planDesignImages('master',outer).fields.imageRoles),['ORIGINAL_LEFT_OUTER']);
 assert.equal(views.validMasterOriginalSet([all[1]]),false);assert.equal(views.validMasterOriginalSet([all[0],all[0]]),false);
 const wrong=[all[0],{...all[1],viewId:'right_outer'}];assert.equal(views.validMasterOriginalSet(wrong),false);
 const swapped=[...all];[swapped[3],swapped[4]]=[swapped[4],swapped[3]];assert.equal(views.validMasterOriginalSet(swapped),false);
 const snapshot=views.snapshotMasterOriginals(outer);outer[0]={...outer[0],file:new File(['other'],'other.png')};assert.equal(snapshot[0].file,all[0].file);
});
test('partial master sources cannot silently become five views, revisions or invented target canvases',()=>{
 const outer=photos().slice(0,1);
 assert.match(views.fiveViewOriginalsNotice(outer),/左内侧.*2个角度/);
 assert.throws(()=>views.planDesignImages('view',outer,'master',undefined,'left_inner'),/补充/);
 for(const mode of ['modify','repair']){
  const local=views.planDesignImages(mode,outer,'master','current','left_outer');
  assert.deepEqual(local.files,['current',outer[0].file,'master']);assert.deepEqual(JSON.parse(local.fields.imageRoles),['CURRENT_TARGET','ORIGINAL_LEFT_OUTER','DESIGN_MASTER']);
  assert.throws(()=>views.planDesignImages(mode,outer,'master','current','left_inner'),/补充/);
 }
 assert.throws(()=>views.planDesignImages('redesign',outer,undefined,'current','left_outer'),/补充/);
 assert.equal(views.isDeliverable(['master'],['passed'],['left_outer']),false);
 assert.equal(views.canUpgradeFiveViewDraft(views.VIEW_CONTRACT_VERSION,outer),false);
 const four=photos().slice(0,4);assert.equal(views.validOriginalSet(four),true);assert.equal(views.fiveViewOriginalsNotice(four),'');
});
test('supplementation checks the exact outer digest and adds only missing original views',async()=>{
 const all=photos(),frozen=all.slice(0,2),uploaded=all.map(p=>({...p}));uploaded[1]={viewId:'left_inner',file:new File(['replacement inner'],'different.png')};
 const before=[...frozen],digest=await hash(frozen[0].file),result=views.supplementMasterOriginals(frozen,uploaded,digest,digest);
 assert.equal(result.length,5);assert.equal(result[1].file,frozen[1].file);assert.deepEqual(frozen,before);assert.equal(views.validOriginalSet(result),true);
 assert.throws(()=>views.supplementMasterOriginals(frozen,uploaded,digest,'b'.repeat(64)),/不一致/);
 assert.throws(()=>views.supplementMasterOriginals(frozen,uploaded,'',''),/不一致/);
});
test('actual master planning and both request transports accept one outer photo without adding missing photos',async()=>{
 const originals=makeOriginals().slice(0,1),r=await workflow({count:1,originals,protectedRevision:139,materials:['leather'],surfaces:['midfoot'],uiDefaults:true,automaticDesignMix:false});
 assert.equal(r.calls.length,1,r.messages.join(';'));const c=r.calls[0];assert.equal(c.prepareStatus,200);assert.equal(c.relayStatus,200);
 assert.equal(r.drafts[0].originals.length,1);assert.equal(r.drafts[0].originals[0].viewId,'left_outer');
 const roles=JSON.parse(c.fields.imageRoles);assert.ok(roles.includes('ORIGINAL_LEFT_OUTER'));assert.ok(!roles.includes('ORIGINAL_LEFT_INNER'));assert.ok(!roles.includes('ORIGINAL_PAIR_HEELS'));
});
const page=readFileSync(new URL('../app/page.tsx',import.meta.url),'utf8');
function pageFunction(name,context){const ast=ts.createSourceFile('page.tsx',page,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);let found;const walk=n=>{if(ts.isFunctionDeclaration(n)&&n.name?.text===name)found=n;else ts.forEachChild(n,walk);};walk(ast);assert.ok(found);const js=ts.transpileModule(found.getText(ast),{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText;return compileFunction(js+';return '+name,Object.keys(context))(...Object.values(context));}
test('actual explicit per-draft action supplements only its target and never overwrites an existing angle',async()=>{
 const all=photos(),one={id:'one',name:'主稿一',imageUrl:'image-one',originals:all.slice(0,1),viewStatus:['ready','waiting','waiting','waiting','waiting']},other={...one,id:'other',imageUrl:'image-other',originals:all.slice(0,1)};
 const draftsRef={current:[one,other]},messages=[],busy=[],context={...views,draftsRef,uploads:all,uploadBusyRef:{current:false},generationStarted:{current:false},fiveViewRuns:{current:new Set()},setUploadBusy:v=>busy.push(v),setMessage:s=>messages.push(s),detailEvidenceHash:hash,updateDraftDurably:async(id,fn)=>{draftsRef.current=draftsRef.current.map(d=>d.id===id?fn(d):d);}};
 await pageFunction('supplementDraftOriginals',context)(one);assert.equal(draftsRef.current[0].originals.length,5);assert.equal(draftsRef.current[1],other);assert.equal(draftsRef.current[0].imageUrl,'image-one');assert.deepEqual(busy,[true,false]);
 context.uploads=[{viewId:'left_outer',file:new File(['wrong shoe'],'wrong.png')},...all.slice(1)];context.draftsRef={current:[one,other]};
 await pageFunction('supplementDraftOriginals',context)(one);assert.equal(context.draftsRef.current[0],one);assert.match(messages.at(-1),/不一致/);
});
function uploadHarness(initial){
 let uploads=initial;const revoked=[],feedback=[],resets=[];
 const context={uploads,uploadBusyRef:{current:false},setUploadBusy(){},setUploadFeedback:m=>feedback.push(m),uploadAngles:views.originalViews.map(v=>v.label),originalViews:views.originalViews,compressImage:async f=>f,detailEvidenceHash:hash,URL:{createObjectURL:()=> 'new-file-url',revokeObjectURL:u=>revoked.push(u)},setUploads:fn=>uploads=fn(uploads),EMPTY_STRUCTURE_PROFILE:{},initialDesignSurfaceIds:[]};
 for(const name of ['setSelectedMaterials','setOriginalLogoPlan','setClosureSystem','setLaceZones','setStructureProfile','setSpatialGoal','setDesignPriority','setLaceTreatment','setAutomaticDesignMix','setSelectedDesignSurfaces'])context[name]=value=>resets.push([name,value]);
 return{run:pageFunction('setUploadAt',context),uploads:()=>uploads,feedback,revoked,resets};
}
test('replacing an existing outer with a different shoe clears only current upload angles and preserves frozen draft files',async()=>{
 const original=photos(),uploads=original.map((p,i)=>({...p,url:'old-url-'+i,name:p.file.name})),frozen=views.snapshotMasterOriginals(uploads),h=uploadHarness(uploads);
 await h.run(0,new File(['different outer'],'new-shoe.png'));
 assert.equal(h.uploads().filter(Boolean).length,1);assert.equal(h.uploads()[0].viewId,'left_outer');assert.equal(h.revoked.length,5);assert.match(h.feedback.at(-1).text,/其他旧角度已清空/);
 assert.equal(frozen.length,5);assert.equal(frozen[1].file,original[1].file);assert.equal(await frozen[0].file.text(),'left_outer');
});
test('first outer preserves angles uploaded earlier; adding angles and reuploading identical outer preserve design settings',async()=>{
 const original=photos(),early=Array(5).fill(undefined);early[1]={...original[1],url:'inner-url',name:'inner'};
 const first=uploadHarness(early);await first.run(0,original[0].file);assert.equal(first.uploads().filter(Boolean).length,2);assert.equal(first.uploads()[1],early[1]);
 const initial=[{...original[0],url:'outer-url',name:'outer'},undefined,undefined,undefined,undefined];
 const same=uploadHarness(initial);await same.run(0,original[0].file);assert.equal(same.resets.length,0);
 const addition=uploadHarness(initial);await addition.run(1,original[1].file);assert.equal(addition.resets.length,0);assert.equal(addition.uploads()[0],initial[0]);
});
