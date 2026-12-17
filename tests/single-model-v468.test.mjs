import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compileFunction} from 'node:vm';
import ts from 'typescript';
import {workflow,makeShoeAnalysis,createRouteFixture,modules} from './helpers/design-workflow-fixture.mjs';
import {executeViewRequest} from './helpers/view-request-fixture.mjs';

function request(call,transport='prepare-direct',overrides={}) {
 const body=new FormData();
 Object.entries({...call.fields,transport,imageCount:String(call.files.length),relayBaseUrl:'https://fixture.invalid/v1',relayApiKey:'fixture',relayModel:'gpt-image-2',...overrides}).forEach(([k,v])=>body.set(k,String(v)));
 call.files.forEach(file=>body.append('images',file));
 return new Request('https://site.invalid/api/design',{method:'POST',body});
}

test('new batch and independent masters work without an analysis service or saved observation',async()=>{
 for(const [generationKind,count] of [['batch',10],['independent',1],['independent',3]]) {
  const r=await workflow({generationKind,count,materials:['leather','mesh','foam'],surfaces:['toe','forefoot','midfoot','quarter','heel','sidewall','logo'],uiDefaults:true});
  assert.equal(r.calls.length,count,r.messages.join(';'));
  for(const call of r.calls) {
   assert.equal(call.prepareStatus,200);assert.equal(call.relayStatus,200);assert.equal(call.prompt,call.outboundPrompt);
   const visibleVersion=readFileSync(new URL('../app/page.tsx',import.meta.url),'utf8').match(/\{version:'(V\d+\.\d+)'/u)?.[1];
   assert.equal(call.fields.clientBuild,visibleVersion);
   assert.equal(call.fields.shoeAnalysis,undefined);assert.equal(call.fields.analyzedCarriers,undefined);
   assert.doesNotMatch(call.prompt,/SHOE_PHOTO_FACTS_V1|按观察表/);
   for(const token of ['MASTER DESIGN EXECUTION:','ORIGINAL_COMPONENTS_V1','MATERIAL_PERMISSIONS_V1','\nLOGO:']) assert.equal(call.prompt.split(token).length,2);
   assert.match(call.prompt,/依据原图逐片核对设计载体/);
  }
  assert.ok(r.drafts.every(d=>!d.shoeAnalysis&&!d.designHypothesis?.analyzedCarriers));
 }
});

test('duplicate retry preserves the frozen design without introducing analysis',async()=>{
 const r=await workflow({count:1,materials:['leather'],surfaces:['midfoot','logo'],uiDefaults:true,generatedImages:['same','new'],initialImageSignatures:['same']});
 assert.equal(r.calls.length,2,r.messages.join(';'));
 for(const key of ['originalComponentPlan','materialDirective','designSurfaceSelection','logoTreatment','styleDirective']) assert.equal(r.calls[0].fields[key],r.calls[1].fields[key]);
 for(const call of r.calls){assert.equal(call.prepareStatus,200);assert.equal(call.relayStatus,200);assert.equal(call.fields.shoeAnalysis,undefined);}
});

test('material-only scope reduction never silently drops an explicit sidewall request',async()=>{
 for(const options of [{surfaces:['sidewall']},{surfaces:['midfoot','sidewall'],intent:'中底侧面改蓝色'}]) {
  const r=await workflow({count:1,materials:['leather','mesh'],uiDefaults:true,...options});
  assert.equal(r.calls.length,0);
  assert.ok(r.messages.some(m=>/核对选区|实际可设计位置|未选择泡棉或橡胶材质/.test(m)),r.messages.join(';'));
 }
 const valid=await workflow({count:1,materials:['leather','foam'],surfaces:['midfoot','sidewall'],intent:'中底侧面改蓝色',uiDefaults:true});
 assert.equal(valid.calls.length,1,valid.messages.join(';'));
 assert.ok(valid.drafts[0].designSurfaceIds.includes('sidewall'));
});

test('saved no-observation requests, including V4.67 drafts, are accepted through both transports',async()=>{
 const r=await workflow({count:1,materials:['leather'],surfaces:['midfoot'],uiDefaults:true});
 for(const transport of ['prepare-direct','relay']) for(const clientBuild of ['V4.66','V4.67','V4.68']) {
  const route=createRouteFixture();const response=await route.POST(request(r.calls[0],transport,{clientBuild,shoeAnalysis:'null'}));
  assert.equal(response.status,200,await response.clone().text());await response.text();
  assert.equal(route.outbound.length,transport==='relay'?1:0);
 }
});

test('actual single-card retry retains the saved scope and components with no analysis prerequisite',async()=>{
 const r=await workflow({count:1,materials:['leather','mesh'],surfaces:['midfoot','quarter','logo'],uiDefaults:true});
 const saved=structuredClone(r.drafts[0]),state={current:[saved]},messages=[],calls=[];
 const source=readFileSync(new URL('../app/page.tsx',import.meta.url),'utf8'),ast=ts.createSourceFile('page.tsx',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
 let fn;const visit=n=>{if(ts.isFunctionDeclaration(n)&&n.name?.text==='retryDraftMasterUnlocked')fn=n.getText(ast);ts.forEachChild(n,visit);};visit(ast);assert.ok(fn);
 const code=ts.transpileModule(fn,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText;
 const update=(id,f)=>{state.current=state.current.map(d=>d.id===id?f(d):d);};
 const context={...modules,upgradeFiveViewDraft:async d=>d,serviceReady:true,draftsRef:state,libraryEntries:[],initialDesignSurfaceIds:[],
  updateDraftDurably:async(id,f)=>update(id,f),updateDraft:update,waitForDraft:async()=>true,masterReferenceFile:async()=>undefined,
  draftStyleDirective:r.actual.draftStyleDirective,runtimeDesignDna:r.actual.runtimeDesignDna,creativeNonce:()=> 'manual-retry',setMessage:m=>messages.push(m),
  callDesignApiWithGeometry:async(fields,files)=>{calls.push({fields,files});for(const transport of ['prepare-direct','relay']){const response=await createRouteFixture().POST(request({fields,files},transport));assert.equal(response.status,200,await response.clone().text());await response.text();}return 'retried-image';}
 };
 const retry=compileFunction(code+';return retryDraftMasterUnlocked;',Object.keys(context))(...Object.values(context));
 await retry(saved,new Set());
 assert.equal(calls.length,1,messages.join(';'));assert.equal(state.current[0].imageUrl,'retried-image',messages.join(';'));
 assert.equal(calls[0].fields.shoeAnalysis,'null');
 for(const key of ['originalComponentPlan','materialDirective','designSurfaceSelection','logoTreatment','styleDirective']) assert.equal(calls[0].fields[key],r.calls[0].fields[key]);
});

test('supplied historical master observations remain bound to original photo, material and carriers',async()=>{
 const r=await workflow({count:1,materials:['leather','foam'],surfaces:['midfoot'],uiDefaults:true});
 const call=r.calls[0],a=await makeShoeAnalysis();
 const bindings=JSON.parse(call.fields.originalComponentPlan).bindings.filter(b=>b.target==='panel-surface');
 const analyzedCarriers=bindings.map(b=>({layerId:b.layerId,panelIds:a.facts.panels.filter(p=>b.resourceIds.includes('region:'+p.region)).map(p=>p.id)}));
 const fields={clientBuild:'V4.67',shoeAnalysis:JSON.stringify(a),targetOriginalDigest:a.photos.find(p=>p.viewId==='left_outer').sha256,analyzedCarriers:JSON.stringify(analyzedCarriers)};
 for(const transport of ['prepare-direct','relay']) {
  const route=createRouteFixture(),valid=await route.POST(request(call,transport,fields));
  assert.equal(valid.status,200,await valid.clone().text());await valid.text();
  for(const overrides of [{targetOriginalDigest:'a'.repeat(64)},{laceMaterialSelections:'["mesh"]'},{analyzedCarriers:'[{"layerId":"fake","panelIds":["made-up"]}]'}]) {
   const bad=createRouteFixture(),response=await bad.POST(request(call,transport,{...fields,...overrides}));
   assert.equal(response.status,400,await response.clone().text());assert.equal(bad.outbound.length,0);
  }
 }
});

test('five views and revised-master transfer work without independent analysis',async()=>{
 for(const target of ['left_outer','left_inner','pair_heels','pair_45','pair_top']) {
  const r=await executeViewRequest({target,fields:{clientBuild:'V4.68',designAuthority:'current-master-image'}});
  assert.doesNotMatch(r.prompt,/SHOE_PHOTO_FACTS_V1|MASTER DESIGN EXECUTION|SHOE_HYPOTHESIS_V1/);
  assert.equal(r.prompt.split('FIVE-VIEW TRANSFER CONTRACT').length,2);
  assert.equal(r.roles.filter(role=>role==='TARGET_ORIGINAL_DETAIL_BOARD').length,1);
 }
});

function retiredEndpoint(auth) {
 const source=readFileSync(new URL('../app/api/shoe-analysis/route.ts',import.meta.url),'utf8');
 const code=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;
 const exports={};let calls=0;
 compileFunction(code,['exports','require','fetch'])(exports,()=>({requireInternalUser:async()=>({response:auth})}),async()=>{calls++;throw Error('No analysis service may be called');});
 return {...exports,calls:()=>calls};
}
test('old pages get an authenticated no-charge refresh response; no vision request is made',async()=>{
 const endpoint=retiredEndpoint(),url='https://site.invalid/api/shoe-analysis';
 assert.deepEqual(await (await endpoint.GET(new Request(url))).json(),{configured:false,enabled:false});
 const response=await endpoint.POST(new Request(url,{method:'POST'}));assert.equal(response.status,410);assert.match((await response.json()).error,/刷新/);assert.equal(endpoint.calls(),0);
 for(const method of ['GET','POST']) {const f=retiredEndpoint(Response.json({error:'login'},{status:401}));assert.equal((await f[method](new Request(url,{method}))).status,401);assert.equal(f.calls(),0);}
});

test('page has no automatic vision call or analysis-model field and preserves historic recovery data',()=>{
 const page=readFileSync(new URL('../app/page.tsx',import.meta.url),'utf8');
 assert.doesNotMatch(page,/ensureShoeAnalysis|requestShoePhotoAnalysis|shoe-analysis-client|shoeAnalysisFlight|value=\{analysisModel\}/);
 assert.match(page,/根据原鞋照片设计/);
 assert.match(page,/shoeAnalysis: shoeAnalysisRef.current/);
 assert.match(page,/parseShoePhotoAnalysis\(saved.shoeAnalysis\)/);
 assert.match(page,/\.\.\.state.profiles\[relaySlot\], baseUrl, apiKey, model/);
});
