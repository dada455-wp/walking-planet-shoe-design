# 行走星球球鞋设计平台 V4.164 · 源码备份

这是原站已发布 V4.164（Sites 发布序号 388，2026-11-27，源提交 `dfa30a2cb02f8b1cde1bbf7becbd88d67f9335ec`）的可迁移源码副本，不是已部署的第二个网站。应用入口、设计工作台、五视图逻辑、逐区设计和规则 R29 随代码提供。新版恢复了单稿删除和左外侧一键恢复锁定区；见 [更新记录](DEVELOPMENT_LOG.md) 与 [规则](docs/SNEAKER_RULEBOOK.md)。

## 导入与构建

1. 给目标建站工具此私有仓库的读取权限，明确选择 `sites-v4.164-source`，不要误用默认的 `main`。
2. 使用 Node.js 22.13+（或 24）与 pnpm：`pnpm install --frozen-lockfile`，然后 `pnpm typecheck`、`pnpm build:portable`。本地开发入口：`pnpm dev`。Linux 如果安装时尝试下载本项目浏览器推理不需要的 CUDA 包，可用 `ONNXRUNTIME_NODE_INSTALL_CUDA=skip pnpm install --frozen-lockfile`。项目是 Vinext + Cloudflare Worker，不能作为纯静态网页原样托管。
3. 为新环境初始化独立 D1 数据库（[空表结构](drizzle/0000_portable_schema.sql)）和 R2 存储，配置绑定 `DB` 和 `LIBRARY_ASSETS`。按 [.env.example](.env.example) 在托管方密钥管理界面配置自己的生图服务与管理员。不连接原站数据库或存储。
4. 移到非 ChatGPT Sites 的宿主时，先接入可信的服务端登录，或重写 `lib/site-auth.ts` 对接宿主的认证。外部请求能够直接传入的身份请求头绝不能当作登录凭证；应在可信边界剥离外部身份头并注入已验证身份。上线前测试未登录、普通设计师、管理员三种权限。

## 备份范围与验证

- 不附带参考库图片/记录、原鞋或客户数据、实拍学习样本、模型权重/材质分类头、主站身份与密钥。空参考库可自行补入有权使用的资料。材质与部件的浏览器模型功能还需要适配并准备独立资源；手动圈选与确认流程不依赖导入原站素材。
- 规则 R29 和原站锁定快照随附供追溯；原站锁定审计依赖未备份的样本和资源，不是迁移构建入口。不得以更新哈希的方式冒充原站锁定审计通过。
- GitHub 只存代码，不会自动部署。新宿主的登录、存储、生图服务与真实鞋图效果须单独验收。
