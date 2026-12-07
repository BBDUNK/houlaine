# 知途 · 黑客松提交归档检查

- **产品基线**：演示版 1.6.9，来源是当时最新的 `origin/demo@1074b8107d3227bc40e8ddf4c5c3962f4a99798d`。本次整理仅改文档，不变更产品功能、界面、数据、推荐逻辑或用户的旅途记录。
- **原主分支**：`6a47d48765248fc239c228f8068c384ffbc5af49`，是上述候选的祖先；原 `demo` 领先 70 个提交，落后 0 个。默认分支为 `main`，主分支保护继续生效。GitHub 实际拒绝直接更新受保护的 `main`（必须走 PR）。按已确认的方案，用普通合并保留原历史，验证合并树未改变，再将 `demo` 无强推地快进到相同提交。
- **发布归档**：拟使用 `v1.6.9-hackathon-s3`；只有 GitHub 再次读取 Tag、分支与站点版本号核对相符后，才确认归档与发布完成。不要用版本标签替代提交号。
- **部署来源**：Cloudflare Workers 的 Git 生产分支据现有配置为 `demo`，其构建检查是 `Workers Builds: houlaine`；仓库 Actions 在 `main` 和 `demo` 上跑 `validate-build`，它不改变部署绑定。Cloudflare 正式站是 `houlaine.zxgyy-dash.workers.dev`。腾讯云站使用 `demo.zhituo.cloud`，它独立提供版本标记；已观察到其后续发布跟上 `demo`，但不能仅凭站点版本号认定它使用同一构建触发器。本次不更改部署来源、域名、DNS、凭据或数据库。

## 历史分支检查

比较时远端共 44 条分支，保留 `main` 与 `demo`。以下是**建议**，不是执行记录。实际删除前仍需核对外部 CI、部署和队友依赖；本次不删分支、不关 PR。

### 已被 demo 完整包含、没有开放 PR：21 条，仅在确认外部依赖后可删

- `feat/DEMO-25-wenhu-poster`、`feat/DEMO-27-home-knowledge-web`、`feat/DEMO-31-first-exploration-v15`、`feat/DEMO-32-draggable-question-web`、`feat/DEMO-33-question-vortex`
- `feat/ENG-01-mobile-reading`、`feat/ENG-03-parallel-journeys`、`feat/ENG-04-simplify-entry`、`feat/ENG-07-story-preview`、`feat/INT-01-cloudflare-preview`
- `fix/DEMO-26-finish-poster-copy`、`fix/DEMO-28-compact-poster`、`fix/DEMO-29-home-tagline`、`fix/DEMO-30-demo-search-placeholder`
- `fix/DEMO-34-smooth-orbit-responsive`、`fix/DEMO-35-home-orbit-hierarchy`、`fix/DEMO-36-hide-orbit-trails`、`fix/DEMO-37-horizontal-mobile-home`、`fix/DEMO-38-compact-mobile-galaxy`、`fix/DEMO-39-restore-mobile-orbit`、`fix/ENG-07-simplify-story-navigation`

### PR 已合并但原提交不在 demo 祖先链：8 条，先归档原 SHA

| 分支 | 已合并的 PR |
| --- | --- |
| `feat/DEMO-20-reading-depth-v12` | #11 |
| `docs/DEMO-21-pr-release-policy` | #12 |
| `fix/DEMO-22-answer-previews` | #13 |
| `feat/DEMO-22-expanded-answers` | #14 |
| `feat/DEMO-23-knowledge-atlas` | #15 |
| `docs/DEMO-24-direct-demo-push` | #16 |
| `fix/DEMO-41-home-button-copy` | #18 |
| `fix/DEMO-44-journey-continuity` | #19 |

### 存在开放 PR：11 条引用分支，保留

- #1 `docs/NAME-01-unify-project-name` → `main`
- #2 `feat/ENG-07-reading-experience` → `feat/ENG-06-houlaine-planets`（目标分支的 SHA 虽已包含，仍须保留 PR）
- #3 `feat/ENG-08-answer-atlas` → `feat/ENG-07-reading-experience`
- #5、#6、#7 `feat/DOT-15-recursive-engine`、`feat/DOT-16-visual-language`、`feat/DOT-17-reading-flow` → `dot`
- #8、#9、#10 `feat/DEMO-18-deep-exploration`、`fix/ENG-12-planet-list`、`feat/DEMO-19-offline-exploration-v11` → `demo`

另外 `feat/ENG-04-parallel-theater` 及 `feat/ENG-05-houlaine-multithread` 仍有独有提交且没有开放 PR；先保留或完整归档，不直接删除。
