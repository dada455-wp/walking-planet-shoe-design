import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';
import {openStyleReferences,setOpenStyleSelection,compileOpenStyle} from '../lib/open-style-plan.ts';
import {workflow} from './helpers/design-workflow-fixture.mjs';
test('10 sources, 14 immutable originals, 30 axes; no video or unverified candidate',()=>{assert.equal(openStyleReferences.length,10);assert.equal(new Set(openStyleReferences.map(r=>r.id)).size,10);let n=0;for(const r of openStyleReferences){assert.notEqual(r.id,'XHS6-002');assert.equal(r.method.variant_axes.length,3);for(const i of r.images){n++;assert.equal(createHash('sha256').update(readFileSync(new URL('../public/open-style-v483/'+i.path,import.meta.url))).digest('hex'),i.sha256)}}assert.equal(n,14)});
test('actual generateBatch → draft → both transports, all methods, same shoe and palette',async()=>{
 const evidence=[];
 for(const row of openStyleReferences){
 const result=await workflow({count:1,materials:['leather','synthetic'],surfaces:['midfoot','quarter'],intent:setOpenStyleSelection('仅用蓝色系，保持鞋带原样',row.method.id),uiDefaults:true});
 assert.equal(result.calls.length,1,result.messages.join(';'));const c=result.calls[0];
 assert.equal(result.drafts[0].designHypothesis.openStylePlan.methodId,row.method.id);
 assert.deepEqual(JSON.parse(JSON.stringify(result.drafts[0])).designHypothesis.openStylePlan,result.drafts[0].designHypothesis.openStylePlan);
 assert.equal(result.drafts[0].referenceImageKey,undefined);
 assert.equal(c.prepareStatus,200);assert.equal(c.relayStatus,200);assert.equal(c.prompt,c.outboundPrompt);assert.ok(c.prompt.includes('OPEN_STYLE_V1 '+row.method.id));
 assert.ok(!c.prompt.includes(row.source.url));assert.ok(!c.prompt.includes(row.source.author));assert.ok(c.fields.styleDirective.length<=5900);
 evidence.push(c.prompt.match(/OPEN_STYLE_V1[^\n]+/)[0]);
 }
 assert.equal(new Set(evidence).size,10);
});
test('axis and route alter executable geometry; saved plans stay frozen and isolated',()=>{
 const h={scope:{surfaces:['midfoot'],keepLogo:true},layers:[{id:'base',medium:'original',role:'retained-anchor',dependsOn:[],resourceIds:['base'],instruction:'原色背景'}],selected:{},assumptions:[]};
 const make=(axis,route='surface')=>compileOpenStyle(h,setOpenStyleSelection('', 'broad_path_clusters',axis,route),['leather']);
 const a=make(0),b=make(1),c=make(2,'symbol');assert.notEqual(a.layers.at(-1).instruction,b.layers.at(-1).instruction);assert.notEqual(a.layers.at(-1).instruction,c.layers.at(-1).instruction);
 const saved=JSON.parse(JSON.stringify(a));assert.deepEqual(compileOpenStyle(saved,setOpenStyleSelection('','pattern_solid_counterpoint'),['leather']),saved);b.openStylePlan.targetRegions.push('heel');assert.deepEqual(a.openStylePlan.targetRegions,['midfoot']);
 assert.throws(()=>compileOpenStyle(h,setOpenStyleSelection('','broad_path_clusters'),['mesh']),/尚未调用/);
});
test('pure protected mesh stops without paid requests',async()=>{const r=await workflow({count:1,materials:['mesh'],surfaces:['midfoot'],intent:setOpenStyleSelection('','broad_path_clusters'),uiDefaults:true});assert.equal(r.calls.length,0);assert.match(r.messages.join(';'),/不适配/)});

test('all 30 axes and both routes are executable differences on the same input',()=>{
 const h={scope:{surfaces:['midfoot'],keepLogo:true},layers:[{id:'base',medium:'original',role:'retained-anchor',dependsOn:[],resourceIds:['base'],instruction:'原色背景'}],selected:{},assumptions:[]};
 for(const row of openStyleReferences){const tasks=[];for(const route of ['surface','symbol'])for(let axis=0;axis<3;axis++){const out=compileOpenStyle(h,setOpenStyleSelection('',row.method.id,axis,route),['leather']);tasks.push(out.layers.at(-1).instruction);assert.equal(out.openStylePlan.axisId,row.method.variant_axes[axis].id);}assert.equal(new Set(tasks).size,6);}
});
