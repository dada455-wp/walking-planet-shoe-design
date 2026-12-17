import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {workflow} from './helpers/design-workflow-fixture.mjs';
import {openStyleIntentText,replaceOpenStyleIntentText,setOpenStyleSelection,openStyleSelection,openStyleReferences} from '../lib/open-style-plan.ts';
import {researchDnaSelection,setResearchDnaSelection} from '../lib/research-dna.ts';
import {selectedMethodLabel} from '../lib/executed-method-dna.ts';
import {surfaceCraftLanguages} from '../lib/surface-craft-language.ts';

test('editing the real intent field retains either selected method and hides internal tokens',()=>{
 for(const raw of [setResearchDnaSelection('蓝色','research-th-006',2),setOpenStyleSelection('蓝色','structure_glow_field',1,'symbol')]){
  assert.equal(openStyleIntentText(raw),'蓝色');
  const edited=replaceOpenStyleIntentText(raw,'保持鞋带原样，蓝绿色');
  assert.equal(openStyleIntentText(edited),'保持鞋带原样，蓝绿色');
  assert.deepEqual(researchDnaSelection(edited),researchDnaSelection(raw));assert.deepEqual(openStyleSelection(edited),openStyleSelection(raw));
  assert.ok(!selectedMethodLabel(edited).includes('自动匹配'));
 }
 const switched=setResearchDnaSelection(setOpenStyleSelection('要求','broad_path_clusters'),'research-th-006');
 assert.equal(openStyleSelection(switched),undefined);assert.ok(researchDnaSelection(switched));
 const reverse=setOpenStyleSelection(switched,'structure_glow_field');assert.equal(researchDnaSelection(reverse),undefined);
 const page=readFileSync(new URL('../app/page.tsx',import.meta.url),'utf8');assert.match(page,/setDesignIntent\(replaceOpenStyleIntentText\(designIntent,event.target.value\)\)/);
});

test('both families save actual shape craft scope palette and source in design DNA used by the request',async()=>{
 for(const intent of [setResearchDnaSelection('保持鞋带原样','research-th-006',2),setOpenStyleSelection('保持鞋带原样','structure_glow_field',1)]){
  const r=await workflow({count:1,materials:['leather'],surfaces:['forefoot','midfoot','quarter'],intent,uiDefaults:true});
  assert.equal(r.calls.length,1,r.messages.join(';'));const d=r.drafts[0],dna=d.executedDesignDna,c=r.calls[0],h=d.designHypothesis;
  assert.ok(dna);assert.deepEqual(dna.palette,d.paletteContract);assert.equal(dna.visualFormKey,d.visualFormKey);assert.ok(d.designStyle.includes(dna.methodName));
  assert.deepEqual(dna.sourceIds,d.sourceDnaIds);assert.deepEqual(dna.targetRegions.sort(),['forefoot','midfoot','quarter'].sort());
  assert.ok(surfaceCraftLanguages.some(c=>c.key===dna.craftKey));
  for(const l of dna.layers){assert.deepEqual(l.instruction,h.layers.find(x=>x.id===l.id).instruction);assert.ok(c.prompt.includes(l.craftKey));for(const id of l.resources)assert.ok(JSON.parse(c.fields.designSurfaceSelection).includes(id.slice(7)));}
  assert.ok(c.prompt.includes(dna.geometry),'the selected geometry must reach the actual model prompt; shared policy clauses may be factored once');
  assert.equal(c.prompt,c.outboundPrompt);assert.equal(c.prepareStatus,200);assert.equal(c.relayStatus,200);
  assert.ok(c.fields.dna.includes(dna.sourceIds[0]));assert.deepEqual(JSON.parse(JSON.stringify(d)).executedDesignDna,dna);
  if(dna.family==='open-style'){assert.equal(dna.craftKey,'transparent-airbrush');assert.equal(d.referenceKey,undefined);assert.equal(d.referenceImageKey,undefined);}
 }
});
test('open methods cannot use bottom foam as permission to fill mesh or knit uppers',async()=>{
 for(const textile of ['mesh','knit']){
  const r=await workflow({count:1,materials:[textile,'foam'],surfaces:['midfoot'],intent:setOpenStyleSelection('保持鞋带原样','structure_glow_field'),uiDefaults:true});
  assert.equal(r.calls.length,0);assert.ok(r.messages.some(m=>m.includes('材质不适配')));
 }
});
test('all sixty open axis and route combinations bind distinct actual DNA, not only a card label',async()=>{
 const execution=new Set();
 for(const row of openStyleReferences)for(const route of ['surface','symbol'])for(let axis=0;axis<3;axis++){
  const r=await workflow({count:1,materials:['leather'],surfaces:['midfoot','quarter'],intent:setOpenStyleSelection('保持鞋带原样',row.method.id,axis,route),uiDefaults:true});
  assert.equal(r.calls.length,1,row.id+'/'+axis+'/'+route+':'+r.messages.join(';'));
  const d=r.drafts[0],dna=d.executedDesignDna;assert.equal(dna.methodId,row.method.id);assert.equal(dna.variantId,row.method.variant_axes[axis].id);
  assert.equal(dna.craftKey,d.designHypothesis.layers.find(l=>l.id==='open-main').craftKey);assert.ok(r.calls[0].prompt.includes(dna.geometry));execution.add(dna.geometry);
 }
 assert.equal(execution.size,60);
});
test('the lace popup has explicit opaque styling above the page and readable selected labels',()=>{
 const select=readFileSync(new URL('../components/ui/select.tsx',import.meta.url),'utf8'),page=readFileSync(new URL('../app/page.tsx',import.meta.url),'utf8');
 assert.match(select,/zIndex:10000/);assert.match(select,/backgroundColor:'#fff',color:'#171a1f',opacity:1/);
 assert.match(page,/<SelectContent solid className="sf4-action-menu">/);assert.match(page,/<SelectValue>\{laceTreatmentLabels\[laceTreatment\]\}<\/SelectValue>/);
});
