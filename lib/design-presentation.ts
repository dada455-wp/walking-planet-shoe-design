import { visualFormDnaLibrary } from './visual-form-dna.ts';

/** Display executed-plan forms separately from cultural/style labels.
 * This is not an image classifier and never infers pixel art from a style name.
 */
export function designExpressionSummary(draft: {
  visualFormKey?: string;
  visualFormName?: string;
  designHypothesis?: { layers?: readonly { medium: string; formKey?: string; role: string }[] };
}): string {
  const layers=draft.designHypothesis?.layers;
  const surfaceLayers=layers?.filter(layer=>layer.medium==='surface' && layer.formKey) || [];
  if (surfaceLayers.length) {
    const roles:Record<string,string>={primary:'主形',support:'辅助',discovery:'近看', 'retained-anchor':'保留'};
    const labels=[...new Set(surfaceLayers.map(layer=>{const name=visualFormDnaLibrary.find(form=>form.key===layer.formKey)?.name;return name ? `${name}（${roles[layer.role] || '辅助'}）` : undefined;}).filter((name):name is string=>Boolean(name)))];
    if(labels.length)return labels.join('、');
  }
  // Current layer graphs are authoritative. Never label an omitted candidate as used.
  if(layers?.length) return layers.some(layer=>layer.medium==='physical-lace') ? '完整鞋带实体造型' : '获准独立表面动作';
  return (draft.visualFormKey && visualFormDnaLibrary.find(form=>form.key===draft.visualFormKey)?.name) || draft.visualFormName || '旧稿未记录表现方式';
}
