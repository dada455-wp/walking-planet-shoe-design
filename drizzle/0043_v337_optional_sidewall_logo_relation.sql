UPDATE design_library_entries
SET
  summary='宽厚非接地鞋帮／中底侧墙可以成为完整色带；外侧非金属 Logo 可以与它使用同色族、反差色或局部强调色回声。两者是可在多种风格中复用的辅助关系，不是每稿必做，也可只采用其中一个或全部保持原样。绒面、开放网面与接地底纹不随侧墙统一改色。',
  composition='可选的鞋帮长色带＋非金属 Logo 色彩回声；两者可以联动、独立使用或全部不用',
  design_dna=json_set(
    design_dna,
    '$.logoStrategy', '外侧非金属 Logo 可与非接地鞋帮使用同色族、明暗反差或强调色回声，也可保持原样；金属 Logo 保留原材质。',
    '$.transferability', '鞋帮与 Logo 是跨风格可复用的可选辅助关系，不是完成条件。只有主构图和材料适配时才联动；可只使用鞋帮、只处理非金属 Logo，或两者都不用。侧墙仅限非接地区域。'
  ),
  updated_at='2026-09-23T02:00:00.000Z'
WHERE id='ref-v336-b-sidewall-block'
  AND source_type='user_curated_b_38'
  AND updated_at='2026-09-22T12:00:00.000Z'
  AND design_dna IS NOT NULL
  AND json_valid(design_dna);
--> statement-breakpoint
UPDATE design_library_entries
SET
  summary='外侧非金属 Logo 可以通过完整改色、对比描边或明暗反差成为焦点，也可以与非接地鞋帮／中底侧墙建立综合色联动。此关系可用于很多设计，但由主风格与构图选择，不要求每稿使用；未采用时 Logo 与侧墙完整保持原图。',
  composition='可选的非金属 Logo 焦点＋鞋帮综合色回声；不联动时保持原样',
  design_dna=json_set(
    design_dna,
    '$.logoStrategy', '非金属 Logo 可独立改色，也可与非接地鞋帮建立同色、反差或强调色回声；不是每稿必须处理。金属 Logo 保持原材质。',
    '$.transferability', 'Logo 与鞋帮联动是跨风格可选动作。主构图需要时可以采用；Logo 为金属、鞋帮过薄、材料不适配或会破坏主形时，保留一个或两个区域原样。'
  ),
  updated_at='2026-09-23T02:00:01.000Z'
WHERE id='ref-v336-b-logo-spotlight'
  AND source_type='user_curated_b_38'
  AND updated_at='2026-09-22T12:00:00.000Z'
  AND design_dna IS NOT NULL
  AND json_valid(design_dna);
--> statement-breakpoint
PRAGMA optimize;
