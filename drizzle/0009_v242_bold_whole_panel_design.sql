INSERT INTO design_library_entries (id,name,category,source_type,status,summary,emotion,palette,composition,techniques,culture_elements,material_fit,creative_risk,trend_score,source_url,observed_at,created_at,updated_at,design_dna)
VALUES (
  'rule-v242-bold-whole-panel-design',
  'V2.42 大胆整片喷涂与整体裁片设计规则',
  'rule',
  'system_rule',
  'active',
  '提高整片设计出现比例。允许把一块或多块完整现有外侧裁片作为大面积主视觉，使用大胆整片改色、整片喷涂、整片渐变、遮罩或跨多个现有外侧裁片的连续色场；不能总是缩成局部点缀。整片设计必须有主色、辅助色与强调色的面积层级，并通过统一的喷涂边缘、渐变方向、遮罩边界、做旧密度或笔触形成一套完整设计，不能把每块裁片平均平涂成互不相关的颜色。所有真实裁片、接缝、开孔、车线与材质纹理必须保留，不能新增、删除或抹平结构。麂皮继续遵守小面积低覆盖限制；其他材料按实物试样确认薄层整片处理。鞋型、鞋底、内侧主体、鞋舌、鞋口、鞋内和 Logo 身份保护规则继续生效。',
  '["大胆","整体性","高识别度"]',
  '[]',
  '完整现有外侧裁片承担大面积主视觉，并与其他外侧部位形成统一色域和工艺关系',
  '["整片改色","整片喷涂","整片渐变","跨裁片连续色场","整片遮罩","大胆面积对撞"]',
  '[]',
  '["皮革","合成革","织物","网布","针织","TPU","橡胶","泡棉","麂皮按严格限制"]',
  0,
  0,
  NULL,
  '2026-09-09',
  '2026-09-09T16:15:00.000Z',
  '2026-09-09T16:15:00.000Z',
  NULL
)
ON CONFLICT(id) DO UPDATE SET
  name=excluded.name,
  category=excluded.category,
  source_type=excluded.source_type,
  status='active',
  summary=excluded.summary,
  emotion=excluded.emotion,
  composition=excluded.composition,
  techniques=excluded.techniques,
  material_fit=excluded.material_fit,
  updated_at=excluded.updated_at;
--> statement-breakpoint
PRAGMA optimize;
