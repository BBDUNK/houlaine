# 知途

知乎黑客松 S3 互动阅读 Demo。在做选择之前，先看看后来。沿着知乎答主的亲历，看不同选择之后的生活，再从一个人的处境发现下一个问题。可以一键进入真实回答、为刘看山装配装备获取推荐，或者在广场和演示题库选择起点。演示站不提供实时搜索。

## 正式版本与协作

- `main` 是默认分支，承载已验收的正式稳定源码；`demo` 承载集成测试和下一次发布候选。候选通过验证后才同步至 `main`，优先快进；若主分支保护要求 PR，则按协作规范保留合并历史并让两条分支指向同一 SHA，再做发布归档。
- 参赛期间保持已有部署来源：[Cloudflare 体验站](https://houlaine.zxgyy-dash.workers.dev/#/) 和 [腾讯云体验站](https://demo.zhituo.cloud/#/) 的实际版本用各自的 `/demo-version.json` 核对。GitHub 默认分支不等于部署分支。
- 开发和发版依据 [协作规范](AGENTS.md)、[版本记录](docs/DEMO-RELEASES.md) 及 [参赛发布检查](docs/HACKATHON-RELEASE-AUDIT.md)。

## 本地启动

使用 Node.js 22.12+。Windows 已通过官方 CLI 配置凭证时，在项目根目录运行：

```powershell
npm.cmd --prefix web ci
npm.cmd run build
$env:ZHIHU_USE_LOCAL_CLI = '1'
npm.cmd start
```

打开 `http://127.0.0.1:8787/` 体验。开发时可在另一个终端进入 `web` 执行 `npm.cmd run dev`。评委使用的静态演示不依赖知乎凭据，也不调用实时搜索。

## 演示入口和数据

- **我的旅途**：从首页知识网进入问题，或打开「我有想问的具体问题」浏览收录题库。「了解自己可能感兴趣的问题」进入刘看山搭配与推荐。装备和阅读航线保存在本机。
- **知识广场**：展示固定热榜与可筛选的精华问题。选择问题、路线和答主后，可阅读站内整理、访问知乎原文，或由此继续探索。未匹配到可信的下一问时可回到题库。
- **随机旅途**：刘看山带你打开一个已收录的知识节点，可以继续阅读和追问。
- **深圳知识网络**（`#/network/shenzhen`）保留同一组答主、原始来源与递归关系。航线结束时可以生成探索海报。
- **内容如何溯源**（`#/audit`）可查看一篇实际收录回答的知乎片段、取材分类及站内整理，不向评委展示历史生成器。
- 历史 `#/custom` 跳转到当前提问页，`#/dot` 跳转到首页；`#/compare/*` 和 `#/orbit/*` 跳转到对应的现行题目或阅读页，不再展示旧对照和轨道。有效的作者、阶段和问题数据继续保留。
- 站内材料不等于知乎全文；读取数字时，只有可核实的赞同数才展示为具体数值。后端生成接口和取材脚本保留供开发及复核，不属于公开演示流程。

## 部署配置

Cloudflare Workers 静态预览使用根目录的 `wrangler.jsonc`。在根目录执行 `npm --prefix web ci` 和 `npm run build`，再用 `npx wrangler@4.171.0 deploy` 上传 `web/dist` 到已登录的 Cloudflare 账号。站点使用 `workers.dev` 地址，支持浏览精选、续读、装配和提问演示。实时生成仍需单独部署知乎 API 后端。

服务入口为 `node server/index.mjs`，启动前生成 `web/dist`。托管环境中在服务端设置 `ZHIHU_ACCESS_SECRET`，使用平台分配的 `PORT`，监听地址按平台要求设置 `HOST=0.0.0.0`。本机通过 `ZHIHU_USE_LOCAL_CLI=1` 使用已有的 Windows 凭证库。AI Works 或 CloudBase 的线上启动、密钥配置与微信真机访问需要部署后验证。

- `GET /api/health` 返回生成配置状态，`POST /api/worldline/generate` 接受 `{"question":"A 还是 B"}`。请求头 `Accept: application/x-ndjson` 可增量接收生成阶段。
- 默认每 IP 每分钟 5 次生成请求、最多 4 个不同问题同时处理。进程内每天最多发起 68 次实时直答，重启会重置进程计数，实际可用额度仍取决于知乎账号。
- 设置 `WORLDLINE_WARM_EXAMPLES=1` 可在启动后依次预热三个示例，会消耗知乎账号的业务额度。普通结果默认缓存一小时，纯检索降级最多五分钟。
- `GET /api/hot-forks` 提供热榜线索，缓存 15 分钟。刘看山助手使用 `web/public/kanshan/` 中的官方赛事素材。
- 把 `web/dist` 内容独立部署到静态站点，仍可阅读精选世界线。专属页会提示实时服务不可用并提供精选体验入口。


## 编辑脚本

### 知乎开放平台

Windows 可用[赛事官方 Skill](https://developer-cdn.zhihu.com/zhihu-cli/releases/stable/skill/zhihu-cli-skill.zip)内的 `scripts/setup.ps1` 安装 CLI。已核对 Skill 0.8.0，最低 CLI 版本 0.7.0。下列 Node 命令会自动查找默认安装位置 `%LOCALAPPDATA%\ZhihuCLI\current\zhihu-cli.exe`，也可用 `ZHIHU_CLI_PATH` 指定已安装的 CLI。

在[知乎开放平台个人中心](https://developer.zhihu.com/profile)申请或查看 Access Secret，再从仓库根目录执行：

```powershell
& .\pipeline\setup-zhihu.ps1
$cli = Join-Path $env:LOCALAPPDATA 'ZhihuCLI/current/zhihu-cli.exe'
& $cli quota --api-id zhihu_search --api-id question_discovery --api-id zhida_openai --api-id hot_list
```

脚本接受隐藏输入，由 CLI 在验证成功后写入 Windows 凭证库。队友在各自电脑上配置账号凭证。工作台 Token 算力与开放平台 Access Secret 各有独立入口。

```powershell
node pipeline/fetch-zhihu.mjs search --query "深圳工作多年 回长沙 后悔" --out pipeline/raw/zhihu/city-search.json
node pipeline/fetch-zhihu.mjs recommend --query "留在深圳 工作多年" --count 5 --out pipeline/raw/zhihu/city-topics.json
node pipeline/fetch-zhihu.mjs hot --limit 10 --out pipeline/raw/zhihu/hot.json
```

找到问题链接后，用 `node pipeline/fetch-zhihu.mjs answers --question-url <完整知乎问题URL> --out pipeline/raw/zhihu/city-answers.json` 取该问题的回答摘要。需要下一页时读取 `paging.NextOffset`，再用 `--offset` 指定下一次偏移。知乎搜索候选保留返回的 UTM 链接、作者、可见材料、赞同数、权威度和精选评论。回答摘要接口提供链接和摘要，可再用知乎搜索补齐作者。准备分幕引用时回原页核对，评论用于读后追问。

把核实过的中文原文片段存为 `pipeline/raw/zhihu/reviewed-excerpt.txt`，将下面的作者及原答地址替换为实际值后运行：

```powershell
node pipeline/extract.mjs pipeline/raw/zhihu/reviewed-excerpt.txt --author "<真实作者>" --url "<中文原答链接>" --provider zhihu --out pipeline/raw/zhihu/audit-candidate.json
```

直答默认使用 `zhida-fast-1p5`。CLI 自动鉴权。已有进程级 `ZHIHU_ACCESS_SECRET` 的执行环境可显式加 `--transport https` 走官方 HTTPS 接口。该模式使用固定知乎域名、Bearer 和秒级时间戳。原始候选和直答输出保存在被 Git 忽略的取材目录，完成编辑复核后才把获准刊用的短引文和分幕写入网页 JSON。

### 数据校验与兼容模型

在项目根目录校验故事数据和手记。可选参数依次指定故事 JSON 和手记 JSON 的路径。只指定故事路径时，仅校验该份故事。

```powershell
node pipeline/validate.mjs
```

检查必填字段、各层 ID 唯一性、路线和讲述者、同路过渡、证据链接。手记中的引文须可在样例原文中定位，展示的分幕须与读者页面一致。35–180 字之外给提醒，校验失败以非零状态退出。原答目录同时检查问卷选项覆盖、标签和出处去重。事实由编辑回到出处复核。

若要用自己的接口提取新材料，进入 `pipeline`，首次将 `.env.example` 复制为 `.env`，填写 `LLM_API_BASE`、`LLM_API_KEY` 和 `LLM_MODEL`。基地址需包括服务商规定的版本前缀（例如 `/v1`），脚本追加 `/chat/completions`。接口须支持 `response_format: {"type":"json_object"}`。也可直接设置同名环境变量。此目录使用 Node 内建功能，无需安装包。

```powershell
cd pipeline
Copy-Item .env.example .env
# 填写 .env 后执行
node extract.mjs raw/sample-zmpy.txt --author "Zmpy" --url "https://www.zhihu.com/question/332917869/answer/1023509445" --out ./out-zmpy.json
```

输出为独立候选稿。脚本检查枚举值、关键字段及每段引文能否在输入材料中逐字定位，成功后才替换指定输出。先核对讲述者、时间与语义，再将内容写入网页数据。当前手记由真实知乎直答 `zhida-fast-1p5` 提取，保留了原始提取结果和针对时间锚点的编辑说明。

参赛需提交公网体验链接和产品说明计划书，仓库和演示视频为选交材料。网页版推荐知乎 OAuth，适用时提供评委测试账号。参见[官方赛事内容](https://hackathon-s3.event.zhihu.com/api/content)、[技术指南](https://rcnmkynuc7as.feishu.cn/wiki/WrJswoU8EiFbkzkzSuWcl9iDnom)、[知乎搜索接口说明](https://developer.zhihu.com/docs?key=zhihu_search)和[直答接口说明](https://developer.zhihu.com/docs?key=zhida)。

## 队友协作

在各自电脑用本人账号登录 Codex，打开团队基线的独立检出。开始任务前读 [AGENTS.md](AGENTS.md)、[项目目标](docs/PROJECT.md)、[架构](docs/ARCHITECTURE.md)、[任务表](docs/TASKS.md) 和 [交接](docs/HANDOFF.md)。先 `git fetch origin`，从 `origin/demo` 建任务分支，推自己的分支，提交以 `demo` 为目标的 PR 并互审。获得用于本项目的 bundle 时，可用 `git clone -b docs/team-setup ./houlaine-team.bundle houlaine-team` 启动离线副本。若拿到旧包 `houlaine-git.bundle`，其中的 `main` 是早期 Demo。

要让 Cloudflare Worker 随合并更新，在 Workers Builds 连接 GitHub 仓库，把生产分支设为 `demo`，根目录使用仓库根目录，构建命令使用 `npm --prefix web ci && npm run build`，部署命令使用 `npx wrangler@4.171.0 deploy`。启用分支预览后，个人分支的推送会更新对应预览。

无知乎凭据时，新终端可直接执行下面的命令。默认监听 `127.0.0.1:8787`，精选和审计可体验，`/api/health` 会返回 `generationAvailable:false`。如环境已注入知乎配置，先在该终端取消 `ZHIHU_ACCESS_SECRET` 和 `ZHIHU_USE_LOCAL_CLI`。PowerShell 使用 `npm.cmd`。

```sh
npm --prefix web ci
npm run validate
node pipeline/validate.mjs web/public/data/stories.json
node --test web/tests/comparison.test.mjs
npm run build
npm start
```

### dot 私有验收：从具体问题出发

首页的「我有想问的具体问题」优先检索站内已处理的问题；没有足够接近的结果时，`POST /api/ask` 使用知乎官方搜索、同题回答和直答整理。只有一组可确认的原文出处但整理未通过校验时，显示原文而不伪造新样本。只有检索成功且没找到匹配资料时，才引导到知乎官方登录并由读者点「提问」。

- Node 本地运行时，把 `ZHIHU_ACCESS_SECRET` 通过运行环境配置；没有配置时，站内检索仍能使用。此接口先核验开放平台免费额度，失败与找不到分开处理。
- 私人预览 Worker 从运行时密钥读取配置，并使用 `DB` 绑定为已登录的本人保存**整理后的题目与公开原答来源**，不记录原始提问。只有本地静态/Node 预览或写入失败时，才退回浏览器存储。
- (不修改 `demo` 的部署) 先 `npm run build`，再 `node pipeline/sites-worker.mjs <绝对路径>/dist/server/index.js` 打包预览 Worker。站点部署配置需带原站点身份、`"d1": "DB"` 和 `drizzle/` 迁移。不要把密钥、原始搜索响应或构建文件提交 GitHub。
