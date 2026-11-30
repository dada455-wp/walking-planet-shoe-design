# V4.157 / R26：DINO v5 待确认材质候选

## 授权与本次差异

用户在十一类原图细节观察方法讨论后明确表示“可以替换网站的模型”。本次仅改变 `analysis` 与 `verification` 的网页材质候选引擎：从手工纹理/近邻建议切换到真实 DINO v5 特征与精简材料头，按已核部件范围读取整鞋上下文、宽局部及片内原图细节。十一张方法卡不是十一种互斥模型标签，也不是新增准确率声明。

当前规则面板使用 R26。材质、范围、Logo、鞋带、保护、五视图、下载保存与旧稿任务不变。结构 role 模型、SAM oracle 和内存受限的 ViT-B 试验没有接入此路径。

确认原文、适用范围、十一类方法名称、前后差异和检查结果保存在 `rules/sneaker-rulebook-R26-approval.json`。R25 正文和完整锁文件按原字节归档。本轮集成负责人已经核实最终运行时、资源及验证结果并明确授权最终重锁；build/test 不自动接受规则变更。

## 唯一执行位置与输出界限

`components/smart-shoe-part-picker.tsx` 持有原鞋部件分析入口，`components/material-learning-panel.tsx` 负责候选展示与人工确认。新实现由 `lib/material-model-types.ts`、`lib/material-model-core.ts`、`lib/material-model-client.ts` 及独立 `workers/shoe-material.worker.ts` 执行；原结构 Worker 保留。

新模型结果只有 `draft` / `insufficient`，保留原始八标签分数、`uncalibrated` 标记、原鞋/范围/骨干/头摘要、取样边界与质量原因。模型结果不能成为 `known`、人工确认、实际材质赋值或设计许可，不能自动改写 `material` / `confirmed` / `selected`。精确同原鞋、同范围的本人历史确认仍是独立事实来源。

新特征不写入旧60维本人学习库，不截断1152维特征冒充旧版。原图、mask、wide/local/whole坐标须可核对；原生像素不足时保留证据不足，显示放大和重采样不构成新纹理证据。当前v5尚未通过独立盲验，网页运行、程序测试或高分不能证明跨鞋可靠判材或物理化学成分。

这里的原图像素指工作区实际 `File` 的像素，保留既有上传边界：`compressImage(file,true)` 对最长边不超过2400的文件保持原文件，超过2400时按原流程转成最长边2400的PNG。本轮不改上传、保存或生成输送合同。工作区图像可以比1600边长mask保留更多细节，但独立6k测试只验证adapter/Worker的输入能力，不代表整站上传后仍保留6k相机原文件，也不是完整工作台6k流程验收。

模型、精简头、配置、处理器配置、许可、清单及两个 Worker 均由同源资源按需运行；不上传原鞋去新增识别服务，不新增收费调用，不自动重生图片。材质模型目录的 `.gitattributes` 使用 `* -text` 保留资源原始字节，避免跨电脑检出换行转换造成清单摘要校验失效；此约束同样纳入规则锁。

## 冻结生成协议

可见产品版本更新不等于生成合同升级。新网页仍使用既有 `clientBuild=V4.156`；R26只属于网页候选分析。

`lib/sneaker-rulebook.ts` 将 `SNEAKER_RULEBOOK_VERSION=R26` 与 `SNEAKER_GENERATION_RULEBOOK_VERSION=R25` 分开。生成规则引用继续由冻结常量产生，引用中的版本、ID顺序和原有句子逐字保持。`app/api/design/route.ts` 对 `designContractRevision>=156` 的既有规则头读取冻结生成常量，其余分支与提示词正文不改。过去版本依原映射重放；旧稿不补规划、不套新材质候选。

在规则改动前，用真实页面编译器与两条发送路径保存了7847a1c的两组确定性V4.156输出，涵盖同位置实体覆件/露网的独立任务与已核规则引用。夹具仅使用合成测试图片，无付费图片服务。`tests/material-model-rulebook-v4157.test.mjs` 对完整prepare-direct提示与relay提示逐字比较，并校验所有未授权规则的正文/owner保持R25。

## 必须完成的验证

1. 资源与隔离：骨干、精简头、配置、许可、清单、独立Worker及构建脚本纳入锁；校验真实模型加载与输出维度，加载失败、取消、换图、账号及迟到结果不回填旧范围。
2. 原图证据：whole/wide/local均读取实际原图并记录坐标和原生像素尺寸。实际入候选的14×14采样片，196个原像素中心必须逐点位于已核mask内，稀疏探针不能代替整片检查。224×224 native上下文、whole和wide窗口可以包含邻部件、Logo或保护件；它们仅是上下文，不是纯材质标签、分割结果或设计范围，不能把邻片材质转给目标片。新增2个反例已通过，核实现有最终Worker已逐点覆盖196个像素中心；本次只补测试，不改生产代码、Worker或模型权重。生产/Worker摘要保持相同，已完成的49项浏览器检查继续适用，无需为仅补测试重复推理。
3. 权限与学习库：DINO候选不产生known或确认/选择字段，不触发onFill和自动材质赋值；已确认事实另走原逻辑，旧60维样本、备份、撤销、历史稿保持。
4. 模型表现：按独立原鞋组记录留出结果、弱类别与未知；照片外观、用户材质事实和官方部件说明分源。不把方法卡、训练内例子、同图crop留出或程序通过称为独立盲验。
5. 历史请求：运行新增V4.156逐字回归、既有semantic-position-execution、材质/保护/鞋带及五视图相关检查。旧clientBuild的头和冻结正文不得随R26变化。
6. 发布门禁：相关回归、`node --experimental-strip-types scripts/audit-design-prompts.mjs`、类型检查、最终规则锁和生产构建。原任务卡/提示词预算不放宽，不删独有要求凑绿。

## 当前验证状态

本轮集成负责人已审查并授权最终重锁，授权记录状态为 `authorized-and-validated`。此状态仅表示本次候选接入的程序、资源、浏览器及冻结协议门禁已核实，不表示模型通过独立盲验或候选成为已确认材质。

最终快照从R25归档引用、R26确认记录及已审查的运行时源码/资源收集生成，随后执行 `check:rules`。生产构建已通过，现有日志为 `D:/AI/updates/shoe-v4157-validation/production-build.log`，结尾记录 `Build complete.`。构建后运行时代码、权重与Worker保持已构建版本，212项规则锁核验无漂移；本次仅补齐说明与批准记录，无需重复构建或浏览器推理。官方打包与发布尚未执行，实际发布以原站工具返回的新源码SHA为准。

## 已完成的规则准备检查

- 新增3项R26/冻结生成兼容检查通过；两组7847a1c的V4.156 prepare-direct与relay完整提示逐字相同。
- 相关兼容检查28项中27项通过。唯一失败是旧tongue-boundary测试仍寻找已过时的字面量clientBuild V4.122；已对7847a1c原app/page.tsx复现同一断言失败，未修改该断言或业务来凑绿。
- 实际双路指令审计238份主图、15份视图，issues为空，主图5548–15387字符，原预算保持。
- 独立审读实际候选路径：DINO只进入ambiguous/insufficient展示；known/onFill只来自active且本人明确确认、原鞋摘要与范围摘要相同的旧样本。两者没有混用。
- 六文件专项检查78/78通过，记录为 `targeted-tests-native-holes.tap`，其中包含新增2项原生采样片小孔反例。
- 浏览器49项核心检查通过，无JavaScript错误；实际完成ECCO、XA推理及独立harness的6k输入推理。6k结果只覆盖adapter/Worker，不覆盖现有上传压缩后的完整工作台流程。最终材质Worker SHA256为 `b7f67ec6d55bf4901c6ad7b8ac169decb60294033de4bf63344f94729579394e`，与已实测版本相同。类型检查通过。
- 最终收集212项规则源与资源，新增材质runtime、Worker、权重、精简头、配置、许可及保留原始字节的 `.gitattributes` 均已登记。R26快照获准写入；生产构建已通过并引用上述现有日志，官方打包与发布由集成负责人接手。
