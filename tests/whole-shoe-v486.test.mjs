import test from 'node:test';
import assert from 'node:assert/strict';
import {workflow} from './helpers/design-workflow-fixture.mjs';
import {executeViewRequest} from './helpers/view-request-fixture.mjs';
import {lineDominantPlan,lineDominantReferenceProgram} from '../lib/design-visual-strategy.ts';
import {setResearchDnaSelection} from '../lib/research-dna.ts';
import {compileWholeShoeDesign,validateWholeShoeDesign,isWholeShoeDesignPlan} from '../lib/whole-shoe-design.ts';

test('a line primary cannot be disguised by subordinate sidewall texture',()=>{
 const program={id:'edge',mechanismKeys:['structural-contour'],grammar:[{id:'line',role:'primary',key:'contour',medium:'surface',instruction:'长边轮廓',supported:true},{id:'low',role:'support',key:'patina',medium:'surface',carrierRoles:['sidewall'],instruction:'有宽度的低位旧化',supported:true}]};
 assert.equal(lineDominantReferenceProgram(program),true);
 assert.equal(lineDominantPlan({referenceProgram:program,layers:[{role:'primary',medium:'surface',formKey:'structural-contour-reading',craftKey:'line-illustration'},{role:'support',medium:'surface',resourceIds:['region:sidewall'],formKey:'surface-texture-field',craftKey:'drybrush-patina'}]},'structural-contour'),true);
});

test('30 actual default drafts have one whole-shoe owner, valid final scope/order and no automatic line-led primary',async()=>{
 for(const seed of [4,12,99]){
  const r=await workflow({count:10,seed,uiDefaults:true,generationKind:'batch'});assert.equal(r.calls.length,10,r.messages.join(';'));
  for(let i=0;i<r.drafts.length;i++){
   const h=r.drafts[i].designHypothesis,c=r.calls[i];
   assert.ok(h.wholeShoePlan);assert.equal(h.wholeShoePlan.mode,'whole');assert.equal(lineDominantPlan(h,h.selected.composition),false);
   assert.deepEqual(validateWholeShoeDesign(h),[]);assert.deepEqual(h.executionPlan.layerOrder,h.wholeShoePlan.layerOrder);
   for(const l of h.layers.filter(l=>l.medium==='surface'))assert.ok(h.originalComponentPlan.bindings.some(b=>b.layerId===l.id),'final component binding must include new ground');
   const card=c.fields.styleDirective;
   assert.equal(card.split('WHOLE_SHOE_DESIGN_V1').length,2);assert.equal(card.split('单一配色合同').length,2);
   assert.ok(!card.includes('工艺执行：'));assert.ok(!card.includes('构图执行：'));assert.ok(!card.includes('形态执行（从属本稿命题）'));
   assert.ok(card.length<=5900,card.length);assert.equal(c.prepareStatus,200);assert.equal(c.relayStatus,200);assert.equal(c.prompt,c.outboundPrompt);
   if(h.referenceProgram?.id.startsWith('research-')&&!h.referenceProgram.mechanismKeys.includes('sidewall-story'))assert.ok(h.wholeShoePlan.lead.some(id=>['region:midfoot','region:quarter','region:forefoot'].includes(id)));
  }
 }
});

test('repeated DNA gets a real ground dependency, while original-color and hand-paint choices remain binding',async()=>{
 const intent=setResearchDnaSelection('仅用蓝色系','research-th-006',1);
 const r=await workflow({count:1,intent,uiDefaults:true});assert.equal(r.calls.length,1,r.messages.join(';'));
 const h=r.drafts[0].designHypothesis;const base=h.layers.find(l=>l.id==='whole:ground'),main=h.layers.find(l=>l.role==='primary');
 assert.ok(base);assert.equal(base.formKey,'filled-color-field');assert.equal(main.formKey,'repeated-pattern-field');assert.ok(main.dependsOn.includes(base.id));
 assert.ok(h.wholeShoePlan.layerOrder.indexOf(base.id)<h.wholeShoePlan.layerOrder.indexOf(main.id));
 assert.ok(h.wholeShoePlan.lead.includes('region:midfoot'));assert.ok(!h.layers.some(l=>l.illustratedSubject),'abstract modules must not turn into an animal');
 const preserved=await workflow({count:1,intent:setResearchDnaSelection('保留原底色','research-th-006',1),uiDefaults:true});
 assert.equal(preserved.calls.length,1,preserved.messages.join(';'));assert.ok(!preserved.drafts[0].designHypothesis.layers.some(l=>l.id==='whole:ground'));
 const painted=await workflow({count:1,intent:setResearchDnaSelection('只用手绘','research-th-006',1),uiDefaults:true});
 assert.equal(painted.calls.length,1,painted.messages.join(';'));assert.equal(painted.drafts[0].designHypothesis.layers.find(l=>l.id==='whole:ground')?.craftKey,'opaque-brush-field');
});

test('DNA geometry is not rewritten by random style motifs, forced shadow pattern or an inactive lace suggestion',async()=>{
 const r=await workflow({count:1,intent:setResearchDnaSelection('仅用蓝色系，保持鞋带原样','research-xc27-003',1),uiDefaults:true,generationKind:'batch'});
 assert.equal(r.calls.length,1,r.messages.join(';'));const d=r.drafts[0],h=d.designHypothesis,c=r.calls[0];
 assert.equal(h.layers.find(l=>l.role==='primary').formKey,'repeated-pattern-field');
 assert.ok(!h.layers.some(l=>l.instruction.includes('本层表面语义：')));
 assert.ok(!c.prompt.includes('LACE_DESIGN_NEED_V1'));assert.equal(h.lace.need.permitsAdditionalEntity,false);assert.equal(h.lace.need.basis,'no-addition-case');
 assert.ok(!c.fields.styleDirective.includes('保持本层低对比'));assert.ok(!c.fields.styleDirective.includes('速度楔形'));
 const dark=await workflow({count:1,intent:setResearchDnaSelection('暗花，同色低对比','research-xc27-003',1),uiDefaults:true});
 assert.equal(dark.calls.length,1,dark.messages.join(';'));assert.equal(dark.drafts[0].designHypothesis.layers.find(l=>l.role==='primary').formKey,'tonal-shadow-pattern');
});

test('replace-selected converts research original-color gaps into the new ground; local/limited scope never becomes whole coverage',async()=>{
 const r=await workflow({count:1,intent:setResearchDnaSelection('全部已选区域改色，不保留原底色','research-th-001',2),uiDefaults:true});
 assert.equal(r.calls.length,1,r.messages.join(';'));const h=r.drafts[0].designHypothesis;
 assert.equal(h.intentContract.originalColorRole,'replace-selected');assert.match(h.wholeShoePlan.main,/本稿基底色峡口/);
 assert.ok(!h.referenceProgram.density.instruction.includes('原色区'));
 assert.ok(!h.layers.filter(l=>l.medium==='surface').some(l=>/原色峡口|原色空腔/.test(l.instruction)));
 for(const options of [{intent:'只设计后跟，局部做旧',surfaces:['toe','midfoot','heel'],materials:['leather']},{intent:'局部稀疏设计',surfaces:['midfoot'],materials:['mesh']}]){
  const s=await workflow({count:1,...options,uiDefaults:true});assert.equal(s.calls.length,1,s.messages.join(';'));const p=s.drafts[0].designHypothesis;
  assert.ok(['local','limited'].includes(p.wholeShoePlan.mode));assert.ok(!p.layers.some(l=>l.id==='whole:ground'));
  if(options.intent.includes('后跟'))assert.deepEqual(p.wholeShoePlan.lead,['region:heel']);
  assert.ok(!s.calls[0].fields.styleDirective.includes('获准完整主形按既定尺度落实'));
 }
});

test('frozen drafts/retries keep the whole plan; views never reopen creative planning',async()=>{
 const r=await workflow({count:1,intent:setResearchDnaSelection('','research-xc27-003',1),uiDefaults:true,generatedImages:['same','new'],initialImageSignatures:['same']});
 assert.equal(r.calls.length,2,r.messages.join(';'));assert.equal(r.calls[0].fields.styleDirective,r.calls[1].fields.styleDirective);
 const saved=JSON.parse(JSON.stringify(r.drafts[0].designHypothesis));assert.deepEqual(compileWholeShoeDesign(saved,['mesh']),saved);
 assert.equal(isWholeShoeDesignPlan(saved.wholeShoePlan),true);for(const bad of [undefined,{}, {version:2},{...saved.wholeShoePlan,lead:null}])assert.equal(isWholeShoeDesignPlan(bad),false);
 for(const target of ['left_inner','pair_heels','pair_45','pair_top']){const v=await executeViewRequest({target});assert.ok(!v.prompt.includes('WHOLE_SHOE_DESIGN_V1'));assert.ok(!v.roles.includes('DESIGN_REFERENCE'));}
 const bad=structuredClone(saved);bad.wholeShoePlan.untouched.push(bad.wholeShoePlan.lead[0]);assert.ok(validateWholeShoeDesign(bad).some(s=>s.includes('同时')));
});
