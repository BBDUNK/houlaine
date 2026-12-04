# 架构与交接接口

| 范围 | 当前实现 | 建议责任 |
| --- | --- | --- |
| `web/src/` | Vite 构建原生 JS 应用。hash 路由覆盖刘看山装配、广场、星图、分幕、原答、提问生成和溯源。装备、读研进度和航行记录使用浏览器 localStorage。开发服务器代理本地 API。 | 工程 |
| `server/` | Node 原生 HTTP 托管 `web/dist`；轻量 BFF 使用进程内缓存与限流。 | 工程 |
| `pipeline/` | 素材检索、提取、世界线生成草稿及数据校验。 | 工程 |
| `web/public/data/` | `worldlines.json` 为精选分幕，`answer-collections.json` 为原答目录，`audit-sample.json` 为编辑溯源，`stories.json` 为旧快照。 | 内容 |
| `docs/` | 目标、现行任务、交接证据。 | 各任务作者 |

- 精选数据按 `worldlines → branches → narrators → scenes` 组织。每题两条可对照路线，场景以稳定 ID 和阶段组织，答主需带中文知乎来源和可定位引文。具体字段以当前 JSON、`pipeline/validate.mjs` 和消费它的视图为准。新增内容先提交独立数据 PR，字段变更需要两人先约定。
- `GET /api/health` 返回 `{"generationAvailable":false}` 或 `true`。`POST /api/worldline/generate` 请求体如 `{"question":"在国内读研还是出国读研"}`，成功返回带 `worldline` 的结果。请求 `Accept: application/x-ndjson` 时逐行接收 progress、result 或 error 事件。失败 JSON 含 `error` 字段；无凭据时返回 503，已连接时无法拆成两条路线返回 422。
- 无凭据时可直接用精选数据编写与检查前端。需要联调生成时，用各自获准凭据并协商额度；素材脚本原始输出在忽略的 `pipeline/raw/zhihu/` 内。
- 合并前运行 README 所列校验、构建和相关冒烟。如果数据与 UI 同期改变，先合保持兼容的数据或适配改动。
