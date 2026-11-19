import {sourceFacetText, type SourceRelationVariant} from './design-reference-program.ts';
const reviewedSources = [] as unknown as ({"sourceIds":(string)[];"sha256":string;"observed":string})[];

// Source field names are metadata, not extra image instructions. Translate them
// once so complete observations fit without chopping off later relationships.
const fieldNames:Record<string,string>={
  first_read:'主读',first:'主读',second_read:'次读',second:'次读',why:'关系',qualification:'条件',
  grouping:'分组',direction:'方向',negative_space:'空区',medial_lateral:'内外侧',heel_closure:'后跟',inner_outer_heel:'侧别',relationship:'关系',crossview:'视角',coverage:'面积',views_relation:'视角关系',weight:'重量',
  base:'底色',field:'色场',accent:'强调',structure:'结构',pattern:'图形',mass:'体量',micro:'微观',existing_field:'原色场',physical_accent:'实体强调',contrast:'对比',structural:'结构',main_intervention:'主变化',accents:'强调',coverage_basis:'面积依据',intervention:'变化',emphasis:'重点',base_to_main:'底与主色',main_emphasis:'主重点',secondary:'辅助',accessory:'附件',new_fields:'新色场',anchor:'锚点',main_field:'主色场',detail:'细节',material_field:'材质场',material:'材质',retained_resource:'保留资源',texture:'肌理',main_light:'亮部',type:'类型',primary_accent:'主强调',glow:'光感',material_contrast:'材质对比',closure:'闭合',
  method:'方法',scale:'尺度',density:'密度',line_logic:'线的作用',material_relation:'材质关系',form:'形态',classification:'类别',physical:'实体',grammar:'形态',not_generic_lines:'线的区别',constraint:'限制',lacing:'鞋带',main:'主形',
  rule:'关系',shoe_dependency:'适配',platform_change:'执行',reusable_relation:'关系',depends_on_shoe:'适配',
};
function compactFields(value:unknown):string {
  return sourceFacetText(value).replace(/\b([a-z_]+)：/gu,(match,key:string)=>fieldNames[key]?`${fieldNames[key]}：`:match);
}

/** Carry the selected source's relationships together, not all sibling examples.
 * Individual colors are remapped by the caller; source-side permissions are not. */
export function referenceVisualRelationship(source: SourceRelationVariant, mapColors: (text:string)=>string): string {
  const notes=source.analystVariantRelations?.structuredLayerNotes;
  const reviewed=reviewedSources.find(item=>item.sha256===source.sha256 && item.sourceIds.includes(source.sourceId));
  const fields:[string,unknown][]=[
    ['逐图复核主动作',reviewed?.observed],
    ['主次',notes?.hierarchy],
    ['构图与留白',notes?.composition ?? source.observedFacets?.placement_area_and_face_roles?.source_evidence],
    ['色彩角色',notes?.palette_roles ?? source.observedFacets?.base_and_palette_roles?.source_evidence],
    ['形态工艺',notes?.formal_grammar ?? source.analystVariantRelations?.verbatimLayerNotes],
    ['迁移',source.analystVariantRelations?.transferRelation],
  ];
  const seen=new Set<string>();
  const text=fields.flatMap(([name,value])=>{
    const parts=compactFields(value).split(/[；\n]/u).map(v=>v.trim().replace(/[。；]+$/u,'')).filter(v=>v&&!seen.has(v));
    parts.forEach(v=>seen.add(v));
    const mapped=mapColors(parts.join('；')).replace(/本稿暗部本稿亮部/gu,'明暗').replace(/本稿(暗部|亮部|色阶)/gu,'$1');
    return parts.length?[`${name}=${mapped}`]:[];
  }).join('。');
  return text ? `单源完整关系（来源观察，按当前载体重排）：${text}。主次、面积与疏密按本稿色组映射；图案另创，不迁移未授权部位、品牌或实体动作。` : '';
}
