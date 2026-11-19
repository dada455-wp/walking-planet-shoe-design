import {supportingSymbolFamilies} from './design-supporting-symbols.ts';
import {existingIllustrationVocabulary} from './pixel-subject-plan.ts';
import {surfaceCraftLanguages,refineSurfaceCraft} from './surface-craft-language.ts';
import type {DesignHypothesis,DesignLayer} from './design-hypothesis';
import {isPanelColorProgram} from './structural-panel-color.ts';
import {allowsBroadSurfaceDesign} from './surface-material-capability.ts';
import {intentExclusionCompatible,type IntentRegion} from './design-intent-contract.ts';

export type PanelAccentPlan={version:1;kind:'symbol'|'graphic'|'patina'|'scuff';name:string;resourceId:string;resourceChoices?:string[];layerId:string;purpose:string;instruction:string;review:string[];motif?:string;shape?:string;sourceReviewIds?:string[];overlay?:{baseLayerIds:string[];placement:string;contrast:string}};
export function isPanelAccentPlan(v:unknown):v is PanelAccentPlan{
 if(!v||typeof v!=='object')return false;const p=v as PanelAccentPlan;
 return p.version===1&&['symbol','graphic','patina','scuff'].includes(p.kind)&&['name','resourceId','layerId','purpose','instruction'].every(k=>typeof p[k as keyof PanelAccentPlan]==='string')&&Array.isArray(p.review)&&p.review.every(s=>typeof s==='string')
  &&['motif','shape'].every(k=>p[k as 'motif'|'shape']===undefined||typeof p[k as 'motif'|'shape']==='string')&&(p.sourceReviewIds===undefined||Array.isArray(p.sourceReviewIds)&&p.sourceReviewIds.every(s=>typeof s==='string'))
  &&(p.resourceChoices===undefined||Array.isArray(p.resourceChoices)&&p.resourceChoices.length>0&&p.resourceChoices.every(s=>typeof s==='string'))
  &&(p.overlay===undefined||!!p.overlay&&Array.isArray(p.overlay.baseLayerIds)&&p.overlay.baseLayerIds.length>0&&p.overlay.baseLayerIds.every(s=>typeof s==='string')&&typeof p.overlay.placement==='string'&&typeof p.overlay.contrast==='string');
}
const options=[
 {kind:'graphic' as const,name:'原创非像素图形',craft:'opaque-brush-field',form:'supporting-mark',text:'手绘符号 图案 图形',purpose:'从已有图形构造词汇取一项，在完整色块内形成可辨局部形象'},
 {kind:'symbol' as const,name:'原创小符号',craft:'opaque-brush-field',form:'supporting-mark',text:'手绘符号 图案 图形',purpose:'在主辅色块交会旁留一个近看识别点'},
 {kind:'patina' as const,name:'局部层色做旧',craft:'drybrush-patina',form:'surface-texture-field',text:'手绘局部做旧 擦染 纹理',purpose:'用一处新旧对照衬托整片配色的干净体量'},
 {kind:'scuff' as const,name:'短促刮蹭笔痕',craft:'drybrush-patina',form:'surface-texture-field',text:'手绘局部做旧 刮蹭 划痕 纹理',purpose:'顺原片转折留下短促手作痕迹，回应鞋的走向'},
];
type Option=typeof options[number];
const safeIndex=(n:number,r:(n:number)=>number)=>Math.max(0,Math.min(n-1,Math.floor(r(n))||0));
const mentionsKind=(text:string,kind:Option['kind'])=>kind==='symbol'?/符号|惊喜点/u.test(text):kind==='graphic'?/图形|图画|插画/u.test(text):kind==='scuff'?/刮蹭|划痕|擦痕/u.test(text):/做旧|旧化|擦染/u.test(text);
const requestedKinds=(h:DesignHypothesis)=>{
 const t=[h.intentContract?.globalPositiveText,...h.intentContract?.scopedDirectives.map(d=>d.colors.positiveText)||[]].join('；');
 return options.filter(o=>mentionsKind(t,o.kind)).map(o=>o.kind);
};
function relevantNegatives(h:DesignHypothesis,resource:string){
 const c=h.intentContract;if(!c)return '';
 const region=resource.slice(7);
 return [...c.globalNegativeClauses,...c.scopedDirectives.filter(d=>['any','outer','both'].includes(d.scope.side)&&['any','left','both'].includes(d.scope.foot)&&(!d.scope.regions.length||d.scope.regions.includes(region as IntentRegion)||d.scope.regions.includes('upper')&&['forefoot','midfoot','quarter'].includes(region))).flatMap(d=>d.colors.negativeClauses)].join('；');
}
function choices(h:DesignHypothesis,materials:readonly string[]){
 if(h.wholeShoePlan||h.panelAccent||!h.intentContract||h.openStylePlan||/【资料DNA:|【开放方法:/u.test(h.intent))return [];
 // A color-led method can carry an overlay regardless of its catalog/source ID.
 // Existing figures and patterns already own their content, so do not double it.
 if(h.layers?.some(l=>l.medium==='surface'&&(l.supportingSymbol||l.illustratedSubject||['pixel-figure-grammar','logo-symbol-focal','repeated-pattern-field','tonal-shadow-pattern'].includes(l.formKey||''))))return [];
 const primary=h.layers?.find(l=>l.role==='primary'&&l.medium==='surface');
 if(!primary||!['existing-panel-color-map','filled-color-field','structure-color-hierarchy','panel-collage','end-to-end-dialogue'].includes(primary.formKey||''))return [];
 const c=h.intentContract;
 const positive=[c.globalPositiveText,...c.scopedDirectives.map(d=>d.colors.positiveText)].join('；');
 const explicit=requestedKinds(h);
 const globalNegative=c.globalNegativeClauses.join('；');
 if(/(?:只|仅)(?:做|要|改|用|保留).{0,6}(?:改色|配色|色块|纯色)|纯色面|无装饰/u.test(positive)
  ||/(?:不要|不加|不用|禁止).{0,6}(?:任何|所有|额外)?(?:装饰|点缀|点睛|细节)/u.test(globalNegative)
  )return [];
 // An explicit clean-surface request stays clean; ordinary color-only restrictions
 // still permit a mark in the same existing palette.
 // Texture exclusions do not silently ban a separate, legible symbol/figure.
 const painted=new Set((h.layers||[]).filter(l=>l.medium==='surface'&&l.craftKey!=='sparse-surface-trace').flatMap(l=>l.resourceIds));
 const mapped=h.panelColorPlan?.groups.flatMap(g=>g.resources)||[...painted];
 const preferred=['midfoot','quarter','forefoot','toe','heel','sidewall'].flatMap(region=>mapped.filter(id=>id==='region:'+region));
 const resources=[...new Set(preferred)].filter(id=>painted.has(id)&&h.scope.surfaces.some(s=>s===id.slice(7))&&allowsBroadSurfaceDesign(materials,id.slice(7)));
 return resources.flatMap(resource=>options.filter(option=>{
  if(explicit.length&&!explicit.includes(option.kind))return false;
  if(!explicit.length&&c.richness==='quiet'&&option.kind!=='symbol')return false;
  const region=resource.slice(7),scope={side:'outer' as const,foot:'left' as const,regions:[region as IntentRegion]};
  const requested=c.scopedDirectives.filter(d=>mentionsKind(d.colors.positiveText,option.kind)&&d.scope.regions.length);
  if(requested.length&&!requested.some(d=>['any','outer','both'].includes(d.scope.side)&&['any','left','both'].includes(d.scope.foot)&&(d.scope.regions.includes(region as IntentRegion)||d.scope.regions.includes('upper')&&['forefoot','midfoot','quarter'].includes(region))))return false;
  if(['symbol','graphic'].includes(option.kind)&&!requested.length&&region==='sidewall'&&resources.some(r=>r!=='region:sidewall'))return false;
  if(!intentExclusionCompatible(c,option.text,scope))return false;
  const neg=relevantNegatives(h,resource);
  if(['symbol','graphic'].includes(option.kind)&&/符号|图案|图形|手绘/u.test(neg))return false;
  if(!['symbol','graphic'].includes(option.kind)&&/做旧|旧化|擦染|刮蹭|划痕|擦痕|纹理|手绘/u.test(neg))return false;
  // Drybrush is a painted effect, never actual damage to thin film or fabric.
  if(!['symbol','graphic'].includes(option.kind)&&region!=='sidewall'&&!materials.some(m=>['leather','synthetic'].includes(m)))return false;
  return true;
 }).map(option=>({resource,option,primary})));
}
function addAccent(h:DesignHypothesis,choice:ReturnType<typeof choices>[number],randomIndex:(n:number)=>number,theme='',alternatives:ReturnType<typeof choices>=[]):DesignHypothesis{
 const {resource,option,primary}=choice;
 const visual=option.kind==='symbol'||option.kind==='graphic';
 const resourceChoices=[...new Set([resource,...alternatives.filter(c=>c.option.kind===option.kind).map(c=>c.resource)])];
 const negatives=resourceChoices.map(r=>relevantNegatives(h,r)).join('；');
 const allSymbols=supportingSymbolFamilies.filter(f=>f.key!=='word').flatMap(f=>f.motifs.flatMap((motif,i)=>f.key==='badge'&&i===0||[motif,...motif.match(/星|笑脸|爱心|箭头|花|十字|交叉|徽记/gu)||[]].some(word=>negatives.includes(word))?[]:[{family:f.key,motif,shape:f.shape[i],purpose:f.purpose,sources:[...f.source],matches:f.match.test(theme)}]));
 const matching=allSymbols.filter(s=>s.matches),symbolPool=matching.length?matching:allSymbols;
 if(option.kind==='symbol'&&!symbolPool.length)return h;
 const symbol=symbolPool[safeIndex(symbolPool.length,randomIndex)];
 const figures=existingIllustrationVocabulary(theme,negatives).filter(s=>!negatives.includes(s.motif));
 if(option.kind==='graphic'&&!figures.length)return h;
 const figure=figures[safeIndex(figures.length,randomIndex)];
 const craft=surfaceCraftLanguages.find(c=>c.key==='drybrush-patina')!;
 const worn=refineSurfaceCraft(craft,option.kind==='scuff'?'干刷':'干擦 褪色',randomIndex,true);
 const shape=option.kind==='symbol'?symbol.shape:option.kind==='graphic'?figure.silhouette:worn.instruction;
 const motif=option.kind==='symbol'?symbol.motif:option.kind==='graphic'?figure.motif:worn.name;
 const sources=option.kind==='symbol'?symbol.sources:option.kind==='graphic'?[figure.source]:['craft:drybrush-patina/'+worn.detailKey,'reference-ab-construction-craft-audit'];
 const action=option.kind==='symbol'?`辅助符号：${shape}，形成完整可辨轮廓与实面，不以擦痕或喷点替代符号`
  :option.kind==='graphic'?`原创非像素图形：${motif}；识别轮廓=${shape}；自然连续外轮廓与关键负形，按当前片面曲率与遮挡调整姿态，不为全身完整改鞋，不画贴纸底或悬浮阴影`
  :`局部效果采用既有工艺细分“${worn.name}”：${worn.instruction}`;
 const purpose=option.kind==='symbol'?symbol.purpose:option.purpose;
 const scale=option.kind==='symbol'?'约占所在可绘实体片8–15%':option.kind==='graphic'?'约占所在可绘实体片12–22%':'约占所在可绘实体片3–8%';
 const visibility=visual?'图形长边参考该片可见长度的25–40%，按比例调整而非压成细条，正常整鞋图能辨轮廓':'磨耗只在一处局部呈现，不将做旧记作符号或图形';
 const baseLayers=h.layers!.filter(l=>l.medium==='surface'&&l.resourceIds.some(r=>resourceChoices.includes(r)));
 const placement='逐鞋从绑定候选中只选一处已改色、最宽且连续的相容实体片叠画，不等待未涂色留白；宽后跟/包头也可优于狭窄中腰。顺本鞋曲率落位，避让原标、片边、车线和孔口；不在每个候选上重复';
 const contrast=visual?'从本稿已有色组取区别于承载底色的明暗或色相作为图形色，允许借用其他裁片已用色；区域明确指定色优先，同色限制下用获准明暗区分；不画同色隐形暗花，不新增色种':'沿用本稿色组，用一处可辨深浅变化表示颜料磨耗';
 const instruction=`PANEL_ACCENT_V1：${action}。叠画顺序=${baseLayers.map(l=>l.id).join('+')}完整改色完成后→本层；落位候选=${resourceChoices.join('/')}，${placement}。${purpose}；${scale}，${visibility}；完整配色仍为第一阅读。${contrast}；不改主色块边界。仅二维颜料，不磨坏/切破原材质、不新增结构。选中即须画出${visual?'，不能以纹理、微点或几根划线替代':''}；先在绑定候选内换宽面、姿态或特写，确无相容载体才原样待核对，不进入保护区。`;
 const id='panel:accent';
 const layer:DesignLayer={id,role:'discovery',medium:'surface',dependsOn:baseLayers.map(l=>l.id),resourceIds:resourceChoices,formKey:option.form,craftKey:option.craft,instruction,conditional:true};
 if(option.kind==='symbol')layer.supportingSymbol={family:symbol.family,motif:symbol.motif,sourceReviewIds:symbol.sources};
 const panelAccent:PanelAccentPlan={version:1,kind:option.kind,name:option.name+' · '+motif,motif,shape,sourceReviewIds:sources,resourceId:resource,resourceChoices,layerId:id,purpose,instruction,overlay:{baseLayerIds:baseLayers.map(l=>l.id),placement,contrast},review:['改色面上是否确实叠画了本稿指定形状，正常整鞋图能看清，而非同色隐形或只写说明？','候选只选一处实际宽面，远看仍先读完整配色，未在各片重复或铺满全鞋？']};
 const baseTask=(text:string)=>text.replace('平整完整色面本身就是成稿，不加装饰来证明完成。','本层负责完整改色，随后必须执行已选panel:accent叠画层，不能以纯色已完成而省略。');
 const layers=h.layers!.map(l=>l.id===primary.id?{...l,instruction:baseTask(l.instruction)}:l);
 return {...h,panelAccent,layers:[...layers,layer],executionPlan:undefined,
  referenceProgram:h.referenceProgram?{...h.referenceProgram,grammar:h.referenceProgram.grammar.map(g=>({...g,instruction:baseTask(g.instruction)})),density:{...h.referenceProgram.density,instruction:h.panelColorPlan?'完整色块与安静面仍为主；完成底色后执行本稿已选叠画层，不追加其他纹样或效果。':h.referenceProgram.density.instruction+'；保留已选主表达并执行一处叠画，不加其他装饰。'}}:undefined};
}
/** New selected proposals only. Schedule accents on compatible plans; preserve one clean panel
 * proposal whenever several are eligible. No extra model request is made. */
export function compilePanelAccentsBatch(hypotheses:readonly DesignHypothesis[],options:{materials:readonly string[];randomIndex:(n:number)=>number;themes?:readonly string[]}):DesignHypothesis[]{
 for(const h of hypotheses)if(!h.wholeShoePlan&&!h.panelAccent&&isPanelColorProgram(h.referenceProgram?.id)&&requestedKinds(h).length&&!choices(h,options.materials).length)
  throw new Error('指定点睛与当前部位、材质或禁用要求不相容；请核对小符号/做旧/刮蹭的要求，本次尚未调用生图。');
 const out=[...hypotheses];const eligible=out.flatMap((h,index)=>{const pool=choices(h,options.materials);return pool.length?[{index,pool}]:[];});
 if(!eligible.length)return out;
 const mandatory=eligible.filter(entry=>requestedKinds(out[entry.index]).length&&!/部分|个别|少数|偶尔|一些(?:设计|方案)/u.test(out[entry.index].intent));
 for(const entry of mandatory){out[entry.index]=addAccent(out[entry.index],entry.pool[safeIndex(entry.pool.length,options.randomIndex)],options.randomIndex,options.themes?.[entry.index],entry.pool);eligible.splice(eligible.indexOf(entry),1);}
 if(!eligible.length)return out;
 const quietOnly = eligible.every(entry => out[entry.index].intentContract?.richness === 'quiet');
 const accentShare = quietOnly ? 0.5 : 0.6;
 const count = eligible.length === 1
  ? (safeIndex(100, options.randomIndex) < accentShare * 100 ? 1 : 0)
  : Math.min(eligible.length - 1, Math.max(1, quietOnly
    ? Math.floor(eligible.length * accentShare)
    : Math.round(eligible.length * accentShare)));
 const usedKinds=new Set<string>();
 const visualKinds=new Set(['symbol','graphic']);
 for(let n=0;n<count;n++){
  const needVisual=n<Math.max(Math.min(count,2),Math.floor(count*.8));
  const visualEntries=needVisual?eligible.filter(e=>e.pool.some(c=>visualKinds.has(c.option.kind))):[];
  const entryPool=visualEntries.length?visualEntries:eligible;
  const entry=entryPool[safeIndex(entryPool.length,options.randomIndex)];eligible.splice(eligible.indexOf(entry),1);
  const visualPool=needVisual?entry.pool.filter(c=>visualKinds.has(c.option.kind)):[];
  const newVisual=visualPool.filter(c=>!usedKinds.has(c.option.kind));
  const unused=entry.pool.filter(c=>!usedKinds.has(c.option.kind)),pool=visualPool.length?visualPool:unused.length?unused:entry.pool;
  const selection=newVisual.length?newVisual:pool;
  const choice=selection[safeIndex(selection.length,options.randomIndex)];usedKinds.add(choice.option.kind);
  out[entry.index]=addAccent(out[entry.index],choice,options.randomIndex,options.themes?.[entry.index],entry.pool);
 }
 return out;
}
