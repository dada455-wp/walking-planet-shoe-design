import type {DesignHypothesis,DesignLayer} from './design-hypothesis';
import {panelColorPlan,panelColorPlanPrompt} from './structural-panel-color.ts';
import {visualExecutionDetail,visualExecutionPrompt,type VisualExecutionDetail} from './visual-execution-detail.ts';
import {researchDna} from './research-dna.ts';
import {explicitLineMainRequest,lineDominantPlan} from './design-visual-strategy.ts';
import {intentExclusionCompatible,type IntentRegion} from './design-intent-contract.ts';
import {allowsBroadSurfaceDesign} from './surface-material-capability.ts';
import {synchronizeBodySurfaceExecution,selectedSurfaceExecutionIssues,compileSelectedSidewallExecution,selectedSidewallExecutionPrompt,isSelectedSidewallExecution,type SelectedSidewallExecution} from './selected-surface-participation.ts';
import {sourceContinuousAdaptation} from './continuous-surface-design.ts';
import type {ColorDna} from './color-dna';

export type WholeShoeDesignPlan={
 concreteSurface?:boolean;
 version:1;mode:'whole'|'local'|'explicit-line'|'limited';
 lead:string[];response:string[];untouched:string[];base:string;main:string;connection:string;negativeSpace:string;
 paletteRoles:{resources:string[];role:string;instruction:string}[];
 layerOrder:string[];review:'pending-image-review';
 visualDetail?:VisualExecutionDetail;
  sidewall?:SelectedSidewallExecution;
};
export function isWholeShoeDesignPlan(value:unknown):value is WholeShoeDesignPlan{
 if(!value||typeof value!=='object')return false;const p=value as Record<string,unknown>;
 return p.version===1&&['whole','local','explicit-line','limited'].includes(String(p.mode))
  &&['lead','response','untouched','layerOrder'].every(k=>Array.isArray(p[k])&&(p[k] as unknown[]).every(x=>typeof x==='string'))
  &&['base','main','connection','negativeSpace'].every(k=>typeof p[k]==='string')
  &&Array.isArray(p.paletteRoles)&&p.paletteRoles.every(r=>r&&typeof r==='object'&&Array.isArray(r.resources)&&r.resources.every((x:unknown)=>typeof x==='string')&&typeof r.role==='string'&&typeof r.instruction==='string')
  &&p.review==='pending-image-review'&&(p.sidewall===undefined||isSelectedSidewallExecution(p.sidewall));
}
const unique=(items:string[])=>[...new Set(items)];
const body=(layer:DesignLayer)=>layer.medium==='surface' && layer.resourceIds.some(id=>id.startsWith('region:'));
const labels:Record<string,string>={toe:'鞋头实体面',forefoot:'前掌',midfoot:'中足',quarter:'后腰',heel:'后跟',sidewall:'非接地侧墙'};
const names=(ids:string[])=>ids.map(id=>labels[id.replace('region:','')]||id).join('+')||'无';

/** Final creative owner, built once for new selections. Never runs for saved retries or views. */
export function compileWholeShoeDesign(h:DesignHypothesis,materials:readonly string[],color?:ColorDna,surfaceMaterials?:Record<string,readonly string[]>):DesignHypothesis{
 if(h.wholeShoePlan)return h;
 const contract=h.intentContract;
 const primary=h.layers?.find(layer=>body(layer)&&layer.role==='primary');
 if(!contract || !primary)return h; // Explicit closure/Logo-only work keeps its independent contract.
 const selectionIssues=selectedSurfaceExecutionIssues(h.layers||[],h.scope.surfaces,materials,surfaceMaterials);
 if(selectionIssues.length)throw new Error(selectionIssues.join('；'));
 const layers=h.layers!.map(layer=>({...layer,resourceIds:[...layer.resourceIds],dependsOn:[...layer.dependsOn]}));
 // The whole-shoe owner replaces body prose in the final prompt. Preserve the
 // reviewed source's distinct execution contract on its actual primary layer.
 const transfer=h.referenceTransfer;
 if(transfer&&h.bodyPlan&&(transfer.action!=='选中来源的完整主辅构图关系'||sourceContinuousAdaptation(transfer.sourceId,transfer.sha256)))
  layers.find(layer=>layer.id===primary.id)!.instruction+='；'+h.bodyPlan.instruction;
 if(h.scope.surfaces.includes('logo') && !h.scope.keepLogo && !layers.some(layer=>layer.resourceIds.includes('logo-action'))){
  layers.push({id:'logo-action',role:'support',medium:'surface',resourceIds:['logo-action'],dependsOn:['original'],formKey:'independent-action-state',craftKey:'authorized-independent-action',instruction:'按所选独立 Logo 动作执行可见变化。',conditional:true});
 }
 const lead=unique(layers.filter(layer=>body(layer)&&layer.role==='primary').flatMap(layer=>layer.resourceIds));
 const limited=primary.craftKey==='sparse-surface-trace'||primary.formKey==='material-limited-pattern';
 const mode:WholeShoeDesignPlan['mode']=explicitLineMainRequest(contract.raw) || h.openStylePlan && lineDominantPlan(h,h.selected.composition)?'explicit-line':contract.coverage==='local'?'local':limited?'limited':'whole';
 if(mode==='whole' && lineDominantPlan(h,h.selected.composition))throw new Error('整鞋主表达仍为轮廓线，须重选完整构图；尚未调用生图。');
 const row=researchDna.rows.find(row=>h.referenceProgram?.id.startsWith(`${row.reconstruction.methodId}-layout-`));
 const panelMap=panelColorPlan(h,color);
 const variant=row?.reconstruction.variants.find(v=>h.referenceProgram?.id.endsWith(`-${v.id}`));
 const visualDetail=visualExecutionDetail({...h,panelColorPlan:panelMap},primary,mode,row?.reconstruction.executionDetail,variant?.instruction);
 if(visualDetail){const owner=layers.find(l=>l.id===primary.id)!;owner.instruction+='；'+visualExecutionPrompt(visualDetail);}
 if(panelMap)layers.find(l=>l.id===primary.id)!.instruction+='；'+panelColorPlanPrompt(panelMap);
 const adapt=(text:string)=>contract.originalColorRole==='replace-selected'?text.replace(/原底色|原色/gu,'本稿基底色'):text;
 const paletteRelation=variant?adapt(variant.palette.instruction)+(contract.globalColors.onlyColors?'；所有色役只从用户指定色组内分明暗，不新增色相':''):'';
 if(row)for(const l of layers.filter(body))l.instruction=adapt(l.instruction);
 if(/(?:只用|仅用|只做)手绘/u.test(contract.globalPositiveText))for(const l of layers.filter(l=>l.craftKey==='repeat-pattern'))l.instruction+='；本层原创重复单元逐个手绘，尺度与疏密按已定构图';
 const mayReplace=(id:string)=>{
  const surface=id.replace('region:','');
  const scopes=contract.scopedDirectives.filter(d=>(d.scope.side==='any'||d.scope.side==='outer'||d.scope.side==='both')&&(d.scope.foot==='any'||d.scope.foot==='left'||d.scope.foot==='both')&&(!d.scope.regions.length||d.scope.regions.includes(surface as IntentRegion)||d.scope.regions.includes('upper')&&['forefoot','midfoot','quarter'].includes(surface)));
  return contract.originalColorRole!=='preserve' && !scopes.some(d=>d.originalColorRole==='preserve'||d.coverage==='local') && allowsBroadSurfaceDesign(surfaceMaterials?.[surface]||materials,surface);
 };
 // Repeated motifs/density need a real ground relationship, not just a small isolated ornament.
 // Color fields already own their ground; preserve-original, local, and explicit no-ground requests add no layer.
 const groundRegions=lead.filter(mayReplace);
 const groundAllowed=mode==='whole' && row && ['repeat','density-field'].includes(row.reconstruction.grammar)
  && groundRegions.length && contract.richness!=='quiet' && !/不要.{0,5}(?:底场|背景)|不(?:增加|添加|改|换).{0,5}(?:底色|背景)/u.test(h.intent)
  && !layers.some(layer=>/replacement-field|background-field/.test(layer.id));
 let addedGround=false;
 if(groundAllowed){
  const scope={side:'outer' as const,foot:'left' as const,regions:groundRegions.map(id=>id.replace('region:','') as IntentRegion)};
  const crafts=[{key:'precision-mask',text:'模板遮罩绘制完整色面'},{key:'opaque-brush-field',text:'手绘完整色面'}];
  const craft=crafts.find(c=>!(/(?:只用|仅用|只做)手绘/u.test(contract.globalPositiveText)&&c.key!=='opaque-brush-field')
   && !(c.key==='precision-mask'&&/(?:不要|不用|禁止).{0,5}(?:模板|遮罩)/u.test(contract.raw)) && intentExclusionCompatible(contract,c.text,scope));
  if(craft){
   const id='whole:ground';
   layers.push({id,role:'support',medium:'surface',resourceIds:groundRegions,dependsOn:['original'],formKey:'filled-color-field',craftKey:craft.key,conditional:true,
    instruction:`在${names(groundRegions)}用本稿基底色役组织有完整宽度的底场，服务上方${row.reconstruction.name}的聚散与负形；${paletteRelation||'主次以明暗和面积区分'}。底场在真实边界分段对位，原纹理可读；只有获准相容实体面执行。`});
   for(const layer of layers.filter(l=>body(l)&&l.role==='primary'))layer.dependsOn=unique([...layer.dependsOn,id]);
   addedGround=true;
  }
 }
 const response=unique(layers.filter(l=>body(l)&&l.role!=='primary').flatMap(l=>l.resourceIds)).filter(id=>!lead.includes(id));
 const execution=h.bodySurfaceExecution?synchronizeBodySurfaceExecution(h.bodySurfaceExecution,layers,h.scope.surfaces):undefined;
 const paintedBase=layers.filter(l=>/replacement-field|background-field|whole:ground/.test(l.id));
 const paletteRoles:WholeShoeDesignPlan['paletteRoles']=[
  {resources:paintedBase.length?unique(paintedBase.flatMap(l=>l.resourceIds)):lead,role:'基底',instruction:paintedBase.length?'采用本稿基底色役，按明确区域色覆盖；不另造色组':contract.originalColorRole==='replace-selected'?'按已执行换底层采用本稿色组，不要求露原色':'原色或既定主色面参与整体重量；留白指低信息区域，不指定白色'},
  {resources:lead,role:'主体',instruction:variant?`${adapt(variant.instruction)}；${paletteRelation}`:'主层已经确定的形态、面积及明暗关系决定焦点；色相由唯一配色合同决定'},
  ...(response.length?[{resources:response,role:'辅助',instruction:'沿主体既定方向，以较低对比、较低密度或不同尺度响应；区域指定色优先'}]:[]),
 ];
 const plan:WholeShoeDesignPlan={version:1,mode,lead,response,untouched:execution?.untouchedResourceIds||[],
  base:addedGround?'本稿底场先建立，再执行主体纹样/密度':'基底由现有色场或原鞋体量承担，不另强加背景层',
  main:(panelMap?panelMap.name:(row&&variant?`${row.reconstruction.name}：${adapt(variant.instruction)}`:h.referenceTransfer?.action||h.openStylePlan?.methodName||(limited?visualDetail?.layout:undefined)||h.firstRead))+(h.panelAccent?.overlay?`，完成改色后在该色面叠画${h.panelAccent.motif||h.panelAccent.name}`:''),
  connection:h.referenceTransfer?'区域关系按本稿来源主辅与实际执行层，不另套通用前后模板':h.bodyPlan?.direction||'相邻面共享主体方向，在实际接缝分别对位',
  negativeSpace:contract.originalColorRole==='replace-selected'?'在新基底色中安排低信息对照，不强制留下原色岛':'完整安静面或主形间空腔承担对照，不按每条接缝机械留边',paletteRoles,
  layerOrder:[],review:'pending-image-review',visualDetail,
  sidewall:compileSelectedSidewallExecution({...h,panelColorPlan:panelMap,layers},materials,color,surfaceMaterials)};
 // Actual dependencies define order. Do not serialize "main first" over a required background.
 const ordered:DesignLayer[]=[];const visiting=new Set<string>();const done=new Set<string>();
 const visit=(l:DesignLayer)=>{if(done.has(l.id))return;if(visiting.has(l.id))throw new Error('整鞋设计层存在循环依赖，尚未调用生图。');visiting.add(l.id);for(const id of l.dependsOn){const parent=layers.find(p=>p.id===id);if(!parent)throw new Error('整鞋设计层缺少依赖，尚未调用生图。');visit(parent);}visiting.delete(l.id);done.add(l.id);ordered.push(l);};
 layers.forEach(visit);plan.layerOrder=ordered.map(l=>l.id);
 const program=h.referenceProgram&&row?{...h.referenceProgram,density:{...h.referenceProgram.density,instruction:adapt(h.referenceProgram.density.instruction)},palette:{...h.referenceProgram.palette,spatialRoles:paletteRoles.map(p=>({region:names(p.resources),role:p.role,instruction:p.instruction})),instruction:'区域职责按整鞋计划；本稿唯一配色决定色相'}}:h.referenceProgram;
 const lace=h.lace?.treatment==='original'&&h.lace.need?{...h.lace,need:{...h.lace.need,basis:'no-addition-case' as const,permitsAdditionalEntity:false,evidence:'planning-only' as const,
  objective:'保持原鞋带与原闭合系统全部原样',bodyRelation:`鞋身由${names(lead)}承担已定主表达，不靠新增带体补足`,withoutAddition:'本稿不新增、不替换、不改色或重排原鞋带',acceptance:'原鞋带全部可见段、花色、端头、路径及原固定件沿用原图'}}:h.lace;
 const result={...h,panelColorPlan:panelMap,lace,layers:ordered,wholeShoePlan:plan,referenceProgram:program,bodySurfaceExecution:execution,executionPlan:undefined};
 const issues=validateWholeShoeDesign(result);if(issues.length)throw new Error(`${issues.join('；')}；尚未调用生图。`);
 return result;
}

/** Checks typed decisions, not unrestricted natural-language understanding or image quality. */
export function validateWholeShoeDesign(h:DesignHypothesis):string[]{
 const p=h.wholeShoePlan;if(!p)return [];
 const issues:string[]=[];const allowed=new Set(h.scope.surfaces.map(s=>`region:${s}`));
 if([...p.lead,...p.response,...p.untouched].some(r=>!allowed.has(r)))issues.push('整鞋构图超出已授权位置');
 if(p.lead.some(r=>p.response.includes(r)||p.untouched.includes(r))||p.response.some(r=>p.untouched.includes(r)))issues.push('同一位置被同时安排设计与保持原样');
 const order=new Map(p.layerOrder.map((id,i)=>[id,i]));
 if(p.layerOrder.length!==h.layers?.length||new Set(p.layerOrder).size!==p.layerOrder.length||h.layers?.some(l=>!order.has(l.id)))issues.push('施工顺序与实际图层不一致');
 for(const l of h.layers||[])if(l.dependsOn.some(id=>!order.has(id)||order.get(id)!>=order.get(l.id)!))issues.push('底场与主体的施工顺序相互牵制');
 const actual=unique((h.layers||[]).filter(l=>body(l)&&l.role==='primary').flatMap(l=>l.resourceIds));
 if(actual.length!==p.lead.length||actual.some(r=>!p.lead.includes(r)))issues.push('整鞋主场与实际主图层不一致');
 if(p.mode==='whole'&&lineDominantPlan(h,h.selected.composition))issues.push('整鞋主表达仍为描边');
 if(h.intentContract?.originalColorRole==='preserve'&&(h.layers||[]).some(l=>l.id==='whole:ground'))issues.push('新增底场违背保留原色要求');
 if(p.sidewall&&(!isSelectedSidewallExecution(p.sidewall)||!h.scope.surfaces.includes('sidewall')||!h.layers?.some(l=>l.id===p.sidewall!.layerId&&l.resourceIds.includes('region:sidewall'))))issues.push('中底侧墙具体执行安排与实际图层不一致');
 return unique(issues);
}

export function wholeShoeDesignPrompt(p:WholeShoeDesignPlan,numbered=false,scope?:{automatic:number[];suppressedMethods:ReadonlySet<string>}):string{
 if(scope){
  const common='联动组协调相容配色的主次和留白；独立区各自成构图；底色、形状、覆盖和工艺由各编号任务确定。';
  if(!scope.automatic.length)return 'WHOLE_SHOE_DESIGN_V1：'+common;
  const ids=scope.automatic.map(number=>'#'+number).join('/');
  const dependencies=p.layerOrder.filter(id=>!scope.suppressedMethods.has(id)).join('→');
  return `WHOLE_SHOE_DESIGN_V1：自动构图只用于编号${ids}；构图见执行层，依赖=${dependencies}。${common}`;
 }
 if(numbered)return `WHOLE_SHOE_DESIGN_V1：整体方法=${p.main}；依赖=${p.layerOrder.join('→')}。方法层提供图形与工艺语汇；实际落位、底色和覆盖由各编号任务分别确定，不再由鞋面／侧墙大类别分配。联动组协调配色职责，单独区自成构图，保护与材质交集不变。`;
 const scale=p.mode==='whole'?'保护边界限定载体，获准完整主形按既定尺度落实，不缩为描边或零散点缀':p.mode==='explicit-line'?'按明确选择的线画关系组织粗细、停顿与留白，不强加宽色场':'按已确定局部范围和材料覆盖执行，不扩大面积或涂实受限面';
 return `WHOLE_SHOE_DESIGN_V1：模式=${p.mode}；整体主表达=${p.main}；主场=${names(p.lead)}；辅助=${names(p.response)}。${p.base}。${p.concreteSurface?'':`联系=${p.connection}；`}安静对照=${p.negativeSpace}。色役落位=${p.paletteRoles.map(r=>`${r.role}@${names(r.resources)}：${r.instruction}`).join('；')}。依赖顺序=${p.layerOrder.join('→')}。具体形状与工艺执行各层；${scale}。${p.sidewall?'\n'+selectedSidewallExecutionPrompt(p.sidewall):''}`;
}
