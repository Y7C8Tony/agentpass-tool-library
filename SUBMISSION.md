# AgentPass Tool Library — Devpost submission draft

> This is the working copy. Replace every `[...]` placeholder before submitting. The video must
> be the entrant explaining the project in their own voice; it cannot be AI-generated.

## Core fields

| Field | Draft |
| --- | --- |
| Project name | **AgentPass Tool Library** |
| Tagline | A trust-first neighborhood tool library where agents can help — and you stay the approver. |
| Live site | https://y7c8tony.github.io/agentpass-tool-library/ |
| Network URL | https://y7c8tony.github.io/agentpass-tool-library/agentpass_library |
| Code repository | https://github.com/Y7C8Tony/agentpass-tool-library |
| Demo video | `[YOUTUBE_URL]` |
| Team | Y7C8Tony (solo) |
| Built with | HTML, CSS, JavaScript, Node.js, Open Agentic Web browser runtime, Neuro SAN HOCON, Otari BYOK, static hosting |
| Otari account email | `[OTARI_EMAIL]` |
| Otari feedback | `[OTARI_FEEDBACK]` |

## Elevator pitch

AgentPass is a small neighborhood tool library with a browser agent that can read the shelf,
shortlist a tool, and propose a hold. It also shows the part most agent demos skip: what the
agent can see, what it can change, who approves an irreversible action, and what other agent
sites can read. The site is a public, portable agent network with a trust card and an audit
trail.

## What it does

- Visitors can browse six demo tools, shortlist one, request a hold, and cancel a hold.
- The **concierge** answers questions from the page’s real data and edits the shortlist.
- A separate **hold steward** owns the two irreversible actions: placing and cancelling a hold.
  The concierge cannot call them directly.
- Before a hold or cancellation, the browser shows a plain-language confirmation with the tool,
  pickup day, name, and deposit. Declining changes nothing.
- A public **trust card** lists all four actions, their effect, whether the visitor approves, and
  what data each uses.
- A tab-local **audit trail** records who did what, including whether the visitor or the agent
  acted.
- The site publishes `agent-manifest.json`, a two-agent resolved network, and a public bridge.
  Other agent sites can call the network and get only public catalog and policy facts — never a
  visitor’s shortlist, holds, name, or audit trail.

## Inspiration

The Open Agentic Web is about agents that can discover each other and act across the open web.
Most examples stop at “an agent can call an API.” The harder question is what happens when an
agent can actually change a real page: who approved it, what did it see, and what can another
site see about me?

I wanted to make that question concrete with an ordinary task: borrowing a drill from a
neighborhood tool library. A tool library already has real rules (availability, deposits, pickup
days, limits), and a visitor already understands why a hold matters. That made it a good place
to put permissions, consent, and an audit trail on the surface instead of hiding them in system
prompts.

## How I built it

- I used the official **Open Agentic Web agentify-website** skill and its browser runtime, then
  designed the page, catalog, actions, and trust card around it.
- The network is a **two-agent HOCON** network: `agentpass_concierge` and `hold_steward`.
  The specialist owns `place_hold` and `cancel_hold`, so the conversational agent does not have
  the keys to irreversible actions.
- The page’s buttons, manual dialogs, and agent actions all call the same methods on `App.page`,
  so the rules cannot drift between the human UI and the agent.
- `place_hold` and `cancel_hold` use a page version. If the page changes before a confirmation,
  the stale call is refused rather than acting on a state the visitor did not see.
- The browser runtime supplies BYOK settings and the confirmation gate; `site.js` adds the
  site’s own words and readable details to the dialog.
- The public bridge shares one read, `get_library_state`, with `callerOrigins: ["*"]`. That read
  returns public facts only. The page’s personal state is not in the bridge.
- The site is pure static HTML, CSS, and JavaScript. No server, account, or database is needed
  for the demo. The model key is the visitor’s and stays in the browser.
- I used an AI coding assistant for implementation and test scaffolding, and the official
  agentify-website build tooling for the network and bridge.

## Challenges

- **Splitting permission from conversation.** It is easy to give one agent every tool. The
  harder, more interesting design is to let the concierge talk to the visitor and hand the
  irreversible work to a specialist that cannot see the chat and must be given every detail.
- **Making a browser-only action feel safe.** The page has to stay usable without a model, the
  confirmation has to be readable, and the action has to refuse stale state. The runtime’s
  confirmation callback and the page’s own checks are both involved.
- **Keeping the public bridge honest.** A bridge that returns a visitor’s holds would be a
  privacy leak. I made the bridge read return only public catalog and policy facts and tested
  that it contains no shortlist, holds, name, or audit trail.
- **Trust as a product surface.** The trust card is generated from the same action ledger the
  agent uses, so the promise on the page cannot silently drift from the actions the model sees.
- **A two-minute demo.** The story has to be clear before the architecture: a visitor, a tool, an
  approval. The trust card and the bridge are supporting evidence, not the opening.

## Accomplishments

- A complete, working two-agent agentic website that runs in a normal browser with a visitor’s
  own model key.
- Official Stage 1 conformance check: **PASS** on the published files and the page with the
  scripted model. The real-model request was skipped because no provider key was available in
  the build environment.
- 14 Node integration tests pass against the real runtime and page code, including hold
  confirmation, decline, stale version, name/day/limit refusals, cancellation, and bridge
  privacy.
- The official bridge checker reports that another agent site can call
  `/agentpass_library`.
- The page works on desktop and mobile, with a public trust card, a visible audit trail, and a
  manual UI that uses the same operations as the agent.
- The page sets a restrictive CSP and still passes the official page check with the runtime and
  mock provider.
- No API key is committed; no secret is in the public files.
- A real-model pass with DeepSeek (`deepseek-flash`) through BYOK on the live site completed the
  shelf read, the two-agent hold handoff, the browser confirmation, and the audit record. The
  final screen track was recorded with that real model. The temporary key file was deleted after
  recording.

## What I learned

- A permission model is easier to trust when it is visible in the product, not only in a prompt.
- “Irreversible” is a product decision. A hold is reversible in the real world, but in a demo
  with no backend it is the right place to put a human gate.
- Browser-only agents can be genuinely useful for small sites, but the interface has to tell the
  visitor what the agent is doing and what will leave the page.
- The public bridge is a separate trust boundary from the page. Sharing a read is not the same as
  sharing the visitor’s state.

## What’s next

- Connect a real library backend for inventory and pickup slots.
- Add a real “return” flow and deposit authorization.
- Add a consent receipt that a visitor can export.
- Publish a small directory of agentic tool libraries that can call each other’s public reads.
- Test the network against several production models and record a reliability report.
- Add a signed capability manifest for third-party agents that want to request holds on a
  library’s own page.

## Built with

HTML · CSS · JavaScript · Node.js · Open Agentic Web browser runtime · Neuro SAN HOCON · BYOK ·
Otari · static hosting

## Try it

1. Open the live site: https://y7c8tony.github.io/agentpass-tool-library/
2. Scroll to **Ask for a hand**.
3. Open **⚙ AI model settings**, add your provider key, and choose **Save and start**.
4. Ask: “What is on the shelf?”
5. Ask: “Hold the cordless drill for me tomorrow. My name is Alex Rivera.”
6. Approve the browser’s confirmation dialog.

## Verification log

Run from this repository:

```text
npm test
# 14 tests, 14 pass

node <path-to-agentic-web>/skills/agentify-website/scripts/build_network.mjs \
  agentpass_library.hocon --manifest agent-manifest.json --check
# OK: these files are up to date

node <path-to-agentic-web>/skills/agentify-website/scripts/check_partner.mjs \
  <local-site>/agentpass_library
# OK: <local-site>/agentpass_library can be called from other sites
```

Official Stage 1 check (local site, scripted model, Chromium run with a local no-sandbox wrapper
for this root environment):

```text
node conformance/check_site.mjs http://127.0.0.1:8080/ --local-site --scripted-only \
  --chrome /tmp/chrome-no-sandbox
# Result: PASS. The files and the page meet the Stage 1 criteria.
# The check skipped the real model request (--scripted-only).

# Same check against the live HTTPS site:
node conformance/check_site.mjs https://y7c8tony.github.io/agentpass-tool-library/ \
  --scripted-only --chrome /tmp/chrome-no-sandbox
# Result: PASS. The files and the page meet the Stage 1 criteria.
# The check skipped the real model request (--scripted-only).

node <path-to-agentic-web>/skills/agentify-website/scripts/check_partner.mjs \
  https://y7c8tony.github.io/agentpass-tool-library/agentpass_library
# OK: https://y7c8tony.github.io/agentpass-tool-library/agentpass_library
# can be called from other sites.
```

Manual Chromium checks with the development mock model:

- shelf question returns the real catalog;
- hold request opens the browser confirmation, approval creates the hold, and the audit trail
  records it;
- cancellation opens its own confirmation and returns the tool to the shelf;
- manual shortlist/hold/cancel dialogs use the same page operations;
- 0 page errors. The only console noise is the runtime’s expected provider-origin
  `agent-manifest.json` 404 and the browser’s password-field notice.

Manual real-model check on the live HTTPS site with DeepSeek (`deepseek-flash`, BYOK):

- “What is on the shelf?” returned the real catalog from `get_library_state`.
- “Hold the cordless drill for me tomorrow. My name is Alex Rivera.” handoff to the hold
  steward, opened the browser approval dialog, created the hold after approval, and wrote the
  audit row.
- The provider badge showed `real LLM (deepseek-flash)`.

## Submission checklist

- [x] Deploy the static site over HTTPS.
- [x] Verify the live manifest, network, and bridge URLs.
- [ ] Replace `[YOUR NAME]` in the video script and `[YOUTUBE_URL]` in this file.
- [ ] Record the demo in a real browser with a real model provider (not the mock).
- [ ] Record the entrant’s own explanation; do not use an AI voice.
- [ ] Upload the video to YouTube and make it public.
- [ ] Take at least one screenshot of the live site; include the trust card and the approval
  dialog.
- [ ] If the project uses Mozilla Otari, include the email on the Otari account and one or two
  sentences about a problem you faced and how Otari could improve.
- [ ] Read the official rules and confirm eligibility, team size, and the submission deadline
  (January 11, 2027, 16:00 UTC).
- [ ] Submit on Devpost and keep the confirmation email.
