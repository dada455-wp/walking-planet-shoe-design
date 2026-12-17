import existingBoards from './reference-boards-v477.json' with {type:'json'};
import existingObservations from './reference-review-v475.json' with {type:'json'};
import existingBoardColors from './reference-board-colors-v4148.json' with {type:'json'};
import fReferences from './reference-f-v4166.json' with {type:'json'};
const boards=[...existingBoards,...fReferences.boards];
const observations=[...existingObservations,...fReferences.reviews];
const sampledBoardColors={...existingBoardColors,...fReferences.palette};
import type {ColorDna, ColorRelationKey} from './color-dna.ts';
import {validateReferenceImagePlan,type ReferenceImagePlan} from './reference-image-plan.ts';
import {ORIGINAL_DETAIL_BOARD_ROLE,detailEvidenceHash} from './original-detail-review.ts';
import {MANUAL_PART_MAP_ROLE} from './manual-shoe-parts.ts';
import {DESIGN_EXECUTION_REVISION} from './design-request-revision.ts';

export const ORIGINAL_ONLY_MASTER_REVISION=159;
export const DESIGN_REQUEST_REVISION=DESIGN_EXECUTION_REVISION;
export const VISUAL_REFERENCE_POLICY='visual-reference-v4139' as const;
export const RELATIONSHIP_ONLY_REFERENCE_POLICY='relationship-only-v482' as const;
const marker=/【构图参考:(auto|free|N\d{3})】/;
export function referenceChoice(raw:string){return raw.match(marker)?.[1]||'auto';}
export function referenceIntentText(raw:string){return raw.replace(marker,'').trim();}
export function replaceReferenceChoice(raw:string,choice:string){if(!/^(auto|free|N\d{3})$/.test(choice))throw Error('参考选择无法读取');return referenceIntentText(raw)+(choice==='auto'?'':`\n【构图参考:${choice}】`);}
export const visualReferenceChoices=boards.map(b=>({id:b.sourceIds[0],ids:b.sourceIds,url:b.url,sha256:b.sha256,description:observations.find(o=>o.sha256===b.sha256)?.observed||'完整构图参考'}));
export function visualReferenceSources<T extends {sourceId:string;sha256:string}>(sources:readonly T[],choice:string){return sources.filter(s=>boards.some(b=>b.sha256===s.sha256&&b.sourceIds.includes(s.sourceId)&&(!choice.startsWith('N')||b.sourceIds.includes(choice))));}
/** Earlier board swatches are sampled; F swatches are approximate reviewed colour
 * cues, not measured percentages. Neither establishes the target paint formula. */
export function selectedReferencePalette(plan:ReferenceImagePlan,relations:readonly ColorRelationKey[]=[]):ColorDna {
 const colors=(sampledBoardColors as Record<string,string[]>)[plan.boardSha256];
 if(!colors?.length)throw Error(`参考 ${plan.sourceId} 的配色记录缺失，请刷新后重试。尚未调用生图。`);
 const observed=observations.find(o=>o.sha256===plan.sourceSha256)?.observed;
 const first=Number.parseInt(colors[0].slice(1),16);
 const light=((first>>16)*.299+((first>>8)&255)*.587+(first&255)*.114)>=128;
 return {
  name:`${plan.sourceId} 参考配色`,base:light?'white':'black',sourceKind:'library',sourceKey:`selected-board:${plan.boardSha256}`,sourceId:plan.sourceId,
  colors:colors.join('、'),ratio:'原参考主次色关系转译到本鞋已选位置',
  placement:'沿授权相容载体落实主辅色；逐区指定色优先',
  finish:'按目标材质及任务工艺',
  colorRelation:observed||'依参考成品图核对主辅色与局部点色',
  relationKey:relations[0],
 };
}

export function visualReferenceFields(draft:{referenceInputPolicy?:string;referenceImagePlan?:ReferenceImagePlan}):Record<string,string>{return draft.referenceInputPolicy===VISUAL_REFERENCE_POLICY&&draft.referenceImagePlan?{visualReferencePlan:JSON.stringify(draft.referenceImagePlan)}:{};}
export function newMasterSourceFields(draft:{clientBuild?:string;targetOriginalHash?:string;referenceInputPolicy?:string;referenceImagePlan?:ReferenceImagePlan;designHypothesis?:{intentContract?:{raw?:string};intent?:string}}):Record<string,string>{return Number((draft.clientBuild||'').replace('V4.',''))>=139?{...visualReferenceFields(draft),...(Number((draft.clientBuild||'').replace('V4.',''))>=153?{laceMaterialPolicy:'fixed-support-v4153'}:{}),targetOriginalHash:draft.targetOriginalHash||'',laceMethodIntent:draft.designHypothesis?.intentContract?.raw||draft.designHypothesis?.intent||''}:{};}

/** The reference plan is retained for reading in the workspace, never as image input. */
export async function validateOriginalOnlyMasterInput(
 policy:unknown,roles:readonly string[],sourceHash:unknown,hasCreativeReference:boolean,files?:readonly Blob[],
){
 if(policy!==RELATIONSHIP_ONLY_REFERENCE_POLICY||hasCreativeReference||
  roles[0]!=='ORIGINAL_LEFT_OUTER'||roles.slice(1).some(role=>role!==ORIGINAL_DETAIL_BOARD_ROLE&&role!==MANUAL_PART_MAP_ROLE))
   throw Error('新主图只接收本款左外侧原鞋、原鞋细节与选区证据。请刷新后新建设计，尚未调用生图。');
 if(typeof sourceHash!=='string'||!/^[a-f0-9]{64}$/.test(sourceHash))throw Error('本稿缺少原鞋绑定，请重新确认本款原鞋。尚未调用生图。');
 if(!files)return;
 if(files.length!==roles.length)throw Error('本稿原鞋与附件顺序不匹配，尚未调用生图。');
 const actual=await detailEvidenceHash(files[0]);
 if(actual!==sourceHash)throw Error('实际发送的照片不是本稿绑定的左外侧原鞋，尚未调用生图。');
}
export async function validateVisualReferenceInput(raw:unknown,roles:string[],images:File[],prepareOnly:boolean){
 const count=roles.filter(r=>r==='DESIGN_REFERENCE').length;
 if(raw===null||raw===undefined||raw===''){if(count)throw Error('参考图片没有对应的冻结来源');return undefined;}
 if(typeof raw!=='string'||raw.length>1600)throw Error('参考来源记录无效');
 const plan=JSON.parse(raw) as ReferenceImagePlan;
 if(!validateReferenceImagePlan(plan)||count!==1)throw Error('参考来源、图片数量或构图板不匹配');
 if(!prepareOnly){const file=images[roles.indexOf('DESIGN_REFERENCE')];if(!file)throw Error('缺少本款已选参考图');const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',await file.arrayBuffer()))].map(n=>n.toString(16).padStart(2,'0')).join('');if(hash!==plan.boardSha256)throw Error('参考图片内容与冻结来源不一致');}
 return plan;
}
export const visualReferenceInstruction='VISUAL_REFERENCE_V1：将本稿选定参考中的主视觉、辅助、安静面、相对尺度、边缘及工艺关系，重新组织到各自授权载体。颜色服从本稿唯一色组和明确指定色；不能用一套通用填底色或描线任务替换已有主形。参考图与局部均只解释同一构图，身份与原鞋结构由唯一原鞋规则负责。';

export const selectedVisualReferenceInstruction='MANUAL_VISUAL_REFERENCE_V1：用指定完成稿的主辅配色与视觉角色，按功能映射到原鞋已选且材质相容的位置。按任务卡落位与工艺，缺少同类部件时用已授权载体转译同一色彩关系，指定颜色优先。采样色只作色彩证据，结合参考成品图核对主色和小面积强调色。';
