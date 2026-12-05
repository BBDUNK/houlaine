# 当前任务

此文件是唯一的开发任务清单。A 为发起人，B 为已指定的协作者，沿用原计划的工程与内容两条线。B 的设备和可用时间由本人补充。完成条件以证据为准。

| 编号 | 目标与交付物 | 负责人 | 范围 | 依赖与接口 | 验收 | 分支 | 状态 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| ENG-01 | 打磨精选首章的手机交互，保留切人、切线与返回；升级为简洁成熟的知乎原生视觉风格，融入官方刘看山 AI 选线助手，并通过知乎开放平台扩充至 8 题 29 位亲历者 91 幕 | A（工程） | `web/src/`、`web/index.html`、`web/public/kanshan/`、`web/public/data/worldlines.json`、`server/index.mjs`、`pipeline/validate.mjs` | 复用当前 worldlines 结构和 `/api/*` 协议，兼容 `audit-sample.json` | 360 像素与桌面端可选两线、跳阶段、切人、跨线跃迁、点出处、与刘看山互动和返回；两份数据校验、构建与无凭据服务冒烟通过 | `feat/ENG-01-mobile-reading` | 待审查 |
| ENG-02 | 三问装配刘看山，星系推荐、星球着陆、读研主章同阶段跃迁与出处对照，保留广场筛选 | A | `web/src/`、独立原答目录和校验脚本 | 复用 ENG-01 的分幕、刘看山与生成接口 | 选装即时预览，星球可选讲述者，跃迁可往返与查看出处，航行记录可恢复，手机至桌面可操作 | `feat/ENG-02-guided-worldlines` | 待审查 |
| ENG-03 | 空装定制、宇宙航线与双线历程，扩写短幕 | A | 首页、装配、推荐、广场、双线历程、星图、阅读、原答、提问与溯源 | 复用阶段、阅读深链、知乎出处和生成协议 | 首次直接装配且逐件穿戴，沿动画航线进入星系和章节，缺幕显示准确，320 像素至桌面可操作 | `feat/ENG-03-parallel-journeys` | 待审查 |
| ENG-04 | 信息架构收敛与平行世界线剧场重构（去换装/星系绕路、知乎原生编辑风、一屏 AI 溯源工坊、后端自然语言拆题与反代限流修复） | A（工程） | `web/src/`、`web/index.html`、`web/tests/`、`server/`、`pipeline/validate.mjs`、`package.json`、`.github/workflows/demo-checks.yml` | 完整保留 ENG-03 的 8 题 91 幕、19 组 80 篇原答与 `audit-sample.json`，兼容旧路由 `#/q/:id`、`#/compare/:id` | `npm run validate`、旧数据校验、`npm test`（9/9）、`npm run build` 与无凭据服务 1280px/360px 零报错零溢出实测通过 | `feat/ENG-04-parallel-theater` | 待审查 |
| ENG-05 | 更名「后来呢」、知乎大幅扩库覆盖七大星区、N 线程（3/4 轨）平行剧场、5 维度刘看山定制台与全站 P0-P2 交互打磨 | A（工程） | `web/index.html`、`web/src/`、`web/public/data/`、`web/public/kanshan/*.webp`、`web/tests/`、`server/index.mjs` | 基于 `feat/ENG-04-parallel-theater` 扩展至 13 题 32 轨 61 人 187 幕与 33 组 162 篇原答，兼容旧链接与 `/api/*` | 两份数据校验 0 提醒、`npm test`（11/11）、`npm run build` 与 1280px/360px 零报错零溢出实测通过 | `feat/ENG-05-houlaine-multithread` | 待审查 |
| CNT-01 | 逐幕复核升学首章，记录出处和演示动作，提交必要的短引文修订 | B（内容） | `web/public/data/` 与内容说明；不改前后端接口 | 现有升学首章 JSON 和中文来源，不依赖 ENG-01 | 两线下每位答主逐幕核对出处，保留授权范围内短引文；两份数据校验通过 | `docs/CNT-01-source-review` | 待开始 |
| INT-01 | 合并两条工作线并录下演示与降级证据 | A 执行，B 复核 | 集成验证与 `docs/HANDOFF.md` | ENG-01、CNT-01；公网另行授权 | 两人互审；干净克隆构建；手机打开精选，两条线能阅读、打开出处，记录是否可真机访问 | `docs/INT-01-demo-verification` | 待开始 |

接手时在表中更新状态和 PR 链接；每项工作说明预期变更、依赖与复现步骤。可用状态为待开始、进行中、待审查、已完成、阻塞。
