import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {RawImage} from '@huggingface/transformers';
import {ShoePartModel} from '../lib/shoe-part-model.ts';
import {maskAt} from '../lib/part-mask.ts';

test('real continuous suede photo retains an upper candidate and flags the contact-side sole', {timeout:60000}, async()=>{
 const input=fileURLToPath(new URL('./fixtures/continuous-suede-platform-v4143.png',import.meta.url));
 assert.equal(createHash('sha256').update(await readFile(input)).digest('hex'),'c3fd19b31ce839b41d78584cf4c37157c6e272e7e4ef8e746e75f432fc07dec8');
 const model=new ShoePartModel(fileURLToPath(new URL('../public/models/',import.meta.url)),fileURLToPath(new URL('../public/vendor/onnx/',import.meta.url)));
 try{
  await model.setImage(await RawImage.read(input));
  const candidates=await model.automatic();
  const upper=candidates.find(candidate=>maskAt(candidate.mask,.58,.4)&&!maskAt(candidate.mask,.58,.77));
  assert.ok(upper,'the actual suede interior must remain available after automatic extraction');
  assert.ok(!maskAt(upper.mask,.64,.195),'rolled shoe opening is outside the recovered upper');
  const sole=candidates.find(candidate=>maskAt(candidate.mask,.58,.77));
  assert.ok(sole?.boundaryWarning,'the large sole touching the contact contour must require boundary review');
  assert.ok(candidates.every(candidate=>!('material'in candidate)&&!('selected'in candidate)));
 }finally{await model.dispose();}
});
