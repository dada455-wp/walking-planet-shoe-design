import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {workflow,programs,modules} from './helpers/design-workflow-fixture.mjs';
import {parseDesignDna} from '../lib/library-dna.ts';
import {assertExecutedLayer} from './helpers/assert-executed-layers.mjs';

// The route fixture injects a local fetch mock and rejects any new dependency or
// unexpected page fetch. These are real code paths with no external model call.
// Real library fields below are only the complete captured records, never the
// 84 truncated DNA rows. No request test establishes generated-image quality.
const snapshot=JSON.parse(readFileSync(new URL('./fixtures/live-asset-integration-v428.json',import.meta.url)));
const list=value=>Array.isArray(value)?value:JSON.parse(value||'[]');
const library=snapshot.completeRows.map(row=>({...row,sourceType:row.source_type,sourceUrl:row.source_url,updatedAt:row.updated_at,createdAt:row.created_at,emotion:list(row.emotion),palette:list(row.palette),techniques:list(row.techniques),cultureElements:list(row.culture_elements),materialFit:list(row.material_fit),creativeRisk:row.creative_risk,trendScore:row.trend_score,designDna:parseDesignDna(row.design_dna)}));
const automatic=options=>workflow({uiDefaults:true,generationKind:'batch',library,seed:71,count:3,...options});
const pixelLayers=draft=>draft.designHypothesis.layers.filter(layer=>layer.medium==='surface'&&layer.formKey==='pixel-figure-grammar');
function sent(state,count){assert.equal(state.calls.length,count,state.messages.join(';'));for(const call of state.calls){assert.equal(call.prepareStatus,200);assert.equal(call.relayStatus,200);assert.equal(call.prompt,call.outboundPrompt);}}
function assertProgramGrammarExecuted(draft,call,keys){
 const h=draft.designHypothesis;
 for(const key of keys){
  const source=h.referenceProgram?.grammar.find(layer=>layer.key===key&&layer.supported!==false);
  assert.ok(source,`No executable ${key} layer for ${draft.designStyle}`);
  const compiled=h.layers.find(layer=>layer.id===`program:${source.id}`);
  assert.ok(compiled,`Requested ${key} was optionalized away`);assert.ok(compiled.resourceIds.length);assert.ok(compiled.formKey);assert.ok(compiled.craftKey);
  assertExecutedLayer(call.prompt,compiled);
 }
}

test('explicit anime volume words compile contour, shadow mass and highlight rather than just changing a style label',async()=>{
 for(const intent of ['二次元，完整体积高光阴影','二次元风格，完整立体光影','二次元体积，完整阴影和高光']){
  const state=await automatic({intent});sent(state,3);
  for(const [i,draft]of state.drafts.entries()){
   assert.match(draft.designStyle,/二次元/);assertProgramGrammarExecuted(draft,state.calls[i],['contour','value-mass','highlight']);
   assert.equal(draft.designHypothesis.structureSpace.profile.evidence,'unknown');
  }
 }
});

test('a requested pixel discovery layer retains a nonpixel main field in the actual request',async()=>{
 const state=await automatic({intent:'主体色场，像素仅作为近看细节',referencePrograms:programs.filter(program=>['pixel-context-story','pixel-edge-discovery'].includes(program.id)),programOnly:true});sent(state,3);
 for(const [i,draft]of state.drafts.entries()){
  const pixels=pixelLayers(draft);assert.ok(pixels.length);assert.ok(pixels.every(layer=>layer.role==='discovery'));
  const primary=draft.designHypothesis.layers.find(layer=>layer.role==='primary'&&layer.medium==='surface');assert.ok(primary);assert.notEqual(primary.formKey,'pixel-figure-grammar');
  for(const layer of [primary,...pixels])assertExecutedLayer(state.calls[i].prompt,layer);
  assert.ok(pixels.every(layer=>layer.dependsOn.includes(primary.id)));
 }
});

test('explicit pixel exclusion removes pixel forms from both primary and discovery execution',async()=>{
 for(const id of ['pixel-context-story','pixel-edge-discovery']){
  const state=await automatic({intent:'不要像素',referencePrograms:programs.filter(program=>program.id===id),programOnly:true});
  for(const draft of state.drafts)assert.equal(pixelLayers(draft).length,0,id);
  if(state.calls.length)sent(state,3);else assert.ok(state.messages.some(message=>/相容|冲突|要求|候选|像素/.test(message)));
 }
});

test('the two actual pixel source relationships remain distinct without a user role override',async()=>{
 for(const [id,role] of [['pixel-context-story','primary'],['pixel-edge-discovery','discovery']]){
  const state=await automatic({intent:'',referencePrograms:programs.filter(program=>program.id===id),programOnly:true,count:2,library:[]});sent(state,2);
  for(const [i,draft]of state.drafts.entries()){
   const pixels=pixelLayers(draft);assert.ok(pixels.some(layer=>layer.role===role),id);
   for(const layer of pixels)assertExecutedLayer(state.calls[i].prompt,layer);
   if(role==='discovery')assert.ok(draft.designHypothesis.layers.some(layer=>layer.role==='primary'&&layer.medium==='surface'&&layer.formKey!=='pixel-figure-grammar'));
  }
 }
});

test('pixel grammar keeps the actual palette, material and Logo boundary through both request transports',async()=>{
 const state=await automatic({intent:'像素主角，只用蓝色，只用手绘',count:3});sent(state,3);
 for(const [i,draft]of state.drafts.entries()){
  assert.ok(pixelLayers(draft).some(layer=>layer.role==='primary'));
  assert.equal(draft.logoTreatment,'original');assert.equal(draft.designSurfaceIds.includes('logo'),false);
  assert.ok(draft.designHypothesis.layers.filter(layer=>layer.medium==='surface').every(layer=>['line-illustration','opaque-brush-field','drybrush-patina','sparse-surface-trace'].includes(layer.craftKey)));
  assert.match(state.calls[i].prompt,/Original material identity is immutable/);
  assert.match(state.calls[i].prompt,/LOGO: Preserve all existing marks exactly/);
  assert.match(state.calls[i].prompt,/像素/);assert.match(state.calls[i].prompt,/蓝色/);
  if(draft.laceAttachment)assert.equal(modules.laceHoleBudgetSummary(draft.laceAttachment).status,'bounded');
 }
});

test('hiding accumulated library gap lists does not delete evidence or the current design checks',async()=>{
 const page=readFileSync(new URL('../app/page.tsx',import.meta.url),'utf8');
 assert.doesNotMatch(page,/<summary>资料适用性与未执行说明|<summary>旧库关系尚未执行/);
 for(const text of ['当前鞋待核对','当前能力边界','证据边界','待制作评估 / 试样','新增孔与承接待看图核对'])assert.ok(page.includes(text),text);
 const state=await automatic({count:1,intent:''});sent(state,1);
 assert.ok(state.drafts[0].designHypothesis.semanticGaps.length>0);
 assert.ok(state.drafts[0].designHypothesis.libraryReferenceGaps.length>0);
 assert.ok(state.drafts[0].productionPlan.risks.length>0);
});

test('pure presentation names executed pixel roles and never infers them from metadata or an omitted form',async()=>{
 const {designExpressionSummary}=await import('../lib/design-presentation.ts');
 const {plan}=await import('./helpers/design-workflow-fixture.mjs');
 for(const [id,role,label] of [['pixel-context-story','primary','主形'],['pixel-edge-discovery','discovery','近看']]){
  const candidate=plan({count:1,seed:7,referencePrograms:programs.filter(program=>program.id===id)})[0];
  const draft={visualFormKey:candidate.visualForm.key,visualFormName:candidate.visualForm.name,designHypothesis:candidate.hypothesis};
  assert.ok(candidate.hypothesis.layers.some(layer=>layer.formKey==='pixel-figure-grammar'&&layer.role===role));
  assert.match(designExpressionSummary(draft),new RegExp(`像素[^，、]*（${label}）`));
 }
 const falseLabel={visualFormKey:'pixel-figure-grammar',visualFormName:'像素',designStyle:'二次元像素',designHypothesis:{layers:[{medium:'surface',role:'primary',formKey:'filled-color-field'}]}};
 assert.doesNotMatch(designExpressionSummary(falseLabel),/像素|二次元/);
 assert.match(designExpressionSummary({visualFormKey:'pixel-figure-grammar'}),/像素/,'Legacy fallback may use the actual saved form');
 const page=readFileSync(new URL('../app/page.tsx',import.meta.url),'utf8');
 assert.match(page,/designExpressionSummary\(item\)/,'The actual result card must use the role-aware execution summary');
});

test('pure selection distinguishes an executed discovery layer while source labels and IDs are not diversity',async()=>{
 const {plan}=await import('./helpers/design-workflow-fixture.mjs');
 const {surfaceLayerExecutionKey,selectDesignGenomeCandidates}=await import('../lib/design-genome.ts');
 const candidate=plan({count:1,seed:7,referencePrograms:programs.filter(program=>program.id==='pixel-edge-discovery')})[0];
 const full=candidate.hypothesis.layers;
 const fieldOnly=full.filter(layer=>layer.role!=='discovery');
 const withPixel=surfaceLayerExecutionKey(full),withoutPixel=surfaceLayerExecutionKey(fieldOnly);
 assert.notEqual(withPixel,withoutPixel);
 const aliases=full.map(layer=>({...layer,id:'renamed:'+layer.id,dependsOn:layer.dependsOn.map(id=>'renamed:'+id),instruction:'Different source title, same execution'}));
 assert.equal(surfaceLayerExecutionKey(aliases),withPixel);
 const primaryChange=full.map(layer=>layer.formKey==='pixel-figure-grammar'?{...layer,role:'support'}:layer);
 assert.notEqual(surfaceLayerExecutionKey(primaryChange),withPixel);
 const base={primaryStyle:'street',supportingStyles:[],compositionKey:candidate.composition.key,visualFormKey:candidate.visualForm.key,surfaceKey:'same',referenceKey:'same',colorKey:'same',makingKey:'same',symbolKey:'same',logoRole:'original',creationTrack:'anchored',allowsColorOnly:true,linkedSurfaceCount:1,coherenceValid:true,coherenceScore:90};
 const selected=selectDesignGenomeCandidates([{...base,index:0,bodyExecutionKey:withoutPixel},{...base,index:1,bodyExecutionKey:withoutPixel,referenceKey:'renamed-source',colorKey:'changed-label'},{...base,index:2,bodyExecutionKey:withPixel}],2,'structure-led',()=>0);
 assert.deepEqual(selected.map(item=>item.index),[0,2]);
 const page=readFileSync(new URL('../app/page.tsx',import.meta.url),'utf8');
 assert.match(page,/bodyExecutionKey:\s*JSON\.stringify\(\[[^\n]+surfaceLayerExecutionKey\(coherentCandidates\[index\]\.hypothesis\.layers/);
});
