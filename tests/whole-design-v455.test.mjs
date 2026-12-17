import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {workflow, programs, programData, modules} from './helpers/design-workflow-fixture.mjs';
import {sampleOriginalAccents,originalAccentAffinity} from '../lib/original-color-context.ts';
import {paletteFingerprint} from '../lib/color-dna.ts';
import {refineSurfaceCraft,surfaceCraftLanguages} from '../lib/surface-craft-language.ts';

test('a colored lower rim remains separate from neutral upper evidence and affects palette affinity',()=>{
  const pixels=new Uint8ClampedArray(16*16*4);
  for(let y=0;y<16;y++)for(let x=0;x<16;x++) pixels.set(y>=13?[30,240,40,255]:[20,20,20,255],(y*16+x)*4);
  const accents=sampleOriginalAccents(pixels,16,{minX:0,maxX:15,minY:0,maxY:15});
  assert.equal(accents.length,1);assert.equal(accents[0].hex,'#1EF028');assert.equal(accents[0].evidence,'coarse-sample');
  const palette=hex=>paletteFingerprint({structuredColors:[{role:'main',name:'test',hex,percent:100}]}).swatches;
  assert.ok(originalAccentAffinity(accents,palette('#1EF028'))>originalAccentAffinity(accents,palette('#FFFF00')));
  assert.deepEqual(sampleOriginalAccents(new Uint8ClampedArray(16*16*4),16,{minX:0,maxX:15,minY:0,maxY:15}),[]);
});

test('whole-color comic requests send body color, contour, shadow and highlight through both transports',async()=>{
  for(const intent of ['二次元整体颜色','整鞋漫画配色']){
    const state=await workflow({intent,count:1,seed:71,uiDefaults:true});
    assert.equal(state.calls.length,1,state.messages.join(';'));
    const draft=state.drafts[0],h=draft.designHypothesis;
    for(const id of ['base-field','contour','value-mass','highlight']){
      const layer=h.layers.find(l=>l.id===`program:${id}`);
      assert.ok(layer,id);assert.ok(state.calls[0].prompt.includes(layer.id),id);
    }
    assert.equal(h.layers.find(l=>l.id==='program:base-field').role,'primary');
    assert.equal(modules.lineDominantPlan(h,draft.compositionKey),false);
    assert.equal(state.calls[0].prompt,state.calls[0].outboundPrompt);
    assert.doesNotMatch(state.calls[0].prompt,/单一主工艺|不增加成套高光阴影层/);
    assert.match(state.calls[0].prompt,/Original material identity is immutable/);
  }
});

test('selected source hierarchy, space and palette roles survive in the actual image request',async()=>{
  const source=programData.sourceMapping.find(s=>s.sourceId==='N001');
  const state=await workflow({count:1,seed:7,programOnly:true,referencePrograms:programs.filter(p=>p.id==='pattern-island-rhythm'),sourceVariants:[source],originalAccents:[{hex:'#1EF028',hue:145,location:'lower-band',evidence:'coarse-sample'}]});
  assert.equal(state.calls.length,1,state.messages.join(';'));
  const prompt=state.calls[0].prompt;
  for(const marker of ['单源完整关系','主次=','构图与留白=','色彩角色=','形态工艺=','#1EF028','原留色关系']) assert.ok(prompt.includes(marker),marker);
  assert.equal(prompt.split('单源完整关系').length-1,1);
  assert.doesNotMatch(prompt,/单一主工艺/);
});

test('historical sponge, rubbed and drybrush methods produce different visible instructions within the same allowed craft',()=>{
  const craft=surfaceCraftLanguages.find(c=>c.key==='drybrush-patina');
  const methods=['海绵拍染','干擦褪色','定向干刷'].map(text=>refineSurfaceCraft(craft,text,()=>0));
  assert.equal(new Set(methods.map(c=>c.detailKey)).size,3);
  assert.equal(new Set(methods.map(c=>c.instruction)).size,3);
  assert.ok(methods.every(c=>c.key===craft.key&&c.boundary===craft.boundary));
});

test('ordinary 10 and 20 design batches balance executed families across material combinations',async()=>{
  for(const [materials,count] of [[['leather','rubber','foam'],10],[['mesh','film','rubber','foam'],10],[['canvas','rubber','foam'],10],[['leather','rubber','foam'],20]]){
    const state=await workflow({count,generationKind:'batch',seed:71,uiDefaults:true,materials});
    assert.equal(state.calls.length,count,state.messages.join(';'));
    const families=state.drafts.map(d=>modules.primaryVisualFamilyKey(d.designHypothesis));
    const counts=new Map();families.forEach(f=>counts.set(f,(counts.get(f)||0)+1));
    assert.ok(counts.size>=4,JSON.stringify([...counts]));
    assert.ok((counts.get('surface-gesture')||0)<=Math.ceil(count*.3),JSON.stringify([...counts]));
    for(const d of state.drafts)assert.equal(modules.lineDominantPlan(d.designHypothesis,d.designHypothesis.selected.composition),false);
  }
});

test('saved cards and the original protection policy remain the generation boundaries',()=>{
  const page=readFileSync(new URL('../app/page.tsx',import.meta.url),'utf8');
  assert.match(page,/return draft.styleDirective \|\|/);
  assert.doesNotMatch(page,/<summary>这款为什么这样设计/);
  assert.match(page,/styleDirective.length > 5900/);
});
