import {parseDesignIntentContract,intentColorFamily,intentExclusionCompatible,type IntentRegion,type IntentCoverage,type IntentScope} from './design-intent-contract.ts';

export const REGION_MATERIAL_TREATMENT_REVISION = 147;

/** A note attached to one confirmed region is already location-scoped.
 * It may name a coloured motif without the global parser's “use/change to” verb.
 * This adapter neither identifies materials nor extends the saved pixel scope. */
export function parseRegionDesignIntent(note:string,globalRaw='',surface:IntentRegion='midfoot',materialTreatments=false){
 const contract=parseDesignIntentContract(note,materialTreatments),global=parseDesignIntentContract(globalRaw,materialTreatments);
 const applicable=contract.scopedDirectives.filter(d=>['any','outer','both'].includes(d.scope.side)&&['any','left','both'].includes(d.scope.foot)&&(!d.scope.regions.length||d.scope.regions.includes(surface)||d.scope.regions.includes('upper')&&['forefoot','midfoot','quarter'].includes(surface)));
 let requestedColors=[...new Set([...contract.globalColors.requestedTokens,...applicable.flatMap(d=>d.colors.requestedTokens)])];
 // Bare “blue butterfly”, “orange square” and “this region blue” are explicit
 // inside a local field. Do not turn poetic titles or another location into colour.
 const explicitColourContext=/本区|此区|这个区域|画|绘|涂|填|配色|颜色|改色|换色|(?:蓝|绿|红|紫|橙|粉|黄|棕|灰|黑|白|青|银|金)色/u.test(note);
 if(!requestedColors.length&&explicitColourContext&&(!contract.scopedDirectives.length||/本区|此区|这个区域/u.test(note))){
  const clauses=note.split(/[，,。；;\n]+/u).map(text=>parseDesignIntentContract('使用'+text,materialTreatments));
  requestedColors=[...new Set(clauses.flatMap(local=>[...local.globalColors.requestedTokens,...local.scopedDirectives.flatMap(d=>d.colors.requestedTokens)]))];
 }
 requestedColors=requestedColors.filter(t=>!contract.globalColors.forbiddenTokens.includes(t));
 if(global.globalColors.onlyColors&&requestedColors.some(t=>!global.globalColors.requiredColors.includes(intentColorFamily(t))))throw Error('本区指定色与全局限定色组冲突');
 if(contract.conflicts.length)throw Error('本区要求冲突：'+contract.conflicts.join('；'));
 const coverage:IntentCoverage=applicable.findLast(d=>d.coverage)?.coverage||contract.coverage;
 return {contract,requestedColors,coverage,preserve:contract.originalColorRole==='preserve'||applicable.some(d=>d.originalColorRole==='preserve'),requirement:note.trim()};
}

const upperRegions = ['forefoot','midfoot','quarter'];
function fitsSurface(scope:IntentScope,surfaces:readonly string[]){
 return scope.side!=='inner'&&scope.foot!=='right'&&(!scope.regions.length
  ||scope.regions.some(region=>surfaces.includes(region))
  ||scope.regions.includes('upper')&&!scope.regions.some(region=>upperRegions.includes(region))&&surfaces.some(surface=>upperRegions.includes(surface)));
}

/** Keep named treatments and their coverage attached to the actual position or numbered part. */
export function resolveMaterialRegionIntent(raw:string,surfaces:readonly string[],note=''){
 const global=parseDesignIntentContract(raw,true);
 if(global.conflicts.length)throw Error('设计要求冲突：'+global.conflicts.join('；'));
 const local=parseRegionDesignIntent(note,raw,surfaces[0] as IntentRegion,true);
 const scoped=global.scopedDirectives.filter(d=>fitsSurface(d.scope,surfaces));
 const localScoped=local.contract.scopedDirectives.filter(d=>fitsSurface(d.scope,surfaces));
 const requirement=[local.contract.globalPositiveText,...localScoped.map(d=>d.colors.positiveText)].filter(Boolean).join('，');
 const positionText=scoped.map(d=>d.colors.positiveText).filter(Boolean).join('，');
 const coverage=local.coverage!=='open'?local.coverage:scoped.findLast(d=>d.coverage)?.coverage||global.coverage;
 const scope:IntentScope={side:'outer',foot:'left',regions:surfaces as IntentRegion[]};
 return {
  coverage,
  preserve:local.preserve||scoped.some(d=>d.originalColorRole==='preserve')||global.originalColorRole==='preserve',
  requested:local.requestedColors.length?local.requestedColors:[...new Set(scoped.flatMap(d=>d.colors.requestedTokens))],
  requirement,
  positionText,
  globalText:global.globalPositiveText,
  allows:(text:string)=>[global,local.contract].every(contract=>intentExclusionCompatible(contract,text,scope)),
 };
}
