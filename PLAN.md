# 《回到未来》知乎黑客松 S3 — Demo 规划与主体开发规范

> 赛事：知乎黑客松 S3 · 湾区共创季（AI × 知识与探索）  
> 团队配置：2 人协作（工程/联调 + 内容主编/核查）  
> 工作流：先由本规范交 GPT 生成可运行主体 → 再精修交互与前端视觉美化 → 真机验收提交  
> 更新时间：2026 年 12 月 4 日

---

## 一、核心时间节点与官方入口

### 紧急事项（12 月 4 日 23:59 前必做）
- [ ] **完成正式报名并创建队伍**（单人或双人均需完成正式报名，并在系统内建队/加队）
- [ ] **领取官方 Token**，核实官方提供的知乎检索/评论接口与大模型 API 协议及额度
- [ ] **确认官方提交要求**（公网 URL、计划书格式、仓库与演示视频要求）

### 核心排期总览
- **12 月 4 日 23:59**：报名与组队截止
- **12 月 5 日 10:00**：作品提交通道开启
- **12 月 6 日 23:00**：建议完成首版提交（留出兜底缓冲）
- **12 月 7 日 10:00**：作品提交官方截止
- **12 月 19 日**：深圳决赛路演

### 官方链接汇总
- 赛事必读资料：https://hackathon-s3.event.zhihu.com/
- 报名链接：https://www.zhihu.com/hackathon/register?activity_code=zhihu_hackathon_2026_p3
- Token 领取说明：https://pcnsiq9mmnww.feishu.cn/wiki/KLxLwLugqiSqWIk0ekjcDMQhn0c
- Token 领取地址：https://kstation-token.event.zhihu.com/

---

## 二、首版交付范围与分级底线

| 交付物 | 完整目标（P1） | 保底交付线（P0） |
|---|---|---|
| **问题与讲述者** | 4 道完整题（城市去留主章 + 早恋、高考选专业、朋友合租短章），每题 2 条路，合计至少 9 位讲述者 | 2 道完整题（城市去留 3 人含对照 + 早恋 2 人），确保核心闭环 100% 真实可玩 |
| **同路对照** | 首章「城市去留 · 回乡」至少 2 位讲述者（Zmpy + 汪撕兔），支持读完一人后自然切到同路另一人 | 同左（必保核心亮点） |
| **手机优先静态网页** | 问题广场、选路、分幕阅读、同路对照、出处跳转、分享与复制回退、`#/audit` AI 溯源样例页 | 同左 |
| **AI 取材样例与脚本** | 本地 `pipeline/extract.mjs` 可运行 + 1 份完整核对好的 `audit-sample.json` 并在页内可查看 | 同左 |

### 3 个重点避坑项
1. **评委视角下的「AI 含金量」**：读者端坚持纯静态 JSON（零延迟、零幻觉、断网可玩），同时在页面内提供 `#/audit`「AI 取材溯源样例页」，直观展示「原文片段 → 模型提取（亲历/建议/设想标记 + 时间锚点）→ 人工复核 → 上线分幕」。
2. **国内移动网络与微信内可访问性**：提前选定国内直连静态托管方案（如腾讯云 EdgeOne Pages、阿里云 OSS/ESA、自有域名托管等），避免 `vercel.app` / `github.io` 在微信内打不开；微信内 `navigator.share` 通常不可用，复制按钮默认复制「带悬念的邀请文案 + 本题链接」，并保留手动复制弹窗兜底。
3. **防止取材拖垮进度**：单条路线检索超过 **25 分钟**仍找不到具备清晰时间后续的亲历回答，立刻替换备选子题或答主。

---

## 三、双人并行分工与 70 小时冲刺排期

> **协作原则**：以 `stories.json` 和 `audit-sample.json` 为唯一交接契约。先用首章「城市去留（Zmpy + 汪撕兔）」跑通端到端 Demo，再并行扩充其余题目。

| 时间段 | 成员 A（工程 / 联调 / 部署） | 成员 B（内容主编 / 核查 / 盲测） | 阶段检查点（Go / No-Go） |
|---|---|---|---|
| **12/4 下午–晚**（约 5h） | 报名建队、领 Token；用下方第五节规范让 GPT 生成 `web/` + `pipeline/` 主体并本地跑通 Zmpy 样稿 | 锁定「城市去留（3人）+ 早恋（2人）」原回答链接与全文存档，确认时间线与真实后续 | ✅ 报名建队完成<br>✅ Demo 骨架本地可运行<br>✅ 前 2 题原文落盘 |
| **12/5 上午**（约 4h） | 跑通 `extract.mjs`；接入前 2 题数据；部署第一版国内公网链接并在手机微信实测 | 对模型提取结果逐幕复核（每幕 35–90 字），补全出处链接与过渡句 | ✅ 手机流量 + 微信可走完首章两条路与同路对照 |
| **12/5 下午–晚**（约 5h） | 将可运行主体交由 AI 精修交互细节与前端视觉美化；完善 `#/audit` 溯源页 | 搜集并复核「高考选专业」与「朋友合租」两题原始素材与分幕稿 | ✅ 前端视觉与移动端体验定版<br>✅ `audit-sample.json` 完整可演示 |
| **12/6 上午–下午**（约 6h） | 合入后 2 题 JSON；运行 `validate.mjs` 校验；双机无登录全量走查 | 完成 4 题 8 路线终稿核验；准备 5 人盲测对象 | ✅ 4 题 8 路线全量可玩（若 16:00 前第 4 题素材不达标，立刻锁定 3 题高质量版） |
| **12/6 晚**（约 4h） | 修复盲测最高频 1–2 个卡点；录 90 秒演示视频；**23:00 前完成首版提交** | 执行 5 人无讲解试玩，记录实际人数与原话，汇总写入计划书 | ✅ 公网链接、计划书、仓库与视频提交完毕 |
| **12/7 08:30–10:00** | 终检公网链接与微信打开状态，确认提交通道无异常 | 终检计划书排版与引用出处 | ✅ 10:00 截止前稳妥收口 |

---

## 四、试玩记录与 90 秒演示脚本

### 5 人无讲解盲测清单
- **招募对象**：2 位做过类似选择的人 + 3 位单纯好奇的人。
- **观察指标**（以真实人数和原话记录入计划书）：
  1. 做过类似选择的人：在不提示路线的情况下，是否自发先点「当年没选的那条路」？
  2. 好奇者：读完第一位讲述者后，第一下点击了什么（看同路另一人 / 换路线 / 换题 / 分享）？
  3. 逐人记录：是否读完一题、是否主动换题、是否愿意发给朋友、在哪个画面卡住。

### 90 秒路演 / 录屏脚本
- **0–15 秒**：把问题递给评委，请他选一条平时没有机会走的路。
- **15–45 秒**：跟着第一位讲述者（Zmpy）走完三幕，展示时间标签与出处入口。
- **45–65 秒**：点击「看看同样回家的人」，切到汪撕兔，呈现同路对照的不同生活细节。
- **65–80 秒**：打开 `#/audit` 展示一幕对应的原文、AI 提取分类与人工审核结果。
- **80–90 秒**：点「发给朋友选」发到另一部手机，展示朋友打开后直接落在本题选路页且不泄露前者选择。

---

## 五、给 GPT 的主体开发规范（可直接整段复制发送）

> 使用方式：将下面虚线内的内容完整复制给 GPT，生成代码后放进 `houlaine/` 目录即可。

---

你现在是一名资深前端与全栈工程师，请帮我为「知乎黑客松 S3」项目《回到未来》开发可运行的 Demo 主体。

### 1. 产品核心定义
《回到未来》是一个手机优先的静态网页应用：玩家从一道人生选择问题进入，选择最想看的那条路，沿着知乎当事人的真实亲历分幕阅读「后来发生了什么」，并支持在同一条路里对照不同讲述者、随时查原文出处、分享给朋友从同一题重新选。

### 2. 技术栈与解耦原则（非常重要）
- 前端：Vite + 原生 JavaScript (ES Modules) + 原生 CSS（不要引入 React / Vue / Tailwind 等框架）。
- 运行时零外部依赖：页面只读取 `web/public/data/stories.json` 和 `web/public/data/audit-sample.json`，**运行时绝不调用任何大模型或搜索 API**，保证关闭模型调用或无 Key 时仍可完整阅读全部题目。
- 本地 AI 内容管线：`pipeline/` 下用 Node.js ESM 脚本调用大模型 API（通过 `.env` 读取 `LLM_API_BASE`、`LLM_API_KEY`、`LLM_MODEL`，兼容 OpenAI `/chat/completions` 接口）。
- **样式解耦要求（便于下一阶段由另一位前端专家做视觉精修）**：
  - 禁止在 JS 模板字符串里写内联 `style="..."`（进度条宽度等纯动态数值除外）。
  - 所有颜色、字号、圆角、间距统一定义在 `web/src/styles/tokens.css` 的 CSS 变量中；组件与布局样式放在 `web/src/styles/app.css`。
  - 当前阶段优先保证**功能完整、语义化 HTML 结构清晰、状态机零 Bug、手机窄屏（360px–430px）可读无溢出**，不要堆砌复杂动画。

### 3. 项目目录结构
请严格按以下目录输出完整代码：

```text
houlaine/
├── README.md
├── pipeline/
│   ├── package.json
│   ├── .env.example
│   ├── prompts/extract-story.txt      # 模型提取 Prompt
│   ├── extract.mjs                    # 读取本地原文 txt/md -> 调用模型输出结构化 JSON
│   ├── validate.mjs                   # 校验 stories.json 字段完整性、字数(35-90字提醒)、URL 格式
│   └── raw/sample-zmpy.txt            # 占位示例素材
└── web/
    ├── package.json
    ├── vite.config.js                 # base 设为 './'，兼容任意子路径/静态托管
    ├── index.html                     # viewport 含 viewport-fit=cover
    ├── public/data/
    │   ├── stories.json               # 预置可运行样例数据（含 4 题结构，首章内置 Zmpy & 汪撕兔）
    │   └── audit-sample.json          # 1 份完整的「原文 -> 模型提取 -> 人工复核 -> 上线分幕」样例
    └── src/
        ├── main.js                    # 启动、加载 JSON、监听 hashchange
        ├── store.js                   # 纯状态机与状态转换方法
        ├── router.js                  # Hash 路由解析 (#/, #/q/:id, #/audit)
        ├── share.js                   # 系统分享 / 剪贴板复制 / 手动复制弹窗回退
        ├── views/
        │   ├── plazaView.js           # 问题广场
        │   ├── choiceView.js          # 人生关口（选路页）
        │   ├── storyView.js           # 分幕阅读 + 走完一人过渡 / 离开本题操作区
        │   ├── auditView.js           # AI 取材与核对样例展示页（供评委核验）
        │   └── notFoundView.js        # 未知题号回退页
        └── styles/
            ├── tokens.css             # CSS 变量定义
            └── app.css                # 移动端基础排版与布局
```

### 4. 数据 Schema 规范

#### 4.1 `web/public/data/stories.json`
```json
{
  "version": "1.0.0",
  "questions": [
    {
      "id": "city-choice",
      "tag": "主章 · 城市去留",
      "title": "当年离开深圳的人，后来还想回来吗？",
      "premise": "在深圳工作几年后，留下的人和回老家的人，后来各自过得怎么样？",
      "routes": [
        {
          "id": "back-home",
          "actionLabel": "回老家安顿",
          "switchLabel": "看看同样回家的人",
          "narrators": [
            {
              "id": "zmpy",
              "author": "Zmpy",
              "sourceTitle": "知乎原回答",
              "sourceUrl": "https://www.zhihu.com/",
              "transitionHook": "另一位同样回到长沙的人，最看重什么？",
              "scenes": [
                {
                  "timeLabel": "当时",
                  "text": "在深圳工作五年后，这位答主回到了长沙的一个县城。",
                  "evidenceQuote": "（待补原回答定位句）",
                  "evidenceUrl": "https://www.zhihu.com/"
                },
                {
                  "timeLabel": "半年后",
                  "text": "回家半年，答主已经后悔当初的决定，想再回深圳工作。",
                  "evidenceQuote": "（待补原回答定位句）",
                  "evidenceUrl": "https://www.zhihu.com/"
                },
                {
                  "timeLabel": "回乡第三年",
                  "text": "答主已经成家。家人希望留在当地工作、生活，自己仍然想回深圳。故事停在写下回答的那一天。",
                  "evidenceQuote": "（待补原回答定位句）",
                  "evidenceUrl": "https://www.zhihu.com/"
                }
              ]
            },
            {
              "id": "wangsitu",
              "author": "汪撕兔",
              "sourceTitle": "知乎原回答",
              "sourceUrl": "https://www.zhihu.com/",
              "transitionHook": "",
              "scenes": [
                {
                  "timeLabel": "回长沙后",
                  "text": "（占位样例：当地住房的可负担性，给了答主留在长沙的归属感。）",
                  "evidenceQuote": "（待补原回答定位句）",
                  "evidenceUrl": "https://www.zhihu.com/"
                }
              ]
            }
          ]
        },
        {
          "id": "stay-shenzhen",
          "actionLabel": "继续留在深圳",
          "switchLabel": "看看另一位留深的人",
          "narrators": [
            {
              "id": "stay-placeholder",
              "author": "待核实答主",
              "sourceTitle": "知乎原回答",
              "sourceUrl": "https://www.zhihu.com/",
              "transitionHook": "",
              "scenes": [
                {
                  "timeLabel": "当时",
                  "text": "（留深路线占位幕，待内容团队核实原回答后替换。）",
                  "evidenceQuote": "（待补）",
                  "evidenceUrl": "https://www.zhihu.com/"
                }
              ]
            }
          ]
        }
      ]
    }
  ]
}
```
请同时在 `stories.json` 中补齐另外 3 道题的占位结构（`high-school-love` 早恋、`college-major` 高考选专业、`roommate-friends` 朋友合租），每题 2 条路线，便于前端直接验证换题与全流程。

#### 4.2 `web/public/data/audit-sample.json`
包含：`questionTitle`、`routeLabel`、`author`、`sourceUrl`、`rawExcerpt`（原文片段）、`modelExtraction`（含 `situation`、`chosenAction`、`events[]` 每条带 `timeBasis`/`summary`/`quote`/`category: "亲历"|"建议"|"设想"`、`status: "可用"|"需补材料"`、`followUpQuestion`）、`editorNotes`（人工核对说明）、`publishedScenes`（最终上线幕列表）。

### 5. 页面流与状态机硬性验收条件
1. **Hash 路由**：
   - `#/`：问题广场，展示 4 张问题卡（仅显示题目与一句处境），底部提供入口跳转到 `#/audit`（AI 取材样例）。
   - `#/q/:questionId`：直接进入该题的「人生关口」选路页。刷新页面或朋友点开链接都直接落在这里。未知 `questionId` 显示友好提示与「返回问题广场」按钮。
   - `#/audit`：展示 `audit-sample.json` 的四段对照（原文 → AI 提取及分类标记 → 人工复核 → 上线分幕）。
2. **人生关口页**：
   - 显示题目、一句处境、提示语「你想先看看哪条路？」，下方列出路线按钮（仅写实际行动，**严禁剧透赞数、结论或后续**）。
3. **分幕阅读页**：
   - 持续显示：当前讲述者署名、当前路线名、时间标签、当前幕数（如 `1 / 3`）。
   - 底部主操作：「上一幕」（首幕禁用或返回选路）、「后来呢」（非末幕切到下一幕）；辅助操作：「换一条路」「查看出处」（`target="_blank" rel="noopener noreferrer"`，新页打开且原页保留当前阅读位置）。
4. **走完一人与同路对照**：
   - 到达当前讲述者最后一幕时，展开读后操作区：
     - 若该路线还有下一位讲述者（`narratorIndex + 1 < route.narrators.length`）：展示当前讲述者的 `transitionHook`，主按钮文案取 `route.switchLabel`（如「看看同样回家的人」），点击后 `narratorIndex + 1` 且 `sceneIndex = 0`，人名和出处同步切换。
     - 始终提供「回到本题岔口 / 换一条路」。
     - 展示「去下一道题」（必须写出另一道题的具体标题，点击直达新题关口并清空旧路线状态）和「发给朋友选」。
5. **状态重置铁律**：
   - 换同路讲述者：`sceneIndex = 0`；
   - 改选路线：`narratorIndex = 0, sceneIndex = 0`；
   - 换题：`routeId = null, narratorIndex = 0, sceneIndex = 0`。
6. **分享与回退**：
   - 分享链接固定为 `${location.origin}${location.pathname}#/q/${question.id}`，**绝不携带当前所选路线或幕数**。
   - 分享文案包含题目、悬念引导语与本题链接。
   - 优先调用 `navigator.share`；不支持时调用 `navigator.clipboard.writeText` 并显示轻提示；剪贴板也失败时，弹出内置回退框显示完整文本/链接供手动长按复制。

### 6. `pipeline/extract.mjs` 要求
- 用法：`node extract.mjs <raw-file-path> --author "Zmpy" --url "https://..." --out ./out.json`
- Prompt 必须忠实包含以下规则：
  > 逐条判断这位作者实际做过什么。只按材料提取事件，给每个事件附原文片段和时间依据。区分亲历、建议和设想。若没有行动后的经历，标记“需补材料”。原文没有交代的日期留空。最后指出哪一句话最值得读者接着追问。
- 强制要求模型返回严格 JSON，并做基础 JSON 解析容错与字段校验。

请按模块完整输出上述所有文件的代码，并附带本地启动与验证命令。

---

## 六、主体完成后：前端精修与验收清单

等 GPT 产出代码并落盘到 `houlaine/` 后，进入精修阶段，按以下清单逐项升级：

- [ ] **视觉体系升级**：移动端 editorial 叙事卡片设计、清晰字阶与留白、时间轴视觉进度条、同路切换时的讲述者身份过渡感
- [ ] **微交互打磨**：轻量翻幕过渡、出处证据浮层/外链引导、复制成功 Toast 与回退弹窗美化
- [ ] **真机与微信适配**：360px 窄屏无截断、iOS/Android 底部 `safe-area-inset-bottom` 适配、微信内置浏览器全流程实测
- [ ] **评委演示级 `#/audit` 页**：原文高亮 + 亲历/建议/设想彩色标签 + 人工复核前后对照可视化
- [ ] **最终交付验收**：
  - [ ] 4 题 8 路线逐一打开，每幕归属当前讲述者且来源可定位，首章同路可切换第二人
  - [ ] 手机窄屏完整可读，朋友打开分享链接先看问题与路线，不泄露分享者选择
  - [ ] 关闭模型调用后四题完整可读，本地 `extract.mjs` 可现场演示一段新材料提取
