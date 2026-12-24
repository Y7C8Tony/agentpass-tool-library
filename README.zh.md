# AgentPass Tool Library — 中文验收说明

**公网地址（已上线）：** https://y7c8tony.github.io/agentpass-tool-library/  
**代码仓库：** https://github.com/Y7C8Tony/agentpass-tool-library  
**其他 Agent 网站调用地址：** https://y7c8tony.github.io/agentpass-tool-library/agentpass_library

## 现在做到哪一步

**公网已经上线，手机直接打开：**

```
https://y7c8tony.github.io/agentpass-tool-library/
```

这是一个社区工具借用站，名字叫 **AgentPass Tool Library**。页面、两个 Agent、四个受控动作、
公开 manifest、确认弹窗、信任卡、审计记录、公开 bridge、手机端适配都已经做好并部署。

目前验证结果：

- `npm test`：14 项测试全部通过。
- 官方 `build_network.mjs --check`：通过。
- 官方 Stage 1 规范检查：**PASS**（文件 + 页面，使用脚本模型；真实模型请求因为环境里没有 key 而跳过）。
- 官方 `check_partner.mjs`：公网地址确认其他 Agent 网站可以调用 `/agentpass_library`。
- 在真实 Chromium 里用本地 mock 模型跑通了：问书架、预留、确认弹窗、取消预留、手动操作、审计记录。

**还没做的：**

- 还没用真实模型录最终演示视频。
- 还没让你录 90 秒口播。
- 还没提交 Devpost。

## 你验收时看 5 条

1. 打开公网地址，页面能正常显示，手机宽度不横向溢出。
2. 六个工具卡片正常；点 **Shortlist** 能看到收藏；点 **Reserve** 能弹出预留窗口。
3. 往下看 **Trust card**：应显示两个 Agent、四个动作、两个 “You approve”。
4. 看 **Audit trail**：手动收藏/预留/取消后，会记录 “You” 做了什么。
5. 看 **Ask for a hand**：能看到 chat、AI model settings、Agents working for you。

## 想亲自试 Agent

公网页面需要一个真实的模型 API key：

1. 打开 **⚙ AI model settings**。
2. 选择一个服务商，或展开 **Advanced settings** 填 Provider URL 和模型。
3. 粘贴你的 key，点 **Save and start**。
4. 输入：`What is on the shelf?`
5. 再输入：`Hold the cordless drill for me tomorrow. My name is Alex Rivera.`
6. 浏览器会弹出确认框；点 **Place the hold**，看右侧是否出现 hold 和审计记录。

可以注册比赛给的 Otari credits，或者用已有的 OpenAI / OpenRouter / Google / Anthropic 等 key。

## 模型 key 怎么拿

- **Otari（比赛默认）**：先在 https://cognizant-agenticweb.devpost.com/ 注册比赛，按 Devpost
  邮件或活动页里的说明领取 Otari credits，再在 Otari 账号里创建一个低额度 API key。
- **已有 key**：OpenAI、OpenRouter、Google AI Studio、Anthropic 等都可以，在站点
  **⚙ AI model settings** 里选择服务商并粘贴。
- **不要**把 key 发在聊天里。如果选“我来录屏”，再商量用本机文件或本机输入页传入。

本地 mock 模型用于测试，不能用于最终提交。本地服务需要重新启动：

```shell
node ../agentic-web-official/skills/agentify-website/scripts/serve_site.mjs . --port 8080
node dev/mock_llm.mjs
```

## 接下来需要你做的

1. **准备一个模型 API key**。可以直接用比赛给的 Otari credits，或用你已有的 key。
   这是录真实演示视频的前提。
2. **录一段 60–90 秒的真人语音**。规则明确要求视频里有参赛者本人讲解，不能用 AI 配音。
   稿子在 `DEMO.md`，提词器版本在 `DEMO_TELEPROMPTER.txt`。
3. **最后用你的 YouTube / Devpost 账号点上传、提交。** GitHub 已经授权并部署完成，不需要再登录。

如果选“我来录屏”，需要把低额度 key 放到本机文件或本机输入页面；如果你不想提供 key，
可以直接用手机在公网页面上填 key，自己录屏 + 口播，我来剪辑和填提交文案。

## 部署

公网部署已经完成：

- 仓库：https://github.com/Y7C8Tony/agentpass-tool-library
- Pages：https://y7c8tony.github.io/agentpass-tool-library/
- 部署方式：GitHub Pages，`main` 分支根目录。
- 公网页面、manifest、network、`.well-known` 发现文件、bridge 均返回 200，带 CORS。

## 时间

截止时间：**2027 年 1 月 11 日 16:00 UTC**，即**北京时间 1 月 12 日 0 点**。

## 文件怎么改

- 页面内容：`index.html`、`styles.css`
- 数据和规则：`library-data.js`、`script.js`
- Agent 动作：`site-actions.js`
- Agent 指令：`agentpass_library.hocon`（改完要用官方脚本重新生成 `.network.json`）
- 确认弹窗：`site.js`
- 测试：`tests/agentified.test.mjs`
- 提交文案：`SUBMISSION.md`
- 视频稿：`DEMO.md`
- 本地 mock 模型（仅测试）：`dev/mock_llm.mjs`

不要修改 `runtime/`；它来自官方，保留原样。
