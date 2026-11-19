import type { DesignSurfaceId } from './shoe-design-opportunity';
import type { ShoeDesignBrief, DesignHypothesis } from './design-hypothesis';
import { allowsBroadSurfaceDesign,scopedSurfaceMaterials } from './surface-material-capability.ts';

export const SHOE_ANALYSIS_VERSION = 1;
export const analysisViews = ['left_outer','left_inner','pair_heels','pair_45','pair_top'] as const;
export type AnalysisView = typeof analysisViews[number];
const regions = ['toe','forefoot','midfoot','quarter','heel','sidewall'] as const;
export type AnalysisRegion = typeof regions[number];
export type ShoePhotoFacts = {
  summary: string;
  structure: 'simple-panels'|'layered'|'soft-upper'|'unknown';
  baseTone: 'white'|'black'|'other';
  closure: 'ordinary'|'quicklace'|'dial'|'none'|'unknown';
  views: { viewId: AnalysisView; usable: boolean; marksReviewed: boolean; note: string }[];
  panels: { id: string; region: AnalysisRegion; views: AnalysisView[]; location: string; material: string; confidence: 'clear'|'likely'|'uncertain'; shape: 'broad'|'narrow'|'segmented'; boundary: string; occludedBy: string[] }[];
  marks: { id: string; label: string; views: AnalysisView[]; location: string; appearance: string; metal: 'yes'|'no'|'unknown'; protectedSmall: boolean }[];
  details: { views: AnalysisView[]; location: string; appearance: string }[];
  uncertainties: string[];
};
export type ShoePhotoAnalysis = {
  version: 1; inputKey: string; createdAt: string; model: string;
  photos: { viewId: AnalysisView; sha256: string }[];
  materials: string[];
  facts: ShoePhotoFacts;
};
const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const str = (v: unknown, max: number, empty = false): v is string => typeof v === 'string' && (empty || !!v.trim()) && v.length <= max && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/u.test(v);
const list = (v: unknown, max: number): v is unknown[] => Array.isArray(v) && v.length <= max;
const member = (v: unknown, options: readonly string[]) => typeof v === 'string' && options.includes(v);
const viewList = (v: unknown, supplied: readonly string[]): v is AnalysisView[] => list(v,5) && v.length > 0 && new Set(v).size === v.length && v.every(id => member(id,supplied));
const identifier = (v: unknown): v is string => typeof v === 'string' && /^[a-zA-Z][a-zA-Z0-9_-]{0,23}$/u.test(v);
const digest = (v: unknown): v is string => typeof v === 'string' && /^[a-f0-9]{64}$/u.test(v);

/** Validate model output before it is allowed to affect a plan. Never turn a refusal or prose into facts. */
export function parseShoePhotoFacts(value: unknown, suppliedViews: readonly string[], materials: readonly string[]): ShoePhotoFacts {
  const fail = () => { throw new Error('原鞋分析结果不完整，尚未开始设计；请重新分析或补充清晰照片。'); };
  if (!isObject(value)) return fail();
  if (!str(value.summary,180) || !member(value.structure,['simple-panels','layered','soft-upper','unknown']) || !member(value.baseTone,['white','black','other']) || !member(value.closure,['ordinary','quicklace','dial','none','unknown'])) return fail();
  if (!list(value.views,5) || value.views.length !== suppliedViews.length || new Set(value.views.map(v=>isObject(v)?v.viewId:null)).size!==suppliedViews.length) return fail();
  for (const v of value.views) if (!isObject(v) || !member(v.viewId,suppliedViews) || typeof v.usable!=='boolean' || typeof v.marksReviewed!=='boolean' || !str(v.note,90,true)) return fail();
  if (!list(value.panels,18) || !value.panels.length || !list(value.marks,20) || !list(value.details,12) || !list(value.uncertainties,8) || !value.uncertainties.every(v=>str(v,120))) return fail();
  const ids = new Set<string>();
  for (const p of value.panels) {
    if (!isObject(p) || !identifier(p.id) || ids.has(p.id) || !member(p.region,regions) || !viewList(p.views,suppliedViews) || !str(p.location,65) || !member(p.material,[...materials,'unknown']) || !member(p.confidence,['clear','likely','uncertain']) || !member(p.shape,['broad','narrow','segmented']) || !str(p.boundary,100) || !list(p.occludedBy,6) || !p.occludedBy.every(v=>str(v,40))) return fail();
    ids.add(p.id);
  }
  for (const m of value.marks) {
    if (!isObject(m) || !identifier(m.id) || ids.has(m.id) || !str(m.label,50) || !viewList(m.views,suppliedViews) || !str(m.location,65) || !str(m.appearance,90) || !member(m.metal,['yes','no','unknown']) || typeof m.protectedSmall!=='boolean') return fail();
    ids.add(m.id);
  }
  for (const d of value.details) if (!isObject(d) || !viewList(d.views,suppliedViews) || !str(d.location,65) || !str(d.appearance,90)) return fail();
  // Pick known keys rather than retain additional model instructions in the record.
  return {summary:value.summary as string,structure:value.structure as ShoePhotoFacts['structure'],baseTone:value.baseTone as ShoePhotoFacts['baseTone'],closure:value.closure as ShoePhotoFacts['closure'],views:(value.views as ShoePhotoFacts['views']).map(({viewId,usable,marksReviewed,note})=>({viewId,usable,marksReviewed,note})),panels:(value.panels as ShoePhotoFacts['panels']).map(({id,region,views,location,material,confidence,shape,boundary,occludedBy})=>({id,region,views,location,material,confidence,shape,boundary,occludedBy})),marks:(value.marks as ShoePhotoFacts['marks']).map(({id,label,views,location,appearance,metal,protectedSmall})=>({id,label,views,location,appearance,metal,protectedSmall})),details:(value.details as ShoePhotoFacts['details']).map(({views,location,appearance})=>({views,location,appearance})),uncertainties:value.uncertainties as string[]};
}

export function parseShoePhotoAnalysis(value: unknown): ShoePhotoAnalysis {
  if (!isObject(value) || value.version!==1 || !digest(value.inputKey) || !str(value.createdAt,40) || !str(value.model,120) || !list(value.photos,5) || value.photos.length<4 || !list(value.materials,30) || !value.materials.length || !value.materials.every(v=>str(v,80))) throw new Error('缺少有效的原鞋分析，请先分析这组照片。');
  const photos=value.photos as ShoePhotoAnalysis['photos'];
  if (photos.some(p=>!isObject(p) || !member(p.viewId,analysisViews) || !digest(p.sha256)) || new Set(photos.map(p=>p.viewId)).size!==photos.length || !photos.some(p=>p.viewId==='left_outer') || !photos.some(p=>p.viewId==='left_inner')) throw new Error('原鞋分析与照片角度不对应。');
  const facts=parseShoePhotoFacts(value.facts,photos.map(p=>p.viewId),analysisMaterialCandidates(value.materials as string[]));
  if (facts.views.some(v=>!v.usable || !v.marksReviewed)) throw new Error('有角度的结构或标识无法辨认，请补充清晰照片后重新分析。');
  return {version:1,inputKey:value.inputKey,createdAt:value.createdAt,model:value.model,photos,materials:value.materials as string[],facts};
}

export function analysisMaterialCandidates(materials: readonly string[]): string[] {
  return [...new Set([...materials.filter(id=>id!=='composite'),...(materials.includes('composite')?['leather','synthetic','woven','mesh','knit','suede','film','rubber']:[])])];
}
export function analyzedPanels(analysis: ShoePhotoAnalysis, region?: string, view: string='left_outer') {
  return analysis.facts.panels.filter(p=>p.views.includes(view as AnalysisView) && (!region || p.region===region) && p.material!=='unknown' && p.confidence!=='uncertain' && (analysis.materials.includes(p.material) || analysis.materials.includes('composite') && p.region!=='sidewall'));
}
export function analysisSurfaces(analysis: ShoePhotoAnalysis, selected: readonly DesignSurfaceId[]): DesignSurfaceId[] {
  return selected.filter(id=>id==='laces' || id==='logo' && analysis.facts.marks.some(m=>m.views.includes('left_outer') && m.metal==='no' && !m.protectedSmall) || regions.includes(id as AnalysisRegion) && analyzedPanels(analysis,id).length>0);
}
export function analysisMaterialsForSurface(analysis: ShoePhotoAnalysis, surface: string): string[] {
  return [...new Set(analyzedPanels(analysis,surface).map(p=>p.material))];
}
export function briefSurfaceMaterials(brief: ShoeDesignBrief, surface: string): readonly string[] {
  return brief.surfaceMaterials?.[surface] || scopedSurfaceMaterials(brief.photoAnalysis ? analysisMaterialsForSurface(brief.photoAnalysis,surface) : brief.selectedMaterials,surface);
}

/** Replace coarse planning evidence. Permissions and material process rules keep their own owners. */
export function applyShoePhotoAnalysis(brief: ShoeDesignBrief, analysis?: ShoePhotoAnalysis): ShoeDesignBrief {
  if (!analysis) return brief; // Only legacy/synthetic callers; new workflow requires analysis before building a brief.
  const allowed=analysisSurfaces(analysis,brief.authorizedSurfaces);
  const candidates=analyzedPanels(analysis).filter(p=>allowed.includes(p.region));
  const broad=candidates.filter(p=>p.shape==='broad' && allowsBroadSurfaceDesign([p.material],p.region));
  return {...brief,photoAnalysis:analysis,baseTone:analysis.facts.baseTone,baseEvidence:analysis.facts.summary,authorizedSurfaces:allowed,
    observations:[analysis.facts.summary],unknowns:analysis.facts.uncertainties,
    closureSystem:analysis.facts.closure==='unknown'?brief.closureSystem:analysis.facts.closure,
    resources:brief.resources.filter(r=>r.kind!=='region' || !!r.surface && allowed.includes(r.surface)).map(r=>r.kind==='region'?{...r,evidence:'photo-analysis' as const,description:analyzedPanels(analysis,r.surface).map(p=>p.id+' '+p.location+'／'+p.material+'／'+p.shape+'；边界：'+p.boundary).join('；')}:r.id==='original-anchor'?{...r,evidence:'photo-analysis' as const,description:analysis.facts.marks.map(m=>m.label+'@'+m.location).join('；') || '照片未见可辨原标；不新增品牌'}:r),
    resourceHints:{broadPanel:broad.some(p=>p.region!=='sidewall'),broadSidewall:broad.some(p=>p.region==='sidewall'),layered:analysis.facts.structure==='layered',closedSurfaceAllowed:candidates.some(p=>allowsBroadSurfaceDesign([p.material],p.region))}};
}

/** Freeze concrete carriers after creative compilation; region names are no longer the final paint targets. */
export function bindAnalyzedCarriers(hypothesis: DesignHypothesis, analysis: ShoePhotoAnalysis): DesignHypothesis {
  const bindings=(hypothesis.layers || []).filter(l=>l.medium==='surface' && !l.resourceIds.includes('logo-action')).map(layer=>{
    const candidates=layer.resourceIds.flatMap(id=>id.startsWith('region:')?analyzedPanels(analysis,id.slice(7)):[]);
    const solid=candidates.filter(p=>allowsBroadSurfaceDesign([p.material],p.region));
    const panels=layer.role==='primary' && solid.length ? solid : candidates;
    if (!panels.length) throw new Error('设计层没有对应的已分析原鞋裁片，尚未调用生图。');
    return {layerId:layer.id,panelIds:[...new Set(panels.map(p=>p.id))]};
  });
  return {...hypothesis,analyzedCarriers:bindings};
}

export function validateAnalyzedCarriers(value: unknown, analysis: ShoePhotoAnalysis, componentBindings: {layerId:string;target:string;resourceIds:string[]}[]): {layerId:string;panelIds:string[]}[] {
  const expected=componentBindings.filter(b=>b.target==='panel-surface');
  if(!Array.isArray(value) || value.length!==expected.length || value.length>48) throw new Error('设计层缺少真实裁片对应，未调用生图。');
  const result: {layerId:string;panelIds:string[]}[]=[];
  for(const b of value) {
    const original=expected.find(p=>p.layerId===b?.layerId);
    if(!original || result.some(p=>p.layerId===b.layerId) || !list(b.panelIds,18) || !b.panelIds.length || new Set(b.panelIds).size!==b.panelIds.length || b.panelIds.some((id:unknown)=>!analyzedPanels(analysis).some(p=>p.id===id && original.resourceIds.includes('region:'+p.region)))) throw new Error('设计层与原鞋分析的裁片、材料或位置不对应。');
    result.push({layerId:b.layerId,panelIds:b.panelIds});
  }
  return result;
}

/** Facts only, once per image request. No duplicated creative, material, Logo or lace policy. */
export function shoeAnalysisPrompt(analysis: ShoePhotoAnalysis, view: string, bindings?: DesignHypothesis['analyzedCarriers']): string {
  const facts=analysis.facts;
  const panels=facts.panels.filter(p=>p.views.includes(view as AnalysisView));
  const marks=facts.marks.filter(m=>m.views.includes(view as AnalysisView));
  const details=facts.details.filter(d=>d.views.includes(view as AnalysisView));
  return ['SHOE_PHOTO_FACTS_V1（观察证据，原图优先；不增加许可，原色描述不覆盖Logo合同或当前批准设计）：',
    panels.map(p=>p.id+'='+p.location+'／'+p.material+'('+p.confidence+')／'+p.shape+'；界='+p.boundary+(p.occludedBy.length?'；前层='+p.occludedBy.join('/'):'')).join('\n'),
    '原标逐项='+marks.map(m=>m.id+':'+m.label+'@'+m.location+'／'+m.appearance+(m.metal!=='no'?'／金属待保护':'')+(m.protectedSmall?'／保护小标':'')).join('；'),
    '原件='+details.map(d=>d.location+':'+d.appearance).join('；'),
    ...(bindings?.length?['层→实片='+bindings.map(b=>b.layerId+'→'+b.panelIds.join('/')).join('；')]:[]),
  ].join('\n');
}

export async function analysisSha256(bytes: ArrayBuffer): Promise<string> {
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
}
export async function shoeAnalysisInputKey(photos: ShoePhotoAnalysis['photos'], materials: readonly string[]): Promise<string> {
  const value=JSON.stringify([SHOE_ANALYSIS_VERSION,[...photos].sort((a,b)=>a.viewId.localeCompare(b.viewId)),[...materials].sort()]);
  return analysisSha256(new TextEncoder().encode(value).buffer);
}
