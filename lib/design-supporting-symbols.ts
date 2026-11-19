import { surfaceMaterialCapability } from './surface-material-capability.ts';
import type { DesignLayer } from './design-hypothesis.ts';
import {intentExclusionCompatible,type DesignIntentContract,type IntentRegion} from './design-intent-contract.ts';

/** Relationships rechecked in A/B/C, not assets to paste or brand marks to copy.
 * Source paths, hashes, observations and limits: docs/supporting-symbols-v465.json. */
const families = [
  { key:'direction', match:/机能|工业|赛博|科技|运动|速度/u, source:['C26','A28'],
    purpose:'强调主色场的走向与收束', motifs:['短箭头','分段角标','定位十字'],
    shape:['短箭头指向主场收束端','两块错位折角构成小方向标','十字中心偏置一枚短刻度'] },
  { key:'badge', match:/复古|美式|学院|工装|高街/u, source:['B30','C19'],
    purpose:'为拼色或材质分区增加近看识别点', motifs:['编号圆章','缺口方章','双块徽记'],
    shape:['小圆章内绘装饰数字“07”，不表示年份或型号','缺口小方章内留一枚偏心实块','大小两块几何形组成一枚紧凑徽记'] },
  { key:'emotion', match:/甜美|甜酷|浪漫|快乐|多巴胺|童趣|涂鸦|二次元/u, source:['A19','A38','C31','C36'],
    purpose:'让主配色表达轻松的情绪', motifs:['小星芒','弯眼笑脸','偏心爱心'],
    shape:['长短不等的四角星芒','两弯眼和一短弧组成简洁笑脸','一大一小双瓣组成不对称心形'] },
  { key:'worn-mark', match:/做旧|废土|朋克|暗黑|硬核/u, source:['A12','A23','C31'],
    purpose:'用清楚的小记号对照做旧或粗笔质感', motifs:['交叉印记','断口小章','短笔徽记'],
    shape:['宽窄不等的交叉短印，作为绘画记号','边缘局部断开的紧凑方章','两枚短实笔形成紧凑抽象徽记'] },
  { key:'botanical', match:/繁花|森系|自然|田园|花卉/u, source:['C43'],
    purpose:'在简洁配色旁增加柔和的自然节奏', motifs:['小花印','花瓣小组'],
    shape:['疏瓣不对称小花印，不模仿品牌花纹','圆钝小花瓣围绕偏置花心组成紧凑小组'] },
  { key:'light', match:/梦幻|星空|幻彩|千禧/u, source:['B17','C36'],
    purpose:'在渐变色域的亮暗交界形成一个轻巧亮点', motifs:['微光星芒','偏心光点'],
    shape:['长短不等的小星芒，四周保留净空','一枚较亮圆点配一枚低对比短瓣，组成小光记'] },
  { key:'word', match:/快乐|自由|街头|运动|青春/u, source:['A14','B30','C19'],
    purpose:'以短字记呼应本稿态度', motifs:['短字记'],
    shape:['只绘短字“PLAY”，以朴素手写作小字记，不画长口号或品牌字样'] },
  { key:'geometry',match:/简约|法式|日系|哥特|国风|山系|户外|波西米亚|亚文化|丧系/u,source:['A28','B30','C19'],
    purpose:'在主形停顿处建立一枚清楚的原创识别点',motifs:['偏心断环','双块小印','圆点短弧'],
    shape:['一枚偏心开口圆环配一小实块','大小两块圆钝实形错位相扣','一枚实心圆点与一段短弧构成紧凑记号'] },
] as const;
/** Shared reviewed vocabulary. Callers must still enforce scope and material. */
export const supportingSymbolFamilies=families;

export type SupportingSymbolInput = {
  layers: readonly DesignLayer[]; authorizedSurfaces: readonly string[]; materials: readonly string[];
  compositionKey: string; styleEvidence: string; positiveIntent: string; forbiddenText: string;
  symbolMode: 'none' | 'optional' | 'required'; quiet: boolean; tonalPattern: boolean; onlyColors: boolean;
  allowedCrafts: readonly string[]; randomIndex: (length:number)=>number;
  intentContract?:DesignIntentContract;
};

/** Optional accents own one subordinate layer. Main motifs keep their own response
 * compiler; this cannot turn a clean composition into a second illustration. */
export function compileSupportingSymbol(input: SupportingSymbolInput): DesignLayer[] {
  const layers = input.layers.map(layer=>({...layer,resourceIds:[...layer.resourceIds],dependsOn:[...layer.dependsOn]}));
  if (input.symbolMode !== 'optional' || input.quiet || input.tonalPattern || layers.some(layer=>layer.supportingSymbol || layer.instruction.includes('辅助符号：'))) return layers;
  const primary=layers.find(layer=>layer.medium==='surface' && layer.role==='primary');
  if (!primary || /pixel|pattern|motif|network|contour/u.test(primary.formKey || '')
    || ['minimal-precision','material-finish-contrast','negative-space-cut'].includes(input.compositionKey)) return layers;
  // An existing concrete glyph/figure layer already fulfills this duty. Avoid a
  // second family, including when a reference's primary is abstractly named.
  if (layers.some(layer=>layer.medium==='surface' && layer.role!=='primary' && (/glyph|pixel|pattern|motif|original-figure/u.test(`${layer.id} ${layer.formKey}`)
    || /(?:符号|主体|图案)(?:为|采用|是)[\p{Script=Han}]{1,8}(?:剪影|图形|图案)/u.test(layer.instruction.split(/单源|来源|参考/u)[0])))) return layers;
  const craft=['line-illustration','precision-mask','opaque-brush-field'].find(key=>input.allowedCrafts.includes(key));
  if (!craft) return layers;
  const context=`${input.styleEvidence} ${input.positiveIntent}`;
  const negative=input.forbiddenText;
  const matching=families.flatMap(family=>family.match.test(context) ? family.motifs.flatMap((motif,index)=>{
    if ((family.key==='word' && /文字|字母|口号|字记/u.test(negative))
      || (family.key==='badge' && index===0 && /数字|编号|圆章/u.test(negative))
      || [motif,...motif.match(/星|笑脸|爱心|箭头|花|十字|交叉|徽记/gu)||[]].some(word=>negative.includes(word))) return [];
    return [{family,motif,shape:family.shape[index]}];
  }) : []);
  if (!matching.length) return layers;
  const existing=layers.find(layer=>layer.medium==='surface' && layer.role==='discovery');
  // Do not replace a source's specialised process or reassign its carriers.
  if (existing && !['line-illustration','precision-mask','opaque-brush-field'].includes(existing.craftKey || '')) return layers;
  // Only touch surfaces already in this design. A checkbox alone never creates
  // a new location; layered materials still need a real solid patch in the photo.
  const eligible=[...new Set((existing ? [existing] : layers.filter(layer=>layer.medium==='surface')).flatMap(layer=>layer.resourceIds))]
    .filter(id=>id.startsWith('region:') && input.authorizedSurfaces.includes(id.slice(7)) && ['solid','layered'].includes(surfaceMaterialCapability(input.materials,id.slice(7))) && (!input.intentContract || intentExclusionCompatible(input.intentContract,'手绘符号 图案 图形',{side:'outer',foot:'left',regions:[id.slice(7) as IntentRegion]})));
  if (!eligible.length) return layers;
  const secondary=eligible.filter(id=>!primary.resourceIds.includes(id));
  const carriers=[...new Set([...secondary,...eligible])].map(resource=>{
    const region=resource.slice(7),contract=input.intentContract;
    const localNegatives=contract?.scopedDirectives.filter(d=>['any','outer','both'].includes(d.scope.side)&&['any','left','both'].includes(d.scope.foot)&&(!d.scope.regions.length||d.scope.regions.includes(region as IntentRegion)||d.scope.regions.includes('upper')&&['forefoot','midfoot','quarter'].includes(region))).flatMap(d=>d.colors.negativeClauses).join('；')||'';
    const marks=matching.filter(mark=>![mark.motif,...mark.motif.match(/星|笑脸|爱心|箭头|花|十字|交叉|徽记|断环|光点|圆章/gu)||[]].some(term=>localNegatives.includes(term)) && (!contract || intentExclusionCompatible(contract,`${mark.motif} ${mark.shape}`,{side:'outer',foot:'left',regions:[region as IntentRegion]})));
    return {resource,marks};
  });
  const carrier=carriers.find(item=>item.marks.length);if(!carrier)return layers;
  const {resource,marks}=carrier;
  const graphicPrimary=primary.formKey==='logo-symbol-focal';
  const graphicMarks=graphicPrimary?marks.filter(m=>['direction','emotion','geometry','light'].includes(m.family.key)):[];
  const pool=graphicMarks.length?graphicMarks:marks;
  const selected=pool[input.randomIndex(pool.length)];
  const shape=selected.family.key==='word' && /自由/u.test(context)?selected.shape.replace('PLAY','FREE'):selected.shape;
  const supportingSymbol={family:selected.family.key,motif:selected.motif,sourceReviewIds:[...selected.family.source]};
  const regionLabels:Record<string,string>={toe:'鞋头',forefoot:'前掌',midfoot:'中腰',quarter:'后腰',heel:'独立后跟',sidewall:'非接地侧墙'};
  const instruction=`辅助符号：${shape}；${selected.family.purpose}。在${regionLabels[resource.slice(7)]}已绑定真实实体面选一处完整绘制，避让原标和原件；约占该可绘片${graphicPrimary?'4–8%':'8–15%'}，整鞋图可辨轮廓，明暗区别于底色，仍小于主场。${graphicPrimary?'围绕本稿原创图形的方向与情绪作同源回应，不另画第二个主角；':''}沿用本稿色组，直接绘制、不贴附、不另铺背景；按实际宽面调整姿态，不能退成微点、擦痕或填满留白。`;
  if (existing) {
    // Reuse a vague near-view note instead of appending a competing layer. Keep
    // its reference/color/placement instructions and its dependency graph.
    existing.instruction+=`；${instruction}`;
    existing.supportingSymbol=supportingSymbol;
  } else layers.push({id:'supporting-symbol',role:'discovery',medium:'surface',dependsOn:[primary.id],resourceIds:[resource],formKey:'supporting-mark',craftKey:craft,instruction,conditional:true,supportingSymbol});
  return layers;
}
