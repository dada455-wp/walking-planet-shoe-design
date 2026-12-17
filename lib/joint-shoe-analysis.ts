import {
  PART_MATERIALS,PART_SURFACES,PROTECTED_PART_KINDS,parseManualPartMap,
  partPixelMask,partMaterialAction,selectedPartMask,
  type ManualPartMap,type ManualShoePart,
} from './manual-shoe-parts.ts';
import {combinePartMasks,maskArea,maskBounds,validPartMask,type PartMask} from './part-mask.ts';
import {partMaskIntersectionArea,listPartConfirmationConflicts} from './part-region-conflicts.ts';
import {clipShoeDesignMask} from './visible-material-regions.ts';
import type {MaterialTextureSuggestion,TextureMaterial} from './material-texture-classifier.ts';

/** A view of supplied photo evidence and actual image-bound regions. It neither
 * identifies missing geometry nor grants permission from a texture prediction. */
export const JOINT_SHOE_ANALYSIS_VERSION='joint-shoe-analysis-v1' as const;
export const JOINT_MATERIAL_FAMILIES={
  rubber:'橡胶',mesh:'网面',leather:'皮革类',foam:'发泡棉',plastic:'塑料',suede:'麂皮',fabric:'布面',
} as const;
export type JointMaterialFamily=keyof typeof JOINT_MATERIAL_FAMILIES;
export type JointCoreRole='main-surface'|'overlay-frame'|'exposed-textile'|'inset'|'sidewall';
export type JointLayerRole=JointCoreRole|'surface'|'protected-logo'|'protected-component'|'unclassified';
type Bounds={x:number;y:number;width:number;height:number};
export type JointPhotoOverview={sourceHash:string;width:number;height:number;probes:{id:string;bounds:Bounds;suggestion:MaterialTextureSuggestion}[]};
export type JointRegionObservation={
  sourceHash:string;maskHash:string;material?:MaterialTextureSuggestion;
  materialConfirmation?:{material:TextureMaterial;authority:'user-confirmation'|'confirmed-photo-record';recordId:string};
  role?:{value:JointCoreRole;status:'suggested'|'user-confirmed';basis:string};
  boundary?:'candidate'|'user-confirmed';
  mixture?:{status:'suspected'|'user-confirmed';basis:string};
};
export type JointShoeAnalysisInput={
  sourceHash:string;width:number;height:number;partMap?:unknown;
  photoOverview?:JointPhotoOverview;
  observations?:Record<string,JointRegionObservation>;
  /** Detached old suggestions have no current-pixel binding. They are reported,
   * never promoted to new-photo evidence. Prefer observations. */
  suggestions?:Record<string,MaterialTextureSuggestion>;
  requiredCoreRoles?:JointCoreRole[];
  sampleCoverage?:Partial<Record<JointMaterialFamily,{patches:number;sourceGroups:number}>>;
};
export type JointIssue={code:string;severity:'info'|'review'|'block-region';partIds:string[];message:string};
export type JointMaterialEvidence={kind:'photo-probe'|'region-texture'|'user-confirmation';id:string;partId?:string;material:TextureMaterial;support?:number};
export type JointMaterialSummary={
  id:JointMaterialFamily;label:string;status:'undetermined'|'initial-estimate'|'user-confirmed';
  candidates:TextureMaterial[];evidence:JointMaterialEvidence[];
  sampleCoverage?:{patches:number;sourceGroups:number};message:string;
};
export type JointLayer={
  partId:string;number:string;name:string;kind:ManualShoePart['kind'];surface:ManualShoePart['surface'];
  mask:PartMask;maskHash:string;area:number;bounds:Bounds;
  role:{value:JointLayerRole;status:'unresolved'|'suggested'|'user-confirmed'|'protected-record';basis:string};
  boundaryStatus:'candidate'|'user-confirmed'|'needs-repair';
  material:{status:'unresolved'|'initial-estimate'|'ambiguous'|'user-confirmed'|'mixed-unresolved'|'protected';candidates:MaterialTextureSuggestion['candidates'];selectedMaterial?:TextureMaterial;confirmed?:TextureMaterial;confirmation?:JointRegionObservation['materialConfirmation'];reason:string};
  isProtected:boolean;isRetained:boolean;participation:'protected'|'retained'|'unconfirmed'|'confirmed-selected';
};
export type JointLayerOverlap={a:string;b:string;area:number;relation:'protection-priority'|'retention-priority'|'unresolved-visible-boundary';priorityPartId?:string};
export type JointCoreCheck={role:JointCoreRole;status:'located'|'located-candidate'|'unlocated-needs-review';partIds:string[];message:string};
export type JointDesignTask={
  partId:string;name:string;sourceHash:string;surface:keyof typeof PART_SURFACES;material:TextureMaterial;
  mask:PartMask;maskHash:string;excludedPixels:number;role:JointLayerRole;
  mode:'linked'|'independent';group:string;note:string;
  authority:'confirmed-selected-region';materialAction:ReturnType<typeof partMaterialAction>;
};
export type JointShoeAnalysis={
  version:typeof JOINT_SHOE_ANALYSIS_VERSION;sourceHash:string;width:number;height:number;
  photoOverview:{status:'available'|'not-provided';probeCount:number;usableProbeCount:number};
  materials:JointMaterialSummary[];layerGraph:{layers:JointLayer[];overlaps:JointLayerOverlap[]};
  coreChecks:JointCoreCheck[];issues:JointIssue[];designTasks:JointDesignTask[];
};
const hashes=/^[a-f0-9]{64}$/u;
const ids=/^[a-zA-Z0-9_-]{1,80}$/u;
const coreRoles:JointCoreRole[]=['main-surface','overlay-frame','exposed-textile','inset','sidewall'];
const materials:TextureMaterial[]=['leather','synthetic','woven','film','mesh','knit','suede','rubber','foam'];
const plain=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const validText=(v:unknown,max=400):v is string=>typeof v==='string'&&v.length<=max&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(v);
const family=(material:TextureMaterial):JointMaterialFamily=>material==='film'?'plastic':material==='woven'||material==='knit'?'fabric':material==='synthetic'?'leather':material;
function validSize(width:unknown,height:unknown){return Number.isInteger(width)&&Number.isInteger(height)&&Number(width)>0&&Number(height)>0&&Number(width)<=32768&&Number(height)<=32768;}
function validBounds(value:unknown):value is Bounds{
  if(!plain(value)||Object.keys(value).sort().join()!=='height,width,x,y')return false;
  const {x,y,width,height}=value;
  return [x,y,width,height].every(n=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=1)&&Number(width)>0&&Number(height)>0&&Number(x)+Number(width)<=1.000001&&Number(y)+Number(height)<=1.000001;
}
function validSuggestion(value:unknown):value is MaterialTextureSuggestion{
  if(!plain(value)||!['known','ambiguous','insufficient'].includes(String(value.status))||!validText(value.reason)||!Array.isArray(value.candidates)||value.candidates.length>9||!Array.isArray(value.evidence)||value.evidence.length>20)return false;
  const seen=new Set<string>();
  for(const item of value.candidates){if(!plain(item)||!materials.includes(item.material as TextureMaterial)||seen.has(String(item.material))||typeof item.support!=='number'||!Number.isFinite(item.support)||item.support<0||item.support>1)return false;seen.add(String(item.material));}
  if(value.status==='insufficient'&&value.candidates.length||value.status==='known'&&value.candidates.length!==1||value.status==='ambiguous'&&!value.candidates.length)return false;
  return value.evidence.every(item=>plain(item)&&validText(item.sampleId,160)&&!!item.sampleId&&validText(item.groupId,160)&&!!item.groupId&&typeof item.sourceHash==='string'&&hashes.test(item.sourceHash)&&typeof item.distance==='number'&&Number.isFinite(item.distance)&&item.distance>=0&&(item.sourceLabel===undefined||validText(item.sourceLabel,300)));
}
const sha=async(value:string)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),b=>b.toString(16).padStart(2,'0')).join('');
export async function jointMaskHash(mask:PartMask){
  if(!validPartMask(mask)||maskArea(mask)<8)throw Error('联合分析缺少有效像素范围');
  return sha(JSON.stringify([mask.width,mask.height,mask.runs]));
}
function inputMap(value:unknown):ManualPartMap|undefined{
  if(value===undefined)return;
  if(plain(value)&&value.flow==='scope-choice-v4138'){
    if(value.mode!=='drawn')throw Error('联合结构分析需要原图实际像素范围；直接选择菜单不能冒充分析结果');
    value=value.drawn;if(value===undefined)return;
  }
  const map=parseManualPartMap(value);
  if(!map||map.version!==2||!map.width||!map.height||map.parts.some(part=>!part.mask))throw Error('联合结构分析需要本图有效的逐像素部件范围');
  return map;
}
function boundObservation(value:unknown,sourceHash:string,maskHash:string):value is JointRegionObservation{
  if(!plain(value)||value.sourceHash!==sourceHash||value.maskHash!==maskHash)return false;
  if(value.material!==undefined&&!validSuggestion(value.material))return false;
  if(value.materialConfirmation!==undefined){const receipt=value.materialConfirmation;if(!plain(receipt)||!materials.includes(receipt.material as TextureMaterial)||!['user-confirmation','confirmed-photo-record'].includes(String(receipt.authority))||typeof receipt.recordId!=='string'||!/^[a-zA-Z0-9:_-]{1,160}$/u.test(receipt.recordId))return false;}
  if(value.role!==undefined&&(!plain(value.role)||!coreRoles.includes(value.role.value as JointCoreRole)||!['suggested','user-confirmed'].includes(String(value.role.status))||!validText(value.role.basis)||!value.role.basis.trim()))return false;
  if(value.boundary!==undefined&&!['candidate','user-confirmed'].includes(String(value.boundary)))return false;
  return value.mixture===undefined||plain(value.mixture)&&['suspected','user-confirmed'].includes(String(value.mixture.status))&&validText(value.mixture.basis)&&!!value.mixture.basis.trim();
}
function roleFor(part:ManualShoePart,observation:JointRegionObservation|undefined):JointLayer['role']{
  if(part.kind!=='surface')return {value:part.kind==='logo'?'protected-logo':'protected-component',status:'protected-record',basis:PROTECTED_PART_KINDS[part.kind]};
  if(observation?.role)return {...observation.role,status:observation.role.status==='user-confirmed'&&part.confirmed===true&&!part.candidate?'user-confirmed':'suggested'};
  if(part.surface==='sidewall')return {value:'sidewall',status:part.confirmed&&!part.candidate?'user-confirmed':'suggested',basis:'保存的位置归组；不据此断言材质或接地分界已正确'};
  if(part.confirmed&&!part.candidate&&part.surface!=='unconfirmed')return {value:'surface',status:'user-confirmed',basis:'用户已确认像素范围和鞋身位置；尚未据此分清主体、覆件或露出织物'};
  return {value:'unclassified',status:'unresolved',basis:'有像素候选，部件角色尚未核清'};
}

/** Pure, deterministic local composition. Bounds/probes are evidence locations,
 * not newly discovered parts, physical material proof or image-edit masks. */
export async function buildJointShoeAnalysis(input:JointShoeAnalysisInput):Promise<JointShoeAnalysis>{
  if(!plain(input)||typeof input.sourceHash!=='string'||!hashes.test(input.sourceHash)||!validSize(input.width,input.height))throw Error('联合分析缺少有效原鞋摘要或图片尺寸');
  const {sourceHash,width,height}=input,map=inputMap(input.partMap);
  if(map&&(map.sourceHash!==sourceHash||Math.abs(map.width!*height-map.height!*width)>width+height))throw Error('联合分析的部件范围与当前原鞋不匹配');
  if(input.observations!==undefined&&!plain(input.observations)||input.suggestions!==undefined&&!plain(input.suggestions))throw Error('联合分析的部件证据格式无效');
  const required:JointCoreRole[]=input.requiredCoreRoles===undefined?['main-surface']:input.requiredCoreRoles;
  if(!Array.isArray(required)||required.some(role=>!coreRoles.includes(role))||new Set(required).size!==required.length)throw Error('联合分析的待核核心部件类型无效');
  if(input.sampleCoverage!==undefined){
    if(!plain(input.sampleCoverage))throw Error('联合分析的样本覆盖记录无效');
    for(const [id,value] of Object.entries(input.sampleCoverage))if(!Object.hasOwn(JOINT_MATERIAL_FAMILIES,id)||!plain(value)||!Number.isInteger(value.patches)||!Number.isInteger(value.sourceGroups)||Number(value.patches)<0||Number(value.sourceGroups)<0||Number(value.sourceGroups)>Number(value.patches))throw Error('联合分析的样本覆盖记录无效');
  }
  const issues:JointIssue[]=[],evidence:JointMaterialEvidence[]=[],layers:JointLayer[]=[],overlaps:JointLayerOverlap[]=[],tasks:JointDesignTask[]=[];
  const issue=(code:string,severity:JointIssue['severity'],partIds:string[],message:string)=>issues.push({code,severity,partIds,message});
  let probeCount=0,usableProbeCount=0;
  if(input.photoOverview!==undefined){
    const overview=input.photoOverview;
    if(!plain(overview)||overview.sourceHash!==sourceHash||overview.width!==width||overview.height!==height||!Array.isArray(overview.probes)||overview.probes.length>256)throw Error('照片材质初判与当前原鞋不匹配');
    const probeIds=new Set<string>();
    for(const probe of overview.probes){
      if(!plain(probe)||typeof probe.id!=='string'||!ids.test(probe.id)||probeIds.has(probe.id)||!validBounds(probe.bounds)||!validSuggestion(probe.suggestion))throw Error('照片材质初判的采样范围或候选无效');
      probeIds.add(probe.id);probeCount++;
      if(probe.suggestion.candidates.length)usableProbeCount++;
      for(const candidate of probe.suggestion.candidates)evidence.push({kind:'photo-probe',id:probe.id,material:candidate.material,support:candidate.support});
    }
  }else issue('photo-overview-not-provided','review',[],'尚未提供当前照片的材质初判；部件菜单不是照片分析。');
  const selected=map?selectedPartMask(map):undefined;
  const effective=map&&selected?clipShoeDesignMask(map,selected):undefined;
  for(const part of map?.parts||[]){
    const mask=part.mask!,maskHash=await jointMaskHash(mask),raw=input.observations?.[part.id];
    let observation:JointRegionObservation|undefined;
    if(raw!==undefined){if(boundObservation(raw,sourceHash,maskHash))observation=raw;else issue('stale-or-invalid-region-evidence','review',[part.id],'本区证据与当前原鞋或像素范围不匹配，已停止使用该证据。');}
    if(input.suggestions?.[part.id]!==undefined&&!observation?.material)issue('unbound-material-suggestion','review',[part.id],'旧材质候选没有本图像素绑定，不能作为当前部件的材质证据。');
    const isProtected=part.kind!=='surface',isRetained=part.kind==='surface'&&part.confirmed===true&&!part.selected&&!part.candidate;
    const selectedMaterial=!isProtected&&materials.includes(part.material as TextureMaterial)?part.material as TextureMaterial:undefined;
    const confirmation=observation?.materialConfirmation;
    const confirmationMatches=!!confirmation&&confirmation.material===selectedMaterial;
    const userMaterial=!isProtected&&confirmationMatches?confirmation!.material:undefined;
    const prediction=observation?.material,candidates=prediction?.candidates||[];
    const material:JointLayer['material']=isProtected?{status:'protected',candidates:[],reason:'固定或独立权限范围不由鞋身材质候选开放'}
      :observation?.mixture||part.material==='composite'?{status:'mixed-unresolved',candidates,reason:observation?.mixture?.basis||'同一范围尚含未分别确认的材料层，需要按实际边界核对'}
      :userMaterial?{status:'user-confirmed',candidates,confirmed:userMaterial,confirmation,reason:'已有本图同范围的明确材质核对记录；纹理建议不覆盖该确认'}
      :candidates.length?{status:prediction?.status==='known'?'initial-estimate':'ambiguous',candidates,reason:prediction!.reason}
      :{status:'unresolved',candidates:[],reason:prediction?.reason||'未获得本图同范围的材质核对记录；已选或保留状态不等于材质核实'};
    if(selectedMaterial)material.selectedMaterial=selectedMaterial;
    if(confirmation&&!confirmationMatches){material.status='unresolved';material.reason='本区当前材质与已核记录不匹配，需重新核对；未沿用旧记录覆盖当前选择';issue('material-confirmation-mismatch','block-region',[part.id],material.reason);}
    const role=roleFor(part,observation),boundaryStatus=part.boundaryWarning?'needs-repair':part.confirmed&&!part.candidate?'user-confirmed':'candidate';
    const layer:JointLayer={partId:part.id,number:part.regionLabel||String(layers.length+1),name:part.name,kind:part.kind,surface:part.surface,mask:structuredClone(mask),maskHash,area:maskArea(mask),bounds:maskBounds(mask),role,boundaryStatus,material,isProtected,isRetained,participation:isProtected?'protected':isRetained?'retained':part.confirmed&&!part.candidate&&part.selected?'confirmed-selected':'unconfirmed'};
    layers.push(layer);
    if(!isProtected){
      for(const candidate of candidates)evidence.push({kind:'region-texture',id:part.id,partId:part.id,material:candidate.material,support:candidate.support});
      if(userMaterial&&material.status==='user-confirmed')evidence.push({kind:'user-confirmation',id:part.id,partId:part.id,material:userMaterial});
      if(!isRetained&&material.status==='unresolved')issue('material-undetermined','review',[part.id],'本区材质待判断；确认实际材料后可继续本区设计。');
      if(!isRetained&&material.status==='mixed-unresolved')issue('mixed-material-region','block-region',[part.id],'本区多种材料尚未分开绑定；请按实际边界核对，本鞋其他已确认区域可继续。');
      if(!isRetained&&(role.value==='unclassified'||role.value==='surface'))issue('structure-role-undetermined','review',[part.id],'本区已有范围，但主体、覆件和露出织物的层级尚未分清，不能称整鞋结构已完整理解。');
      if(userMaterial&&candidates.length&&!candidates.some(candidate=>candidate.material===userMaterial))issue('prediction-disagrees-with-user','info',[part.id],'纹理候选与用户确认不同；仍采用用户确认的材质。');
    }
    if(isProtected||!part.selected||part.candidate||part.confirmed!==true)continue;
    if(part.boundaryWarning){issue('boundary-needs-repair','block-region',[part.id],part.boundaryWarning);continue;}
    if(!userMaterial||material.status!=='user-confirmed'||part.surface==='unconfirmed'){issue('material-confirmation-required','block-region',[part.id],'本区还没有单一实际材质和位置确认，候选不能成为设计权限。');continue;}
    const conflicts=listPartConfirmationConflicts(map!,part).filter(item=>item.reason==='task');
    if(conflicts.length){issue('confirmed-region-task-conflict','block-region',[part.id,...conflicts.map(item=>item.otherId)],'本区与其他已确认任务交叠，需先核对编号和真实材料边界。');continue;}
    const allowed=effective?combinePartMasks([mask,effective],'intersect'):undefined;
    if(!allowed||maskArea(allowed)<8){issue('region-fully-protected','block-region',[part.id],'本区有效范围被保护或保留区域覆盖；未开放新的像素。');continue;}
    let materialAction:ReturnType<typeof partMaterialAction>;
    try{materialAction=partMaterialAction(part);}catch(error){issue('material-position-incompatible','block-region',[part.id],error instanceof Error?error.message:'位置与材质不相容');continue;}
    tasks.push({partId:part.id,name:part.name,sourceHash,surface:part.surface,material:userMaterial,mask:allowed,maskHash:await jointMaskHash(allowed),excludedPixels:maskArea(mask)-maskArea(allowed),role:role.value,mode:part.designMode||'linked',group:part.designGroup||'整体',note:part.designNote||'',authority:'confirmed-selected-region',materialAction});
  }
  for(const partId of Object.keys(input.observations||{}))if(!layers.some(layer=>layer.partId===partId))issue('orphaned-region-evidence','review',[partId],'该证据对应的像素部件已不在当前原图分区中，未据此创建部件。');
  const mixedLayerIds=new Set<string>();
  for(let i=0;i<layers.length;i++)for(let j=i+1;j<layers.length;j++){
    const a=layers[i],b=layers[j],area=partMaskIntersectionArea(a.mask,b.mask);if(!area)continue;
    const protection=a.isProtected?a:b.isProtected?b:undefined,retention=a.isRetained?a:b.isRetained?b:undefined;
    overlaps.push({a:a.partId,b:b.partId,area,relation:protection?'protection-priority':retention?'retention-priority':'unresolved-visible-boundary',...(protection||retention?{priorityPartId:(protection||retention)!.partId}:{})});
    if(!protection&&!retention&&area>=8)issue('visible-boundary-overlap','review',[a.partId,b.partId],'两个可见范围占用了相同像素，尚不能把它们称为已分开的材料层。');
    const frameAndTextile=a.role.value==='overlay-frame'&&b.role.value==='exposed-textile'||a.role.value==='exposed-textile'&&b.role.value==='overlay-frame';
    if(!protection&&!retention&&area>=8&&frameAndTextile){mixedLayerIds.add(a.partId);mixedLayerIds.add(b.partId);issue('overlapping-material-layers','block-region',[a.partId,b.partId],'骨架和露出织物的范围仍占用相同像素，需要拆分或逐层核对后分别绑定；角色名称不能代替分层证据。');}
  }
  for(const layer of layers)if(mixedLayerIds.has(layer.partId)){layer.boundaryStatus='needs-repair';layer.material={...layer.material,status:'mixed-unresolved',reason:'覆件与露出织物尚未分开范围，未形成可核实的单材质绑定'};delete layer.material.confirmed;delete layer.material.confirmation;}
  const verifiedEvidence=evidence.filter(item=>item.kind!=='user-confirmation'||!item.partId||!mixedLayerIds.has(item.partId));
  const coreChecks:JointCoreCheck[]=required.map(role=>{
    const matches=layers.filter(layer=>!layer.isProtected&&layer.role.value===role),confirmed=matches.filter(layer=>layer.boundaryStatus==='user-confirmed'&&layer.role.status==='user-confirmed');
    return {role,status:confirmed.length?'located':matches.length?'located-candidate':'unlocated-needs-review',partIds:matches.map(layer=>layer.partId),message:confirmed.length?'已有用户核对的对应范围；不代表其他部件均已定位':matches.length?'已有部件候选，边界和材料仍需核对':'核心部件尚未定位，需补查或补圈；不等于不能设计，也不阻断其他已确认区域'};
  });
  for(const check of coreChecks)if(check.status==='unlocated-needs-review')issue('core-component-unlocated','review',[],'未定位的'+check.role+'需要补查；不能把未找到当作原鞋没有该部件。');
  const summaries:JointMaterialSummary[]=(Object.keys(JOINT_MATERIAL_FAMILIES) as JointMaterialFamily[]).map(id=>{
    const entries=verifiedEvidence.filter(item=>family(item.material)===id),confirmed=entries.some(item=>item.kind==='user-confirmation'),coverage=input.sampleCoverage?.[id];
    if(coverage&&(!plain(coverage)||!Number.isInteger(coverage.patches)||!Number.isInteger(coverage.sourceGroups)||coverage.patches<0||coverage.sourceGroups<0))throw Error('联合分析的样本覆盖记录无效');
    return {id,label:JOINT_MATERIAL_FAMILIES[id],status:confirmed?'user-confirmed':entries.length?'initial-estimate':'undetermined',candidates:[...new Set(entries.map(item=>item.material))],evidence:entries,...(coverage?{sampleCoverage:{...coverage}}:{}),message:confirmed?'已有用户确认的本图部件材料；保留实际细分类，不将外观等同物理成分':entries.length?'仅为本张照片的材料初判，需结合具体部件核对':coverage?.patches===0?'当前缺少此类样本，材料仍待判断；不能据此说本鞋没有它':'当前照片证据不足，材料仍待判断；不能据此说本鞋没有它'};
  });
  return {version:JOINT_SHOE_ANALYSIS_VERSION,sourceHash,width,height,photoOverview:{status:input.photoOverview===undefined?'not-provided':'available',probeCount,usableProbeCount},materials:summaries,layerGraph:{layers,overlaps},coreChecks,issues,designTasks:tasks.filter(task=>!mixedLayerIds.has(task.partId))};
}

/** Rebuild against the current original/map/evidence. A changed pixel range,
 * correction or stale asynchronous result invalidates the old joint snapshot. */
export async function validateJointShoeAnalysis(value:unknown,currentInput:JointShoeAnalysisInput):Promise<boolean>{
  const canonical=(item:unknown):unknown=>Array.isArray(item)?item.map(canonical):plain(item)?Object.fromEntries(Object.keys(item).sort().map(key=>[key,canonical(item[key])])):item;
  try{return JSON.stringify(canonical(value))===JSON.stringify(canonical(await buildJointShoeAnalysis(currentInput)));}catch{return false;}
}
