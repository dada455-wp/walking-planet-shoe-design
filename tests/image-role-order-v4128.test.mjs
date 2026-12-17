import test from 'node:test';
import assert from 'node:assert/strict';
import {workflow,makeOriginals,modules} from './helpers/design-workflow-fixture.mjs';
import {encodePartMask} from '../lib/part-mask.ts';
const rect=(x0,y0,x1,y1)=>encodePartMask(Uint8Array.from({length:1200},(_,i)=>i%40>=x0&&i%40<x1&&Math.floor(i/40)>=y0&&Math.floor(i/40)<y1?1:0),40,30);

test('ten designs follow the real page evidence wrapper and preserve original, detail board and part-map order in both transports',async()=>{
 const originals=makeOriginals(),parts=[['1','forefoot','leather',rect(2,6,17,18)],['2','sidewall','foam',rect(2,23,38,29)],['3','heel','film',rect(26,6,38,17)]].map(([id,surface,material,mask])=>({id,name:'选区 '+id,kind:'surface',surface,material,selected:true,confirmed:true,points:[],mask}));
 const map={version:2,flow:'drawn-regions-v4127',sourceHash:await modules.analysisSha256(await originals[0].file.arrayBuffer()),width:40,height:30,viewId:'left_outer',parts};
 const result=await workflow({count:10,originals,originalPartMap:map,materials:['foam','composite'],surfaces:[],uiDefaults:true,automaticDesignMix:false});
 assert.equal(result.calls.length,10,result.messages.join(';'));assert.equal(result.drafts.filter(d=>d.status==='ready').length,10);
 for(const call of result.calls){
  const roles=JSON.parse(call.fields.imageRoles);
  assert.deepEqual(roles,['ORIGINAL_LEFT_OUTER',modules.ORIGINAL_DETAIL_BOARD_ROLE,'TARGET_PART_MAP']);
  assert.equal(call.files.length,roles.length);assert.equal(call.files[0],originals[0].file);
  assert.match(call.files[1].name,/original-detail-evidence/);assert.match(call.files[2].name,/target-numbered-part-crops/);
  assert.equal(call.prepareStatus,200);assert.equal(call.relayStatus,200);assert.equal(call.prompt,call.outboundPrompt);assert.equal(call.networkRequests.length,1);
  // Reproduce the previous adapter's append order. The unchanged validator
  // rejects exactly the error shown in the user's ten cards.
  const before=['ORIGINAL_LEFT_OUTER','TARGET_PART_MAP',modules.ORIGINAL_DETAIL_BOARD_ROLE];
  assert.throws(()=>modules.validateViewRequest(call.fields.referenceVersion,'master','left_outer',JSON.stringify(before),3),/参考图片与角度角色不匹配/);
  assert.throws(()=>modules.validateViewRequest(call.fields.referenceVersion,'master','left_outer',JSON.stringify(roles),2),/不匹配/);
  assert.throws(()=>modules.validateViewRequest(call.fields.referenceVersion,'master','left_outer',JSON.stringify([...roles,'TARGET_PART_MAP']),4),/不匹配/);
 }
});

test('the unchanged marked-logo prompt has one annotation contract; the locked audit also counts a cross-reference as a duplicate',async()=>{
 const originals=makeOriginals(),plan={version:1,sourceHash:await modules.detailEvidenceHash(originals[0].file),brandId:'salomon',marks:Array.from({length:12},(_,i)=>({id:`logo-${i}`,kind:'wordmark',location:i%2?'tongue':'side',material:i%2?'metal':'non-metal',editable:i%2===0,box:{x:.05+(i%4)*.2,y:.1+Math.floor(i/4)*.2,width:.15,height:.1}}))};
 const result=await workflow({count:3,seed:7,originals,originalLogoPlan:plan,materials:['leather','mesh','synthetic','foam'],surfaces:['toe','forefoot','midfoot','quarter','heel','sidewall','logo'],uiDefaults:true,generationKind:'batch'});
 assert.equal(result.calls.length,3,result.messages.join(';'));
 for(const call of result.calls){assert.equal(call.prepareStatus,200);assert.equal(call.relayStatus,200);assert.equal(call.fields.originalDetailKind,'marked-logo-crops');assert.equal(call.prompt.split('\nLOGO_TARGETS_V1：').length-1,1);assert.equal(call.prompt.split('LOGO_TARGETS_V1').length-1,2);assert.equal(call.prompt.split('\nORIGINAL DETAIL EVIDENCE:').length-1,1);assert.equal(JSON.parse(call.fields.originalLogoPlan).marks.length,12);}
});
