import test from 'node:test';
import assert from 'node:assert/strict';
import {workflow,modules,programs,programData} from './helpers/design-workflow-fixture.mjs';
import {surfaceMaterialCapability,allowsBroadSurfaceDesign} from '../lib/surface-material-capability.ts';
const upper=['forefoot','midfoot','quarter'];
const selected=['toe',...upper,'heel','logo'];
const signal=candidate=>({colors:[{hex:'#303333',percent:80}],brightness:.25,saturation:.08,contrast:.3,silhouette:{candidate,edgeDensity:.32,aspectRatio:2.6,upperCoverage:.5},regions:selected.filter(x=>x!=='logo').map(region=>({region,coverage:20,edgeDensity:.32}))});
const bodyLayers=h=>h.layers.filter(l=>l.medium==='surface' && l.resourceIds.some(id=>id.startsWith('region:')));
function verify(s,count,surfaces){
 assert.equal(s.calls.length,count,s.messages.join(';'));
 for(const c of s.calls){assert.equal(c.prepareStatus,200);assert.equal(c.relayStatus,200);assert.equal(c.prompt,c.outboundPrompt);assert.ok(c.fields.styleDirective.length<=5900);}
 for(const d of s.drafts)for(const l of bodyLayers(d.designHypothesis)){
  assert.equal(l.conditional,true);
  for(const id of l.resourceIds.filter(x=>x.startsWith('region:')))assert.ok(surfaces.includes(id.slice(7)),id);
 }
}

test('material permissions are conditional per region, without extending composite to sidewall or protected actions',()=>{
 for(const material of ['leather','synthetic','woven','film','rubber','composite'])for(const region of selected.filter(x=>x!=='logo'))assert.equal(allowsBroadSurfaceDesign([material],region),true);
 for(const material of ['mesh','knit','suede'])assert.equal(surfaceMaterialCapability([material],'midfoot'),'limited');
 for(const material of ['composite','mesh','leather','woven'])assert.equal(surfaceMaterialCapability([material],'sidewall'),'none');
 assert.equal(surfaceMaterialCapability(['foam'],'midfoot'),'none');
 assert.equal(surfaceMaterialCapability(['foam'],'sidewall'),'solid');
 for(const region of ['logo','laces','outsole','tongue','unknown'])assert.equal(surfaceMaterialCapability(['composite','rubber','foam'],region),'none');
});

test('composite-only and mesh/composite use varied complete methods in the actual 10-card request path',async()=>{
 for(const materials of [['composite'],['mesh','composite']]){
  const s=await workflow({materials,surfaces:selected,count:10,seed:71,uiDefaults:true,generationKind:'batch',signal:signal('technical_layered'),baseTone:'black',closureSystem:'quicklace'});
  verify(s,10,selected);
  assert.ok(new Set(s.drafts.map(d=>d.designHypothesis.selected.composition)).size>=4);
  for(const d of s.drafts){assert.match(d.clientBuild,/^V4\.\d+$/);assert.equal(d.designHypothesis.bodySurfaceExecution.limitedMaterial,false);assert.notEqual(d.designHypothesis.selected.composition,'limited-surface-expression');assert.equal(modules.lineDominantPlan(d.designHypothesis,d.compositionKey),false);}
  for(const c of s.calls){assert.match(c.prompt,/已选位置逐层核对/);assert.match(c.prompt,/真实完整宽度/);assert.match(c.prompt,/网面可适当局部低覆盖改色/);assert.match(c.prompt,/未知层原样/);assert.doesNotMatch(c.prompt,/中足只在获准局部低覆盖|仅点名局部形成主次/);}
 }
});

test('material adaptation applies to different geometry hints and ordinary material choices',async()=>{
 for(const [materials,shape] of [[['leather'],'low_profile'],[['woven'],'high_top'],[['composite'],'balanced']]){
  const s=await workflow({materials,surfaces:selected,count:5,seed:42,uiDefaults:true,generationKind:'batch',signal:signal(shape)});
  verify(s,5,selected);assert.ok(new Set(s.drafts.map(d=>modules.primaryVisualFamilyKey(d.designHypothesis))).size>=3);
 }
});

test('mesh-only really reaches image requests as local color work and never receives a whole-field demand',async()=>{
 const s=await workflow({materials:['mesh'],surfaces:upper,count:3,seed:71,uiDefaults:true,generationKind:'batch'});
 verify(s,3,upper);
 for(const d of s.drafts){assert.equal(d.designHypothesis.bodySurfaceExecution.limitedMaterial,true);for(const l of bodyLayers(d.designHypothesis))assert.equal(l.craftKey,'sparse-surface-trace');}
 for(const c of s.calls){assert.match(c.prompt,/开放网面／针织允许按设计局部、低覆盖、透明或稀疏改色/);assert.match(c.prompt,/禁止整体换色、大面积渐变和密集填孔/);assert.match(c.prompt,/原底色、网孔与纤维仍占主导/);assert.doesNotMatch(c.prompt,/成图第一眼必须看见真实获准实体面上的完整主色面/);assert.doesNotMatch(c.prompt,/Preserve original appearance on[^.]*open-mesh/);}
 const full=await workflow({materials:['mesh'],surfaces:upper,count:1,intent:'大面积改色',uiDefaults:true});
 assert.equal(full.calls.length,0);assert.match(full.messages.join(';'),/网面可局部低覆盖/);
});

test('selected foam sidewall does not turn mesh upper into a solid broad canvas',async()=>{
 const surfaces=[...upper,'sidewall'];
 const s=await workflow({materials:['mesh','foam'],surfaces,count:5,seed:71,uiDefaults:true,generationKind:'batch'});
 verify(s,5,surfaces);
 for(const d of s.drafts)for(const l of bodyLayers(d.designHypothesis))if(l.resourceIds.some(id=>id!=='region:sidewall'))assert.equal(l.craftKey,'sparse-surface-trace');
});

test('only selected locations and explicit narrower scope reach the final layers',async()=>{
 for(const surfaces of [upper,['toe'],['heel'],['sidewall']]){
  const s=await workflow({materials:surfaces[0]==='sidewall'?['foam']:['composite'],surfaces,count:2,uiDefaults:true});
  verify(s,2,surfaces);for(const c of s.calls)assert.match(c.prompt,/LOGO: Preserve all existing marks exactly/);
 }
 const s=await workflow({materials:['composite'],surfaces:selected,intent:'只在后跟局部设计，保留原鞋带',count:1,uiDefaults:true});
 verify(s,1,['heel']);assert.equal(s.drafts[0].designHypothesis.bodySurfaceExecution.scale,'local');
 const blocked=await workflow({materials:['composite'],surfaces:[...selected,'sidewall'],count:1,uiDefaults:true});
 assert.equal(blocked.calls.length,0);assert.match(blocked.messages.join(';'),/中底侧面.*泡棉或橡胶/);
});

test('whole-overlay reference relations now survive composite-only selection into both transports',async()=>{
 for(const sourceId of ['N070','N099']){
  const source=programData.sourceMapping.find(s=>s.sourceId===sourceId);
  const s=await workflow({materials:['composite'],surfaces:selected,count:1,seed:7,uiDefaults:true,programOnly:true,referencePrograms:programs.filter(p=>p.id==='cage-bright'),sourceVariants:[source]});
  verify(s,1,selected);assert.match(s.calls[0].prompt,/完整覆片|覆片整面/);assert.doesNotMatch(s.calls[0].prompt,/中足只在获准局部低覆盖/);
 }
});

test('composite permissions neither authorize drilling nor claim target material was detected',async()=>{
 const s=await workflow({materials:['composite'],surfaces:upper,count:1,lace:'new-eyelets',automaticDesignMix:false,closureSystem:'ordinary'});
 assert.equal(s.calls.length,0);assert.match(s.messages.join(';'),/皮革|合成革/);
 const brief=modules.buildShoeDesignBrief({selectedMaterials:['composite'],authorizedSurfaces:upper,baseTone:'black',baseEvidence:'No target material identification'});
 for(const r of brief.resources.filter(r=>r.kind==='region'))assert.equal(r.evidence,'needs-image-confirmation');
});
