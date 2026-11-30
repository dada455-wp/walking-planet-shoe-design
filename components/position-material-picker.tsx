'use client';

import {
  POSITION_DESIGN_AREAS,
  designScopeChoice,
  changePositionInput,
  savePositionInput,
  positionMaterialPolicy,
  type PositionArea,
  type PositionSelection,
  type PositionSelectionV1,
  type PositionSelectionV2,
  type SemanticPositionRow,
} from '../lib/position-design';
import { PART_MATERIALS } from '../lib/manual-shoe-parts';
import {
  SHOE_COMPONENT_ROLES,
  type SemanticShoeComponent,
} from '../lib/semantic-shoe-components';

export function PositionMaterialPicker({
  value,
  onChange,
}: {
  value: unknown;
  onChange: (value: unknown) => void;
}) {
  const saved = designScopeChoice(value).positions as
    | PositionSelection
    | undefined;
  const semantic = saved?.version !== 1;
  const rows =
    saved?.version === 1 && Array.isArray(saved.rows) ? saved.rows : [];
  const save = (next: PositionSelectionV1['rows']) =>
    onChange(
      savePositionInput(value, {
        version: 1,
        flow: 'position-materials-v4138',
        ...(saved?.sourceHash ? { sourceHash: saved.sourceHash } : {}),
        rows: next,
      }),
    );
  const modes = (
    <div
      style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}
    >
      <button
        type="button"
        aria-pressed={semantic}
        onClick={() => onChange(changePositionInput(value, 2))}
      >
        按部件直接设计
      </button>
      <button
        type="button"
        aria-pressed={!semantic}
        onClick={() => onChange(changePositionInput(value, 1))}
      >
        按大位置设计（旧）
      </button>
    </div>
  );
  if (semantic) {
    const components: PositionSelectionV2 =
      saved?.version === 2
        ? saved
        : { version: 2, flow: 'position-materials-v4138', rows: [] };
    const saveComponents = (next: SemanticPositionRow[]) =>
      onChange(savePositionInput(value, { ...components, rows: next }));
    const update = (id: string, patch: Partial<SemanticPositionRow>) =>
      saveComponents(
        components.rows.map((row) => {
          if (row.id !== id) return row;
          const next = { ...row, ...patch };
          if (next.label === undefined) delete next.label;
          if (next.note === undefined) delete next.note;
          return next;
        }),
      );
    const inputStyle = {
      display: 'block' as const,
      width: '100%',
      padding: 9,
      marginTop: 6,
      border: '1px solid #bdc5ba',
      borderRadius: 7,
      background: 'white',
    };
    return (
      <section
        className="sf4-surface-selector"
        aria-label="按部件直接设计与材质选择"
      >
        {modes}
        <b>按部件直接设计</b>
        <p>
          只添加本次要设计的可见部件。同一鞋侧的骨架和网面可以分别填写；每行使用自己的材质和要求，未添加的层保留原鞋。
        </p>
        {components.rows.map((row, index) => {
          const issue =
            row.material !== 'unknown'
              ? positionMaterialPolicy(row.position, row.material).issue
              : undefined;
          const needsLabel =
            components.rows.filter(
              (other) =>
                other.position === row.position &&
                other.component === row.component,
            ).length > 1;
          const materials = Object.entries(PART_MATERIALS).filter(
            ([id]) =>
              id !== 'composite' &&
              !positionMaterialPolicy(row.position, id).issue,
          );
          return (
            <fieldset
              key={row.id}
              style={{
                padding: 14,
                border: '1px solid #cbd0c8',
                borderRadius: 10,
                margin: '12px 0',
                background: 'white',
              }}
            >
              <legend>
                部件 {index + 1}
                {row.label ? ' · ' + row.label : ''}
              </legend>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))',
                  gap: 12,
                }}
              >
                <label>
                  大位置
                  <select
                    aria-label={'部件' + (index + 1) + '位置'}
                    style={inputStyle}
                    value={row.position}
                    onChange={(event) => {
                      const position = event.target.value as PositionArea;
                      update(row.id, {
                        position,
                        ...(row.material !== 'unknown' &&
                        positionMaterialPolicy(position, row.material).issue
                          ? { material: 'unknown' as const }
                          : {}),
                      });
                    }}
                  >
                    {Object.entries(POSITION_DESIGN_AREAS).map(([id, item]) => (
                      <option key={id} value={id}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  部件类型
                  <select
                    aria-label={'部件' + (index + 1) + '类型'}
                    style={inputStyle}
                    value={row.component}
                    onChange={(event) =>
                      update(row.id, {
                        component: event.target.value as SemanticShoeComponent,
                      })
                    }
                  >
                    {Object.entries(SHOE_COMPONENT_ROLES).map(([id, item]) => (
                      <option key={id} value={id}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  实际材质
                  <select
                    aria-label={'部件' + (index + 1) + '材质'}
                    aria-invalid={issue ? true : undefined}
                    style={inputStyle}
                    value={row.material}
                    onChange={(event) => {
                      const material = event.target
                        .value as SemanticPositionRow['material'];
                      if (
                        material !== 'unknown' &&
                        (material === 'composite' ||
                          positionMaterialPolicy(row.position, material).issue)
                      )
                        return;
                      update(row.id, { material });
                    }}
                  >
                    <option value="unknown">请选择实际材质</option>
                    {issue && (
                      <option value={row.material} disabled>
                        {
                          PART_MATERIALS[
                            row.material as keyof typeof PART_MATERIALS
                          ]
                        }
                        （请改选）
                      </option>
                    )}
                    {materials.map(([id, name]) => (
                      <option key={id} value={id}>
                        {name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <label style={{ display: 'block', marginTop: 10 }}>
                部件位置说明{needsLabel ? '（同类部件必填）' : '（可选）'}
                <input
                  aria-label={'部件' + (index + 1) + '位置说明'}
                  style={inputStyle}
                  value={row.label || ''}
                  maxLength={60}
                  placeholder="例如黑色骨架、灰色骨架"
                  onChange={(event) =>
                    update(row.id, { label: event.target.value || undefined })
                  }
                />
              </label>
              <label style={{ display: 'block', marginTop: 10 }}>
                本部件要求（可选）
                <textarea
                  aria-label={'部件' + (index + 1) + '要求'}
                  style={inputStyle}
                  rows={2}
                  maxLength={160}
                  value={row.note || ''}
                  placeholder="例如整片蓝橙渐变；或保留原底，只画蓝色小星星。只作用这一行。"
                  onChange={(event) =>
                    update(row.id, { note: event.target.value || undefined })
                  }
                />
              </label>
              {issue && <p role="alert">{issue}</p>}
              <small>
                {row.material === 'mesh' ||
                row.material === 'knit' ||
                row.material === 'suede'
                  ? '本部件保留原底、孔隙或绒毛，只作小面积低覆盖。'
                  : row.position === 'sidewall'
                    ? '只设计真实非接地中底侧面；接地外底及其包边保持。'
                    : '按原鞋可见结构落位，鞋舌、领口等保护部件保持。'}
              </small>
              <div style={{ marginTop: 10 }}>
                <button
                  type="button"
                  aria-label={'移除部件' + (index + 1)}
                  onClick={() =>
                    saveComponents(
                      components.rows.filter((other) => other.id !== row.id),
                    )
                  }
                >
                  移除本部件
                </button>
              </div>
            </fieldset>
          );
        })}
        <button
          type="button"
          disabled={components.rows.length >= 24}
          onClick={() =>
            saveComponents([
              ...components.rows,
              {
                id: 'component-' + crypto.randomUUID(),
                position: 'upper',
                component: 'main-surface',
                material: 'unknown',
              },
            ])
          }
        >
          添加要设计的部件
        </button>
        <p>
          部件按这双原鞋实际存在的结构添加。LOGO与鞋带仍在各自入口设置；生成后核对部件边界和设计效果。
        </p>
      </section>
    );
  }

  return (
    <section className="sf4-surface-selector" aria-label="按位置设计与材质选择">
      {modes}
      <div className="sf4-surface-head">
        <div>
          <b>按大位置设计</b>
          <span>
            每个大位置只选一种材质。同处的实体覆件和网面需要分别确认时，请使用「按原鞋部件点选」。
          </span>
        </div>
      </div>
      <div className="sf4-surface-grid">
        {Object.entries(POSITION_DESIGN_AREAS).map(([key, area]) => {
          const position = key as PositionArea;
          const row = rows.find((item) => item.position === position);
          const issue =
            row && row.material !== 'unknown'
              ? positionMaterialPolicy(position, row.material).issue
              : undefined;
          const issueId = 'position-material-issue-' + position;
          const materials = Object.entries(PART_MATERIALS).filter(
            ([id]) => !positionMaterialPolicy(position, id).issue,
          );
          const savedLabel =
            row && Object.hasOwn(PART_MATERIALS, row.material)
              ? PART_MATERIALS[row.material as keyof typeof PART_MATERIALS]
              : '原保存材质';

          return (
            <div
              key={position}
              style={{
                padding: 14,
                border: row ? '2px solid #245bff' : '1px solid #cbd0c8',
                borderRadius: 10,
                background: row ? '#f0f3ff' : 'white',
              }}
            >
              <label style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <input
                  type="checkbox"
                  checked={!!row}
                  onChange={(event) =>
                    save(
                      event.target.checked
                        ? [...rows, { position, material: 'unknown' }]
                        : rows.filter((item) => item.position !== position),
                    )
                  }
                />
                <b>{area.name}</b>
              </label>
              {row && (
                <>
                  <label style={{ display: 'block', marginTop: 12 }}>
                    本位置材质
                    <select
                      aria-label={area.name + '材质'}
                      aria-invalid={issue ? true : undefined}
                      aria-describedby={issue ? issueId : undefined}
                      value={row.material}
                      onChange={(event) => {
                        const material = event.target
                          .value as typeof row.material;
                        if (
                          material !== 'unknown' &&
                          positionMaterialPolicy(position, material).issue
                        )
                          return;
                        save(
                          rows.map((item) =>
                            item.position === position
                              ? { ...item, material }
                              : item,
                          ),
                        );
                      }}
                      style={{
                        display: 'block',
                        width: '100%',
                        padding: 9,
                        marginTop: 6,
                        border: '1px solid #bdc5ba',
                        borderRadius: 7,
                      }}
                    >
                      <option value="unknown">请选择实际材质</option>
                      {issue && (
                        <option value={row.material} disabled>
                          {savedLabel}（请改选）
                        </option>
                      )}
                      {materials.map(([id, label]) => (
                        <option key={id} value={id}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </label>
                  {issue ? (
                    <small
                      id={issueId}
                      role="alert"
                      style={{ display: 'block', marginTop: 8 }}
                    >
                      {issue}
                    </small>
                  ) : (
                    <small style={{ display: 'block', marginTop: 8 }}>
                      {row.material === 'suede'
                        ? '麂皮／反绒：不能大范围改色，可加适配鞋型的小图案、小符号，保留原底与绒毛。'
                        : position === 'sidewall'
                          ? '仅真实非接地中底侧面，接地外底及其包边、上翻边继续保护。皮革嵌片请独立圈选。'
                          : '在原鞋可确认的相容部件内设计；鞋舌、整片领口等保护部件不开放。'}
                    </small>
                  )}
                </>
              )}
            </div>
          );
        })}
      </div>
      <p>
        已选材质决定本位置可用的工艺。实体面可用完整色面、图形或肌理；开放网面和针织只允许局部低覆盖。
      </p>
    </section>
  );
}
