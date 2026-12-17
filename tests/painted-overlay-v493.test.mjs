import test from 'node:test';
import assert from 'node:assert/strict';
import {workflow} from './helpers/design-workflow-fixture.mjs';
import {compilePanelAccentsBatch,isPanelAccentPlan} from '../lib/panel-color-accent.ts';
import {compileWholeShoeDesign} from '../lib/whole-shoe-design.ts';

test('automatic and panel batches send visible overlays after every coat on their bound painted carrier',async()=>{
 for(const intent of ['', '按原鞋结构整片改色'])for(const seed of [1,52,108]){
  const r=await workflow({count:10,intent,seed,uiDefaults:true,generationKind:'batch'});
  assert.equal(r.calls.length,10,r.messages.join(';'));
  const accents=r.drafts.filter(d=>d.designHypothesis.panelAccent);
  if(intent)assert.ok(accents.length>0&&accents.length<10);else assert.ok(accents.length<10,'automatic methods must not all receive an added accent');
  if(accents.length>=2){const kinds=new Set(accents.map(d=>d.designHypothesis.panelAccent.kind));assert.ok(kinds.has('symbol')&&kinds.has('graphic'));}
  for(let i=0;i<10;i++){
   const h=r.drafts[i].designHypothesis,a=h.panelAccent,c=r.calls[i];
   if(!a){if(h.panelColorPlan)assert.ok(c.prompt.includes('不加装饰来证明完成'));continue;}
   assert.ok(isPanelAccentPlan(a));assert.ok(a.overlay);
   const actual=h.layers.filter(l=>l.medium==='surface'&&l.id!==a.layerId&&l.resourceIds.some(id=>a.resourceChoices.includes(id))).map(l=>l.id);
   const overlay=h.layers.find(l=>l.id===a.layerId);
   assert.deepEqual(overlay.dependsOn,actual);assert.deepEqual(a.overlay.baseLayerIds,actual);
   const order=h.wholeShoePlan.layerOrder;
   assert.ok(actual.every(id=>order.indexOf(id)<order.indexOf(a.layerId)));
   assert.ok(!c.prompt.includes('不加装饰来证明完成'));
   assert.ok(!c.prompt.includes('真实可绘空隙'));
   assert.ok(!c.prompt.includes('沿用该处已定色组与色役'));
   assert.ok(c.prompt.includes('只选一处已改色、最宽且连续的相容实体片叠画'));
   assert.ok(c.prompt.includes(a.shape));assert.equal(c.prompt.split('PANEL_ACCENT_V1').length,2);
   assert.ok(c.prompt.includes('原标保护不禁止本稿获准鞋面层的原创非品牌符号／图形'));
   assert.ok(c.prompt.includes('其他品牌的箭头商标'));assert.ok(c.prompt.includes('不能擦除、覆盖、像素化重画'));
   if(['symbol','graphic'].includes(a.kind)){
    assert.ok(a.resourceChoices.some(id=>['region:midfoot','region:quarter','region:forefoot'].includes(id)));
    assert.ok(c.prompt.includes('区别于承载底色'));assert.ok(c.prompt.includes('不画同色隐形暗花'));
   }
   assert.ok(h.wholeShoePlan.main.includes(a.motif));
   assert.equal(h.executionPlan.actions.find(action=>action.layerId===a.layerId).role,'改色面叠画');
   assert.equal(c.prepareStatus,200);assert.equal(c.relayStatus,200);assert.equal(c.prompt,c.outboundPrompt);
   assert.ok(c.fields.styleDirective.length<=5900);assert.equal(c.fields.clientBuild,'V4.111');
  }
 }
});

test('quiet color design permits a compact mark; explicit clean, scope, material and palette restrictions still bind',async()=>{
 const quiet=await workflow({count:10,intent:'按原鞋结构整片改色，保持简约',uiDefaults:true,generationKind:'batch'});
 assert.equal(quiet.calls.length,10,quiet.messages.join(';'));
 const accents=quiet.drafts.map(d=>d.designHypothesis.panelAccent).filter(Boolean);
 assert.equal(accents.length,5);assert.ok(accents.every(a=>a.kind==='symbol'));
 for(const intent of ['只做配色','不要符号和图形，不要做旧刮蹭','不要任何装饰']){
  const r=await workflow({count:5,intent:'按原鞋结构整片改色，'+intent,uiDefaults:true});
  assert.equal(r.calls.length,5,r.messages.join(';'));assert.ok(r.drafts.every(d=>!d.designHypothesis.panelAccent));
 }
 const one=await workflow({count:1,intent:'按原鞋结构整片改色，只用黑白，后跟增加符号',surfaces:['heel'],uiDefaults:true});
 assert.equal(one.calls.length,1,one.messages.join(';'));
 const h=one.drafts[0].designHypothesis;assert.equal(h.panelAccent.resourceId,'region:heel');
 assert.deepEqual(h.intentContract.globalColors.requiredColors.sort(),['black','white']);
 assert.ok(h.panelAccent.overlay.contrast.includes('区域明确指定色优先'));
 const original=JSON.parse(JSON.stringify(h));delete original.panelAccent.overlay;
 assert.ok(isPanelAccentPlan(original.panelAccent));
 assert.deepEqual(compilePanelAccentsBatch([original],{materials:['mesh'],randomIndex:()=>0}),[original]);
 assert.deepEqual(compileWholeShoeDesign(original,['mesh']),original);
 assert.equal(isPanelAccentPlan({...h.panelAccent,overlay:{}}),false);
});
