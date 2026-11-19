import type { SpatialGoal, StructureFamilyId } from './structure-space-plan';
import { approvedOuterLaceStations, buildLaceAttachmentContract, type LaceAttachmentContract, type LaceTreatment, type LaceVisualRole, type LaceOriginalSystem } from './lace-design.ts';
import type { BodyDesignPlan } from './design-body-plan';

/** Concept route follows the executed body plan. Positions are conditional stations, not detected anatomy. */
export function buildBodyLaceAttachment(treatment: LaceTreatment, role: LaceVisualRole, input: {bodyPlan:BodyDesignPlan; originalHoleRows?:number; originalSystem?:LaceOriginalSystem; sourceIds?:string[]; spatialGoal?:SpatialGoal; structureFamilyIds?:StructureFamilyId[]; metalEyelets?:boolean}): LaceAttachmentContract | undefined {
  if (!['external-loops','external-hangers','new-eyelets'].includes(treatment)) return buildLaceAttachmentContract(treatment,role,input);
  const regions=input.bodyPlan.primaryRegions.length?input.bodyPlan.primaryRegions:input.bodyPlan.supportRegions;
  type Station = 'front'|'mid-front'|'mid'|'mid-rear'|'rear';
  let stations:Station[], visualShape:'open-diagonal'|'crossed-fan'|'long-span-z'|'single-bridge'|'continuous-return-arcs';
  if (input.spatialGoal==='add-forefoot-volume') {stations=input.structureFamilyIds?.includes('existing_forefoot_strap_plus_lacing')?['mid','rear']:['front','mid-front'];visualShape='crossed-fan';}
  else if (input.spatialGoal==='preserve-air') {stations=['front','rear'];visualShape='open-diagonal';}
  else if (input.spatialGoal==='connect-motion') {stations=['front','mid','rear'];visualShape='long-span-z';}
  else if (input.spatialGoal==='rhythm-contrast') {stations=['mid-front','rear'];visualShape='crossed-fan';}
  else if (regions.some(id=>id==='toe'||id==='forefoot') && !regions.includes('heel')) {stations=['mid','rear'];visualShape='crossed-fan';}
  else if (regions.some(id=>id==='heel'||id==='quarter') && !regions.includes('toe')) {stations=['front','mid'];visualShape='open-diagonal';}
  else if (regions.includes('sidewall')) {stations=['front','mid','rear'];visualShape='long-span-z';}
  else if (regions.length>2 || input.bodyPlan.scale.includes('大尺度')) {stations=['front','rear'];visualShape='open-diagonal';}
  else if (input.bodyPlan.grouping.includes('主图形')) {stations=['mid-front','mid-rear'];visualShape='crossed-fan';}
  else {stations=['front','mid','rear'];visualShape='long-span-z';}
  // A conditional proposal, never detected anatomy or a universal four-hole template.
  // New-hole stations follow lacing construction. Paint coverage is unrelated.
  if (treatment==='new-eyelets') {
    stations=approvedOuterLaceStations(input.originalHoleRows);
    visualShape='continuous-return-arcs';
  }
  // The reviewed D examples of separate loops/hangers show a front U and
  // crossings above the original closure. Do not turn their method into a
  // made-up Z route just because another body composition was selected.
  if (treatment!=='new-eyelets' && ['N140','N142','N147','N149','N160','N166','N167'].some(id=>input.sourceIds?.includes(id))) visualShape='crossed-fan';
  const anchors=stations.flatMap((station,index)=>(['lateral','medial'] as const).map(side=>({
    id:`${side}-${station}`,pairId:`pair-${index+1}`,station,side,
    kind:treatment==='new-eyelets'?'reinforced-metal-eyelet' as const:treatment==='external-hangers'?'small-hanger' as const:'soft-loop' as const,
    support:treatment==='new-eyelets'?'closed-panel' as const:'solid-reinforcement' as const,
    position:'reinforcement-edge-station' as const,evidence:'target-check-required' as const,scope:'individual-visible-anchor' as const,
  })));
  const holes:NonNullable<LaceAttachmentContract['holeBudget']>['holes']=[];
  const allocations:NonNullable<LaceAttachmentContract['holeBudget']>['allocations']=[];
  for (const shoe of ['left','right'] as const) for (const anchor of anchors) {
    const holeId=`${anchor.id}-penetration-1`;
    if (treatment==='new-eyelets') holes.push({id:holeId,shoe,side:anchor.side,origin:'new',evidence:'planned'});
    allocations.push({anchorId:anchor.id,shoe,side:anchor.side,holeIds:treatment==='new-eyelets'?[holeId]:[],reservedNewHoles:treatment==='new-eyelets'?0:stations.length<=2?2:1});
  }
  // One continuous A-to-B run visits every declared support exactly once.
  // Alternating sides makes the crossings projections, never cord branches.
  const orderedAnchorIds = anchors.map(anchor=>anchor.id);
  return buildLaceAttachmentContract(treatment,role,{approvedPhotoRoute:treatment==='new-eyelets',blackCordFixing:treatment==='new-eyelets',originalSystem:input.originalSystem,sourceIds:input.sourceIds,anchors,
    path:{visualShape,orderedAnchorIds,topology:'cross-tongue-overlay'},
    holeBudget:{version:1,maxPerShoeSide:5,review:'image-review-required',holes,allocations}});
}
