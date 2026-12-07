# 知途协作规则

- 开工先读 README.md、docs/PROJECT.md、docs/ARCHITECTURE.md、docs/TASKS.md 和最新 docs/HANDOFF.md，再检查 `git status --short --branch`。保留已有未提交修改。
- `main` 是默认分支与正式稳定源码；`demo` 是集成测试与发布候选线。日常任务从最新 `origin/demo` 建独立分支及工作目录；发版前先在 `demo` 汇齐并复测。不要把实验改动直接写进 `main`。
- 有写权限的团队成员可将核验后的改动快进推送到 `demo`；PR 与互审可选，其他分支仍遵循其既有保护规则。任何分支都不得强推，不得重写 Git 历史。
- 升为正式版本时，核对 `main` 是候选提交的祖先，完成自动化测试、两份数据校验、生产构建和公网验收。优先以经过验收的候选快进 `main`。若现有保护要求 PR，经确认后用保留历史的普通合并提交，再把 `demo` 快进到同一提交。分歧、文件差异或审核未通过则停止；不绕开保护，不使用强推、压缩或重写历史。正式 Tag 打在这笔同步后的 SHA 上。核对远端 `main`、`demo` 和 Tag；检查站点的 `/demo-version.json` 才能宣称该提交上线。
- 仓库默认分支和公网部署来源是两件事。黑客松期间既有 Cloudflare 生产集成仍跟 `demo`，腾讯云保持现有同步机制。改部署来源、域名、DNS、权限或删除历史分支须另行确认。判断分支可否清理前，比较原 SHA 的继承关系，另核查开放 PR 和外部构建依赖；只合并补丁而未保留原 SHA 的分支应先归档。
- 工程侧负责 `server/`、`pipeline/` 和 `web/src/`。内容侧主要负责 `web/public/data/` 与参赛文案。接口或数据结构变更在任务中先约定并同步给另一人。
- Node.js 22.12+。在仓库根目录执行 `npm --prefix web ci`、`npm run validate`、`node pipeline/validate.mjs web/public/data/stories.json`、`npm run build`。无凭据环境运行 `npm start` 后检查 `/api/health` 与首页。PowerShell 中可用 `npm.cmd`。
- 使用经核对的中文短引文和来源链接。凭据、未授权素材、原始取材、依赖与构建产物留在 Git 外。常规验证选择无知乎凭据模式，避免消耗接口额度。
- 结束时在任务和交接文档记录验收结果、未验证项和下一步，PR 记录提交与范围。作品路线以 docs/PROJECT.md 为入口，已提交代码和实测证据优先。
