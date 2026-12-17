import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { compileFunction } from 'node:vm';
import ts from 'typescript';
import { workflow, modules, createRouteFixture, makeOriginals, catalogs } from './helpers/design-workflow-fixture.mjs';
import { executeViewRequest } from './helpers/view-request-fixture.mjs';

// S11: seven complete visible metal eyelets, plus an uncertain right-edge fragment.
// S12: no countable metal hole; lower fixing is occluded, so no over-budget claim.
// The images motivate the constraint; synthetic bytes here test execution only.
const ROOT = new URL('..', import.meta.url);
const clone = value => structuredClone(value);
const bodyIntent = '鞋身主设计，原黑细闭合保留，小环承接辅助粗绳跨鞋舌，背面安装由我负责。';
function counted({ lateral = 5, medial = 5, shoes = ['left', 'right'], treatment = 'new-eyelets', holesPerAnchor = 1, origin = 'new', reserved = 0 } = {}) {
  const contract = modules.buildLaceAttachmentContract(treatment, 'support', { originalSystem: treatment === 'replace-gauge' ? 'ordinary' : 'quicklace' });
  const base = clone(contract.anchors);
  contract.anchors = ['lateral', 'medial'].flatMap(side => Array.from({ length: side === 'lateral' ? lateral : medial }, (_, i) => ({
    ...base.find(a => a.side === side), id: `${side}-anchor-${i}`, pairId: `pair-${i}`, station: ['front','mid-front','mid','mid-rear','rear'][Math.min(i,4)], scope: 'individual-visible-anchor', evidence: 'target-visible',
  })));
  contract.path.orderedAnchorIds = Array.from({length: Math.max(lateral, medial)}, (_, i) => ['lateral', 'medial'].map(side => `${side}-anchor-${i}`)).flat().filter(id => contract.anchors.some(a => a.id === id));
  const holes = [], allocations = [];
  for (const shoe of shoes) for (const anchor of contract.anchors) {
    const holeIds = Array.from({length: holesPerAnchor}, (_, i) => `${anchor.id}-hole-${i}`);
    for (const id of holeIds) holes.push({id, shoe, side: anchor.side, origin, evidence: origin === 'original' ? 'target-visible' : 'planned'});
    allocations.push({anchorId: anchor.id, shoe, side: anchor.side, holeIds, reservedNewHoles: reserved});
  }
  contract.holeBudget = {version: 1, maxPerShoeSide: 5, review: 'image-review-required', holes, allocations};
  return contract;
}
function independentlyCount(contract) {
  const counts = { 'left:lateral': 0, 'left:medial': 0, 'right:lateral': 0, 'right:medial': 0 };
  const seen = new Set();
  for (const hole of contract.holeBudget.holes) {
    const key = `${hole.shoe}:${hole.side}:${hole.id}`;
    if (seen.has(key) || hole.origin !== 'new') continue;
    seen.add(key); counts[`${hole.shoe}:${hole.side}`]++;
  }
  for (const a of contract.holeBudget.allocations) counts[`${a.shoe}:${a.side}`] += a.reservedNewHoles;
  return counts;
}
async function send(fields, files, transport = 'prepare-direct') {
  const route = createRouteFixture(), body = new FormData();
  Object.entries({...fields, transport, imageCount: String(files.length), relayBaseUrl:'https://fixture.invalid/v1', relayApiKey:'fixture'}).forEach(([k,v]) => body.append(k, String(v)));
  files.forEach(file => body.append('images', file));
  const response = await route.POST(new Request('https://fixture.invalid/api/design', {method:'POST', body}));
  return {response, route};
}
function masterFields(contract) {
  const plan = modules.planDesignImages('master', makeOriginals());
  return {files: plan.files, fields: {...plan.fields, mode:'master', targetView:'left_outer', designSurfaceSelection:'["midfoot"]', logoTreatment:'original', laceTreatment:contract.treatment, laceAttachment:JSON.stringify(contract)}};
}
function assertValid(contract, expected = true) {
  const result = modules.validateLaceAttachmentContract(contract);
  assert.equal(result.valid, expected, JSON.stringify(result));
  assert.equal(result.productionReady, false);
  return result;
}

test('five newly penetrated holes per anatomical side and shoe are allowed; six on any one side are rejected', () => {
  const exact = counted();
  assert.deepEqual(independentlyCount(exact), {'left:lateral':5,'left:medial':5,'right:lateral':5,'right:medial':5});
  assertValid(exact);
  assert.deepEqual(modules.parseLaceAttachmentContract(exact).holeBudget, exact.holeBudget);
  for (const side of ['lateral','medial']) {
    const excess = counted();
    const a = excess.holeBudget.allocations.find(a => a.shoe === 'left' && a.side === side);
    a.holeIds.push('sixth-penetration');
    excess.holeBudget.holes.push({id:'sixth-penetration',shoe:'left',side,origin:'new',evidence:'planned'});
    assert.ok(modules.validateLaceAttachmentContract(excess).issues.some(issue => /6|超过/.test(issue)), 'Budget, not mismatched pairs, must explain this rejection');
    assertValid(excess, false);
    assert.equal(modules.parseLaceAttachmentContract(excess), undefined);
  }
});

test('original eyelets do not consume new-hole budget even when there are more than five', () => {
  const c = counted({treatment:'replace-gauge', lateral:7, medial:7, origin:'original'});
  assert.deepEqual(Object.values(independentlyCount(c)), [0,0,0,0]);
  assertValid(c);
  assert.deepEqual(modules.parseLaceAttachmentContract(c).holeBudget, c.holeBudget);
});

test('a soft loop requiring multiple penetrations spends each hole, not one allowance per loop', () => {
  const c = counted({treatment:'external-loops', lateral:3, medial:3, holesPerAnchor:2});
  assert.equal(independentlyCount(c)['left:lateral'],6);
  assertValid(c, false);
  for (const shoe of ['left','right']) for (const side of ['lateral','medial']) {
    const a = c.holeBudget.allocations.find(a => a.shoe === shoe && a.anchorId === `${side}-anchor-2`);
    const removed = a.holeIds.pop();
    c.holeBudget.holes = c.holeBudget.holes.filter(h => !(h.shoe === shoe && h.side === side && h.id === removed));
  }
  assert.equal(independentlyCount(c)['left:lateral'],5);
  assertValid(c);
});

test('unknown backside installation remains a bounded concept, and its reserved penetrations cannot exceed the cap', () => {
  const c = counted({treatment:'external-loops', lateral:2, medial:2, holesPerAnchor:0, reserved:2});
  const checked = assertValid(c);
  assert.ok(checked.unresolved.length);
  assert.equal(c.installation.backsideFixation, 'user-to-resolve');
  assert.equal(c.holeBudget.holes.length, 0, 'Reservations must not fabricate observed holes');
  assertValid(counted({treatment:'external-loops', lateral:3, medial:3, holesPerAnchor:0, reserved:2}), false);
});

test('shared hole references and repeated camera views do not spend an existing physical hole again', () => {
  const c = counted({treatment:'external-loops', lateral:3, medial:3, holesPerAnchor:1});
  for (const shoe of ['left','right']) for (const side of ['lateral','medial']) {
    const allocation = c.holeBudget.allocations.find(a => a.shoe === shoe && a.side === side && a.anchorId.endsWith('-2'));
    const oldId = allocation.holeIds[0];
    allocation.holeIds = [`${side}-anchor-0-hole-0`];
    c.holeBudget.holes = c.holeBudget.holes.filter(h => !(h.shoe === shoe && h.side === side && h.id === oldId));
  }
  assert.deepEqual(Object.values(independentlyCount(c)), [2,2,2,2]);
  assertValid(c);
  const parsed = modules.parseLaceAttachmentContract(JSON.parse(JSON.stringify(c)));
  assert.deepEqual(parsed.holeBudget, c.holeBudget);
});

test('invalid hole identities, side assignments and fractional or enlarged allowances fail closed', () => {
  const mutations = [
    c => {c.holeBudget.maxPerShoeSide = 6;},
    c => {c.holeBudget.allocations[0].reservedNewHoles = -1;},
    c => {c.holeBudget.allocations[0].reservedNewHoles = 1.5;},
    c => {c.holeBudget.allocations[0].holeIds = ['unregistered'];},
    c => {c.holeBudget.allocations[0].side = 'medial';},
    c => {c.holeBudget.holes[0].shoe = 'visible-left';},
    c => {c.holeBudget.allocations[0].anchorId = 'not-an-anchor';},
  ];
  for (const mutate of mutations) {const c=counted(); mutate(c); assertValid(c,false); assert.equal(modules.parseLaceAttachmentContract(c), undefined);}
});

test('the actual API rejects over-budget data before both transports and accepts the exact five boundary', async () => {
  for (const number of [5,6]) for (const transport of ['prepare-direct','relay']) {
    const c = counted();
    if(number===6) {
      c.holeBudget.holes.push({id:'sixth-penetration',shoe:'left',side:'lateral',origin:'new',evidence:'planned'});
      c.holeBudget.allocations.find(a=>a.shoe==='left'&&a.side==='lateral').holeIds.push('sixth-penetration');
    }
    const {fields,files} = masterFields(c);
    const {response,route} = await send(fields,files,transport);
    assert.equal(response.status, number === 5 ? 200 : 400, await response.clone().text());
    assert.equal(route.outbound.length, number === 5 && transport === 'relay' ? 1 : 0);
  }
});

test('actual generation saves the same bounded budget from hypothesis through Draft and both request transports', async () => {
  for (const lace of ['external-loops','external-hangers','new-eyelets']) {
    const state=await workflow({count:2,seed:7,lace,closureSystem:'quicklace',designPriority:'body-led',intent:bodyIntent});
    assert.equal(state.calls.length,2,state.messages.join(';'));
    for (const [i,draft] of state.drafts.entries()) {
      const c=draft.laceAttachment;
      assert.ok(c.holeBudget,'A prompt sentence alone is not a saved hole budget');
      assert.deepEqual(c, draft.designHypothesis.lace.attachment);
      assert.deepEqual(JSON.parse(state.calls[i].fields.laceAttachment),c);
      assertValid(c);
      assert.ok(Object.values(independentlyCount(c)).every(n=>n<=5));
      assert.ok(Object.values(independentlyCount(c)).some(n=>n<5),'Five is a ceiling, not a default fill quota');
      assert.equal(state.calls[i].prepareStatus,200);
      assert.equal(state.calls[i].relayStatus,200);
      assert.equal(state.calls[i].prompt,state.calls[i].outboundPrompt);
    }
  }
});

test('legacy uncounted saved contracts retain unknown status rather than inventing five or zero observed holes', () => {
  const old=counted(); delete old.holeBudget;
  const restored=modules.parseLaceAttachmentContract(JSON.parse(JSON.stringify(old)));
  assert.ok(restored);
  assert.equal(restored.holeBudget,undefined);
  assert.equal(modules.laceHoleBudgetSummary(restored).status,'uncounted');
  assert.equal(modules.validateLaceAttachmentContract(restored).productionReady,false);
});

function actualPageFunctions(names, context) {
  const page=readFileSync(new URL('app/page.tsx',ROOT),'utf8');
  const ast=ts.createSourceFile('page.tsx',page,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX), found={};
  const visit=node=>{if(ts.isFunctionDeclaration(node)&&node.name&&names.includes(node.name.text)) found[node.name.text]=node.getText(ast); ts.forEachChild(node,visit);};
  visit(ast);
  for(const name of names) assert.ok(found[name],`actual page function ${name} must exist`);
  const code=ts.transpileModule(names.map(name=>found[name]).join('\n'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
  return compileFunction(code+`\nreturn {${names.join(',')}};`,Object.keys(context))(...Object.values(context));
}

test('actual recovery snapshot and master retry preserve the hole identities and do not silently allocate a new budget', async()=>{
  const initial=await workflow({count:1,seed:37,lace:'external-loops',closureSystem:'quicklace',designPriority:'body-led',intent:bodyIntent});
  assert.equal(initial.calls.length,1,initial.messages.join(';'));
  let draft=initial.drafts[0];
  assert.ok(draft.laceAttachment.holeBudget);
  const expected=clone(draft.laceAttachment), calls=[], messages=[];
  const update=(id,fn)=>{assert.equal(id,draft.id); draft=fn(draft);};
  const context={...modules,
    designNameHistoryRef:{current:undefined},shoeAnalysisRef:{current:undefined},laceZones:undefined,
    waitForDraft:async()=>true,masterReferenceFile:async()=>undefined,
    ...initial.actual,
    uploads:makeOriginals(), latestRecovery:{current:null},draftsRef:{current:[draft]},selectedMaterials:['film','mesh'],
    selectedDesignSurfaces:['midfoot'],logoTreatment:'original',laceTreatment:'external-loops',innerTreatment:'end_wrap_only',
    designIntent:bodyIntent,designPriority:'body-led',closureSystem:'quicklace',structureProfile:{familyIds:[],evidence:'unknown'},spatialGoal:'open',batch:1,amount:1,activeId:draft.id,
    serviceReady:true,updateDraft:update,updateDraftDurably:async(id,fn)=>update(id,fn),
    setMessage:text=>messages.push(text),deletedDraftIds:{current:new Set()},creativeNonce:()=> 'fixture-retry',
    libraryEntries:[],initialDesignSurfaceIds:['midfoot'],classifyGenerationFailure:()=> 'fixture',
    callDesignApiWithGeometry:async(fields,files)=>{
      calls.push({fields,files});
      for(const transport of ['prepare-direct','relay']) {
        const {response}=await send(fields,files,transport);
        assert.equal(response.status,200,await response.clone().text());
      }
      return 'retry-image';
    },
  };
  const actual=actualPageFunctions(['recoverySnapshot','upgradeFiveViewDraft','retryDraftMasterUnlocked'],context);
  // IndexedDB's structured clone, not JSON, also keeps the original File bytes.
  const recovered=structuredClone(actual.recoverySnapshot([draft]));
  assert.deepEqual(recovered.drafts[0].laceAttachment,expected);
  await actual.retryDraftMasterUnlocked(recovered.drafts[0],new Set());
  assert.equal(calls.length,1,messages.join(';'));
  assert.deepEqual(JSON.parse(calls[0].fields.laceAttachment),expected);
  assert.deepEqual(draft.laceAttachment,expected);
  assert.equal(draft.status,'ready');
});

test('all five-view and in-place requests reuse the saved budget without altering image attachment authority',async()=>{
  const contract=counted({lateral:2,medial:2});
  assertValid(contract);
  for(const mode of ['view','modify','repair']) for(const target of ['left_outer','left_inner','pair_top','pair_heels','pair_45']) {
    const control=await executeViewRequest({mode,target});
    const current=await executeViewRequest({mode,target,fields:{laceTreatment:contract.treatment,laceAttachment:JSON.stringify(contract)}});
    assert.deepEqual(current.roles,control.roles);
    assert.deepEqual(current.files.map(f=>f.name),control.files.map(f=>f.name));
    for(let i=0;i<current.files.length;i++) assert.equal(await current.files[i].text(),await control.files[i].text());
    assert.notEqual(current.prompt,control.prompt,'The saved attachment identity must reach the actual image request');
    assert.doesNotMatch(current.prompt,/LACE_ATTACHMENT_V1 mode=/,'Derivative views must not execute a fresh anchor construction plan');
    if(mode!=='view') assert.match(current.prompt,/CURRENT_TARGET/);
    assert.deepEqual(contract.holeBudget,counted({lateral:2,medial:2}).holeBudget,'Changing camera must not spend or rewrite hole IDs');
  }
});

test('explicit over-budget new-hole instructions cannot reach either image transport while original-hole counts remain legal', async()=>{
  const c=counted({lateral:2,medial:2});
  const seed=masterFields(c);
  for(const text of ['每侧新增6个鞋孔，穿完整第二条鞋带','每只鞋外侧新增八个金属眼，保留原带', '外侧改为六个新增穿透孔', '每侧只需4个小环，每环穿2个新孔']) {
    for(const transport of ['prepare-direct','relay']) {
      const {response,route}=await send({...seed.fields,instruction:text,styleDirective:text},seed.files,transport);
      assert.equal(response.status,400,await response.clone().text());
      assert.equal(route.outbound.length,0);
    }
  }
  for(const text of ['原鞋每侧有8个原孔，保持原孔，不增加孔', '原鞋每侧有8个鞋眼，只用原孔', '左右两侧总共新增8孔，每侧4个','不要每侧新增6孔，新增孔最多5个且按造型需要']) {
    const {response}=await send({...seed.fields,instruction:text,styleDirective:text},seed.files);
    assert.equal(response.status,200,await response.clone().text());
  }
});

test('opposed anchors require real same-shoe pairing and an actual cross-side route, not a pair label on a same-side chain',()=>{
  const c=counted({treatment:'external-loops',lateral:3,medial:3});
  assertValid(c);
  const mutations=[
    x=>{delete x.anchors[0].pairId;},
    x=>{x.anchors.find(a=>a.side==='medial').station='rear';},
    x=>{x.anchors.find(a=>a.side==='medial').pairId='unpaired';},
    x=>{x.path.orderedAnchorIds=x.anchors.filter(a=>a.side==='lateral').map(a=>a.id).concat(x.anchors.filter(a=>a.side==='medial').map(a=>a.id));},
  ];
  for(const mutate of mutations){const changed=clone(c);mutate(changed);assertValid(changed,false);}
});

const routeIdentity=c=>JSON.stringify({
  anchors:c.anchors.map(({kind,side,station,pairId,position})=>({kind,side,station,pairId,position})),
  topology:c.path.topology,shape:c.path.visualShape,order:c.path.orderedAnchorIds,
  holes:c.holeBudget,
});

test('fixed-seed changes to the real body composition causally move lacing stations and budget before the outgoing request',async()=>{
  const results=[];
  for(const surface of ['forefoot','quarter','sidewall']) {
    const state=await workflow({count:1,seed:71,surfaces:[surface],materials:['leather','foam'],
      lace:'external-loops',designPriority:'body-led',closureSystem:'quicklace',
      intent:'鞋身为主，丰富表达，独立外层粗绳辅助',referencePrograms:[],sourceVariants:[],includeEstablishedMethods:true});
    assert.equal(state.calls.length,1,state.messages.join(';'));
    const draft=state.drafts[0], c=draft.laceAttachment, body=draft.designHypothesis.bodyPlan;
    assert.ok(body.primaryRegions.includes(surface));
    assertValid(c);
    assert.deepEqual(JSON.parse(state.calls[0].fields.laceAttachment),c);
    assert.match(state.calls[0].prompt,/LACE_HOLE_BUDGET_V1 maxPerShoeSide=5/);
    assert.ok(c.path.visualShape);
    for(const a of c.anchors){assert.ok(a.station);assert.ok(state.calls[0].prompt.includes(a.id));}
    results.push({body,c,prompt:state.calls[0].prompt});
  }
  assert.equal(new Set(results.map(({c})=>routeIdentity(c))).size,3,'Body-front, body-rear, and low-field plans cannot all receive the same stamped lacing path');
  assert.ok(new Set(results.map(({c})=>c.anchors.length)).size>1,'The budget must follow necessary stations rather than fill a fixed batch quota');
  const {buildBodyLaceAttachment}=await import('../lib/lace-body-route.ts');
  for(const {body,c} of results){
    const placebo=buildBodyLaceAttachment('external-loops','support',{bodyPlan:{...body,executionKey:'label-only-placebo',instruction:'different title only'},originalSystem:'quicklace',sourceIds:c.sourceIds});
    assert.equal(routeIdentity(placebo),routeIdentity(c),'Identity labels cannot be the cause of a different physical route');
  }
});

test('the new hole ceiling does not override an explicit ordinary-lace primary replacement',async()=>{
  const state=await workflow({count:1,seed:19,surfaces:[],lace:'replace-gauge',designPriority:'lace-led',closureSystem:'ordinary',intent:'只改鞋带，鞋带作为主角，沿原孔整条换粗圆绳，不增加孔'});
  assert.equal(state.calls.length,1,state.messages.join(';'));
  const draft=state.drafts[0],prompt=state.calls[0].prompt;
  assert.equal(draft.laceAttachment.mode,'existing-hole-replacement');
  assert.equal(draft.designHypothesis.lace.role,'primary');
  assert.deepEqual(Object.values(independentlyCount(draft.laceAttachment)),[0,0,0,0]);
  assert.match(prompt,/整条换规格 A/);
  assert.doesNotMatch(prompt,/原细闭合\s*A\s*完整保留/,'Ordinary replacement A must not inherit an unconditional Quicklace-only lock');
  assert.doesNotMatch(prompt,/先完成鞋身主设计/,'A budget cannot turn an explicit lace-primary task into mandatory body-primary');
});

test('legacy uncounted groups stay readable but six explicit individual new eyelets cannot use legacy absence as a budget bypass',async()=>{
  for(const n of [5,6]) {
    const c=counted({lateral:n,medial:n}); delete c.holeBudget;
    assertValid(c,n===5);
    for(const transport of ['prepare-direct','relay']) {
      const seed=masterFields(c), {response,route}=await send(seed.fields,seed.files,transport);
      assert.equal(response.status,n===5?200:400,await response.clone().text());
      assert.equal(route.outbound.length,n===5&&transport==='relay'?1:0);
    }
  }
  const groups=counted({lateral:1,medial:1}); delete groups.holeBudget;
  groups.anchors.forEach(anchor=>{anchor.scope='visible-support-group';delete anchor.pairId;delete anchor.station;});
  assertValid(groups);
  assert.equal(modules.laceHoleBudgetSummary(groups).status,'uncounted');
  assert.equal(modules.parseLaceAttachmentContract(groups).holeBudget,undefined);
});

test('this-shoe overlay preset does not survive a successful original replacement and drive the next shoe request',async()=>{
  for(const name of ['setUploadBatch','setUploadAt']) {
    const state={...modules.fineClosureOverlayPreset(),uploads:makeOriginals().map(item=>({...item,url:'previous:'+item.viewId}))};
    const page=readFileSync(new URL('app/page.tsx',ROOT),'utf8'),ast=ts.createSourceFile('page.tsx',page,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
    let source;
    const visit=node=>{if(ts.isFunctionDeclaration(node)&&node.name?.text===name)source=node.getText(ast);ts.forEachChild(node,visit);};visit(ast);
    let failed=true;
    const context={...modules,...catalogs,
      uploadBusyRef:{current:false},uploadAngles:modules.originalViews.map(item=>item.label),
      URL:{createObjectURL:file=>'fixture:'+file.name,revokeObjectURL:()=>{}},
      compressImage:async file=>{if(failed)throw Error('fixture unreadable image');return file;},
    };
    for(const setter of new Set(source.match(/\bset[A-Z]\w+/g))){
      if(setter===name)continue;
      context[setter]=value=>{const key=setter.slice(3,4).toLowerCase()+setter.slice(4);state[key]=typeof value==='function'?value(state[key]):value;};
    }
    const actual=actualPageFunctions([name],context)[name],files=makeOriginals().map(item=>item.file);
    const invoke=()=>name==='setUploadBatch'?actual(files):actual(0,files[0]);
    await invoke();
    assert.equal(state.laceTreatment,'external-loops','Failed decode must preserve the current shoe task');
    assert.equal(state.closureSystem,'quicklace');
    assert.equal(state.designPriority,'body-led');
    failed=false;await invoke();
    const next=await workflow({count:12,seed:73,lace:state.laceTreatment,closureSystem:state.closureSystem,designPriority:state.designPriority,materials:['leather','foam'],intent:''});
    assert.equal(next.calls.length,12,next.messages.join(';'));
    assert.equal(state.laceTreatment,'automatic','The previous shoe-specific explicit overlay action leaked through the actual upload handler');
    assert.ok(next.drafts.some(d=>d.laceTreatment==='original'),'The next ordinary shoe must retain a real no-lacing-action alternative');
    assert.ok(!next.drafts.every(d=>d.laceTreatment==='external-loops'));
    for(const [i,draft]of next.drafts.entries())assert.equal(next.calls[i].fields.laceTreatment,draft.laceTreatment);
  }
});

test('normal automatic design retains no-lacing alternatives and a known laceless shoe keeps all complete body plans without holes',async()=>{
  for(const closureSystem of ['unknown','none']) {
    const state=await workflow({count:30,seed:73,lace:'automatic',closureSystem,designPriority:'relationship-led',intent:'鞋身做完整设计，丰富表达'});
    assert.equal(state.calls.length,30,state.messages.join(';'));
    assert.ok(state.drafts.some(d=>d.laceTreatment==='original'));
    if(closureSystem==='none')for(const [i,draft]of state.drafts.entries()){
      assert.equal(draft.laceTreatment,'original');
      assert.equal(draft.laceAttachment,undefined);
      assert.ok(draft.designHypothesis.layers.some(l=>l.medium==='surface'&&l.role==='primary'));
      assert.equal(state.calls[i].fields.laceTreatment,'original');
      assert.doesNotMatch(state.calls[i].prompt,/LACE_ATTACHMENT_V1 mode=/);
    }
  }
});
