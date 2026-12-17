import test from 'node:test';
import assert from 'node:assert/strict';
import {expandedDesignTitles} from '../lib/design-title-reserve.ts';
import {buildDesignNaming,buildDistinctDesignName,buildLegacyGenerationName} from '../lib/design-naming.ts';
import {workflow} from './helpers/design-workflow-fixture.mjs';
import {supportingSymbolFamilies} from '../lib/design-supporting-symbols.ts';
import {existingIllustrationVocabulary} from '../lib/pixel-subject-plan.ts';
import {refineSurfaceCraft,surfaceCraftLanguages} from '../lib/surface-craft-language.ts';

test('expanded natural reserve keeps hundreds of same-palette designs named without duplicate or serial padding',()=>{
 assert.ok(expandedDesignTitles.length>4000);
 const used=new Set();const names=[];
 for(let i=0;i<650;i++){
  const n=buildDistinctDesignName({poeticRoots:[],serial:i,mainColor:'黑',paletteColors:['黑','红','银'],style:'简约',displaySeed:'test-'+i},used,()=>0);
  assert.match(n,/^[\p{Script=Han}]{2,8}$/u);assert.ok(!used.has(n));used.add(n);names.push(n);
 }
 assert.equal(used.size,650);assert.ok(new Set(names.map(n=>n.slice(-2))).size>100);
});
test('fresh display entropy varies titles independently of unchanged generation identity and planner RNG draws',()=>{
 const input={poeticRoots:[],serial:111,mainColor:'蓝',colorName:'白蓝',style:'简约'};
 const names=new Set();
 for(let i=0;i<50;i++){
  const draws=[];const r=buildDesignNaming({...input,displaySeed:'fresh-'+i},new Set(),new Set(),n=>{draws.push(n);return 0;});
  assert.equal(r.generationTheme,buildLegacyGenerationName(input,new Set(),()=>0));assert.deepEqual(draws,[4,24,40]);names.add(r.name);
 }
 assert.ok(names.size>25,names.size);
});
test('actual ten-draft generation schedules concrete old-vocabulary symbols/figures separately from wear, with clean comparison drafts',async()=>{
 for(const seed of [1,3,13]){
  const r=await workflow({count:10,seed,intent:'按原鞋结构整片改色，保持鞋带原样',uiDefaults:true,generationKind:'batch'});assert.equal(r.calls.length,10,r.messages.join(';'));
  const all=r.drafts.map(d=>d.designHypothesis.panelAccent),visual=all.filter(a=>a&&['symbol','graphic'].includes(a.kind));
  assert.equal(all.filter(Boolean).length,5);assert.equal(visual.length,4);assert.deepEqual([...new Set(visual.map(a=>a.kind))].sort(),['graphic','symbol']);
  for(let i=0;i<10;i++){
   const h=r.drafts[i].designHypothesis,a=h.panelAccent,c=r.calls[i];if(!a)continue;
   assert.ok(a.sourceReviewIds.length);assert.ok(a.motif);assert.ok(a.shape);
   if(a.kind==='symbol')assert.ok(supportingSymbolFamilies.some(f=>f.shape.includes(a.shape)));
   if(a.kind==='graphic')assert.ok(existingIllustrationVocabulary('').concat(existingIllustrationVocabulary('森林运动自由自然温柔海洋夜空')).some(s=>s.motif===a.motif));
   if(a.kind==='patina'||a.kind==='scuff')assert.ok(a.sourceReviewIds.some(s=>s.startsWith('craft:drybrush-patina/')));
   assert.ok(c.prompt.includes(a.shape));assert.equal(c.prompt,c.outboundPrompt);assert.equal(c.prepareStatus,200);assert.equal(c.relayStatus,200);
   assert.equal(c.prompt.split('PANEL_ACCENT_V1').length,2);assert.ok(c.prompt.includes('不以擦痕或喷点替代符号')||a.kind!=='symbol');
  }
 }
});
test('texture exclusions keep visual graphics available; explicit figure-family bans and clean requests still bind',async()=>{
 const r=await workflow({count:10,intent:'按原鞋结构整片改色，不要条纹和纹理',uiDefaults:true});assert.equal(r.calls.length,10,r.messages.join(';'));
 const accents=r.drafts.map(d=>d.designHypothesis.panelAccent).filter(Boolean);assert.ok(accents.length>0);assert.ok(accents.every(a=>['symbol','graphic'].includes(a.kind)));
 assert.ok(existingIllustrationVocabulary('森林自然','不要动物').every(s=>s.family!=='animal'));
 const c=await workflow({count:5,intent:'按原鞋结构整片改色，只做配色，不要任何装饰',uiDefaults:true});assert.equal(c.calls.length,5);assert.ok(c.drafts.every(d=>!d.designHypothesis.panelAccent));
 const details=refineSurfaceCraft(surfaceCraftLanguages.find(c=>c.key==='drybrush-patina'),'干擦 褪色',()=>0,true);assert.equal(details.detailKey,'rubbed-fade');
});
