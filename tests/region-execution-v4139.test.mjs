import test from 'node:test';
import assert from 'node:assert/strict';
import {compilePartExecution,compilePositionExecution,positionExecutionPrompt} from '../lib/concrete-surface-execution.ts';
import {parseRegionDesignIntent} from '../lib/region-design-intent.ts';
import {encodePartMask} from '../lib/part-mask.ts';

const sourceHash='a'.repeat(64);
const mask=(x0,x1)=>encodePartMask(Uint8Array.from({length:1200},(_,i)=>i%40>=x0&&i%40<x1&&Math.floor(i/40)>=4&&Math.floor(i/40)<24?1:0),40,30);
const part=(id,material='leather',note='',independent=false,x0=2,x1=18)=>({id,name:id,kind:'surface',surface:'midfoot',material,points:[],mask:mask(x0,x1),selected:true,confirmed:true,designMode:independent?'independent':'linked',designNote:note});
const map=parts=>({version:2,flow:'drawn-regions-v4127',sourceHash,width:40,height:30,viewId:'left_outer',parts});
const component=({form='repeated-pattern-field',craft='repeat-pattern',intent='',materials=['leather'],position=false,legacy=false}={})=>({
 version:1,evidence:'original-image-required',
 bindings:[{layerId:'main',target:'panel-surface',resourceIds:['region:midfoot']}],
 colorActions:{version:1,outside:'original-colors',evidence:'conditional-on-original',rows:[{resource:'region:midfoot',materials,colors:['鸢尾紫','酒红'],base:'planned-color'}]},
 partProtocol:position?(legacy?'position-materials-v4138':'position-materials-v4139'):(legacy?'material-regions-v4137':'material-regions-v4139'),
 partIntent:intent,partMethods:[{layerId:'main',role:'primary',form,craft,...(!legacy?{shape:'冻结的完整源主形与负形',coverage:'源主辅覆盖关系'}:{})}],
});
const selection={version:1,flow:'position-materials-v4138',sourceHash,rows:[{position:'upper',material:'leather'}]};

test('local note colours are parsed in the already-scoped field without treating poetic titles as colours',()=>{
 for(const [text,expected]of [['画一只蓝色蝴蝶','蓝色'],['橙色方块','橙色'],['本区蓝色','蓝色']])assert.deepEqual(parseRegionDesignIntent(text).requestedColors,[expected]);
 for(const text of ['白昼之外','黑暗机能','蓝牙科技'])assert.deepEqual(parseRegionDesignIntent(text).requestedColors,[]);
 assert.throws(()=>parseRegionDesignIntent('橙色方块','只用蓝色'),/限定色组冲突/);
 assert.deepEqual(parseRegionDesignIntent('不要蓝色，画橙色方块').requestedColors,['橙色']);
});
test('preserve original base by position cannot coexist with a whole-base-fill shape or coverage',()=>{
 const p=compilePositionExecution(selection,component({position:true,intent:'保留原鞋底色，增加蝴蝶图形'}));
 assert.equal(p.version,'position-materials-v4139');assert.equal(p.regions[0].base,'original');assert.equal(p.regions[0].baseColor,undefined);
 assert.doesNotMatch(p.regions[0].shape+p.regions[0].coverage,/完整填充底色|先完整填色/);
 assert.match(positionExecutionPrompt(p),/保留原底色/);
});
test('seven selected forms retain seven different region drawing mechanisms instead of one full-fill task',()=>{
 const forms=['logo-symbol-focal','repeated-pattern-field','end-to-end-dialogue','surface-texture-field','structure-color-hierarchy','existing-panel-color-map','filled-color-field'];
 const plans=forms.map(form=>compilePositionExecution(selection,component({position:true,form})).regions[0]);
 assert.equal(new Set(plans.map(p=>p.shape)).size,7);
 assert.ok(plans.every(p=>p.shape.includes('方法层main')));
 assert.equal(plans.find(p=>p.form==='repeated-pattern-field').base,'original');
 assert.equal(plans.find(p=>p.form==='filled-color-field').base,'planned-color');
 assert.ok(plans.every(p=>!p.coverage.includes('先完整填充底色')));
});
test('two same-position independent notes own their requested colours and complete local shapes',()=>{
 const p=compilePartExecution(map([part('blue','leather','画一只蓝色蝴蝶',true),part('orange','leather','橙色方块',true,22,38)]),component({form:'broad-brush-field',craft:'opaque-brush-field'}));
 assert.deepEqual(p.regions.map(r=>r.colors),[['蓝色'],['橙色']]);assert.deepEqual(p.regions.map(r=>r.group),['part:blue','part:orange']);
 assert.match(p.regions[0].shape,/蓝色蝴蝶/);assert.match(p.regions[1].shape,/橙色方块/);
 assert.ok(p.regions.every(r=>r.shape.includes('本区形状优先')));
});
test('material limits stay with the numbered region and never narrow adjacent solid paint',()=>{
 const p=compilePartExecution(map([part('mesh','mesh','',false),part('leather','leather','',false,22,38)]),component({form:'filled-color-field',materials:['mesh','leather']}));
 assert.equal(p.regions[0].base,'original');assert.match(p.regions[0].coverage,/低覆盖/);assert.equal(p.regions[0].craft,'sparse-surface-trace');
 assert.equal(p.regions[1].base,'planned-color');assert.doesNotMatch(p.regions[1].coverage,/低覆盖/);
 const independent=compilePartExecution(map([part('independent','leather','',true)]),component());assert.match(independent.regions[0].shape,/不继承其他区主图案/);
});
test('historical 137 and 138 replay retains its existing frozen geometry and full-fill semantics',()=>{
 const oldPosition=compilePositionExecution(selection,component({position:true,legacy:true,intent:'保留原鞋底色'}));
 assert.equal(oldPosition.version,'position-materials-v4138');assert.match(oldPosition.regions[0].shape,/完整填充底色/);
 const oldDrawn=compilePartExecution(map([part('legacy')]),component({legacy:true}));
 assert.equal(oldDrawn.version,'material-regions-v4137');assert.match(oldDrawn.regions[0].coverage,/先完整填充底色/);
});
