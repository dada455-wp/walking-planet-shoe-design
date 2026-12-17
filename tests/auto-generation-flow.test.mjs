import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { compileFunction } from 'node:vm';
import ts from 'typescript';
import { createRouteFixture, makeOriginals, modules } from './helpers/design-workflow-fixture.mjs';

const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
const route = readFileSync(new URL('../app/api/design/route.ts', import.meta.url), 'utf8');
const colorDna = readFileSync(new URL('../lib/color-dna.ts', import.meta.url), 'utf8');

test('generation requires designer-confirmed materials and editable surfaces with no automatic material fallback', () => {
  assert.match(page, /if \(!selectedMaterials\.length\)/);
  assert.match(page, /const materialsForRun = selectedMaterials/);
  assert.match(page, /请先根据实鞋选择至少一种鞋面材质/);
  assert.match(page, /if \(!selectedDesignSurfaces\.length && !resolveExplicitLaceOnlyAction\(designIntent\) && \(automaticDesignMix \|\| !laceTreatmentChangesSurface\(laceTreatment\)\)\)/);
  assert.match(page, /鞋带与固定孔/);
  assert.match(page, /generateBatch\(count, uploads, materialsForRun, selectedDesignSurfaces, designIntent\.trim\(\), 'batch'\)/);
  assert.match(page, /designSurfaceCatalog/);
  assert.match(page, /选择要设计的位置/);
  for (const label of ['主要鞋面', '鞋头', '后跟', '中底侧面', 'Logo', '普通鞋带']) assert.match(page, new RegExp(label));
  assert.match(page, /鞋子始终不变/);
  assert.match(page, /expandDesignSurfaceGroups/);
  assert.doesNotMatch(page, /recommendedMaterials/);
  assert.doesNotMatch(page, /recommendMaterialsFromPhotos/);
  assert.match(page, /先在原图确认它确实是开放网面/);
});

test('material selection uses five plain-language groups while retaining ten internal rules', () => {
  for (const group of ['透气软面', '可上色实体面', '特殊绒面', '塑胶与橡胶覆盖件', '复合鞋面']) assert.match(page, new RegExp(group));
  for (const material of ['mesh', 'knit', 'woven', 'synthetic', 'leather', 'suede', 'film', 'rubber', 'foam', 'composite']) assert.match(page, new RegExp(`${material}: \\{ group:`));
  assert.match(page, /EVA \/ PU 中底泡棉/);
  assert.match(page, /foam: '只处理原图可确认的非接地泡棉侧墙/);
  assert.match(page, /怎么看：/);
  assert.match(page, /能怎么做：/);
  assert.doesNotMatch(page, /<small>\{material\.designLogic\}<\/small>/);
  assert.match(page, /const materialPermissionRule = '共同规则：选材只决定工艺/);
  assert.match(page, /selectedMaterialBrief = selectedMaterialEntries\.map\(\(item\) => `\$\{item\.name\}：\$\{conciseMaterialRule\[item\.id\]/);
});

test('temporary service and connection failures are automatically requeued once', () => {
  assert.match(page, /const transientRecoveryAttempts = new Map/);
  assert.match(page, /failureKind === 'service_busy' \|\| failureKind === 'connection'/);
  assert.match(page, /pending\.push\(seed\)/);
  assert.match(page, /已自动放回队列错峰续跑一次/);
});

test('master batches use at most two workers and completed cards render before recovery storage finishes', () => {
  assert.match(page, /const workers = Math\.min\(2, pending\.length\)/);
  assert.match(page, /Array\.from\(\{ length: workers \}, \(\) => worker\(\)\)/);
  assert.match(page, /setDrafts\(\[\.\.\.next\]\).*void queueRecoveryWrite\(workspace\)/s);
});

test('batch generation stops after master images and five views require an explicit user action', () => {
  assert.match(page, /主图已全部生成完成；五视图将在你选中满意主图并主动生成时开始/);
  assert.match(page, /item\.status === 'ready' \? '生成五视图'/);
  assert.match(page, /查看五视图/);
  assert.match(page, /查看页面本身不会产生图片请求/);
  assert.equal((page.match(/void ensureViews\(draft\)/g) || []).length, 1);
});

test('non-graphic systems can finish through composition while generic splatter remains gated', () => {
  assert.match(route, /ZERO-GRAPHIC LOCK/);
  assert.match(route, /one readable composition/);
  assert.match(route, /do not alter shoe construction or use generic effects as filler/i);
});

test('material and finish responsibilities stay separate', () => {
  assert.match(page, /制作转译=/);
  assert.match(page, /`视觉主导：\$\{creationMode\}\$\{visualAuthorityBrief\}`/);
  assert.match(page, /`设计范围：\$\{compositionBrief\}`/);
  assert.match(route, /Keep panel boundaries, existing perforations, layers, and texture intact/i);
  assert.match(route, /Original material identity is immutable/i);
  assert.match(route, /Never replace one material with another/i);
});

test('toe location authorization does not override the toe material finish limits', () => {
  assert.match(page, /鞋头顶面／包头/);
  assert.match(page, /选鞋头只开放位置，能否改色仍按该处真实材质判断/);
  assert.match(page, /保留原底色与网孔，不整片改色/);
  assert.match(route, /Location authorization and material authorization are separate/);
  assert.match(route, /do not infer leather from small holes alone/i);
  assert.match(route, /Broad recoloring is allowed only on a visually verified, selected closed leather\/synthetic-leather panel/i);
});

test('non-metal logos and model wordmarks keep original geometry in both new and historical actual requests', async () => {
  assert.match(page, /单一构图=\$\{compositionIdentity\.name\}/);
  assert.match(colorDna, /compactColorDnaPrompt/);
  for (const styleDirective of ['SHOE_HYPOTHESIS_V1 approved new plan', '历史已存风格指令']) {
    for (const action of ['recolor', 'echo', 'promote']) {
      const routeFixture = createRouteFixture();
      const plan = modules.planDesignImages('master', makeOriginals());
      let prepared;
      for (const transport of ['prepare-direct', 'relay']) {
        const data = new FormData();
        for (const [key, value] of Object.entries({...plan.fields,targetView:'left_outer',mode:'master', transport, styleDirective, imageCount:String(plan.files.length), designSurfaceSelection:'["midfoot","logo"]', logoTreatment:action, laceTreatment:'original', relayBaseUrl:'https://fixture.invalid/v1', relayApiKey:'fixture', relayModel:'fixture-model'})) data.append(key,value);
        for (const file of plan.files) data.append('images',file);
        const response = await routeFixture.POST(new Request('https://fixture.invalid/api/design', {method:'POST',body:data}));
        assert.equal(response.status,200);
        const result = transport === 'prepare-direct' ? await response.json() : (await response.text(), {});
        const prompt = transport === 'prepare-direct' ? result.prompt : routeFixture.outbound.at(-1).prompt;
        assert.match(prompt,/original.*(?:contour|shape)|原.*轮廓/i);
        assert.match(prompt,/never.*(?:enlarge|duplicate)|不得.*放大/i);
        assert.doesNotMatch(prompt,/promote.*may enlarge proportionally/i);
        if (transport === 'prepare-direct') prepared=prompt; else assert.equal(prompt,prepared);
      }
    }
  }
});

test('actual normal start keeps material/scope consent and forwards optional intent without creative menu overrides', async()=>{
 const ast=ts.createSourceFile('page.tsx',page,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);let code;
 function walk(n){if(ts.isFunctionDeclaration(n)&&n.name?.text==='startDesign')code=n.getText(ast);ts.forEachChild(n,walk);}walk(ast);
 const js=ts.transpileModule(code,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
 for(const setup of [{materials:[],surfaces:['toe'],expected:0},{materials:['leather'],surfaces:[],expected:0},{materials:['leather'],surfaces:[],lace:'external-loops',expected:0},{materials:['leather'],surfaces:['toe'],expected:1},{materials:['leather'],surfaces:['logo'],expected:1}]){
  const calls=[];const context={amount:3,uploadBusyRef:{current:false},ready:true,validOriginalSet:()=>true,uploads:makeOriginals(),serviceReady:true,selectedMaterials:setup.materials,selectedDesignSurfaces:setup.surfaces,laceTreatment:setup.lace || 'original',automaticDesignMix:true,logoTreatment:'original',runStateRef:{current:'idle'},generationStarted:{current:false},designIntent:'  保持原鞋带，只用蓝色  ',resolveExplicitLaceOnlyAction:modules.resolveExplicitLaceOnlyAction,laceTreatmentChangesSurface:modules.laceTreatmentChangesSurface,setMessage:()=>{},setSettingsDialog:()=>{},setCenterTab:()=>{},setWorkflowState:()=>{},generateBatch:async(...args)=>calls.push(args)};
  await compileFunction(js+';return startDesign;',Object.keys(context))(...Object.values(context))(3);
  assert.equal(calls.length,setup.expected);
  if(calls.length){assert.equal(calls[0].length,6);assert.deepEqual(calls[0][2],setup.materials);assert.deepEqual(calls[0][3],setup.surfaces);assert.equal(calls[0][4],'保持原鞋带，只用蓝色');assert.equal(calls[0][5],'batch');}
 }
});
