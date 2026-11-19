import type {ReferenceDesignProgram} from './design-reference-program';
import type {DesignHypothesis} from './design-hypothesis';
import type {ColorDna} from './color-dna';
import {intentColorFamily} from './design-intent-contract.ts';

/** These are authored color arrangements on the TARGET shoe, not new reference images. */
export const panelColorLayouts=[
 {id:'front-weight',name:'前部整片主色',main:['toe','forefoot'],accent:['heel'],instruction:'前部完整实体片承担主色，中腰用辅助色稳定，后部少量同色呼应'},
 {id:'rear-weight',name:'后部整片配重',main:['quarter','heel'],accent:['toe'],instruction:'后腰与独立后跟实体片承担主色，前掌和中腰用辅助色承托'},
 {id:'body-shell',name:'主体整片统一',main:['forefoot','midfoot','quarter'],accent:['heel'],instruction:'鞋身相邻实体片归成统一主色块，鞋头/后跟用另一色阶收束'},
 {id:'separate-masses',name:'前后块面与中段对照',main:['forefoot','quarter'],accent:['heel'],instruction:'前后原有覆片使用同一主色，中段整片辅助色形成大面积对照'},
 {id:'central-mass',name:'中段整片重心',main:['midfoot','quarter'],accent:['forefoot'],instruction:'中腰至后腰完整色块建立重心，前端用辅助色与小面积强调平衡'},
 {id:'tonal-shell',name:'同色整片明暗',main:['midfoot','forefoot'],accent:['heel'],instruction:'完整原片按本稿同族明暗形成连续体量，层级靠原有片面大小与光泽，不画新分割线'},
] as const;
export const isPanelColorProgram=(id='')=>id.startsWith('target-panel-color:');
const positive=(text:string)=>text.replace(/(?:不要|不用|禁止|避免|不做|不加)[^，。；;\n]*/gu,'');
export function panelColorRequested(intent:string){return /(?:整块|整片|整体|分片|裁片)改色|(?:按|利用|依据)[^，。；]{0,12}(?:结构|裁片)[^，。；]{0,10}(?:配色|改色)/u.test(positive(intent));}
export const panelColorCapabilities={'panel-color':{formKeys:['existing-panel-color-map'],craftKeys:['precision-mask','opaque-brush-field']}};
export const structuralPanelPrograms:ReferenceDesignProgram[]=panelColorLayouts.map(layout=>({
 id:`target-panel-color:${layout.id}`,sourceKind:'target-structure',sourceIds:[],selectable:true,capabilityStatus:'surface-supported',mechanismKeys:['panel-architecture','cross-panel-color-field'],
 grammar:[{id:'panel-colors',key:'panel-color',role:'primary',medium:'surface',supported:true,carrierRoles:['upper','sidewall'],dependsOn:[],
  instruction:`PANEL_COLOR_V1 ${layout.id}：${layout.instruction}。原完整实体片外缘是施工外边界，片内按既定色役和区域指定色连续落色；绘画分界不新增裁片或缝线，不以斜条、飘带或描边代替色面。细密绗缝只保留原结构。平整完整色面本身就是成稿，不加装饰来证明完成。点睛仅按独立保存层。`}],
 palette:{relationKeys:layout.id==='tonal-shell'?['tonal-material-depth','achromatic-value','earth-muted']:['unequal-contrast','neutral-accent','fore-aft-temperature','earth-muted','metallic','pastel-multi','achromatic-value','dark-luminous','near-white-technical'],spatialRoles:[],instruction:'沿用本稿配色与区域指定色，只把颜色重新落到原裁片；主辅面积按原片大小，不按参考鞋比例。'},
 coverage:{allowed:['broad','all-eligible'],baseRole:'flexible',sourceObserved:'当前目标原鞋的条件构图提案，不是参考鞋测量'},
 density:{kind:'quiet',instruction:'完整色块与安静面为主；不自动叠加条纹、纹样、飞溅、做旧或符号。'},
 closure:{role:'optional',compatibleActions:['original'],instruction:'鞋带继续按独立动作，不能取代鞋身块面'},
 carrierConditions:['仅所选位置中的相容实体片，实际边界由生成模型读原图核对；网面与实体覆件分层','没有宽实体片时此路线不适用，不把网面涂实或造新片'],
 sideRoles:[],unknowns:['没有自动分割或面积测量，附着耐折待实物验证'],exclusions:['保护件与原标身份按独立合同；参考样鞋不进入图片输入'],
}));

const continuousFields:Record<string,{shape:string;area:string}>={
 'front-weight':{shape:'前部是一块圆钝宽色域，自鞋面上缘展开至下缘，向中足以单一宽弧收束；后部是完整安静对照，不接成长尾',area:'前部主色域建议占获准连续面55–70%，其余为低信息对照'},
 'rear-weight':{shape:'后部是一块直立、圆钝的宽色域，上下展开，向中足用凹弧收束；前部低信息，不从鞋头拉线到鞋跟',area:'后部主色域建议占获准连续面55–70%，前部为完整对照'},
 'body-shell':{shape:'相容连续鞋身整面统一主色，颜色从真实上边界落实到下边界；其他色役只在独立端片或明确区域使用，不在宽面上画飘带',area:'主色覆盖本稿获准连续鞋身整面；真实独立辅片按原边界另配色'},
 'separate-masses':{shape:'前后各为一块圆钝宽色面，中段留一块完整低信息对照；两端上下展开，不能用尖尾斜带连接',area:'前后两块合计建议占获准连续面60–75%，中段占25–40%'},
 'central-mass':{shape:'中部是一个宽厚、钝端的不规则闭合色面，向上和向下展开，前后以简洁弧界收束；两端安静，不沿鞋底平行拉带',area:'中部主色面建议占获准连续面55–70%，在该面可用高度内充分展开'},
 'tonal-shell':{shape:'连续鞋身整面为同族主色，明暗服从原鞋体积起伏，真实独立覆件才用同族深浅；没有独立方向条、碎片或描边',area:'获准连续面完整落色，深浅表示体量而非切成多条色带'},
};
export type PanelColorPlan={version:1;layoutId:string;name:string;groups:{resources:string[];role:'主体'|'辅助'|'强调';task:string;color?:string}[];review:string[];continuousField?:{shape:string;area:string};paletteRoles?:{main:string;support:string;accent:string};regionColors?:Record<string,string>};
export function isPanelColorPlan(v:unknown):v is PanelColorPlan{
 if(!v||typeof v!=='object')return false;const p=v as PanelColorPlan;
 return p.version===1&&typeof p.layoutId==='string'&&typeof p.name==='string'&&Array.isArray(p.groups)&&p.groups.every(g=>g&&Array.isArray(g.resources)&&g.resources.every(r=>typeof r==='string')&&['主体','辅助','强调'].includes(g.role)&&typeof g.task==='string'&&(g.color===undefined||typeof g.color==='string'))&&Array.isArray(p.review)&&p.review.every(s=>typeof s==='string')&&(!p.continuousField||typeof p.continuousField.shape==='string'&&typeof p.continuousField.area==='string')&&(!p.paletteRoles||['main','support','accent'].every(k=>typeof p.paletteRoles![k as keyof typeof p.paletteRoles]==='string'))&&(!p.regionColors||typeof p.regionColors==='object'&&Object.values(p.regionColors).every(c=>typeof c==='string'));
}
export function panelColorPlan(h:DesignHypothesis,color?:ColorDna):PanelColorPlan|undefined{
 const layout=panelColorLayouts.find(l=>h.referenceProgram?.id===`target-panel-color:${l.id}`);if(!layout)return;
 const layers=h.layers?.filter(l=>l.medium==='surface'&&l.resourceIds.some(r=>r.startsWith('region:'))) || [];
 const resources=[...new Set(layers.flatMap(l=>l.resourceIds).filter(r=>r.startsWith('region:')))];
 const main=resources.filter(r=>(layout.main as readonly string[]).includes(r.slice(7)));
 if(!main.length&&resources.length)main.push(resources.find(r=>r!=='region:sidewall')||resources[0]);
 const accent=resources.filter(r=>(layout.accent as readonly string[]).includes(r.slice(7))&&!main.includes(r));
 const support=resources.filter(r=>!main.includes(r)&&!accent.includes(r));
 const tokens=[...new Set((color?.structuredColors?.length?color.structuredColors.map(c=>c.name):color?.colors.split(/[＋+、，,]/u)||[]).map(s=>s.trim()).filter(Boolean))];
 const preferred=h.intentContract?.globalColors.primaryTokens||[];
 const explicit=tokens.find(t=>preferred.some(p=>intentColorFamily(p)===intentColorFamily(t)));
 const fresh=tokens.filter(t=>!/^原/u.test(t));
 const choices=fresh.length?fresh:tokens;
 const mainColor=explicit||choices[panelColorLayouts.indexOf(layout)%Math.max(1,choices.length)];
 const supportColor=tokens.find(t=>t!==mainColor)||mainColor;
 const paletteRoles=mainColor?{main:mainColor,support:supportColor,accent:tokens.find(t=>t!==mainColor&&t!==supportColor)||mainColor}:undefined;
 const colorFor=(role:string)=>paletteRoles?.[role==='主体'?'main':role==='辅助'?'support':'accent'];
 const regionColors:Record<string,string>={};
 for(const d of h.intentContract?.scopedDirectives||[])if(['any','outer','both'].includes(d.scope.side)&&['any','left','both'].includes(d.scope.foot)&&d.colors.requestedTokens.length)
  for(const resource of resources)if(d.scope.regions.includes(resource.slice(7) as typeof d.scope.regions[number])||d.scope.regions.includes('upper')&&['forefoot','midfoot','quarter'].includes(resource.slice(7)))regionColors[resource]=d.colors.requestedTokens.join('＋');
 return {version:1,layoutId:layout.id,name:layout.name,continuousField:continuousFields[layout.id],paletteRoles,regionColors,groups:[
  {resources:main,role:'主体' as const,task:'本稿主色落满该组获准实体面；与辅助跨同一宽面时用完整色域相接，不造片边'},
  {resources:support,role:'辅助' as const,task:'辅助色/低信息色阶承托主色，跨区域的同一宽面不逐区重复分色'},
  {resources:accent,role:'强调' as const,task:'同色呼应仅占小面积；没有独立小片时并入辅助，不切碎宽面'},
 ].filter(g=>g.resources.length).map(g=>({...g,...(colorFor(g.role)?{color:colorFor(g.role)}:{})})),review:['隐藏所有新增纹样后，整色与原结构是否已构成完整设计？','色面是否在获准面内连续成立，而非新增裁片缝、多道斜条或碎纹？']};
}
export function panelColorPlanPrompt(plan:PanelColorPlan){return `PANEL_COLOR_MAP_V1 ${plan.layoutId}：${plan.groups.map(g=>`${g.role}@${g.resources.map(r=>r+((plan.regionColors?.[r]||g.color)?'用'+(plan.regionColors?.[r]||g.color):'')).join('+')}=${g.task}`).join('；')}。区域指定色优先，只用唯一配色合同；同色面可整体统一，不要求每片不同色。`}
