import test from 'node:test';
import assert from 'node:assert/strict';
import {encodePartMask,maskAt,maskArea} from '../lib/part-mask.ts';
import {buildJointShoeAnalysis,jointMaskHash,validateJointShoeAnalysis,JOINT_MATERIAL_FAMILIES} from '../lib/joint-shoe-analysis.ts';

// Synthetic geometry and supplied classifier reports exercise the real joint
// contract. They are not new material-classification or segmentation accuracy.
const sourceHash='a'.repeat(64),width=16,height=16;
function rect(x0,y0,x1,y1){return encodePartMask(Uint8Array.from({length:width*height},(_,i)=>{const x=i%width,y=Math.floor(i/width);return x>=x0&&x<x1&&y>=y0&&y<y1?1:0;}),width,height);}
const left=rect(0,0,8,16),right=rect(8,0,16,16);
function part(id,mask,patch={}){return{id,name:id,kind:'surface',surface:'midfoot',material:'unknown',selected:false,confirmed:false,candidate:true,points:[],mask,...patch};}
function map(parts){return{version:2,flow:'drawn-regions-v4127',sourceHash,width,height,viewId:'left_outer',parts};}
function suggestion(material='film',status='known'){
 return{status,candidates:status==='insufficient'?[]:[{material,support:1}],evidence:status==='insufficient'?[]:[0,1,2].map((_,i)=>({sampleId:'sample-'+i,groupId:'shoe-'+i,sourceHash:String(i+1).repeat(64),distance:.02})),reason:status==='insufficient'?'纹理不足':'相似纹理候选，仍需核对'};
}
function overview(probes=[{id:'probe-1',bounds:{x:.1,y:.2,width:.2,height:.3},suggestion:suggestion('rubber')}]){return{sourceHash,width,height,probes};}
const input=(extra={})=>({sourceHash,width,height,...extra});
async function observation(mask,material='film',extra={}){return{sourceHash,maskHash:await jointMaskHash(mask),material:suggestion(material),...extra};}
async function confirmed(mask,material='film',extra={}){return{sourceHash,maskHash:await jointMaskHash(mask),materialConfirmation:{material,authority:'user-confirmation',recordId:'receipt-'+material},...extra};}

test('photo-first material overview works before any regions and always exposes seven evidence states without inventing geometry',async()=>{
 const result=await buildJointShoeAnalysis(input({photoOverview:overview(),sampleCoverage:{foam:{patches:0,sourceGroups:0},plastic:{patches:0,sourceGroups:0}}}));
 assert.deepEqual(result.materials.map(m=>m.id),Object.keys(JOINT_MATERIAL_FAMILIES));assert.equal(result.materials.length,7);
 assert.equal(result.materials.find(m=>m.id==='rubber').status,'initial-estimate');assert.equal(result.materials.find(m=>m.id==='rubber').evidence[0].kind,'photo-probe');
 const foam=result.materials.find(m=>m.id==='foam');assert.equal(foam.status,'undetermined');assert.match(foam.message,/缺少此类样本/);assert.match(foam.message,/不能据此说本鞋没有/);
 assert.deepEqual(result.layerGraph.layers,[]);assert.deepEqual(result.designTasks,[]);assert.equal(result.coreChecks[0].status,'unlocated-needs-review');assert.ok(result.coreChecks[0].message.includes('不等于不能设计'));assert.deepEqual(result.photoOverview,{status:'available',probeCount:1,usableProbeCount:1});
});

test('overview and actual part map must bind the current photo hash, size and normalized probe coordinates',async()=>{
 for(const bad of [
  input({photoOverview:{...overview(),sourceHash:'b'.repeat(64)}}),
  input({photoOverview:{...overview(),width:17}}),
  input({photoOverview:overview([{id:'bad',bounds:{x:.9,y:0,width:.3,height:.5},suggestion:suggestion()}])}),
  input({partMap:{...map([part('one',left)]),sourceHash:'b'.repeat(64)}}),
  input({width:100,height:20,partMap:map([part('one',left)])}),
  input({partMap:{flow:'scope-choice-v4138',mode:'positions',positions:{version:2,rows:[]}}}),
 ])await assert.rejects(buildJointShoeAnalysis(bad));
});

test('photo probes never become confirmed materials or edit permissions; insufficient evidence is not an absence verdict',async()=>{
 const result=await buildJointShoeAnalysis(input({photoOverview:overview([{id:'none',bounds:{x:0,y:0,width:1,height:1},suggestion:suggestion('film','insufficient')}])}));
 assert.ok(result.materials.every(m=>m.status==='undetermined'));assert.ok(result.materials.every(m=>m.message.includes('不能据此说本鞋没有')));assert.equal(result.photoOverview.usableProbeCount,0);assert.deepEqual(result.designTasks,[]);
});

test('actual overlay/textile pixel regions retain separate source-bound texture and role evidence, not automatic authorization',async()=>{
 const parts=[part('frame',left),part('textile',right)],observations={frame:await observation(left,'film',{role:{value:'overlay-frame',status:'suggested',basis:'观察到可见覆件'}}),textile:await observation(right,'mesh',{role:{value:'exposed-textile',status:'suggested',basis:'观察到露出织物'}})};
 const result=await buildJointShoeAnalysis(input({partMap:map(parts),observations,photoOverview:overview([]),requiredCoreRoles:['overlay-frame','exposed-textile']}));
 assert.deepEqual(result.layerGraph.layers.map(l=>l.role.value),['overlay-frame','exposed-textile']);assert.ok(result.layerGraph.layers.every(l=>l.boundaryStatus==='candidate'&&l.material.status==='initial-estimate'));assert.ok(result.coreChecks.every(c=>c.status==='located-candidate'));assert.equal(result.materials.find(m=>m.id==='plastic').status,'initial-estimate');assert.equal(result.materials.find(m=>m.id==='mesh').status,'initial-estimate');assert.deepEqual(result.designTasks,[]);
});

test('a role is not inferred from brand, name or a texture-material label',async()=>{
 const p=part('named',left,{name:'某品牌骨架'}),result=await buildJointShoeAnalysis(input({partMap:map([p]),observations:{named:await observation(left,'film')}}));
 assert.equal(result.layerGraph.layers[0].role.value,'unclassified');assert.equal(result.layerGraph.layers[0].role.status,'unresolved');assert.equal(result.coreChecks[0].status,'unlocated-needs-review');
});

test('stale and detached classifier reports cannot attach to a changed mask or create an orphaned region',async()=>{
 const old=await observation(right,'mesh',{role:{value:'exposed-textile',status:'suggested',basis:'旧范围'}});
 const result=await buildJointShoeAnalysis(input({partMap:map([part('one',left)]),observations:{one:old,removed:await observation(right)},suggestions:{one:suggestion('mesh')}}));
 assert.equal(result.layerGraph.layers[0].material.status,'unresolved');assert.equal(result.layerGraph.layers[0].role.value,'unclassified');assert.ok(result.materials.every(m=>m.status==='undetermined'));
 assert.ok(result.issues.some(i=>i.code==='stale-or-invalid-region-evidence'));assert.ok(result.issues.some(i=>i.code==='unbound-material-suggestion'));assert.ok(result.issues.some(i=>i.code==='orphaned-region-evidence'));assert.equal(result.layerGraph.layers.length,1);
});

test('explicit region confirmation outranks a differing prediction; unlocated core roles cannot block that confirmed region',async()=>{
 const p=part('verified',left,{confirmed:true,candidate:false,selected:true,material:'synthetic'}),result=await buildJointShoeAnalysis(input({partMap:map([p]),observations:{verified:await confirmed(left,'synthetic',{material:suggestion('mesh')})},requiredCoreRoles:['main-surface','overlay-frame']}));
 const layer=result.layerGraph.layers[0];assert.equal(layer.material.confirmed,'synthetic');assert.equal(layer.material.status,'user-confirmed');assert.equal(layer.role.value,'surface');assert.equal(result.materials.find(m=>m.id==='leather').status,'user-confirmed');assert.deepEqual(result.materials.find(m=>m.id==='leather').candidates,['synthetic']);
 assert.ok(result.issues.some(i=>i.code==='prediction-disagrees-with-user'));assert.ok(result.coreChecks.every(c=>c.status==='unlocated-needs-review'));assert.equal(result.designTasks.length,1);assert.equal(result.designTasks[0].material,'synthetic');assert.equal(result.designTasks[0].authority,'confirmed-selected-region');
});

test('original Logo and retained regions have pixel priority while the saved visible boundary remains unchanged',async()=>{
 const logoMask=rect(1,1,3,5),parts=[part('body',left,{confirmed:true,candidate:false,selected:true,material:'film'}),part('original-logo',logoMask,{kind:'logo',confirmed:true,candidate:false}),part('retained',right,{confirmed:true,candidate:false,material:'mesh'})],original=map(parts),before=structuredClone(original);
 const result=await buildJointShoeAnalysis(input({partMap:original,observations:{body:await confirmed(left)}})),task=result.designTasks.find(t=>t.partId==='body');
 assert.ok(task);assert.equal(task.excludedPixels,8);assert.equal(maskArea(task.mask),120);assert.equal(maskAt(task.mask,1.5/16,2.5/16),false);assert.equal(maskArea(result.layerGraph.layers.find(l=>l.partId==='body').mask),128);assert.deepEqual(original,before);
 assert.equal(result.layerGraph.layers.find(l=>l.partId==='original-logo').role.value,'protected-logo');assert.equal(result.layerGraph.layers.find(l=>l.partId==='original-logo').participation,'protected');assert.equal(result.layerGraph.overlaps[0].relation,'protection-priority');assert.equal(result.layerGraph.overlaps[0].priorityPartId,'original-logo');assert.ok(!result.designTasks.some(t=>t.partId==='original-logo'||t.partId==='retained'));
});

test('a fixed original-mark record stays protected even if its old candidate flag has not yet been cleared',async()=>{
 const mark=rect(1,1,3,5),parts=[part('body',left,{confirmed:true,candidate:false,selected:true,material:'film'}),part('mark',mark,{kind:'logo'})];
 const result=await buildJointShoeAnalysis(input({partMap:map(parts),observations:{body:await confirmed(left)}}));assert.equal(result.designTasks[0].excludedPixels,8);assert.equal(maskAt(result.designTasks[0].mask,1.5/16,2.5/16),false);assert.equal(result.layerGraph.layers[1].isProtected,true);
});

test('overlapping differently confirmed materials are unresolved visible boundaries and cannot become two design tasks',async()=>{
 const meshMask=rect(6,0,16,16),parts=[part('film',left,{confirmed:true,candidate:false,selected:true,material:'film'}),part('mesh',meshMask,{confirmed:true,candidate:false,selected:true,material:'mesh'})],result=await buildJointShoeAnalysis(input({partMap:map(parts),observations:{film:await confirmed(left),mesh:await confirmed(meshMask,'mesh')}}));
 assert.equal(result.designTasks.length,0);assert.ok(result.issues.some(i=>i.code==='confirmed-region-task-conflict'));assert.equal(result.layerGraph.overlaps[0].relation,'unresolved-visible-boundary');assert.equal(result.layerGraph.overlaps[0].area,32);
});

test('a mixed or repair-needed region is isolated without blocking another independently confirmed material',async()=>{
 const parts=[part('mixed',left,{confirmed:true,candidate:false,selected:true,material:'film'}),part('foam-wall',right,{confirmed:true,candidate:false,selected:true,surface:'sidewall',material:'foam'})];
 let result=await buildJointShoeAnalysis(input({partMap:map(parts),observations:{mixed:await confirmed(left,'film',{mixture:{status:'suspected',basis:'此范围含两个尚未分别绑定的可见表面'}}),['foam-wall']:await confirmed(right,'foam')}}));
 assert.equal(result.layerGraph.layers[0].material.status,'mixed-unresolved');assert.deepEqual(result.designTasks.map(t=>t.partId),['foam-wall']);assert.equal(result.materials.find(m=>m.id==='foam').status,'user-confirmed');
 result=await buildJointShoeAnalysis(input({partMap:map([{...parts[0],boundaryWarning:'边界仍需修正'},parts[1]]),observations:{mixed:await confirmed(left),['foam-wall']:await confirmed(right,'foam')}}));assert.deepEqual(result.designTasks.map(t=>t.partId),['foam-wall']);assert.ok(result.issues.some(i=>i.code==='boundary-needs-repair'));
});

test('claimed role confirmation does not confirm a candidate boundary or material',async()=>{
 const result=await buildJointShoeAnalysis(input({partMap:map([part('one',left)]),observations:{one:await observation(left,'film',{boundary:'user-confirmed',role:{value:'main-surface',status:'user-confirmed',basis:'该范围尚是候选'}})}}));
 assert.equal(result.layerGraph.layers[0].role.status,'suggested');assert.equal(result.layerGraph.layers[0].boundaryStatus,'candidate');assert.equal(result.coreChecks[0].status,'located-candidate');assert.deepEqual(result.designTasks,[]);
});

test('scaled part-map pixels stay in their own coordinate space and a changed snapshot is rejected on validation',async()=>{
 const current=input({width:160,height:160,partMap:map([part('one',left,{confirmed:true,candidate:false,selected:true,material:'film'})]),observations:{one:await confirmed(left)}}),result=await buildJointShoeAnalysis(current);
 assert.equal(result.width,160);assert.equal(result.designTasks[0].mask.width,16);assert.ok(await validateJointShoeAnalysis(result,current));
 const reverseKeys=value=>Array.isArray(value)?value.map(reverseKeys):value&&typeof value==='object'?Object.fromEntries(Object.entries(value).reverse().map(([k,v])=>[k,reverseKeys(v)])):value;
 assert.ok(await validateJointShoeAnalysis(JSON.parse(JSON.stringify(reverseKeys(result))),current),'a JSON backup may reorder object keys without changing the evidence');
 const tampered=structuredClone(result);tampered.designTasks[0].material='mesh';assert.equal(await validateJointShoeAnalysis(tampered,current),false);
 const changed={...current,partMap:map([part('one',right,{confirmed:true,candidate:false,selected:true,material:'film'})])};assert.equal(await validateJointShoeAnalysis(result,changed),false);
});

test('malformed evidence and impossible sample counts fail validation instead of manufacturing supported classes',async()=>{
 for(const extra of [
  {requiredCoreRoles:null},
  {sampleCoverage:{foam:{patches:1,sourceGroups:2}}},
  {sampleCoverage:{future:{patches:2,sourceGroups:1}}},
  {photoOverview:overview([{id:'bad',bounds:{x:0,y:0,width:1,height:1},suggestion:{...suggestion('film'),candidates:[{material:'plastic',support:1}]}}])},
 ])await assert.rejects(buildJointShoeAnalysis(input(extra)));
});

test('saved confirm/select flags and automatic prefilled retained material are not material-confirmation receipts',async()=>{
 const parts=[part('retained-default',left,{confirmed:true,candidate:false,selected:false,material:'film'}),part('selected-default',right,{confirmed:true,candidate:false,selected:true,material:'mesh'})];
 const result=await buildJointShoeAnalysis(input({partMap:map(parts),observations:{['retained-default']:await observation(left,'film'),['selected-default']:await observation(right,'mesh')}}));
 assert.ok(result.layerGraph.layers.every(layer=>layer.material.status==='initial-estimate'&&!layer.material.confirmed));assert.ok(result.materials.every(item=>item.status!=='user-confirmed'));assert.deepEqual(result.designTasks,[]);assert.ok(!result.issues.some(issue=>issue.code==='material-undetermined'&&issue.partIds.includes('retained-default')));
 const verified=await buildJointShoeAnalysis(input({partMap:map(parts),observations:{['retained-default']:await confirmed(left,'film',{materialConfirmation:{material:'film',authority:'confirmed-photo-record',recordId:'known-photo-record'}}),['selected-default']:await confirmed(right,'mesh')}}));
 assert.equal(verified.layerGraph.layers[0].material.status,'user-confirmed');assert.equal(verified.layerGraph.layers[0].participation,'retained');assert.deepEqual(verified.designTasks.map(task=>task.partId),['selected-default']);
});

test('an old exact-mask receipt cannot certify or overwrite a newly chosen different material',async()=>{
 const p=part('changed',left,{confirmed:true,candidate:false,selected:true,material:'mesh'}),before=structuredClone(p);
 const result=await buildJointShoeAnalysis(input({partMap:map([p]),observations:{changed:await confirmed(left,'film',{material:suggestion('film')})}}));
 assert.equal(result.layerGraph.layers[0].material.status,'unresolved');assert.equal(result.layerGraph.layers[0].material.selectedMaterial,'mesh');assert.equal(result.layerGraph.layers[0].material.confirmed,undefined);assert.ok(result.issues.some(issue=>issue.code==='material-confirmation-mismatch'));assert.deepEqual(result.designTasks,[]);assert.deepEqual(p,before);assert.ok(result.materials.every(item=>item.status!=='user-confirmed'));
});

test('naming overlapping cage and exposed-textile layers cannot substitute for actually separating their visible ranges',async()=>{
 const meshMask=rect(6,0,16,16),parts=[part('frame',left,{confirmed:true,candidate:false,selected:true,material:'film'}),part('window',meshMask,{confirmed:true,candidate:false,selected:true,material:'film'})];
 const result=await buildJointShoeAnalysis(input({partMap:map(parts),observations:{frame:await confirmed(left,'film',{role:{value:'overlay-frame',status:'user-confirmed',basis:'标为骨架范围'}}),window:await confirmed(meshMask,'film',{role:{value:'exposed-textile',status:'user-confirmed',basis:'标为露出织物范围'}})}}));
 assert.ok(result.issues.some(issue=>issue.code==='overlapping-material-layers'));assert.ok(result.layerGraph.layers.every(layer=>layer.boundaryStatus==='needs-repair'&&layer.material.status==='mixed-unresolved'));assert.deepEqual(result.designTasks,[]);assert.ok(result.materials.every(item=>item.status!=='user-confirmed'));
});
