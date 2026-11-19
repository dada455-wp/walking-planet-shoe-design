import type { BodySurfaceExecution } from './body-surface-execution';
import type { CompletenessLayer } from './design-completeness';
import { surfaceCraftLanguages } from './surface-craft-language.ts';
import { surfaceMaterialCapability,scopedSurfaceMaterials } from './surface-material-capability.ts';
import type {DesignHypothesis} from './design-hypothesis';
import type {ColorDna} from './color-dna';
import {intentColorFamily,intentExclusionCompatible} from './design-intent-contract.ts';

/** UI participation is a plan, never segmentation, material identification or image approval. */
export type SelectedSurfaceGroupId = 'upper' | 'toe' | 'heel' | 'sidewall';
export type SelectedSurfaceParticipation = {
  version: 1;
  groups: { id: SelectedSurfaceGroupId; label: string; resourceIds: string[]; layerIds: string[]; status: 'planned' | 'blocked'; requiredResourceIds?: string[]; reason?: string }[];
  valid: boolean;
  errors: string[];
};
export type SelectedSurfaceParticipationInput = {
  layers: readonly CompletenessLayer[];
  authorizedSurfaces: readonly string[];
  selectedMaterials: readonly string[];
  surfaceMaterials?:Record<string,readonly string[]>;
  allowedCraftKeys?: readonly string[];
  coverage?: 'open' | 'local' | 'broad' | 'all-eligible';
};
const definitions: { id: SelectedSurfaceGroupId; label: string; surfaces: string[] }[] = [
  { id: 'upper', label: '主要鞋面', surfaces: ['midfoot', 'quarter', 'forefoot'] },
  { id: 'toe', label: '鞋头', surfaces: ['toe'] },
  { id: 'heel', label: '后跟', surfaces: ['heel'] },
  { id: 'sidewall', label: '中底侧面', surfaces: ['sidewall'] },
];
const body = new Set(definitions.flatMap(group => group.surfaces));
const knownCrafts = new Set(surfaceCraftLanguages.map(craft => craft.key));
const unique = <T,>(values: readonly T[]): T[] => [...new Set(values)];
const surfaceOf = (id: string) => id.startsWith('region:') ? id.slice(7) : '';
const isBody = (id: string) => body.has(surfaceOf(id));
const cloneLayer = (layer: CompletenessLayer): CompletenessLayer => ({ ...layer, resourceIds: [...layer.resourceIds], dependsOn: [...layer.dependsOn] });
/** Serialize once with the group summary, rather than repeating in each layer. */
export const selectedSurfaceParticipationSharedInstruction = '勾选的各位置均落实已计划的可见主辅变化，未选位置原样；共用本稿色组与区域配色，仅原图确认材质与工艺相容后执行，可留白但不能整处无变化。';

/** Fail before generation; selected material names grant conditional permission only. */
export function validateSelectedSurfaceMaterials(surfaces: readonly string[], materials: readonly string[],surfaceMaterials?:Record<string,readonly string[]>) {
  const selected = new Set(surfaces);
  const groups = definitions.filter(group => group.surfaces.some(surface => selected.has(surface))).map(group => {
    const capabilities=group.surfaces.filter(s=>selected.has(s)).map(s=>surfaceMaterialCapability(scopedSurfaceMaterials(materials,s,surfaceMaterials),s));
    const capability = capabilities.includes('none')?'none':capabilities.every(c=>c==='limited')?'limited':'solid';
    const valid = capability !== 'none';
    const reason = valid ? undefined : group.id === 'sidewall'
      ? '中底侧面：需选择泡棉或橡胶的相容工艺权限，不能借鞋面材质补造。'
      : `${group.label}：需选择该处实际材质；实体面可完整设计，网布／针织／麂皮仅局部低覆盖，复合鞋面逐层处理。`;
    return { id: group.id, label: group.label, resourceIds: group.surfaces.filter(surface => selected.has(surface)).map(surface => `region:${surface}`), limited: capability === 'limited', valid, ...(reason ? { reason } : {}) };
  });
  return { valid: groups.every(group => group.valid), errors: groups.flatMap(group => group.reason ? [group.reason] : []), groups };
}

function responseLanguage(form: string) {
  if(form==='existing-panel-color-map')return '按本稿分组将同一配色落到该处完整原实体片，不另添纹理、条纹或图案';
  if (/pixel/.test(form)) return '沿主像素的方向与单元尺度形成从属片段，不复制完整角色';
  if (/pattern|motif|density|texture|grain|network/.test(form)) return '沿主群组的同源疏密和尺度形成回应，不另加纹样';
  if (/brush|gesture/.test(form)) return '承接主笔势的方向、宽窄与收束，视觉重量退后';
  if (/contour|line|rhythm/.test(form)) return '用同源轮廓、负形和节奏承接主场，不逐边平均描线';
  if (/field|color|chromatic|dialogue|mass|hierarchy/.test(form)) return '沿主场已有色役与明暗形成不等量回应，不另起色场';
  return '承接原创主形的方向、比例与负形，不复制完整主角';
}

function midfootLanguage(form: string) {
  if(form==='existing-panel-color-map')return '中足按本稿色役整片改色，原标独立保留；不在中足另画彩带或碎形';
  if (/pixel/.test(form)) return '中足以主像素同尺度的完整背景形与负形承接，主角只出现一次，不撒零星方块';
  if (/pattern|motif|density|texture|grain|network/.test(form)) return '中足把同源方向、尺度与疏密组成可读的纹样或肌理场，不退为边缘散点';
  if (/brush|gesture/.test(form)) return '中足展开与主笔势同源、有起止和宽窄的完整手势场，不只在外围擦一条';
  if (/contour|line|rhythm/.test(form)) return '中足以真实体量转折、结构线和负形组成完整关系，不只绕外边描圈';
  if (/field|color|chromatic|dialogue|mass|hierarchy/.test(form)) return '中足用同源色阶、明暗与面积组成完整区域色场，接续主场而不另立主题';
  return '中足以主形同源的背景面、方向与负形构成可读关系，不复制第二主角';
}

/** Preserve every existing layer and its source grammar; fill only missing selected UI groups. */
export function compileSelectedSurfaceParticipation(input: SelectedSurfaceParticipationInput): { layers: CompletenessLayer[]; participation: SelectedSurfaceParticipation } {
  const layers = input.layers.map(cloneLayer);
  const materialCheck = validateSelectedSurfaceMaterials(input.authorizedSurfaces, input.selectedMaterials,input.surfaceMaterials);
  const allowed = new Set(input.authorizedSurfaces);
  const craftAllowed = (key: string | undefined) => Boolean(key && knownCrafts.has(key) && (!input.allowedCraftKeys || input.allowedCraftKeys.includes(key)));
  const executable = (layer: CompletenessLayer) => layer.medium === 'surface' && layer.role !== 'retained-anchor' && Boolean(layer.formKey && layer.instruction.trim()) && craftAllowed(layer.craftKey)
    && layer.resourceIds.some(isBody) && layer.resourceIds.filter(isBody).every(id => allowed.has(surfaceOf(id)));
  const primary = layers.find(layer => layer.role === 'primary' && executable(layer));
  const errors = [...materialCheck.errors];
  const ids = new Set(layers.map(layer => layer.id));
  if (ids.size !== layers.length) errors.push('执行层 ID 重复，无法绑定选中位置的唯一依赖。');
  const groups: SelectedSurfaceParticipation['groups'] = [];
  // Only additions from this pass can share a layer. Existing source layers stay intact.
  const additions = new Map<string, CompletenessLayer>();
  for (const group of materialCheck.groups) {
    const requiredResourceIds = [...group.resourceIds];
    const participationTargets = requiredResourceIds.length ? requiredResourceIds : group.resourceIds;
    const matches = layers.filter(layer => executable(layer) && (!group.limited || layer.craftKey === 'sparse-surface-trace')
      && layer.resourceIds.some(id => participationTargets.includes(id)));
    const incompatibleExisting = group.limited && layers.some(layer => layer.medium === 'surface' && layer.role !== 'retained-anchor' && layer.craftKey !== 'sparse-surface-trace' && layer.resourceIds.some(id => group.resourceIds.includes(id)));
    const incompatibleCoverage = group.limited && (input.coverage === 'broad' || input.coverage === 'all-eligible');
    let reason = group.reason || (incompatibleExisting ? `${group.label}：受限材料仅支持稀疏低覆盖，现有层工艺不相容，须先修正而非另补装饰掩盖。`
      : incompatibleCoverage ? `${group.label}：受限材料不能完成当前大面积或全部覆盖要求，需确认相容材料中的实体面或调整范围。` : undefined);
    const missing = participationTargets.filter(id => !matches.some(layer => layer.resourceIds.includes(id)));
    if (!reason && missing.length) {
      if (!primary) reason = `${group.label}：缺少可执行的鞋身主层，不能用原标、鞋带或新增装饰冒充参与。`;
      else {
        const craftKey = group.limited ? 'sparse-surface-trace' : primary.craftKey!;
        if (!craftAllowed(craftKey)) reason = `${group.label}：与主设计同源的相容工艺未获允许，不能静默跳过此位置。`;
        else {
          const area = group.limited ? '只作稀疏低覆盖，保留纤维孔隙，不整片涂实' : input.coverage === 'all-eligible' ? '完整落实明确覆盖，主次服从原主形' : '';
          const instruction = `${responseLanguage(primary.formKey!)}${area ? `；${area}` : ''}。`;
          const signature = JSON.stringify([primary.id, primary.formKey, craftKey, instruction]);
          let layer = additions.get(signature);
          if (layer) layer.resourceIds.push(...missing);
          else {
            let id = `participation:${group.id}`;
            while (ids.has(id)) id += ':next';
            ids.add(id);
            layer = { id, role: 'support', medium: 'surface', dependsOn: [primary.id], resourceIds: [...missing], formKey: primary.formKey, craftKey, instruction, conditional: true };
            additions.set(signature, layer);
            layers.push(layer);
          }
          matches.push(layer);
        }
      }
    }
    if (!reason && requiredResourceIds.includes('region:midfoot') && matches.length) {
      const carrier = matches.find(layer => layer.role === 'primary' && layer.resourceIds.includes('region:midfoot')) || matches.find(layer => layer.resourceIds.includes('region:midfoot'))!;
      const marker = 'MIDFOOT_DESIGN_DUTY_V1';
      if (!carrier.instruction.includes(marker)) carrier.instruction += `；${marker}：${group.limited || input.coverage === 'local' ? '中足只在获准局部低覆盖组织同源表达，不整片涂实' : midfootLanguage(carrier.formKey!)}；前后局部形只用于其原节点，中足不照搬包头或后跟形。${carrier.formKey==='existing-panel-color-map'?'承担色面的获准原实体片整面落色，原标和不适配层独立处理':'不要求填满'}，原Logo本体保护不扩为周围整片弃用。`;
    }
    if (reason && !errors.includes(reason)) errors.push(reason);
    groups.push({ id: group.id, label: group.label, ...(requiredResourceIds.length ? {requiredResourceIds} : {}), resourceIds: matches.length ? unique(matches.flatMap(layer => layer.resourceIds.filter(id => group.resourceIds.includes(id)))) : [...group.resourceIds], layerIds: matches.map(layer => layer.id), status: reason ? 'blocked' : 'planned', ...(reason ? { reason } : {}) });
  }
  return { layers, participation: { version: 1, groups, valid: errors.length === 0, errors: unique(errors) } };
}

/** Reconcile after every compiler so old provisional untouched arrays cannot contradict final layers. */
export function synchronizeBodySurfaceExecution(execution: BodySurfaceExecution, layers: readonly CompletenessLayer[], authorizedSurfaces?: readonly string[]): BodySurfaceExecution {
  const authorized = new Set(authorizedSurfaces || unique([...execution.eligibleResourceIds, ...execution.untouchedResourceIds, ...layers.flatMap(layer => layer.resourceIds)].filter(isBody).map(surfaceOf)));
  const actual = (layer: CompletenessLayer) => layer.medium === 'surface' && layer.role !== 'retained-anchor' && Boolean(layer.formKey && layer.craftKey && layer.instruction.trim());
  const resources = (items: readonly CompletenessLayer[]) => unique(items.flatMap(layer => layer.resourceIds).filter(id => isBody(id) && authorized.has(surfaceOf(id))));
  const primaryResourceIds = resources(layers.filter(layer => actual(layer) && layer.role === 'primary'));
  const supportResourceIds = resources(layers.filter(layer => actual(layer) && layer.role !== 'primary')).filter(id => !primaryResourceIds.includes(id));
  const used = new Set([...primaryResourceIds, ...supportResourceIds]);
  const untouchedResourceIds = [...authorized].filter(surface => body.has(surface) && !used.has(`region:${surface}`)).map(surface => `region:${surface}`);
  const eligibleResourceIds = unique([...execution.eligibleResourceIds, ...used]).filter(id => isBody(id) && authorized.has(surfaceOf(id)));
  const instruction = `BODY_SURFACE_EXECUTION_V1：主场=${primaryResourceIds.map(surfaceOf).join('+') || '无鞋身主层'}；从属=${supportResourceIds.map(surfaceOf).join('+') || '无'}；未执行=${untouchedResourceIds.map(surfaceOf).join('+') || '无'}。按最终执行层的完整主形、主辅尺度和区域覆盖落实；选中组参与不等于逐片填满，材料相容性仍待原图核对。`;
  return { ...execution, eligibleResourceIds, primaryResourceIds, continuationResourceIds: primaryResourceIds.slice(1), supportResourceIds,
    echoResourceIds: execution.echoResourceIds.filter(id => supportResourceIds.includes(id)), untouchedResourceIds,
    scale: execution.scale === 'local' || execution.scale === 'all-compatible' ? execution.scale : primaryResourceIds.length > 1 ? 'linked-field' : 'complete-primary',
    rationale: '最终执行层决定实际主场、从属与未执行位置；保留原主形和来源语法，各选中位置以相容主辅关系参与。', instruction };
}

/** Final read-only audit after reference/open-style/whole-shoe compilers. No hidden fallback artwork. */
export function selectedSurfaceExecutionIssues(layers: readonly CompletenessLayer[], surfaces: readonly string[], materials: readonly string[],surfaceMaterials?:Record<string,readonly string[]>): string[] {
  const check = validateSelectedSurfaceMaterials(surfaces, materials,surfaceMaterials);
  const used = new Set(layers.filter(layer => layer.medium === 'surface' && layer.role !== 'retained-anchor'
    && layer.formKey && layer.craftKey && layer.instruction.trim()).flatMap(layer => layer.resourceIds));
  const allowed = new Set(surfaces.map(surface => 'region:' + surface));
  return unique([...check.errors,
    ...layers.filter(layer=>layer.medium==='surface' && layer.role!=='retained-anchor' && layer.craftKey && layer.craftKey!=='authorized-independent-action' && !knownCrafts.has(layer.craftKey)).map(layer=>'设计层'+layer.id+'的工艺未接入可执行工艺库；尚未调用生图。'),
    ...check.groups.flatMap(group => group.resourceIds.filter(id => !used.has(id)).map(id => group.label + '中的' + surfaceOf(id) + '缺少实际设计层，不能把勾选静默当作可选范围；尚未调用生图。')),
    ...[...used].filter(id => isBody(id) && !allowed.has(id)).map(id => surfaceOf(id) + '未勾选却出现设计层；尚未调用生图。'),
  ]);
}

/** R2: a frozen task for the selected sidewall, not a detected mask or image verdict. */
export type SelectedSidewallExecution = {
  version:1;resource:'region:sidewall';layerId:string;
  materials:('foam'|'rubber'|'leather')[];
  effect:'color-field'|'gradient'|'graphic'|'texture'|'line'|'finish';
  colors:string[];colorSource:'regional'|'draft';
  placement:'front'|'middle'|'rear'|'full';
  length:[number,number];height:[number,number];
  preserveBase:boolean;review:'pending-image-review';
};
const sidewallEffects=['color-field','gradient','graphic','texture','line','finish'];
const simpleColor=(s:unknown):s is string=>typeof s==='string'&&s.length>0&&s.length<=64&&/^[\p{L}\p{N}# .()（）\-]+$/u.test(s);
export function isSelectedSidewallExecution(value:unknown):value is SelectedSidewallExecution {
  if(!value||typeof value!=='object'||Array.isArray(value))return false;
  const p=value as SelectedSidewallExecution;
  const range=(v:unknown)=>Array.isArray(v)&&v.length===2&&v.every(n=>typeof n==='number'&&Number.isFinite(n)&&n>0&&n<=1)&&v[0]<=v[1];
  return Object.keys(p).sort().join()===['version','resource','layerId','materials','effect','colors','colorSource','placement','length','height','preserveBase','review'].sort().join()
    &&p.version===1&&p.resource==='region:sidewall'&&typeof p.layerId==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9:_-]{0,95}$/u.test(p.layerId)
    &&Array.isArray(p.materials)&&p.materials.length>0&&p.materials.length<=3&&p.materials.every(m=>m==='foam'||m==='rubber'||m==='leather')&&new Set(p.materials).size===p.materials.length
    &&sidewallEffects.includes(p.effect)&&Array.isArray(p.colors)&&p.colors.length>0&&p.colors.length<=8&&p.colors.every(simpleColor)
    &&['regional','draft'].includes(p.colorSource)&&['front','middle','rear','full'].includes(p.placement)
    &&range(p.length)&&range(p.height)&&typeof p.preserveBase==='boolean'&&p.review==='pending-image-review';
}

/** Runs only while compiling a NEW whole-shoe plan. It does not mutate old cards or create a second palette. */
export function compileSelectedSidewallExecution(h:DesignHypothesis,materials:readonly string[],color?:ColorDna,surfaceMaterials?:Record<string,readonly string[]>):SelectedSidewallExecution|undefined {
  if(!h.scope.surfaces.includes('sidewall'))return;
  const selectedMaterials=scopedSurfaceMaterials(materials,'sidewall',surfaceMaterials).filter((m):m is 'foam'|'rubber'|'leather'=>m==='foam'||m==='rubber'||m==='leather');
  if(!selectedMaterials.length)throw Error('中底侧面没有泡棉、非接地橡胶或已独立圈选皮革嵌片的相容材质许可，不能静默跳过；尚未调用生图。');
  const candidates=(h.layers||[]).filter(l=>l.medium==='surface'&&l.role!=='retained-anchor'&&l.resourceIds.includes('region:sidewall'));
  const layer=candidates.find(l=>l.role==='primary')||candidates[0];
  if(!layer||!layer.formKey||!layer.craftKey)throw Error('已选中底侧面缺少实际设计层，尚未调用生图。');
  if(!color)return; // Legacy/internal compilation without a frozen palette cannot invent one. New requests require the task below.
  const contract=h.intentContract;
  const scoped=contract?.scopedDirectives.filter(d=>['any','outer','both'].includes(d.scope.side)&&['any','left','both'].includes(d.scope.foot)&&d.scope.regions.includes('sidewall'))||[];
  const regional=scoped.flatMap(d=>d.colors.requestedTokens);
  const fromDraft=color.structuredColors?.length?color.structuredColors.map(c=>`${c.name} ${c.hex}`):color.colors.split(/[＋+、，,]/u).map(c=>c.trim());
  const source=regional.length?regional:fromDraft;
  const forbidden=scoped.flatMap(d=>d.colors.forbiddenTokens).map(intentColorFamily);
  const available=unique(source.filter(simpleColor)).filter(c=>!forbidden.includes(intentColorFamily(c)));
  const fresh=available.filter(c=>!/^原/u.test(c));
  const colors=regional.length?available:fresh.length?fresh:available;
  if(!colors.length)throw Error('已选中底侧面的本稿色组无法落实，未新增颜色或调用生图。');
  const preserveBase=contract?.originalColorRole==='preserve'||scoped.some(d=>d.originalColorRole==='preserve');
  const local=scoped.some(d=>d.coverage==='local')||contract?.coverage==='local';
  const all=!local&&(scoped.some(d=>d.coverage==='all-eligible')||contract?.coverage==='all-eligible');
  const form=layer.formKey,craft=layer.craftKey;
  const effect:SelectedSidewallExecution['effect']=preserveBase||colors.every(c=>/^原/u.test(c))?'finish':h.panelColorPlan?'color-field'
    :/gradient/.test(craft)&&colors.length>1?'gradient'
      :/texture|grain|density|network|splatter/.test(form+' '+craft)?'texture'
        :/pattern|motif|figure|symbol|illustrat|graphic/.test(form+' '+craft)?'graphic'
          :/contour|line/.test(form)&&/线条|线画|描边/.test(contract?.globalPositiveText||'')?'line':'color-field';
  const actionLabels={'color-field':'整块改色',gradient:'渐变',graphic:'图形',texture:'肌理纹样',line:'线画',finish:'哑亮表面效果'};
  if(contract&&!intentExclusionCompatible(contract,actionLabels[effect],{side:'outer',foot:'left',regions:['sidewall']}))throw Error('已选中底侧面的具体表现与本次文字要求冲突，尚未调用生图；请统一本次要求，不能静默留白。');
  const ordinal=Array.from((h.referenceProgram?.id||form)+'/'+color.colors).reduce((n,c)=>n+c.charCodeAt(0),0)%3;
  const placement:SelectedSidewallExecution['placement']=all?'full':(['front','middle','rear'] as const)[ordinal];
  const length:SelectedSidewallExecution['length']=all?[1,1]:local?[.2,.35]:layer.role==='primary'?[.6,.85]:[.4,.65];
  const height:SelectedSidewallExecution['height']=all?[1,1]:local?[.3,.5]:[.45,.8];
  return {version:1,resource:'region:sidewall',layerId:layer.id,materials:unique(selectedMaterials),effect,
    colors:colors.slice(0,8),colorSource:regional.length?'regional':'draft',placement,length,height,preserveBase,review:'pending-image-review'};
}

/** The only serializer for this concrete task; reused by API validation and the card. */
export function selectedSidewallExecutionPrompt(p:SelectedSidewallExecution):string {
  const effects={
    'color-field':'以完整宽色面改色，块内保持安静，不缩成底边细线',
    gradient:'在同一宽形内沿前后方向完成有起止色的渐变，不逐道模压线分色',
    graphic:'取主层既定图形的一处可辨轮廓或负形作横向截取，不复制第二主角',
    texture:'把主层既定肌理集中成一块有疏密和清楚收束的低位色簇，不只撒零星点',
    line:'执行本稿明确选择的线画形态，粗细、起止和负形可辨',
    finish:'保留底色，在一块完整区域做可辨的同色哑亮/浅深表面效果，不整段无变化',
  };
  const pc=(r:[number,number])=>r.map(n=>Math.round(n*100)).join('–')+'%';
  return `SIDEWALL_EXECUTION_V1 ${p.layerId}：${p.placement==='front'?'前中段':p.placement==='rear'?'中后段':p.placement==='middle'?'中段偏置':'整段相容面'}；用${p.colors.join(p.effect==='gradient'?'→':'＋')}，${effects[p.effect]}；提案占可绘侧墙长${pc(p.length)}、高${pc(p.height)}，随本鞋真实曲率调整，留白不等于整段不设计。仅非接地中底侧面，沿鞋面接合线与实际外底交界收束；不改接地底纹凸齿及属于外底的侧圈/包边/上翻边，不改模压纹理或画厚。色与形仅服务本稿主辅；成图逐处核对。`;
}
