# Cloudflare 演示站同步
- Git 集成生产分支：`demo`；根目录：仓库根目录；静态输出见 `wrangler.jsonc`，目录为 `web/dist`。不在 Cloudflare 配任何知乎凭据。
- 构建命令在面板里填普通文本 `npm --prefix web ci && npm run build`，**不要粘贴两边的反引号**。正式成功构建使用 `npx wrangler@4.171.0 deploy`。
- PR #10 的预览在构建阶段报 `/bin/sh: 1: added: not found`，因为被反引号括住的 npm 命令被 Shell 当作命令替换；它甚至未运行预览发布命令。其 GitHub Actions 构建成功。后续 `demo@9b913b1` 的正式构建使用无反引号的命令并成功，版本 `873a5569-f99b-426b-b3eb-b48437e614d9`，公开 JS 也核对到新增文案。不为让 PR 上线而更改生产分支。
- 发布后验证 Cloudflare 对应提交的成功检查，再请求正式站的 `/demo-version.json`；`version` 应为候选演示版号，`commit` 应为合入后的 `origin/demo` SHA。随后使用未登录窗口从首页进入阅读实测。并非 PR 检查成功就代表正式站已更新。
- 生成版本文件使用 Cloudflare 自带的 `WORKERS_CI_COMMIT_SHA`，本地可指定 `DEMO_BUILD_COMMIT`；未设置时保留 `commit: null`。

## PR 分支预览单独核对

- 正式构建和分支预览各有配置，不能从其中一套成功推断另一套相同。到该 Worker 的 Settings → Build → Preview base（预览基础）核对纯文本 Build command，预览发布命令保持 `npx wrangler preview`。不要更改访问范围。
- PR #11 的首个预览以及一次 Retry 都在构建阶段报了相同的反引号错误。保存后刷新面板检查字段值，再看由新分支更新触发的构建日志。验证命令不含反引号之后，仍需要等预览部署成功，不能把没有报 Shell 错当成已发布。
- 在分支 `feat/DEMO-20-reading-depth-v12` 的独立 Build 设置移除外层反引号并刷新验证。下一次构建 `8a6733f2` 前端已编译完成，Wrangler 明确提示缺少 `previews` 块。按 [Cloudflare Worker Previews 配置](https://developers.cloudflare.com/workers/previews/configuration/) 增加空块；静态目录、生产分支、访问设置保持原样。
