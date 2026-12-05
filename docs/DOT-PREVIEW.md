# dot 验收版

基线：`demo@3c7223b`。工作只进入 `dot`，不合并、不更新既有 Cloudflare 演示站。
分支首页和 `#/dot` 进入精简体验。旧的 `#/network/…` 链接定位到新的答主卡。其他旧分享链接依然使用旧界面；不从验收首页提供入口。

## 路线

1. 首页选择「在深圳工作多年，留下还是回老家？」；答主在当前页出现。
2. 展开 Rex，阅读整篇，在文末点「读完了，看下一站」，前往住房。
3. 在住房展开夏风笑颜，用相同方法前往通勤。浏览不同答主、原答，确认不是同一人后续。
4. 顶部回到深圳换 Zmpy，不应再显示住房或通勤，也不应虚构下一站。刷新保留状态和滚动进度。

## 数据边界

- 沿用 ENG-11 已收录的六篇亲历整理与原答，两条接续是可解释的策展样例。语义提取与接续不调用线上生成，也不把作者处境当成因果预测。
- 使用[赛事官方 Skill](https://hackathon-s3.event.zhihu.com/) 配好 CLI 后，可用 `node pipeline/fetch-zhihu.mjs search --query "关键词或回答标题" --out pipeline/raw/zhihu/主题-search.json` 核实新候选的标题、原答和赞同数。只导入原答 URL 精确匹配且非负整数的赞同数：`node pipeline/dot-votes.mjs pipeline/raw/zhihu/主题-search.json`。原始检索数据不提交。
- 无公开可核实的赞同数快照时，条目保持编排顺序且不显示数字。问题回答 API 的摘要不等于全文；未独立核查到的文本不标成全文。
- 未覆盖其他主题的自动接续及真实知乎账号在线联调。

## 运行

```sh
npm --prefix web ci
npm run validate
node pipeline/validate.mjs web/public/data/stories.json
npm test
npm run build
npm start
```

纯 HTML 预览：`node pipeline/dot-preview.mjs /tmp/dot-preview.html`。它只包含与该路线有关的界面和样本，不包含旧站或任何凭据。

## 第二步：独立选路页

- 读完按钮打开独立选路页（`#/network/<星系>/<答主>/next`），不会在正文后堆卡片。选下一题后打开它的答主列表；「回……换答主」回的是本篇所在星系，不是航线上更早的星系。浏览器后退可以回到阅读页。
- Rex 的示例可以选住房或孩子上学；上学入口暂复用仓库里已有的“三人行”故事来测试分支，不是新增取材。住房路线仍然可继续到跨城通勤；证据不足的答主不产生下一题。
- 本轮冻结素材。不导入新故事、赞同数或搜索原始结果；密钥不进入代码、站点或提交。
- 此版仍然发布整理后的样本，不把线上搜索、生成或实时赞同数作为客户端功能。
