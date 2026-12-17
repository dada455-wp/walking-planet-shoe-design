import test from 'node:test';import assert from 'node:assert/strict';import {bindRegionSubject168} from '../lib/concrete-surface-execution.ts';
const subject={motif:'蝴蝶',silhouette:'双翼与触角',construction:'翼内对称斑纹'};
const h={layers:[{id:'hero',medium:'surface',role:'primary',illustratedSubject:subject}]};
const row=(material,layerIds=['hero'])=>({partId:'a',number:1,colors:['蓝'],layerIds,appearance:'',coverage:'',review:'pending-image-review',material});
const plan=regions=>({version:'position-components-v4156',sourceHash:'x',regions});
test('subject and its identifiable geometry survive in the authorized compatible region',()=>{let p=plan([row('mesh'),row('film')]);bindRegionSubject168(h,p);assert.equal(p.regions[0].shape,undefined);assert.match(p.regions[1].shape,/蝴蝶.*双翼与触角.*翼内对称斑纹/);assert.match(p.regions[1].shape,/本区实际可绘面/)});
test('no compatible region or explicit conflicting drawing stops rather than expanding permission',()=>{assert.throws(()=>bindRegionSubject168(h,plan([row('suede'),row('mesh')])),/尚未调用生图/);assert.throws(()=>bindRegionSubject168(h,plan([{...row('film'),namedTreatment:true,shape:'一个黑色方块'}])),/明确任务冲突/)});
import {workflow} from './helpers/design-workflow-fixture.mjs';import {changeDesignScope} from '../lib/position-design.ts';import {compileConcreteSurfaceExecution,compilePositionExecution} from '../lib/concrete-surface-execution.ts';
test('168 server recomputes the same subject-bearing position plan as client',async()=>{
 const selection={version:2,flow:'position-materials-v4138',rows:[{id:'a',position:'upper',component:'overlay-frame',material:'film',note:''}]};
 const r=await workflow({count:1,seed:184,numberedRevision:156,materials:[],surfaces:[],uiDefaults:true,automaticDesignMix:false,intent:'【构图参考:free】',originalPartMap:changeDesignScope(undefined,'positions',selection)});
 const d=r.drafts[0],h=structuredClone(d.designHypothesis);delete h.concreteSurfacePlan;
 const l=h.layers.find(x=>x.role==='primary'&&x.medium==='surface');assert.ok(l);l.illustratedSubject={family:'animal',motif:'蝴蝶',silhouette:'双翼与触角',construction:'翼内斑纹',origin:'automatic',executionKey:'x'};
 const compiled=compileConcreteSurfaceExecution(h,undefined,true,d.positionSelection,168,'');
 const expected=compiled.concreteSurfacePlan.partExecution;assert.match(JSON.stringify(expected),/蝴蝶/);
 assert.deepEqual(compilePositionExecution(d.positionSelection,compiled.originalComponentPlan,168),expected);
});
import {DETAIL_REVIEW_VERSION,originalDetailChecklist,reviewDisposition} from '../lib/original-detail-review.ts';
test('168 human review requires subject item while v4 remains a valid legacy record',()=>{const b={protocol:'p',target:'left_outer',originalHash:'a',resultHash:'b',authorityKey:'c'},pt={x:.5,y:.5,zoom:2};const observations=Object.fromEntries(originalDetailChecklist(b.target,false,false).map(x=>[x.id,{verdict:'matched',note:'核对一致',original:pt,result:pt}]));const old={...b,version:'original-detail-review-v4',reviewedAt:'now',observations};assert.equal(reviewDisposition(old,b),'matched');const newer={...old,version:DETAIL_REVIEW_VERSION};assert.equal(reviewDisposition(newer,b),'pending');newer.observations.subject_composition={verdict:'matched',note:'主体已核对',original:pt,result:pt};assert.equal(reviewDisposition(newer,b),'matched')});

test('168 separates low coverage mesh from selected foam subject and never emits encoded marker in region actions',async()=>{
 const selection={version:2,flow:'position-materials-v4138',rows:[{id:'a',position:'sidewall',component:'main-surface',material:'foam',note:''},{id:'b',position:'upper',component:'exposed-textile',material:'mesh',note:''}]};
 const r=await workflow({count:1,seed:184,numberedRevision:156,materials:[],surfaces:[],uiDefaults:true,automaticDesignMix:false,intent:'【构图参考:free】',originalPartMap:changeDesignScope(undefined,'positions',selection)});assert.ok(r.drafts[0],r.messages.join('\n'));
 const d=r.drafts[0],h=structuredClone(d.designHypothesis);delete h.concreteSurfacePlan;const l=h.layers.find(x=>x.role==='primary'&&x.medium==='surface');l.illustratedSubject={family:'animal',motif:'蝴蝶',silhouette:'双翼',construction:'翼内斑纹',origin:'automatic',executionKey:'x'};
 const compiled=compileConcreteSurfaceExecution(h,undefined,true,d.positionSelection,168,'');const rows=compiled.concreteSurfacePlan.partExecution.regions;assert.match(rows.find(x=>x.material==='foam').shape,/蝴蝶/);assert.doesNotMatch(rows.find(x=>x.material==='mesh').shape,/蝴蝶|SUBJECT168|%E/);assert.match(rows.find(x=>x.material==='mesh').coverage,/低覆盖/);assert.doesNotMatch(JSON.stringify(rows),/SUBJECT168|%E[0-9A-F]/);
});

