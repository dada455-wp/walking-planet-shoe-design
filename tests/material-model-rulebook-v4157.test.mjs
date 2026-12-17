import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {SNEAKER_GENERATION_RULEBOOK_VERSION,SNEAKER_RULES,lockedLiveRuleReferences} from '../lib/sneaker-rulebook.ts';
import {workflow} from './helpers/design-workflow-fixture.mjs';
const baseline=JSON.parse(readFileSync(new URL('./fixtures/material-model-v4157-generation-baseline.json',import.meta.url),'utf8'));

test('R26 updates only analysis and verification while generation remains frozen at R25',()=>{
 const rulebookR26=readFileSync(new URL('../docs/archive/SNEAKER_RULEBOOK_R26.md',import.meta.url),'utf8').replace(/\r\n/g,'\n');
 assert.match(rulebookR26,/^# 球鞋设计统一规则 R26/);
 assert.equal(SNEAKER_GENERATION_RULEBOOK_VERSION,'R25');
 const archived=readFileSync(new URL('../docs/archive/SNEAKER_RULEBOOK_R25.md',import.meta.url),'utf8').replace(/\r\n/g,'\n');
 const section=(book,id)=>{const start=book.indexOf('\n## '+id+' · ');assert.ok(start>=0,id);const next=book.indexOf('\n## ',start+1);return book.slice(start+1,next<0?undefined:next).trim();};
 for(const rule of SNEAKER_RULES.filter(r=>!['analysis','verification'].includes(r.id)))assert.equal(section(archived,rule.id),section(rulebookR26,rule.id),rule.id+' semantics unchanged in R26');
 assert.equal(lockedLiveRuleReferences({selected:[{id:'one'},{id:'two'}],gaps:[]}),'；规则依据：R25 / one、two；各项由对应执行规则处理，不另叠历史规则原文。');
 assert.equal(lockedLiveRuleReferences({selected:[],gaps:[]}), '');
 const approval=JSON.parse(readFileSync(new URL('../rules/sneaker-rulebook-R26-approval.json',import.meta.url),'utf8'));
 assert.equal(approval.userInstruction,'可以替换网站的模型');assert.deepEqual(approval.changedRuleIds,['analysis','verification']);assert.equal(approval.methodologyCards.length,11);assert.equal(approval.generationRulebook,'R25');
});

for(const fixture of baseline.cases)test('V4.156 '+fixture.id+' keeps the entire prepare-direct and relay prompts byte-for-byte from 7847a1c',async()=>{
 assert.equal(baseline.sourceRevision,'7847a1c96bc23030136af59ab621b2975a756a4e');
 const result=await workflow(fixture.options);
 assert.equal(result.calls.length,1,result.messages.join('\n'));
 const call=result.calls[0];assert.equal(call.fields.clientBuild,'V4.156');assert.equal(call.prepareStatus,200,JSON.stringify(call.prepared));assert.equal(call.relayStatus,200);
 assert.equal(call.prompt,fixture.preparePrompt,'prepare-direct changed the frozen generation contract');
 assert.equal(call.outboundPrompt,fixture.relayPrompt,'relay changed the frozen generation contract');
 assert.equal(call.prompt,call.outboundPrompt);
 assert.equal(createHash('sha256').update(call.prompt).digest('hex'),fixture.promptSHA256);
 assert.match(call.prompt,/^LOCKED_RULEBOOK R25\n/);
 assert.doesNotMatch(call.prompt,/LOCKED_RULEBOOK R2[67]|material-dino|rawCandidates/);
});
