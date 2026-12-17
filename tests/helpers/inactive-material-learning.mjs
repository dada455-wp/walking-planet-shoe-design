import assert from 'node:assert/strict';

// These older picker fixtures have no account. A dependency import is allowed,
// while running material recognition or recording a sample is a regression.
const unexpected=()=>assert.fail('A picker without an account must not run material learning');
export const inactiveMaterialLearning={
  MaterialLearningPanel:unexpected,
  learnConfirmedMaterial:unexpected,
  materialCandidateNames:unexpected,
};
