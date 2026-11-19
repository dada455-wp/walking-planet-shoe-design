import{buildLaceAttachmentContract,validateLaceAttachmentContract,type LaceAttachmentContract,type LaceAnchorContract,type LaceOriginalSystem,type LaceVisualRole}from'./lace-design.ts';
import{buildLaceEntityPlan}from'./lace-entity-plan.ts';
import{isOriginalLaceMethod,ORIGINAL_LACE_METHOD_VERSION,ORIGINAL_LACE_SOURCES}from'./original-lace-data.ts';
import type{DesignHypothesis}from'./design-hypothesis';
import{confirmedLaceSupportMaterial,laceMaterialActionIssue,type LaceMaterialContext}from'./d-lace-evidence.ts';

export function explicitlyRequestedMetalEyelets(raw:string):boolean{
 return /(?:鞋带|新增孔|固定孔|打孔|孔缘|孔眼)[^。；\n]{0,24}金属(?:孔眼|眼扣|护边)|金属(?:孔眼|眼扣)(?:固定|护边)/u.test(raw)&&!/(?:不|不要|禁止|避免|不用|无需|不加)(?:使用|增加|新增|加)?金属(?:孔眼|眼扣|护边)/u.test(raw);
}
type Options={targetOriginalHash:string;originalSystem?:LaceOriginalSystem;role?:LaceVisualRole;metalEyelets?:boolean;confirmedAnchors?:LaceAnchorContract[];orderedAnchorIds?:string[];supportMaterial?:'leather'|'synthetic'};
/** New plans only. Two support groups mean two anatomical sides, never two physical holes. */
export function buildOriginalLaceAttachment(options:Options):LaceAttachmentContract{
 if(!/^[a-f0-9]{64}$/.test(options.targetOriginalHash))throw Error('原始鞋带方法缺少对应原鞋摘要');
 if(options.supportMaterial!==undefined&&!['leather','synthetic'].includes(options.supportMaterial))throw Error('新增孔固定支撑不是已确认皮革或合成革');
 const confirmed=!!options.confirmedAnchors?.length,sourceId=options.metalEyelets?'N005':'N073';
 const method={version:ORIGINAL_LACE_METHOD_VERSION,sourceId,sha256:ORIGINAL_LACE_SOURCES[sourceId].sha256,targetOriginalHash:options.targetOriginalHash,layout:confirmed?'confirmed-anchors':'conditional-support-groups',evidence:confirmed?'user-confirmed':'not-measured',holeEdge:options.metalEyelets?'explicit-metal-eyelet':'cord-hole',...(options.supportMaterial?{supportMaterial:options.supportMaterial}:{})} as const;
 const anchors: LaceAnchorContract[]=confirmed?options.confirmedAnchors!.map(a=>({...a})):['lateral','medial'].map(side=>({id:side+'-existing-leather-corridor',kind:options.metalEyelets?'reinforced-metal-eyelet':'reinforced-cord-hole',support:'closed-panel',position:'reinforcement-edge-station',side:side as 'lateral'|'medial',evidence:'target-check-required',scope:'visible-support-group',pairId:'matching-existing-eyestay-corridors'}));
 const holes:NonNullable<LaceAttachmentContract['holeBudget']>['holes']=[];
 const allocations:NonNullable<LaceAttachmentContract['holeBudget']>['allocations']=[];
 for(const shoe of ['left','right'] as const)for(const a of anchors){const ids=confirmed?[a.id+'-new-penetration']:[];for(const id of ids)holes.push({id,shoe,side:a.side,origin:'new',evidence:'planned'});allocations.push({anchorId:a.id,shoe,side:a.side,holeIds:ids,reservedNewHoles:confirmed?0:5});}
 const result=buildLaceAttachmentContract('new-eyelets',options.role||'support',{originalMethod:method,blackCordFixing:true,originalSystem:options.originalSystem||'ordinary',sourceIds:[sourceId],anchors,path:{topology:'cross-tongue-overlay',hiddenRouting:'source-visible-only',orderedAnchorIds:options.orderedAnchorIds||anchors.map(a=>a.id)},holeBudget:{version:1,maxPerShoeSide:5,review:'image-review-required',holes,allocations}})!;
 const checked=validateLaceAttachmentContract(result);if(!checked.valid)throw Error(checked.issues.join('；'));
 return result;
}
/** Called once for a new V4.139 draft; never invoked when parsing or retrying an old saved card. */
export function compileOriginalLaceMethod(h:DesignHypothesis,targetOriginalHash:string,materialContext?:LaceMaterialContext):DesignHypothesis{
 if(h.lace?.treatment!=='new-eyelets'||h.lace.attachment?.originalMethod)return h;
 const materialIssue=materialContext&&laceMaterialActionIssue('new-eyelets',[],materialContext);
 if(materialIssue)throw Error(materialIssue);
 const old=h.lace,originalSystem=old.entityPlan?.originalSystem||old.attachment?.originalSystem||'unknown';
 const attachment=buildOriginalLaceAttachment({targetOriginalHash,originalSystem,role:old.role,metalEyelets:explicitlyRequestedMetalEyelets(h.intentContract?.raw||h.intent||''),...(materialContext?{supportMaterial:confirmedLaceSupportMaterial(materialContext)}:{})});
 const b=old.entityPlan?.entities.find(e=>e.laceId==='B');
 const entityPlan=buildLaceEntityPlan('new-eyelets',{attachment,originalSystem,role:old.role,selectedColor:b?.color.selectedColor?{B:b.color.selectedColor}:undefined});
 return {...h,lace:{...old,attachment,entityPlan},layers:h.layers?.map(l=>l.medium==='physical-lace'?{...l,instruction:'原带保留，新增完整单色B只由独立细黑绳固定环承接；只执行本稿唯一原D连接方法，不从绘画构图生成孔位或另一套穿法。'}:l)};
}
const stable=(v:unknown):string=>Array.isArray(v)?'['+v.map(stable).join(',')+']':v&&typeof v==='object'?'{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+stable((v as Record<string,unknown>)[k])).join(',')+'}':JSON.stringify(v)||'undefined';
/** Transport check recomputes the entire new contract and binds it to the target original. */
export function originalLaceMethodRequestIssues(attachment:LaceAttachmentContract|undefined,context:{targetOriginalHash:string;intent?:string;requireSupportMaterial?:boolean}):string[]{
 if(!attachment||!isOriginalLaceMethod(attachment.originalMethod))return ['新稿缺少原D固定细绳方法'];
 const m=attachment.originalMethod;
 if(m.targetOriginalHash!==context.targetOriginalHash)return ['鞋带方法与当前原鞋不一致'];
 if(context.requireSupportMaterial&&!m.supportMaterial)return ['新稿缺少本鞋固定支撑的独立皮革／合成革确认'];
 if(m.holeEdge==='explicit-metal-eyelet'&&!explicitlyRequestedMetalEyelets(context.intent||''))return ['金属孔眼未获本次明确采用'];
 try{const expected=buildOriginalLaceAttachment({targetOriginalHash:context.targetOriginalHash,originalSystem:attachment.originalSystem,role:attachment.role,metalEyelets:m.holeEdge==='explicit-metal-eyelet',...(m.supportMaterial?{supportMaterial:m.supportMaterial}:{}),...(m.layout==='confirmed-anchors'?{confirmedAnchors:attachment.anchors,orderedAnchorIds:attachment.path.orderedAnchorIds}:{})});return stable(expected)===stable(attachment)?[]:['鞋带条件支撑、来源、独立细绳或孔预算与新稿方法不一致'];}catch(e){return [e instanceof Error?e.message:'鞋带方法校验失败'];}
}
