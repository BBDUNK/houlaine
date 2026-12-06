# 《回到未来》协作规则

- 开工先读 README.md、docs/PROJECT.md、docs/ARCHITECTURE.md、docs/TASKS.md 和最新 docs/HANDOFF.md，再检查 `git status --short --branch`。保留已有未提交修改。
- 每个任务使用独立分支和工作目录。从团队基线建 `feat/<编号>-<名称>`、`fix/<编号>-<名称>` 或 `docs/<编号>-<名称>`。通过 PR 集成，队友互审不是合入的前置条件。仅 `demo` 例外，允许有写权限的团队成员直接推送；其他分支的既有发布要求不变。任何分支都不得强推。
- `demo` 是共同演示分支，团队两边已有写权限的成员都可直接快进推送 `demo`，PR 和互审均为可选，不是前置条件。推送前先同步最新代码、保留队友提交，建议先跑相关测试；发生冲突先解决，不得用强推覆盖。`demo` 更新会触发 Cloudflare 正式构建，推送后核对公网。仍遵守已有 GitHub 权限。收到「看最新版」且未指定分支时，先执行 `git fetch origin`，以 `origin/demo` 的最新提交为准。若指定分支或 PR，则查看对应远端提交。查看预览时保留正在编辑的工作区。
- 工程侧负责 `server/`、`pipeline/` 和 `web/src/`。内容侧主要负责 `web/public/data/` 与参赛文案。接口或数据结构变更在任务中先约定并同步给另一人。
- Node.js 22.12+。在仓库根目录执行 `npm --prefix web ci`、`npm run validate`、`node pipeline/validate.mjs web/public/data/stories.json`、`npm run build`。无凭据环境运行 `npm start` 后检查 `/api/health` 与首页。PowerShell 中可用 `npm.cmd`。
- 使用经核对的中文短引文和来源链接。凭据、未授权素材、原始取材、依赖与构建产物留在 Git 外。常规验证选择无知乎凭据模式，避免消耗接口额度。
- 结束时在任务和交接文档记录验收结果、未验证项和下一步，PR 记录提交与范围。作品路线以 docs/PROJECT.md 为入口，已提交代码和实测证据优先。
