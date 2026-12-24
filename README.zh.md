# AgentPass Tool Library — 中文验收说明

**公网地址（已上线）：** https://y7c8tony.github.io/agentpass-tool-library/  
**代码仓库：** https://github.com/Y7C8Tony/agentpass-tool-library

## 现在做到哪一步

**本地版本已经做完，可以在手机浏览器打开：**

```
http://127.0.0.1:8080/
```

公网版本也已上线：https://y7c8tony.github.io/agentpass-tool-library/

这是一个社区工具借用站，名字叫 **AgentPass Tool Library**。页面、Agent 网络、公开 manifest、
确认弹窗、信任卡、审计记录、手机端适配都已经做好。

目前验证结果：

- `npm test`：14 项测试全部通过。
- 官方 `build_network.mjs --check`：通过。
- 官方 Stage 1 规范检查：**PASS**（文件 + 页面，使用脚本模型；真实模型请求因为环境里没有 key 而跳过）。
- 官方 `check_partner.mjs`：确认其他 Agent 网站可以调用 `/agentpass_library`。
- 在真实 Chromium 里用本地 mock 模型跑通了：问书架、预留、确认弹窗、取消预留、手动操作、审计记录。

**还没做的：**

- 还没部署到公网。
- 还没用真实模型录最终演示视频。
- 还没让你录 90 秒口播。
- 还没提交 Devpost。

## 你验收时看 5 条

1. 打开 `http://127.0.0.1:8080/`，页面能正常显示，手机宽度不横向溢出。
2. 六个工具卡片正常；点 **Shortlist** 能看到收藏；点 **Reserve** 能弹出预留窗口。
3. 往下看 **Trust card**：应显示两个 Agent、四个动作、两个 “You approve”。
4. 看 **Audit trail**：手动收藏/预留/取消后，会记录 “You” 做了什么。
5. 看 **Ask for a hand**：能看到 chat、AI model settings、Agents working for you。

想亲自试 Agent（不需要写代码）：

1. 在页面打开 **⚙ AI model settings**。
2. 展开 **Advanced settings (optional)**。
3. 如果本地 mock 模型还在跑，可以填：
   - API key：`test-key`
   - Provider URL：`http://127.0.0.1:8099/v1`
   - Model：`mock-model`
4. 点 **Save and start**。
5. 输入：`What is on the shelf?`
6. 再输入：`Hold the cordless drill for me tomorrow. My name is Alex Rivera.`
7. 浏览器会弹出确认框；点 **Place the hold**，看右侧是否出现 hold 和审计记录。

> mock 模型只用于本地测试，不能用于最终提交。最终视频必须用真实模型。

## 接下来需要你做的两件事

1. **录一段 60–90 秒的真人语音**（英文最好，中文也可以加英文字幕）。
   规则明确要求视频里有参赛者本人讲解，不能用 AI 配音。我会把逐字稿、录屏、剪辑都准备好，
   你只需要照着念一遍。稿子在 `DEMO.md`。
2. **最后用你的 GitHub / YouTube / Devpost 账号点授权、上传、提交。**
   账号和 key 只能你本人登录；中间开发、测试、文案、截图、剪辑我来。

另外，演示时需要一个大模型 API key。可以注册比赛给的 Otari credits，或者用你已有的
OpenAI / OpenRouter / Google / Anthropic 等 key。你登录后我带你填，不需要写代码。

## 部署需要你出面的地方

要把站点放到公网，需要一个静态托管账号（GitHub Pages 或 Cloudflare Pages）。到时你只需要
登录 + 点授权，我来建仓库、上传、配置、验证。部署后我会把公开地址和截图补到
`README.md`、`SUBMISSION.md` 里。

## 时间

截止时间：**2027 年 1 月 11 日 16:00 UTC**，即**北京时间 1 月 12 日 0 点**。现在还有约 18 天。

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
