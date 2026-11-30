# 行走星球设计工作台 · EdgeOne 独立站部署说明

这份代码已经从 ChatGPT Sites（Vinext + Cloudflare）改造成**标准 Next.js 全栈应用**，可直接部署到腾讯云 EdgeOne Pages。下面是部署需要做的事。

---

## 一、改了什么（技术摘要）

| 层 | 原来（Cloudflare） | 现在（EdgeOne） | 业务代码改动 |
|---|---|---|---|
| 运行时 | Vinext 1.0 + Wrangler Worker | 标准 Next.js 15.5 + React 19 | API 路由平移，无需改 |
| 数据库 | Cloudflare D1 | Turso / libSQL（SQLite 兼容） | **零改动**，写了 D1 兼容适配层 |
| 图片存储 | Cloudflare R2 | S3 兼容对象存储 / EdgeOne KV | **零改动**，写了存储适配层 |
| 登录 | 依赖 ChatGPT 请求头 | 独立站内部账号（原有账号体系） | 摘掉外层依赖 |
| 生图 | OpenAI-compatible 中转 | 不变（走环境变量 + 网站内设置） | 无需改 |

你原有的设计逻辑（纹样规则、五视图、材质推理、141 个 lib 文件、82 个组件）**全部保留，一行没改**。

---

## 二、部署前准备（你需要做 3 件事）

### 1. Turso 数据库（免费）
- 打开 `turso.tech`，用 GitHub 登录
- 创建数据库，区域选新加坡（Singapore）离国内最近
- 记下两个值：`TURSO_DATABASE_URL`（形如 `libsql://xxx.turso.io`）和 `TURSO_AUTH_TOKEN`

### 2. 图片存储（二选一）
- **推荐：腾讯云 COS**（国内快、便宜）。创建私有桶，记下：桶名、地域（如 `ap-guangzhou`）、SecretId、SecretKey，endpoint 形如 `https://cos.ap-guangzhou.myqcloud.com`
- 或者：**EdgeOne KV**。记下 REST API URL 和 TOKEN

### 3. 生图服务
- 沿用你现有的中转站：需要它的 `base URL`（形如 `https://xxx/v1`）和 API Key
- 或换国内合规平台（阿里云百炼等），它们也提供 OpenAI-compatible 接口，照填即可

---

## 三、导入 EdgeOne 并部署

1. 打开 `edgeone.ai`，腾讯云账号登录 → Pages / Makers → 新建项目
2. 导入方式选 GitHub，授权你那个仓库
3. 分支选 `sites-v4.164-source`（改造后的代码需要先 push 到这个分支）
4. 构建配置：
   - 框架预设：Next.js
   - 构建命令：`npm run build`
   - 输出目录：`.next`
   - Node 版本：20 或以上
5. 在「环境变量」里填入下面所有变量
6. 点部署，等 1–2 分钟，拿到默认 `*.edgeone.app` 域名即可访问

---

## 四、环境变量清单

```
# 数据库（必填）
TURSO_DATABASE_URL=libsql://xxx.turso.io
TURSO_AUTH_TOKEN=你的token

# 图片存储（必填，二选一）
# 方案 A - COS / S3 兼容：
ASSET_STORE=s3
ASSET_S3_ENDPOINT=https://cos.ap-guangzhou.myqcloud.com
ASSET_S3_BUCKET=your-bucket-1234567890
ASSET_S3_REGION=ap-guangzhou
ASSET_S3_ACCESS_KEY_ID=你的SecretId
ASSET_S3_SECRET_ACCESS_KEY=你的SecretKey

# 方案 B - EdgeOne KV：
# ASSET_STORE=edgeone-kv
# KV_REST_API_URL=https://...
# KV_REST_API_TOKEN=...

# 生图（必填）
OPENAI_BASE_URL=https://你的中转站/v1
OPENAI_API_KEY=你的key
OPENAI_IMAGE_MODEL=gpt-image-2

# 可选
DESIGN_DNA_INGEST_TOKEN=
```

---

## 五、初始化数据库（只需一次）

代码 push 后，在你自己电脑上（装了 Node 的机器）执行：

```bash
# 进入项目目录，先装依赖
npm install

# 建表（填真实值）
TURSO_DATABASE_URL=libsql://xxx.turso.io TURSO_AUTH_TOKEN=你的token npm run db:push
```

这条命令会幂等创建 7 张表（设计库、参考库、内部账号、会话、邀请码、多样性记录、元数据），重复执行不会重复建。

---

## 六、首次登录

打开网站后会看到登录页：
1. 首次进入显示「首次启用」——设置主管理员账号和密码（默认登录名 `xzxq1`，可改）
2. 设好后进入工作台
3. 之后在「用户管理」里生成邀请码，发给其他设计师注册

---

## 七、常见问题

- **国内访问慢/打不开**：EdgeOne 默认域名国内可直连；绑自有域名走国内节点需 ICP 备案。
- **生图超时**：代码里已做 15 分钟超时 + 心跳保活 + 前端轮询，正常中转站能跑完。
- **图片存哪**：成品图仍按你的设计走浏览器本地存储（IndexedDB）；服务端只存设计库参考图（COS/KV），量很小。
- **改网站**：代码在 GitHub，跟我说要改什么，我改完 push，站点自动重新部署。
