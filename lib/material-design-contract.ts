import type {DesignHypothesis} from './design-hypothesis';
import type {ColorDna} from './color-dna';
import {parseDesignIntentContract} from './design-intent-contract.ts';

/** Frozen color operations on conditional carriers, never detected/separated panels. */
export type MaterialColorActions = {
  version:1;
  outside:'original-colors';
  evidence:'conditional-on-original';
  rows:{resource:string;materials:string[];base:'original'|'planned-color';colors:string[];
    effects:{layerId:string;form:string;craft:string}[]}[];
};
const bodyResource=/^region:(toe|forefoot|midfoot|quarter|heel)$/;
const materialIds=['mesh','knit','woven','synthetic','leather','suede','film','rubber','composite'];
const token=(v:unknown):v is string=>typeof v==='string'&&v.length>0&&v.length<=96&&!/[\r\n<>]/u.test(v);
const key=(v:unknown):v is string=>typeof v==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9:_-]{0,95}$/u.test(v);
const uniq=<T,>(a:readonly T[])=>[...new Set(a)];

/** Material permission never assigns a color: only final, bound surface layers do. */
export function compileMaterialColorActions(h:DesignHypothesis,materials:readonly string[],color?:ColorDna,surfaceMaterials?:Record<string,readonly string[]>):MaterialColorActions{
  const layers=(h.layers||[]).filter(l=>l.medium==='surface');
  const resources=uniq(layers.flatMap(l=>l.resourceIds).filter(r=>bodyResource.test(r)));
  const palette=uniq((color?.structuredColors?.length?color.structuredColors.map(c=>c.name):color?.colors.split(/[＋+、，,]/u)||[]).map(c=>c.trim()).filter(token));
  const rows=resources.map(resource=>{
    const chosen=uniq((surfaceMaterials?.[resource.slice(7)]||materials).filter(m=>materialIds.includes(m)));
    const owners=layers.filter(l=>l.resourceIds.includes(resource));
    const region=resource.slice(7);
    const matching=(h.intentContract?.scopedDirectives||[]).filter(d=>['any','outer','both'].includes(d.scope.side)&&['any','left','both'].includes(d.scope.foot)
      &&(!d.scope.regions.length||d.scope.regions.includes(region as typeof d.scope.regions[number])||d.scope.regions.includes('upper')&&['forefoot','midfoot','quarter'].includes(region)));
    const regional=uniq(matching.flatMap(d=>d.colors.requestedTokens));
    const group=h.panelColorPlan?.groups.find(g=>g.resources.includes(resource));
    const colors=regional.length?regional:h.panelColorPlan?.regionColors?.[resource]?[h.panelColorPlan.regionColors[resource]]:group?.color?[group.color]:palette;
    const preserve=h.intentContract?.originalColorRole==='preserve'||matching.some(d=>d.originalColorRole==='preserve'||d.coverage==='local')||h.wholeShoePlan?.mode==='local'||h.wholeShoePlan?.mode==='limited';
    const field=Boolean(group)||owners.some(l=>/replacement-field|background-field|whole:ground/u.test(l.id)||['filled-color-field','existing-panel-color-map','structure-color-hierarchy','panel-collage'].includes(l.formKey||''));
    const broad=chosen.some(m=>!['mesh','knit','suede'].includes(m));
    return {resource,materials:[...chosen],base:!preserve&&broad&&field&&colors.some(c=>!/^原/u.test(c))?'planned-color' as const:'original' as const,
      colors:uniq(colors),effects:owners.map(l=>({layerId:l.id,form:l.formKey||'',craft:l.craftKey||''}))};
  });
  const plan:MaterialColorActions={version:1,outside:'original-colors',evidence:'conditional-on-original',rows};
  if(validateMaterialColorActions(plan,layers.map(l=>({layerId:l.id,resourceIds:l.resourceIds})),materials).length)throw Error('本稿鞋身配色缺少明确颜色、表现或相容载体，尚未调用生图。');
  return plan;
}

export function validateMaterialColorActions(value:unknown,bindings:readonly {layerId:string;resourceIds:readonly string[]}[],materials?:readonly string[]):string[]{
  const error=['本稿部件颜色安排与实际设计层、材质或保留范围不一致，尚未调用生图。'];
  if(!value||typeof value!=='object'||Array.isArray(value))return error;
  const p=value as MaterialColorActions;
  if(Object.keys(p).sort().join()!=='evidence,outside,rows,version'||p.version!==1||p.outside!=='original-colors'||p.evidence!=='conditional-on-original'||!Array.isArray(p.rows)||p.rows.length>5)return error;
  const expected=uniq(bindings.flatMap(b=>b.resourceIds).filter(r=>bodyResource.test(r))),seen=new Set<string>();
  for(const r of p.rows){
    if(!r||Object.keys(r).sort().join()!=='base,colors,effects,materials,resource'||!bodyResource.test(r.resource)||seen.has(r.resource)||!expected.includes(r.resource)
      ||!['original','planned-color'].includes(r.base)||!Array.isArray(r.materials)||!r.materials.length||r.materials.length>materialIds.length||uniq(r.materials).length!==r.materials.length
      ||r.materials.some(m=>!materialIds.includes(m)||materials&&!materials.includes(m))||!Array.isArray(r.colors)||!r.colors.length||r.colors.length>8||!r.colors.every(token)
      ||!Array.isArray(r.effects)||!r.effects.length||r.effects.length>48)return error;
    if(r.base==='planned-color'&&r.colors.every(c=>/^原/u.test(c)))return error;
    const effects=new Set<string>();
    for(const e of r.effects){if(!e||Object.keys(e).sort().join()!=='craft,form,layerId'||!key(e.layerId)||!key(e.form)||!key(e.craft)||effects.has(e.layerId)
      ||!bindings.some(b=>b.layerId===e.layerId&&b.resourceIds.includes(r.resource)))return error;effects.add(e.layerId);}
    if(bindings.some(b=>b.resourceIds.includes(r.resource)&&!effects.has(b.layerId)))return error;
    seen.add(r.resource);
  }
  return expected.some(r=>!seen.has(r))?error:[];
}

export function materialColorActionLines(plan:MaterialColorActions):string[]{
  const names:Record<string,string>={toe:'鞋头',forefoot:'前掌',midfoot:'中腰',quarter:'后腰',heel:'独立后跟'};
  const materials:Record<string,string>={leather:'皮革',synthetic:'合成革',mesh:'网面（仅低覆盖）',knit:'针织（仅低覆盖）',woven:'闭合织物',suede:'绒面（仅低覆盖）',film:'塑料／TPU／薄膜',rubber:'非接地橡胶',composite:'组合材质（逐层核对）'};
  const forms:Record<string,string>={'filled-color-field':'完整色面','existing-panel-color-map':'原裁片配色','structure-color-hierarchy':'原覆件色面','panel-collage':'原裁片分区','repeated-pattern-field':'纹样','tonal-shadow-pattern':'暗纹','logo-symbol-focal':'图形','supporting-mark':'符号点睛','broad-brush-field':'笔势色面','surface-texture-field':'肌理','structural-contour-reading':'结构轮廓','pixel-figure-grammar':'既定像素图形'};
  return plan.rows.map(r=>`${names[r.resource.slice(7)]}：${r.base==='planned-color'?'本稿已安排底色／色面':'原底色保留，仅在既定图形／效果落笔处设计'}；用色=${r.colors.join('／')}；承接=${r.materials.map(m=>materials[m]).join('／')}；表现=${uniq(r.effects.map(e=>forms[e.form]||'本稿既定图形与工艺')).join('、')}`);
}
/** Serialized once by the component authority, not another palette/composition owner. */
export function materialColorActionsPrompt(plan:MaterialColorActions):string{
  const groups=new Map<string,string[]>();
  for(const r of plan.rows){const task=`${r.base==='planned-color'?'已安排底色／色面':'原底色保留，仅既定落笔处设计'}；色=${r.colors.join('/')}；材质许可=${r.materials.join('/')}；形态工艺按层${r.effects.map(e=>e.layerId).join('/')}`;groups.set(task,[...(groups.get(task)||[]),r.resource]);}
  return `COMPONENT_COLOR_ACTIONS_V1：${[...groups].map(([task,resources])=>resources.join('+')+'→'+task).join('；')||'无鞋身表面设计层'}。只在原图核实的已选相容层及既定落笔范围执行，勾选位置／材料不等于整片换底；未安排的裁片、同区域其他材料层及落笔范围外保持原鞋各自颜色，不统一调色、去饱和或随主题换色。原色标签参照原图实际颜色，不按黑／白等底色分类重涂。保留原底不撤销已安排局部图形，整片色面也不缩成描线；领口皮件仍保护，中底按独立任务。非部件分割或像素验收。`;
}

/** A frozen per-draft permission contract, not material recognition. */
export function materialDesignContract(entries: readonly { id: string; name: string }[],materialTreatments=false,scope:'selected'|'named-revision'='selected'): string {
  const ids = new Set(entries.map(entry => entry.id));
  const has = (...keys: string[]) => keys.some(key => ids.has(key));
  const names = (...keys: string[]) => entries.filter(entry => keys.includes(entry.id)).map(entry => entry.name).join('／');
  const rules = [
    'MATERIAL_PERMISSIONS_V1：材料许可与位置许可取交集，按原图逐层核对；多选表示同鞋可能存在多种材料，不把一种材料的限制套到其他层，也不把一种材料的权限扩到整鞋。材料选择不是识别、附着或耐折证明。未知、未选、不相容、不可涂反光面、高磨损或不适合弯折处保留原样；不以小孔判定皮革。',
    has('mesh', 'knit') ? `${names('mesh', 'knit')}：${materialTreatments?'开放网面／针织允许局部透明或稀疏改色、轮廓清楚的小图案或小符号；原底色、网孔和织纹主导；禁止整体换色、大面积渐变和填孔。':'开放网面／针织允许按设计局部、低覆盖、透明或稀疏改色，原底色、网孔、连续织纹、纤维和柔软感占主导；禁止整体换色、大面积渐变和密集填孔。'}` : '',
    has('woven') ? '闭合织物：可在实际完整裁片做相容色面、渐变或图形，保留织纹、纤维吸收和折痕。' : '',
    has('leather', 'synthetic') ? `${names('leather', 'synthetic')}：确认相容的实体面可局部或整片设计；原色保留／替换及覆盖由本稿决定，保留原皮纹、涂层、接缝和材质感。` : '',
    has('suede') ? '麂皮／反绒：不能大范围改色或整体换色；允许在已选区域增加与鞋型融合的小图案、小符号，完整轮廓可辨，小面积低覆盖，保留原底色和绒毛，不默认退为细线；实际效果需试样。' : '',
    has('film') ? '塑料／TPU／薄膜：已选且确认相容的实体覆件可局部或整片改色、渐变、图形，包括网面上的独立覆件；保留原透明度、厚度、纹理、开口及贴合结构，下方网面独立受限。' : '',
    has('rubber') ? `橡胶／硅胶：仅已选非接地覆件或侧墙可${materialTreatments?'整区或局部喷色、做旧、渐变、绘制图案':'按相容工艺设计'}，保留原质感、浮雕、凹槽、边缘与厚度，不改接地外底。` : '',
    has('foam') ? `EVA／PU泡棉：仅已选且确认的非接地中底侧墙可用相容柔性涂层${materialTreatments?'整区或局部喷色、做旧、渐变、绘制图案':'设计'}，保留泡孔、压纹、弯折槽和缓震结构；不把上方鞋面当泡棉。` : '',
    has('composite') ? '多材质组合：已选位置逐层核对；相容实体覆片用真实完整宽度承接色面、渐变或图形，不缩成描边；网面可适当局部低覆盖改色，不能整片换色，绒面受限，未知层原样；不借此标签开放中底或新增孔。' : '',
    '各许可同样适用于已选鞋头的真实相容层；设计留在该层边界内，不覆盖其他材料或保护部件。材质身份不变；表面光泽只按本稿相容工艺调整，不把金属漆观感画成新增金属件。具体生产仍须实物试样。',
  ];
  const known = new Set(['mesh', 'knit', 'woven', 'synthetic', 'leather', 'suede', 'film', 'rubber', 'foam', 'composite']);
  for (const entry of entries) if (!known.has(entry.id)) rules.push(`${entry.name}：没有已定义工艺许可，保持原样。`);
  const contract=rules.filter(Boolean).join('\n');
  if(scope==='selected')return contract;
  // Reuse the material owner's limits, without replaying initial selections or paint tasks.
  return contract.replace('MATERIAL_PERMISSIONS_V1：','REVISION_MATERIAL_PERMISSIONS_V1：')
    .replaceAll('已选','本次点名').replace('未知、未选、','未知、未点名、')
    .replace('材料选择不是识别、附着或耐折证明。','历史材料记录只作事实线索，不是整鞋材质识别或本次覆盖许可。')
    .replaceAll('本稿','本次点名修改');
}

export type RevisionMaterialFact={id:string;label:string;name:string;surface:string;material:string;selected:boolean;kind:string};
const revisionMaterialNames:Record<string,string>={mesh:'开放网面',knit:'针织',woven:'闭合织物',synthetic:'合成革',leather:'皮革',suede:'麂皮／反绒',film:'塑料／TPU／薄膜',rubber:'非接地橡胶',foam:'中底泡棉',composite:'组合材料'};
const revisionMaterialTerms:Record<string,RegExp>={suede:/麂皮|反绒|绒面|suede/iu,mesh:/网面|网布|网眼|mesh/iu,knit:/针织|飞织|knit/iu,film:/塑料|TPU|薄膜|覆膜/iu,leather:/(?<!合成|人造)皮革|真皮/iu,synthetic:/合成革|人造革|合成皮/iu,woven:/闭合织物|布面|帆布/u,rubber:/橡胶|硅胶/u,foam:/泡棉|EVA|PU泡/iu};
const lowCoverageMaterials=new Set(['mesh','knit','suede']);

/** Applies only to the named new edit; existing successful pixels are never recoloured by this contract. */
export function revisionMaterialPermissionsPrompt():string{
  return materialDesignContract(Object.entries(revisionMaterialNames).map(([id,name])=>({id,name})),true,'named-revision')+'\n点名恢复对应原鞋的实际原色或材质细节属于纠错，不是新增配色；仅该部位用对应原图复原，不借此恢复未点名区域或整鞋。';
}

/** Bounded explicit conflicts only. Ambiguous materials remain image-conditional, not guessed. */
export function revisionMaterialConflict(raw:string,facts:readonly RevisionMaterialFact[],useOuterFacts:boolean):string|undefined{
  for(const clause of raw.split(/[，,。；;！!？?\n]+/u)){
    const parsed=parseDesignIntentContract(clause,true);
    const positive=[parsed.globalPositiveText,...parsed.scopedDirectives.map(d=>d.colors.positiveText)].filter(Boolean).join('，');
    if(!positive||/(?:恢复|还原|改回|复原).{0,10}(?:原鞋|原色|原底)|(?:原鞋|原色|原底).{0,10}(?:恢复|还原|复原)/u.test(positive))continue;
    const changes=/改|换|变成|喷|涂|填|绘|画|做旧|渐变|覆盖|设计/iu.test(positive);
    if(!changes)continue;
    const explicit=Object.entries(revisionMaterialTerms).filter(([,re])=>re.test(positive)).map(([id])=>id);
    const named=useOuterFacts?facts.filter(f=>{
      const label=f.label.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
      return new RegExp(`(?:选区|区域|部件|第|#|＃)\\s*${label}(?![0-9A-Z])`,'iu').test(positive)||f.name.length>=2&&positive.includes(f.name);
    }):[];
    const mismatch=named.find(f=>f.material!=='unknown'&&explicit.length&&!explicit.includes(f.material));
    if(mismatch)return `返修部件 ${mismatch.label}「${mismatch.name}」已记录为${revisionMaterialNames[mismatch.material]||mismatch.material}，与本次点名材质不一致；请按本款原鞋确认，尚未调用图片服务。`;
    const broad=/(?:整片|整块|整面|整段|整体|全鞋|大面积|大范围|大片|全幅|满版|密集|填孔|涂满|涂实)/u.test(positive)||['broad','all-eligible'].includes(parsed.coverage)||parsed.scopedDirectives.some(d=>d.coverage==='broad'||d.coverage==='all-eligible');
    if(!broad)continue;
    const regions=parsed.scopedDirectives.flatMap(d=>d.scope.regions);
    const whole=/(?:全鞋|整鞋|所有区域|全部区域)/u.test(positive)||parsed.coverage==='all-eligible';
    const scoped=useOuterFacts&&!named.length&&!explicit.length?facts.filter(f=>whole||regions.includes(f.surface as typeof regions[number])||regions.includes('upper')&&['forefoot','midfoot','quarter'].includes(f.surface)||f.surface==='upper'&&regions.some(r=>['forefoot','midfoot','quarter'].includes(r))):[];
    const limited=[...explicit,...named.map(f=>f.material),...scoped.map(f=>f.material)].find(m=>lowCoverageMaterials.has(m));
    if(limited)return `本次点名返修涉及${revisionMaterialNames[limited]}，只允许小面积低覆盖、小图案或小符号，不能整片换色、大面积渐变或密集填满；未点名设计保持当前图，尚未调用图片服务。`;
  }
}
