// Historical observation compatibility only; current planning has no analysis prerequisite.
import test from 'node:test';
import assert from 'node:assert/strict';
import {makeOriginals,makeShoeAnalysis,modules} from './helpers/design-workflow-fixture.mjs';
import {executeViewRequest} from './helpers/view-request-fixture.mjs';

test('analysis identity binds every photo, angle and material, not selection order',async()=>{
 const a=await makeShoeAnalysis();
 assert.equal(await modules.shoeAnalysisInputKey([...a.photos].reverse(),[...a.materials].reverse()),a.inputKey);
 assert.notEqual(await modules.shoeAnalysisInputKey(a.photos,['mesh']),a.inputKey);
 const changed=structuredClone(a.photos);changed[1].sha256='a'.repeat(64);
 assert.notEqual(await modules.shoeAnalysisInputKey(changed,a.materials),a.inputKey);
});
test('incomplete observations, unchecked marks and invented material labels cannot pass',async()=>{
 const a=await makeShoeAnalysis();
 for(const mutate of [x=>x.facts.views.pop(),x=>x.facts.views[0].marksReviewed=false,x=>x.facts.views[0].usable=false,x=>x.facts.panels[0].material='gold',x=>x.facts.panels[0].views=['invented'],x=>x.facts.marks.push({...x.facts.marks[0]})]) {
  const bad=structuredClone(a);mutate(bad);assert.throws(()=>modules.parseShoePhotoAnalysis(bad));
 }
 const clean=structuredClone(a);clean.facts.marks=[];
 assert.deepEqual(modules.parseShoePhotoAnalysis(clean).facts.marks,[]);
});
test('one mesh region does not borrow leather permission from another region',async()=>{
 const a=await makeShoeAnalysis(makeOriginals(),['leather','mesh'],{mainMaterial:'mesh'});
 const b=modules.buildShoeDesignBrief({photoAnalysis:a,baseTone:'white',baseEvidence:'coarse',selectedMaterials:a.materials,authorizedSurfaces:['midfoot']});
 assert.deepEqual(modules.briefSurfaceMaterials(b,'midfoot'),['mesh']);
 assert.equal(b.resourceHints.closedSurfaceAllowed,false);
 assert.equal(b.resourceHints.broadPanel,false);
 assert.equal(b.resources.find(r=>r.id==='region:midfoot').evidence,'photo-analysis');
 assert.equal(b.observations.length,1);
 assert.ok(!b.unknowns.some(s=>s.includes('没有任何自动确认')));
});
test('composite splits carriers, leaves sidewall and unknown material unauthorized',async()=>{
 const a=await makeShoeAnalysis(makeOriginals(),['composite']);
 a.facts.panels.find(p=>p.region==='toe').confidence='uncertain';
 assert.deepEqual(modules.analysisSurfaces(a,['toe','midfoot','sidewall','logo']),['midfoot','logo']);
 assert.deepEqual(modules.analysisMaterialsForSurface(a,'midfoot'),['film']);
 a.facts.marks.forEach(m=>m.metal='yes');
 assert.deepEqual(modules.analysisSurfaces(a,['logo']),[]);
});
test('main image bindings select solid overlay separately from underlying mesh',async()=>{
 const a=await makeShoeAnalysis(makeOriginals(),['mesh','film'],{mainMaterial:'mesh',layered:true});
 a.facts.panels.push({...a.facts.panels[2],id:'overlay',material:'film',location:'原TPU覆条'});
 const h={layers:[{id:'main',medium:'surface',role:'primary',resourceIds:['region:midfoot']}]};
 const bound=modules.bindAnalyzedCarriers(h,a);
 assert.deepEqual(bound.analyzedCarriers,[{layerId:'main',panelIds:['overlay']}]);
 const valid=[{layerId:'main',target:'panel-surface',resourceIds:['region:midfoot']}];
 assert.deepEqual(modules.validateAnalyzedCarriers(bound.analyzedCarriers,a,valid),bound.analyzedCarriers);
 assert.throws(()=>modules.validateAnalyzedCarriers([{layerId:'main',panelIds:['p0']}],a,valid));
});
test('five views reuse target facts without replaying creative planning or reverting approved colors',async()=>{
 const a=await makeShoeAnalysis();
 for(const target of modules.analysisViews) {
  const r=await executeViewRequest({target,fields:{shoeAnalysis:JSON.stringify(a),targetOriginalDigest:a.photos.find(p=>p.viewId===target).sha256}});
  assert.equal(r.prompt.split('SHOE_PHOTO_FACTS_V1').length,2);
  assert.doesNotMatch(r.prompt,/SHOE_HYPOTHESIS_V1|MASTER DESIGN EXECUTION|层→实片/);
  assert.match(r.prompt,/原色描述不覆盖Logo合同或当前批准设计/);
 }
 const revised=modules.viewMasterDesignFields({revised:true,shoeAnalysis:a});
 assert.equal(revised.shoeAnalysis,JSON.stringify(a));assert.equal(revised.designAuthority,'current-master-image');
});
