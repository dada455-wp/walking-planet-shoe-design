import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {workflow,programs} from './helpers/design-workflow-fixture.mjs';
import {lineDominantPlan,lineDominantReferenceProgram,explicitLineMainRequest} from '../lib/design-visual-strategy.ts';
import {buildDesignNaming,buildLegacyGenerationName} from '../lib/design-naming.ts';
import {designTitleCandidates} from '../lib/design-title-catalog.ts';
import {compilePanelAccentsBatch} from '../lib/panel-color-accent.ts';
import {compileWholeShoeDesign} from '../lib/whole-shoe-design.ts';
import {compileDesignExecutionPlan} from '../lib/design-execution-plan.ts';
import {compileOriginalComponentPlan} from '../lib/original-component-plan.ts';
import {executedDesignNameMotifs} from '../lib/design-name-evidence.ts';

test('poetic names replace everyday sentences while random selection and image identity remain independent',()=>{
 const used=new Set(),chosen=[];
 const banned=/在城南|和昨日握手|歇歇脚|下班|周五|周末|放个空|喝杯|聊天|签到|报到|不着急|逛一逛|想见你|今天先这样/;
 for(let i=0;i<100;i++){
  const input={poeticRoots:[],serial:i,mainColor:['蓝','绿','橙','紫','黑'][i%5],style:'简约',displaySeed:'poetic-quality-'+i};
  assert.ok(designTitleCandidates(input).every(c=>!banned.test(c.name)));
  const actual=buildDesignNaming(input,used,new Set(),()=>0);
  assert.ok(actual.name);assert.ok(!used.has(actual.name));assert.doesNotMatch(actual.name,banned);
  assert.match(actual.name,/^[\p{Script=Han}]{2,6}$/u);
  assert.equal(actual.generationTheme,buildLegacyGenerationName(input,new Set(),()=>0));
  chosen.push(actual.name);used.add(actual.name);
 }
 assert.ok(new Set(chosen.map(n=>n.slice(-2))).size>45);
 assert.ok(new Set(chosen.map(n=>n.length)).size>=3);
});

test('a broad-brush catalog label cannot hide repeated narrow stroke bundles from automatic selection',()=>{
 const p=programs.find(p=>p.id==='existing-sheen-directional-brush');assert.ok(p);
 assert.equal(lineDominantReferenceProgram(p),true);
 assert.equal(lineDominantPlan({referenceProgram:p,layers:[{role:'primary',medium:'surface',formKey:'filled-color-field',craftKey:'opaque-brush-field',instruction:'完整色块只是附注'}]},'gesture-spray'),true);
 assert.equal(explicitLineMainRequest('以笔束为主'),true);assert.equal(explicitLineMainRequest('不要笔束为主'),false);
});

test('different shoe inputs keep overlays on legal painted candidates and avoid automatic line primaries in both transports',async()=>{
 const cases=[
  {name:'ordinary leather',materials:['leather','foam'],candidate:'low_profile',closureSystem:'ordinary'},
  {name:'layered trail',materials:['mesh','film','foam'],candidate:'technical_layered',closureSystem:'quicklace'},
  {name:'closed woven',materials:['woven','foam'],candidate:'high_top',closureSystem:'ordinary'},
  {name:'mixed panels',materials:['composite','foam'],candidate:'balanced',closureSystem:'unknown'},
 ];
 for(const shoe of cases)for(const seed of [7,108]){
  const signal={colors:[{hex:'#eee',percent:100}],brightness:.7,saturation:.1,contrast:.3,
   silhouette:{candidate:shoe.candidate,edgeDensity:.3,aspectRatio:2,upperCoverage:.5},
   regions:[{region:'midfoot',coverage:25,edgeDensity:.3},{region:'heel',coverage:18,edgeDensity:.1}]};
  const r=await workflow({...shoe,signal,seed,count:10,uiDefaults:true,generationKind:'batch'});
  assert.equal(r.calls.length,10,shoe.name+': '+r.messages.join(';'));
  const accents=r.drafts.map(d=>d.designHypothesis.panelAccent).filter(Boolean),visual=accents.filter(a=>['symbol','graphic'].includes(a.kind));
  assert.ok(visual.length>=2&&visual.length<10,shoe.name+': '+visual.length);
  assert.ok(visual.some(a=>a.kind==='symbol'));assert.ok(visual.some(a=>a.kind==='graphic'));
  for(let i=0;i<10;i++){
   const h=r.drafts[i].designHypothesis,a=h.panelAccent,c=r.calls[i];
   assert.equal(lineDominantPlan(h,h.selected.composition),false);assert.equal(c.prompt,c.outboundPrompt);
   assert.equal(c.prepareStatus,200);assert.equal(c.relayStatus,200);assert.equal(c.fields.clientBuild,'V4.94');
   if(!a)continue;
   const layer=h.layers.find(l=>l.id===a.layerId);
   assert.deepEqual(layer.resourceIds,a.resourceChoices);
   for(const id of a.resourceChoices){
    assert.ok(h.scope.surfaces.includes(id.slice(7)));
    assert.ok(h.layers.some(l=>l.id!==a.layerId&&l.medium==='surface'&&l.craftKey!=='sparse-surface-trace'&&l.resourceIds.includes(id)));
   }
   assert.ok(c.prompt.includes('只选一处已改色、最宽且连续'));
   if(['symbol','graphic'].includes(a.kind)){
    assert.ok(!a.resourceChoices.includes('region:sidewall'));assert.ok(a.resourceChoices.includes('region:heel'));
    assert.ok(c.prompt.includes('25–40%'));assert.ok(c.prompt.includes('不在每个候选上重复'));
   }else assert.ok(c.prompt.includes('不将做旧记作符号或图形'));
  }
 }
});

test('non-panel color methods receive overlays too, without reopening a saved or source-selected design',async()=>{
 const r=await workflow({count:10,seed:108,intent:'保留原底色',uiDefaults:true,generationKind:'batch'});
 assert.equal(r.calls.length,10,r.messages.join(';'));
 const nonPanel=r.drafts.find(d=>d.designHypothesis.panelAccent&&!d.designHypothesis.panelColorPlan);assert.ok(nonPanel,'a real non-panel selected method must take the same overlay path');
 const saved=nonPanel.designHypothesis;
 assert.deepEqual(compilePanelAccentsBatch([saved],{materials:['mesh'],randomIndex:()=>0}),[saved]);
 assert.deepEqual(compileWholeShoeDesign(saved,['mesh']),saved);
 const raw=JSON.parse(JSON.stringify(saved));delete raw.wholeShoePlan;delete raw.executionPlan;delete raw.originalComponentPlan;delete raw.panelAccent;
 raw.layers=raw.layers.filter(l=>l.id!=='panel:accent');
 const added=compilePanelAccentsBatch([raw],{materials:['leather','foam'],randomIndex:()=>0,themes:['自然']})[0];
 assert.ok(added.panelAccent);const final=compileOriginalComponentPlan(compileDesignExecutionPlan(compileWholeShoeDesign(added,['leather','foam'])));
 assert.ok(final.originalComponentPlan.bindings.some(b=>b.layerId==='panel:accent'));
 const shape={instruction:'PANEL_ACCENT_V1：原创非像素图形：蝴蝶；识别轮廓=双翼',medium:'surface',role:'discovery'};
 assert.deepEqual(executedDesignNameMotifs([shape]),['蝴蝶']);
 const endpoint=readFileSync(new URL('../app/api/shoe-analysis/route.ts',import.meta.url),'utf8');
 assert.ok(endpoint.includes('status: 410'));assert.ok(!endpoint.includes('fetch('));
});
