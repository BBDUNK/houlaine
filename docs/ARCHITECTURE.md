# 架构与交接接口

| 范围 | 当前实现 |
| --- | --- |
| `web/src/network.js` | 将精选分幕和原答转为问题、分支、答主与节点。计算关切、检索和跨题关联，生成阅读深链。 |
| `web/src/explorer.js` | 路由、交互与保存。精选节点通过 URL 恢复，实时网络存 sessionStorage，摘录与想法存 localStorage。 |
| `web/src/mapView.js` | 可键盘访问的节点链接、回答手记和关联入口。SVG 航线按照控件实际位置绘制，布局变化后重算。 |
| `web/src/libraryViews.js` | 问题索引、提问、摘录与内容溯源。 |
| `server/` | 提供静态文件及知乎 API 代理、缓存、限流和并发合并。 |
| `pipeline/`、`web/public/data/` | 取材、提取、数据校验及获准展示的材料。 |

关切来自可检查的词表。每条关联记录答主、阶段和命中词，优先采用原句，其次采用编辑导读。跨节点导航优先使用相同原文与同一知乎问题，其次使用共同提及的具体词、不同选择与同主题；候选按出处去重。

`GET /api/health` 报告是否配置生成服务。`POST /api/worldline/generate` 以 NDJSON 返回进度、结果或错误。证据不足时保留带出处的搜索摘要。热榜由读者主动打开后调用 `GET /api/hot-forks`。常规回归使用无凭据服务和受控响应。
