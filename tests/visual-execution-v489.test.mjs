import test from 'node:test';
import assert from 'node:assert/strict';
import {workflow} from './helpers/design-workflow-fixture.mjs';
import {researchDna,setResearchDnaSelection} from '../lib/research-dna.ts';
import {isVisualExecutionDetail} from '../lib/visual-execution-detail.ts';

test('46 existing analyses carry independent executable silhouettes, not measured source coverage',()=>{
 assert.equal(researchDna.rows.length,46);
 const geometries=new Set();
 for(const row of researchDna.rows){const e=row.reconstruction.executionDetail;assert.equal(e.status,'designer-authored-proposal-not-source-measurement');assert.ok(e.geometry.length>20);assert.ok(e.check.length>10);assert.match(e.coverage,/建议/);geometries.add(e.geometry);}
 assert.equal(geometries.size,46);
});
test('138 layouts send one visual specification through actual master assembly and both transports',async()=>{
 for(const row of researchDna.rows)for(let axis=0;axis<3;axis++){
  const r=await workflow({count:1,intent:setResearchDnaSelection('保持鞋带原样',row.reconstruction.methodId,axis),uiDefaults:true});
  assert.equal(r.calls.length,1, row.reconstruction.methodId+':'+r.messages.join(';'));
  const h=r.drafts[0].designHypothesis,p=h.wholeShoePlan.visualDetail,c=r.calls[0];
  assert.ok(isVisualExecutionDetail(p));assert.equal(p.layout,row.reconstruction.variants[axis].instruction);
  assert.equal(p.geometry,row.reconstruction.executionDetail.geometry);
  assert.equal(c.prompt.split('VISUAL_EXECUTION_V1').length,2);assert.match(c.prompt,/并集A/);
  assert.ok(c.prompt.includes(p.geometry));assert.ok(c.prompt.includes(p.checks[0]));
  assert.equal(c.prepareStatus,200);assert.equal(c.relayStatus,200);assert.equal(c.prompt,c.outboundPrompt);assert.ok(c.fields.styleDirective.length<=5900);
  assert.ok(h.executionPlan.review.includes(p.checks[0]));
 }
});
test('coverage changes with permissions, while existing selected geometry and frozen retries survive',async()=>{
 for(const intent of ['保留原底色','只设计后跟，局部设计','全部已选区域改色，不保留原底色']){
  const r=await workflow({count:1,intent:setResearchDnaSelection(intent,'research-xex-004',0),uiDefaults:true});assert.equal(r.calls.length,1,r.messages.join(';'));
  const p=r.drafts[0].designHypothesis.wholeShoePlan.visualDetail;
  if(intent.includes('局部')){assert.match(p.coverage,/不使用宽面面积目标/);assert.ok(!p.coverage.includes('35–50'));}
  if(intent.includes('不保留'))assert.ok(!p.coverage.includes('必须保留原色'));
  assert.match(p.geometry,/C形/);assert.match(p.checks[0],/内返钩/);
 }
 const r=await workflow({count:1,intent:setResearchDnaSelection('','research-fp27-007',2),uiDefaults:true,generatedImages:['same','new'],initialImageSignatures:['same']});
 assert.equal(r.calls.length,2);assert.equal(r.calls[0].fields.styleDirective,r.calls[1].fields.styleDirective);assert.match(r.calls[0].prompt,/两墨岛/);
 for(const bad of [undefined,{}, {version:1,basis:'conditional-on-target',checks:null}])assert.equal(isVisualExecutionDetail(bad),false);
});
