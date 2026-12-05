# 知径

知乎黑客松 S3 互动阅读作品。从一个问题出发，沿选择或共同关切走到答主经历中的某一刻，再走向其他带出处的回答。

## 本地启动

Node.js 22.12+。在仓库根目录执行：

```sh
npm --prefix web ci
npm run build
npm start
```

打开 `http://127.0.0.1:8787/`。PowerShell 可使用 `npm.cmd`。默认可探索全部收录材料、搜索和摘录。要使用已获授权的本机知乎 CLI，在启动前设置 `$env:ZHIHU_USE_LOCAL_CLI='1'`。托管服务在服务端设置 `ZHIHU_ACCESS_SECRET`、`HOST` 和 `PORT`。将 `web/dist` 部署到静态站点也可使用本地查询。

## 体验路径

- 首页从深圳去留问题出发。「按选择」看同一条路上的不同答主，「按关切」看他们如何提及住房、收入与家庭。点击节点查看原句、编辑导读和知乎原文。收录精选评论的末幕另有读后追问。
- 「从这段经历继续」说明关联原因，如同一篇知乎原文、同一知乎问题或两段材料都提到某个词。足迹可返回本次访问的节点。
- `#/find` 支持问题、作者、原句、导读及分类搜索。46 个问题、101 条选择、223 条回答记录来自 217 个不同的知乎出处。187 幕经历和 162 篇原答导读共 349 个阅读节点。
- `#/notes` 在本机保存摘录及自己的想法，可回到具体节点。`#/evidence` 展示一份真实的提取与复核样例。
- `#/ask` 支持输入自己面对的两难。联网时用知乎搜索和直答整理带出处的回答，证据不足时呈现检索摘要。热榜按需读取，题目可带入输入框编辑。无实时连接时只查询已收录材料。
- 精选节点可复制地址栏链接分享。实时网络仅保存在当前标签页会话中，最多保留十次；摘录文字和原文链接单独保存。旧分幕、答主及主题链接可进入新网络。
- API 沿用 `GET /api/health`、`GET /api/hot-forks` 与 `POST /api/worldline/generate`。实时生成默认每 IP 每分钟 12 次，最多 4 个不同问题并行，单进程每日最多 68 次直答调用。账号业务额度独立计算。预热默认关闭。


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

在各自电脑用本人账号登录 Codex，打开团队基线的独立检出。开始任务前读 [AGENTS.md](AGENTS.md)、[项目目标](docs/PROJECT.md)、[架构](docs/ARCHITECTURE.md)、[任务表](docs/TASKS.md) 和 [交接](docs/HANDOFF.md)。已有私有 `origin` 时，从默认分支建任务分支，推自己的分支，通过 PR 互审。获得用于本项目的 bundle 时，可用 `git clone -b docs/team-setup ./houlaine-team.bundle houlaine-team` 启动离线副本。若拿到旧包 `houlaine-git.bundle`，其中的 `main` 是早期 Demo。

无知乎凭据时，新终端可直接执行下面的命令。默认监听 `127.0.0.1:8787`，精选和审计可体验，`/api/health` 会返回 `generationAvailable:false`。如环境已注入知乎配置，先在该终端取消 `ZHIHU_ACCESS_SECRET` 和 `ZHIHU_USE_LOCAL_CLI`。PowerShell 使用 `npm.cmd`。

```sh
npm --prefix web ci
npm run validate
node pipeline/validate.mjs web/public/data/stories.json
npm test
npm run build
npm start
```
