import { isComicLineExpressionRequested } from './comic-line-expression.ts';
import type { DesignHypothesis } from './design-hypothesis';
import type { ReferenceDesignProgram } from './design-reference-program';

const baseKey = (value: string) => value.split('::')[0];
const lineCompositions = new Set(['structural-contour', 'structural-cage-lead', 'cage-window-underlay']);
const lineForms = new Set(['structural-contour-reading', 'organic-network-field']);
const completeSurface = (instruction: string) => /整片覆片|完整覆片|覆片整面|整面填色|整面渐变|完整色块|完整块面|块面主场/u.test(instruction);
const lineGrammar = new Set(['contour', 'organic', 'scale-rhythm']);
const repeatedStrokeMain=(program:ReferenceDesignProgram)=>{
 const primary=program.grammar.filter(l=>l.medium==='surface'&&l.role==='primary'&&l.supported!==false);
 return primary.length>0&&primary.every(l=>/长短断续笔束|(?:细|窄|平行|重复).{0,8}(?:线束|线条|条纹|笔束)/u.test(l.instruction));
};

export function explicitLineMainRequest(intent: string): boolean {
  const positive = intent.replace(/(?:不要|不用|禁止|不做|避免|取消)[^，。；;\n]{0,40}/gu, '');
  return isComicLineExpressionRequested(intent) || /(?:线描|线画|轮廓线|线条为主|骨架为主|结构线为主|条纹为主|笔束为主|线束为主)/u.test(positive);
}

/** A cage recolor is a line-led result even when its metadata calls it a color field. */
export function lineDominantReferenceProgram(program: ReferenceDesignProgram): boolean {
  if(repeatedStrokeMain(program))return true;
  if (program.id==='comic-volume-render' && program.grammar.some(layer=>layer.id==='base-field' && layer.role==='primary') && ['value-mass','highlight'].every(key=>program.grammar.some(layer=>layer.key===key && !layer.optional && layer.supported!==false))) return false;
  const primary = program.grammar.filter(layer => layer.medium === 'surface' && layer.role === 'primary' && layer.supported !== false);
  if (primary.some(layer => !lineGrammar.has(layer.key) && completeSurface(layer.instruction))) return false;
  if (program.mechanismKeys.length > 0 && program.mechanismKeys.every(key => lineCompositions.has(key))) return true;
  if (primary.length) return primary.every(layer => lineGrammar.has(layer.key));
  return false;
}

export function lineDominantMethod(compositionKey: string, formKey?: string, craftKey?: string): boolean {
  if (lineCompositions.has(baseKey(compositionKey))) return true;
  if (formKey && lineForms.has(formKey)) return true;
  return craftKey === 'line-illustration' && !['pixel-figure-grammar', 'logo-symbol-focal'].includes(formKey || '');
}

export function lineDominantPlan(hypothesis: Pick<DesignHypothesis, 'layers' | 'referenceProgram'>, compositionKey: string): boolean {
  if(hypothesis.referenceProgram&&repeatedStrokeMain(hypothesis.referenceProgram))return true;
  if (hypothesis.referenceProgram?.id==='comic-volume-render' && !lineDominantReferenceProgram(hypothesis.referenceProgram)
    && ['base-field','value-mass','highlight'].every(id=>(hypothesis.layers || []).some(layer=>layer.id===`program:${id}` && layer.medium==='surface' && layer.resourceIds.length))) return false;
  const primary = (hypothesis.layers || []).filter(layer => layer.medium === 'surface' && layer.role === 'primary');
  if (primary.some(layer => !['structural-contour-reading', 'organic-network-field'].includes(layer.formKey || '') && completeSurface(layer.instruction))) return false;
  if (lineCompositions.has(baseKey(compositionKey))) return true;
  if (primary.length) return primary.every(layer => lineDominantMethod('', layer.formKey, layer.craftKey));
  return hypothesis.referenceProgram ? lineDominantReferenceProgram(hypothesis.referenceProgram) : false;
}

/** This instruction is sent only for plans whose main expression is not line-led. */
export function nonLineImageContract(hypothesis: Pick<DesignHypothesis, 'layers'>): string {
  const primary = (hypothesis.layers || []).find(layer => layer.medium === 'surface' && layer.role === 'primary');
  if (!primary) return '';
  const form = primary.formKey || '';
  if (primary.craftKey === 'sparse-surface-trace') return '在获准局部完成已选色岛、透底负形或疏密点簇；形状包络与实际着色密度分开，原底色、网孔与纤维仍占主导，不整片换色或填孔。局部主形与大安静面形成整体，不以沿边细线代替。';
  const outcome = form === 'surface-texture-field' ? '一片有面积和疏密变化的表面肌理'
    : form === 'tonal-shadow-pattern' ? '可辨认的成片纹样或明暗块'
    : form === 'panel-collage' ? '由真实裁片承载的完整拼接色面'
    : form === 'broad-brush-field' ? '有宽度和面积的完整笔触色场'
    : ['pixel-figure-grammar', 'logo-symbol-focal'].includes(form) ? '在获准实体面完整可读的原创主图形'
    : '真实获准实体面上的完整主色面与明确留白';
  const panelAdaptation=['existing-panel-color-map','filled-color-field','structure-color-hierarchy','panel-collage'].includes(form)?'先读本鞋已绑定面：宽实体片用完整体量，窄覆条用整条原宽，网面不涂实；不能因新鞋有复杂结构就给每根边画彩线，或另画斜带切碎宽面。仅窄条可绘时统一其配色，图形在已绑定候选的真实宽面单独落位，不假造宽片。':'';
  return `成图第一眼必须看见${outcome}；${panelAdaptation}主形、辅助与安静区按本稿关系组织，不套鞋头—中段—后跟三处同样斜刷；不能仅沿骨架边缘换色或描一圈代替本稿设计。线只服务已选主形与体积；仅在获准相容实体面执行，不适配处原样，不将主形降成结构彩线。`;
}
