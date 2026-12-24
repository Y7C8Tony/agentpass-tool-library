# Demo video script and shot list

**Hard rule:** the Open Agentic Web Challenge requires the video to include the entrant
explaining the project in their own voice. It must not be AI-generated. The screen footage can
be recorded separately; the voiceover must be yours.

Target length: **90–110 seconds** (the limit is 2 minutes). Use a real model provider for the
final recording, not the development mock.

Plain teleprompter copy: [`DEMO_TELEPROMPTER.txt`](DEMO_TELEPROMPTER.txt). English subtitle
track: [`DEMO.en.srt`](DEMO.en.srt). Chinese teleprompter:
[`DEMO_TELEPROMPTER.zh.txt`](DEMO_TELEPROMPTER.zh.txt).

## English voiceover

> Hi, I'm **[YOUR NAME]**. This is **AgentPass Tool Library**, a trust-first agentic website for
> the Open Agentic Web Challenge.
>
> The idea is simple: let an AI agent help with an ordinary task — borrowing a neighborhood tool
> — without hiding what it can see, what it can change, or when it needs your permission.
>
> The site publishes an open agent manifest and runs two agents in the browser: a **concierge**
> that reads the shelf and edits a shortlist, and a separate **hold steward** that owns holds
> and cancellations.
>
> I ask what's on the shelf. The concierge answers from the page's real data. The **trust card**
> shows the four actions. Reads and shortlist changes are reversible. Holds and cancellations
> are irreversible, so the browser stops and asks me first.
>
> I ask for a hold. The concierge hands the request to the hold steward. The browser shows the
> tool, pickup day, name, and deposit. I approve; the hold appears, the tool leaves the shelf,
> and the **audit trail** records it.
>
> Other agent sites can read the public catalog and policies through the **public bridge** — but
> never my shortlist, holds, name, or audit trail.
>
> AgentPass is a small demo, but it points at the bigger idea: the agentic web needs open
> manifests, clear permissions, and human approval as product features. Thank you.

## 中文对照（只用于理解，不建议作为最终配音）

> 大家好，我是 **[你的名字]**。这是 **AgentPass Tool Library**，一个为 Open Agentic Web Challenge
> 做的、以信任为核心的 Agent 网站。
>
> 想法很简单：让 AI Agent 帮我们做一件日常小事——从社区工具图书馆借工具——同时清楚展示它能看什么、
> 能改什么、什么时候必须经过我同意。
>
> 网站发布了一个公开的 Agent manifest，并在浏览器里运行两个 Agent：一个负责回答问题和编辑收藏清单的
> **concierge**，以及一个单独负责预留和取消的 **hold steward**。
>
> 我问书架上有什么。concierge 根据页面上的真实数据回答。**信任卡**列出了四个动作。读取和收藏是可逆的；
> 预留和取消是不可逆的，所以浏览器会停下来先问我。
>
> 我请求预留电钻。concierge 把请求交给 hold steward。浏览器显示工具、取货日、姓名和押金。我确认后，
> 预留出现，工具从书架消失，**审计记录**把这件事记下来。
>
> 其他 Agent 网站可以通过**公开 bridge**读取公开的工具目录和政策，但永远看不到我的收藏、预留、姓名或
> 审计记录。
>
> AgentPass 只是一个小 demo，但它指向一个更大的想法：Agentic Web 需要把开放的 manifest、清晰的权限和
> 人的批准，做成产品本身。谢谢。

## Shot list

Use a 1440×900 or 1280×720 browser window. Hide bookmarks and personal tabs. Do not show an API
key. Keep the browser zoom at 100%; the page is responsive and the desktop layout is the clearest.

| Time | Picture | What the voice says |
| --- | --- | --- |
| 0:00–0:08 | Hero section, slowly scroll a little to show the pass card. | “Hi, I'm … This is AgentPass Tool Library…” |
| 0:08–0:18 | Shelf / trust card preview. | “The idea is simple… without hiding what it can see…” |
| 0:18–0:30 | Trust card and the two-agent line. | “The site publishes an open agent manifest and runs two agents…” |
| 0:30–0:45 | Chat: ask “What is on the shelf?” Show the answer and the shelf. | “I ask what's on the shelf…” |
| 0:45–0:58 | Trust card table: read / write / irreversible, two “You approve” rows. | “The trust card shows the four actions…” |
| 0:58–1:25 | Chat: ask “Hold the cordless drill for me tomorrow. My name is Alex Rivera.” Show the browser confirmation; pause; click **Place the hold**; show the hold in the pass panel and the audit row. | “I ask for a hold… I approve; the hold appears…” |
| 1:25–1:38 | Trust card side notes and the public bridge/source links. | “Other agent sites can read the public catalog and policies…” |
| 1:38–1:45 | Hero or trust card again. | “AgentPass is a small demo… Thank you.” |

## Recording steps

1. Deploy the site or run it locally with the official server.
2. Open the site in a real browser with a real provider key. Do not show the key while typing.
3. Make sure the page is in a clean state (refresh once) before each take.
4. Record the screen without audio.
5. Record your voice separately in a quiet room, following the English script above. Leave a
   short pause between paragraphs so the editor can align it.
6. Send the screen recording and the voice memo to the editor (or edit them together).
7. The final cut must stay under 2 minutes and show the browser running the project.

For local assembly, `dev/mux_video.sh screen.webm voice.wav out.mp4` muxes a recording and a
voice track. Review the cut before uploading.

## If you cannot record in English

Record the Chinese version, then add English subtitles. The rules require the entrant to
explain the project; they do not require a particular accent. Use a human voice either way and
do not use an AI-generated voice. Keep the English submission text in `SUBMISSION.md`.
