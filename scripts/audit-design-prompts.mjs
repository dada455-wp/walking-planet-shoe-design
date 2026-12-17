import { createRouteFixture, workflow, makeOriginals, modules } from '../tests/helpers/design-workflow-fixture.mjs';
import { readFileSync } from 'node:fs';
import { executeViewRequest } from '../tests/helpers/view-request-fixture.mjs';
import {TONGUE_PROTECTION} from '../lib/protected-surface-policy.ts';
import {encodePartMask} from '../lib/part-mask.ts';
import {partMaskTransportMode} from '../lib/part-edit-mask.ts';
import {changeDesignScope} from '../lib/position-design.ts';

// Local, synthetic image bytes: this audits the exact text sent through both
// transports without contacting an image service or using production secrets.
const ruleTestSource = readFileSync(new URL('../tests/design-rule-policy.test.mjs', import.meta.url), 'utf8');
const reviewedRuleSnapshot = JSON.parse(ruleTestSource.match(/const liveRules = (\[[\s\S]*?\n\]);/)?.[1] || '[]');
if (reviewedRuleSnapshot.length !== 19) throw new Error('The reviewed active-rule snapshot is missing; prompt size cannot be audited reliably.');
const fullShoe = { count: 5, materials: ['leather', 'foam'], surfaces: ['toe', 'forefoot', 'midfoot', 'quarter', 'heel', 'sidewall'] };
const logoOriginals = makeOriginals();
const logoSourceHash = await modules.detailEvidenceHash(logoOriginals[0].file);
const maximumLogoPlan = {version:1,sourceHash:logoSourceHash,brandId:'salomon',marks:Array.from({length:12},(_,i)=>({id:`logo-${i}`,kind:'wordmark',location:i%2?'tongue':'side',material:i%2?'metal':'non-metal',editable:i%2===0,box:{x:.05+(i%4)*.2,y:.1+Math.floor(i/4)*.2,width:.15,height:.1}}))};
const partOriginals=makeOriginals();
const partHash=await modules.analysisSha256(await partOriginals[0].file.arrayBuffer());
const partPiece=(i)=>({id:'part'+i,name:'原鞋人工部件'+i+'的相容完整实体面',kind:'surface',surface:['toe','forefoot','midfoot','quarter','heel'][i%5],material:'leather',selected:true,points:[{x:.1+i*.001,y:.3},{x:.5+i*.001,y:.3},{x:.5+i*.001,y:.7},{x:.1+i*.001,y:.7}]});
const partMap=parts=>({version:1,sourceHash:partHash,parts});
const pixelPartMap={version:2,sourceHash:partHash,width:40,height:30,viewId:'left_outer',parts:[{...partPiece(0),surface:'midfoot',points:[],mask:encodePartMask(Uint8Array.from({length:1200},(_,i)=>i%40>5&&i%40<30&&Math.floor(i/40)>8&&Math.floor(i/40)<25?1:0),40,30)}]};
const drawnMap={...pixelPartMap,parts:[
 {...pixelPartMap.parts[0],id:'drawn-front',name:'前区',designMode:'linked',designGroup:'圆点',designNote:'小圆点，保留底色',mask:encodePartMask(Uint8Array.from({length:1200},(_,i)=>i%40>2&&i%40<10&&Math.floor(i/40)>8&&Math.floor(i/40)<25?1:0),40,30)},
 {...pixelPartMap.parts[0],id:'drawn-middle',name:'中区',designMode:'independent',designNote:'半圆留白，只在本区',mask:encodePartMask(Uint8Array.from({length:1200},(_,i)=>i%40>12&&i%40<24&&Math.floor(i/40)>8&&Math.floor(i/40)<25?1:0),40,30)},
 {...pixelPartMap.parts[0],id:'drawn-back',name:'后区',designMode:'linked',designGroup:'圆点',designNote:'小圆点，保留底色',mask:encodePartMask(Uint8Array.from({length:1200},(_,i)=>i%40>27&&i%40<37&&Math.floor(i/40)>8&&Math.floor(i/40)<25?1:0),40,30)},
]};
const confirmedR8={...pixelPartMap,flow:'drawn-regions-v4127',parts:[
 {...pixelPartMap.parts[0],id:'upper-r8',surface:'midfoot',material:'leather',confirmed:true,mask:encodePartMask(Uint8Array.from({length:1200},(_,i)=>i%40>=2&&i%40<16&&Math.floor(i/40)>=6&&Math.floor(i/40)<18?1:0),40,30)},
 {...pixelPartMap.parts[0],id:'heel-r8',surface:'heel',material:'film',confirmed:true,mask:encodePartMask(Uint8Array.from({length:1200},(_,i)=>i%40>=27&&i%40<38&&Math.floor(i/40)>=5&&Math.floor(i/40)<16?1:0),40,30)},
 {...pixelPartMap.parts[0],id:'wall-r8',surface:'sidewall',material:'foam',confirmed:true,mask:encodePartMask(Uint8Array.from({length:1200},(_,i)=>i%40>=2&&i%40<38&&Math.floor(i/40)>=22&&Math.floor(i/40)<28?1:0),40,30)}]};
const samePositionR8={...confirmedR8,parts:[{...confirmedR8.parts[0]}, {...confirmedR8.parts[1],surface:'midfoot',material:'mesh'}]};
const independent139={...confirmedR8,parts:[
 {...confirmedR8.parts[0],id:'blue-local',designMode:'independent',designNote:'画一只蓝色蝴蝶'},
 {...confirmedR8.parts[1],id:'orange-local',surface:'midfoot',material:'leather',designMode:'independent',designNote:'橙色方块'},
]};
const currentDLibrary = JSON.parse(readFileSync(new URL('../lib/reference-d-seeds.json', import.meta.url),'utf8'));
const scenarios = [
 {name:'current168-actual-outcome',options:{numberedRevision:168,count:2,seed:184,originals:partOriginals,originalPartMap:changeDesignScope(undefined,'positions',{version:2,flow:'position-materials-v4138',rows:[{id:'frame',position:'upper',component:'overlay-frame',material:'film',note:'橙色背景，画一个黑色方块'},{id:'mesh',position:'upper',component:'exposed-textile',material:'mesh',note:'保留原色，画蓝色小星星'}]}),materials:[],surfaces:[],uiDefaults:true,uiLaceTreatment:'original',automaticDesignMix:false},maxPrompt:14000},
 {name:'current167-protected-boundary',options:{numberedRevision:167,count:2,seed:184,originals:partOriginals,originalPartMap:changeDesignScope(undefined,'positions',{version:2,flow:'position-materials-v4138',rows:[{id:'frame',position:'upper',component:'overlay-frame',material:'film',note:'橙色背景，画一个黑色方块'},{id:'mesh',position:'upper',component:'exposed-textile',material:'mesh',note:'保留原色，画蓝色小星星'}]}),materials:[],surfaces:[],uiDefaults:true,uiLaceTreatment:'original',automaticDesignMix:false},maxPrompt:14000},
 {name:'current166-component-background',options:{numberedRevision:166,count:2,seed:184,originals:partOriginals,originalPartMap:changeDesignScope(undefined,'positions',{version:2,flow:'position-materials-v4138',rows:[{id:'frame',position:'upper',component:'overlay-frame',material:'film',note:'橙色背景，画一个黑色方块'},{id:'mesh',position:'upper',component:'exposed-textile',material:'mesh',note:'保留原色，画蓝色小星星'}]}),materials:[],surfaces:[],uiDefaults:true,uiLaceTreatment:'original',automaticDesignMix:false},maxPrompt:14000},
 {name:'current160-component-single-authority',options:{numberedRevision:160,count:2,seed:184,originals:partOriginals,originalPartMap:changeDesignScope(undefined,'positions',{version:2,flow:'position-materials-v4138',rows:[{id:'frame',position:'upper',component:'overlay-frame',material:'film',note:'整片改成橙色，画一个黑色方块'},{id:'mesh',position:'upper',component:'exposed-textile',material:'mesh',note:'保留原色，画蓝色小星星'}]}),materials:[],surfaces:[],uiDefaults:true,uiLaceTreatment:'original',automaticDesignMix:false},maxPrompt:14000},
 {name:'current160-numbered-single-authority',options:{numberedRevision:160,count:2,seed:184,originals:partOriginals,originalPartMap:{...confirmedR8,parts:[
  {...confirmedR8.parts[0],material:'suede',designNote:'保留原底色，画一朵浅蓝色小花图案'},
  {...confirmedR8.parts[2],designNote:'整片改成橙色，画黑色方块'},
 ]},materials:[],surfaces:[],uiDefaults:true,uiLaceTreatment:'original',automaticDesignMix:false},maxPrompt:14000},
 ...['auto','N087','free'].map(choice=>({name:'current159-original-only-'+choice,options:{numberedRevision:159,count:2,seed:184,intent:'【构图参考:'+choice+'】',originals:partOriginals,originalPartMap:changeDesignScope(undefined,'positions',{version:1,flow:'position-materials-v4138',rows:[{position:'upper',material:'leather'}]}),materials:[],surfaces:[],uiDefaults:true,uiLaceTreatment:'original',automaticDesignMix:false},maxPrompt:14000})),
 {name:'current159-mesh-leather-fixed-support',options:{numberedRevision:159,count:1,originals:partOriginals,originalPartMap:samePositionR8,closureSystem:'ordinary',structureProfile:{familyIds:['ordinary_with_outer_panel_stations'],evidence:'user-confirmed',laceSupport:{material:'leather',evidence:'user-confirmed'}},uiDefaults:true,uiLaceTreatment:'new-eyelets',automaticDesignMix:false},maxPrompt:19000},
 {name:'current156-independent-components',options:{numberedRevision:156,count:2,seed:184,originals:partOriginals,originalPartMap:changeDesignScope(undefined,'positions',{version:2,flow:'position-materials-v4138',rows:[{id:'frame',position:'upper',component:'overlay-frame',material:'film',note:'整片橙色，画黑色方块'},{id:'mesh',position:'upper',component:'exposed-textile',material:'mesh',note:'保留原色，画蓝色小星星'}]}),materials:[],surfaces:[],uiDefaults:true,uiLaceTreatment:'original',automaticDesignMix:false},maxPrompt:14000},
 {name:'current156-continuous-surface',options:{numberedRevision:156,count:2,seed:185,originals:partOriginals,originalPartMap:changeDesignScope(undefined,'positions',{version:2,flow:'position-materials-v4138',rows:[{id:'body',position:'upper',component:'main-surface',material:'leather',note:'蓝色和浅灰色不等面积色块'}]}),materials:[],surfaces:[],uiDefaults:true,uiLaceTreatment:'original',automaticDesignMix:false},maxPrompt:14000},
 {name:'current155-material-learning-selection',options:{numberedRevision:155,count:2,seed:184,originals:partOriginals,originalPartMap:changeDesignScope(undefined,'positions',{version:1,flow:'position-materials-v4138',rows:[{position:'upper',material:'mesh'},{position:'sidewall',material:'rubber'}]}),materials:[],surfaces:[],uiDefaults:true,uiLaceTreatment:'original',automaticDesignMix:false},maxPrompt:14000},
 {name:'current154-explicit-numbered-graphics',options:{numberedRevision:154,count:2,seed:184,intent:'【构图参考:free】',originals:partOriginals,originalPartMap:{...samePositionR8,parts:[
  {...samePositionR8.parts[0],material:'suede',designNote:'保留原底色，画一朵浅蓝色小花图案'},
  {...samePositionR8.parts[1],material:'leather',designNote:'保留原底色，画一枚橙色蝴蝶图案'},
 ]},materials:[],surfaces:[],uiDefaults:true,automaticDesignMix:false},maxPrompt:14000},
 {name:'current154-position-graphic-plus-automatic',options:{numberedRevision:154,count:2,seed:184,intent:'【构图参考:free】鞋头保留原底色，画一枚蓝色小花图案',originals:partOriginals,originalPartMap:changeDesignScope(undefined,'positions',{version:1,flow:'position-materials-v4138',rows:[{position:'toe',material:'leather'},{position:'sidewall',material:'foam'}]}),materials:[],surfaces:[],uiDefaults:true,automaticDesignMix:false},maxPrompt:14000},
 {name:'current153-numbered-three-materials',options:{numberedRevision:153,count:2,originals:partOriginals,originalPartMap:confirmedR8,materials:[],surfaces:[],uiDefaults:true,automaticDesignMix:false},maxPrompt:14000},
 {name:'current153-position-mesh-free',options:{numberedRevision:153,count:2,seed:184,intent:'【构图参考:free】',originals:partOriginals,originalPartMap:changeDesignScope(undefined,'positions',{version:1,flow:'position-materials-v4138',rows:[{position:'upper',material:'mesh'}]}),materials:[],surfaces:[],uiDefaults:true,automaticDesignMix:false},maxPrompt:14000},
 {name:'current153-numbered-suede-foam',options:{numberedRevision:153,count:2,originals:partOriginals,originalPartMap:{...confirmedR8,parts:[{...confirmedR8.parts[0],material:'suede'},confirmedR8.parts[2]]},materials:[],surfaces:[],uiDefaults:true,automaticDesignMix:false},maxPrompt:14000},
 {name:'current153-independent-note-colours',options:{numberedRevision:153,count:2,originals:partOriginals,originalPartMap:independent139,materials:[],surfaces:[],uiDefaults:true,automaticDesignMix:false},maxPrompt:14000},
 ...['auto','free','N094'].map(choice=>({name:'current153-library-'+choice,options:{numberedRevision:153,count:2,seed:184,intent:'【构图参考:'+choice+'】',originals:partOriginals,originalPartMap:changeDesignScope(undefined,'positions',{version:1,flow:'position-materials-v4138',rows:[{position:'upper',material:'leather'}]}),materials:[],surfaces:[],library:currentDLibrary,uiDefaults:true,automaticDesignMix:false},maxPrompt:14000})),
 {name:'current153-mesh-leather-fixed-support',options:{numberedRevision:153,count:1,originals:partOriginals,originalPartMap:samePositionR8,closureSystem:'ordinary',structureProfile:{familyIds:['ordinary_with_outer_panel_stations'],evidence:'user-confirmed',laceSupport:{material:'leather',evidence:'user-confirmed'}},uiDefaults:true,uiLaceTreatment:'new-eyelets',automaticDesignMix:false},maxPrompt:19000},
 {name:'current153-mesh-original-hole-dual',options:{numberedRevision:153,count:1,seed:184,intent:'【构图参考:free】',originals:partOriginals,originalPartMap:changeDesignScope(undefined,'positions',{version:1,flow:'position-materials-v4138',rows:[{position:'upper',material:'mesh'}]}),materials:[],surfaces:[],closureSystem:'ordinary',uiDefaults:true,uiLaceTreatment:'front-back',automaticDesignMix:false},maxPrompt:19000},
 {name:'current152-numbered-three-materials',options:{numberedRevision:152,count:2,originals:partOriginals,originalPartMap:confirmedR8,materials:[],surfaces:[],uiDefaults:true,automaticDesignMix:false},maxPrompt:14000},
 {name:'current152-position-fallback',options:{numberedRevision:152,count:2,seed:184,intent:'【构图参考:free】',originals:partOriginals,originalPartMap:changeDesignScope(undefined,'positions',{version:1,flow:'position-materials-v4138',rows:[{position:'upper',material:'mesh'}]}),materials:[],surfaces:[],uiDefaults:true,automaticDesignMix:false},maxPrompt:14000},
 {name:'current147-position-foam-gradient',options:{numberedRevision:147,count:2,seed:184,originals:partOriginals,originalPartMap:changeDesignScope(undefined,'positions',{version:1,flow:'position-materials-v4138',rows:[{position:'sidewall',material:'foam'}]}),materials:[],surfaces:[],intent:'中底侧墙整片做蓝色到红色渐变',uiDefaults:true,automaticDesignMix:false},maxPrompt:14000},
 {name:'current147-numbered-three-materials',options:{numberedRevision:147,count:2,originals:partOriginals,originalPartMap:confirmedR8,materials:[],surfaces:[],uiDefaults:true,automaticDesignMix:false},maxPrompt:14000},
 {name:'current144-position-leather',options:{numberedRevision:144,count:2,seed:184,originals:partOriginals,originalPartMap:changeDesignScope(undefined,'positions',{version:1,flow:'position-materials-v4138',rows:[{position:'upper',material:'leather'}]}),materials:[],surfaces:[],uiDefaults:true,automaticDesignMix:false},maxPrompt:14000},
 {name:'current144-numbered-three-materials',options:{numberedRevision:144,count:2,originals:partOriginals,originalPartMap:confirmedR8,materials:[],surfaces:[],uiDefaults:true,automaticDesignMix:false},maxPrompt:14000},
 {name:'current143-position-leather',options:{numberedRevision:143,count:2,seed:184,originals:partOriginals,originalPartMap:changeDesignScope(undefined,'positions',{version:1,flow:'position-materials-v4138',rows:[{position:'upper',material:'leather'}]}),materials:[],surfaces:[],uiDefaults:true,automaticDesignMix:false},maxPrompt:14000},
 {name:'current143-numbered-three-materials',options:{numberedRevision:143,count:2,originals:partOriginals,originalPartMap:confirmedR8,materials:[],surfaces:[],uiDefaults:true,automaticDesignMix:false},maxPrompt:14000},
 {name:'current143-numbered-suede-foam',options:{numberedRevision:143,count:2,originals:partOriginals,originalPartMap:{...confirmedR8,parts:[{...confirmedR8.parts[0],material:'suede'},confirmedR8.parts[2]]},materials:[],surfaces:[],uiDefaults:true,automaticDesignMix:false},maxPrompt:14000},
 {name:'current143-independent-note-colours',options:{numberedRevision:143,count:2,originals:partOriginals,originalPartMap:independent139,materials:[],surfaces:[],uiDefaults:true,automaticDesignMix:false},maxPrompt:14000},
 {name:'current142-position-leather',options:{numberedRevision:142,count:2,seed:184,originals:partOriginals,originalPartMap:changeDesignScope(undefined,'positions',{version:1,flow:'position-materials-v4138',rows:[{position:'upper',material:'leather'}]}),materials:[],surfaces:[],uiDefaults:true,automaticDesignMix:false},maxPrompt:14000},
 {name:'current142-numbered-three-materials',options:{numberedRevision:142,count:2,originals:partOriginals,originalPartMap:confirmedR8,materials:[],surfaces:[],uiDefaults:true,automaticDesignMix:false},maxPrompt:14000},
 {name:'current142-independent-note-colours',options:{numberedRevision:142,count:2,originals:partOriginals,originalPartMap:independent139,materials:[],surfaces:[],uiDefaults:true,automaticDesignMix:false},maxPrompt:14000},
 {name:'current141-position-leather',options:{numberedRevision:141,count:2,seed:184,originals:partOriginals,originalPartMap:changeDesignScope(undefined,'positions',{version:1,flow:'position-materials-v4138',rows:[{position:'upper',material:'leather'}]}),materials:[],surfaces:[],uiDefaults:true,automaticDesignMix:false},maxPrompt:14000},
 {name:'current141-numbered-three-materials',options:{numberedRevision:141,count:2,originals:partOriginals,originalPartMap:confirmedR8,materials:[],surfaces:[],uiDefaults:true,automaticDesignMix:false},maxPrompt:14000},
 {name:'current141-independent-note-colours',options:{numberedRevision:141,count:2,originals:partOriginals,originalPartMap:independent139,materials:[],surfaces:[],uiDefaults:true,automaticDesignMix:false},maxPrompt:14000},
 {name:'current139-position-leather',options:{numberedRevision:139,count:3,seed:184,originals:partOriginals,originalPartMap:changeDesignScope(undefined,'positions',{version:1,flow:'position-materials-v4138',rows:[{position:'upper',material:'leather'}]}),materials:[],surfaces:[],uiDefaults:true,automaticDesignMix:false},maxPrompt:14000},
 {name:'current139-position-preserve',options:{numberedRevision:139,count:2,seed:184,intent:'保留原鞋底色，增加蝴蝶图形',originals:partOriginals,originalPartMap:changeDesignScope(undefined,'positions',{version:1,flow:'position-materials-v4138',rows:[{position:'upper',material:'leather'}]}),materials:[],surfaces:[],uiDefaults:true,automaticDesignMix:false},maxPrompt:14000},
 {name:'current139-numbered-three-materials',options:{numberedRevision:139,count:2,originals:partOriginals,originalPartMap:confirmedR8,materials:[],surfaces:[],uiDefaults:true,automaticDesignMix:false},maxPrompt:14000},
 {name:'current139-independent-note-colours',options:{numberedRevision:139,count:2,originals:partOriginals,originalPartMap:independent139,materials:[],surfaces:[],uiDefaults:true,automaticDesignMix:false},maxPrompt:14000},
 ...['leather','suede','composite'].map(material=>({name:'position-design-'+material,options:{count:3,originals:partOriginals,originalPartMap:changeDesignScope(undefined,'positions',{version:1,flow:'position-materials-v4138',rows:[{position:'upper',material},{position:'sidewall',material:'foam'}]}),materials:[],surfaces:[],uiDefaults:true,automaticDesignMix:false},maxPrompt:14000})),
 {name:'confirmed-three-materials',options:{count:1,originals:partOriginals,originalPartMap:confirmedR8,materials:['foam','composite'],surfaces:[],uiDefaults:true,automaticDesignMix:false},maxPrompt:14000},
 {name:'confirmed-three-materials-laces',options:{count:1,originals:partOriginals,originalPartMap:confirmedR8,closureSystem:'ordinary',uiLaceTreatment:'recolor',uiDefaults:true,automaticDesignMix:false},maxPrompt:14000},
 {name:'confirmed-same-position-mesh-leather',options:{count:1,originals:partOriginals,originalPartMap:samePositionR8,uiDefaults:true,automaticDesignMix:false},maxPrompt:14000},
 ...['mirror_outer','end_wrap_only'].flatMap(inner=>['original','recolor'].map(lace=>({name:'drawn-three-'+inner+'-'+lace,options:{count:1,originals:partOriginals,originalPartMap:drawnMap,inner,uiLaceTreatment:lace,closureSystem:'ordinary',automaticDesignMix:true,uiDefaults:true},maxPrompt:14000}))),
  {name:'pixel-part-mask-body',options:{count:1,originals:partOriginals,originalPartMap:pixelPartMap,requestedLaceTreatment:'original',automaticDesignMix:false,uiDefaults:true},maxPrompt:14000},
  {name:'pixel-part-independent-logo',options:{count:1,originals:partOriginals,originalPartMap:pixelPartMap,surfaces:['midfoot','logo'],intent:'Logo渐变',requestedLaceTreatment:'original',automaticDesignMix:false,uiDefaults:true},maxPrompt:14000},
  {name:'manual-one-part',options:{count:1,originals:partOriginals,originalPartMap:partMap([partPiece(0)]),uiDefaults:true},maxPrompt:14000},
  {name:'manual-forty-parts',options:{count:1,originals:partOriginals,originalPartMap:partMap(Array.from({length:40},(_,i)=>partPiece(i))),uiDefaults:true},maxPrompt:19000},
  {name:'manual-logo-12-marks',options:{count:3,seed:7,originals:logoOriginals,originalLogoPlan:maximumLogoPlan,materials:['leather','mesh','synthetic','foam'],surfaces:[...fullShoe.surfaces,'logo'],uiDefaults:true,generationKind:'batch'},maxPrompt:14000},
  {name:'supporting-symbols-mixed',options:{count:10,seed:470,materials:['leather','mesh','synthetic'],surfaces:['toe','forefoot','midfoot','quarter','heel','logo'],closureSystem:'ordinary',uiDefaults:true,generationKind:'batch'},maxPrompt:14000},
  ...[1,7,23,41].map(seed=>({name:`regional-color-length-${seed}`,options:{count:10,seed,intent:'鞋头蓝色，中腰橙色，后跟紫色，Logo渐变，鞋带一根蓝色一根橙色',materials:['leather','synthetic','foam'],surfaces:[...fullShoe.surfaces,'logo'],uiDefaults:true,generationKind:'batch'},maxPrompt:14000})),
  {name:'original-components-pink',options:{count:3,intent:'粉色成片肌理，Logo改色',materials:['leather','synthetic','foam'],surfaces:[...fullShoe.surfaces,'logo'],uiDefaults:true},maxPrompt:14000},
  {name:'original-components-pixel',options:{count:3,intent:'像素蝴蝶，配合同题周边绘制',materials:['leather','synthetic'],surfaces:[...fullShoe.surfaces.filter(id=>id!=='sidewall'),'logo'],uiDefaults:true},maxPrompt:14000},
  {name:'original-components-flat',options:{count:3,intent:'平涂蝴蝶图形，配合同题周边绘制',materials:['leather','synthetic'],surfaces:['midfoot','quarter','logo'],uiDefaults:true},maxPrompt:14000},
  { name:'structure-pixel-reveal', options:{count:3,intent:'像素恐龙，配合同题周边绘制',materials:['mesh','film','composite'],surfaces:['toe','forefoot','midfoot','quarter','heel','logo'],structureProfile:{evidence:'user-confirmed',familyIds:['mesh_with_discrete_overlays_or_guides','fine_cord_cage']},closureSystem:'quicklace',requestedLaceTreatment:'original',automaticDesignMix:false,uiDefaults:true}, maxPrompt:14000 },
  { name:'structure-nonpixel-reveal', options:{count:3,intent:'平涂恐龙图形，配合同题周边绘制',materials:['mesh','film','composite'],surfaces:['toe','forefoot','midfoot','quarter','heel','logo'],structureProfile:{evidence:'user-confirmed',familyIds:['mesh_with_discrete_overlays_or_guides','fine_cord_cage']},closureSystem:'quicklace',requestedLaceTreatment:'original',automaticDesignMix:false,uiDefaults:true}, maxPrompt:14000 },
  { name:'comic-hand-drawn', options:{count:3,intent:'漫画手绘',materials:['leather','synthetic'],surfaces:['toe','forefoot','midfoot','quarter','heel','logo'],uiDefaults:true}, maxPrompt:14000 },
  { name:'comic-hand-drawn-blue', options:{count:3,intent:'漫画手绘，保留原底色，以蓝色为主',materials:['leather','mesh'],surfaces:['forefoot','midfoot','quarter'],uiDefaults:true}, maxPrompt:14000 },
  { name: 'flat-pixel-with-painted-response', options:{count:3,intent:'像素乌龟，主体加同题周边绘制',materials:['mesh','film','composite'],surfaces:['toe','forefoot','midfoot','quarter','heel','logo'],uiDefaults:true}, maxPrompt:14000 },
  { name: 'flat-graphic-with-painted-response', options:{count:3,intent:'原创动物平面剪影，与原Logo周围构图配合，加相关小图形',materials:['leather','synthetic'],surfaces:['toe','forefoot','midfoot','quarter','heel','logo'],uiDefaults:true}, maxPrompt:14000 },
  { name: 'all-materials-all-positions', options: {count:10, seed:7, materials:['mesh','knit','woven','synthetic','leather','suede','film','rubber','foam','composite'], surfaces:[...fullShoe.surfaces,'logo'], uiDefaults:true, library:reviewedRuleSnapshot}, maxPrompt:19000 },
  { name: 'six-materials-all-positions', options: {count:5, materials:['leather','synthetic','mesh','film','foam','composite'], surfaces:[...fullShoe.surfaces,'logo'], uiDefaults:true}, maxPrompt:14000 },
  { name: 'composite-only-selected-upper', options: { count:10, materials:['composite'], surfaces:['toe','forefoot','midfoot','quarter','heel','logo'], uiDefaults:true, generationKind:'batch' }, maxPrompt:14000 },
  { name: 'mesh-local', options: { count:3, materials:['mesh'], surfaces:['forefoot','midfoot','quarter'], uiDefaults:true }, maxPrompt:14000 },
  { name: 'mesh-and-sidewall', options: { count:3, materials:['mesh','foam'], surfaces:['forefoot','midfoot','quarter','sidewall'], uiDefaults:true }, maxPrompt:14000 },
  { name:'manual-inspiration-N094', options:{numberedRevision:149,count:10,seed:184,intent:'【构图参考:N094】',originals:partOriginals,originalPartMap:changeDesignScope(undefined,'positions',{version:1,flow:'position-materials-v4138',rows:[{position:'upper',material:'suede'},{position:'toe',material:'rubber'},{position:'sidewall',material:'rubber'}]}),materials:[],surfaces:[],uiDefaults:true,uiLaceTreatment:'original',automaticDesignMix:false},maxPrompt:14000 },
  { name:'manual-reference-N087', options:{numberedRevision:148,count:2,seed:184,intent:'【构图参考:N087】',originals:partOriginals,originalPartMap:changeDesignScope(undefined,'positions',{version:1,flow:'position-materials-v4138',rows:[{position:'upper',material:'leather'}]}),materials:[],surfaces:[],uiDefaults:true,uiLaceTreatment:'original',automaticDesignMix:false},maxPrompt:14000 },
  { name: 'full-shoe', options: fullShoe, maxPrompt: 14000 },
  { name: 'mixed-material', options: { count: 5, materials: ['leather', 'mesh', 'film', 'foam'], surfaces: ['forefoot', 'midfoot', 'quarter', 'sidewall'] }, maxPrompt: 14000 },
  { name: 'explicit-color', options: { ...fullShoe, intent: '以蓝色为主，保留原鞋结构' }, maxPrompt: 14000 },
  { name: 'reviewed-rules', options: { ...fullShoe, library: reviewedRuleSnapshot }, maxPrompt: 19000 },
  { name: 'Logo-selected', options: { ...fullShoe, surfaces: [...fullShoe.surfaces,'logo'], uiDefaults:true }, maxPrompt: 14000 },
  { name: 'Logo-only-gradient', options: { count:1, surfaces:['logo'], intent:'只改Logo，Logo渐变', uiDefaults:true }, maxPrompt:14000 },
  { name: 'Logo-echo', options: { count:1, surfaces:['midfoot','quarter','logo'], intent:'Logo周围延伸相似形态', uiDefaults:true }, maxPrompt:14000 },
  // The typed per-hole/entity contracts make this case longer than a plain
  // surface design. Use the existing reviewed-rules envelope without truncation.
  { name: 'D-new-holes', options: { count: 1, materials: ['leather'], surfaces: ['forefoot', 'midfoot', 'quarter'], closureSystem: 'ordinary', structureProfile: { familyIds: ['ordinary_with_outer_panel_stations'], evidence: 'user-confirmed' }, requestedLaceTreatment: 'new-eyelets', automaticDesignMix: false }, maxPrompt: 19000 },
];

const issues = [];
const rows = [];
for (const scenario of scenarios) {
  const result = await workflow(scenario.options);
  if (result.calls.length !== scenario.options.count)
    issues.push(`${scenario.name}: expected ${scenario.options.count} design requests, got ${result.calls.length}; ${result.messages.join('; ')}`);
  for (const [index, call] of result.calls.entries()) {
    if (call.prepareStatus !== 200 || call.relayStatus !== 200 || call.prompt !== call.outboundPrompt)
      issues.push(`${scenario.name} #${index + 1}: prepare/relay mismatch`);
    const prompt = call.prompt || '';
    const current139=scenario.options.numberedRevision>=139;
    const currentRulebook=scenario.options.numberedRevision>=168?'R32':scenario.options.numberedRevision>=167?'R31':scenario.options.numberedRevision>=166?'R30':scenario.options.numberedRevision>=160?'R29':scenario.options.numberedRevision>=159?'R28':scenario.options.numberedRevision>=156?'R25':scenario.options.numberedRevision>=155?'R24':scenario.options.numberedRevision>=154?'R23':scenario.options.numberedRevision>=153?'R22':scenario.options.numberedRevision>=152?'R21':scenario.options.numberedRevision>=149?'R20':scenario.options.numberedRevision>=148?'R19':scenario.options.numberedRevision>=147?'R18':scenario.options.numberedRevision>=144?'R17':scenario.options.numberedRevision>=143?'R16':scenario.options.numberedRevision>=142?'R15':scenario.options.numberedRevision>=141?'R14':current139?'R13':undefined;
    if(scenario.options.numberedRevision>=159){
      const roles=JSON.parse(call.fields.imageRoles||'[]');
      const original=call.outbound?.getAll('image[]')[0];
      if(result.referenceReads.length||call.fields.visualReferencePlan||call.fields.referenceInputPolicy!=='relationship-only-v482'||
        roles[0]!=='ORIGINAL_LEFT_OUTER'||roles.slice(1).some(role=>!['TARGET_ORIGINAL_DETAIL_BOARD','TARGET_PART_MAP'].includes(role))||
        !original||await modules.detailEvidenceHash(original)!==call.fields.targetOriginalHash||
        /DESIGN_REFERENCE|VISUAL_REFERENCE_V1/u.test(prompt)||!prompt.includes('裁片边界、接缝、网窗轮廓和底墙线沿INPUT 1'))
        issues.push(scenario.name+': target-only master input or original structure check missing');
      if(scenario.name==='current159-mesh-leather-fixed-support'&&
        (call.fields.laceTreatment!=='new-eyelets'||!JSON.parse(call.fields.laceAttachment||'null')?.originalMethod))
        issues.push(scenario.name+': approved D-lace routing contract missing');
    }
    const positions=scenario.options.originalPartMap?.flow==='scope-choice-v4138'&&scenario.options.originalPartMap.mode==='positions';
    const manualFlow=scenario.options.originalPartMap?.flow==='drawn-regions-v4127';
    if(positions){
      const semantic=scenario.options.originalPartMap.positions.version===2;
      const plan=JSON.parse(call.fields.positionExecutionPlan||'null');
      const protocol=semantic?'position-components-v4156':current139?'position-materials-v4139':'position-materials-v4138';
      const marker=semantic?'POSITION_COMPONENT_DESIGN_V1':'POSITION_DESIGN_V1';
      if(!plan||plan.version!==protocol||plan.regions.length!==scenario.options.originalPartMap.positions.rows.length||call.fields.originalPartMap||call.fields.partEditMask||call.outbound.has('mask')||!prompt.startsWith('LOCKED_RULEBOOK '+(currentRulebook||'R12'))||prompt.split(marker).length!==2||plan.regions.some(p=>p.geometry||!p.shape||!p.material||prompt.split('REGION_ACTION_V1 '+p.actionLayerId+'：').length!==2||p.base==='planned-color'&&!p.baseColor))issues.push(scenario.name+': position task missing, mixed with a mask, or not locked');
      if(semantic&&plan?.regions.some(p=>!p.component||p.mode!=='independent'||p.group!=='position:'+p.partId))issues.push(scenario.name+': semantic row identity or independent task ownership missing');
    }
    if(manualFlow&&(!call.fields.partMaterialPlan||prompt.split('逐区材质任务=').length-1!==scenario.options.originalPartMap.parts.filter(p=>p.selected).length||!prompt.startsWith('LOCKED_RULEBOOK '+(currentRulebook||'R11'))))issues.push(scenario.name+': per-region material plan missing, duplicated or not locked');
    if(manualFlow){const execution=JSON.parse(call.fields.partExecutionPlan||'null'),selected=scenario.options.originalPartMap.parts.filter(p=>p.selected);if(!execution||execution.version!==(current139?'material-regions-v4139':'material-regions-v4137')||execution.regions.some(r=>!r.actionLayerId||prompt.split('REGION_ACTION_V1 '+r.actionLayerId+'：').length!==2||!r.shape||!r.material||!r.geometry||r.base==='planned-color'&&!r.baseColor)||/上方由原结构或已批准完整带体量作回应|沿主体既定方向，以较低对比、较低密度或不同尺度响应/u.test(prompt)||execution.regions.length!==selected.length||call.fields.partGuideVersion!=='numbered-crops-v4134'||prompt.split('具体任务：用色=').length-1!==selected.length)issues.push(scenario.name+': numbered execution or magnified evidence missing');}
    if(scenario.options.originalPartMap?.version===2){const native=partMaskTransportMode(call.fields)==='native-edit-mask';if(!call.fields.partEditMask||call.outbound.has('mask')!==native||prompt.split(native?'PIXEL_PART_EDIT_MASK_V1':'PART_GUIDE_WITH_INDEPENDENT_ACTIONS_V1').length!==2)issues.push(scenario.name+': pixel selection/transport mode missing or inconsistent');}
    if(scenario.options.originalPartMap && !positions && (prompt.split('MANUAL_PARTS_V1').length!==2||!JSON.parse(call.fields.imageRoles).includes('TARGET_PART_MAP'))) issues.push(scenario.name+': missing unique part guide and execution binding');
    if (call.fields.clientBuild !== (current139?`V4.${scenario.options.numberedRevision}`:positions?'V4.138':manualFlow?'V4.137':'V4.125') || prompt.split('COMPONENT_ACTIONS_R4').length !== 2 || prompt.split(TONGUE_PROTECTION.extent).length !== 2 || !prompt.includes(TONGUE_PROTECTION.stop))
      issues.push(`${scenario.name} #${index + 1}: current tongue boundary missing, repeated or using an old request protocol`);
    if(scenario.name==='manual-inspiration-N094'&&(!prompt.startsWith('LOCKED_RULEBOOK R20')||!prompt.includes('手选参考=N094')
      ||/MANUAL_VISUAL_REFERENCE_V1|棕色UGG保留主体|绿色原标志/u.test(prompt)
      ||call.fields.referenceInputPolicy!=='relationship-only-v482'||call.fields.visualReferencePlan||JSON.parse(call.fields.imageRoles).includes('DESIGN_REFERENCE')))
      issues.push(scenario.name+': source inspiration missing or full-board/observation leaked into image request');
    if(scenario.name==='manual-reference-N087'){
      const reference=JSON.parse(call.fields.visualReferencePlan||'null');
      if(reference?.sourceId!=='N087'||reference?.selection!=='manual'||prompt.split('MANUAL_VISUAL_REFERENCE_V1').length!==2||!prompt.includes('LOCKED_RULEBOOK R19'))
        issues.push(scenario.name+': selected board, adaptation or lock not present');
    }
    if (call.fields.concreteSurfaceVersion !== 'concrete-v1') issues.push(scenario.name + ': missing concrete surface compiler');
    if(scenario.options.numberedRevision>=160){
      const regionTasks=JSON.parse(call.fields.partExecutionPlan||call.fields.positionExecutionPlan||'null')?.regions||[];
      if (!regionTasks.length || /^AREAS:|本稿必参与位置=/mu.test(prompt) ||
        !prompt.includes('鞋身逐区任务是范围与落色的唯一依据') ||
        regionTasks.some(r=>prompt.split('REGION_ACTION_V1 '+r.actionLayerId+'：').length!==2))
        issues.push(scenario.name+': broad authority reintroduced or scoped action missing');
      const graphic=regionTasks.find(r=>r.shape?.includes('黑色方块'));
      if (graphic?.base!=='planned-color'||graphic.baseColor!=='橙色'||!graphic.coverage.includes('填满本区真实相容面'))
        issues.push(scenario.name+': requested base and graphic disagree');
    }
    const card = call.fields.styleDirective || '';
    if(scenario.name==='current139-position-preserve'){
      const plan=JSON.parse(call.fields.positionExecutionPlan);
      if(plan.regions.some(r=>r.base!=='original'||r.baseColor||/完整填充底色|先完整填色/u.test(r.shape+r.coverage)))issues.push(scenario.name+': preserve-original conflicts with a full-base-fill task');
    }
    if(['current139-independent-note-colours','current153-independent-note-colours'].includes(scenario.name)){
      const parts=JSON.parse(call.fields.partExecutionPlan).regions;
      if(!parts[0]?.colors.some(c=>/蓝/u.test(c))||!parts[1]?.colors.some(c=>/橙/u.test(c))||!parts[0]?.shape.includes('蓝色蝴蝶')||!parts[1]?.shape.includes('橙色方块')||prompt.includes('全层是一套构图，主载体领读，连续区域从属。'))issues.push(scenario.name+': independent local shape/colours were overridden');
    }
    if (/前后接续|沿鞋长推进|同源方向|局部呼应/u.test(card)) issues.push(scenario.name + ': automatic generic direction survived in task card');
    const dna = call.fields.dna || '';
    const bindings = JSON.parse(call.fields.originalComponentPlan || '{}').bindings || [];
    const logoSelected = call.fields.logoTreatment !== 'original' && JSON.parse(call.fields.designSurfaceSelection || '[]').includes('logo');
    if (logoSelected && !bindings.some(binding => binding.target === 'logo-finish'))
      issues.push(`${scenario.name} #${index + 1}: selected Logo has no execution layer`);

    // Detail evidence legitimately references LOGO_TARGETS_V1 by name. Count
    // only an actual heading; two complete contracts must still fail.
    if (scenario.name === 'manual-logo-12-marks' && ((prompt.match(/(?:^|\n)LOGO_TARGETS_V1：/gu)||[]).length!==1 || JSON.parse(call.fields.originalLogoPlan||'{}').marks?.length!==12))
      issues.push(`${scenario.name} #${index+1}: missing or duplicated frozen annotation contract`);
    if (scenario.name.startsWith('structure-') && (card.split('STRUCTURE_GRAPHIC_V1').length-1!==1 || !card.includes('优先借真实覆条遮挡') || !prompt.includes('mesh, raised cage and gaps are NOT one canvas')))
      issues.push(`${scenario.name} #${index + 1}: missing structure-integrated placement or duplicated owner`);
    if (scenario.name.startsWith('comic-hand-drawn') && (!card.includes('大面积连续皮革／合成革') || !card.includes('不固定黑白黄')))
      issues.push(`${scenario.name} #${index + 1}: missing compiled comic treatment or material condition`);
    if (scenario.name.startsWith('flat-') && (!card.includes('GRAPHIC_COMPOSITION_V1') || !card.includes('周边绘制：')))
      issues.push(`${scenario.name} #${index + 1}: missing planned main graphic or dependent painted response`);
    for (const [label, token] of [
      ['task card', 'SHOE_HYPOTHESIS_V1'],
      ['master execution', 'MASTER DESIGN EXECUTION:'],
      ['physical boundary', 'SOURCE AND BUILD LOCKS:'],
      ...(scenario.options.numberedRevision>=160&&(call.fields.partExecutionPlan||call.fields.positionExecutionPlan)?[]:[['area map','\nAREAS:']]),
      ['Logo policy', '\nLOGO:'],
      ['lace action', '\nLACING ACTION:'],
      ['component ownership', 'ORIGINAL_COMPONENTS_V1'],
    ]) {
      if (prompt.split(token).length - 1 !== 1) issues.push(`${scenario.name} #${index + 1}: ${label} appears ${prompt.split(token).length - 1} times`);
    }
    if (prompt.includes('SHOE_PHOTO_FACTS_V1') || call.fields.shoeAnalysis || call.fields.analyzedCarriers)
      issues.push(`${scenario.name} #${index + 1}: new request unexpectedly depends on independent analysis`);
    if (/无法落实须明确未完成|标为未完成|注明缺项|flag the missing material\/process check/.test(prompt))
      issues.push(`${scenario.name} #${index + 1}: image-only request asks for an unrenderable written status`);
    if (scenario.name === 'D-new-holes' && (!prompt.includes('绝不在网布、针织') || !prompt.includes('逐孔确认孔下就是合格实体皮面')))
      issues.push(`${scenario.name} #${index + 1}: missing per-hole mesh/knit exclusion`);
    if (scenario.name === 'D-new-holes') {
      const blockedBody = new FormData();
      for (const [key, value] of Object.entries({ ...call.fields, laceMaterialSelections: JSON.stringify(['mesh', 'knit']), transport: 'prepare-direct', imageCount: String(call.files.length), relayBaseUrl: 'https://fixture.invalid/v1', relayApiKey: 'fixture', relayModel: 'fixture-model' }))
        blockedBody.append(key, String(value));
      for (const file of call.files) blockedBody.append('images', file);
      const blocked = await createRouteFixture().POST(new Request('https://site.invalid/api/design', { method: 'POST', body: blockedBody }));
      if (blocked.status !== 400 || !/禁止打孔/.test(String((await blocked.json()).error)))
        issues.push('D-new-holes: server accepted mesh/knit-only new holes');
    }
    if (scenario.name === 'composite-only-selected-upper' && (/中足只在获准局部低覆盖|仅点名局部形成主次/.test(card) || !prompt.includes('已选位置逐层核对')))
      issues.push(scenario.name + ': composite material was downgraded or lost its layered boundary');
    if (scenario.name === 'mesh-local' && (!prompt.includes('局部、低覆盖、透明或稀疏改色') || /Preserve original appearance on[^.]*open-mesh|成图第一眼必须看见真实获准实体面上的完整主色面/.test(prompt)))
      issues.push(scenario.name + ': local mesh treatment conflicts with preservation or broad-field instruction');
    if (prompt.split('MATERIAL_PERMISSIONS_V1').length !== 2 || card.includes('MATERIAL_PERMISSIONS_V1') || !call.fields.materialDirective)
      issues.push(scenario.name + ': frozen material contract missing or repeated');
    if (prompt.length > scenario.maxPrompt)
      issues.push(`${scenario.name} #${index + 1}: ${prompt.length} exceeds the reviewed ${scenario.maxPrompt}-character envelope`);
    rows.push({ scenario: scenario.name, index: index + 1, prompt: prompt.length, card: card.length, dna: dna.length, imageCount: call.files.length });
  }
}

const softUpper = await workflow({ count: 1, materials: ['mesh', 'knit'], surfaces: ['forefoot'], closureSystem: 'ordinary', requestedLaceTreatment: 'new-eyelets', automaticDesignMix: false });
if (softUpper.calls.length || !softUpper.messages.some(message => message.includes('禁止打孔')))
  issues.push('mesh/knit-only explicit new holes were sent to image generation');

const sizes = rows.map(row => row.prompt).sort((a, b) => a - b);
const viewRows = [];
for (const inner of ['none','end_wrap_only','mirror_outer']) for (const target of ['left_outer','left_inner','pair_heels','pair_45','pair_top']) {
  const result = await executeViewRequest({target,inner,fields:{protectedBoundaryVersion:'R4',designSurfaceSelection:JSON.stringify([...fullShoe.surfaces,'logo']),logoTreatment:'recolor'}});
  const prompt = result.prompt;
  for (const token of ['FIVE-VIEW TRANSFER CONTRACT','\nIMAGE ROLE MANIFEST','LACE STATE TRANSFER:','COMPONENT_ACTIONS_R4',TONGUE_PROTECTION.extent,'覆件派生：'])
    if (prompt.split(token).length !== 2) issues.push(`${target}/${inner}: repeated or missing ${token}`);
  if (/SHOE_PHOTO_FACTS_V1|MASTER DESIGN EXECUTION|SHOE_HYPOTHESIS|MATERIAL_PERMISSIONS|FINAL AND LAST INSTRUCTION|必须明确指出冲突并暂停/.test(prompt)) issues.push(`${target}/${inner}: conflicting generation or status instruction`);
  if (prompt.length > 14000) issues.push(`${target}/${inner}: ${prompt.length} exceeds 14000-character view envelope`);
  viewRows.push({target,inner,prompt:prompt.length,imageCount:result.files.length});
}
console.log(JSON.stringify({ samples: rows.length, min: sizes[0], median: sizes[Math.floor(sizes.length / 2)], max: sizes.at(-1), rows, viewSamples:viewRows.length, viewRows, issues }, null, 2));
if (issues.length) process.exitCode = 1;
