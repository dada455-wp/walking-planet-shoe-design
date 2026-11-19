import {intentExclusionCompatible} from './design-intent-contract.ts';
const data = {"schema":"","title":"","date":"","scope":"","columns":[],"case_count":0,"native_image_count":0,"rows":[],"global_rules":{"source_photos":"","original_shoe_authority":"","novelty":"","runtime_integration":"","rights":"","verification":"","symbol_and_pattern_policy":"","theme_scope":""},"integration_acceptance":[]} as unknown as {"schema":string;"title":string;"date":string;"scope":string;"columns":(string)[];"case_count":number;"native_image_count":number;"rows":({"id":string;"theme":string;"brand":string;"palette":string;"motifs":string;"layout":string;"migration":string;"source":{"author":string;"url":string;"date":string;"rights":string};"images":({"path":string;"sha256":string;"width":number;"height":number;"bytes":number;"usage":string})[];"original_migration":string;"method":{"id":string;"name":string;"status":string;"source_image_usage":string;"source_artwork_usage":string;"callable_scope":string;"relational_invariants":(string)[];"new_element_primitives":(string)[];"variant_axes":({"id":string;"instruction":string})[];"eligible_target_regions":(string)[];"protected_targets":(string)[];"hard_exclusions":string;"requires_new_authored_geometry":boolean;"recolor_only_is_insufficient":boolean;"must_not_claim_ip_clearance":boolean;"production_release":string;"symbol_pattern_options":string};"source_notes":string})[];"global_rules":{"source_photos":string;"original_shoe_authority":string;"novelty":string;"runtime_integration":string;"rights":string;"verification":string;"symbol_and_pattern_policy":string;"theme_scope":string};"integration_acceptance":({"id":string;"setup":string;"expected":string})[]};
import type {DesignHypothesis, DesignLayer} from './design-hypothesis';
import {researchDnaSelection,setResearchDnaSelection} from './research-dna.ts';
import {allowsBroadSurfaceDesign} from './surface-material-capability.ts';
export const openStyleReferences=data.rows;
export type OpenStylePlan={version:1;sourceId:string;methodId:string;methodName:string;axisId:string;axisInstruction:string;route:'symbol'|'surface';targetRegions:string[];geometry:string;review:'pending'};
const token=/【开放方法:([a-z_]+);axis=([012]);route=(symbol|surface)】/;
export function openStyleSelection(intent:string){const m=intent.match(token);return m?{id:m[1],axis:Number(m[2]),route:m[3] as 'symbol'|'surface'}:undefined;}
export function openStyleIntentText(intent:string){return intent.replace(token,'').replace(/【资料DNA:[^】]+】/g,'').trim();}
export function replaceOpenStyleIntentText(intent:string,text:string){const s=openStyleSelection(intent),r=researchDnaSelection(intent);return s?setOpenStyleSelection(text,s.id,s.axis,s.route):r?setResearchDnaSelection(text,r.id,r.axis):text;}
export function setOpenStyleSelection(intent:string,id:string,axis=0,route='surface'){return `${intent.replace(token,'').replace(/【资料DNA:[^】]+】/g,'').trim()}${id?`\n【开放方法:${id};axis=${axis};route=${route}】`:''}`.trim();}
const profiles:Record<string,{form:string;craft:string;geometry:string}>={
 paired_void_contour:{form:'tonal-shadow-pattern',craft:'precision-mask',geometry:'以两个不等长空腔夹住中轴原色，外围形成分岔大色面；不画眼鼻牙或骷髅'},
 structure_glow_field:{form:'filled-color-field',craft:'transparent-airbrush',geometry:'暗底保留连续体量，在后段设偏心亮峰，向前以宽窄弧带衰减，中部保留暗色间歇'},
 window_texture_rhythm:{form:'surface-texture-field',craft:'opaque-brush-field',geometry:'仅在原有实体可绘窗口组织前密后疏短线纹理岛，原骨架与窗口边界留白，不伪造针织'},
 broad_path_clusters:{form:'broad-brush-field',craft:'opaque-brush-field',geometry:'以有宽度的弯曲主笔势穿过获准实体面，转折处分簇，切向细线从主势脱离并渐疏'},
 typographic_emblem_rhythm:{form:'tonal-shadow-pattern',craft:'line-illustration',geometry:'深底上布置一组自写短字形与非品牌印记，旁侧短节拍带疏密变化，不构成棋盘或专辑排版'},
 offset_scumble_islands:{form:'surface-texture-field',craft:'drybrush-patina',geometry:'三个不等尺度色岛偏离中轴，干擦断笔露出原底，边缘局部薄雾，干净面与粗面错位'},
 axial_branch_sweep:{form:'broad-brush-field',craft:'opaque-brush-field',geometry:'一条非对称弯曲主轴向两侧展开长短分枝，根部宽实、末梢收细，形成前后推进而非角色轮廓'},
 pattern_solid_counterpoint:{form:'tonal-shadow-pattern',craft:'precision-mask',geometry:'将两个不相邻获准实体子区设为大小不同的原创斑块群，中间保留一整块纯色缓冲；不画迷彩标记'},
 textured_window_overlay:{form:'panel-collage',craft:'precision-mask',geometry:'保留原底纹，以偏置不规则绘画窗口叠加疏密纹理，边界窄幅明暗造成平面错视；不切鞋、不加棋盘'},
 panel_comic_linework:{form:'structural-contour-reading',craft:'line-illustration',geometry:'按本鞋真实裁片内缘作断续粗细线，片内短弧阴影与高光服从同一光向，保留不描线的安静裁片'},
};
/** New selections only. Source photos/brand/lyrics/artwork never enter the task card. */
export function compileOpenStyle(h:DesignHypothesis,intent:string,materials:readonly string[]):DesignHypothesis{
 const s=openStyleSelection(intent);if(!s)return h;if(h.openStylePlan)return h;
 const row=openStyleReferences.find(r=>r.method.id===s.id),p=profiles[s.id];
 if(!row||!p)throw new Error('开放方法不存在，尚未调用图片服务。');
 // These wide-field methods need a real, closed paintable substrate; mesh-only does not qualify.
 if(!materials.some(m=>['leather','synthetic','woven','film','rubber','foam'].includes(m)))throw new Error('此开放方法需要已获准的实体可绘面；纯网面或未知复合材质不适配，请核对材质或重选，尚未调用图片服务。');
 const regions=h.scope.surfaces.filter(id=>['toe','forefoot','midfoot','quarter','heel','sidewall'].includes(id));
 if(!regions.length)throw new Error('开放方法没有获准鞋身载体，尚未调用图片服务。');
 if(regions.some(region=>!allowsBroadSurfaceDesign(materials,region)))throw new Error('此开放方法与已选位置的材质不适配；底部泡棉不能授权网面成为宽幅实体画布，请核对材质与位置，尚未调用图片服务。');
 if(s.route==='symbol' && /(?:不要|禁止|不用|无)(?:任何)?(?:符号|图案|文字)/u.test(intent))throw new Error('原创符号路线与禁用要求冲突，请重选，尚未调用图片服务。');
 const axis=row.method.variant_axes[s.axis];
 const baseGeometry=s.route==='surface' && s.id==='typographic_emblem_rhythm'?'深底上以粗细不同的非文字短笔群建立大小层级，旁侧以长短间隔控制节拍':s.route==='surface' && s.id==='textured_window_overlay'?'在偏置的不规则绘画窗口内组织无字点线肌理，边缘明暗形成平面叠层错视':p.geometry;
 const craftWords:Record<string,string>={'precision-mask':'模板遮罩绘制','transparent-airbrush':'喷绘薄喷','opaque-brush-field':'手绘宽笔刷','line-illustration':'手绘线画','drybrush-patina':'干刷擦印'};
 if(h.intentContract && !intentExclusionCompatible(h.intentContract,`${baseGeometry} ${craftWords[p.craft]}`,{side:'outer',foot:'left',regions}))throw new Error('开放方法与明确禁用工艺冲突，请重选，尚未调用图片服务。');
 const axisExecution=s.route==='surface'?axis.instruction.replaceAll('用户自有短语','自绘粗细短笔群').replaceAll('字号/斜率/行距','笔群尺度/斜率/间距').replaceAll('粗字/细线','粗笔/细线').replaceAll('自写/用户有权文字','无字点线').replaceAll('疏密字组','疏密笔群'):axis.instruction;
 const geometry=`${baseGeometry}。本次变化：${axisExecution}。${s.route==='symbol'?'以从零绘制的非IP芽形、气泡或方向形组织同一主势，尺度由真实载体决定，不作为贴纸；无已许可角色或商标。':'采用非符号路线：仅用色面、笔触、几何负形与密度，不添加文字、角色或徽记。'}`;
 const plan:OpenStylePlan={version:1,sourceId:row.id,methodId:s.id,methodName:row.method.name,axisId:axis.id,axisInstruction:axis.instruction,route:s.route,targetRegions:regions,geometry,review:'pending'};
 const retained=(h.layers||[]).filter(l=>l.medium!=='surface'||l.resourceIds.every(r=>r==='logo-action'));
 const ids=new Set(retained.map(l=>l.id));
 const layers:DesignLayer[]=[...retained.map(l=>({...l,role:l.role==='primary'?'support' as const:l.role,dependsOn:l.dependsOn.filter(id=>ids.has(id))})),{id:'open-main',role:'primary',medium:'surface',resourceIds:regions.map(r=>`region:${r}`),dependsOn:retained.filter(l=>l.medium==='original').map(l=>l.id),formKey:p.form,craftKey:p.craft,conditional:true,instruction:`OPEN_STYLE_V1 ${s.id}/${axis.id}：${geometry} 仅按本稿唯一配色分配深浅、面积和对比；单色系依三阶明度建立主次。先核实本鞋真实连续面、原骨架/窗口及扣除原标，宽幅载体不成立则拒绝或重选，不缩成小符号、不补造结构。`}];
 return {...h,openStylePlan:plan,layers,formalStrategy:row.method.name,firstRead:p.geometry,supportRole:'原色负空间与同源肌理形成主次',sources:[{id:row.id,label:row.method.name,evidence:'rechecked-image',relationship:row.method.relational_invariants.join('；'),sha256:row.images[0].sha256}],
 panelAccent:undefined,panelColorPlan:undefined,referenceProgram:undefined,referenceVariant:undefined,referenceTransfer:undefined,bodyPlan:undefined,bodySurfaceExecution:undefined,surfaceParticipation:undefined,completion:undefined,executionPlan:undefined,graphicPlacement:undefined,structureSpace:undefined,semanticCues:undefined,
 assumptions:['材料选择是许可，不是照片分割；模型仍须核对实际载体，实图与实物待验收'],selected:{...h.selected,composition:s.id,visualForm:p.form,craft:p.craft}};
}
