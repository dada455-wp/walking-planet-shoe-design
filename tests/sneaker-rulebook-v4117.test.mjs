import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {SNEAKER_GENERATION_RULEBOOK_VERSION,SNEAKER_RULES,SNEAKER_PROTECTED_PARTS,sneakerRulebookMarkdown,lockedLiveRuleReferences} from '../lib/sneaker-rulebook.ts';
import {checkRuleLock,collectRuleSnapshot,ruleLockDifferences,RULE_LOCK_PATH} from '../scripts/check-sneaker-rule-lock.mjs';
import {protectedPartsPrompt} from '../lib/protected-surface-policy.ts';
import {protectedPhotoRestorePrompt} from '../lib/protected-photo-restore.ts';
import {compileLockedLacingRules} from '../lib/sneaker-lacing-rules.ts';
import {workflow,createRouteFixture,modules} from './helpers/design-workflow-fixture.mjs';
const root=fileURLToPath(new URL('..',import.meta.url));
const count=(text,token)=>text.split(token).length-1;

test('one rule index covers every domain, has unique decisions and generated documentation',()=>{
 assert.equal(new Set(SNEAKER_RULES.map(r=>r.id)).size,SNEAKER_RULES.length);
 assert.equal(new Set(SNEAKER_RULES.map(r=>r.group)).size,7);
 for(const r of SNEAKER_RULES){assert.ok(existsSync(root+'/'+r.owner),r.id);assert.ok(r.boundary.length>20);}
 assert.equal(readFileSync(root+'/docs/SNEAKER_RULEBOOK.md','utf8').replace(/\r\n/g,'\n'),sneakerRulebookMarkdown());
});
test('generation, revision, view and new color restoration use the exact same protected inventory once',()=>{
 for(const prompt of [...['master','revision','view'].map(protectedPartsPrompt),protectedPhotoRestorePrompt(true)]){
  for(const part of SNEAKER_PROTECTED_PARTS)assert.equal(count(prompt,part.name),1,part.key);
 }
});
test('new master compiles one physical decision and preserves the same typed plan through both transports',async()=>{
 const r=await workflow({count:1,closureSystem:'ordinary',materials:['leather'],surfaces:['forefoot','midfoot','quarter'],lace:'new-eyelets'});
 assert.equal(r.calls.length,1,r.messages.join(';'));const c=r.calls[0];assert.equal(c.prepareStatus,200);assert.equal(c.relayStatus,200);assert.equal(c.prompt,c.outboundPrompt);
 for(const token of ['LOCKED_RULEBOOK '+(c.fields.clientBuild==='V4.125'?'R7':SNEAKER_GENERATION_RULEBOOK_VERSION),'LACING ACTION:','\nLACE_ENTITY_PLAN_V1 treatment=','LACE_ATTACHMENT_V1','BLACK_CORD_FIXING_V1','LACE_HOLE_BUDGET_V1','ONE_ADDED_LACE_V4116','APPROVED_OUTER_ROUTE_V1'])assert.equal(count(c.prompt,token),1,token);
 assert.doesNotMatch(c.prompt,/鞋带实体合同：|已有五个可见认可孔/);
 const route=createRouteFixture(),body=new FormData();
 for(const[k,v]of Object.entries({...c.fields,clientBuild:'V4.116',masterRequestKind:'saved-retry',transport:'prepare-direct',imageCount:String(c.files.length),relayBaseUrl:'https://fixture.invalid/v1',relayApiKey:'fixture'}))body.append(k,String(v));
 for(const f of c.files)body.append('images',f);
 const old=await route.POST(new Request('https://fixture.invalid/api/design',{method:'POST',body}));assert.equal(old.status,200);
 const legacy=(await old.json()).prompt;assert.doesNotMatch(legacy,/LOCKED_RULEBOOK R1/);assert.ok(legacy.length>c.prompt.length);
 const p=JSON.parse(c.fields.laceEntityPlan);assert.equal(modules.validateLaceEntityPlan(p).valid,true);assert.equal(p.entities[0].action,'preserve');assert.equal(p.entities[1].physicalEndCount,2);
});
test('partial placement approval never becomes a five-hole global template in new repair language',()=>{
 const repair=compileLockedLacingRules({stage:'revision',treatment:'new-eyelets'});
 assert.match(repair,/孔位已明确认可/);assert.match(repair,/只重接同一根完整B/);assert.doesNotMatch(repair,/五个可见认可孔|初始四站/);
});
test('known live rules retain provenance; unknown or edited rules stop new generation before a service call',async()=>{
 const fixture=JSON.parse(readFileSync(root+'/tests/fixtures/live-asset-integration-v428.json','utf8'));
 const resolution=modules.resolveDesignRulePolicy(fixture.rules,'generate'),text=lockedLiveRuleReferences(resolution);
 for(const rule of resolution.selected)assert.ok(text.includes(rule.id));
 assert.doesNotMatch(text,/只允许获准小范围|Quicklace/);
 assert.throws(()=>lockedLiveRuleReferences({selected:[],gaps:[{ruleId:'new-rule',code:'unparsed-rule'}]}),/未确认/);
 const r=await workflow({count:1,library:[{id:'unapproved-rule',name:'rule',category:'rule',status:'active',sourceType:'live_rule',summary:'未确认的新限制'}]});
 assert.equal(r.calls.length,0);assert.match(r.messages.join(';'),/未确认/);
});
test('locked rules detect changed, added, removed and omitted dependencies without automatic acceptance',()=>{
 const current=collectRuleSnapshot(root),lock=JSON.parse(readFileSync(root+'/'+RULE_LOCK_PATH,'utf8'));
 assert.equal(checkRuleLock(root).locked,true);
 for(const mutate of [m=>m['lib/sneaker-lacing-rules.ts']='changed',m=>delete m['lib/sneaker-lacing-rules.ts'],m=>m['lib/new-authority.ts']='new']){
  const changed={...current};mutate(changed);assert.ok(ruleLockDifferences(lock,changed).length);
 }
 const omit=structuredClone(lock);delete omit.entries['lib/sneaker-rulebook.ts'];assert.ok(ruleLockDifferences(omit,current).includes('lib/sneaker-rulebook.ts'));
 const missingConsent={...lock,approval:{}};assert.ok(ruleLockDifferences(missingConsent,current).length);
});
