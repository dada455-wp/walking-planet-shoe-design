import type { ColorDna } from './color-dna';
import { isSingleLaceColor, type LaceEntityId } from './lace-entity-plan.ts';
import type { LaceTreatment } from './lace-design.ts';

/** Reuse the approved palette, never invent a second shoe palette. */
export function ordinaryLaceColorChoices(palette: ColorDna, explicit: readonly string[] = []): string[] {
  const tokens = explicit.length ? [...explicit] : palette.structuredColors?.length
    ? [...palette.structuredColors].sort((a,b)=>a.percent-b.percent).map(item=>item.hex)
    : palette.colors.split(/[＋+／/、,，]/u).map(item=>item.trim()).reverse();
  const normalize = (value: string) => value.toLowerCase().replace(/色$/u,'');
  const choices: string[] = [];
  for (const token of tokens) if (isSingleLaceColor(token) && !choices.some(color=>normalize(color)===normalize(token))) choices.push(token);
  return choices;
}

export function ordinaryLaceColors(action: LaceTreatment, choices: readonly string[], preserveOriginalA = false): Partial<Record<LaceEntityId,string>> | undefined {
  if (action === 'recolor' && choices.length) return {A:choices[0]};
  if (action === 'front-back' && choices.length >= 2) return {A:choices[0],B:choices[1]};
  if (action === 'double-existing' && choices.length >= 2) return preserveOriginalA ? {B:choices[0]} : {A:choices[0],B:choices[1]};
  return undefined;
}
