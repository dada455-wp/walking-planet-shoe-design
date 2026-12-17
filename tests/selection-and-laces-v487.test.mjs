import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {workflow,createRouteFixture} from './helpers/design-workflow-fixture.mjs';
import {dNewEyeletMaterialAllowed,laceMaterialActionIssue,LACE_ADDITION_ACTIONS} from '../lib/d-lace-evidence.ts';
import {selectedSurfaceExecutionIssues} from '../lib/selected-surface-participation.ts';
import {compileWholeShoeDesign} from '../lib/whole-shoe-design.ts';
const upper=['forefoot','midfoot','quarter'],all=[...upper,'toe','heel'];
const response=(r,n)=>assert.equal(r.calls.length,n,r.messages.join(';'));
const used=h=>new Set(h.layers.filter(l=>l.medium==='surface'&&l.role!=='retained-anchor').flatMap(l=>l.resourceIds));

test('screenshot selections reach all real layers and both transports, never the unselected sidewall',async()=>{
 const r=await workflow({count:5,seed:487,materials:['leather'],surfaces:[...all,'logo'],closureSystem:'ordinary',uiDefaults:true,generationKind:'batch'});response(r,5);
 for(let i=0;i<r.drafts.length;i++){
  const d=r.drafts[i],h=d.designHypothesis,c=r.calls[i],resources=used(h);
  for(const id of all)assert.ok(resources.has('region:'+id),id);
  assert.ok(!resources.has('region:sidewall'));assert.ok(!d.designSurfaceIds.includes('sidewall'));assert.ok(d.designSurfaceIds.includes('logo'));assert.notEqual(d.logoTreatment,'original');
  assert.deepEqual(selectedSurfaceExecutionIssues(h.layers,h.scope.surfaces,['leather']),[]);
  assert.equal(c.prepareStatus,200);assert.equal(c.relayStatus,200);assert.equal(c.prompt,c.outboundPrompt);
  assert.match(c.prompt,/勾选的各位置均落实/);assert.match(c.prompt,/keep \[.*非接地中底/);
 }
});
test('individual selections stay within their own actual scope',async()=>{
 for(const surfaces of [['toe'],['heel'],upper,['sidewall']]){
  const materials=surfaces.includes('sidewall')?['foam']:['leather'];
  const r=await workflow({count:1,materials,surfaces,uiDefaults:true,seed:7,generationKind:'batch'});response(r,1);
  const h=r.drafts[0].designHypothesis;
  assert.deepEqual([...used(h)].filter(id=>id.startsWith('region:')).sort(),surfaces.map(id=>'region:'+id).sort());
 }
 const conflict=await workflow({count:1,materials:['leather'],surfaces:[...all,'sidewall'],uiDefaults:true});response(conflict,0);
 assert.ok(conflict.messages.some(m=>m.includes('不会静默跳过')));
});
test('final creative compilers cannot silently lose a checked position or open an unchecked one',async()=>{
 const r=await workflow({count:1,materials:['leather'],surfaces:all,uiDefaults:true});response(r,1);
 const h=structuredClone(r.drafts[0].designHypothesis);delete h.wholeShoePlan;
 for(const layer of h.layers)layer.resourceIds=layer.resourceIds.filter(id=>id!=='region:heel');
 assert.throws(()=>compileWholeShoeDesign(h,['leather']),/heel.*缺少实际设计层/);
 h.layers.find(l=>l.medium==='surface').resourceIds.push('region:sidewall');
 assert.ok(selectedSurfaceExecutionIssues(h.layers,all,['leather']).some(m=>m.includes('未勾选')));
});
test('any mesh woven or knit selection vetoes all added laces, even mixed with leather',async()=>{
 for(const textile of ['mesh','woven','knit']){
  assert.equal(dNewEyeletMaterialAllowed(['leather',textile,'foam']),false);
  for(const action of LACE_ADDITION_ACTIONS){
   assert.ok(laceMaterialActionIssue(action,['leather',textile]));
   const r=await workflow({count:1,materials:['leather',textile],surfaces:upper,closureSystem:'ordinary',requestedLaceTreatment:action});response(r,0);
   assert.ok(r.messages.some(m=>m.includes('禁止打孔和增加鞋带')));
  }
 }
 assert.equal(dNewEyeletMaterialAllowed(['leather','foam','rubber']),true);
 assert.equal(dNewEyeletMaterialAllowed(['synthetic']),true);
});
test('pure leather permits complete black-loop hole design without a mandatory structure-family choice',async()=>{
 const r=await workflow({count:1,materials:['leather'],surfaces:all,closureSystem:'ordinary',uiDefaults:true,uiLaceTreatment:'new-eyelets',generationKind:'batch'});response(r,1);
 const d=r.drafts[0];assert.equal(d.laceTreatment,'new-eyelets');assert.ok(d.laceAttachment.fixing);assert.equal(d.laceAttachment.path.visualShape,'continuous-return-arcs');
 assert.equal(r.calls[0].prepareStatus,200);assert.equal(r.calls[0].relayStatus,200);assert.equal(r.calls[0].prompt,r.calls[0].outboundPrompt);
});
test('textile shoes still execute a complete ordinary lace recolor, and auto never adds a second lace',async()=>{
 for(const textile of ['mesh','woven','knit']){
  const r=await workflow({count:1,materials:['leather',textile],surfaces:upper,closureSystem:'ordinary',uiDefaults:true,uiLaceTreatment:'recolor',generationKind:'batch'});response(r,1);
  assert.equal(r.drafts[0].laceTreatment,'recolor');assert.equal(r.drafts[0].laceEntityPlan.entities.length,1);
  const auto=await workflow({count:5,materials:['leather',textile],surfaces:upper,closureSystem:'ordinary',uiDefaults:true,generationKind:'batch'});response(auto,5);
  assert.ok(auto.drafts.every(d=>!LACE_ADDITION_ACTIONS.includes(d.laceTreatment)));
 }
 const quick=await workflow({count:1,materials:['leather','mesh'],surfaces:upper,closureSystem:'quicklace',requestedLaceTreatment:'recolor'});
 assert.ok(!quick.drafts.some(d=>d.laceTreatment==='recolor'));
});
test('the API independently rejects forged textile additions through preparation and relay',async()=>{
 const r=await workflow({count:1,materials:['leather'],surfaces:upper,closureSystem:'ordinary',requestedLaceTreatment:'new-eyelets'});response(r,1);
 for(const textile of ['mesh','woven','knit'])for(const transport of ['prepare-direct','relay']){
  const c=r.calls[0],form=new FormData();Object.entries({...c.fields,transport,imageCount:String(c.files.length),laceMaterialSelections:JSON.stringify(['leather',textile]),relayBaseUrl:'https://fixture.invalid/v1',relayApiKey:'fixture'}).forEach(([k,v])=>form.append(k,String(v)));c.files.forEach(f=>form.append('images',f));
  const route=createRouteFixture(),res=await route.POST(new Request('https://fixture.invalid/api/design',{method:'POST',body:form}));assert.equal(res.status,400);assert.match((await res.json()).error,/禁止打孔和增加鞋带/);assert.equal(route.outbound.length,0);
 }
});
test('visible lace actions are outside the optional override switch and source reset is not required',()=>{
 const page=readFileSync(new URL('../app/page.tsx',import.meta.url),'utf8');
 assert.ok(page.indexOf('<b>鞋带与固定孔</b>')<page.indexOf('<details className="sf4-optional-overrides">'));
 assert.match(page,/laceMaterialActionIssue\('new-eyelets',selectedMaterials,fixedLaceMaterialContext\(structureProfile,closureSystem\)\)/);
 assert.match(page,/<small>\{laceSettingsHelp\}<\/small>/);
 assert.match(page,/laceSupport:\{material:value as [^,]+,evidence:value==='unknown'\?'unknown':'user-confirmed'\}/);
 assert.match(page,/sourceLaceTreatment \?\?= laceTreatment !== 'automatic'/);
});
