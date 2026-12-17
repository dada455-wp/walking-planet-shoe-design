import test from 'node:test';
import assert from 'node:assert/strict';
import {workflow,modules} from './helpers/design-workflow-fixture.mjs';
import {panelColorLayouts,panelColorPlan,panelColorPlanPrompt} from '../lib/structural-panel-color.ts';
import {compactColorDnaPrompt} from '../lib/color-dna.ts';
import {expressionRouteFamilies} from '../lib/design-expression-supply.ts';
import {selectDesignGenomeCandidates} from '../lib/design-genome.ts';

test('new whole-shoe palettes supply colors without a second area, direction or motif contract; legacy palettes stay unchanged',()=>{
 const palette={name:'old path',base:'black',colors:'原黑＋橄榄绿＋沙色',ratio:'黑 76% / 橄榄绿 16% / 沙 8%',placement:'鞋头到鞋跟的斜线',finish:'细线',relationKey:'fore-aft-temperature'};
 const before=structuredClone(palette),current=compactColorDnaPrompt(palette,'black','',true),legacy=compactColorDnaPrompt(palette,'black');
 assert.ok(current.includes(palette.colors));assert.ok(!current.includes('76%'));assert.ok(!current.includes('滚边或结构路径'));assert.match(current,/面积、方向和色役落位只执行整鞋计划/);assert.ok(legacy.includes('76%'));assert.deepEqual(palette,before);
});

test('every whole-color layout has a different positive continuous-surface shape and binds existing colors, with explicit primary and regional colors authoritative',async()=>{
 const r=await workflow({count:1,intent:'整体改色',materials:['woven'],surfaces:['forefoot','midfoot','quarter'],uiDefaults:true});assert.equal(r.calls.length,1,r.messages.join(';'));
 const base=r.drafts[0].designHypothesis,shapes=new Set(),palette={name:'existing',base:'black',colors:'原黑＋青绿＋沙色',ratio:'黑 70% / 青绿 20% / 沙色 10%',placement:'old path',finish:'thin'};
 for(const layout of panelColorLayouts){const p=panelColorPlan({...base,referenceProgram:{...base.referenceProgram,id:`target-panel-color:${layout.id}`}},palette);shapes.add(p.continuousField.shape);assert.match(p.continuousField.shape,/整面|宽色|宽厚|明暗/);assert.ok(['青绿','沙色'].includes(p.paletteRoles.main));assert.ok(p.groups.every(g=>palette.colors.includes(g.color)));assert.ok(panelColorPlanPrompt(p).includes(p.paletteRoles.main));}
 assert.equal(shapes.size,6);
 const explicit=await workflow({count:3,intent:'整体改色，以蓝色为主，前掌红色',materials:['woven'],surfaces:['forefoot','midfoot','quarter'],uiDefaults:true});assert.equal(explicit.calls.length,3,explicit.messages.join(';'));
 for(let i=0;i<3;i++){const d=explicit.drafts[i],p=d.designHypothesis.panelColorPlan,c=explicit.calls[i];assert.match(p.paletteRoles.main,/蓝/);assert.match(c.prompt,/区域指定色优先/);assert.ok(c.prompt.includes('红色'));assert.ok(c.prompt.includes(p.paletteRoles.main));}
});

test('a dark continuous-upper planning batch really sends different methods, while explicit whole-color still sends full shapes through both transports',async()=>{
 for(const materials of [['woven','foam'],['composite','foam']]){
  const r=await workflow({count:10,seed:136,baseTone:'black',materials,uiDefaults:true,generationKind:'batch'});assert.equal(r.calls.length,10,r.messages.join(';'));
  const families=new Set(r.drafts.map(d=>modules.executedExpressionFamily(d.designHypothesis)));assert.ok(families.size>=3,[...families].join(','));
  for(let i=0;i<10;i++){const c=r.calls[i],h=r.drafts[i].designHypothesis;assert.equal(c.prepareStatus,200);assert.equal(c.relayStatus,200);assert.equal(c.prompt,c.outboundPrompt);assert.ok(!JSON.parse(c.fields.imageRoles).includes('DESIGN_REFERENCE'));assert.ok(c.fields.styleDirective.length<=5900);assert.match(c.fields.clientBuild,/^V4\./);assert.ok(h.wholeShoePlan);}
 }
 const color=await workflow({count:6,seed:136,intent:'整体改色，不要任何装饰',baseTone:'black',materials:['woven'],surfaces:['forefoot','midfoot','quarter'],uiDefaults:true});assert.equal(color.calls.length,6,color.messages.join(';'));
 for(let i=0;i<6;i++){const h=color.drafts[i].designHypothesis,c=color.calls[i];assert.ok(h.panelColorPlan);assert.ok(!h.panelAccent);assert.ok(c.prompt.includes(h.panelColorPlan.continuousField.shape));assert.ok(c.prompt.includes(h.panelColorPlan.continuousField.area));assert.ok(c.prompt.includes(h.panelColorPlan.paletteRoles.main));assert.equal(c.prompt.split('PANEL_COLOR_MAP_V1').length,2);assert.match(c.prompt,/开放网面不套此面积/);}
});

test('qualified expression families have equal initial opportunity without a second panel-only filter',()=>{
 const route=k=>({program:{grammar:[{key:k,role:'primary',medium:'surface'}]}});
 const families=expressionRouteFamilies([route('panel-color'),route('field')]);assert.equal(families.find(f=>f.familyKey==='panel-color').weight,1);assert.equal(families.find(f=>f.familyKey==='field').weight,1);
 const candidates=[0,1,2,3].map((index)=>({index,primaryStyle:'a',supportingStyles:[],compositionKey:'a',visualFormKey:'a',surfaceKey:'a',referenceKey:'a',colorKey:'a',makingKey:'a',symbolKey:'none',logoRole:'follow',creationTrack:'open',allowsColorOnly:true,linkedSurfaceCount:1,coherenceValid:true,coherenceScore:90,structuralColor:index===0,primaryVisualFamilyKey:`family-${index}`,primaryDesignCoreKey:`core-${index}`}));
 const draw=n=>n-1;
 assert.deepEqual(selectDesignGenomeCandidates(candidates,4,'structure-led',draw,[],{preferStructuralColor:true}),selectDesignGenomeCandidates(candidates,4,'structure-led',draw));
});

test('mesh-only local primary no longer receives a contradictory prohibition against all main expression',async()=>{
 const r=await workflow({count:3,seed:136,materials:['mesh'],surfaces:['forefoot','midfoot','quarter'],uiDefaults:true});assert.equal(r.calls.length,3,r.messages.join(';'));
 for(const c of r.calls){assert.match(c.prompt,/获准局部承载完整低覆盖主形/);assert.ok(!c.prompt.includes('开放网面不能承担主场'));assert.match(c.prompt,/禁止整体换色/);assert.match(c.prompt,/网孔/);}
 const broad=await workflow({count:1,intent:'大面积改色',materials:['mesh'],surfaces:['midfoot'],uiDefaults:true});assert.equal(broad.calls.length,0);
});
