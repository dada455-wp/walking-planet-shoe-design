import records from './reference-execution-v4123.json' with {type:'json'};
import type {DesignHypothesis} from './design-hypothesis';
import {visualExecutionPrompt} from './visual-execution-detail.ts';
import {PART_SURFACES,manualPartTasks,partPixelMask,partMaterialAction,selectedPartMask,manualPartMaterialScope,manualPartColorIntent,type ManualPartMap} from './manual-shoe-parts.ts';
import {parseDesignIntentContract,intentExclusionCompatible} from './design-intent-contract.ts';
import {maskArea,combinePartMasks,type PartMask} from './part-mask.ts';
import type {OriginalComponentPlan} from './original-component-plan.ts';
import {materialColorActionLines} from './material-design-contract.ts';
import {visualFormDnaLibrary} from './visual-form-dna.ts';
import {positionColorIntent,positionMaterialScope,type PositionSelection} from './position-design.ts';
import {parseRegionDesignIntent,resolveMaterialRegionIntent,REGION_MATERIAL_TREATMENT_REVISION} from './region-design-intent.ts';
import {explicitRegionBaseColor,isSupersededMaterialMethod,materialRegionTask,REGION_GRAPHIC_TASK_REVISION} from './region-material-treatment.ts';
import {semanticLayerExpression} from './design-asset-semantics.ts';
import {findTongueDesignConflict} from './protected-surface-policy.ts';
import {conflictsWithOriginalLogo} from './new-master-surface-policy.ts';
import {SINGLE_REGION_AUTHORITY_REVISION} from './design-request-revision.ts';

export const sourceExecutionRecords=records.rows;
export type PartExecutionPlan={version:'numbered-regions-v4134'|'numbered-actions-v4135'|'material-regions-v4137'|'position-materials-v4138'|'material-regions-v4139'|'position-materials-v4139'|'position-components-v4156';sourceHash:string;materialTreatment?:true;regions:{partId:string;number:number;colors:string[];layerIds:string[];actionLayerId?:string;appearance:string;coverage:string;review:'pending-image-review';name?:string;surfaceIds?:string[];material?:string;mode?:'linked'|'independent';group?:string;shape?:string;form?:string;craft?:string;base?:'original'|'planned-color'|'conditional';baseColor?:string;namedTreatment?:true;component?:string;label?:string;scopeHint?:string;requirement?:string;restrictions?:string[];geometry?:{width:number;height:number;area:number;aspect:number};}[]};
export type ConcreteSurfacePlan={version:1;regions?:ReturnType<typeof manualPartTasks>;partExecution?:PartExecutionPlan;review:'pending-image-review';sourceIds:string[];sourceBasis:string;layers:{layerId:string;carrier:string;shape:string;coverage:string;craft:string}[]};
/** V4.168: do not substitute a generic directional slogan for the actual layer. */
function concrete168(text:string){return text.replace(/前后体量形成有主次的同源关系/gu,'依本稿已定主形在获准部件内安排主体与留白').replace(/中段以原结构、留白或弱层次连接，不强画一根贯穿线/gu,'其余已选部件按各自颜色、形状和材质任务执行');}
export function bindRegionSubject168(h:DesignHypothesis,plan:PartExecutionPlan){
 const figure=(h.layers||[]).find(l=>l.medium==='surface'&&l.role==='primary'&&(l.illustratedSubject||l.pixelSubject));
 const subject=figure?.illustratedSubject||figure?.pixelSubject;
 if(!figure||!subject)return;
 const target=plan.regions.find(r=>r.layerIds.includes(figure.id)&&(!r.namedTreatment||Boolean(r.shape?.includes(subject.motif)))&&!['suede','mesh','knit'].includes(r.material||''));
 if(!target)throw Error('本稿主体图形没有已选且材质相容的承载区域，或与该区明确任务冲突；请调整选区或任务。尚未调用生图');
 const placement=target.geometry?(target.geometry.aspect>1.5?'此区横向较宽：主体横向安排在可绘面中心，保留外轮廓及周边缓冲':target.geometry.aspect<0.8?'此区纵向较高：主体纵向安排在可绘面中心，保留完整轮廓和边缘缓冲':'此区宽高接近：主体居于可绘面中心，留出完整轮廓与周边缓冲'):'以本区实际可绘面中心为候选落位，依真实宽高、遮挡和主体识别部位决定可辨尺度；不能确认边界时不扩至相邻部件';
 target.shape=`${target.namedTreatment?target.shape+'；':''}主体=${subject.motif}；外轮廓=${subject.silhouette}；内部结构=${subject.construction}。${placement}；不得进入未选区域或保护件。`;
}
function compileBoundSubject168(plan:PartExecutionPlan,component:OriginalComponentPlan,revision:number){
 if(revision<168)return plan;
 const method=component.partMethods?.find(m=>m.role==='primary'&&m.shape?.startsWith('SUBJECT168:'));
 if(!method)return plan;
 let subject:{motif:string;silhouette:string;construction:string};
 try{subject=JSON.parse(decodeURIComponent(method.shape!.slice(11)));}catch{throw Error('主体图形记录无效，尚未调用生图');}
 if(![subject.motif,subject.silhouette,subject.construction].every(x=>typeof x==='string'&&x.length>0&&x.length<500))throw Error('主体图形记录不完整，尚未调用生图');
 bindRegionSubject168({layers:[{id:method.layerId,medium:'surface',role:'primary',illustratedSubject:subject}]} as unknown as DesignHypothesis,plan);
 for(const region of plan.regions){if(region.layerIds.includes(method.layerId)&&['suede','mesh','knit'].includes(region.material||'')&&!region.namedTreatment){region.shape='保留原底与材料纹理，在本区按材质许可安排稀疏小型色点或细小色簇；不承载完整主体、不涂满孔隙或绒面';}}
 return plan;
}
/** Binds existing decisions to numbered pixels; does not choose another palette or method. */
export function compilePartExecution(map:ManualPartMap,component:OriginalComponentPlan,active=false,revision=139):PartExecutionPlan{
 if(component.partProtocol==='material-regions-v4139')return compileBoundSubject168(compileMaterialRegionExecution139(map,component,revision),component,revision);
 if(component.partProtocol==='material-regions-v4137')return compileMaterialRegionExecution(map,component);
 const names:Record<string,string>={'color-field':'完整宽色面',gradient:'宽形渐变',graphic:'既定图形轮廓／负形',texture:'既定肌理的完整色簇',line:'明确选用的线画',finish:'同色哑亮／深浅表面效果'};
 const pc=(a:number[])=>a.map(n=>Math.round(n*100)).join('–')+'%';
 return {version:active?'numbered-actions-v4135':'numbered-regions-v4134',sourceHash:map.sourceHash,regions:map.parts.flatMap((p,i)=>{
  if(p.kind!=='surface'||!p.selected||p.candidate)return [];
  const layerIds=component.bindings.filter(b=>b.target==='panel-surface'&&b.resourceIds.includes('region:'+p.surface)).map(b=>b.layerId);
  const wall=p.surface==='sidewall'?component.sidewall:undefined,row=component.colorActions?.rows.find(r=>r.resource==='region:'+p.surface);
  if(!layerIds.length||p.surface==='sidewall'&&!wall||p.surface!=='sidewall'&&!row)throw Error(p.name+'缺少逐区具体执行，尚未调用生图');
  const limited=['mesh','knit','suede'].includes(p.material);
  return [{partId:p.id,number:i+1,colors:[...(wall?.colors||row!.colors)],layerIds,...(active?{actionLayerId:layerIds[0]}:{}),
   appearance:wall?names[wall.effect]:materialColorActionLines({version:1,outside:'original-colors',evidence:'conditional-on-original',rows:[row!]})[0].split('；表现=')[1],
   coverage:wall?`${wall.placement==='front'?'前中段':wall.placement==='rear'?'中后段':wall.placement==='middle'?'中段偏置':'整段'}；长${pc(wall.length)}、高${pc(wall.height)}，只相对本编号可绘范围，不相对整只鞋底`:limited?'本编号内局部稀疏低覆盖，原底与孔隙／绒毛主导':row!.base==='planned-color'?'本编号内按已定色面和图形覆盖，其他编号不代替本区':'本编号原底保留，在本稿既定图形／效果落笔处形成可见变化',review:'pending-image-review' as const}];
 })};
}
/** Pixel dimensions describe this selection only, never a fixed paint percentage. */
function regionGeometry(map:ManualPartMap,p:ManualPartMap['parts'][number],effective:PartMask){
 const mask=combinePartMasks([partPixelMask(map,p),effective],'intersect'),w=mask.width;let at=0,x0=w,y0=mask.height,x1=0,y1=0;
 mask.runs.forEach((run,i)=>{if(i%2&&run){const a=at,b=at+run-1,ya=Math.floor(a/w),yb=Math.floor(b/w);x0=Math.min(x0,ya===yb?a%w:0);x1=Math.max(x1,ya===yb?b%w+1:w);y0=Math.min(y0,ya);y1=Math.max(y1,yb+1);}at+=run;});
 const width=x1-x0,height=y1-y0;if(width<=0||height<=0)throw Error(p.name+'没有有效设计面积');
 return {width,height,area:maskArea(mask),aspect:Math.round(width/height*100)/100};
}
/** One material/geometry/appearance decision per confirmed ID; coarse resources supply methods only. */
function compileMaterialRegionExecution(map:ManualPartMap,component:OriginalComponentPlan):PartExecutionPlan{
 const global=parseDesignIntentContract(component.partIntent||'');
 const effective=selectedPartMask(map);if(!effective)throw Error('本稿没有有效选区');
 const materialScope=manualPartMaterialScope(map)!;
 const policies=manualPartColorIntent(map,component.partIntent||'');
 return {version:'material-regions-v4137',sourceHash:map.sourceHash,regions:map.parts.flatMap((p,i)=>{
  if(p.kind!=='surface'||!p.selected||p.candidate)return [];
  const action=partMaterialAction(p),{local,preserve,broad,requested}=policies.find(r=>r.partId===p.id)!;
  const layerIds=component.bindings.filter(b=>b.target==='panel-surface'&&b.resourceIds.includes('region:'+p.surface)).map(b=>b.layerId);
  const methods=component.partMethods?.filter(m=>layerIds.includes(m.layerId))||[],method=methods.find(m=>m.role==='primary')||methods[0];
  if(!method)throw Error(`选区#${i+1} ${p.name}缺少实际形状工艺`);
  const row=component.colorActions?.rows.find(r=>r.resource==='region:'+p.surface),wall=p.surface==='sidewall'?component.sidewall:undefined;
  if(row&&JSON.stringify([...row.materials].sort())!==JSON.stringify(materialScope[p.surface].filter(m=>m!=='foam').sort()))throw Error(`选区#${i+1} ${p.name}的材质混入其他位置许可`);
  const palette=requested.length?requested:wall?.colors||row?.colors||[];
  if(!palette.length)throw Error(`选区#${i+1} ${p.name}缺少本稿用色`);
  const field=/filled-color-field|existing-panel-color-map|structure-color-hierarchy|panel-collage/u.test(method.form);
  const gradient=/gradient/u.test(method.craft+' '+(wall?.effect||''));
  const motif=/symbol|pattern|figure|motif|illustration/u.test(method.form)&&intentExclusionCompatible(global,'小图案／小符号',{side:'outer',foot:'left',regions:[p.surface as 'midfoot']});
  const shape=local?(p.material==='suede'?(motif?'保留原底色和绒毛，在本区增加适配鞋型的小图案／小符号；外轮廓完整可辨，小面积低覆盖，不沿边排细线':'保留原底色和绒毛，在本区组织有完整轮廓的小色岛或疏密色簇；小面积低覆盖，不把主形拉成细条'):'在本区独立组织有宽度的局部透底色岛、完整局部图形或疏密色簇，形内保留原材质；不拉成细条'):field&&!preserve?'以本区实际实体片外缘组织完整安静色面，孔洞和保护件原样；不另切斜条或飘带':gradient?'用本区完整宽高组织一处连续渐变，形状随真实部件轮廓，不缩为细长色带':/pattern|texture|grain|density/u.test(method.form)?'在本区完整轮廓内组织主体色簇、过渡与安静面，单元适配本区宽高，不横切成重复条带':'按本区宽高和遮挡重排方法中的完整主形与负形，不把宽区截成横向条片';
  const coverage=local?'仅本编号局部低覆盖；原底、孔隙或绒毛主导':preserve?'原底保留，完整图形／表面效果在本区形成可辨变化':'本编号相容实体面先完整填充底色；再组织主形、辅助与安静面，孔洞和保护位除外，不另套固定长高比例';
  const colors=!requested.length&&field&&!preserve?[palette[i%palette.length]]:[...palette];
  if(!intentExclusionCompatible(global,field?'完整色面':gradient?'渐变':method.form,{side:'outer',foot:'left',regions:[p.surface as 'midfoot']}))throw Error(`选区#${i+1} ${p.name}的表现与明确限制冲突`);
  return [{partId:p.id,number:i+1,colors,layerIds,actionLayerId:'part:'+p.id,appearance:(local?'局部低覆盖／':'')+(visualFormDnaLibrary.find(f=>f.key===method.form)?.name||method.form),coverage,shape,form:method.form,craft:action.capability==='limited'?'sparse-surface-trace':method.craft,base:preserve?'original' as const:'planned-color' as const,...(!preserve?{baseColor:requested.length?palette[0]:palette[i%palette.length]}:{}),material:p.material,mode:p.designMode||'linked',group:p.designMode==='independent'?'part:'+p.id:p.designGroup||'整体',geometry:regionGeometry(map,p,effective),review:'pending-image-review' as const}];
 })};
}
type RegionMethod=NonNullable<OriginalComponentPlan['partMethods']>[number];
/** Methods remain the sole source of the detailed composition. Region tasks
 * specify its actual application, not a second all-purpose full-fill template. */
const regionShapeActions:Record<string,string>={
 'existing-panel-color-map':'依真实片面建立完整主辅色面，保留接缝，不把每片平均分色',
 'filled-color-field':'组织有完整外缘的大中小色面与清楚负形，保持主色场重量',
 'structure-color-hierarchy':'以已有实体覆条和片面形成明暗、冷暖及面积层级，间隙成为原底缓冲',
 'panel-collage':'在原有片面内安排大小模块的咬合与错位，不造新片缝',
 'repeated-pattern-field':'用既定原创模块、尺度差和聚散组成有重心的纹样场，留出安静面',
 'pixel-figure-grammar':'保留既定主体姿态与关键特征，以统一阶梯轮廓适配本区遮挡',
 'logo-symbol-focal':'保留既定原创主图形的完整轮廓与内部负形，原标本体独立保留',
 'broad-brush-field':'保留主笔腹、起笔、收笔与宽窄级差，以完整笔块而非细线构成重心',
 'surface-texture-field':'落实既定密区、过渡区和干净对照，纹理单元适配本区尺度',
 'tonal-shadow-pattern':'以同色深浅及哑亮差组织可辨暗花，疏密服从本稿主形',
 'organic-network-field':'依既定主干、分支与汇聚关系组织网络，间距随本区曲率变化',
 'structural-contour-reading':'按真实体块转折安排断续长线与短笔组，保留不描线的安静面',
 'end-to-end-dialogue':'分别落实本区承担的前后端色面或图形职责，中间保留本稿既定缓冲',
 'material-limited-pattern':'以完整局部色岛、透底负形或疏密色簇表达，不涂平原材质',
};
function regionTask139(method:RegionMethod,options:{local:boolean;preserve:boolean;broad:boolean;replace:boolean;layered:boolean;material:string;requirement?:string;independent?:boolean}){
 const form=visualFormDnaLibrary.find(f=>f.key===method.form),name=form?.name||method.form;
 const field=/filled-color-field|existing-panel-color-map|structure-color-hierarchy|panel-collage/u.test(method.form);
 const gradient=/gradient/u.test(method.form+' '+method.craft);
 const motif=/symbol|pattern|figure|motif|illustration/u.test(method.form);
 const original=options.local||options.preserve||!field&&!gradient&&!options.broad&&!options.replace;
 const base=original?'original':options.layered?'conditional':'planned-color';
 const note=options.requirement?.trim()||'';
 const explicitShape=/蝴蝶|动物|植物|花朵|花卉|恐龙|图形|图案|符号|方块|方形|圆形|圆点|几何|星形|星星|爱心|字形|字母|文字|数字|插画|条纹|笔触|肌理/u.test(note);
 let action=regionShapeActions[method.form]||`落实${name}已冻结的主轮廓、内部负形与疏密`;
 if(options.preserve&&!options.local&&field)action='在原底上安排完整局部色面或负形，原底不整体重涂';
 if(options.local)action=options.material==='suede'&&motif?'在保留原底与绒毛的局部绘制完整可辨的小图案／小符号':'在保留原底和孔隙的局部安排完整透底色岛或疏密色簇';
 const shape=explicitShape
  ? `本区明确形状：${note}；轮廓、内部负形按本区真实长宽及遮挡组织；本区形状优先，方法层${method.layerId}仅提供相容笔法与质感`
  : `${options.independent?'本区独立安排，不继承其他区主图案；':''}${action}；详细构图取方法层${method.layerId}的已定形状，落位只在本区真实边界内`;
 const coverage=options.local?'仅本区小面积低覆盖，原底及孔隙／绒毛主导；本稿局部形状完整可辨'
  :options.preserve?'保留原底色，只在既定图形或效果落笔处形成可辨变化，不铺新的整区底色'
  :options.broad?'按明确整片要求在本区相容实体面完整填色，孔洞及保护件除外'
  :field?'在本区落实既定完整色面及负形；面积服从方法构图，不统一套整区满涂'
  :gradient?'按既定起点、过渡与收束落实渐变，保留方案指定的原色缓冲'
  :'覆盖、留白与密度执行本稿方法安排，不先统一重涂整区底色';
 return {shape,coverage,base:base as 'original'|'conditional'|'planned-color',form:method.form,craft:options.local?'sparse-surface-trace':method.craft,appearance:(options.local?'局部低覆盖／':'')+name};
}
function compileMaterialRegionExecution139(map:ManualPartMap,component:OriginalComponentPlan,revision:number):PartExecutionPlan{
 const global=parseDesignIntentContract(component.partIntent||''),effective=selectedPartMask(map);
 if(!effective)throw Error('本稿没有有效选区');
 const materialTreatments=revision>=REGION_MATERIAL_TREATMENT_REVISION;
 const scope=manualPartMaterialScope(map)!,policies=manualPartColorIntent(map,component.partIntent||'',revision);
 return {version:'material-regions-v4139',sourceHash:map.sourceHash,...(materialTreatments?{materialTreatment:true as const}:{}),regions:map.parts.flatMap((p,i)=>{
  if(p.kind!=='surface'||!p.selected||p.candidate)return [];
  const action=partMaterialAction(p),policy=policies.find(r=>r.partId===p.id)!;
  const local=parseRegionDesignIntent(p.designNote||'',component.partIntent||'',p.surface as 'midfoot');
  const layerIds=component.bindings.filter(b=>b.target==='panel-surface'&&b.resourceIds.includes('region:'+p.surface)).map(b=>b.layerId);
  const methods=component.partMethods?.filter(m=>layerIds.includes(m.layerId))||[],method=methods.find(m=>m.role==='primary')||methods[0];
  if(!method)throw Error(`选区#${i+1} ${p.name}缺少实际形状工艺`);
  const row=component.colorActions?.rows.find(r=>r.resource==='region:'+p.surface),wall=p.surface==='sidewall'?component.sidewall:undefined;
  if(row&&JSON.stringify([...row.materials].sort())!==JSON.stringify(scope[p.surface].filter(m=>m!=='foam').sort()))throw Error(`选区#${i+1} ${p.name}的材质混入其他位置许可`);
  const resolved=materialTreatments?resolveMaterialRegionIntent(component.partIntent||'',[p.surface],p.designNote):undefined;
  const requested=resolved?.requested.length?resolved.requested:local.requestedColors.length?local.requestedColors:policy.requested;
  const baseColor=revision>=SINGLE_REGION_AUTHORITY_REVISION&&resolved?explicitRegionBaseColor(resolved,action.capability==='limited',`选区#${i+1} ${p.name}`,revision>=166):undefined;
  const palette=baseColor?[...new Set([baseColor,...requested])]:requested.length?requested:wall?.colors||row?.colors||[];
  if(!palette.length)throw Error(`选区#${i+1} ${p.name}缺少本稿用色`);
   const explicit=resolved&&materialRegionTask(method,p.material,resolved,p.designMode==='independent',revision>=149,revision>=REGION_GRAPHIC_TASK_REVISION);
  const task=explicit||regionTask139(method,{local:policy.local,preserve:policy.preserve,broad:policy.broad,replace:global.originalColorRole==='replace-selected',layered:action.capability==='layered',material:p.material,requirement:p.designNote,independent:p.designMode==='independent'});
  const compatible=resolved&&explicit?resolved.allows(`${task.appearance} ${task.shape}`):intentExclusionCompatible(global,p.designNote||method.form,{side:'outer',foot:'left',regions:[p.surface as 'midfoot']});
  if(!compatible)throw Error(`选区#${i+1} ${p.name}的表现与明确限制冲突`);
  return [{partId:p.id,number:i+1,colors:[...palette],layerIds,actionLayerId:'part:'+p.id,...task,...(baseColor?fullRegionBaseAction(baseColor,task,explicit):task.base!=='original'?{baseColor:requested.length?palette[0]:palette[i%palette.length]}:{}),material:p.material,mode:p.designMode||'linked',group:p.designMode==='independent'?'part:'+p.id:p.designGroup||'整体',geometry:regionGeometry(map,p,effective),review:'pending-image-review' as const}];
 })};
}
function compilePositionExecution139(selection:PositionSelection,component:OriginalComponentPlan,revision:number):PartExecutionPlan{
 if(!selection.sourceHash)throw Error('按位置设计缺少对应原鞋');
 const intent=parseDesignIntentContract(component.partIntent||''),scope=positionMaterialScope(selection);
 return {version:'position-materials-v4139',sourceHash:selection.sourceHash,...(revision>=REGION_MATERIAL_TREATMENT_REVISION?{materialTreatment:true as const}:{}),regions:positionColorIntent(selection,component.partIntent||'').map(p=>{
  const layerIds=component.bindings.filter(b=>b.target==='panel-surface'&&b.resourceIds.some(r=>p.surfaces.includes(r.slice(7)))).map(b=>b.layerId);
  const methods=component.partMethods?.filter(m=>layerIds.includes(m.layerId))||[],method=methods.find(m=>m.role==='primary')||methods[0];
  if(!method)throw Error(p.name+'没有实际设计方法，尚未调用生图');
  const rows=component.colorActions?.rows.filter(r=>p.surfaces.includes(r.resource.slice(7)))||[];
  if(rows.some(r=>JSON.stringify([...r.materials].sort())!==JSON.stringify(scope[r.resource.slice(7)].filter(m=>m!=='foam').sort())))throw Error(p.name+'的材质混入其他位置许可');
  const resolved=revision>=REGION_MATERIAL_TREATMENT_REVISION?resolveMaterialRegionIntent(component.partIntent||'',p.surfaces):undefined;
  if(resolved&&p.capability==='limited'&&(['broad','all-eligible'].includes(resolved.coverage)||/涂实|密集|满版|填孔/u.test(resolved.positionText||resolved.globalText)))throw Error(p.name+'：该材质只允许小面积低覆盖，与整块填色要求冲突，尚未调用生图');
  const baseColor=revision>=SINGLE_REGION_AUTHORITY_REVISION&&resolved?explicitRegionBaseColor(resolved,p.capability==='limited',p.name,revision>=166):undefined;
  const palette=baseColor?[...new Set([baseColor,...(resolved?.requested.length?resolved.requested:p.requested)])]:resolved?.requested.length?resolved.requested:p.requested.length?p.requested:[...new Set((p.surfaces.includes('sidewall')?component.sidewall?.colors:rows.flatMap(r=>r.colors))||[])];
  if(!palette.length)throw Error(p.name+'没有本稿颜色任务，尚未调用生图');
   const explicit=resolved&&materialRegionTask(method,p.material,resolved,false,revision>=149,revision>=REGION_GRAPHIC_TASK_REVISION);
  const task=explicit||regionTask139(method,{local:p.local,preserve:p.preserve,broad:['broad','all-eligible'].includes(intent.coverage),replace:intent.originalColorRole==='replace-selected',layered:p.capability==='layered',material:p.material});
  if(resolved&&explicit&&!resolved.allows(`${task.appearance} ${task.shape}`))throw Error(p.name+'的表现与明确限制冲突');
  return {partId:p.partId,number:p.number,name:p.name,surfaceIds:p.surfaces,material:p.material,colors:palette,layerIds,actionLayerId:'position:'+p.partId,...task,...(baseColor?fullRegionBaseAction(baseColor,task,explicit):task.base!=='original'?{baseColor:palette[(p.number-1)%palette.length]}:{}),mode:'linked' as const,group:'整体',review:'pending-image-review' as const};
 })};
}
/** Photo-conditioned rows own their material and local intent, without fabricated pixel geometry. */
function compileSemanticPositionExecution156(selection:PositionSelection,component:OriginalComponentPlan,revision:number):PartExecutionPlan{
 if(selection.version!==2||revision<156||!selection.sourceHash)throw Error('语义子部件需要V4.156及对应原鞋的逐行选择');
 const scope=positionMaterialScope(selection);
 return {version:'position-components-v4156',sourceHash:selection.sourceHash,materialTreatment:true,regions:positionColorIntent(selection,component.partIntent||'').map(p=>{
  const layerIds=component.bindings.filter(b=>b.target==='panel-surface'&&b.resourceIds.some(r=>p.surfaces.includes(r.slice(7)))).map(b=>b.layerId);
  const methods=component.partMethods?.filter(m=>layerIds.includes(m.layerId))||[],method=methods.find(m=>m.role==='primary')||methods[0];
  if(!method)throw Error(p.name+'没有实际设计方法，尚未调用生图');
  const rows=component.colorActions?.rows.filter(r=>p.surfaces.includes(r.resource.slice(7)))||[];
  if(rows.some(r=>JSON.stringify([...r.materials].sort())!==JSON.stringify(scope[r.resource.slice(7)].filter(m=>m!=='foam').sort())))throw Error(p.name+'的规划材质与本鞋逐行选择不一致');
  const resolved=resolveMaterialRegionIntent(p.globalIntent,p.surfaces,p.requirement);
  if(findTongueDesignConflict(p.requirement,revision)||conflictsWithOriginalLogo(p.requirement,false))throw Error(p.name+'的要求涉及固定保护或独立Logo；鞋身子部件行不能扩大这些权限');
  const positiveRequirement=resolved.requirement||resolved.positionText||resolved.globalText;
  if(p.capability==='limited'&&(['broad','all-eligible'].includes(resolved.coverage)||/涂实|密集|满版|填孔|(?:整片|整面|全片|全层|全部|整个部件).{0,16}(?:填满|填色|涂满|换色|改色|喷色|喷涂|渐变)/u.test(positiveRequirement)))throw Error(p.name+'：本行材质只允许小面积低覆盖，与整块填色要求冲突，尚未调用生图');
  const baseColor=revision>=SINGLE_REGION_AUTHORITY_REVISION?explicitRegionBaseColor(resolved,p.capability==='limited',p.name,revision>=166):undefined;
  const palette=baseColor?[...new Set([baseColor,...(p.requested.length?p.requested:resolved.requested)])]:p.requested.length?p.requested:resolved.requested.length?resolved.requested:[...new Set((p.surfaces.includes('sidewall')?component.sidewall?.colors:rows.flatMap(r=>r.colors))||[])];
  if(!palette.length)throw Error(p.name+'没有本行颜色任务，尚未调用生图');
  const local=p.capability==='limited'||resolved.coverage==='local',preserve=local||resolved.preserve;
  const explicit=materialRegionTask(method,p.material,resolved,true,true,true,true);
  const task=explicit||regionTask139(method,{local,preserve,broad:['broad','all-eligible'].includes(resolved.coverage),replace:parseDesignIntentContract(p.globalIntent,true).originalColorRole==='replace-selected',layered:p.capability==='layered',material:p.material,requirement:p.requirement,independent:true});
  if(!resolved.allows(`${task.appearance} ${task.shape}`))throw Error(p.name+'的表现与本行明确限制冲突');
  const localContract=parseRegionDesignIntent(p.requirement,p.globalIntent,p.surfaces[0] as 'midfoot',true).contract;
  const restrictions=[...new Set([...localContract.globalNegativeClauses,...localContract.scopedDirectives.flatMap(d=>d.colors.negativeClauses)])];
  const scopeHint=p.label?`${p.scopeHint}；仅原鞋中“${p.label}”描述的可见部件`:p.scopeHint;
  return {partId:p.partId,number:p.number,name:p.name,surfaceIds:p.surfaces,component:p.component,label:p.label,scopeHint,requirement:p.requirement,...(restrictions.length?{restrictions}:{}),material:p.material,colors:[...palette],layerIds,actionLayerId:'position:'+p.partId,...task,...(baseColor?fullRegionBaseAction(baseColor,task,explicit):task.base!=='original'?{baseColor:p.requested.length||resolved.requested.length?palette[0]:palette[(p.number-1)%palette.length]}:{}),mode:'independent' as const,group:'position:'+p.partId,review:'pending-image-review' as const};
 })};
}

function fullRegionBaseAction(baseColor:string,task:{shape:string;craft:string},treatment:ReturnType<typeof materialRegionTask>){
 return {base:'planned-color' as const,baseColor,namedTreatment:true as const,
  coverage:'底色填满本区真实相容面；图案或工艺效果按本区指定尺度，保护件和其他材质除外',
  ...(!treatment?.namedTreatment?{shape:'沿本区真实边界完整换底色，保留纹理、接缝和遮挡',form:'filled-color-field',appearance:'整片底色',craft:'precision-mask'}:{shape:task.shape,craft:task.craft})};
}
/** Source observations remain saved; passive support cannot count as selected paint. */
export function activeSurfaceText(text:string){
 return text.replace(/上方由原结构或已批准完整带体量作回应；不要为平衡再创造第二个同尺寸侧墙故事。?/gu,'')
  .replace(/沿主体既定方向，以较低对比、较低密度或不同尺度响应；区域指定色优先/gu,'本区用已定色组形成可辨的绘画变化，主次通过本稿形状与面积组织；区域指定色优先')
  .replace(/沿主群组的同源疏密和尺度形成回应，不另加纹样/gu,'在本区实际绘制已选纹样／肌理的可辨色簇，不增加另一套纹样')
  .replace(/不另起色场/gu,'在本区落实已定色场').replace(/视觉重量退后/gu,'主次按本稿面积组织，本区变化仍须可辨');
}
export function numberedSurfaceTaskIssues(card:string,execution:PartExecutionPlan,methods?:OriginalComponentPlan['partMethods']){
 if(['material-regions-v4137','position-materials-v4138','material-regions-v4139','position-materials-v4139','position-components-v4156'].includes(execution.version)){
  const issues:string[]=[];
  if(card.includes('SIDEWALL_EXECUTION_V1'))issues.push('逐编号任务仍叠加旧侧墙固定比例');
  if(/上方由原结构或已批准完整带体量作回应|沿主体既定方向，以较低对比、较低密度或不同尺度响应/u.test(card))issues.push('旧消极模板与逐编号设计任务冲突');
  const expected=(id:string)=>isSupersededMaterialMethod(execution,id)?1:2;
  for(const id of new Set(execution.regions.flatMap(r=>r.layerIds)))if(card.split('REGION_METHOD_V1 '+id+'[').length!==expected(id))issues.push('编号设计方法缺失或重复：'+id);
  for(const m of methods||[])if(card.split(`REGION_METHOD_V1 ${m.layerId}[${m.form}/${m.craft}]：`).length!==expected(m.layerId))issues.push('编号方法的形状或工艺与保存来源不一致：'+m.layerId);
  return issues;
 }
 if(execution.version!=='numbered-actions-v4135')return [];
 const issues:string[]=[];
 if(/上方由原结构或已批准完整带体量作回应|沿主体既定方向，以较低对比、较低密度或不同尺度响应/u.test(card))issues.push('旧模板的保留结构／统一弱化要求与已选区域任务冲突');
 for(const id of new Set(execution.regions.map(r=>r.actionLayerId)))if(!id||card.split('ACTIVE_REGION_LAYER_V1 '+id+'：').length!==2)issues.push('选区的可见绘画动作缺失或重复：'+(id||'未知'));
 return issues;
}
/** Photo-conditioned positions are deliberately not represented as guessed masks or rectangles. */
export function compilePositionExecution(selection:PositionSelection,component:OriginalComponentPlan,revision=139):PartExecutionPlan{
 if(component.partProtocol==='position-components-v4156')return compileBoundSubject168(compileSemanticPositionExecution156(selection,component,revision),component,revision);
 if(selection.version===2)throw Error('语义子部件缺少独立执行合同，不能按旧位置稿重算');
 if(component.partProtocol==='position-materials-v4139')return compileBoundSubject168(compilePositionExecution139(selection,component,revision),component,revision);
 if(component.partProtocol!=='position-materials-v4138'||!selection.sourceHash)throw Error('按位置设计缺少对应的原鞋或方法合同');
 const intent=parseDesignIntentContract(component.partIntent||''),scope=positionMaterialScope(selection);
 return {version:'position-materials-v4138',sourceHash:selection.sourceHash,regions:positionColorIntent(selection,component.partIntent||'').map(p=>{
  const layerIds=component.bindings.filter(b=>b.target==='panel-surface'&&b.resourceIds.some(r=>p.surfaces.includes(r.slice(7)))).map(b=>b.layerId);
  const methods=component.partMethods?.filter(m=>layerIds.includes(m.layerId))||[],method=methods.find(m=>m.role==='primary')||methods[0];
  if(!method)throw Error(p.name+'没有实际设计方法，尚未调用生图');
  const rows=component.colorActions?.rows.filter(r=>p.surfaces.includes(r.resource.slice(7)))||[];
  if(rows.some(r=>JSON.stringify([...r.materials].sort())!==JSON.stringify(scope[r.resource.slice(7)].filter(m=>m!=='foam').sort())))throw Error(p.name+'的材质混入其他位置许可');
  const palette=p.requested.length?p.requested:[...new Set((p.surfaces.includes('sidewall')?component.sidewall?.colors:rows.flatMap(r=>r.colors))||[])];
  if(!palette.length)throw Error(p.name+'没有本稿颜色任务，尚未调用生图');
  const motif=/symbol|pattern|figure|motif|illustration/u.test(method.form)&&intentExclusionCompatible(intent,'小图案／小符号',{side:'outer',foot:'left',regions:p.surfaces as ['midfoot']});
  const shape=p.local?(p.material==='suede'&&motif?'在原鞋本位置可确认的绒面增加适配鞋型的小图案／小符号，轮廓完整可辨，保留原底与绒毛':'在原鞋本位置组织完整局部透底色岛或疏密色簇，保留原底与孔隙，不排细线'):'先按原图辨认本位置的实际部件，以其真实外缘完整填充底色，再将本稿主形与负形按本鞋结构重排；连续宽面整体组织，不新增裁片缝或切成重复斜条';
  const base=p.preserve?'original':p.capability==='layered'?'conditional':'planned-color';
  return {partId:p.partId,number:p.number,name:p.name,surfaceIds:p.surfaces,material:p.material,colors:palette,layerIds,actionLayerId:'position:'+p.partId,appearance:(p.local?'局部低覆盖／':'')+(visualFormDnaLibrary.find(f=>f.key===method.form)?.name||method.form),shape,form:method.form,craft:p.capability==='limited'?'sparse-surface-trace':method.craft,base,...(!p.preserve?{baseColor:palette[(p.number-1)%palette.length]}:{}),coverage:p.local?'仅本位置小面积低覆盖，原底及纤维／绒毛主导':p.preserve?'保留原底，在本位置落实完整局部形状与表面效果':p.capability==='layered'?'仅原图确认的相容实体层完整填色；网层局部低覆盖、未知层原样':'本位置相容实体面完整填充底色，孔洞及保护件除外',mode:'linked',group:'整体',review:'pending-image-review'};
 })};
}
export function positionExecutionPrompt(plan:PartExecutionPlan){
 if(plan.version==='position-components-v4156')return 'POSITION_COMPONENT_DESIGN_V1：以下编号是用户选择的语义子部件，不是检测结果或像素遮罩。在同次生图中依原鞋真实可见边界定位每行；同一位置内的覆件、露出织物和嵌片分别执行，未选层保留原鞋，不补画遮挡层或新造裁片。'+plan.regions.map(p=>`${p.name}（行${p.number}/${p.partId}；定位=${p.scopeHint||p.component}）：REGION_ACTION_V1 ${p.actionLayerId}：仅本行${p.material}；底色=${p.baseColor||'保留原色'}；用色=${p.colors.join('/')}；形状=${p.shape}；覆盖=${p.coverage}；工艺=${p.craft}${p.namedTreatment?'':`；方法层=${p.layerIds.join('/')}`}${p.restrictions?.length?'；本行限制='+p.restrictions.join('、'):''}。`).join('')+'各行颜色、图案和施工范围不互相继承；只处理原图可确认的相容部件。原标执行独立LOGO合同，固定保护与接地外底保留。成图仍待对照原鞋核对。';
 if(!['position-materials-v4138','position-materials-v4139'].includes(plan.version))throw Error('位置任务版本不匹配');
 return 'POSITION_DESIGN_V1：用户选择位置及材质，原鞋照片是结构和真实边界的唯一依据。位置名称不是精确遮罩；逐处辨认已选相容面，不把材料许可当成识别证明，不移动到未选位置或保护区。'+plan.regions.map(p=>`${p.name}：REGION_ACTION_V1 ${p.actionLayerId}：材质=${p.material}；底色=${p.baseColor||'保留原色'}；用色=${p.colors.join('/')}；形状=${p.shape}；覆盖=${p.coverage}；工艺=${p.craft}${p.namedTreatment?'':`；方法层=${p.layerIds.join('/')}`}。`).join('')+'每个所选位置均须落实，不能用另一位置已画来代替。未确认、实际不相容的层保持原样，不能编造部件；接地外底及全部固定保护不开放。成图仍待对照原鞋核对，不是自动验收。';
}
/** Remove generated generic direction clauses, not user intent, saved cards or lace topology. */
export function concreteSurfaceText(text:string){
 const unwanted=/前后接续|沿鞋长推进|同源方向|局部呼应|沿同源|相邻面共享主体方向|承接主笔势|承接原创主形的方向|沿主场已有色役|接续主场|按选中来源的方向关系|沿(?:本稿|主场|当前)?已有主势连接|同向承接|同一动势聚散|同源从属或保留对照|前后(?:以)?分段回应|低位色带沿侧墙延续/gu;
 return text.replace(unwanted,'').replace(/；{2,}/g,'；');
}
function neutralShape(text:string){return concreteSurfaceText(text).replace(/(?:浅|深|亮|暗|暖|冷|米|奶油|近)?(?:红|黄|蓝|绿|青|紫|粉|橙|棕|咖|灰|银(?!饰)|金(?!属))(?:色|黑|白|灰|蓝|绿|紫|红)?/gu,'本稿色').replace(/原白|白底|白色|原黑|黑底|黑色/gu,'基底色').replace(/本稿色(?:与|和|＋|、)?本稿色/gu,'本稿色组');}
export function sourceExecutionFor(id:string,sha256?:string){return sourceExecutionRecords.find(r=>r.sourceIds.includes(id)&&(!sha256||r.sha256===sha256));}
const readable=(resources:readonly string[],map?:ManualPartMap)=>resources.map(r=>{
 const surface=r.replace('region:','');const parts=map?.parts.filter(p=>p.kind==='surface'&&p.selected&&p.surface===surface);
 return parts?.length?parts.map(p=>p.name).join('／'):PART_SURFACES[surface as keyof typeof PART_SURFACES]||surface;
}).join('、');
const carrierReference=(resources:readonly string[],map?:ManualPartMap)=>map?.parts.length?'人工部件'+map.parts.map((p,i)=>p.kind==='surface'&&p.selected&&resources.includes('region:'+p.surface)?'#'+(i+1):'').filter(Boolean).join('/')+'（边界和名称见本稿部件查找图）':readable(resources);

/** Final replacement of automatic surface prose, compiled once for new drafts.
 * Source observations remain intact in the source registry and saved plan. */
export function compileConcreteSurfaceExecution(h:DesignHypothesis,map?:ManualPartMap,perMaterial=false,positions?:PositionSelection,revision=137,positionIntent?:string):DesignHypothesis{
 if(h.concreteSurfacePlan)return h;
 const source=h.referenceVariant?sourceExecutionFor(h.referenceVariant.sourceId,h.referenceVariant.sha256):undefined;
 const oldDetail=h.wholeShoePlan?.visualDetail;
 const primaryBefore=h.layers?.find(l=>l.medium==='surface'&&l.role==='primary');
 if(map&&positions)throw Error('圈选与按位置设计不能混作同一范围');
 // A source observation can fill a missing shape; it cannot replace an already
 // explicit panel plan, subject pose, or low-coverage material treatment.
 const sourceShape=source?.surfaceShape&&primaryBefore?.craftKey!=='sparse-surface-trace'&&(!oldDetail||oldDetail.geometry.startsWith('主轮廓、内部结构和端部执行'))?neutralShape(source.surfaceShape):undefined;
 const current=revision>=139;
 const libraryDetails=revision>=153?(h.layers||[]).filter(l=>l.medium==='surface'&&l.role==='primary').flatMap(l=>(h.semanticCues||[]).filter(c=>c.surfaceCompatibility).flatMap(c=>{
  const text=semanticLayerExpression(c,{compositionKey:h.selected.composition,formKey:l.formKey,craftKey:l.craftKey,medium:'surface',symbolMode:'none',maxChars:220}).replace('。只调节已选层；原落位、主形、色组和材质许可不变。','');
  return text?[{sourceId:c.source.id,name:c.source.name,layerId:l.id,text}]:[];
 })):[];
 if(positions?.version===2&&revision<156)throw Error('语义子部件需要V4.156，旧位置稿保持原协议');
 const component=perMaterial&&(map?.flow||positions)&&h.originalComponentPlan?{...h.originalComponentPlan,partProtocol:positions?(positions.version===2?'position-components-v4156' as const:current?'position-materials-v4139' as const:'position-materials-v4138' as const):(current?'material-regions-v4139' as const:'material-regions-v4137' as const),partIntent:positions?.version===2&&positionIntent!==undefined?positionIntent:h.intentContract?.raw||h.intent,partMethods:(h.layers||[]).filter(l=>l.medium==='surface'&&l.resourceIds.some(r=>r.startsWith('region:'))).map(l=>({layerId:l.id,role:l.role,form:l.formKey||'',craft:l.craftKey||'',...(current?{shape:l.role==='primary'&&(sourceShape||oldDetail?.geometry)?sourceShape||concreteSurfaceText(oldDetail!.geometry):visualFormDnaLibrary.find(f=>f.key===l.formKey)?.instruction||concreteSurfaceText(l.instruction),coverage:l.role==='primary'&&oldDetail?.coverage?concreteSurfaceText(oldDetail.coverage):'按已定主形、负形与本区材质安排，未落笔处保留原鞋'}:{})}))}:h.originalComponentPlan;
 if(revision>=153&&component?.partMethods)for(const method of component.partMethods){
  const details=libraryDetails.filter(detail=>detail.layerId===method.layerId);
  if(details.length)method.shape=(method.shape||method.form)+'；'+details.map(detail=>detail.text).join('；')+'本区既定工艺、局部覆盖和保留原底要求优先。';
 }
 if(revision>=168&&component?.partMethods){const primary=(h.layers||[]).find(l=>l.medium==='surface'&&l.role==='primary'&&(l.illustratedSubject||l.pixelSubject));const subject=primary?.illustratedSubject||primary?.pixelSubject;const method=component.partMethods.find(m=>m.layerId===primary?.id);if(subject&&method)method.shape='SUBJECT168:'+encodeURIComponent(JSON.stringify({motif:subject.motif,silhouette:subject.silhouette,construction:subject.construction}));}
 const active=Boolean(map?.flow||positions),numbered=positions&&component?compilePositionExecution(positions,component,revision):map?.flow&&component?compilePartExecution(map,component,true,revision):undefined;
 const layers=(h.layers||[]).map(l=>{
  if(l.medium!=='surface'||!l.resourceIds.some(r=>r.startsWith('region:')))return l;
  let instruction=l.instruction;
  if(oldDetail)instruction=instruction.replace('；'+visualExecutionPrompt(oldDetail),'');
  // Replace the old source narrative at its existing owner, not a second drawing brief.
  if(sourceShape&&l.role==='primary')instruction=instruction.replace(/；单源完整关系（来源观察，按当前载体重排）：[\s\S]*?不迁移未授权部位、品牌或实体动作。/u,'');
  instruction=concreteSurfaceText(instruction);
  if(revision>=168)instruction=concrete168(instruction);
  if(active)instruction=activeSurfaceText(instruction);
  const owned=numbered?.regions.filter(r=>r.actionLayerId===l.id)||[];
  if(owned.length){
   const form=visualFormDnaLibrary.find(f=>f.key===l.formKey);
   instruction=`ACTIVE_REGION_LAYER_V1 ${l.id}：编号${owned.map(r=>'#'+r.number).join('/')}实际绘制${form?.name||'本稿既定色面／图形／肌理'}；逐区材质、覆盖和局部要求独立；整鞋可辨；原结构或原色体量不得代替设计。；`+instruction.replace(/^[、，；与]+/u,'');
  }
  const carrier=carrierReference(l.resourceIds,map);
  if(!oldDetail&&sourceShape&&l.role==='primary')instruction+=`；CASE_SHAPE_V1 ${source!.sourceIds[0]}：${sourceShape}。承载部件=${carrier}；区域边界取目标原鞋，颜色只取本稿色组。`;
  return {...l,instruction};
 });
 const primary=layers.find(l=>l.medium==='surface'&&l.role==='primary');
 const plan:ConcreteSurfacePlan={version:1,...(map?{regions:manualPartTasks(h,map,revision)}:{}),review:'pending-image-review',sourceIds:source&&h.referenceVariant?[h.referenceVariant.sourceId]:[],sourceBasis:source?.surfaceShapeBasis||'selected-method-on-target',layers:layers.filter(l=>l.medium==='surface'&&l.resourceIds.some(r=>r.startsWith('region:'))).map(l=>({layerId:l.id,carrier:readable(l.resourceIds,map),shape:l.role==='primary'&&sourceShape?sourceShape:concreteSurfaceText(l.instruction),coverage:l.formKey==='existing-panel-color-map'?'对应获准实体部件整片着色；局部与保留原色要求优先':l.craftKey==='sparse-surface-trace'?'部件内局部低覆盖，原底与孔隙主导':h.wholeShoePlan?.visualDetail?.coverage||'按本层已定主形与实际部件重排，不以照片外接框冒充颜料覆盖',craft:l.craftKey||'未指定'}))};
 let whole=h.wholeShoePlan;
 if(whole){
  const detail=oldDetail?{...oldDetail,geometry:`${sourceShape||concreteSurfaceText(oldDetail.geometry)}。具体载体=${primary?carrierReference(primary.resourceIds,map):'本稿部件'}`,coverage:concreteSurfaceText(oldDetail.coverage),adaptation:concreteSurfaceText(oldDetail.adaptation),checks:oldDetail.checks.map(concreteSurfaceText)}:undefined;
  if(detail&&primary){const owner=layers.find(l=>l.id===primary.id)!;owner.instruction+='；'+(perMaterial?'方法形状='+detail.geometry+'；方法工艺='+detail.craft:visualExecutionPrompt(detail));}
  whole={...whole,concreteSurface:true,connection:'',paletteRoles:whole.paletteRoles.map(r=>({...r,instruction:active?activeSurfaceText(concreteSurfaceText(r.instruction)):concreteSurfaceText(r.instruction)})),visualDetail:detail};
 }
 const clean=(text:string)=>active?activeSurfaceText(concreteSurfaceText(text)):concreteSurfaceText(text);
 const program=h.referenceProgram?{...h.referenceProgram,density:{...h.referenceProgram.density,instruction:clean(h.referenceProgram.density.instruction)},palette:{...h.referenceProgram.palette,instruction:clean(h.referenceProgram.palette.instruction),spatialRoles:h.referenceProgram.palette.spatialRoles.map(r=>({...r,instruction:clean(r.instruction)}))}}:undefined;
 if(numbered)plan.partExecution=numbered;
 return {...h,...(revision>=153?{librarySurfaceApplications:libraryDetails.filter(detail=>numbered?numbered.regions.some(region=>!region.namedTreatment&&region.layerIds.includes(detail.layerId)):layers.some(layer=>layer.id===detail.layerId&&layer.instruction.includes(detail.text)))}:{}),originalComponentPlan:component,layers,referenceProgram:program,wholeShoePlan:whole,concreteSurfacePlan:plan,executionPlan:undefined,formalStrategy:revision>=168?concrete168(concreteSurfaceText(h.formalStrategy)):concreteSurfaceText(h.formalStrategy),supportRole:revision>=168?concrete168(concreteSurfaceText(h.supportRole)):concreteSurfaceText(h.supportRole)};
}
