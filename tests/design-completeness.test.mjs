import test from 'node:test';
import assert from 'node:assert/strict';
import { compileDesignCompleteness, designCompletenessPrompt } from '../lib/design-completeness.ts';

const original = () => ({id:'original',role:'retained-anchor',medium:'original',resourceIds:['base','original-anchor'],dependsOn:[],instruction:'保留原资产。',conditional:true});
const layer = (extra = {}) => ({id:'surface-primary',role:'primary',medium:'surface',resourceIds:['region:heel'],dependsOn:['original'],instruction:'原创主场。',formKey:'filled-color-field',craftKey:'opaque-brush-field',conditional:true,...extra});
const compile = (extra = {}) => compileDesignCompleteness({layers:[original(),layer()],authorizedSurfaces:['heel','toe','midfoot'],selectedMaterials:['leather'],coverage:'open',mechanism:'gesture-spray',mainSurface:'heel',randomIndex:()=>0,...extra});

test('rear-led plan compiles a bounded front response without expanding the primary', () => {
 const input = {layers:[original(),layer()]}; const before = structuredClone(input);
 const result = compile(input), response = result.layers.find(item=>item.id==='completion:endpoint-response');
 assert.deepEqual(input,before); assert.deepEqual(result.layers[1].resourceIds,['region:heel']);
 assert.deepEqual(response.resourceIds,['region:toe']); assert.deepEqual(response.dependsOn,['surface-primary']);
 assert.equal(response.role,'support'); assert.equal(response.craftKey,'opaque-brush-field');
 assert.equal(result.completion.status,'whole-shoe-design-plan'); assert.equal(result.completion.imageReview,'pending');
 assert.ok(result.completion.originalRoles.some(role=>role.resourceIds.includes('region:midfoot')));
 assert.match(result.completion.originalRoles.at(-1).instruction,/阅读缓冲|负空间/);
});
test('front lead produces rear support with no new material or region', () => {
 const result=compile({layers:[original(),layer({resourceIds:['region:toe']})],mainSurface:'toe',authorizedSurfaces:['toe','quarter'],selectedMaterials:['synthetic']});
 assert.deepEqual(result.completion.primary.resourceIds,['region:toe']);
 assert.deepEqual(result.completion.response.resourceIds,['region:quarter']);
 assert.ok(result.layers.every(item=>item.resourceIds.every(id=>!id.startsWith('region:')||['region:toe','region:quarter'].includes(id))));
});
test('local scope retains its existing main even with two-end permission', () => {
 const result=compile({coverage:'local',mechanism:'fore-rear-dialogue'});
 assert.equal(result.layers.length,2); assert.equal(result.completion.status,'local-decoration-concept');
 assert.equal(result.completion.response.mode,'local-preserved'); assert.match(result.layers[1].instruction,/不代表另一端或整鞋已完成/);
 assert.match(designCompletenessPrompt(result.completion),/局部概念/);
});
test('rear-only authorization never invents a toe, laces or holes and withdraws completion claims', () => {
 for(const mechanism of ['fore-rear-dialogue','hero-graphic-canvas','rear-anchor-toe-echo']) {
  const result=compile({authorizedSurfaces:['heel'],mechanism});
  assert.equal(result.layers.length,2); assert.equal(result.completion.status,'local-decoration-concept');
  assert.equal(result.completion.response.mode,'unavailable'); assert.match(result.completion.gaps.join(''),/另一端没有区域授权/);
  assert.ok(!result.layers.some(item=>item.resourceIds.includes('region:toe')||item.resourceIds.includes('closure')));
 }
});
test('foam, mesh, knit or suede permission cannot authorize a broad endpoint surface', () => {
 for(const selectedMaterials of [['foam'],['mesh'],['knit'],['suede'],[]]) {
  const result=compile({selectedMaterials}); assert.equal(result.layers.length,2);
  assert.equal(result.completion.status,'local-decoration-concept'); assert.match(result.completion.gaps.join(''),/材料许可/);
 }
});
test('no primary blocks instead of promoting a discovery layer or dressing up a label', () => {
 for(const layers of [[original()], [original(),layer({role:'discovery',formKey:'pixel-figure-grammar'})], [original(),layer({resourceIds:[]})], [original(),layer({craftKey:undefined})]]) {
  const result=compile({layers}); assert.equal(result.completion.status,'blocked'); assert.equal(result.completion.valid,false);
  assert.equal(result.completion.primary,null); assert.equal(result.layers.length,layers.length);
 }
});
test('pixel response derives subordinate action and scale instead of duplicating the character', () => {
 const result=compile({layers:[original(),layer({formKey:'pixel-figure-grammar',craftKey:'line-illustration'})]});
 assert.equal(result.completion.primary.grammar,'pixel'); assert.match(result.completion.primary.scaleTask,/简单可辨剪影/); assert.match(result.completion.primary.scaleTask,/不为全身完整覆盖原结构/);
 assert.match(result.completion.primary.scaleTask,/像素阶梯主要表现外缘/); assert.match(result.completion.primary.scaleTask,/内部少量连续色面/);
 assert.match(result.completion.response.instruction,/不另起第二主角/); assert.match(result.completion.response.instruction,/减少对比与面积并保留空白/);
});
test('pattern, brush and color field responses follow their own grammar', () => {
 for(const [form,grammar,pattern] of [['tonal-shadow-pattern','pattern',/疏密差/],['broad-brush-field','gesture',/短势/],['filled-color-field','color-field',/不等量/]]) {
  const result=compile({layers:[original(),layer({formKey:form})]});
  assert.equal(result.completion.primary.grammar,grammar); assert.match(result.completion.response.instruction,pattern);
 }
});
test('explicit physical-only action remains a local concept without inventing another lace or body', () => {
 const physical=layer({id:'closure',medium:'physical-lace',resourceIds:['closure'],formKey:undefined,craftKey:undefined});
 const result=compile({layers:[original(),physical],authorizedSurfaces:[],selectedMaterials:[],mainSurface:undefined});
 assert.equal(result.completion.status,'local-decoration-concept'); assert.equal(result.completion.primary.grammar,'physical');
 assert.equal(result.layers.filter(item=>item.medium==='physical-lace').length,1); assert.equal(result.layers.length,2);
 assert.match(result.completion.primary.scaleTask,/不新增实体、孔位或路线/);
});
test('quiet minimalist plan can use original space instead of forced multi-region decoration', () => {
 const result=compile({mechanism:'minimal-precision'});
 assert.equal(result.layers.length,2); assert.equal(result.completion.response.mode,'not-required');
 assert.equal(result.completion.status,'whole-shoe-design-plan'); assert.ok(result.completion.originalRoles.length);
});
test('genuine two-end program cannot evade the relation via a different mechanism alias', () => {
 const result=compile({programId:'fore-rear-color-ballast',mechanism:'micro-macro-hierarchy',authorizedSurfaces:['heel']});
 assert.equal(result.completion.status,'local-decoration-concept'); assert.match(result.completion.gaps.join(''),/另一端没有区域授权/);
});
test('existing linked endpoint layer is used without adding another layer', () => {
 const support=layer({id:'response',role:'support',resourceIds:['region:toe'],dependsOn:['surface-primary']});
 const result=compile({layers:[original(),layer(),support]}); assert.equal(result.layers.length,3);
 assert.equal(result.completion.response.mode,'existing'); assert.deepEqual(result.completion.response.layerIds,['response']);
});
test('compilation is stable on re-entry, and dependency chains count as existing responses', () => {
 const first=compile(); const second=compile({layers:first.layers});
 assert.equal(second.layers.length,first.layers.length); assert.deepEqual(second.layers,first.layers);
 const support=layer({id:'bridge',role:'support',resourceIds:['region:heel'],dependsOn:['surface-primary']});
 const discovery=layer({id:'response',role:'discovery',resourceIds:['region:toe'],dependsOn:['bridge']});
 const result=compile({layers:[original(),layer(),support,discovery]}); assert.equal(result.completion.response.mode,'existing');
});
test('unauthorized surface and protected resource IDs block instead of being silently repaired', () => {
 for(const resource of ['region:toe','region:sole','region:logo','logo-action','closure']) {
  const result=compile({layers:[original(),layer({resourceIds:[resource]})],authorizedSurfaces:['heel']});
  assert.equal(result.completion.status,'blocked'); assert.equal(result.completion.valid,false); assert.equal(result.layers.length,2);
 }
});
test('existing broad primary is not enlarged or duplicated', () => {
 const result=compile({layers:[original(),layer({resourceIds:['region:heel','region:toe'],formKey:'end-to-end-dialogue'})],coverage:'all-eligible'});
 assert.equal(result.layers.length,2); assert.equal(result.completion.response.mode,'existing');
 assert.deepEqual(result.completion.primary.resourceIds,['region:heel','region:toe']);
});
test('all outputs remain planning evidence and never represent visual approval', () => {
 for(const extra of [{},{coverage:'local'},{authorizedSurfaces:['heel']},{layers:[]}]) {
  const result=compile(extra); assert.equal(result.completion.scope,'plan-only'); assert.equal(result.completion.imageReview,'pending');
  assert.match(designCompletenessPrompt(result.completion),/实际成图完整性与审美.*待核验/);
 }
});

test('original anchor or structural relationships need not add another painted endpoint', () => {
 for(const mechanism of ['logo-led-identity','structural-contour','structural-cage-lead','cage-window-underlay','carrier-pattern-inlay']) {
  const result=compile({mechanism});
  assert.equal(result.layers.length,2); assert.equal(result.completion.response.mode,'not-required');
  assert.ok(result.completion.originalRoles.every(role=>role.supportsLayerId==='surface-primary'));
 }
});
test('intent and original-background contract remain actual inputs, not hardcoded shoe facts', () => {
 const designIntent='以深浅体量组织后场，原结构提供留白。';
 const originalBaseRole='获准范围替换原底色，由新的低对比背景支持主场。';
 const result=compile({designIntent,originalBaseRole,mechanism:'logo-led-identity'});
 assert.equal(result.completion.proposition,designIntent); assert.equal(result.completion.originalBaseRole,originalBaseRole);
 assert.equal(result.completion.state,'image-review-pending');
 assert.match(designCompletenessPrompt(result.completion),/新的低对比背景/);
 assert.ok(!designCompletenessPrompt(result.completion).includes('奶白黑条金跟'));
 assert.ok(!('score' in result.completion));
});

test('single-end authorization remains a local plan even for a legitimate quiet relation', () => {
 for(const mechanism of ['minimal-precision','logo-led-identity']) {
  const result=compile({mechanism,authorizedSurfaces:['heel']});
  assert.equal(result.completion.status,'local-decoration-concept'); assert.equal(result.layers.length,2);
  assert.equal(result.completion.valid,true); assert.match(result.layers[1].instruction,/不代表另一端或整鞋已完成/);
 }
});
test('response does not alter closure or hole contracts and respects random target eligibility', () => {
 const closure=layer({id:'closure',role:'support',medium:'physical-lace',resourceIds:['closure'],dependsOn:['surface-primary'],instruction:'按已授权原孔路线执行。'});
 const before=structuredClone(closure);
 const result=compile({layers:[original(),layer(),closure],authorizedSurfaces:['heel','toe','forefoot','midfoot'],randomIndex:()=>1});
 assert.deepEqual(result.layers.find(item=>item.id==='closure'),before);
 assert.deepEqual(result.completion.response.resourceIds,['region:forefoot']);
 assert.ok(!result.layers.some(item=>item.resourceIds.includes('region:midfoot')));
});


test('physical-only action with a relation name remains local and does not invent paint endpoints', () => {
 const result=compileDesignCompleteness({layers:[{id:'closure',role:'primary',medium:'physical-lace',dependsOn:[],resourceIds:['closure'],instruction:'完整独立外层路径',conditional:true}],authorizedSurfaces:['toe','heel'],selectedMaterials:['leather'],coverage:'open',mechanism:'fore-rear-dialogue'});
 assert.equal(result.completion.status,'local-decoration-concept');
 assert.equal(result.completion.response.mode,'not-required');
 assert.equal(result.layers.some(layer=>layer.instruction.includes('DESIGN_COMPLETENESS_LOCAL_V1')),true);
 assert.equal(result.layers.length,1);
 assert.equal(result.layers.some(layer=>layer.medium==='surface'),false);
 assert.equal(result.completion.imageReview,'pending');
});
