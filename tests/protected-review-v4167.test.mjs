import test from 'node:test';import assert from 'node:assert/strict';
import {DETAIL_REVIEW_VERSION,originalDetailChecklist,reviewDisposition} from '../lib/original-detail-review.ts';
const binding={protocol:'p',target:'left_outer',originalHash:'a',resultHash:'b',authorityKey:'c'};
const point={x:.5,y:.5,zoom:2};
const record=()=>({...binding,version:DETAIL_REVIEW_VERSION,reviewedAt:'now',observations:Object.fromEntries(originalDetailChecklist(binding.target).map(x=>[x.id,{verdict:'matched',note:'核对一致',original:point,result:point}]))});
test('each protected component must be reviewed on bound image, failures and unknowns block',()=>{let r=record();assert.equal(reviewDisposition(r,binding),'matched');for(const k of ['collar','pulls','closure','trim','outsole','unselected','tongue']){assert.ok(r.observations[k]);let t=structuredClone(r);t.observations[k].verdict='uncertain';assert.equal(reviewDisposition(t,binding),'uncertain');t.observations[k].verdict='failed';assert.equal(reviewDisposition(t,binding),'failed');}assert.equal(reviewDisposition(r,{...binding,resultHash:'changed'}),'pending')});
