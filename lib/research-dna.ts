const data = {"schema":"","methodCount":0,"sourceProjects":0,"sourceImageCount":0,"imagePolicy":"","rows":[]} as unknown as {"schema":string;"methodCount":number;"sourceProjects":number;"sourceImageCount":number;"imagePolicy":string;"rows":({"id":string;"theme":string;"sourceType":string;"brand":string;"source":{"url":string;"author":string;"title":string;"date_visible":string;"rights":string;"evidence":string};"images":({"index":number;"sha256":string;"width":number;"height":number;"role":string;"fact":string;"nativeLimit":string})[];"observation":{"palette":string;"motifs":string;"layout":string;"status":string};"reconstruction":{"status":string;"methodId":string;"name":string;"grammar":string;"mechanism":string;"construction":string;"variants":({"id":string;"instruction":string;"palette":{"key":string;"roles":{"ground":number;"main":number;"accent":number};"instruction":string}})[];"changedDimensions":(string)[];"regions":(string)[];"logoExclusion":string;"craftLimits":(string)[];"rightsReview":string;"sourceImages":string;"allowSourceCopy":boolean;"allowPhotoInput":boolean;"productionReady":boolean;"executionDetail":{"geometry":string;"check":string;"coverage":string;"status":string}}})[]};
import type {ReferenceDesignProgram} from './design-reference-program';
import type {ColorRelationKey} from './color-dna';
export const researchDna=data;
export const researchDnaCapabilities={
 'figure-ground':{formKeys:['structure-color-hierarchy','panel-collage'],craftKeys:['precision-mask','tonal-finish']},
 'density-field':{formKeys:['surface-texture-field','tonal-shadow-pattern'],craftKeys:['controlled-splatter','transparent-airbrush','repeat-pattern']},
};
const token=/【资料DNA:(research-[a-z0-9-]+);axis=([012])】/g;
export function researchDnaSelection(intent:string){const m=[...intent.matchAll(token)].at(-1);return m?{id:m[1],axis:Number(m[2]),programId:`${m[1]}-layout-${m[2]}`}:undefined;}
export function setResearchDnaSelection(intent:string,id:string,axis=0){return `${intent.replace(token,'').replace(/【开放方法:[^】]+】/g,'').trim()}${id?`\n【资料DNA:${id};axis=${axis}】`:''}`.trim();}
// Only independent reconstruction enters execution. Photo observations and provenance stay in the research UI.
export const researchDnaPrograms:ReferenceDesignProgram[]=data.rows.flatMap(row=>row.reconstruction.variants.map(v=>{
 const r=row.reconstruction;
 return {id:`${r.methodId}-${v.id}`,sourceKind:'reviewed-image',selectable:true,capabilityStatus:'surface-supported',sourceIds:[row.id],
 mechanismKeys:[r.mechanism,...(r.grammar==='repeat'?['motif-field']:r.grammar==='density-field'?['density-matrix']:['cross-panel-color-field','panel-architecture'])],
 grammar:[{id:'research-main',key:r.grammar,role:'primary',dependsOn:[],carrierRoles:['main'],medium:'surface',supported:true,
 instruction:`RESEARCH_DNA_V485 ${r.methodId}/${v.id}：${r.construction}。构图：${v.instruction}。模块须有可辨面积、尺度差与疏密节拍；先按本鞋实际可绘区域重新组织，不能退化为接缝细描边。原标周围留独立空隙，不能连接原标形成新图案。完整模块载体不成立则拒绝或重选，不造裁片、不换鞋。`}],
 palette:{relationKeys:[v.palette.key as ColorRelationKey],spatialRoles:Object.entries(v.palette.roles).map(([role,percent])=>({region:'获准可绘面',role,instruction:`建议面积${percent}%；不是照片测量值，服从用户配色及材质覆盖限制`})),instruction:v.palette.instruction+'；只采用本稿指定颜色，不复制来源色号'},
 coverage:{allowed:['local','broad','all-eligible'],sourceObserved:'独立构图提案；不授权扩大获准区域',baseRole:'flexible'},density:{kind:'flexible',instruction:'模块有大小级差；密区与安静原色区相邻，不能全鞋等距铺满'},
 closure:{role:'optional',compatibleActions:['original'],instruction:'本研究方法不改变鞋带；用户明确鞋带动作仍按独立工艺合同'},
 carrierConditions:['仅当前选区与相容实体可绘面；网面不得因此升级为整片覆色','细线与喷点只能辅助明确主形；原鞋结构和原标身份优先'],sideRoles:[],unknowns:['未验证生成效果与实物附着耐折'],exclusions:r.craftLimits.concat(r.logoExclusion,'不复制来源角色、字样、品牌纹样或完整构图；参考照片不进入生图输入')};
}));
export function researchDnaProgramLabel(id:string){for(const row of data.rows){const v=row.reconstruction.variants.find(v=>`${row.reconstruction.methodId}-${v.id}`===id);if(v)return `${row.id} · ${row.reconstruction.name} · ${v.instruction}`;}return '';}
