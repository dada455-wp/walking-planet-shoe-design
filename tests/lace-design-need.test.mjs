import test from 'node:test';
import assert from 'node:assert/strict';
import {assessLaceDesignNeed,filterLaceActionsByNeed,parseLaceDesignNeed,validateLaceDesignNeedAction} from '../lib/lace-design-need.ts';
const input={requestedTreatment:'automatic',bodyFocus:'中腰主形',bodyRelationship:'疏密与大色面',spatialGoal:'open'};
const actions=['original','recolor','replace-gauge','double-existing','front-back','external-loops','new-eyelets'];
test('an automatic surface-only idea has a complete no-addition alternative instead of random second laces',()=>{
 const need=assessLaceDesignNeed(input);
 assert.equal(need.basis,'no-addition-case');
 assert.deepEqual(filterLaceActionsByNeed(actions,need),['original','recolor','replace-gauge']);
 assert.match(need.withoutAddition,/完整主形/);
 assert.equal(validateLaceDesignNeedAction(need,'external-loops'),false);
});
test('explicit choices, real spatial goals and physical reference layers separately support conditional additions',()=>{
 for(const change of [{requestedTreatment:'external-loops'},{priority:'lace-led'},{spatialGoal:'add-forefoot-volume'},{referencePhysicalInstruction:'原细系统保留，上方独立粗绳跨舌形成离面量感'}]) {
  const need=assessLaceDesignNeed({...input,...change});
  assert.equal(need.permitsAdditionalEntity,true);
  assert.ok(filterLaceActionsByNeed(actions,need).includes('external-loops'));
  assert.deepEqual(parseLaceDesignNeed(need),need);
 }
 const airy=assessLaceDesignNeed({...input,spatialGoal:'preserve-air',referencePhysicalInstruction:'粗绳增加量感'});
 assert.equal(airy.permitsAdditionalEntity,false);
});
test('a malformed or self-contradictory need cannot authorize an automatic second entity',()=>{
 const need=assessLaceDesignNeed(input);
 assert.equal(parseLaceDesignNeed({...need,permitsAdditionalEntity:true}),undefined);
 assert.equal(parseLaceDesignNeed({...need,bodyRelation:''}),undefined);
 assert.equal(parseLaceDesignNeed(null),undefined);
});
