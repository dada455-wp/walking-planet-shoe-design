/** Appearance preservation is separate from preserving the original Logo geometry. */
export function preservesOriginalLogo(intent: string): boolean {
  return intent.split(/[，,。；;\n]/u).some(clause => {
    if (/(?:不要|别|不能)(?:保持|保留)/u.test(clause)) return false;
    return /(?:保持|保留|维持)(?:原)?(?:Logo|标志|原标)(?:的)?(?:原样|原色|不变|颜色不变|完整原样)|(?:Logo|标志|原标)(?:的)?(?:原色|颜色)?(?:保持原样|保持不变|原样|不变|不设计|不改|别动|不要改)(?!变?(?:形状|尺寸|大小|比例|位置|字形))|(?:不设计|不更换|不改动|不要改|不改|别动)(?:原)?(?:Logo|标志|原标)(?!的?(?:形状|尺寸|大小|比例|位置|字形))|^(?:保持|保留)(?:原)?(?:Logo|标志|原标)$/iu.test(clause.trim());
  });
}

export function conflictsWithOriginalLogo(intent: string, authorized = false): boolean {
  if (replacesOriginalLogo(intent)) return true;
  if (authorized) return false;
  return intent.split(/[，,。；;\n]/u).some(clause => {
    // A promise to preserve the shoe/material cannot cancel a positive Logo edit
    // elsewhere in that same clause. Negation applies to the edit verb itself.
    const edits=clause.matchAll(/(?:Logo|原标|标志|商标)(.{0,12}?)(改色|换色|渐变|描边|重画|遮盖|覆盖|放大|变形|同构|延伸)|(改色|换色|渐变|描边|重画|遮盖|覆盖|放大|变形|同构|延伸).{0,12}?(?:Logo|原标|标志|商标)/giu);
    return [...edits].some(match=>{
      const prefix=clause.slice(0,match.index)+(match[3] ? '' : match[1]);
      return !/(?:不要|不能|不可|不许|禁止|避免|别|不)(?:再|去|做|给|把|将)?(?:原鞋(?:的)?|鞋上(?:的)?)?(?:重新)?$/u.test(prefix);
    });
  });
}

/** Surface permission never authorizes replacing an existing mark. Negation is
 * clause-local so a nearby “preserve structure” cannot authorize removal. */
export function replacesOriginalLogo(intent: string): boolean {
  return intent.split(/[，,。；;\n]|但是|不过|但/u).some(raw => {
    const clause = raw.trim();
    if (/不要|不能|不可|不得|禁止|避免|别|不许|不允许|不替换|不覆盖|不删除|不抹|不去掉/u.test(clause)) return false;
    const mark = '(?:原(?:有)?\\s*)?(?:Logo|标志|商标|原标|字标)(?:本体)?(?!周围|周边|外围|背景|承载面|附近)';
    if (new RegExp(`(?:删除|去掉|移除|抹掉|擦除|遮住|遮盖|覆盖|替换|取代|重做|重画)\\s*(?:原鞋的|鞋上的|原来的|这个|该)?\\s*${mark}`, 'iu').test(clause)) return true;
    if (new RegExp(`${mark}\\s*(?:删除|去掉|移除|抹掉|擦除|重画|替换掉)`, 'iu').test(clause)) return true;
    if (new RegExp(`${mark}\\s*(?:改成|换成|变成).{0,12}(?:图案|图形|像素|蝴蝶|恐龙|动物|角色|贴片|小猫|小鸟)`, 'iu').test(clause)) return true;
    return new RegExp(`(?:用|让).{1,16}(?:替换|取代|代替|盖住)\\s*${mark}`, 'iu').test(clause);
  });
}
