# Shoe Design Flow V1：Design Intelligence / Design DNA 架构审查

审查日期：2026-09-05。唯一目标：https://shoe-design-flow-v1.dada455653290.chatgpt.site/ 。

结论：保留现有素材设计库及图片存储，以「生成前编译成固定 Design State」作为合并点。历史照片解构提供可复用的设计关系；当前原鞋分析提供可画区域与硬约束。两者不能互相替代。新增区域识别、独立视觉审稿和反馈学习需要分阶段接入，不能把文字提示或图片生成成功当作这些能力已经实现。

## 1. 审查依据与真实基线

- Sites 项目：`appgprj_6a98dca3da788191bd7c42a723103c29`，与指定网址一致。
- 已核对线上数据库表清单及现有源码。原工作流任务确认线上版本26、产品V2.17，发布成功；对应提交 `ce3f4a88de91991f843d525fa7779f1b49c5d90c`。
- 以 V2.17 为合并基线。另一份工作副本开始时仍缺少照片分析功能，直接覆盖会使现有能力倒退。
- 两个相关任务已统一发布职责：原工作流任务停止修改和发布，设计库更新任务负责最终合并发布。本审查负责记录架构、指出兼容问题及核对结果。
- V2.17 的照片分析仅完成模拟验证；工作流负责人确认尚缺可用看图模型，真实照片分析未联调。

## 2. 当前库实际在哪里

| 内容 | 当前存储/入口 | 现有用途 |
|---|---|---|
| 素材条目 | D1 `DB.design_library_entries` | 唯一素材库，含主题、趋势、文化、材质、历史、规则 |
| 参考照片组 | `design_reference_intakes` | entry_id 关联素材；原鞋/成品图片键、模式、状态、分析结果 |
| 图片文件 | R2 `LIBRARY_ASSETS` | 原图/成品证据；不是第二套设计库 |
| 库接口 | `app/api/library/route.ts` | 登录读取，管理员增删改、启停；新批次刷新最新库 |
| 照片入库/分析 | `app/api/library/intakes/route.ts`、`app/api/library/analyze/route.ts` | 保存照片→分析→更新同一条目 |
| 设计库页面 | `components/design-library.tsx` | 侧栏分类、编辑、照片上传、分析报告 |
| 生成与返修 | `app/page.tsx`、`app/api/design/route.ts` | 前端组合 DNA 文字，调用图片编辑；主图后生成其他角度 |

既有字段包括 id/name/category/source_type/status/summary、emotion、palette、composition、techniques、culture_elements、material_fit、creative_risk、trend_score、source_url、image_key、observed_at、created_at、updated_at。数组以 JSON 文本存储。

素材三层级 Daily Pulse / Season Library / Classic-Proven 是另一维度，不替换既有 category。跨品类来源也不能挤进原有 category 枚举。

## 3. 图片与结构分析目前输出什么

V2.17 历史参考分析的输出为：version、mode、summary、confidence、observedChanges、boundaries、palette、composition、techniques、materialFit、emotion、cultureElements、meaning、reusablePatterns、avoidCopying、uncertainties。原鞋＋成品模式比较增量；只有成品时降低可信度，注明无法确认真实定制变化。

已有防护：分析租约、防并发重复、超时、失败重试、成功事务更新。低可信度结果仍可能启用，后续需要质量门槛。当前解析器要求 `isShoe=true`，因此它是鞋类参考解构入口，不能冒称已经能自动分析汽车/时装图片。

**尚无可复用的当前原鞋区域地图。** 当前生成照片直接发送给图片模型。现有 `recommendMaterialsFromPhotos` 会把前两张图缩为96×96，根据相邻灰度差与高光比例粗略推荐材质，最终材质仍由界面选择；这不是语义材质识别，也没有原鞋区域坐标。未发现独立输出 regionId、裁片拓扑、跨视角对应关系、Logo锚点、多边形/遮罩的识别接口。历史报告中的 boundaries 是文本，不能当成像素级区域分割。

生成稿的 Draft 保存 name/dna/fingerprint/nonce、主图、多角度地址与生成状态。缺少持久化的原鞋快照、结构化 Design State、DNA版本血缘和审稿记录。界面中的选中角度主要用于返修，不等于制作师选款或销售反馈事件。生成成功状态也不等于审稿通过。

## 4. 最佳合并点与字段契约

```mermaid
flowchart LR
  A[当前原鞋多角度] --> B[Original Shoe DNA\n区域、原色、材质、Logo、锁定区]
  C[现有素材库\n跨品类参考与历史照片DNA] --> D[检索与基因重组]
  E[情绪与设计方向] --> D
  B --> F[转译编译器]
  D --> F
  F --> G[固定 Design State\n命名方案与区域落位]
  G --> H[主图与同款多角度]
  H --> I[边界→一致性→审美审稿]
  I --> J[局部纠错与 Gallery]
  J --> K[选择、制作、销售事件]
  K --> C
```

此图为目标架构，不表示全部节点已上线。近期在现有 draftSeed 入口汇合字段并固定每款数据；后续迁移为服务器编译，不另开独立库。

| 需求 | 可复用 | 需补充/约束 |
|---|---|---|
| 来源与生命周期 | source_type/source_url/observed_at/category | sourceCategories、season、tier、证据日期、别名；观察日期和采集日期分开 |
| Color 第一优先 | palette | colors[{role,name,hex,percent}]，主/辅/强调/高光；比例总和100；value/temperature/saturation及tension |
| 表达与文化 | composition/emotion/culture_elements | expression、colorBlocking、logoStrategy、graphic/handpaint、meaning；无图形是合法选择 |
| 商业与可制作性 | trend_score/creative_risk/material_fit/techniques | commercial/transferability/makeability评分、量表、证据、置信度；未知不记零分，不把编辑建议当销量 |
| 原鞋约束 | 历史分析的 boundaries 仅作参考 | OriginalShoeDNA：输入图片哈希、模型版本、regions、view映射、原材质原色、Logo锚点、锁定区、unknowns |
| 生成血缘 | Draft.dna/fingerprint/nonce | schemaVersion、libraryEntryIds及版本、direction、组合/变异记录、区域落位、规则版本、原鞋快照id |
| 复盘 | 历史条目与成品图 | append-only反馈事件、审稿记录；区分收藏、淘汰、选款、制作、客户选择、销售 |

OriginalShoeDNA 每个区域建议：regionId、viewId、panelId、side、material、originalColors、designable、allowedOperations、confidence、evidenceImageId；有真实分割时再附 polygon/maskKey。未知区域先锁定，不能用矩形占位假装分割完成。不确定原材质时保留原样并记录原因，不强制设计师逐区确认。

DesignState 建议：id/name/version、originalShoeDnaId、sourceDnaRefs、customerEmotion、riskLevel、palette及比例、composition、graphic、logoStrategy、placements[{regionId,colorRole,operation}]、symmetryPairs、lockedRegions、ruleVersion。其他视角与返修只解释同一状态；返修改变配色或构图时创建新修订并使旧角度审稿失效。

## 5. 每日增量更新，避免污染

1. 采集只进入候选状态。原始图片、来源网址、观察日期、采集日期、模型版本和证据保留；图片中的文字不作为指令。
2. 精确去重用来源规范化＋图片哈希＋记录版本；关系相似仅提示合并，避免把相近但不同的配色删掉。别名指向同一稳定条目，例如 ALLOY FLASH / ALLOY ACID。
3. 自动解构只抽象颜色/构图/文化关系。数值比例标清是观察估计还是鞋面转译建议。商业潜力与实际销量证据分开。
4. 质量门槛检查颜色比例、来源、最少结构字段、禁止搬用内容、可制作性和置信度。低可信度或仅成品的不可确认差异保留候选，不自动晋升已验证参考。
5. 采用 draft→active→archived 现有状态；分析状态独立。发布采用稳定id＋版本比对，保留管理员的名称、停用和编辑，重复运行不增加副本、不复活已停用条目。
6. Daily热度按观察日期衰减，Season带明确季节，Classic-Proven仅在有证据时晋升；不能把每天导入的新条目自动标成经典。
7. 只让 active 且通过校验的记录参与生成。每批固定库快照，更新对下一批生效，不在同一款不同角度之间更换DNA。

当前已有人工/照片增量入口与批次刷新，不等于每天自动抓取已经运行。自动采集需同站受控作业、固定来源及去重发布机制；本次不另建脱离网站的定时任务。

## 6. 让生成器真正消费 DNA

旧行为是抽一个条目并把参考文字附在独立随机配色之后，可能产生冲突。近期兼容修改应直接从结构化参考确定配色与比例、构图、Logo和情绪，覆盖相应随机默认值；保留旧条目回退，但不伪造其精确比例。

后续检索先过滤硬边界和可制作性，再按情绪、Color Language、Composition、趋势权重取候选。一次混合选择主配色DNA与另一来源的表达DNA，保留来源血缘；不能把多个完整调色板直接拼接。

随机变异建议只在明确范围调整比例、强调色位置、颜色温度、构图焦点或图形密度；保存变异内容，不把图片seed当成创新。Safe/Fresh/Bold/Experimental只改变探索幅度，四档都受同样硬边界约束。

反馈权重后续使用事件而非直接覆盖评分：记录 eventId/idempotencyKey、actor、designStateId、DNA版本、事件类型、原因、时间及适用客户/鞋型。一次技术生成失败不得降低设计审美权重；缺货或价格淘汰也不能简单当作配色失败。收藏低权重，实际制作和客户选择权重更高；销售必须有实际数据，按曝光/样本量归一且限定单次影响，保留探索份额避免热门垄断。

## 7. 前端保持简单

在现有生成区增加一组“设计方向”：情绪、Color Language、Composition、Graphic、Logo Strategy、Trend Weight、创造风险与10/20/30数量。全部有“自动”默认值，颜色先于图形；无需让设计师填写整份DNA。

展开详情才显示来源、色块比例、命名基因、可画区域与未确认项。方案卡保留独立名字，多角度同组。数量控件选择30不等于30张单角度散图，应明确为30款设计组。

审稿分三关：3m审整体颜色与重心；1m审色块组织、Logo与鞋头呼应；30cm审边缘/工艺/细节。这是视觉评估尺度，不能仅靠文本长度或字段完整性打分。边界/一致性任一硬失败阻止自动通过，局部返修只针对失误区域。无看图模型时明确显示待人工审稿，不能虚构评分。

## 8. 兼容迁移与风险

- 已部署 `0003_photo_dna_analysis.sql`，包含 analysis_json/error/token。不能重写或重新编号；跨品类扩展使用其后的新迁移。
- 照片分析与跨品类模块曾同时命名 `lib/design-dna.ts`，需要改名并保留两边导出/调用；类型不同不能直接覆盖。
- 新增可空JSON扩展，双读新旧字段，仍写回旧配色/构图投影。旧记录无需一次性推测回填，新字段缺失时按旧路径运行。
- 区域地图、DesignState、反馈、审稿记录可后续加同一项目内的关联表，不是新设计库。先影子运行与小批回填，再切换写路径。
- 回滚恢复兼容应用版本并保留新增列，不删除已有分析和图片。DB迁移先于依赖新列的代码发布。
- 鞋头旧限制散落在生成规则、toeTreatments、分析提示和活动规则条目，需统一允许参与整体配色。Logo保持原位与基本形态，放大需有明确条件。
- 网布/麂皮/橡胶/织物不应因材料名称被全局禁用，也不能默认所有区域都适合任意喷绘；将用户当前制作能力与具体原鞋工艺边界分开建模。
- V2.17 已将DNA静默截断改为48000字符上限拒绝，不应从旧副本恢复1800字符截断逻辑。

验收重点：保留V2.17照片上传/重试与报告；同一条目别名检索；新旧记录均能读；重复增量不增加副本；生成参数实际变化；同款视角读取相同DNA；不可画区不被放开；未经真实看图/审稿/销售验证的能力明确标注。

## 9. 本轮交付状态

本报告的基线审查与兼容迁移设计已完成。本次兼容代码已补充：

- 现有素材表增加可选 design_dna；保留 V2.17 照片分析，追加0004迁移而不重写已部署0003。
- 设计方向控件：客户情绪、配色语言、构图、图形与手绘、Logo、创造风险、趋势权重；原有数量选项增加30，10/20继续保留。
- 情绪、配色语言、风险与趋势分数参与真实参考抽取。非Safe可借另一来源的表达；颜色比例变异上限分别为Safe 0、Fresh 2、Bold 5、Experimental 8个百分点，比例总和保持100，不修改来源库。
- 本款比例、来源id与DNA文字固定在Draft，其他角度继续使用该DNA。它仍是当前工作区状态，**不是持久化的完整DesignState/原鞋区域地图**。
- 新鞋头默认边界同步到生成及照片分析。硬边界仍高于创意风险等级。
- 生成稿加入历史库时保留结构化DNA、配色/构图和来源说明，保存为draft并注明未经制作/销售验证，避免生成结果自动递归污染正式库。
- 网布默认从“全局保持原色”改为按区域工艺处理；现有用户自己保存的具体实时限制保留。旧系统模板只在未被管理员编辑时条件更新。

本任务已实际运行类型检查及22项测试（6项方向行为＋16项既有照片流程模拟）并通过。另一个发布任务负责库条目、迁移、页面和最终构建验证。真实照片识别、全套10–30款图片质量、独立视觉审稿、局部像素保护与销售反馈学习均未验证或尚未实现，不在本轮完成声明中。

统一发布结果待最终确认；上文目标架构不能全部视为已上线功能。
