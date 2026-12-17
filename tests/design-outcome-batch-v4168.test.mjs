import test from 'node:test';
import assert from 'node:assert/strict';
import {describeDesignOutcome,selectDesignOutcomes} from '../lib/design-outcome-batch.ts';
const plan=(color,subject)=>({layers:[{id:'lead',role:'primary',medium:'surface',formKey:subject?'logo-symbol-focal':'filled-color-field',craftKey:'opaque-brush-field',resourceIds:['region:midfoot'],dependsOn:[],...(subject?{illustratedSubject:{motif:subject,silhouette:'完整双翼外轮廓',construction:'连续色面'}}:{})}],concreteSurfacePlan:{layers:[],partExecution:{regions:[{partId:'same-panel',colors:[color],form:subject?'logo-symbol-focal':'filled-color-field',shape:'本片'+color+'中央宽面，左右留白',coverage:'本片中央宽面'}]}}});
test('palette and name changes do not manufacture another layout; a real subject does',()=>{
 const a=describeDesignOutcome(plan('#ff0000')),b=describeDesignOutcome({...plan('#0000ff'),intent:'换了风格名称'});
 assert.equal(a.layoutKey,b.layoutKey);
 const c=describeDesignOutcome(plan('#ff0000','原创飞鸟'));assert.equal(c.kind,'figure');assert.notEqual(c.layoutKey,a.layoutKey);
});
test('distinct final layouts precede variants, feasible subject directions survive selection',()=>{
 const a=describeDesignOutcome(plan('#ff0000')),b=describeDesignOutcome(plan('#00ff00')),c=describeDesignOutcome(plan('#ff0000','原创飞鸟'));
 const selected=selectDesignOutcomes([{index:0,outcome:a},{index:1,outcome:b},{index:2,outcome:c}],3);
 assert.equal(selected[0].index,0);assert.equal(selected[1].index,2);assert.equal(selected[2].outcome.variantOf,1);
 assert.equal(selectDesignOutcomes([{index:0,outcome:a},{index:1,outcome:b},{index:2,outcome:c}],4)[0].outcome.kind,'figure');
});
