# Design DNA 自动供给连接

数据仍在原 Sites 项目 `appgprj_6a98dca3da788191bd7c42a723103c29`，D1 绑定 `DB` 的 `design_library_entries.design_dna`。图片仍在 `LIBRARY_ASSETS`，本接口不下载来源图片。不创建站点或第二套设计库。

## 调用

- `POST /api/library/ingest`：提交 JSON；每批 1–20 个候选，最多 256KB。
- `GET /api/library/ingest?source=...&batchId=...`：查询原批次结果及当前 Creator 可读性。
- `DELETE` 同一查询地址：仅清理由 `testRun:true` 批次新建、且之后未被管理员编辑的测试记录。正式记录不可通过这个入口删除。
- 身份：站内现有管理员会话，或专用 `Authorization: Bearer …`。专用凭据保存为 Sites secret `DESIGN_DNA_INGEST_TOKEN`，只授权这个同步路由，不授予账号管理或通用库删除权限。
- 站点仍私有；外部服务另外使用已获授权的 Sites 访问凭据，头为 `OAI-Sites-Authorization: Bearer …`。不要把这两种凭据放进候选、网页代码、仓库或日志。

调用脚本：`node scripts/sync-design-dna.mjs batch.json`。调用环境设置 `DESIGN_DNA_INGEST_TOKEN` 与 `DESIGN_DNA_SITES_AUTH`；可设置 `DESIGN_DNA_SITE_URL`。第二参数支持 `dry-run`、`status`、`cleanup`。凭据从安全环境注入，不作为命令参数。遇到超时先 `status`，再用完全相同的 batchId 和正文重试；409 busy 或 503 可稍后重试。409 payload conflict 必须检查批次 ID，不能盲目换 ID。

## 输入合同

根字段：`source`（稳定供给者标识）、`batchId`（稳定批次标识）、`candidates`；可选 `dryRun` 和 `testRun` 布尔值。

候选必填：`id,name,pool,sourceDate,season,sourceLineage,colors,colorRelation,colorTension,trendWeight,creativeRisk,portability,fabricationModes,materialFit,evidence,placement,composition,expression,finish,logoStrategy,culture,emotion`。

- pool：`daily / season / classic / mutation`。前三者对应旧 tier；mutation 兼容映射到 season，原 pool 保留在 `design_dna.supply.pool`。
- sourceLineage：1–8 个 `{url,title,category}`，保留来源血缘。类别为自由文本，可用腕表、职业／城市文化等，不强改旧 UI 枚举。URL 仅作证据保存，不自动访问。
- colors：2–8 个 `{role,name,hex,percent}`；六位 HEX，百分比合计 100。role 可用 dominant、secondary、accent、highlight。
- colorTension：1–5；trendWeight、creativeRisk：0–1（映射旧 trend_score 的 0–10）。
- culture、emotion、fabricationModes、materialFit：字符串数组，可空，未知信息不能编造。
- attributes 可选白名单：value、temperature、saturation、reflectivity、opacity、graphicDensity、handpaintDensity、substrateResponse、patternVisibility、containmentZone、seriesUseCase、seriesConstant。接受短文本、0–100 数值或短文本数组；原样保留作查询资料，不把所有扩展字段强塞给 Creator。
- 候选不能设置 category、status、rule 或生产边界。新增记录固定为 trend 或 historical，进入原库并启用。字段只提供参考，现有 Creator 的风格、制作与保护区逻辑仍决定最终执行。

## 查重、兼容与幂等

名称和外部 ID 不作为唯一判断依据。色彩比较采用 CIELAB 距离与面积质量匹配，比例对调也产生距离；其他维度使用中英文概念归一化、词片重叠，比较落位、构图、表达、表面、Logo、文化与情绪。不是通用语义模型，未覆盖的同义表达可能需要人工核对。Color 占评分 45%，但核心表达差异不能仅因配色相近而合并。

- EXISTING：保持原风格、图片、名称与状态，仅新增证据和提高趋势权重（max，重复证据不叠加）。管理员停用记录不自动启用。
- VARIANT：不建第二条记录；完整变体挂在原条目同步元数据，并兼容附入现有 innovationDirections。
- NEW：验证旧 DesignDna 后创建原库记录，扩展字段放入可选 supply 节点。
- REVIEW / INVALID：不写候选，返回原因。旧资料关键维度缺失时宁可返回待核对，不能宣称已进行完整语义判断。

`library_meta` 保存 `dna-supply:batch:*` 批次日志、`dna-supply:evidence:*` 证据指纹、`dna-supply:entry:*` 血缘及变体、短期 `dna-supply:lock` 并发锁。全部属于原库的同步辅助记录，无数据库迁移。每条最多 256 条证据、64 个变体，达到容量返回待维护，不静默丢证据。

批次与写入同一 D1 原子 batch 提交。重复批次返回 replayed=true，本次写入计数为零；相同 batchId 换正文返回 409。不同批次同一证据也跳过。并发锁带提交围栏，管理员修改通过旧值比较保护，冲突整批回滚。同步不会覆盖类别为 rule/material 的记录。

## 结果与 Creator 验证

响应含 inputCount、scanned（库扫描条数）、existing、skipped、trendWeightUpdated、variantAdded、newDnaAdded、rejectedInvalid、successfulWriteIds、matchedIds、逐项分类原因，以及 creatorVerification。

写后从 D1 再读，沿用 rowToEntry、usableVisualReference 和 buildBatchReferencePlan 检查记录可读、符合原 Creator 资格且能被选择。这是数据读取／选择验证，不声称已生成或人工审阅一双鞋。Creator 仍在每批开始通过原 `/api/library` 读取最新库，实时轮询仍沿用原行为。

dryRun 返回预计分类但不写 DNA、证据或日志，successfulWriteIds 为空。测试批次会短暂写入带 `[TEST]` 名称和 `dna-ingest-test` 来源的记录，生产端到端测试完成后必须立即 cleanup；测试模式绝不更新已有正式记录。

## 每日供给

外部 Design Intelligence 负责研究 Daily Pulse、逐季度 Season Archive、Classic/Proven、Creative Mutation，保留真实来源与日期，只拆解抽象颜色、表达和文化关系，不复制图案、角色或字标。按合同分批产生 JSON，先 dry-run 检查，再提交，保存返回日志；必要时查询批次状态。只有成功新增／更新或需处理失败时通知。

此连接不自带趋势抓取器或日程；调度由上游任务调用脚本或 HTTP 完成。不能把尚未研究的候选标成已验证趋势，也不能把仅在聊天中生成的 DNA 说成已入库。
