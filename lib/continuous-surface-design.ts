const reviewed = {"version":0,"sourceInventory":{"A":0,"B":0,"C":0,"D":0,"files":0,"uniqueSha256":0},"reviewScope":"","sources":[],"localForms":[],"divergenceAxes":[],"permissionsUnchanged":false} as unknown as {"version":number;"sourceInventory":{"A":number;"B":number;"C":number;"D":number;"files":number;"uniqueSha256":number};"reviewScope":string;"sources":({"sourceId":string;"group":string;"name":string;"sha256":string;"reviewed":string;"viewBasis":string;"observed":string;"method":string;"targetTransfer":string;"avoid":string;"status":string})[];"localForms":({"key":string;"name":string;"sourceIds":(string)[];"geometry":string;"instruction":string;"check":string})[];"divergenceAxes":(string)[];"permissionsUnchanged":boolean};
import type {VisualFormDna} from './visual-form-dna';

/** Authored adaptations of re-viewed ABCD images, never measured masks or permissions. */
export const localSurfaceForms:VisualFormDna[]=reviewed.localForms.map(form=>({
 key:form.key,name:form.name,libraryTags:['ABCD连续面复核',...form.sourceIds],
 instruction:form.instruction+' 仅为局部低覆盖表面绘制，原底、网孔、纤维或绒毛占主导；材料及当前局部范围优先。',
 mustShow:form.check,forbiddenFallback:'不沿每个接缝逐条排线，不整片换色、不填孔、不新造实体覆件；不能把主形缩成细小描边。',
}));
export const localSurfaceKeys=localSurfaceForms.map(form=>form.key);
export function localSurfaceGeometry(key:string){return reviewed.localForms.find(form=>form.key===key);}
export function sourceContinuousAdaptation(sourceId:string,sha256?:string){return reviewed.sources.find(source=>source.sourceId===sourceId&&(!sha256||source.sha256===sha256));}
export const continuousCanvasAdaptation='基准为获准可绘面的并集A，扣除原标、孔隙及保护件。读原图判定连续面或分片：同一宽面跨前掌/中腰/后腰标签仍是一张画布，不逐区重画。绘画分界不新增裁片或缝线；按既定主形重排焦点与留白，宽面展开、窄面减单元或裁切，服从曲率遮挡，不搬参考坐标。';
export const continuousPanelAdaptation='同一宽面跨多个区域标签仍算一整片；按既定色役及区域指定色连续落色，不为分色造新裁片或缝线。无骨架时用完整色面与安静对照形成主次，点睛只执行已保存图层；原绗缝不逐格分色。';
