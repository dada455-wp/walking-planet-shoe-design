import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {researchDna,researchDnaPrograms,setResearchDnaSelection} from '../lib/research-dna.ts';
import {workflow} from './helpers/design-workflow-fixture.mjs';
import {executeViewRequest} from './helpers/view-request-fixture.mjs';

test('59 decoded unique original observations; 46 methods and three independent compositions each',()=>{
 const audit=JSON.parse(readFileSync(new URL('../docs/research-image-review-v485.json',import.meta.url)));
 assert.deepEqual(audit.archiveCounts,[29,30]);assert.equal(audit.decoded,59);assert.equal(audit.uniqueSha256,59);
 const images=researchDna.rows.flatMap(r=>r.images);assert.equal(images.length,59);assert.equal(new Set(images.map(i=>i.sha256)).size,59);
 assert.equal(researchDna.rows.length,46);assert.equal(researchDnaPrograms.length,138);
 for(const row of researchDna.rows){assert.equal(row.reconstruction.variants.length,3);assert.equal(new Set(row.reconstruction.variants.map(v=>v.instruction)).size,3);assert.ok(row.images.every(i=>i.fact.length>15));assert.equal(row.reconstruction.allowPhotoInput,false);assert.equal(row.reconstruction.allowSourceCopy,false);}
});

test('all 138 recipes execute through actual batch, frozen draft and both request transports without image service',async()=>{
 const bodies=[];
 for(const row of researchDna.rows)for(let axis=0;axis<3;axis++){
  const r=await workflow({count:1,materials:['leather','synthetic','foam'],intent:setResearchDnaSelection('保持鞋带原样，仅用蓝色系',row.reconstruction.methodId,axis),uiDefaults:true});
  assert.equal(r.calls.length,1,`${row.id}/${axis}: ${r.messages.join(';')}`);
  const d=r.drafts[0],c=r.calls[0],program=d.designHypothesis.referenceProgram;
  assert.equal(program.id,`${row.reconstruction.methodId}-layout-${axis}`);
  assert.ok(c.prompt.includes(row.reconstruction.variants[axis].instruction),program.id);
  assert.ok(c.prompt.includes(row.reconstruction.construction),program.id);
  assert.equal(c.prepareStatus,200);assert.equal(c.relayStatus,200);assert.equal(c.prompt,c.outboundPrompt);
  assert.ok(c.fields.styleDirective.length<=5900);assert.deepEqual(JSON.parse(c.fields.imageRoles),['ORIGINAL_LEFT_OUTER','TARGET_ORIGINAL_DETAIL_BOARD']);
  assert.equal(d.referenceImagePlan,undefined);assert.ok(!c.prompt.includes(row.source.url));assert.ok(!c.prompt.includes(row.source.author));
  assert.deepEqual(JSON.parse(JSON.stringify(d)).designHypothesis.referenceProgram,program);
  bodies.push(program.grammar[0].instruction.replace(/RESEARCH_DNA_V485 [^：]+：/u,''));
 }
 assert.equal(new Set(bodies).size,138,'changes must survive removing method names/IDs and palette');
});

test('incompatible selected method stops rather than replacing it or compressing to mesh outlines',async()=>{
 const r=await workflow({count:1,materials:['mesh'],surfaces:['midfoot'],intent:setResearchDnaSelection('',researchDna.rows[0].reconstruction.methodId),uiDefaults:true});
 assert.equal(r.calls.length,0);assert.ok(r.messages.length);
});

test('automatic pool includes executable DNA; duplicate retry preserves layout and views inherit master without replanning',async()=>{
 const automatic=await workflow({count:8,seed:12,uiDefaults:true});
 assert.ok(automatic.calls.length>0,automatic.messages.join(';'));
 assert.ok(automatic.drafts.some(d=>d.designHypothesis.referenceProgram?.id.startsWith('research-')));
 const row=researchDna.rows.at(-1);
 const r=await workflow({count:1,intent:setResearchDnaSelection('',row.reconstruction.methodId,2),uiDefaults:true,generatedImages:['same','new'],initialImageSignatures:['same']});
 assert.equal(r.calls.length,2,r.messages.join(';'));
 assert.equal(r.calls[0].fields.styleDirective,r.calls[1].fields.styleDirective);
 assert.ok(r.calls.every(c=>c.prompt.includes(row.reconstruction.variants[2].instruction)));
 for(const target of ['left_inner','pair_heels','pair_45','pair_top']){
  const view=await executeViewRequest({target});
  assert.ok(view.roles.some(role=>/MASTER|CURRENT/.test(role)));
  assert.ok(!view.roles.includes('DESIGN_REFERENCE'));
  assert.ok(!view.prompt.includes('RESEARCH_DNA_V485'));
 }
});
