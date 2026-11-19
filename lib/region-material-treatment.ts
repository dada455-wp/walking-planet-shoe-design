import type {resolveMaterialRegionIntent} from './region-design-intent.ts';

type RegionIntent = ReturnType<typeof resolveMaterialRegionIntent>;
type RegionMethod = {form:string;craft:string;layerId:string};

export function isSupersededMaterialMethod(execution:{materialTreatment?:true;regions:readonly {layerIds:readonly string[];namedTreatment?:true}[]}|undefined,layerId:string){
 if(!execution?.materialTreatment)return false;
 const bound=execution.regions.filter(region=>region.layerIds.includes(layerId));
 return bound.length>0&&bound.every(region=>region.namedTreatment);
}

const smallGraphic = /图案|图形|符号|星星|星形|皇冠|蝴蝶|叶形|花朵|花形|小花|小叶|爱心|几何|字形/u;
const treatments = [
 {key:'gradient',match:/渐变|过渡/u,appearance:'喷涂渐变',craft:'transparent-airbrush',form:'filled-color-field',shape:'按用色顺序落实渐变起色、过渡和终色，渐变贴合原曲面'},
 {key:'patina',match:/做旧|旧化|风化|干刷|磨蚀/u,appearance:'做旧',craft:'drybrush-patina',form:'surface-texture-field',shape:'沿原表面起伏安排干刷旧化和自然深浅，保留清楚的原纹理'},
 {key:'spray',match:/喷色|喷涂|喷漆|喷绘|薄喷/u,appearance:'喷色',craft:'transparent-airbrush',form:'filled-color-field',shape:'按本稿用色分层薄喷，使色面贴合现有曲面'},
 {key:'graphic',match:smallGraphic,appearance:'图案',craft:'precision-mask',form:'logo-symbol-focal',shape:'按本稿构图落实完整可辨的图案轮廓、尺度和留底'},
] as const;

export function materialRegionTask(method:RegionMethod, material:string, policy:RegionIntent, independent=false,preserveLimitedShape=false){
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
 if(material!=='rubber'&&material!=='foam')return;
 const explicit=phrases.find(text=>treatments.some(treatment=>treatment.match.test(text)));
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
 const materialFinish=material==='foam'?'使用相容柔性涂层，保留泡孔、压纹和弯折槽':'使用相容工艺，保留原浮雕、凹槽和厚度';
 const action=treatment?.shape||'按本稿既定色面或表面效果在真实片面落笔';
 const specified=explicit&&(treatment?.key==='graphic'||treatment?.key==='gradient')?`${explicit}。`:'';
 return {shape:`${independentText}${specified}${action}。${materialFinish}`,coverage,base:original?'original' as const:'planned-color' as const,form:treatment?.form||method.form,craft,appearance:(local?'局部':broad?'整区':'')+appearance,...(requested?{namedTreatment:true as const}:{})};
}
