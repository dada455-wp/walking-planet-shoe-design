import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {workflow,createRouteFixture,modules,makeOriginals} from './helpers/design-workflow-fixture.mjs';
import {executeViewRequest} from './helpers/view-request-fixture.mjs';
import {compileMaterialColorActions} from '../lib/material-design-contract.ts';
import {parseDesignIntentContract} from '../lib/design-intent-contract.ts';
import {compileOriginalComponentPlan} from '../lib/original-component-plan.ts';
import {protectedComponentActionsPrompt,protectedPartsPrompt} from '../lib/protected-surface-policy.ts';
import {protectedPhotoRestorePrompt} from '../lib/protected-photo-restore.ts';
import {SNEAKER_PROTECTED_PARTS} from '../lib/sneaker-rulebook.ts';
import {logoMarkCanEdit} from '../lib/shoe-logo-plan.ts';

const base={count:3,seed:81,closureSystem:'ordinary',materials:['leather','foam'],surfaces:['forefoot','midfoot','quarter','toe','heel','sidewall'],lace:'original'};
const once=(text,token)=>assert.equal(text.split(token).length,2,token);
async function send(call,overrides,transport){
 const route=createRouteFixture(),body=new FormData();
 for(const[k,v]of Object.entries({...call.fields,...overrides,transport,imageCount:String(call.files.length),relayBaseUrl:'https://fixture.invalid/v1',relayApiKey:'fixture'}))body.append(k,String(v));
 for(const f of call.files)body.append('images',f);
 const response=await route.POST(new Request('https://fixture.invalid/api/design',{method:'POST',body}));return {response,route};
}

test('actual new drafts freeze color actions on final layers and send them once in both paths',async()=>{
 const r=await workflow(base);assert.equal(r.calls.length,3,r.messages.join(';'));
 for(const[dIndex,d]of r.drafts.entries()){
  const h=d.designHypothesis,p=h.originalComponentPlan,c=r.calls[dIndex];
  assert.equal(p.colorActions.outside,'original-colors');assert.equal(p.colorActions.evidence,'conditional-on-original');
  const expected=new Set(p.bindings.flatMap(b=>b.resourceIds).filter(x=>x!=='region:sidewall'&&x.startsWith('region:')));
  assert.deepEqual(new Set(p.colorActions.rows.map(r=>r.resource)),expected);
  for(const row of p.colorActions.rows){assert.ok(row.colors.length);for(const e of row.effects)assert.ok(h.layers.some(l=>l.id===e.layerId&&l.resourceIds.includes(row.resource)&&l.formKey===e.form&&l.craftKey===e.craft));}
  assert.equal(c.prepareStatus,200);assert.equal(c.relayStatus,200);assert.equal(c.prompt,c.outboundPrompt);
  once(c.prompt,'COMPONENT_COLOR_ACTIONS_V1');once(c.prompt,'COMPONENT_ACTIONS_R4');
  for(const part of SNEAKER_PROTECTED_PARTS)once(c.prompt,part.name);
  assert.match(c.prompt,/未安排的裁片、同区域其他材料层及落笔范围外保持原鞋各自颜色/);
  assert.equal(compileOriginalComponentPlan(h,{materials:['leather']}),h,'saved contracts are not recompiled');
 }
});

test('explicit regional colors, retained ground and local painting remain distinct',()=>{
 const color={colors:'湖蓝＋酒红'};
 const make=(intent,form='filled-color-field')=>({intentContract:parseDesignIntentContract(intent),scope:{surfaces:['midfoot'],keepLogo:true},layers:[{id:'paint',medium:'surface',resourceIds:['region:midfoot'],formKey:form,craftKey:'precision-mask'}]});
 const field=compileMaterialColorActions(make('中腰蓝色'),['leather'],color).rows[0];assert.equal(field.base,'planned-color');assert.ok(field.colors.every(c=>c.includes('蓝')));
 for(const intent of ['保留原底色','中腰保留原色','中腰局部蓝色']){
  const row=compileMaterialColorActions(make(intent),['leather'],color).rows[0];assert.equal(row.base,'original',intent);assert.ok(row.effects.length);
 }
 const motif=compileMaterialColorActions(make('','logo-symbol-focal'),['leather'],color).rows[0];assert.equal(motif.base,'original');
 const limited=compileMaterialColorActions(make(''),['mesh'],color).rows[0];assert.equal(limited.base,'original','material permission cannot create a broad mesh repaint');
});

test('missing, detached, widened or contradictory color records fail before either service transport',async()=>{
 const r=await workflow({...base,count:1,surfaces:['midfoot'],materials:['leather']});assert.equal(r.calls.length,1,r.messages.join(';'));
 const c=r.calls[0],p=JSON.parse(c.fields.originalComponentPlan),cases=[];
 const missing=structuredClone(p);delete missing.colorActions;cases.push(missing);
 const wide=structuredClone(p);wide.colorActions.rows[0].resource='region:collar';cases.push(wide);
 const detached=structuredClone(p);detached.colorActions.rows[0].effects[0].layerId='unplanned';cases.push(detached);
 const recolorRest=structuredClone(p);recolorRest.colorActions.outside='theme-colors';cases.push(recolorRest);
 const material=structuredClone(p);material.colorActions.rows[0].materials=['foam'];cases.push(material);
 const empty=structuredClone(p);empty.colorActions.rows[0].colors=[];cases.push(empty);
 for(const transport of ['prepare-direct','relay'])for(const plan of cases){const {response,route}=await send(c,{originalComponentPlan:JSON.stringify(plan)},transport);assert.equal(response.status,400);assert.equal(route.outbound.length,0);}
 // Historical R2 retries stay R2 and do not gain the new color program.
 const {response}=await send(c,{clientBuild:'V4.118',masterRequestKind:'saved-retry',originalComponentPlan:JSON.stringify(missing)},'prepare-direct');
 assert.equal(response.status,200);const text=(await response.json()).prompt;assert.match(text,/LOCKED_RULEBOOK R2/);assert.doesNotMatch(text,/COMPONENT_COLOR_ACTIONS_V1|COMPONENT_ACTIONS_R3/);
});

test('all original hues are preserved independently; the protected inventory has no black-target example',()=>{
 for(const stage of ['master','view','revision','restore']){
  const text=protectedComponentActionsPrompt(stage);for(const part of SNEAKER_PROTECTED_PARTS)once(text,part.name);
  assert.match(text,/各部件取自己的原色/);assert.match(text,/整片皮革／织物/);assert.doesNotMatch(text,/must become black|原鞋为黑|统一恢复黑/);
 }
 const legacy=JSON.parse(readFileSync(new URL('./fixtures/protected-prompts-r2.json',import.meta.url),'utf8'));
 for(const stage of ['master','view','revision'])assert.equal(protectedPartsPrompt(stage),legacy.parts[stage]);
 for(const unified of [false,true])assert.equal(protectedPhotoRestorePrompt(unified),legacy.restore[Number(unified)]);
});

test('active restoration uses the shared inventory and preserves ordinary laces, nonmetal badge and other current designs',async()=>{
 const plan=modules.planDesignImages('restore_protected',makeOriginals(),undefined,new File(['current'],'current.png'),'left_outer');
 const call={fields:{...plan.fields,mode:'restore_protected',targetView:'left_outer',clientBuild:'V4.119',protectedRestoreFormat:modules.AUTOMATIC_PROTECTED_RESTORE_FORMAT},files:plan.files};
 let prepared;
 for(const transport of ['prepare-direct','relay']){
  const {response,route}=await send(call,{},transport);assert.equal(response.status,200);
  const text=transport==='prepare-direct'?(await response.json()).prompt:route.outbound[0].prompt;
  if(prepared)assert.equal(text,prepared);prepared=text;
  for(const p of SNEAKER_PROTECTED_PARTS)once(text,p.name);
  assert.match(text,/其他当前设计颜色保持 CURRENT_TARGET/);assert.match(text,/ordinary removable laces/);assert.match(text,/independent bottom-side badge mark/);
  assert.doesNotMatch(text,/must become black|COMPONENT_COLOR_ACTIONS_V1|segmentation map/);
 }
});

test('independent nonmetal side-badge mark is editable without opening its carrier or protected marks',async()=>{
 const badge={id:'badge',kind:'symbol',location:'side-badge',material:'non-metal',editable:true,box:{x:.72,y:.65,width:.09,height:.12}};
 assert.equal(logoMarkCanEdit(badge),true);
 for(const mark of [{...badge,material:'metal'},{...badge,material:'unknown'},...['tongue','collar','pull-tab','outsole','inside'].map(location=>({...badge,location}))])assert.equal(logoMarkCanEdit(mark),false);
 const originals=makeOriginals(),sourceHash=await modules.detailEvidenceHash(originals[0].file);
 const r=await workflow({...base,count:1,originals,originalLogoPlan:{version:1,sourceHash,brandId:'nike',marks:[badge]},surfaces:['midfoot','logo'],materials:['leather']});
 assert.equal(r.calls.length,1,r.messages.join(';'));const text=r.calls[0].prompt;
 assert.match(text,/独立底侧圆章内的非金属标识/);assert.match(text,/本枚必须有可见变化/);assert.match(text,/承载圆章及周围外底不因此开放/);
});

test('new views retain target-original protected colors and local revisions keep unnamed current design',async()=>{
 for(const mode of ['view','modify']){
  const r=await executeViewRequest({mode,target:'left_outer',fields:{clientBuild:'V4.122',protectedBoundaryVersion:'R4'}});
  once(r.prompt,'COMPONENT_ACTIONS_R4');
  assert.match(r.prompt,mode==='view'?/逐项使用目标角度原鞋颜色/:/未点名部分保持 CURRENT_TARGET/);
 }
 const page=readFileSync(new URL('../app/page.tsx',import.meta.url),'utf8');
 assert.equal((page.match(/mode: 'view',\s*clientBuild: Number/g)||[]).length,2);
 assert.equal((page.match(/>= 119 \? draft.clientBuild \|\| '' : ''/g)||[]).length,2,'older view requests keep their existing protocol');
});
