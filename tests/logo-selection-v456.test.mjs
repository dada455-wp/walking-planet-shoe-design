import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {workflow, createRouteFixture, makeOriginals, modules} from './helpers/design-workflow-fixture.mjs';
import {preservesOriginalLogo, conflictsWithOriginalLogo} from '../lib/new-master-surface-policy.ts';
import {viewMasterDesignFields, revisionSurfaceState} from '../lib/revised-master-authority.ts';

const body = ['toe','forefoot','midfoot','quarter','heel','sidewall'];
function verify(state,count) {
  assert.equal(state.calls.length,count,state.messages.join(';'));
  for (const call of state.calls) {
    assert.equal(call.prepareStatus,200);assert.equal(call.relayStatus,200);
    assert.equal(call.prompt,call.outboundPrompt);
    assert.equal(call.prompt.split('\nLOGO:').length-1,1);
    assert.doesNotMatch(call.prompt,/原Logo原样保留，不改色|Recolor or narrow contour-bound outline only/);
  }
}

test('checking Logo reaches both real transports in automatic and manual new batches', async()=>{
  for(const automaticDesignMix of [true,false]) {
    const state=await workflow({surfaces:[...body,'logo'],count:3,uiDefaults:true,automaticDesignMix,generationKind:'batch'});
    verify(state,3);
    for (const draft of state.drafts) {
      assert.ok(draft.designSurfaceIds.includes('logo'));
      assert.notEqual(draft.logoTreatment,'original');
    }
    for(const call of state.calls){
      assert.match(call.prompt,/非金属原标可改色、渐变或表面处理/);
      assert.match(call.prompt,/金属Logo及鞋舌、鞋口、拉环上的小标识保持原样/);
      assert.match(call.prompt,/鞋舌、鞋口、拉环上的小标识保持原样/);
      assert.match(call.prompt,/原Logo本体位置、形状、尺寸/);
    }
  }
});

test('unchecked and explicitly preserved Logos stay original; typed edit cannot open an unchecked Logo', async()=>{
  for(const options of [{surfaces:body},{surfaces:[...body,'logo'],intent:'保留Logo原色'}]){
    const state=await workflow({...options,count:1,uiDefaults:true});verify(state,1);
    assert.ok(!state.drafts[0].designSurfaceIds.includes('logo'));
    assert.match(state.calls[0].prompt,/LOGO: Preserve all existing marks exactly/);
  }
  const blocked=await workflow({surfaces:body,intent:'Logo改色渐变',count:1,uiDefaults:true});
  assert.equal(blocked.calls.length,0);assert.match(blocked.messages.join(';'),/Logo 未勾选/);
});

test('Logo only is a usable design scope and cannot open surrounding panels', async()=>{
  const state=await workflow({surfaces:['logo'],intent:'只改Logo，保持Logo形状，Logo渐变',count:1,uiDefaults:true});
  verify(state,1);
  assert.deepEqual(state.drafts[0].designSurfaceIds,['logo']);
  assert.equal(state.drafts[0].logoTreatment,'recolor');
  assert.match(state.calls[0].prompt,/未选周围表面/);
  assert.match(state.calls[0].prompt,/整体改色、渐变/);
});

test('isomorphic choice extends similar forms only around the unchanged original body', async()=>{
  const state=await workflow({surfaces:['midfoot','quarter','logo'],intent:'Logo周围延伸相似形态',count:1,uiDefaults:true});
  verify(state,1);assert.equal(state.drafts[0].logoTreatment,'echo');
  assert.match(state.calls[0].prompt,/在原标周围延伸相似形态/);
  assert.match(state.calls[0].prompt,/不是放大原标本体/);
  assert.match(state.calls[0].prompt,/已选相邻实体面\[外侧中腰、外侧后腰\]/);
});

test('shape preservation does not cancel appearance permission and explicit original color still wins',()=>{
  for(const intent of ['保持Logo形状，Logo改色','不改Logo的大小，Logo渐变','Logo尺寸保持不变，周围延伸相似形态']){
    assert.equal(preservesOriginalLogo(intent),false,intent);
    assert.ok(modules.resolveIntentScope(intent,['midfoot','logo']).surfaces.includes('logo'));
  }
  for(const intent of ['保留Logo原色','Logo保持原样','不要改Logo','保留Logo','不设计Logo','Logo不变'])assert.equal(preservesOriginalLogo(intent),true,intent);
  assert.equal(modules.buildAutomaticDesignMix({authorizedSurfaces:['midfoot','logo'],intent:'Logo渐变，Logo周围延伸相似形态',randomIndex:()=>0}).logoTreatment,'echo');
  assert.equal(conflictsWithOriginalLogo('Logo改色',true),false);
  assert.equal(conflictsWithOriginalLogo('Logo改色',false),true);
});

async function routePrompt(fields,files){
  const fixture=createRouteFixture();const prompts=[];
  for(const transport of ['prepare-direct','server']){
    const form=new FormData();
    for(const [key,value] of Object.entries({...fields,transport,imageCount:String(files.length),relayBaseUrl:'https://fixture.invalid/v1',relayApiKey:'fixture',relayModel:'fixture-model'}))form.append(key,String(value));
    files.forEach(file=>form.append('images',file));
    const res=await fixture.POST(new Request('https://site.invalid/api/design',{method:'POST',body:form}));
    const raw=await res.text();assert.equal(res.status,200,raw);
    const json=transport==='prepare-direct'?JSON.parse(raw):{};
    prompts.push(transport==='prepare-direct'?json.prompt:fixture.outbound.at(-1).prompt);
  }
  assert.equal(prompts[0],prompts[1]);return prompts[0];
}

test('view transfer keeps approved Logo appearance before and after unrelated master revisions', async()=>{
  const draft={designSurfaceIds:['midfoot','logo'],logoTreatment:'echo',laceTreatment:'original'};
  const revision=revisionSurfaceState(draft,'后跟增加一个原创符号');
  assert.ok(revision.revisionDesignSurfaceIds.includes('logo'));
  const master=new File(['fixture master'],'master.png',{type:'image/png'});
  const plan=modules.planDesignImages('view',makeOriginals(),master,undefined,'left_inner');
  for(const saved of [draft,{...draft,...revision,masterRevision:1}]){
    const prompt=await routePrompt({...plan.fields,mode:'view',targetView:'left_inner',innerDesignMode:'mirror_outer',...viewMasterDesignFields(saved)},plan.files);
    assert.match(prompt,/Transfer only the approved visible color, gradient or surface finish/);
    assert.match(prompt,/金属Logo及鞋舌、鞋口、拉环上的小标识保持原样/);
    assert.doesNotMatch(prompt,/Logo、文字、鞋舌及舌标/);
  }
});

test('UI all-selection includes Logo and optional controls do not hide an original-only gate',()=>{
  const page=readFileSync(new URL('../app/page.tsx',import.meta.url),'utf8');
  assert.match(page,/setSelectedDesignSurfaces\(defaultDesignSurfaceIds.filter\(id => id !== 'laces'\)\)/);
  assert.doesNotMatch(page,/勾选也不开放改色|mix.logoTreatment='original'/);
  assert.match(page,/周围延伸相似形态/);
  assert.match(page,/return draft.styleDirective \|\|/);
});

test('batch forwards the selected Logo menu and assigns a separate original-mark layer', async()=>{
  for(const logo of ['recolor','promote','echo']){
    const r=await workflow({count:2,uiDefaults:true,generationKind:'batch',logo,surfaces:['forefoot','midfoot','quarter','toe','logo']});
    verify(r,2);
    for(const c of r.calls){
      assert.equal(c.fields.logoTreatment,logo);
      assert.ok(JSON.parse(c.fields.originalComponentPlan).bindings.some(binding=>binding.target==='logo-finish'));
    }
  }
});
test('explicit incompatible lacing stops before sending a request',async()=>{
  const r=await workflow({count:1,uiDefaults:true,uiLaceTreatment:'recolor',closureSystem:'quicklace',surfaces:['midfoot']});
  assert.equal(r.calls.length,0);
  assert.ok(r.messages.some(message=>message.includes('鞋带')));
});
