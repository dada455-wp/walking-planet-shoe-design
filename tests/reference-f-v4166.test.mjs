import test from 'node:test';
import assert from 'node:assert/strict';
import f from '../lib/reference-f-v4166.json' with {type:'json'};
import {changeDesignScope} from '../lib/position-design.ts';
import {replaceReferenceChoice} from '../lib/visual-reference-policy.ts';
import {workflow,makeOriginals} from './helpers/design-workflow-fixture.mjs';
const originalPartMap=changeDesignScope(undefined,'positions',{version:1,flow:'position-materials-v4138',rows:[{position:'upper',material:'leather'}]});
for(const choice of ['auto','N178','free']) test(`F reference ${choice} preserves target-only transport`,async()=>{
 const result=await workflow({numberedRevision:159,generationKind:'batch',count:1,seed:184,originals:makeOriginals(),originalPartMap,materials:[],surfaces:[],uiDefaults:true,uiLaceTreatment:'original',automaticDesignMix:false,intent:replaceReferenceChoice('',choice),referencePrograms:f.programs,sourceVariants:f.variants});
 assert.equal(result.calls.length,1,result.messages.join('\n'));
 const call=result.calls[0];assert.equal(call.prepareStatus,200,JSON.stringify(call.prepared));assert.equal(call.relayStatus,200);
 assert.equal(call.fields.referenceInputPolicy,'relationship-only-v482');
 assert.ok(JSON.parse(call.fields.imageRoles).every(x=>x!=='DESIGN_REFERENCE'));
 if(choice==='N178'){assert.equal(result.drafts[0].referenceImagePlan.sourceId,'N178');assert.match(call.prompt,/银白|干刷/u);}
 if(choice==='auto'){assert.ok(result.drafts[0].referenceImagePlan?.sourceId);assert.match(call.prompt,/F来源观察/u);}
 if(choice==='free')assert.equal(result.drafts[0].referenceImagePlan,undefined);
});

