import test from 'node:test';
import assert from 'node:assert/strict';
import {workflow,modules} from './helpers/design-workflow-fixture.mjs';
import {colorExplorationSeeds} from '../lib/color-exploration.ts';
import {compileSupportingSymbol} from '../lib/design-supporting-symbols.ts';
import {parseDesignIntentContract} from '../lib/design-intent-contract.ts';
import {explicitIntentConstraints} from '../lib/design-hypothesis.ts';
const rng=(seed)=>n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*n);};

test('palette exploration has explicit, valid swatches and varied actual combinations, not renamed copies',()=>{
 const colors=[2,8,19,35].flatMap(seed=>colorExplorationSeeds(60,'black',rng(seed)));
 assert.ok(new Set(colors.map(c=>modules.paletteFingerprint(c).key)).size>150);
 for(const c of colors){assert.equal(c.structuredColors.reduce((n,s)=>n+s.percent,0),100);assert.ok(c.structuredColors.every(s=>/^#[\da-f]{6}$/i.test(s.hex)&&s.percent>0));assert.ok(c.structuredColors.every(s=>c.colors.includes(s.name)));}
 assert.deepEqual(colorExplorationSeeds(10,'white',rng(8)),colorExplorationSeeds(10,'white',rng(8)));
});

test('specific and regional motif exclusions do not become global bans',()=>{
 for(const intent of ['不要像素图案','不要恐龙图形','后跟不要图案'])assert.equal(explicitIntentConstraints(intent).noSymbols,false,intent);
 for(const intent of ['不要任何图案','不要图形和符号','不要任何装饰'])assert.equal(explicitIntentConstraints(intent).noSymbols,true,intent);
});

test('a scoped motif ban filters that motif at its carrier instead of forbidding all symbols',()=>{
 const layers=[{id:'main',role:'primary',medium:'surface',dependsOn:[],resourceIds:['region:midfoot'],formKey:'filled-color-field',craftKey:'precision-mask',instruction:'完整色面',conditional:true}];
 const out=compileSupportingSymbol({layers,authorizedSurfaces:['midfoot'],materials:['leather'],compositionKey:'panel-architecture',styleEvidence:'幻彩',positiveIntent:'',forbiddenText:'',symbolMode:'optional',quiet:false,tonalPattern:false,onlyColors:false,allowedCrafts:['precision-mask'],randomIndex:()=>0,intentContract:parseDesignIntentContract('中腰不要星芒')});
 const accent=out.find(l=>l.supportingSymbol);assert.ok(accent);assert.equal(accent.supportingSymbol.motif,'偏心光点');
});

test('actual mixed-material batches keep concrete style execution and graphics across both transports',async()=>{
 let graphics=0,symbols=0;const styles=new Set();
 for(const seed of [4,12,99]){
  const r=await workflow({count:10,seed,uiDefaults:true,generationKind:'batch',materials:['leather','mesh','synthetic'],surfaces:['toe','forefoot','midfoot','quarter','heel','logo'],closureSystem:'ordinary'});
  assert.equal(r.calls.length,10,r.messages.join(';'));
  for(let i=0;i<10;i++){
   const h=r.drafts[i].designHypothesis,c=r.calls[i],e=h.styleExecution;
   assert.ok(e);styles.add(e.key);assert.equal(e.styleName,r.drafts[i].primaryStyle);
   assert.ok(h.layers.some(l=>l.role==='primary'&&l.craftKey===e.craftKey&&l.instruction.includes(e.instruction)));
   assert.equal(c.prompt.split('STYLE_EXECUTION_V1').length,2);assert.ok(c.prompt.includes(e.instruction));
   assert.equal(c.prompt,c.outboundPrompt);assert.equal(c.prepareStatus,200);assert.equal(c.relayStatus,200);assert.ok(c.fields.styleDirective.length<=5900);
   graphics+=Number(h.layers.some(l=>l.medium==='surface'&&['logo-symbol-focal','repeated-pattern-field','tonal-shadow-pattern'].includes(l.formKey))||h.panelAccent?.kind==='graphic');
   symbols+=Number(h.layers.some(l=>l.supportingSymbol));
  }
 }
 assert.ok(styles.size>=5);assert.ok(graphics>0);assert.ok(symbols>0);const row=modules.researchDna.rows[0];const source=await workflow({count:1,intent:modules.setResearchDnaSelection('',row.reconstruction.methodId),uiDefaults:true});assert.equal(source.calls.length,1,source.messages.join(';'));assert.ok(source.calls[0].prompt.includes('STYLE_EXECUTION_V1'));assert.ok(source.calls[0].prompt.includes(row.reconstruction.variants[0].instruction));
});

test('cross-shoe history includes frozen failed cards, keeps old data and changes a new color draw',async()=>{
 const first=await workflow({count:10,seed:12,uiDefaults:true});assert.equal(first.calls.length,10);
 const history=first.drafts.map(d=>({...d,id:'old-'+d.id,status:'error',imageUrl:undefined,targetOriginalHash:'different-shoe',originals:[]}));
 const before=JSON.stringify(history),second=await workflow({count:10,seed:12,initialDrafts:history,uiDefaults:true});
 assert.equal(second.calls.length,10,second.messages.join(';'));assert.equal(JSON.stringify(history),before);
 const old=new Set(history.map(d=>modules.paletteFingerprint(d.paletteContract).key));
 const newDrafts=second.drafts.filter(d=>!history.some(old=>old.id===d.id));
 assert.ok(newDrafts.some(d=>!old.has(modules.paletteFingerprint(d.paletteContract).key)));
 assert.notDeepEqual(newDrafts.map(d=>d.paletteContract),first.drafts.map(d=>d.paletteContract));
});

test('explicit color, no-decoration and frozen retry contracts remain authoritative',async()=>{
 const clean=await workflow({count:3,intent:'整体改色，只用蓝色，不要任何装饰',uiDefaults:true});assert.equal(clean.calls.length,3,clean.messages.join(';'));
 for(const d of clean.drafts){assert.ok(!d.designHypothesis.panelAccent);assert.ok(!d.designHypothesis.layers.some(l=>l.supportingSymbol));assert.match(d.paletteContract.colors,/蓝/);}
 const retry=await workflow({count:1,uiDefaults:true,generatedImages:['same','new'],initialImageSignatures:['same']});assert.equal(retry.calls.length,2);assert.equal(retry.calls[0].fields.styleDirective,retry.calls[1].fields.styleDirective);
});
