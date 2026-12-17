import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {refineDrawnSelection} from '../lib/drawn-selection.ts';
import {encodePartMask,decodePartMask,maskArea} from '../lib/part-mask.ts';
import {manualPartTasks,parseManualPartMap,selectedPartMask} from '../lib/manual-shoe-parts.ts';
import {concreteSurfaceText} from '../lib/concrete-surface-execution.ts';
import {decodePartEditMask} from '../lib/part-edit-mask.ts';
import {validateMaskPng} from '../lib/mask-png.ts';
import {workflow,makeOriginals,modules,createRouteFixture} from './helpers/design-workflow-fixture.mjs';
import {fixturePartMask} from './helpers/part-mask-fixture.mjs';
const w=40,h=30;
const rect=(x0,y0,x1,y1)=>encodePartMask(Uint8Array.from({length:w*h},(_,i)=>i%w>=x0&&i%w<x1&&Math.floor(i/w)>=y0&&Math.floor(i/w)<y1?1:0),w,h);
const part=(id,mask,patch={})=>({id:'part'+Array.from(id,c=>c.codePointAt(0).toString(16)).join(''),name:id,kind:'surface',surface:'midfoot',material:'leather',selected:true,points:[],mask,designMode:'linked',...patch});
const mapFor=async(parts,originals)=>({version:2,sourceHash:await modules.analysisSha256(await originals[0].file.arrayBuffer()),width:w,height:h,viewId:'left_outer',parts});
const data=s=>Buffer.from(s.split(',')[1],'base64');
const sha=b=>createHash('sha256').update(b).digest('hex');
async function send(call,transport,extra={}){const route=createRouteFixture(),body=new FormData();for(const[k,v]of Object.entries({...call.fields,...extra,transport,imageCount:String(call.files.length),relayBaseUrl:'https://fixture.invalid/v1',relayApiKey:'fixture'}))body.append(k,String(v));for(const f of call.files)body.append('images',f);const response=await route.POST(new Request('https://fixture.invalid/api/design',{method:'POST',body}));return{route,response};}

test('photo edge correction changes only a one-pixel spike, retains ambiguous edges and protected holes, without mutating undo input',()=>{
 const bits=decodePartMask(rect(5,5,25,23)),spike=4*w+15;bits[spike]=1;
 const drawn=encodePartMask(bits,w,h),before=structuredClone(drawn),rgba=new Uint8Array(w*h*4);
 for(let i=0;i<w*h;i++)rgba.set([bits[i]?40:230,bits[i]?40:230,bits[i]?40:230,255],i*4);
 rgba.set([230,230,230,255],spike*4);
 const corrected=refineDrawnSelection(drawn,rgba);
 assert.equal(corrected.changed,1);assert.equal(decodePartMask(corrected.mask)[spike],0);assert.deepEqual(drawn,before);
 assert.ok(Math.abs(maskArea(drawn)-maskArea(corrected.mask))<=maskArea(drawn)*.05);
 const uniform=new Uint8Array(w*h*4).fill(100);
 assert.deepEqual(refineDrawnSelection(drawn,uniform).mask,drawn,'ambiguous texture cannot grow a panel');
 const protectedMask=rect(12,10,16,14),safe=refineDrawnSelection(drawn,rgba,protectedMask);
 const a=decodePartMask(safe.mask),blocked=decodePartMask(protectedMask);for(let i=0;i<a.length;i++)if(blocked[i])assert.equal(a[i],0);
});

test('three drawn regions persist their real linked/independent instructions through planner, frozen DNA and both transports',async()=>{
 const originals=makeOriginals(),map=await mapFor([
  part('前区',rect(2,9,10,25),{designNote:'小圆点，保留底色',designGroup:'点阵'}),
  part('后区',rect(27,9,37,25),{designNote:'小圆点，保留底色',designGroup:'点阵'}),
  part('中区',rect(12,12,24,25),{designMode:'independent',designNote:'半圆留白，只在本区'}),
 ],originals);
 const r=await workflow({count:1,originals,originalPartMap:map,uiDefaults:true,automaticDesignMix:false});
 assert.equal(r.calls.length,1,r.messages.join(';'));const c=r.calls[0],saved=r.drafts[0];
 assert.equal(c.prepareStatus,200);assert.equal(c.relayStatus,200);assert.equal(c.prompt,c.outboundPrompt);
 assert.deepEqual(saved.originalPartMap,map);
 const tasks=saved.designHypothesis.concreteSurfacePlan.regions;
 assert.deepEqual(tasks.map(t=>[t.name,t.mode,t.group,t.requirement]),[['前区','linked','点阵','小圆点，保留底色'],['后区','linked','点阵','小圆点，保留底色'],['中区','independent','整体','半圆留白，只在本区']]);
 assert.equal(c.prompt.split('MANUAL_PARTS_V1').length-1,1);
 assert.match(c.prompt,/前区：本稿设计.*组=点阵.*小圆点，保留底色/);
 assert.match(c.prompt,/中区：本稿设计.*单独设计.*半圆留白，只在本区/);
 assert.match(c.prompt,/本区明确要求优先于共享层的通用形状/);
 assert.equal((c.prompt.match(/半圆留白，只在本区/g)||[]).length,1);
 assert.deepEqual(JSON.parse(c.fields.partOriginalSize),{width:w,height:h});
});

test('local tasks reject conflicting overlap and explicit protection/material conflicts while allowing same linked overlap',()=>{
 const fake={layers:[{id:'main',medium:'surface',resourceIds:['region:midfoot']}]},base={version:2,sourceHash:'a'.repeat(64),width:w,height:h,viewId:'left_outer'};
 const a=part('A',rect(3,6,20,23)),b=part('B',rect(12,7,28,24),{designMode:'independent'});
 assert.throws(()=>manualPartTasks(fake,{...base,parts:[a,b]}),/范围重叠且任务不同/);
 assert.equal(manualPartTasks(fake,{...base,parts:[a,{...b,designMode:'linked'}]}).length,2);
 assert.throws(()=>manualPartTasks(fake,{...base,parts:[{...a,designNote:'覆盖原Logo'}]}),/保护部件/);
 assert.throws(()=>manualPartTasks(fake,{...base,parts:[{...a,material:'mesh',designNote:'整片涂实'}]}),/低覆盖/);
 assert.equal(parseManualPartMap({...base,parts:[{...a,designNote:'x'.repeat(161)}]}),undefined);
});

test('body drawings keep independently chosen whole-lace recolor and Logo instead of silently masking them out',async()=>{
 for(const options of [{uiLaceTreatment:'recolor',closureSystem:'ordinary'},{surfaces:['midfoot','logo'],intent:'Logo渐变'}]){
  const originals=makeOriginals(),map=await mapFor([part('body',rect(3,10,23,25))],originals);
  const r=await workflow({count:1,originals,originalPartMap:map,uiDefaults:true,automaticDesignMix:false,...options});
  assert.equal(r.calls.length,1,r.messages.join(';'));const c=r.calls[0];assert.equal(c.prepareStatus,200);
  assert.match(c.prompt,/PART_GUIDE_WITH_INDEPENDENT_ACTIONS_V1/);assert.equal(c.outbound.has('mask'),false);
  assert.match(c.prompt,/独立选择的普通鞋带和非金属原Logo仍执行各自冻结合同/);
 }
});

test('new batches obey explicit inner checkbox even under automatic mixing',async()=>{
 for(const inner of ['mirror_outer','end_wrap_only']){
  const r=await workflow({count:3,uiDefaults:true,automaticDesignMix:true,inner});
  assert.equal(r.calls.length,3,r.messages.join(';'));
  for(const d of r.drafts){assert.equal(d.innerTreatment,inner);assert.equal(d.innerDesignMode,inner);}
 }
});

test('self-hashed malformed, truncated, wrong-size or wrong-alpha PNGs stop before any image service through both paths',async()=>{
 const originals=makeOriginals(),map=await mapFor([part('body',rect(3,8,22,25))],originals);
 const r=await workflow({count:1,originals,originalPartMap:map,uiDefaults:true,automaticDesignMix:false});
 assert.equal(r.calls.length,1,r.messages.join(';'));const c=r.calls[0],valid=data(c.fields.partEditMask);
 validateMaskPng(valid,{selection:selectedPartMask(map),originalSize:{width:w,height:h}});
 const corrupt=Buffer.from(valid);corrupt[corrupt.length-5]^=1;
 const wrongAlpha=data(fixturePartMask({...map,parts:[part('elsewhere',rect(24,2,39,15))]}));
 const fakeHeader=Buffer.alloc(33);valid.copy(fakeHeader,0,0,33);
 for(const bytes of [corrupt,valid.subarray(0,valid.length-7),fakeHeader,wrongAlpha])for(const transport of ['prepare-direct','relay']){
  const out=await send(c,transport,{partEditMask:'data:image/png;base64,'+bytes.toString('base64'),partEditMaskHash:sha(bytes)});
  assert.equal(out.response.status,400,await out.response.clone().text());assert.equal(out.route.outbound.length,0);
 }
 for(const transport of ['prepare-direct','relay']){
  const out=await send(c,transport,{partOriginalSize:JSON.stringify({width:41,height:30})});
  assert.equal(out.response.status,400);assert.equal(out.route.outbound.length,0);
 }
 await assert.rejects(()=>decodePartEditMask(c.fields.partEditMask,sha(valid),{selection:selectedPartMask(map),originalSize:{width:40,height:31}}),/尺寸/);
});

test('cleanup preserves concrete details in the SAME clause; numbered candidates and direct brush/lasso remain available',()=>{
 const s='鞋头圆形留白，局部呼应后跟小圆点；中腰同源方向的红色弧面，保留皮纹。';
 const cleaned=concreteSurfaceText(s);
 for(const detail of ['鞋头圆形留白','后跟小圆点','中腰','红色弧面','保留皮纹'])assert.ok(cleaned.includes(detail));
 assert.doesNotMatch(cleaned,/局部呼应|同源方向/);
 const picker=readFileSync(new URL('../components/smart-shoe-part-picker.tsx',import.meta.url),'utf8');
 assert.match(picker,/useState<Tool>\('pick'\)/);assert.match(picker,/先提候选范围并编号/);assert.match(picker,/我直接圈范围/);
 assert.match(picker,/polygonPartMask\(points/);assert.match(picker,/refineDrawnSelection\(painted/);
 assert.match(picker,/candidate: true,\s+selected: false/);
});
