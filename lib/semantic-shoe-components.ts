/** User-selected visible carriers, not a detector, mask or fixed shoe template. */
export const SHOE_COMPONENT_ROLES = {
  'main-surface': {
    name: '主体表面',
    target: '本位置实际可见的主体表面，按原鞋裁片与连续面定位',
  },
  'overlay-frame': {
    name: '覆件／骨架',
    target: '本位置实际可见的独立覆件或骨架；露出的下层织物不属于这一行',
  },
  'exposed-textile': {
    name: '露出织物／网面',
    target: '本位置实际露出的网面、针织或织物；不包含覆盖在其上的骨架与覆片',
  },
  inset: {
    name: '独立嵌片',
    target: '本位置实际可见、与周围载体有清楚分界的独立嵌片',
  },
} as const;
export type SemanticShoeComponent = keyof typeof SHOE_COMPONENT_ROLES;
export type SemanticComponentIdentity = {
  component: SemanticShoeComponent;
  label?: string;
};
export const semanticComponentTarget = (role: SemanticShoeComponent) =>
  SHOE_COMPONENT_ROLES[role].target;
const roleTerms: Record<SemanticShoeComponent, RegExp> = {
  'main-surface': /主体(?:表面|面)?|主表面|连续面/u,
  'overlay-frame': /骨架|覆件|覆片|覆盖片|支撑片/u,
  'exposed-textile': /网面|网窗|网布|针织|飞织|织物|织面|布面/u,
  inset: /嵌片|嵌饰|嵌入片/u,
};
// Independent actions and fixed boundaries remain visible to the common guards.
const sharedBoundary =
  /logo|字标|品牌|标志|原标|鞋带|鞋舌|鞋口|领口|内里|拉环|眼圈|孔位|外底|接地|保护/iu;
function clauses(raw: string) {
  return raw.match(/[^，,。；;！？!?\n]+[，,。；;！？!?\n]*/gu) || [];
}
function targets(text: string, rows: readonly SemanticComponentIdentity[]) {
  const labels = rows.filter((row) => row.label && text.includes(row.label));
  const roles = (Object.keys(roleTerms) as SemanticShoeComponent[]).filter(
    (role) => roleTerms[role].test(text),
  );
  return { labels, roles };
}
/** Generic planning sees shared instructions only; full original text stays in
 * the frozen component contract for the separately scoped row compiler. */
export function semanticComponentPlanningIntent(
  rows: readonly SemanticComponentIdentity[],
  raw: string,
) {
  return clauses(raw)
    .flatMap((clause) => {
      if (sharedBoundary.test(clause))
        return [
          /字标|品牌|标识/u.test(clause) && !/logo|标志|原标/iu.test(clause)
            ? '原Logo：' + clause
            : clause,
        ];
      const { labels, roles } = targets(clause, rows);
      return !labels.length && !roles.length ? [clause] : [];
    })
    .join('')
    .trim();
}
/** Exact labels outrank role names. No material is inferred from those words. */
export function semanticComponentRowIntent(
  rows: readonly SemanticComponentIdentity[],
  row: SemanticComponentIdentity,
  raw: string,
) {
  return clauses(raw)
    .filter((clause) => {
      if (sharedBoundary.test(clause)) return false;
      const { labels, roles } = targets(clause, rows);
      if (labels.length)
        return !!row.label && labels.some((item) => item.label === row.label);
      return !roles.length || roles.includes(row.component);
    })
    .join('')
    .trim();
}
