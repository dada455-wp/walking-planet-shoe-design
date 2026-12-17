import type { LibraryEntry } from './library-db';
import { hasCertifiedColorSeed } from './color-dna.ts';
import { compileLegacyReferencePrograms, librarySurfaceClauses } from './legacy-reference-program.ts';
import { compileDesignAssetSemantics, type DesignSemanticCue, type SemanticGap } from './design-asset-semantics.ts';
import { grammarFormKeys, grammarCraftKeys } from './design-reference-program.ts';

/** Only a successfully compiled, independent surface relationship can refine an
 * existing layer. Raw DNA, physical actions and historical quotas are not prompts. */
export function compileLibraryDnaSurfaceSemantics(entries: readonly LibraryEntry[]) {
  const dnaEntries = entries.filter(entry => entry.designDna && entry.designDnaStatus !== 'invalid');
  const compiled = compileLegacyReferencePrograms(dnaEntries, { separatePhysical: true });
  const supported = new Set(compiled.programs.flatMap(program => program.sourceIds));
  const projections = dnaEntries.filter(entry => supported.has(entry.id)).map(entry => ({
    ...entry, summary: '', composition: librarySurfaceClauses(entry).surface.filter(clause =>
      // Existing layers already own their placement, primary shape and palette.
      // Keep finish/detail only; never append the source's second whole-shoe layout.
      !/主焦点|主场|主形|主标记|主角色|主符号|鞋头|侧面|后跟|前掌|中腰|反侧|两端|前后|远端|主色|色块|大色面|深色块|底色|颜色|配色|一处|一侧|剪裁|针脚|机械路径/u.test(clause),
    ).join('；'),
    emotion: [], techniques: [], cultureElements: [], designDna: undefined,
    design_dna: undefined, designDnaStatus: 'absent' as const,
  }));
  const semantics = compileDesignAssetSemantics(projections);
  const cues = semantics.cues.map(cue => {
    const programs = compiled.programs.filter(program => program.sourceIds.includes(cue.source.id));
    const grammar = programs.flatMap(program => program.grammar.filter(layer => layer.medium === 'surface' && layer.role === 'primary'));
    return {...cue, surfaceCompatibility: {
      forms: [...new Set(grammar.flatMap(layer => grammarFormKeys[layer.key] || []))],
      crafts: [...new Set(grammar.flatMap(layer => grammarCraftKeys[layer.key] || []))],
      mechanisms: [...new Set(programs.flatMap(program => program.mechanismKeys))],
    }};
  });
  return { cues, gaps: [...compiled.gaps, ...semantics.gaps] };
}

export function compileLibraryPlanningSemantics(entries: readonly LibraryEntry[]) {
  const plain = compileDesignAssetSemantics(entries.filter(entry => !entry.designDna));
  const dna = compileLibraryDnaSurfaceSemantics(entries);
  const cues: DesignSemanticCue[] = [];
  for (const cue of [...plain.cues, ...dna.cues]) if (!cues.some(existing => existing.contentKey === cue.contentKey)) cues.push(cue);
  const gaps: SemanticGap[] = [...plain.gaps, ...dna.gaps];
  return { cues, gaps };
}

/** Capability status is not a claim that a particular draft selected this entry. */
export function libraryDesignApplication(entry: LibraryEntry) {
  if (entry.status !== 'active') return { labels: ['未参与新设计'], details: ['启用后才进入候选；历史设计保持原方案。'] };
  if (entry.category === 'rule') return { labels: ['规则资料'], details: ['通过已确认规则统一执行，不作为设计图案候选。'] };
  if (entry.category === 'material') return { labels: ['材料资料'], details: ['用于材料边界，不作为构图候选。'] };
  const compiled = compileLegacyReferencePrograms([entry], { separatePhysical: true });
  const semantics = compileLibraryPlanningSemantics([entry]);
  const physical = librarySurfaceClauses(entry).physical.length > 0;
  const labels = [
    ...(hasCertifiedColorSeed(entry) ? ['配色可选'] : []),
    ...(compiled.programs.length ? ['表面构图可选'] : []),
    ...(semantics.cues.length ? ['相容表面表达可选'] : []),
    ...(physical ? ['实体动作另行核对'] : []),
  ];
  const details = [
    ...(compiled.programs.length ? ['表面构图可用于自由创作或手选发散；自动参考仍使用经过核对的实际构图图源。'] : []),
    ...(semantics.cues.length ? ['自动参考仅借用与已选表面相容的表达，不另加主构图、颜色或实体。'] : []),
    ...compiled.gaps.map(gap => gap.reason),
    ...(!compiled.programs.length && !semantics.cues.length ? ['表面表达暂未进入候选；可补充独立、明确的形状与层次关系。'] : []),
    '可选不等于本稿已采用，是否执行取决于该稿选择、材质与范围；实际成图仍须核对。',
  ];
  return { labels: labels.length ? labels : ['待补充可用设计内容'], details: [...new Set(details)] };
}
