# 架构与交接接口

| 范围 | 当前实现 | 建议责任 |
| --- | --- | --- |
| `web/src/` | Vite 构建原生 JS 应用。hash 路由覆盖首页、独立装配、广场、双线历程、星图、分幕、原答、提问生成和溯源。装备、阅读进度和笔记使用浏览器 localStorage。开发服务器代理本地 API。 | 工程 |
| `server/` | Node 原生 HTTP 托管 `web/dist`；轻量 BFF 使用进程内缓存与限流。 | 工程 |
| `pipeline/` | 素材检索、提取、世界线生成草稿及数据校验。 | 工程 |
| `web/public/data/` | `worldlines.json` 为精选分幕，`answer-collections.json` 为原答目录，`audit-sample.json` 为编辑溯源，`stories.json` 为旧快照。 | 内容 |
| `docs/` | 目标、现行任务、交接证据。 | 各任务作者 |

- 精选数据按 `worldlines → branches → narrators → scenes` 组织。每题有两至四条可对照路线，场景以稳定 ID 和阶段组织，答主需带中文知乎来源和可定位引文。具体字段以当前 JSON、`pipeline/validate.mjs` 和消费它的视图为准。新增内容先提交独立数据 PR，字段变更需要两人先约定。
- 双线历程复用 `stageLabels` 和 `scene.stage`。各分支末阶段对齐到「后来怎样」，局部缺幕保留在对应答主的位置。对照链接保存可见路线、答主和跳转阶段，广场链接保存筛选条件。正文在现有 `text` 字段以空行分段，首段用于阶段对照。实时生成结果保留在当前会话内。
- 静态文件支持 ETag 条件请求；首屏加载故事和原答目录，溯源样例在打开该页时加载并可单独重试。提问页根据健康接口切换实时生成与浏览器内目录检索。
- 航线由轻量 Canvas 绘制，端点来自实际链接、按钮或阶段标记。页面尺寸变化时重算，动效结束后停止绘制。选人、筛选、分幕跳转仍由原生控件负责，减少动态效果时绘制静态航线。
- `GET /api/health` 返回 `{"generationAvailable":false}` 或 `true`。`POST /api/worldline/generate` 请求体如 `{"question":"在国内读研还是出国读研"}`，成功返回带 `worldline` 的结果。请求 `Accept: application/x-ndjson` 时逐行接收 progress、result 或 error 事件。失败 JSON 含 `error` 字段；无凭据时返回 503，已连接时无法拆成两条路线返回 422。
- 无凭据时可直接用精选数据编写与检查前端。需要联调生成时，用各自获准凭据并协商额度；素材脚本原始输出在忽略的 `pipeline/raw/zhihu/` 内。
- 合并前运行 README 所列校验、构建和相关冒烟。如果数据与 UI 同期改变，先合保持兼容的数据或适配改动。
