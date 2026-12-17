import type {resolveMaterialRegionIntent} from './region-design-intent.ts';
import {intentScopeLabel,parseDesignIntentContract,type IntentScope} from './design-intent-contract.ts';
import {parseRegionDesignIntent} from './region-design-intent.ts';

type RegionIntent = ReturnType<typeof resolveMaterialRegionIntent>;
type RegionMethod = {form:string;craft:string;layerId:string};

export function isSupersededMaterialMethod(execution:{materialTreatment?:true;regions:readonly {layerIds:readonly string[];namedTreatment?:true}[]}|undefined,layerId:string){
 if(!execution?.materialTreatment)return false;
 const bound=execution.regions.filter(region=>region.layerIds.includes(layerId));
 return bound.length>0&&bound.every(region=>region.namedTreatment);
}

const smallGraphic = /图案|图形|符号|星星|星形|皇冠|蝴蝶|叶形|花朵|花形|小花|小叶|爱心|几何|字形/u;
const specifiedGraphic = /剪影|插画|卡通|圆形|圆点|方形|方块/u;
const retainedGraphic = /(?:保留|保持|沿用)(?:原鞋|原有|原本|现有|当前|旧|原)?的?(?:图案|图形|纹样|符号)/gu;
const drawsGraphic = (text:string) => {
 const action=text.replace(retainedGraphic,'');
 return smallGraphic.test(action)||specifiedGraphic.test(action);
};
export const REGION_GRAPHIC_TASK_REVISION = 154;

/** Match a full base-color instruction independently from its decorative motif. */
export function explicitRegionBaseColor(policy: RegionIntent, limited: boolean, name: string, colorBeforeBackground = false) {
 const colorStart=/^(?:深|浅|亮|暗|淡|暖|冷|鲜|偏)?(?:#[\da-f]{6}\b|[\p{Script=Han}]{1,8}?色)/iu;
 for(const text of [policy.requirement,policy.positionText,policy.globalText]){
  const colors = text.split(/[，,。；;\n]|(?=再画|再绘|并画|并绘|并加)/u).flatMap(clause=>{
   if(colorBeforeBackground){
    const background=clause.match(/(?:^|本区|此区|本片|整片|整个部件|采用|使用|设为|以)\s*((?:深|浅|亮|暗|淡|暖|冷|鲜)?[\p{Script=Han}]{1,6}?色|#[\da-f]{6})\s*(?:作为|做为|为|作|做|的)?\s*(?:背景|底色)/iu);
    if(background && !/(?:不|不要|禁止|避免|保留|保持|原有).{0,8}$/u.test(clause.slice(0,background.index)))
     return parseRegionDesignIntent('使用'+background[1]).requestedColors.slice(0,1);
   }
   const action=clause.match(/(?:整片|整面|整块|全片|全层|整个(?:区域|选区|部件)|(?:本区|原有)?底色)(?:\s|都|统一)*(?:(?:改色|改|涂|换|喷|刷|填)(?:为|成|至)?|替换为|更换为|重涂为|上色为|用|使用|采用|设置为|是|[:：])?\s*(.+)/u);
   if(!action||!colorStart.test(action[1])||/渐变|色序|过渡|做旧|纹样|色点/u.test(action[1]))return [];
   const candidates=parseRegionDesignIntent('使用'+action[1]).requestedColors;
   return candidates.length===1?candidates:[];
  });
  if(!colors.length)continue;
  if(limited)throw Error(name+'：该材质只允许小面积低覆盖，与整片改底色冲突，尚未调用生图。');
  if(policy.preserve||new Set(colors).size!==1)throw Error(name+'：保留原底色或多种底色与整片换底色冲突，请统一该区要求。');
  return colors[0];
 }
}

/** A comma-linked drawing action carries its preceding position, up to the next sentence. */
export function scopeGraphicContinuation(intent:string){
 let previous:IntentScope|undefined;
 return intent.split(/([，,。；;！!？?\n]+)/u).map((clause,index)=>{
  if(index%2){
   if(/[^，,]/u.test(clause))previous=undefined;
   return clause;
  }
  const end=parseDesignIntentContract(clause,true).scopedDirectives.findLast(d=>d.scope.regions.length);
  if(end){previous=end.scope;return clause;}
  if(previous&&/^\s*(?:(?:再|并|只|仅|也)\s*)?(?:画|绘|加|点缀)/u.test(clause)&&drawsGraphic(clause))
   return intentScopeLabel(previous)+clause.trimStart();
  previous=undefined;
  return clause;
 }).join('');
}
const treatments = [
 {key:'gradient',match:/渐变|过渡/u,appearance:'喷涂渐变',craft:'transparent-airbrush',form:'filled-color-field',shape:'按用色顺序落实渐变起色、过渡和终色，渐变贴合原曲面'},
 {key:'patina',match:/做旧|旧化|风化|干刷|磨蚀/u,appearance:'做旧',craft:'drybrush-patina',form:'surface-texture-field',shape:'沿原表面起伏安排干刷旧化和自然深浅，保留清楚的原纹理'},
 {key:'spray',match:/喷色|喷涂|喷漆|喷绘|薄喷/u,appearance:'喷色',craft:'transparent-airbrush',form:'filled-color-field',shape:'按本稿用色分层薄喷，使色面贴合现有曲面'},
 {key:'graphic',match:smallGraphic,appearance:'图案',craft:'precision-mask',form:'logo-symbol-focal',shape:'按本稿构图落实完整可辨的图案轮廓、尺度和留底'},
] as const;

/** A named graphic owns its region's form. Other numbered regions can keep the shared method. */
export function explicitRegionGraphicTask(material:string,policy:RegionIntent,independent:boolean){
 const requirement=[policy.requirement,policy.positionText,policy.globalText].find(drawsGraphic);
 if(!requirement)return;
 const limited=['suede','mesh','knit'].includes(material);
 const preserve=policy.preserve||!/(?:整片|整面|全片|整个(?:区域|选区)|全部(?:区域|选区)).{0,12}(?:改色|换色|重涂|填充底色)|(?:重涂|替换|更换|改掉).{0,6}底色/u.test(requirement);
 const materialDetail=material==='suede'?'保持原底色和绒毛':material==='mesh'||material==='knit'?'形内仍透底，保持网孔、纤维与织纹':material==='foam'?'保持泡孔、压纹和弯折槽':material==='rubber'?'保持原浮雕、凹槽和厚度':'保持原材质纹理、接缝和遮挡';
 const coverage=limited?'只在本区小面积低覆盖，原底占主导':policy.coverage==='local'?'只在本区指定局部落笔，其他部分保留原色':'按本区明确尺度和形状组织覆盖与留白，限于确认的真实部件';
 return {shape:`${independent?'本区独立安排。':''}${requirement}。在本区真实边界内绘制可辨的指定轮廓，${materialDetail}。`,
   coverage,base:limited||preserve?'original' as const:'planned-color' as const,form:limited?'material-limited-pattern':'logo-symbol-focal',
   craft:limited?'sparse-surface-trace':/手绘|手画|平涂/u.test(requirement)?'opaque-brush-field':'precision-mask',
   appearance:limited?'局部低覆盖小图案':'指定图案',namedTreatment:true as const};
}

export function materialRegionTask(method:RegionMethod, material:string, policy:RegionIntent, independent=false,preserveLimitedShape=false,explicitGraphics=false,allowNamedSolid=false){
 const graphicTask=explicitGraphics?explicitRegionGraphicTask(material,policy,independent):undefined;
 if(graphicTask)return graphicTask;
 const phrases=[policy.requirement,policy.positionText,policy.globalText].flatMap(text=>text.split(/[，,。；;\n]/u).map(value=>value.trim()).filter(Boolean));
 const local=policy.coverage==='local',broad=policy.coverage==='broad'||policy.coverage==='all-eligible';
 const independentText=independent?'本区独立安排。':'';
 if(material==='mesh'||material==='knit'){
  const explicit=phrases.find(text=>smallGraphic.test(text));
  const graphic=['小图案','小符号'].filter(label=>policy.allows(label)).join('或');
  if(preserveLimitedShape&&!explicit){
   const geometry=method.form==='local-open-shape'
    ? {form:method.form,appearance:'局部低覆盖／开口负形',shape:'用有清楚开口和内凹留底的一处透底色形组织局部，保留足够原底间隔'}
    : method.form==='localized-grain-cluster'
    ? {form:method.form,appearance:'局部低覆盖／疏密色簇',shape:'在小范围内组织一处聚集色簇并向周围疏开，分开的色点之间保持原底'}
    : graphic
    ? {form:'material-limited-pattern',appearance:'局部低覆盖／'+graphic,shape:'在小范围内绘制轮廓独立完整的原创'+graphic+'，形内透底'}
    : {form:'material-limited-pattern',appearance:'局部低覆盖／独立色岛',shape:'在小范围内绘制边缘清楚的透底色岛，保留周围大面积原底'};
   return {...geometry,shape:independentText+geometry.shape+'；保留原纤维、织纹与孔隙',coverage:'本区仅小面积低覆盖，原底、孔隙与织纹主导',base:'original' as const,craft:'sparse-surface-trace'};
  }
  const motif=Boolean(explicit)||Boolean(graphic)&&/symbol|pattern|figure|motif|illustration/u.test(method.form)&&method.form!=='material-limited-pattern';
  const shape=explicit?`${independentText}${explicit}。轮廓清楚，形内透底，保留原纤维和孔隙`:motif?`${independentText}按本稿构图绘制少量轮廓清楚的${graphic}，保留原纤维和孔隙`:`${independentText}按本稿构图组织局部透底色岛、稀疏色簇${graphic?'或少量可辨'+graphic:''}，保留原织纹`;
  return {shape,coverage:'本区仅小面积低覆盖，原底、孔隙与织纹主导',base:'original' as const,form:'material-limited-pattern',craft:'sparse-surface-trace',appearance:motif?'局部低覆盖'+(graphic||'图形'):'局部低覆盖',...(explicit?{namedTreatment:true as const}:{})};
 }
 const namedSolid=allowNamedSolid&&['leather','synthetic','woven','film'].includes(material);
 if(material!=='rubber'&&material!=='foam'&&!namedSolid)return;
 const explicit=phrases.find(text=>treatments.some(treatment=>treatment.match.test(text)));
 if(namedSolid&&!explicit)return;
 const planned=/gradient/u.test(method.form+' '+method.craft)?treatments[0]
  :method.craft==='drybrush-patina'?treatments[1]:method.craft==='transparent-airbrush'?treatments[2]
  :/symbol|pattern|figure|motif|illustration/u.test(method.form)?treatments[3]:undefined;
 const sprayAllowed=policy.allows('喷色、喷涂、喷漆、喷绘、薄喷');
 const allowed=(entry:typeof treatments[number])=>policy.allows(entry.appearance+' '+entry.shape)&&(entry.key!=='spray'||sprayAllowed);
 const requested=explicit?treatments.find(entry=>entry.match.test(explicit)):undefined;
 const treatment=requested||(planned&&allowed(planned)?planned:undefined);
 const brushedGradient=treatment?.key==='gradient'&&!sprayAllowed;
 const appearance=brushedGradient?'渐变':treatment?.appearance||'色面与表面效果';
 const craft=brushedGradient?'opaque-brush-field':treatment?.craft||(planned&&!allowed(planned)?'precision-mask':method.craft);
 const original=local||policy.preserve||treatment?.key==='graphic'||treatment?.key==='patina';
 const coverage=local?'只在本区要求的局部施工，其余保留原色':broad?'按明确要求在整个获准相容区域安排本工艺':`施工面积按本稿构图，范围限本区`;
 const materialFinish=material==='foam'?'使用相容柔性涂层，保留泡孔、压纹和弯折槽':material==='rubber'?'使用相容工艺，保留原浮雕、凹槽和厚度':material==='film'?'使用与本行覆件相容的工艺，保留原透明度、厚度、模压纹理和贴合结构':'使用与本行实际材质相容的工艺，保留原纹理、接缝和材料身份';
 const action=treatment?.shape||'按本稿既定色面或表面效果在真实片面落笔';
 const specified=explicit&&(namedSolid||treatment?.key==='graphic'||treatment?.key==='gradient')?`${explicit}。`:'';
 return {shape:`${independentText}${specified}${action}。${materialFinish}`,coverage,base:original?'original' as const:'planned-color' as const,form:treatment?.form||method.form,craft,appearance:(local?'局部':broad?'整区':'')+appearance,...(requested?{namedTreatment:true as const}:{})};
}
