import test from 'node:test';
import assert from 'node:assert/strict';
import {sourceVariantConstraints} from '../lib/design-reference-program.ts';
import {designIntentContractPrompt,parseDesignIntentContract} from '../lib/design-intent-contract.ts';
import {workflow,programData} from './helpers/design-workflow-fixture.mjs';

const intent='鞋头蓝色，中腰橙色，后跟紫色，Logo渐变，鞋带一根蓝色一根橙色';
const surfaces=['toe','forefoot','midfoot','quarter','heel','logo','sidewall'];
const options={count:10,seed:1,intent,surfaces,materials:['leather','synthetic','foam'],uiDefaults:true,generationKind:'batch'};

test('source audit observations stay out of drawing text while all unique restrictions survive',()=>{
 const ending='末尾仍须保护原结构';
 const variant={sourceId:'case',canonicalImageId:'image',sourceUnknowns:{
   evidence_confidence:{confirmed:['已确认观察'],probable:['推测观察'],unknown:['未知工法']},
   custom_unknown:'仍须核对原鞋',verbatim_notes:null,
 },sourceSpecificExclusions:{case_specific:['唯一限制'+ '完整保留'.repeat(100)+ending],global:['不复制第三方图案']}};
 const text=sourceVariantConstraints(variant);
 assert.doesNotMatch(text,/已确认观察|推测观察|verbatim_notes/);
 for(const value of ['未知工法','仍须核对原鞋',ending,'不复制第三方图案'])assert.ok(text.includes(value));
 assert.equal(text.includes('…'),false);
});
test('scoped colors and unparsed requests are kept, without repeating raw text in every scope',()=>{
 const raw=intent+'，保留我指定的独特边缘效果';
 const text=designIntentContractPrompt(parseDesignIntentContract(raw));
 assert.ok(text.includes(raw));
 assert.equal(text.split('鞋头蓝色').length-1,1);
 assert.match(text,/限定范围【鞋头】：使用蓝色/);
 assert.match(text,/限定范围【中腰】：使用橙色/);
 assert.match(text,/限定范围【后跟】：使用紫色/);
 assert.doesNotMatch(text,/【原Logo】：。/);
});
test('the formerly 5901-character regional-color batch reaches both transports with full permissions',async()=>{
 const run=await workflow(options);
 assert.equal(run.calls.length,10,run.messages.join(';'));
 for(const [i,c] of run.calls.entries()){
   assert.equal(c.prepareStatus,200,c.prompt);assert.equal(c.relayStatus,200);
   assert.equal(c.prompt,c.outboundPrompt);
   assert.ok(c.fields.styleDirective.length<=5900);
   assert.ok(c.fields.styleDirective.includes(intent));
   assert.doesNotMatch(c.fields.styleDirective,/元素理由：/);
   for(const marker of ['ORIGINAL_COMPONENTS_V1','MATERIAL_PERMISSIONS_V1','SOURCE AND BUILD LOCKS:','\nLOGO:','\nLACING ACTION:'])assert.equal(c.prompt.split(marker).length-1,1,marker);
   assert.deepEqual(JSON.parse(c.fields.laceEntityPlan),run.drafts[i].laceEntityPlan);
 }
});
test('compiled graphics retain their placement and unique shape without a second generic large-graphic command',async()=>{
 const run=await workflow({...options,intent:'像素蝴蝶，配合同题周边绘制',materials:['leather','synthetic'],surfaces:surfaces.filter(x=>x!=='sidewall'),count:3});
 assert.equal(run.calls.length,3,run.messages.join(';'));
 for(const c of run.calls){
  assert.equal(c.prepareStatus,200,c.prompt);
  for(const marker of ['GRAPHIC_COMPOSITION_V1','STRUCTURE_GRAPHIC_V1']) assert.equal(c.fields.styleDirective.split(marker).length-1,1);
  assert.match(c.fields.styleDirective,/蝴蝶/);
  assert.doesNotMatch(c.fields.styleDirective,/构图执行：在一块大面积实体表面/);
 }
});
test('genuinely oversized unique source requirements stop before any image call and report the character count',async()=>{
 const sourceVariants=programData.sourceMapping.map(source=>({...source,sourceSpecificExclusions:{...source.sourceSpecificExclusions,unique:'唯一约束'+ '甲'.repeat(6500)+'不可删去的结尾'}}));
 const run=await workflow({...options,count:1,sourceVariants});
 assert.equal(run.calls.length,0);
 assert.ok(run.messages.some(m=>/设计指令为 \d+ 字符，超过 5900 字符上限/.test(m)),run.messages.join(';'));
});
