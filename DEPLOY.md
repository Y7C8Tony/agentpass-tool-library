# Deployment guide

The site is static. There is no build step at deploy time; the generated network file and bridge
are committed.

## GitHub Pages (recommended for the first public URL)

1. Create a **public** repository named `agentpass-tool-library`.
2. Push the contents of this folder to `main`.
3. In the repository, open **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**.
5. Select `main` and `/ (root)`, then save.
6. Wait for the first deployment, then check:

   - Site: `https://<github-user>.github.io/agentpass-tool-library/`
   - Manifest: `https://<github-user>.github.io/agentpass-tool-library/agent-manifest.json`
   - Network: `https://<github-user>.github.io/agentpass-tool-library/agentpass_library.network.json`
   - Bridge: `https://<github-user>.github.io/agentpass-tool-library/bridge/action-bridge.html`
   - Network URL for other agents:
     `https://<github-user>.github.io/agentpass-tool-library/agentpass_library`

GitHub Pages sends `Access-Control-Allow-Origin: *` for static files, and `.nojekyll` makes sure
the `.well-known` files are published. GitHub Pages does not apply `_headers`, so the
`sandbox-worker.js` CSP is not set there; the site still works. Use Cloudflare Pages instead if
the CSP header matters for the submission.

The main page has its own CSP in a `<meta http-equiv="Content-Security-Policy">` tag, so the
same-origin script/style/frame/worker and HTTPS-or-loopback model-connection rules apply on
GitHub Pages too. Only the per-file `sandbox-worker.js` header needs Cloudflare Pages.

## Cloudflare Pages (optional, applies `_headers`)

1. Put the repository on GitHub.
2. In Cloudflare Pages, create a project from the repository.
3. Framework preset: **None**.
4. Build command: leave empty.
5. Build output directory: `/`.
6. Deploy. `_headers` is applied by Cloudflare Pages.

## Local subpath check

A project page on GitHub Pages lives under a subpath. This was tested locally by serving the
site at `http://127.0.0.1:8082/agentpass-tool-library/`:

```text
Conformance check: PASS (files and page, scripted model)
check_partner.mjs: OK: http://127.0.0.1:8082/agentpass-tool-library/agentpass_library
                    can be called from other sites
```

The relative paths in the manifest, runtime, actions, and bridge all work under the subpath.

## After deployment

Update these files with the real values:

- `README.md` — live URL and screenshots
- `SUBMISSION.md` — live site, network URL, repository, video, team, Otari fields
- `DEMO.md` — recording URL or notes, if needed
- `README.zh.md` — the public address for the user

Then run the official checker against the **https** URL:

```shell
node <path-to-agentic-web>/conformance/check_site.mjs \
  https://<github-user>.github.io/agentpass-tool-library/
```

The check will make one real model request if a provider key is set in the matching
`CONFORMANCE_*_API_KEY` variable; otherwise it skips that request and still checks the files and
the page with its scripted model.

## Secrets

- Never commit a model API key.
- The site uses visitor-provided keys in the browser.
- The local mock model (`dev/mock_llm.mjs`) is only for tests and is not advertised in the
  manifest.
