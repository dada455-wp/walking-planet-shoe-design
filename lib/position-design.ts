import { drawnRegionCount, PART_MATERIALS } from './manual-shoe-parts.ts';
import {
  surfaceMaterialCapability,
  type SurfaceMaterialCapability,
} from './surface-material-capability.ts';
import { parseDesignIntentContract } from './design-intent-contract.ts';
import { parseRegionDesignIntent } from './region-design-intent.ts';
import {
  SHOE_COMPONENT_ROLES,
  semanticComponentTarget,
  semanticComponentPlanningIntent,
  semanticComponentRowIntent,
  type SemanticShoeComponent,
} from './semantic-shoe-components.ts';

export const POSITION_DESIGN_AREAS = {
  upper: { name: '主要鞋面', surfaces: ['forefoot', 'midfoot', 'quarter'] },
  toe: { name: '鞋头／包头', surfaces: ['toe'] },
  heel: { name: '独立后跟', surfaces: ['heel'] },
  sidewall: { name: '非接地中底侧面', surfaces: ['sidewall'] },
} as const;
export type PositionArea = keyof typeof POSITION_DESIGN_AREAS;
export type PositionSelectionV1 = {
  version: 1;
  flow: 'position-materials-v4138';
  sourceHash?: string;
  rows: {
    position: PositionArea;
    material: keyof typeof PART_MATERIALS | 'unknown';
  }[];
};
export type SemanticPositionRow = {
  id: string;
  position: PositionArea;
  component: SemanticShoeComponent;
  material: keyof typeof PART_MATERIALS | 'unknown';
  label?: string;
  note?: string;
};
export type PositionSelectionV2 = {
  version: 2;
  flow: 'position-materials-v4138';
  sourceHash?: string;
  rows: SemanticPositionRow[];
};
export type PositionSelection = PositionSelectionV1 | PositionSelectionV2;
export type ScopeChoice = {
  flow: 'scope-choice-v4138';
  mode: 'drawn' | 'positions';
  drawn?: unknown;
  positions?: unknown;
  positionInputs?: {
    legacy?: PositionSelectionV1;
    components?: PositionSelectionV2;
  };
};
const plain = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v);

export function positionMaterialPolicy(
  position: PositionArea,
  material: unknown,
): { capability: SurfaceMaterialCapability; issue?: string } {
  const area = POSITION_DESIGN_AREAS[position];
  if (
    typeof material !== 'string' ||
    !Object.hasOwn(PART_MATERIALS, material)
  ) {
    return {
      capability: 'none',
      issue: `${area.name}：请选择本位置的实际材质。`,
    };
  }
  if (position === 'sidewall' && material !== 'rubber' && material !== 'foam') {
    const choice = '非接地中底侧面的材质请改选中底泡棉或非接地橡胶。';
    const inset =
      '皮革嵌片请切换到「候选范围／自己圈选」，独立圈选并确认实际材质。';
    return {
      capability: 'none',
      issue: material === 'leather' ? choice + inset : choice,
    };
  }
  const capability = surfaceMaterialCapability([material], area.surfaces[0]);
  if (capability === 'none') {
    return {
      capability,
      issue:
        material === 'foam'
          ? `${area.name}的材质需要改选。中底泡棉只适用于非接地中底侧面。`
          : `${area.name}与已选材质不匹配，请改选本位置的实际材质。`,
    };
  }
  return { capability };
}

export function designScopeChoice(value: unknown): ScopeChoice {
  if (plain(value) && value.flow === 'scope-choice-v4138') {
    if (!['drawn', 'positions'].includes(String(value.mode)))
      throw Error('设计范围模式无法读取，请重新选择');
    return value as unknown as ScopeChoice;
  }
  return { flow: 'scope-choice-v4138', mode: 'drawn', drawn: value };
}
export function changeDesignScope(
  value: unknown,
  mode: 'drawn' | 'positions',
  ...update: [unknown?]
): ScopeChoice {
  const current = designScopeChoice(value);
  return {
    ...current,
    mode,
    ...(!update.length
      ? {}
      : mode === 'drawn'
        ? { drawn: update[0] }
        : { positions: update[0] }),
  };
}
export const activeManualPartMap = (value: unknown) => {
  const scope = designScopeChoice(value);
  return scope.mode === 'drawn' ? scope.drawn : undefined;
};
/** UI-only caches do not enter the frozen selection or either image transport. */
export function changePositionInput(
  value: unknown,
  version: 1 | 2,
): ScopeChoice {
  const scope = designScopeChoice(value),
    current = scope.positions as PositionSelection | undefined,
    inputs = { ...scope.positionInputs };
  if (current?.version === 1) inputs.legacy = current;
  if (current?.version === 2) inputs.components = current;
  const saved = version === 1 ? inputs.legacy : inputs.components;
  const sourceHash = current?.sourceHash;
  // Keep an old source binding visible to freezePositionSelection. Switching
  // modes must never silently rebind an old shoe's settings to another image.
  const positions = saved || {
    version,
    flow: 'position-materials-v4138' as const,
    rows: [],
    ...(sourceHash ? { sourceHash } : {}),
  };
  return { ...scope, mode: 'positions', positions, positionInputs: inputs };
}
export function savePositionInput(
  value: unknown,
  selection: PositionSelection,
): ScopeChoice {
  const scope = designScopeChoice(value),
    positionInputs = {
      ...scope.positionInputs,
      ...(selection.version === 1
        ? { legacy: selection }
        : { components: selection }),
    };
  return { ...scope, mode: 'positions', positions: selection, positionInputs };
}
export function freezePositionSelection(
  value: unknown,
  sourceHash?: string,
): PositionSelection {
  if (
    !plain(value) ||
    (value.version !== 1 && value.version !== 2) ||
    value.flow !== 'position-materials-v4138' ||
    !Array.isArray(value.rows) ||
    !value.rows.length ||
    value.rows.length > (value.version === 2 ? 24 : 4) ||
    Object.keys(value).some(
      (k) => !['version', 'flow', 'sourceHash', 'rows'].includes(k),
    )
  )
    throw Error('请在“按位置设计”中选择至少一个位置并确认其材质');
  const seen = new Set<string>();
  for (const row of value.rows) {
    if (
      !plain(row) ||
      typeof row.position !== 'string' ||
      !Object.hasOwn(POSITION_DESIGN_AREAS, row.position)
    )
      throw Error('设计位置重复或无法读取');
    if (value.version === 1) {
      if (
        Object.keys(row).sort().join() !== 'material,position' ||
        seen.has(row.position)
      )
        throw Error('设计位置重复或无法读取');
      seen.add(row.position);
    } else {
      const fields = [
        'id',
        'position',
        'component',
        'material',
        ...(row.label === undefined ? [] : ['label']),
        ...(row.note === undefined ? [] : ['note']),
      ];
      if (
        Object.keys(row).sort().join() !== fields.sort().join() ||
        typeof row.id !== 'string' ||
        !/^[a-zA-Z0-9_-]{1,64}$/u.test(row.id) ||
        seen.has(row.id) ||
        typeof row.component !== 'string' ||
        !Object.hasOwn(SHOE_COMPONENT_ROLES, row.component)
      )
        throw Error('部件编号或类型无法读取，请分别确认每一行');
      seen.add(row.id);
      if (row.material === 'composite')
        throw Error('每个部件只填一种实际材质；同处多种材质请分别添加部件');
      if (
        row.label !== undefined &&
        (typeof row.label !== 'string' ||
          !row.label.trim() ||
          row.label.length > 60 ||
          /[\u0000-\u001f\u007f]/u.test(row.label))
      )
        throw Error('部件位置说明请填写1至60字');
      if (
        row.note !== undefined &&
        (typeof row.note !== 'string' ||
          row.note.length > 160 ||
          /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(row.note))
      )
        throw Error('本部件要求请控制在160字内');
    }
    const { issue } = positionMaterialPolicy(
      row.position as PositionArea,
      row.material,
    );
    if (issue) throw Error(issue);
  }
  if (value.version === 2) {
    const groups = new Map<string, Record<string, unknown>[]>();
    for (const row of value.rows as Record<string, unknown>[]) {
      const key = row.position + ':' + row.component,
        items = groups.get(key) || [];
      items.push(row);
      groups.set(key, items);
    }
    for (const group of groups.values())
      if (group.length > 1) {
        const labels = group.map((row) =>
          String(row.label || '')
            .trim()
            .normalize('NFKC')
            .toLowerCase(),
        );
        if (
          labels.some((label) => !label) ||
          new Set(labels).size !== labels.length
        )
          throw Error(
            '同一位置的同类部件，请分别填写不同的位置说明，例如黑色骨架、灰色骨架',
          );
      }
  }
  const hash = sourceHash || value.sourceHash;
  if (
    hash !== undefined &&
    (typeof hash !== 'string' || !/^[a-f0-9]{64}$/.test(hash))
  )
    throw Error('位置设计缺少有效原鞋绑定');
  if (sourceHash && value.sourceHash && sourceHash !== value.sourceHash)
    throw Error('位置任务不属于本次原鞋');
  return {
    version: value.version as 1 | 2,
    flow: 'position-materials-v4138',
    ...(hash ? { sourceHash: hash as string } : {}),
    rows: value.rows,
  } as PositionSelection;
}
export function positionMaterialScope(selection: PositionSelection) {
  const scope: Record<string, string[]> = {};
  for (const p of selection.rows)
    for (const s of POSITION_DESIGN_AREAS[p.position].surfaces)
      scope[s] = [...new Set([...(scope[s] || []), p.material])];
  return scope;
}
export function positionDesignSurfaces(selection: PositionSelection) {
  return [
    ...new Set(
      selection.rows.flatMap((p) => [
        ...POSITION_DESIGN_AREAS[p.position].surfaces,
      ]),
    ),
  ];
}
export function positionDesignMaterials(selection: PositionSelection) {
  return [...new Set(selection.rows.map((p) => p.material))];
}
export function positionColorIntent(selection: PositionSelection, raw: string) {
  if (selection.version === 2)
    return semanticPositionColorIntent(selection, raw);
  const global = parseDesignIntentContract(raw);
  return selection.rows.map((p, i) => {
    const area = POSITION_DESIGN_AREAS[p.position],
      surfaces = area.surfaces as readonly string[];
    const { capability, issue } = positionMaterialPolicy(
      p.position,
      p.material,
    );
    if (issue) throw Error(issue);
    const scoped = global.scopedDirectives.filter(
      (d) =>
        ['any', 'outer', 'both'].includes(d.scope.side) &&
        ['any', 'left', 'both'].includes(d.scope.foot) &&
        (!d.scope.regions.length ||
          d.scope.regions.some(
            (r) => r === p.position || surfaces.includes(r),
          )),
    );
    const coverage =
      scoped.findLast((d) => d.coverage)?.coverage || global.coverage;
    if (
      capability === 'limited' &&
      ['broad', 'all-eligible'].includes(coverage)
    )
      throw Error(
        `${area.name}：${PART_MATERIALS[p.material as keyof typeof PART_MATERIALS]}只允许小面积低覆盖，与整片填色要求冲突，尚未调用生图`,
      );
    const local = capability === 'limited' || coverage === 'local',
      preserve =
        local ||
        global.originalColorRole === 'preserve' ||
        scoped.some((d) => d.originalColorRole === 'preserve');
    return {
      partId: p.position,
      number: i + 1,
      name: area.name,
      position: p.position,
      component: undefined,
      label: undefined,
      requirement: '',
      globalIntent: raw,
      scopeHint: undefined,
      coverage,
      mode: 'linked' as const,
      material: p.material,
      capability,
      local,
      preserve,
      requested: scoped.flatMap((d) => d.colors.requestedTokens),
      surfaces: [...surfaces],
    };
  });
}
export function semanticPositionPlanningIntent(
  selection: PositionSelection,
  raw: string,
) {
  return selection.version === 2
    ? semanticComponentPlanningIntent(selection.rows, raw)
    : raw;
}
function semanticPositionColorIntent(
  selection: PositionSelectionV2,
  raw: string,
) {
  return selection.rows.map((row, i) => {
    const area = POSITION_DESIGN_AREAS[row.position],
      surfaces = area.surfaces as readonly string[],
      globalIntent = semanticComponentRowIntent(selection.rows, row, raw),
      global = parseDesignIntentContract(globalIntent, true),
      localIntent = parseRegionDesignIntent(
        row.note || '',
        globalIntent,
        area.surfaces[0],
        true,
      ),
      local = localIntent.contract;
    if (global.conflicts.length || local.conflicts.length)
      throw Error(
        (row.label || SHOE_COMPONENT_ROLES[row.component].name) +
          '：' +
          [...global.conflicts, ...local.conflicts].join('；'),
      );
    const scoped = global.scopedDirectives.filter(
      (d) =>
        ['any', 'outer', 'both'].includes(d.scope.side) &&
        ['any', 'left', 'both'].includes(d.scope.foot) &&
        (!d.scope.regions.length ||
          d.scope.regions.some(
            (r) => r === row.position || surfaces.includes(r),
          )),
    );
    const coverage =
      local.coverage !== 'open'
        ? local.coverage
        : scoped.findLast((d) => d.coverage)?.coverage || global.coverage;
    const originalRole =
      local.originalColorRole !== 'open'
        ? local.originalColorRole
        : scoped.findLast((d) => d.originalColorRole)?.originalColorRole ||
          global.originalColorRole;
    const noteColors = [
      ...new Set([
        ...localIntent.requestedColors,
        ...(row.note || '')
          .split(/[，,。；;！!？?\n]+/u)
          .filter(Boolean)
          .flatMap(
            (clause) =>
              parseRegionDesignIntent(
                clause,
                globalIntent,
                area.surfaces[0],
                true,
              ).requestedColors,
          ),
      ]),
    ];
    const requested = noteColors.length
      ? noteColors
      : scoped.flatMap((d) => d.colors.requestedTokens).length
        ? scoped.flatMap((d) => d.colors.requestedTokens)
        : global.globalColors.requestedTokens;
    const { capability, issue } = positionMaterialPolicy(
      row.position,
      row.material,
    );
    if (issue) throw Error(issue);
    if (
      capability === 'limited' &&
      ['broad', 'all-eligible'].includes(coverage)
    )
      throw Error(
        (row.label || SHOE_COMPONENT_ROLES[row.component].name) +
          '：该材质只允许小面积低覆盖，不能整片改色',
      );
    const localOnly = capability === 'limited' || coverage === 'local',
      preserve = localOnly || originalRole === 'preserve';
    return {
      partId: row.id,
      number: i + 1,
      name:
        row.label || area.name + '·' + SHOE_COMPONENT_ROLES[row.component].name,
      position: row.position,
      component: row.component,
      label: row.label,
      requirement: row.note || '',
      globalIntent,
      scopeHint: semanticComponentTarget(row.component),
      material: row.material,
      capability,
      local: localOnly,
      preserve,
      requested: [...new Set(requested)],
      surfaces: [...surfaces],
      coverage,
      mode: 'independent' as const,
    };
  });
}
export function designInputCount(value: unknown) {
  const scope = designScopeChoice(value);
  if (scope.mode !== 'positions') return drawnRegionCount(scope.drawn);
  if (
    scope.positions === undefined ||
    (plain(scope.positions) &&
      scope.positions.flow === 'position-materials-v4138' &&
      Array.isArray(scope.positions.rows) &&
      !scope.positions.rows.length)
  )
    return 0;
  return freezePositionSelection(scope.positions).rows.length;
}
export function positionPlanRequestFields(draft: {
  positionSelection?: PositionSelection;
  targetOriginalHash?: string;
  designHypothesis?: { concreteSurfacePlan?: { partExecution?: unknown } };
}): Record<string, string> {
  return draft.positionSelection
    ? {
        positionDesignSelection: JSON.stringify(draft.positionSelection),
        positionExecutionPlan: JSON.stringify(
          draft.designHypothesis?.concreteSurfacePlan?.partExecution,
        ),
        targetOriginalHash: draft.targetOriginalHash || '',
      }
    : {};
}
