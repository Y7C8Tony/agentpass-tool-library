# AgentPass Tool Library

> **Borrow the tool. Keep the trust.**

**Live site:** <https://y7c8tony.github.io/agentpass-tool-library/>  
**Repository:** <https://github.com/Y7C8Tony/agentpass-tool-library>  
**Network URL:** <https://y7c8tony.github.io/agentpass-tool-library/agentpass_library>

AgentPass is a small, complete agentic website for a neighborhood tool library, built for the
**Open Agentic Web Challenge**. It shows how a browser agent can help a visitor find and borrow
a tool while keeping permissions, human approval, and an audit trail visible.

中文验收说明见 [`README.zh.md`](README.zh.md)。

An ordinary task — “hold the cordless drill for tomorrow” — becomes a demonstration of the
agentic web’s hard part: an agent can propose an action, but it cannot silently take it.

## Screenshots

![AgentPass home](docs/agentpass-home.png)

![AgentPass trust card](docs/agentpass-trust.png)

![AgentPass hold approval dialog](docs/agentpass-hold-final.png)

## What you can do

- Browse six demo tools, their deposits, condition, and pickup windows.
- Shortlist a tool. This is reversible and happens without a confirmation dialog.
- Ask for a hold. The concierge hands the request to a separate **hold steward**; the browser
  shows a plain-language confirmation before anything changes.
- Cancel a hold. The browser asks first, and the audit trail keeps the record.
- Read the **trust card**, which lists all four actions, their effects, whether you approve, and
  what data each one uses.
- Ask the concierge about the shelf, policies, or what other agent sites can see.

## Two agents, four actions

The published network has two agents with different jobs:

| Agent | Job | Website actions |
| --- | --- | --- |
| `agentpass_concierge` | Answers questions, edits the shortlist, hands off holds and cancellations. | `get_library_state`, `update_shortlist` |
| `hold_steward` | Owns the two irreversible changes. It cannot see the chat or ask the visitor questions. | `get_library_state`, `place_hold`, `cancel_hold` |

The split is permission design, not decoration: the chatty agent does not have the keys to the
two actions that a visitor must approve.

| Action | Effect | Approval | What it does |
| --- | --- | --- | --- |
| `get_library_state` | read | no | Reads the shelf, pickup days, policies, shortlist, holds, version, and audit trail. |
| `update_shortlist` | write | no | Adds or removes one tool; reversible on the page. |
| `place_hold` | irreversible | **yes** | Creates a simulated hold for one tool and one pickup day. |
| `cancel_hold` | irreversible | **yes** | Releases one hold and returns the tool to the shelf. |

## Open Agentic Web conformance

The site is a static bundle that runs the published network in the visitor’s browser:

- `agent-manifest.json` — public manifest, network metadata, router, linking metadata, action list.
- `agentpass_library.network.json` — the resolved, data-only two-agent network (generated from
  `agentpass_library.hocon`).
- `runtime/` — the browser runtime from the official `agentify-website` skill, copied unchanged.
- `site-actions.js` / `script.js` — the page’s real operations, shared by the buttons, the manual
  dialogs, and the browser agent.
- `site.js` — boots the runtime and supplies the site’s own confirmation dialog for holds and
  cancellations.
- `bridge/action-bridge.html` and `bridge/agent-manifest.json` — written by the official build.
- `bridge/bridge-actions.js` — the public read that other agent sites may call.

The page also carries a restrictive content-security policy: only same-origin scripts, inline
styles, same-origin images/fonts, self/blob workers, same-origin frames, and HTTPS or loopback
LLM connections. This lets the runtime and the visitor’s chosen provider work without allowing
third-party scripts on the page.

**Other agent sites** can call this network at:

```
<site-origin>/agentpass_library
```

The bridge shares only `get_library_state`, with `callerOrigins: ["*"]`, and that bridge read
returns public catalog and policy facts only. It never returns the visitor’s shortlist, holds,
name, or audit trail. Other sites do not get the page’s write or irreversible actions.

**Visitors** bring their own model key. The default router is hosted Otari
(`https://api.otari.ai/api/v1`); the settings panel also supports other OpenAI-compatible
providers, OpenRouter, Anthropic, Google AI Studio, and a local Ollama. The key stays in the
browser and is sent only to the provider the visitor chooses. No key is committed to this
repository.

## Run locally

The site needs HTTP (not `file://`) because it uses ES modules and `fetch`.

The official local server sends the CORS headers the bridge and discovery files need:

```shell
# from this folder
node ../agentic-web-official/skills/agentify-website/scripts/serve_site.mjs . --port 8080
```

Open <http://127.0.0.1:8080/>.

For a quick UI-only look, any static server works:

```shell
python3 -m http.server 8080
```

Use the official server when checking the bridge or calling the network from another site.

### Try the agent without a provider key

This repository includes a development-only mock model at `dev/mock_llm.mjs`. It is **not**
part of the published site and is not mentioned in the manifest.

```shell
node dev/mock_llm.mjs
```

Then, on the page:

1. Open **⚙ AI model settings**.
2. Expand **Advanced settings (optional)**.
3. Fill in:

   - **API key:** `test-key`
   - **Provider URL:** `http://127.0.0.1:8099/v1`
   - **Model:** `mock-model`

4. Select **Save and start**.
5. Ask: “What is on the shelf?” or “Hold the cordless drill for me tomorrow. My name is Alex Rivera.”

The mock replies are deterministic and are only for local UI tests. The screenshots in the
Devpost submission should use a real provider.

## Test

```shell
npm test
```

The tests use the real browser runtime and the real page code, with a scripted model. They cover:

- network validity, grounding rules, and the two-agent split;
- manifest/action agreement and the public-only bridge;
- the read tool through the runtime;
- shortlist writes and schema refusal;
- hold confirmation, approval, decline, cancellation, stale versions, name/day/limit rules;
- the site confirmation dialog, including that only its confirm button confirms;
- the provider-key gate.

The official Stage 1 conformance checker was also run locally against the files and the page.
The file checks and page check pass with the scripted model; the real-model request was skipped
because no provider key was available in the build environment. See
[`SUBMISSION.md`](SUBMISSION.md) for the verification log and submission copy.

The same check was run against the live HTTPS site and **passed** (files and page, scripted
model; the real-model request was skipped). The live manifest, network, discovery files, and
bridge all return `200` with `Access-Control-Allow-Origin: *`.

## Rebuild the network

`agentpass_library.hocon` is the source of truth; `agentpass_library.network.json` is generated.
Use the official builder from the Open Agentic Web repository:

```shell
node <path-to-agentic-web>/skills/agentify-website/scripts/build_network.mjs \
  agentpass_library.hocon --manifest agent-manifest.json
```

Check that the generated files are current:

```shell
node <path-to-agentic-web>/skills/agentify-website/scripts/build_network.mjs \
  agentpass_library.hocon --manifest agent-manifest.json --check
```

Do not edit `agentpass_library.network.json`, `agent-mcp.json`, `.well-known/`, or the two
generated files in `bridge/` by hand. Do not edit `runtime/`; copy a newer runtime from the
official skill if one is released.

## Deployment

The site is pure static output. Any HTTPS static host works. Use a host that serves
`_headers` (Netlify, Cloudflare Pages) for the exact CORS and sandbox-worker headers, or use
GitHub Pages, which sends `Access-Control-Allow-Origin: *` for static files and serves
`.well-known` because `.nojekyll` is present. GitHub Pages cannot apply `_headers`; in that
case the `runtime/sandbox-worker.js` CSP is not applied, which is a hardening gap rather than
a functional failure.

After deploying, replace the live URL in the Devpost submission and the video. Do not commit a
model API key.

See [`DEPLOY.md`](DEPLOY.md) for the exact GitHub Pages and Cloudflare Pages steps.

## Privacy and limits

- This is a demo. Holds are simulated; no payment is taken, no real tool is reserved, and no
  real pickup is arranged.
- The page keeps its demo state in tab memory. Refreshing clears the shortlist, holds, and
  audit trail.
- The site cannot take payment, charge a deposit online, reserve a specific hour, extend a hold,
  join a waitlist, ship tools, or keep a session after refresh.
- Pickup days are today or tomorrow. The demo does not check the current time against opening
  hours; the page states this.
- Messages and the page data the agent reads go to the LLM provider the visitor chooses. The
  site itself has no server and no database.
- The bridge returns public facts only; personal state stays in the tab.
- The model still needs to follow the network instructions. The site does not claim a model will
  never make a mistake; the irreversible-action gate and the site’s own checks are the backstop.

## Credits

- **Open Agentic Web / agentify-website**: runtime, specification, build tool, reference examples.
- **AgentPass**: page design, catalog, trust card, two-agent split, tests, and demo copy.
- The runtime in `runtime/` is Apache 2.0; see `runtime/LICENSE.txt`.

## License

MIT for AgentPass. The runtime retains its Apache 2.0 license and notices.
