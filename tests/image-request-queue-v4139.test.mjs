import test from 'node:test';
import assert from 'node:assert/strict';
import {ImageRequestQueue} from '../lib/image-request-queue.ts';
test('masters and several view series share a total of two slots, including failures',async()=>{
 const q=new ImageRequestQueue(2),release=[],started=[];let active=0,maximum=0,notices=0;
 const tasks=Array.from({length:5},(_,i)=>q.run(async()=>{started.push(i);maximum=Math.max(maximum,++active);try{await new Promise(r=>release.push(r));if(i===1)throw Error('failed-view');return i;}finally{active--; }},()=>notices++).catch(e=>e.message));
 assert.deepEqual(started,[0,1]);assert.equal(q.pending,3);release.shift()();await new Promise(r=>setImmediate(r));assert.deepEqual(started,[0,1,2]);
 while(started.length<5||release.length){release.shift()?.();await new Promise(r=>setImmediate(r));}
 assert.deepEqual(await Promise.all(tasks),[0,'failed-view',2,3,4]);assert.equal(maximum,2);assert.equal(notices,3);assert.equal(q.pending,0);
});
test('pause holds unsent work until resume and cancelled epochs never run an image request',async()=>{
 const q=new ImageRequestQueue(2);q.setPaused(true);let called=0,epoch=0;const captured=epoch;
 const p=q.run(async()=>{if(captured!==epoch)throw Error('cancelled-before-send');called++;});
 await new Promise(r=>setImmediate(r));assert.equal(called,0);epoch++;q.setPaused(false);await assert.rejects(p,/cancelled-before-send/);assert.equal(called,0);
});
