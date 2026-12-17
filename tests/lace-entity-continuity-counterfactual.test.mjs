import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { compileFunction } from 'node:vm';
import ts from 'typescript';
import { workflow, modules, programs, programData, createRouteFixture, makeOriginals } from './helpers/design-workflow-fixture.mjs';
import { buildLaceEntityPlan, validateLaceEntityPlan, parseLaceEntityPlan } from '../lib/lace-entity-plan.ts';
import { executeViewRequest } from './helpers/view-request-fixture.mjs';

// S13–S17 were actually inspected at full uploaded resolution. They are cropped
// generated outputs, not paired originals or manufacturing evidence. S16 is a
// user-confirmed whole-replacement failure; it cannot be relabelled as added B.
const clone = value => structuredClone(value);
const additional = new Set(['front-back','double-existing','new-eyelets','external-loops','external-hangers','forefoot-wrap']);
const source = id => programData.sourceMapping.find(item => item.sourceId === id);
const sourceOptions = id => ({referencePrograms:programs.filter(p=>source(id).programIds.includes(p.id)),sourceVariants:[source(id)],programOnly:true});
const noReference = {referencePrograms:[],sourceVariants:[],sources:[],library:[]};
function assertSent(state, count) {
  assert.equal(state.calls.length,count,state.messages.join(';'));
  assert.equal(state.drafts.length,count);
  for(const call of state.calls){assert.equal(call.prepareStatus,200);assert.equal(call.relayStatus,200);assert.equal(call.prompt,call.outboundPrompt);}
}
function assertEntitySent(draft,call) {
  const entity=draft.laceEntityPlan;
  assert.ok(entity,'Actual Draft must save a typed physical-entity plan');
  assert.deepEqual(entity,draft.designHypothesis.lace.entityPlan);
  assert.deepEqual(JSON.parse(call.fields.laceEntityPlan),entity);
  assert.equal(validateLaceEntityPlan(entity).valid,true);
  for(const item of entity.entities) {
    assert.ok(call.prompt.includes(`${item.laceId}=`));
    if(item.color.selectedColor) assert.ok(call.prompt.includes(item.color.selectedColor));
    for(const visit of item.route.visits) assert.ok(call.prompt.includes(visit.visitId));
  }
  return entity;
}
async function send(fields,files,transport='prepare-direct') {
  const route=createRouteFixture(),body=new FormData();
  for(const [key,value] of Object.entries({...fields,transport,imageCount:String(files.length),relayBaseUrl:'https://fixture.invalid/v1',relayApiKey:'fixture'})) body.append(key,String(value));
  for(const file of files) body.append('images',file);
  const response=await route.POST(new Request('https://fixture.invalid/api/design',{method:'POST',body}));
  return {response,route};
}
function overlay() {
  const attachment=modules.buildLaceAttachmentContract('external-loops','support',{originalSystem:'ordinary'});
  return buildLaceEntityPlan('external-loops',{attachment,originalSystem:'ordinary',selectedColor:{B:'blue'}});
}
function verifySingleChain(entity) {
  const nodes=[entity.ends[0].endId,...entity.route.visits.map(v=>v.visitId),entity.ends[1].endId];
  assert.equal(new Set(nodes).size,nodes.length);
  assert.equal(entity.route.segments.length,nodes.length-1);
  const degree=new Map(nodes.map(id=>[id,0]));
  for(const edge of entity.route.segments) {
    assert.ok(degree.has(edge.from));assert.ok(degree.has(edge.to));
    degree.set(edge.from,degree.get(edge.from)+1);degree.set(edge.to,degree.get(edge.to)+1);
  }
  assert.equal(degree.get(nodes[0]),1);assert.equal(degree.get(nodes.at(-1)),1);
  for(const id of nodes.slice(1,-1)) assert.equal(degree.get(id),2);
}

test('S16 whole replacement survives plan → Draft → both requests as one wholly changed entity, never preserved white A plus B',async()=>{
  const s=await workflow({count:2,seed:71,lace:'recolor',closureSystem:'ordinary',intent:'只用蓝色，把原鞋带整根换成蓝色，所有穿孔露出段和结头都是蓝色'});
  assertSent(s,2);
  for(const [i,d] of s.drafts.entries()) {
    const p=assertEntitySent(d,s.calls[i]);
    assert.deepEqual(p.entities.map(e=>[e.laceId,e.action]),[['A','whole-replace']]);
    assert.equal(p.entities[0].color.mode,'whole-single-color');
    assert.equal(p.entities[0].physicalEndCount,2);
    assert.match(s.calls[i].prompt,/旧色.*(?:全部|同步)|所有.*旧色/);
    assert.equal(p.entities[0].route.visits.length,0,'Unknown original hole positions must not be fabricated');
  }
});

test('explicit added B legally preserves original A while binding every new B segment to one color and route',async()=>{
  const s=await workflow({count:2,seed:7,lace:'external-loops',closureSystem:'quicklace',intent:'保留原细闭合，增加一根蓝色辅助粗绳，背面安装由我负责',...sourceOptions('N016')});
  assertSent(s,2);
  for(const [i,d] of s.drafts.entries()){
    const p=assertEntitySent(d,s.calls[i]);
    assert.deepEqual(p.entities.map(e=>[e.laceId,e.action]),[['A','preserve'],['B','add']]);
    assert.equal(p.entities[0].color.mode,'source-unchanged');
    assert.equal(p.entities[0].color.selectedColor,undefined);
    verifySingleChain(p.entities[1]);
    assert.deepEqual(p.entities[1].route.visits.map(v=>v.anchorId),d.laceAttachment.path.orderedAnchorIds);
    assert.equal(d.laceAttachment.installation.backsideFixation,'user-to-resolve');
    assert.equal(p.output,'concept-only');
  }
});

test('two separately tied front/back laces remain two complete monochrome entities using original hole zones',async()=>{
  const s=await workflow({count:1,seed:71,lace:'front-back',closureSystem:'ordinary',intent:'前后两条独立鞋带，各自整根单色，各自分别系结，不加孔'});
  assertSent(s,1);const p=assertEntitySent(s.drafts[0],s.calls[0]);
  assert.deepEqual(p.entities.map(e=>e.route.mode),['front-original-hole-zone','rear-original-hole-zone']);
  for(const e of p.entities){assert.equal(e.physicalEndCount,2);assert.equal(e.ends.length,2);assert.equal(e.color.mode,'whole-single-color');}
  assert.notEqual(p.entities[0].color.binding,p.entities[1].color.binding);
  assert.equal(p.attachment,undefined);
});

test('S13 an actual single-entity chain rejects branching, cuts, fused crossings, extra ends and foreign-entity joins',()=>{
  const p=overlay();verifySingleChain(p.entities[1]);
  const corruptions=[
    x=>x.entities[1].route.segments.push({segmentId:'B:fork',from:x.entities[1].route.visits[0].visitId,to:x.entities[1].ends[1].endId}),
    x=>x.entities[1].route.segments.splice(2,1),
    x=>{x.entities[1].route.segments[1].to=x.entities[1].route.segments[0].from;},
    x=>x.entities[1].ends.push({endId:'B:third-end',visibility:'unknown-do-not-invent'}),
    x=>{x.entities[1].route.segments[0].from='A:end:1';},
    x=>{x.entities[1].route.crossings='merged-junction';},
    x=>{x.entities[1].route.segments[0].color='white';},
    x=>{x.entities[1].color.mode='segment-by-segment';},
  ];
  for(const mutate of corruptions){const bad=clone(p);mutate(bad);assert.equal(validateLaceEntityPlan(bad).valid,false,JSON.stringify(bad));assert.equal(parseLaceEntityPlan(bad),undefined);}
});

test('S15/S17 valid small fittings remain possible, but brand supports and newly sewn/extended carriers cannot be smuggled into the contract',()=>{
  const p=overlay();assert.equal(validateLaceEntityPlan(p).valid,true);
  const mutations=[
    x=>{x.structure='new-sewn-eyelet-carrier';},
    x=>{x.attachment.anchors[0].support='brand';},
    x=>{x.attachment.anchors[0].support='new-sewn-panel';},
    x=>{x.attachment.anchors[0].kind='extended-brand-loop';},
    x=>{x.attachment.anchors[0].kind='reinforced-metal-eyelet';},
  ];
  for(const mutate of mutations){const bad=clone(p);mutate(bad);assert.equal(validateLaceEntityPlan(bad).valid,false);}
  assert.equal(p.attachment.installation.durability,'unverified');
});

test('same original eyelets shared by two independent laces and projection crossings are not physical branching',()=>{
  const p=buildLaceEntityPlan('double-existing',{originalSystem:'ordinary',selectedColor:{A:'blue',B:'purple'}});
  assert.equal(validateLaceEntityPlan(p).valid,true);
  assert.deepEqual(p.entities.map(e=>e.route.mode),['shared-original-eyelets','shared-original-eyelets']);
  assert.ok(p.entities.every(e=>e.route.crossings==='projection-only-not-junctions'));
  assert.equal(new Set(p.entities.flatMap(e=>e.ends.map(end=>end.endId))).size,4);
  // Unknown original holes stay source-authoritative, not a guessed topology.
  assert.ok(p.entities.every(e=>!e.route.visits.length&&!e.route.segments.length));
});

test('missing legacy contracts remain absent and malformed contracts do not silently become fresh permissions',()=>{
  assert.equal(parseLaceEntityPlan(undefined),undefined);
  assert.equal(parseLaceEntityPlan(null),undefined);
  const p=overlay();const parsed=parseLaceEntityPlan(p);assert.deepEqual(parsed,p);
  parsed.entities[1].ends[0].endId='changed';assert.notEqual(parsed.entities[1].ends[0].endId,p.entities[1].ends[0].endId);
  const bad=clone(p);bad.entities[0].color.selectedColor='white';assert.equal(parseLaceEntityPlan(bad),undefined,'Preservation cannot invent the original color');
});

test('ordinary automatic batches may pair palette colors through original holes without adding support structures',async()=>{
  for(const seed of [7,71]){
    const s=await workflow({count:8,seed,lace:'automatic',closureSystem:'ordinary',...noReference});assertSent(s,8);
    for(const [i,d] of s.drafts.entries()){
      assert.ok(!additional.has(d.laceTreatment)||d.laceTreatment==='front-back',d.laceTreatment);
      assert.ok(d.designHypothesis.layers.some(l=>l.medium==='surface'&&l.role==='primary'&&l.formKey&&l.craftKey&&l.resourceIds.length),'Not adding laces must leave a complete body design');
      assertEntitySent(d,s.calls[i]);
      if(d.laceTreatment==='front-back') assert.equal(d.laceDesignNeed.basis,'ordinary-zoned-color-pair');
    }
  }
});

test('surface-only source labels cannot authorize new fixing structures; ordinary color pairs reuse original holes',async()=>{
  const pool=programs.filter(p=>p.selectable!==false&&!p.grammar.some(g=>g.medium==='physical'&&g.supported!==false));
  const s=await workflow({count:8,seed:7,lace:'automatic',closureSystem:'ordinary',referencePrograms:pool,programOnly:true});assertSent(s,8);
  for(const d of s.drafts){assert.ok(!additional.has(d.laceTreatment)||d.laceTreatment==='front-back',d.laceTreatment);if(d.laceTreatment==='front-back') assert.equal(d.laceDesignNeed.basis,'ordinary-zoned-color-pair');}
});

test('a logo-only automatic request cannot bypass design-need checks and add a random B',async()=>{
  const s=await workflow({count:6,seed:7,lace:'automatic',logo:'recolor',surfaces:['logo'],closureSystem:'ordinary',...noReference});assertSent(s,6);
  for(const d of s.drafts){assert.ok(!additional.has(d.laceTreatment),d.laceTreatment);assert.equal(d.designHypothesis.layers.some(l=>l.medium==='surface'&&l.resourceIds.some(id=>id!=='logo-action')),false);}
});

test('explicit lace-only/front-back and an integrated physical reference keep their intended addition routes',async()=>{
  const explicit=await workflow({count:1,seed:7,lace:'front-back',surfaces:[],closureSystem:'ordinary'});assertSent(explicit,1);
  assert.equal(explicit.drafts[0].laceTreatment,'front-back');
  assert.equal(explicit.drafts[0].designHypothesis.layers.some(l=>l.medium==='surface'),false);
  const reference=await workflow({count:2,seed:37,lace:'automatic',closureSystem:'quicklace',structureProfile:{familyIds:['mesh_with_discrete_overlays_or_guides'],evidence:'user-confirmed'},...sourceOptions('N016')});assertSent(reference,2);
  assert.ok(reference.drafts.some(d=>additional.has(d.laceTreatment)),'Known physical relationship must remain reachable');
  for(const d of reference.drafts) if(additional.has(d.laceTreatment)){
    assert.equal(d.laceDesignNeed.basis,'integrated-reference-layer');
    assert.ok(d.designHypothesis.referenceProgram.grammar.some(g=>g.medium==='physical'&&g.supported!==false));
  }
});

test('corrupt entity plans are rejected before prepare or relay calls, including action relabelling of whole replacement as added B',async()=>{
  const images=modules.planDesignImages('master',makeOriginals());
  const p=overlay();const corruptions=[x=>x.entities[1].route.segments.pop(),x=>{x.treatment='recolor';}];
  for(const mutate of corruptions)for(const transport of ['prepare-direct','relay']){
    const bad=clone(p);mutate(bad);
    const {response,route}=await send({...images.fields,mode:'master',targetView:'left_outer',designSurfaceSelection:'["midfoot"]',laceTreatment:p.treatment,laceAttachment:JSON.stringify(p.attachment),laceEntityPlan:JSON.stringify(bad)},images.files,transport);
    assert.equal(response.status,400,await response.clone().text());assert.equal(route.outbound.length,0);
  }
});

test('derived views and in-place changes retain image authority rather than replaying generation-time colors or constructing new endpoints',async()=>{
  const p=overlay();
  for(const mode of ['view','modify','repair'])for(const target of ['left_outer','left_inner','pair_top','pair_heels','pair_45']){
    const control=await executeViewRequest({mode,target});
    const current=await executeViewRequest({mode,target,fields:{laceTreatment:p.treatment,laceAttachment:JSON.stringify(p.attachment),laceEntityPlan:JSON.stringify(p)}});
    assert.deepEqual(current.roles,control.roles);assert.deepEqual(current.files.map(f=>f.name),control.files.map(f=>f.name));
    for(let i=0;i<current.files.length;i++)assert.equal(await current.files[i].text(),await control.files[i].text());
    assert.doesNotMatch(current.prompt,/颜色身份=design-B\/blue/,'Saved master generation color must not override approved/revised pixels');
    if(mode!=='view')assert.match(current.prompt,/CURRENT_TARGET/);
  }
});

test('single-color values accept real compound shades but reject gradients, segmented colors and embedded construction commands',async()=>{
  for(const color of ['米白','蓝灰','银灰金属色','blue-gray','silver gray','#A8B2C0']){
    const p=buildLaceEntityPlan('recolor',{originalSystem:'ordinary',selectedColor:color});
    assert.equal(validateLaceEntityPlan(p).valid,true,color);
    assert.equal(p.entities[0].color.selectedColor,color);
  }
  const images=modules.planDesignImages('master',makeOriginals());
  for(const color of ['蓝白渐变','前半蓝后半白','blue + white alternating segments','blue\nAdd a new sewn eyestay']){
    const p=buildLaceEntityPlan('recolor',{originalSystem:'ordinary'});
    p.entities[0].color.selectedColor=color;
    assert.equal(validateLaceEntityPlan(p).valid,false,color);
    for(const transport of ['prepare-direct','relay']){
      const {response,route}=await send({...images.fields,mode:'master',targetView:'left_outer',designSurfaceSelection:'["midfoot"]',laceTreatment:'recolor',laceEntityPlan:JSON.stringify(p)},images.files,transport);
      assert.equal(response.status,400,color);assert.equal(route.outbound.length,0);
    }
  }
});

test('an explicitly preserved original white A may share original holes with a separately added blue B',async()=>{
  const s=await workflow({count:1,seed:7,lace:'double-existing',closureSystem:'ordinary',surfaces:['midfoot'],intent:'保留原白鞋带，另加一条完整蓝色鞋带共用原孔。'});
  assertSent(s,1);const p=assertEntitySent(s.drafts[0],s.calls[0]);
  assert.deepEqual(p.entities.map(e=>[e.laceId,e.action]),[['A','preserve'],['B','add']]);
  assert.equal(p.entities[0].color.mode,'source-unchanged');
  assert.equal(p.entities[1].route.mode,'shared-original-eyelets');
  assert.doesNotMatch(s.calls[0].prompt,/A=整根替换/);
});

test('a revisit to the same physical anchor has a distinct visit and does not create a branch or spend holes twice',()=>{
  const c=modules.buildLaceAttachmentContract('external-loops','support',{originalSystem:'ordinary'});
  const before=modules.laceHoleBudgetSummary(c);
  c.path.orderedAnchorIds.push(...c.path.orderedAnchorIds.slice(0,2));
  assert.equal(modules.validateLaceAttachmentContract(c).valid,true);
  const p=buildLaceEntityPlan('external-loops',{attachment:c,originalSystem:'ordinary'});
  verifySingleChain(p.entities[1]);
  assert.equal(new Set(p.entities[1].route.visits.map(v=>v.visitId)).size,p.entities[1].route.visits.length);
  assert.ok(new Set(p.entities[1].route.visits.map(v=>v.anchorId)).size<p.entities[1].route.visits.length);
  assert.deepEqual(modules.laceHoleBudgetSummary(p.attachment),before);
});

test('an embedded attachment is the sole canonical master route, never combined with an invented default route',async()=>{
  const c=modules.buildLaceAttachmentContract('external-loops','support',{originalSystem:'ordinary'});
  const idMap=new Map(c.anchors.map(a=>[a.id,'custom-'+a.id]));
  for(const a of c.anchors)a.id=idMap.get(a.id);
  c.path.orderedAnchorIds=c.path.orderedAnchorIds.map(id=>idMap.get(id));
  for(const a of c.holeBudget.allocations)a.anchorId=idMap.get(a.anchorId);
  const p=buildLaceEntityPlan('external-loops',{attachment:c,originalSystem:'ordinary'});
  const images=modules.planDesignImages('master',makeOriginals());
  const fields={...images.fields,mode:'master',targetView:'left_outer',designSurfaceSelection:'["midfoot"]',laceTreatment:'external-loops',laceEntityPlan:JSON.stringify(p)};
  for(const transport of ['prepare-direct','relay']){
    const {response,route}=await send(fields,images.files,transport);assert.equal(response.status,200,await response.clone().text());
    const prompt=transport==='prepare-direct'?(await response.json()).prompt:route.outbound[0].prompt;
    assert.ok(prompt.includes(c.path.orderedAnchorIds.join(' → ')));
    const conflicting=modules.buildLaceAttachmentContract('external-loops','support',{originalSystem:'ordinary'});
    assert.ok(!prompt.includes(conflicting.path.orderedAnchorIds.join(' → ')),'Default and embedded routes must not coexist');
    const bad=await send({...fields,laceAttachment:JSON.stringify(conflicting)},images.files,transport);
    assert.equal(bad.response.status,400);assert.equal(bad.route.outbound.length,0);
    const missing=clone(p);delete missing.attachment;missing.entities[1].route={mode:'unresolved-overlay-route',evidence:'source-only-check-required',visits:[],segments:[],crossings:'projection-only-not-junctions'};
    const absent=await send({...fields,laceEntityPlan:JSON.stringify(missing)},images.files,transport);
    assert.equal(absent.response.status,400);assert.equal(absent.route.outbound.length,0);
  }
});

function actualPageFunctions(names,context){
  const page=readFileSync(new URL('../app/page.tsx',import.meta.url),'utf8');
  const ast=ts.createSourceFile('page.tsx',page,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX),found={};
  const visit=node=>{if(ts.isFunctionDeclaration(node)&&node.name&&names.includes(node.name.text))found[node.name.text]=node.getText(ast);ts.forEachChild(node,visit);};visit(ast);
  for(const name of names)assert.ok(found[name],name);
  const code=ts.transpileModule(names.map(n=>found[n]).join('\n'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
  return compileFunction(code+`\nreturn {${names.join(',')}};`,Object.keys(context))(...Object.values(context));
}

test('recovery and actual master retry retain each saved entity and need despite different current menus',async()=>{
  const initial=await workflow({count:1,seed:37,lace:'external-loops',closureSystem:'quicklace',intent:'保留原细闭合，增加独立辅助完整蓝绳'});
  assertSent(initial,1);let draft=initial.drafts[0];
  const expected={entity:clone(draft.laceEntityPlan),need:clone(draft.laceDesignNeed),attachment:clone(draft.laceAttachment)};
  const calls=[],messages=[];
  const update=(id,fn)=>{assert.equal(id,draft.id);draft=fn(draft);};
  const context={...modules,...initial.actual,
    designNameHistoryRef:{current:undefined},shoeAnalysisRef:{current:undefined},
    laceZones:undefined,
    waitForDraft:async()=>true,masterReferenceFile:async()=>undefined,
    uploads:makeOriginals(),latestRecovery:{current:null},draftsRef:{current:[draft]},selectedMaterials:['leather'],selectedDesignSurfaces:['toe'],
    logoTreatment:'recolor',laceTreatment:'original',innerTreatment:'end_wrap_only',designIntent:'现在是另一双鞋，不加鞋带',designPriority:'relationship-led',closureSystem:'none',structureProfile:{familyIds:[],evidence:'unknown'},spatialGoal:'preserve-air',batch:1,amount:1,activeId:draft.id,
    serviceReady:true,updateDraft:update,updateDraftDurably:async(id,fn)=>update(id,fn),setMessage:text=>messages.push(text),deletedDraftIds:{current:new Set()},creativeNonce:()=> 'fixture-retry',libraryEntries:[],initialDesignSurfaceIds:['midfoot'],classifyGenerationFailure:()=> 'fixture',
    callDesignApiWithGeometry:async(fields,files)=>{
      calls.push({fields,files});
      for(const transport of ['prepare-direct','relay']){const {response}=await send(fields,files,transport);assert.equal(response.status,200,await response.clone().text());}
      return 'retry-image';
    },
  };
  const actual=actualPageFunctions(['recoverySnapshot','upgradeFiveViewDraft','retryDraftMasterUnlocked'],context);
  const recovered=structuredClone(actual.recoverySnapshot([draft]));
  assert.deepEqual(recovered.drafts[0].laceEntityPlan,expected.entity);assert.deepEqual(recovered.drafts[0].laceDesignNeed,expected.need);
  await actual.retryDraftMasterUnlocked(recovered.drafts[0],new Set());assert.equal(calls.length,1,messages.join(';'));
  assert.deepEqual(JSON.parse(calls[0].fields.laceEntityPlan),expected.entity);assert.deepEqual(JSON.parse(calls[0].fields.laceDesignNeed),expected.need);assert.deepEqual(JSON.parse(calls[0].fields.laceAttachment),expected.attachment);
  assert.deepEqual(draft.laceEntityPlan,expected.entity);assert.equal(draft.status,'ready');
});

test('two front/back entities may use the same explicitly required single color without an opposing two-color command',async()=>{
  const s=await workflow({count:1,seed:71,lace:'front-back',closureSystem:'ordinary',intent:'只用蓝色。前后两根独立蓝色鞋带，各自分别系结。'});
  assertSent(s,1);const p=assertEntitySent(s.drafts[0],s.calls[0]);
  assert.deepEqual(s.drafts[0].designHypothesis.intentContract.globalColors.requiredColors,['blue']);
  assert.equal(p.entities.length,2);assert.ok(p.entities.every(e=>e.color.mode==='whole-single-color'));
  assert.doesNotMatch(s.calls[0].prompt,/前部 A 与后部 B 分别使用不同单色/);
});

test('entity and attachment cannot issue opposite primary/support roles for the same actual lace',()=>{
  const p=overlay();p.role='primary';
  assert.equal(validateLaceEntityPlan(p).valid,false);
});

test('logo-only automatic Quicklace fallback retains no phantom physical layer or extra lace authorization',async()=>{
  const s=await workflow({count:3,seed:7,lace:'automatic',logo:'recolor',surfaces:['logo'],closureSystem:'quicklace',...noReference});
  assertSent(s,3);
  for(const [i,d] of s.drafts.entries()){
    assert.equal(d.laceTreatment,'original');
    assert.equal(d.designHypothesis.lace.role,'preserved');
    assert.equal(d.designHypothesis.layers.some(l=>l.medium==='physical-lace'),false);
    assert.deepEqual(d.designSurfaceIds,['logo']);
    const p=assertEntitySent(d,s.calls[i]);assert.equal(p.entities[0].action,'preserve');
    assert.deepEqual(JSON.parse(s.calls[i].fields.designSurfaceSelection),['logo']);
  }
});
