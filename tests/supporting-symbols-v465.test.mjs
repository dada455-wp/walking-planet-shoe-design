import test from 'node:test';
import assert from 'node:assert/strict';
import {compileSupportingSymbol} from '../lib/design-supporting-symbols.ts';
import {workflow} from './helpers/design-workflow-fixture.mjs';
import {executeViewRequest} from './helpers/view-request-fixture.mjs';
import {buildDistinctDesignName} from '../lib/design-naming.ts';
import {designTitleCandidates} from '../lib/design-title-catalog.ts';

const main={id:'surface-primary',role:'primary',medium:'surface',resourceIds:['region:midfoot'],dependsOn:['original'],formKey:'filled-color-field',craftKey:'precision-mask',instruction:'完整拼色主场',conditional:true};
const base={layers:[main],authorizedSurfaces:['midfoot','quarter','logo'],materials:['leather'],compositionKey:'panel-architecture',styleEvidence:'复古',positiveIntent:'',forbiddenText:'',symbolMode:'optional',quiet:false,tonalPattern:false,onlyColors:false,allowedCrafts:['line-illustration','precision-mask'],randomIndex:()=>0};
const accented=result=>result.find(x=>x.supportingSymbol);

test('an abstract body gets a concrete, bounded, subordinate accent without an explicit detail request',()=>{
 const before=JSON.stringify(base),out=compileSupportingSymbol(base),accent=accented(out);
 assert.equal(JSON.stringify(base),before);assert.deepEqual(out[0],main);
 assert.equal(accent.role,'discovery');assert.equal(accent.medium,'surface');
 assert.deepEqual(accent.dependsOn,[main.id]);assert.deepEqual(accent.resourceIds,['region:midfoot']);
 assert.match(accent.instruction,/辅助符号：小圆章内绘装饰数字/);
 for(const text of ['避让原标和原件','沿用本稿色组','8–15%','整鞋图可辨轮廓'])assert.ok(accent.instruction.includes(text));
});

test('theme chooses a compatible family rather than every design receiving stars or pixels',()=>{
 for(const [style,family] of [['机能','direction'],['复古','badge'],['甜酷','emotion'],['废土','worn-mark'],['森系','botanical'],['幻彩','light'],['青春','word']]){
  const a=accented(compileSupportingSymbol({...base,styleEvidence:style}));assert.equal(a.supportingSymbol.family,family);assert.doesNotMatch(a.instruction,/像素|马赛克/);
 }
 assert.equal(accented(compileSupportingSymbol({...base,styleEvidence:'纯材质'})),undefined);
});

test('negative, quiet and tonal intent suppresses accents; a hue whitelist alone does not',()=>{
 for(const patch of [{symbolMode:'none'},{quiet:true},{tonalPattern:true},{allowedCrafts:[]},{styleEvidence:'青春',forbiddenText:'不要文字字母'}])assert.equal(accented(compileSupportingSymbol({...base,...patch})),undefined);
 assert.ok(accented(compileSupportingSymbol({...base,onlyColors:true})));
 const noNumber=accented(compileSupportingSymbol({...base,forbiddenText:'不要数字编号'}));assert.doesNotMatch(noNumber.instruction,/07|编号/);
});

test('existing figures, patterns and quiet material compositions do not acquire unrelated symbols',()=>{
 for(const form of ['pixel-figure-grammar','tonal-shadow-pattern','organic-network-field','structural-contour-reading'])assert.equal(accented(compileSupportingSymbol({...base,layers:[{...main,formKey:form}]})),undefined);
 const graphic=accented(compileSupportingSymbol({...base,styleEvidence:'甜酷',layers:[{...main,formKey:'logo-symbol-focal'}]}));assert.ok(graphic);assert.match(graphic.instruction,/4–8%|不另画第二个主角/);
 for(const compositionKey of ['minimal-precision','material-finish-contrast','negative-space-cut'])assert.equal(accented(compileSupportingSymbol({...base,compositionKey})),undefined);
});

test('material multiselect is permission only; mesh and protected assets cannot become a canvas',()=>{
 for(const materials of [['mesh'],['knit'],['suede']])assert.equal(accented(compileSupportingSymbol({...base,materials})),undefined);
 for(const resource of ['logo-action','region:logo','region:tongue','region:collar','region:sole','closure'])assert.equal(accented(compileSupportingSymbol({...base,layers:[{...main,resourceIds:[resource]}]})),undefined);
 assert.ok(accented(compileSupportingSymbol({...base,materials:['mesh','composite']})));
});

test('an existing near-view duty is refined once and stays bound to its own allowed carrier',()=>{
 const detail={...main,id:'near-view',role:'discovery',formKey:'broad-brush-field',resourceIds:['region:quarter'],dependsOn:[main.id],instruction:'小尺度同题信息'};
 const out=compileSupportingSymbol({...base,layers:[main,detail]});assert.equal(out.length,2);assert.equal(accented(out).id,'near-view');assert.deepEqual(accented(out).resourceIds,['region:quarter']);
 assert.deepEqual(compileSupportingSymbol({...base,layers:out}),out);
});

test('actual new batches carry the accent once through both transports and retain original-component bindings',async()=>{
 const run=await workflow({seed:470,count:10,materials:['leather','mesh','synthetic'],surfaces:['toe','forefoot','midfoot','quarter','heel','logo'],closureSystem:'ordinary',uiDefaults:true,generationKind:'batch'});
 assert.equal(run.calls.length,10,run.messages.join(';'));
 let seen=0;
 for(const [i,call] of run.calls.entries()){
  assert.equal(call.prepareStatus,200);assert.equal(call.relayStatus,200);assert.equal(call.prompt,call.outboundPrompt);assert.ok(call.fields.styleDirective.length<=5900);
  const accent=accented(run.drafts[i].designHypothesis.layers);if(!accent)continue;seen++;
  assert.equal(call.fields.styleDirective.split('辅助符号：').length-1,1);
  const contract=JSON.parse(call.fields.originalComponentPlan);
  assert.ok(JSON.stringify(contract).includes(accent.id));assert.ok(call.prompt.includes('P绘画='));
 }
 assert.ok(seen>0 && seen<10);
});

test('names can express the actual layout and reduce repeated starts/endings without adding imaginary subjects',()=>{
 const used=new Set(['皓白行远','墨黑自成','玄黑新叙','柔白初醒','湛蓝明日','柔粉随行']);
 const names=[];
 for(let i=0;i<12;i++){
  const name=buildDistinctDesignName({poeticRoots:[],serial:i,mainColor:'白',visualForm:['filled-color-field','panel-collage','directional-gradient','broad-brush-field'][i%4]},used,()=>0);
  names.push(name);used.add(name);
 }
 assert.equal(new Set(names).size,12);
 assert.ok(designTitleCandidates({poeticRoots:[],serial:1,mainColor:'白',visualForm:'broad-brush-field'}).some(c=>c.family==='ink')); // A cue remains available; random titles need no technical-word quota.
 assert.ok(new Set(names.map(name=>name.slice(-2))).size>=9,names.join(','));
 assert.ok(names.every(name=>!/恐龙|玫瑰|银河|星星|蝴蝶/.test(name)));
});

test('five views transfer the approved image rather than re-running symbol suggestions',async()=>{
 const accent=accented(compileSupportingSymbol(base));
 for(const target of ['left_outer','left_inner','pair_heels','pair_45','pair_top']){
  const result=await executeViewRequest({target,fields:{clientBuild:'V4.65',styleDirective:accent.instruction}});
  assert.match(result.prompt,/FIVE-VIEW TRANSFER CONTRACT/);
  assert.doesNotMatch(result.prompt,/辅助符号：|装饰数字“07”/);
 }
});
