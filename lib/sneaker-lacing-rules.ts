import {validateLaceEntityPlan, type LaceEntityPlan} from './lace-entity-plan.ts';
import {laceHoleBudgetSummary,originalLaceMethodPrompt, type LaceAttachmentContract, type LaceTreatment} from './lace-design.ts';
import {dNewEyeletMaterialRule,fixedLaceSupportRule} from './d-lace-evidence.ts';
import type {LaceDesignNeed} from './lace-design-need.ts';

/** R1 owns new-request lacing language. Old serializers remain for frozen historical cards.
 * Typed plan/attachment validators still own topology and permission checking. */
export function compileLockedLacingRules(input: {
  stage:'master'|'view'|'revision';treatment:LaceTreatment;
  plan?:LaceEntityPlan;attachment?:LaceAttachmentContract;need?:LaceDesignNeed;
  materialPolicy?:'fixed-support-v4153';
}): string {
  const {stage,treatment,plan,attachment,need}=input;
  if(stage!=='master') return `${stage==='revision'&&input.materialPolicy==='fixed-support-v4153'?fixedLaceSupportRule+'\n':''}${stage==='view'?'LACE STATE TRANSFER:':'NAMED LACING REVISION:'} 当前认可图是可见鞋带状态依据，旧动作和计划只核对身份。${stage==='view'?'只按目标角度迁移当前图真实可见的数量、颜色、规格、孔位、固定环、交叉顺序和收尾；不重规划、不补隐藏段或孔，不机械镜像内外侧。':'只执行本次点名修改；未点名原带、孔位与鞋身设计保持CURRENT_TARGET。孔位已明确认可而只改走线时，保留其位置、数量及固定环，只重接同一根完整B，不以初始站位提案删孔或补短绳。'}原快速系统与原固定件保持原样；每根新增/替换带恰有两个物理端，连续同色，遮挡不是分叉或新端头。每鞋每侧新增穿透上限5，派生不增加额度；旧图超限须先修主图。${plan?`已存实体身份=${plan.entities.map(e=>`${e.laceId}/${e.action}`).join('、')}，不是重新施工指令。`:''}`;
  if(!plan) return 'LACING ACTION: 本次未提供逐根实体合同，不新增或重规划鞋带；按原图及明确动作核对，不能假称连续性已验证。';
  const checked=validateLaceEntityPlan(plan,{treatment,...(attachment?{attachment}:{})});
  if(!checked.valid) throw Error(checked.issues.join('；'));
  if(treatment==='original'||treatment==='automatic') return 'LACING ACTION: 原鞋全部鞋带与闭合系统按原图逐根保持花色、数量、规格、穿法、端头与遮挡；不新增、换色、换规格、加孔或改穿法。LACE_ENTITY_PLAN_V1 role=preserved，仅核对原件。';
  const actions:Partial<Record<LaceTreatment,string>>={
    recolor:'仅把普通可拆A完整换为同规格单色带，沿原孔原路线。',
    'replace-gauge':'普通可拆A整根换为能穿原孔的单色相容规格；不扩孔、不新增孔或B。',
    'front-back':'A/B各用已确认的连续、不重叠原孔区段，各自穿系收尾；不共排、不交替占孔、不新增孔。',
    'double-existing':'A/B仅在原孔容量足够时共原孔，各自完整路线与收尾；不新增孔或金属件。原孔不能容纳时沿既有合同处理，不强塞。',
    'new-eyelets':'保留原带A＋一根完整独立外层B，按本稿新增孔→细黑绳环→B连接。粗带不直接穿孔。',
    'external-loops':'原闭合保留，获准独立小软环承接完整B，不改成金属孔或挂扣。',
    'external-hangers':'原闭合保留，获准独立小挂环承接完整B，不改成软环或金属孔。',
    'forefoot-wrap':'完整B仅经获准有空间的原孔跨前掌，不新增孔、不穿鞋底、不造硬质绑带。',
  };
  const sections=[`LACING ACTION: ${actions[treatment]||'仅执行本稿已验证动作。'}`,
    `LACE_ENTITY_PLAN_V1 treatment=${treatment}; originalSystem=${plan.originalSystem}。${plan.entities.map(e=>`${e.laceId}: action=${e.action}; color=${e.color.selectedColor||e.color.mode}; route=${e.route.mode}${e.route.originalRows?`; 原孔排=${e.route.originalRows.join(',')}`:''}`).join('\n')}。每只鞋分别有这些实体，左右鞋各自的A同色同规格、B同理；镜头旋转不交换A/B或前后。`,
    '单根连续性：新增或替换的每根带从唯一首端连续到唯一尾端，整根单色同规格、独立收尾；交叉只是上下遮挡。全部横档、斜段、回弯、结头及端头属于其自身，不残留旧色段冒充双带。中间不得凭空穿插出第三个绳头，不分叉、粘接、补短绳或增减根数。未被更换原带保留原花色；原快速绳、锁扣及导向件原色原路线，独立B不借它承力。'];
  if(plan.zones) sections.push(`CONFIRMED_LACE_ZONES_V1：每鞋原孔共${plan.zones.totalPairs}排，A仅用第1–${plan.zones.frontPairs}排，B仅用第${plan.zones.frontPairs+1}–${plan.zones.totalPairs}排；一排内外各1孔。两副鞋带共4根，左右各A+B。`);
  const a=attachment||plan.attachment;
  if(a){
    const summary=laceHoleBudgetSummary(a);
    sections.push(`LACE_ATTACHMENT_V1 sources=${a.sourceIds.join(',')}。站位数据（条件计划，不是照片测量）=${JSON.stringify(a.anchors.map(x=>({id:x.id,side:x.side,station:x.station,support:x.support,kind:x.kind,pair:x.pairId})))}。`);
    sections.push(`LACE_HOLE_BUDGET_V1 maxPerShoeSide=5：左右鞋各自内外侧累计新增穿透最多5；原孔不计，同孔跨视图不重复，固定环有几个穿透就计几个，未知安装不计零。状态=${summary.status}；计划额度=${JSON.stringify(summary.perSide||{})}；实体孔与安装分配=${JSON.stringify(a.holeBudget||null)}。额度不是结构安全或实际画面验收。`);
  }
  if(treatment==='new-eyelets'&&a?.originalMethod){
    sections.push(originalLaceMethodPrompt(a));
  }else if(treatment==='new-eyelets'&&a?.fixing){
    const b=plan.entities.find(e=>e.laceId==='B')!;
    sections.push(`BLACK_CORD_FIXING_V1：连接件数据=${JSON.stringify(a.fixing.loops)}。每个新增孔只穿细小黑绳并露出固定环，B只经过黑环折返；黑环是固定件，不能冒充第三根跨脚背鞋带。${dNewEyeletMaterialRule}`);
    sections.push(`ONE_ADDED_LACE_V4116：端到端追踪=${[b.ends[0].endId,...b.route.visits.map(v=>v.viaLoopId||v.anchorId),b.ends[1].endId].join(' → ')}。新增B恰好一根，全部弧段与回程归属此链。`);
    sections.push('LACE_METHOD_EXECUTION_V1 APPROVED_PHOTO_V4114 / RESTORED_LACE_ROUTE_V4115：读取用户明确认可照片的走线及固定点放大裁切，只借连接、回弯和绳体层次，鞋型及原标只看目标原鞋，B用本稿颜色。A及原孔原穿法独立完整保留；新孔排与原孔排之间保留清楚、连续的皮面间隔。B全部位于A上方，不能把B穿进原A的孔排、不钻A下方、不与A交替编织。APPROVED_OUTER_ROUTE_V1：适配各鞋型，不限Dunk；沿本稿有序链的两路交替跨舌、前端连接向后回程，前端完整跨接与回弯，同色来去两腿及圆弯，不能简化成常规短X或同侧长直线/三角形/多边形，不绕领口后跟。每个采用固定点承接B，不留孤立环。rear仅指最后一排原系带孔邻近。四站不是所有鞋固定模板，按本鞋真实支撑适配。不要求一张侧图露出整只鞋两侧所有孔、环和绳；隐藏侧与端头按视角遮挡，不为露出它们改镜头或搬到外侧。可见支撑不成立则整套新增孔、环与B一起取消并保留原闭合，不留空挂件；未知背面工程或不可见端头不等于可见路线不成立。');
  }
  if(need) sections.push(`LACE_DESIGN_NEED_V1 basis=${need.basis}：${need.objective}。${need.bodyRelation}。不加对照=${need.withoutAddition}。${need.acceptance}。这是本稿职责，不另定义动作与孔位。`);
  sections.push('原鞋眼承载片、品牌条、裁片、缝线及孔的几何保持，不新造、延长、翻折承载片或品牌条。生成图仍须逐鞋逐侧核对，隐藏工程与承力需实物确认，不在图上输出检查文字。');
  return sections.join('\n');
}
