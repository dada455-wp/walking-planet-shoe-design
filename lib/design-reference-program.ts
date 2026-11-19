import { isComicLineExpressionRequested } from './comic-line-expression.ts';
import type { ColorRelationKey } from './color-dna';
import type { LaceTreatment } from './lace-design';

/** Transfer programs describe observed relationships, not reusable third-party artwork. */
export type ReferenceDesignProgram = {
  id: string;
  sourceKind?: 'reviewed-image' | 'historical-library' | 'target-structure';
  selectable?: boolean;
  capabilityStatus?: 'surface-supported' | 'conditional-physical' | 'unsupported-workflow';
  evidence?: { observed: string; interpretation: string; sourceRefs: { sourceId: string; canonicalImageId: string; sha256: string; libraryFileId: string }[]; notMarketProof: true };
  sourceIds: string[];
  sourceBindings?: {sourceId:string;canonicalImageId:string;mappingIndex:number;compatibleWithPrimaryRole?:boolean;compatibleAfterExplicitRoleOverrides?:boolean}[];
  variantSourceIds?: string[];
  mechanismKeys: string[];
  grammar: { id: string; optional?: boolean; requiredWhen?: string[]; key: string; role: 'primary' | 'support' | 'discovery' | 'retained-anchor'; dependsOn: string[]; instruction: string; carrierRoles?: ('upper'|'sidewall'|'front'|'rear'|'original-anchor'|'closure'|'main')[]; medium?: 'surface' | 'physical' | 'original'; supported?: boolean }[];
  palette: { relationKeys: ColorRelationKey[]; spatialRoles: { region: string; role: string; instruction: string }[]; instruction: string };
  coverage: { allowed: ('local' | 'broad' | 'all-eligible')[]; sourceObserved: string; baseRole: 'preserve' | 'replace' | 'flexible' };
  density: { kind: 'quiet' | 'rich' | 'flexible'; instruction: string };
  closure: { role: 'preserved' | 'support' | 'primary' | 'optional'; compatibleActions: LaceTreatment[]; instruction: string };
  carrierConditions: string[];
  sideRoles: { side: string; instruction: string; supported: boolean }[];
  unknowns: string[];
  exclusions: string[];
};

export type SourceRelationVariant = { sourceId:string;canonicalImageId:string;sha256:string;libraryFileId:string;programIds:string[]; programBindings?: {programId:string;roleOverrides?:Record<string,'primary'|'support'|'discovery'|'retained-anchor'>;closureRole?:'primary'|'support'|'preserved';closureActions?:LaceTreatment[];grammarOverrides?:Record<string,{key?:string;instruction?:string}>;additionalGrammar?:ReferenceDesignProgram['grammar'];evidence?:string}[]; observedFacets:Record<string,{source_evidence?:unknown}>; observedVariantFacts?:unknown;analystVariantRelations?:{structuredLayerNotes?:{hierarchy?:unknown;palette_roles?:unknown;formal_grammar?:unknown;composition?:unknown};verbatimLayerNotes?:unknown;transferRelation?:unknown}; sourceUnknowns?:unknown; sourceSpecificExclusions?:unknown; notCompleteCaseReproduction?:boolean };
type ReferenceLayer=ReferenceDesignProgram['grammar'][number];

/** A hand-selected image can keep a surface relationship even when a secondary
 * source carrier or physical layer has no corresponding target permission. */
export function adaptSelectedReferenceProgram(program:ReferenceDesignProgram,canPlace:(layer:ReferenceLayer)=>boolean,requiredKeys:readonly string[],allowPhysical:boolean):ReferenceDesignProgram{
  const keep=program.grammar.filter(layer=>layer.medium==='original' || layer.role==='primary' || requiredKeys.includes(layer.key)
    || (layer.medium==='physical'?allowPhysical:canPlace(layer)));
  const ids=new Set(keep.map(layer=>layer.id));
  return {...program,
    grammar:keep.map(layer=>({...layer,dependsOn:layer.dependsOn.filter(id=>ids.has(id))})),
    closure:allowPhysical?program.closure:{...program.closure,role:'preserved',compatibleActions:['original'],instruction:'原闭合系统保持，图片的实体附件只用于观察参考中的主次关系。'},
  };
}

export function sourceFacetText(value:unknown):string { if (value === null || value === undefined) return ''; if (typeof value === 'string') return value; if (Array.isArray(value)) return value.map(sourceFacetText).join('；'); if (typeof value === 'object') return Object.entries(value).map(([key,item])=>`${key}：${sourceFacetText(item)}`).join('；'); return typeof value === 'number' || typeof value === 'boolean' || typeof value === 'bigint' ? String(value) : ''; }

/** Only a reviewed focal role informs target ranking. Other mentioned parts
 * may be quiet space or responses and do not compete with the first read. */
export function reviewedReferenceFocalCarrier(source:SourceRelationVariant):'front'|'rear'|'sidewall'|undefined {
  const notes=source.analystVariantRelations?.structuredLayerNotes;
  const clauses=[notes?.hierarchy,notes?.palette_roles].map(sourceFacetText).join('；').split(/[，。；]/u);
  const positions=[
    ['front','前掌|鞋头|包头|前部|前端|前半|前区'],
    ['rear','后跟|后腰|后部|后端|后半|后区'],
    ['sidewall','侧墙|中底侧面|非接地中底'],
  ] as const;
  for(const clause of clauses){
    const matches=positions.filter(([,terms])=>new RegExp(
      `(?:${terms})[^：:]{0,14}(?:先读|领读|主焦点|(?:为|是)主[体色])|(?:主色|主形|主焦点|第一阅读|先读)[^：:]{0,10}(?:集中|位于|落在)(?:${terms})`,'u').test(clause));
    if(matches.length===1)return matches[0][0];
  }
}

/** Evidence confidence is audit metadata, not a new drawing instruction.
 * Preserve unknowns and every case-specific restriction without tail slicing. */
export function sourceVariantConstraints(variant: SourceRelationVariant): string {
  const unknowns = variant.sourceUnknowns;
  const unknownValues = unknowns && typeof unknowns === 'object' && !Array.isArray(unknowns)
    ? Object.entries(unknowns).flatMap(([key,value]) => key === 'evidence_confidence' && value && typeof value === 'object' && !Array.isArray(value)
      ? Object.entries(value).filter(([kind]) => !['confirmed','probable'].includes(kind)).map(([kind,item])=>kind==='unknown' ? item : {[kind]:item})
      : [['explicit_production_and_ip_unknowns','verbatim_notes'].includes(key) ? value : {[key]:value}]) : [unknowns];
  const constraints = variant.sourceSpecificExclusions;
  const values = constraints && typeof constraints === 'object' && !Array.isArray(constraints)
    ? Object.entries(constraints).map(([key,value])=>['case_specific','global'].includes(key) ? value : {[key]:value}) : [constraints];
  const compactGlobal = (text: string) => text
    .replace('No copying or derivation of protected logos, brand patterns, characters, lettering or complete third-party compositions.', '不复制或衍生受保护Logo、品牌纹样、角色、字样或第三方完整构图。')
    .replace('Visible treatments do not authorize expanding scope, changing structure, treating contact outsole, or assuming physical fixation and material safety.', '可见效果不授权扩大范围、改结构、处理接地外底或推定固定与材质安全。');
  const unique = (items: unknown[]) => [...new Set(items.map(sourceFacetText).map(compactGlobal).filter(Boolean))].join('；');
  const unknown = unique(unknownValues), exclusions = unique(values);
  return `单源变体=${variant.sourceId}/${variant.canonicalImageId}${unknown ? `；未知=${unknown}` : ''}${exclusions ? `；案例独立限制=${exclusions}` : ''}`;
}
export type GrammarCapability = { formKeys: string[]; craftKeys: string[] };

/** Keep lightweight line drawing explicit; the complete reference is color-led. */
export function wholeColorComicProgram(program: ReferenceDesignProgram, lineOnly = false): ReferenceDesignProgram {
  if(program.id !== 'comic-volume-render' || lineOnly) return program;
  return {...program,grammar:program.grammar.map(layer=>{
    if(layer.id==='base-field') return {...layer,role:'primary' as const,instruction:'在获准实体面形成完整漫画主色面；颜色、暗面与亮面共同说明整鞋体块，不把上色压成沿接缝的彩线。'};
    if(layer.id==='contour') return {...layer,role:'support' as const,instruction:'以有主次的深色轮廓收束既定色面，沿真实体块转折起止，不逐边平均描线。'};
    if(layer.key==='value-mass') return {...layer,optional:false,instruction:'用本稿色组较暗的硬边色面说明真实转折，与主色面形成统一光向，不伪造裁片或厚度。'};
    if(layer.key==='highlight') return {...layer,optional:false,instruction:'用本稿色组亮部在对应转折上形成少量清楚高光，与暗面共享光向；不是另加装饰线。'};
    return layer;
  })};
}

export const grammarFormKeys: Readonly<Record<string, readonly string[]>> = {
  contour: ['structural-contour-reading'],
  'value-mass': ['filled-color-field', 'structure-color-hierarchy'],
  highlight: ['structure-color-hierarchy'],
  pixel: ['pixel-figure-grammar'],
  field: ['filled-color-field', 'broad-brush-field', 'panel-collage','structure-color-hierarchy'],
  'repeat-density':['surface-texture-field','tonal-shadow-pattern'],
  'density-transition':['surface-texture-field','tonal-shadow-pattern'],
  glyph:['logo-symbol-focal','pixel-figure-grammar'],
  'scale-rhythm':['logo-symbol-focal','structural-contour-reading'],
  patina: ['surface-texture-field'],
  repeat: ['tonal-shadow-pattern', 'logo-symbol-focal'],
  organic: ['organic-network-field'],
  optical: ['filled-color-field', 'surface-texture-field'],
  'figure-ground': ['structure-color-hierarchy', 'panel-collage'],
  'original-figure': ['logo-symbol-focal'],
  'material-contrast': ['surface-texture-field', 'tonal-shadow-pattern'],
  'density-field': ['surface-texture-field', 'tonal-shadow-pattern'],
  'physical-closure': [],
};
export const grammarCraftKeys: Readonly<Record<string, readonly string[]>> = {
  contour: ['line-illustration'], 'value-mass': ['precision-mask', 'opaque-brush-field'],
  highlight: ['line-illustration', 'precision-mask'], pixel: ['line-illustration', 'precision-mask'],
  field: ['precision-mask', 'opaque-brush-field', 'transparent-airbrush'],
  patina: ['drybrush-patina'], repeat: ['repeat-pattern', 'tonal-finish'],
  organic: ['line-illustration'], optical: ['transparent-airbrush', 'tonal-finish'],
  'figure-ground': ['precision-mask','tonal-finish'], 'original-figure': ['line-illustration','opaque-brush-field'],
  'material-contrast': ['tonal-finish','metallic-drylayer','pearl-laser-depth'],
  'density-field': ['controlled-splatter','transparent-airbrush','repeat-pattern'],
  'repeat-density':['repeat-pattern','controlled-splatter','tonal-finish'], 'density-transition':['transparent-airbrush','controlled-splatter'], glyph:['line-illustration'], 'scale-rhythm':['line-illustration'],
  'physical-closure': [],
};

export function referenceProgramText(program: ReferenceDesignProgram,includePalette=true) {
  return [
    `参考关系=${program.id}；源=${program.sourceIds.join('/')}；证据=${program.sourceKind === 'target-structure' ? '当前原鞋结构配色提案，未自动分割' : program.sourceKind === 'historical-library' ? '历史设计库文字关系，本轮未复核原图' : '已复核来源图的分析关系'}。只迁移关系，为当前原鞋重新组织落位，不复刻图稿。`,
    ...(includePalette ? [`空间颜色职责=${program.palette.spatialRoles.map(item => `${item.region}/${item.role}：${item.instruction}`).join('；')}；所有色名只作职责线索，最终服从本稿指定色组及区域颜色。`] : []),
    `密度关系=${program.density.instruction}`,
    `来源条件=${program.carrierConditions.join('；')}。能力未知=${program.unknowns.join('；')}`,
    ...program.grammar.filter(item => item.supported === false).map(item => `未执行能力=${item.id}/${item.medium}：不具备该实体或工作流支持，不能用二维效果假装已实现。`),
    ...program.sideRoles.filter(item => !item.supported).map(item => `未执行分侧关系=${item.side}；当前没有独立该侧母版，不能当已完成。`),
  ].join('\n');
}

const originalFigureRequest = /(?:原创|平面|几何|折面|平涂|手绘|漫画).{0,8}(?:剪影|主图形|图形)|动物.{0,4}(?:剪影|图形)|小动物|卡通(?:图画|图案|角色)?|(?:画|绘制|图案|主体|题材).{0,5}(?:兔子|狐狸|小熊|猫咪|鲸鱼|恐龙|小马)/u;

/** Transfer the reviewed figure/negative-space relationship, never its pixel rendering. */
export function illustratedFigureProgram(program:ReferenceDesignProgram):ReferenceDesignProgram {
  if(!program.grammar.some(layer=>layer.key==='pixel')) return program;
  return {...program,grammar:program.grammar.map(layer=>layer.key!=='pixel'?layer:{...layer,key:'original-figure',
    instruction:'ILLUSTRATED_FIGURE_V1：将参考的主体与负形关系转译为原创插画，不继承像素外观；题材按本层身份，姿态与落位按当前鞋图形合同。'})};
}

export function requestedGrammarKeys(intent: string) {
  const positive = intent.replace(/(?:不要|不用|禁止|不做|避免)[^，。；;]{0,40}/gu, '');
  const groups:{index:number;keys:string[]}[]=[];
  const pixel=positive.search(/像素/u), organic=positive.search(/有机网络|分支网络/u), volume=positive.search(/(?:漫画|二次元).{0,24}(?:立体|体积|光影|高光|阴影)|赛璐璐|漫画体积|二次元体积|虚拟折面|黑.{0,5}阴影.{0,10}白.{0,5}高光|粗.{0,5}轮廓.{0,20}(?:阴影|高光)/u);
  const wholeComic=isComicLineExpressionRequested(positive) ? -1 : positive.search(/(?:二次元|动漫|漫画).{0,12}(?:整体颜色|整体配色|整体改色|整鞋|整体上色)|(?:整鞋|整体颜色|整体配色|整体改色).{0,12}(?:二次元|动漫|漫画)/u);
  if(wholeComic>=0) groups.push({index:wholeComic,keys:['value-mass','contour','highlight']});
  if(pixel>=0) groups.push({index:pixel,keys:['pixel']});
  const figure = positive.search(originalFigureRequest);
  if(figure>=0 && pixel<0) groups.push({index:figure,keys:['original-figure']});
  if(organic>=0) groups.push({index:organic,keys:['organic']});
  if(volume>=0 && wholeComic<0) groups.push({index:volume,keys:['contour','value-mass','highlight']});
  else if(isComicLineExpressionRequested(positive) || /结构线描|结构线画/u.test(positive)) groups.push({index:Math.max(0,positive.search(/漫画|二次元|二维|结构|comic|2d/iu)),keys:['contour']});
  const rank=(group:{index:number;keys:string[]})=>{const role=requestedGrammarRole(intent,group.keys[0]);return role==='primary'?0:role==='background'||role==='discovery'?2:1;};
  return [...new Set(groups.sort((a,b)=>rank(a)-rank(b)||a.index-b.index).flatMap(group=>group.keys))];
}


export function requestedGrammarRole(intent:string,key:string):'primary'|'background'|'discovery'|'unspecified' {
  const pattern=key==='pixel'?/像素/u:key==='organic'?/有机网络|分支网络/u:key==='original-figure'?originalFigureRequest:/漫画|二次元|赛璐璐|体积|光影|高光|阴影/u;
  const clause=intent.split(/[，,。；;\n]/u).map(part=>key==='pixel' ? part.replace(/(?:不要|不用|不使用|取消|不加|禁止|避免|不做|不想).*$/u,'') : part).find(part=>pattern.test(part)) || '';
  if(/(?:为|作|作为)?主图|为主|主角|第一阅读/u.test(clause))return 'primary';
  if(/背景|底层/u.test(clause))return 'background';
  if(/近看|细节|发现层/u.test(clause))return 'discovery';
  return 'unspecified';
}

export function programExecutionIdentity(program: ReferenceDesignProgram) {
  // Do not count source IDs or label changes as changed design capability.
  return JSON.stringify({ mechanisms:program.mechanismKeys, grammar:program.grammar,
    palette:program.palette, coverage:program.coverage, density:program.density, closure:program.closure, sideRoles:program.sideRoles });
}

/** Group by executable relationships, not uploaded-file frequency or source names. */
export function bindReferenceProgramVariants(programs:readonly ReferenceDesignProgram[], variants:readonly SourceRelationVariant[] = []): ReferenceDesignProgram[] {
  return programs.flatMap(program=>{
    const candidates=variants.filter(variant=>variant.programIds.includes(program.id));
    if (!candidates.length) return [{...program}];
    const groups=new Map<string,ReferenceDesignProgram>();
    for (const variant of candidates) {
      const binding=program.sourceBindings?.find(item=>item.sourceId===variant.sourceId);
      const overrides=variant.programBindings?.find(item=>item.programId===program.id);
      if (binding?.compatibleWithPrimaryRole===false && !(binding.compatibleAfterExplicitRoleOverrides && overrides)) continue;
      const grammar=[...program.grammar,...(overrides?.additionalGrammar || [])].map(layer=>({...layer,...overrides?.grammarOverrides?.[layer.id],role:overrides?.roleOverrides?.[layer.id] || layer.role}));
      const closure={...program.closure,role:overrides?.closureRole || program.closure.role,compatibleActions:overrides?.closureActions || program.closure.compatibleActions};
      const candidate={...program,grammar,closure,variantSourceIds:[variant.sourceId]};
      const identity=programExecutionIdentity(candidate);
      const existing=groups.get(identity);
      if (existing) existing.variantSourceIds!.push(variant.sourceId); else groups.set(identity,candidate);
    }
    return [...groups.values()];
  });
}

/** Only explicit, compatible multi-grammar requests combine fragments; no global layer quota. */
export function composeRequestedReferencePrograms(programs:readonly ReferenceDesignProgram[], requested:readonly string[], intent=''): ReferenceDesignProgram[] {
  if (requested.length<2 || programs.some(program=>requested.every(key=>program.grammar.some(layer=>layer.key===key && layer.supported!==false)))) return [];
  const primary=programs.find(program=>program.capabilityStatus!=='unsupported-workflow' && program.grammar.some(layer=>layer.key===requested[0] && layer.role==='primary' && layer.supported!==false && layer.medium==='surface'));
  if(!primary)return [];
  const grammar=primary.grammar.map(layer=>({...layer}));const sourceIds=[...primary.sourceIds];const unknowns=[...primary.unknowns];const names=[primary.id];
  for(const key of requested.filter(key=>!grammar.some(layer=>layer.key===key))) {
    const sources=programs.filter(program=>program.capabilityStatus!=='unsupported-workflow' && program.grammar.some(layer=>layer.key===key && layer.supported!==false && layer.medium==='surface'));
    const source=sources.find(program=>program.grammar.some(layer=>layer.key===key && layer.role!=='primary')) || sources[0];
    const layer=source?.grammar.find(layer=>layer.key===key && layer.supported!==false && layer.medium==='surface');
    if(!source||!layer)return [];
    const role=requestedGrammarRole(intent,key);
    const dependencies=layer.dependsOn.map(id=>{const dependency=source.grammar.find(item=>item.id===id);return grammar.find(item=>item.key===dependency?.key)?.id || primary.grammar.find(item=>item.medium==='original')!.id;});
    const main=grammar.find(layer=>layer.role==='primary')!;
    const id=`joined-${key}`;
    if(role==='background') main.dependsOn=[...new Set([...main.dependsOn,id])];
    grammar.push({...layer,id,role:role==='discovery' || layer.role==='discovery' && role!=='background'?'discovery':'support',dependsOn:[...new Set([...(role==='background'?[]:[main.id]),...dependencies])],optional:false,instruction:`作为同一命题的${role==='background'?'背景底层':role==='discovery'?'近看发现层':'从属'}${key}语言，与主层共享色组和真实载体；${layer.instruction.replace(/主阅读|主场|主形|主角/gu,'从属形态')}`});
    sourceIds.push(...source.sourceIds);unknowns.push(...source.unknowns);names.push(source.id);
  }
  return [{...primary,id:`joined:${names.join('+')}`,sourceIds:[...new Set(sourceIds)],sourceBindings:undefined,variantSourceIds:undefined,grammar,unknowns:[...new Set(unknowns)],evidence:undefined}];
}
